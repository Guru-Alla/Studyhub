import 'dotenv/config';
import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ limit: '50mb', extended: true }));

  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
  });

  app.post('/api/study-assistant', async (req, res) => {
    try {
      const { prompt, mode, language, files } = req.body;
      
      const targetLang = language || 'English';
      let systemInstruction = `You are a helpful and friendly AI study assistant. Answer entirely in ${targetLang}. Use a supportive, approachable tone.`;
      
      if (mode === "summarize") {
        systemInstruction = `You are an AI study assistant. Summarize the provided notes concisely. Keep a friendly tone. Answer entirely in ${targetLang}.`;
      } else if (mode === "quiz") {
        systemInstruction = `You are an AI study assistant. Generate a short 3-question multiple-choice quiz based on the topic. Keep a friendly tone. Output the quiz clearly. Answer entirely in ${targetLang}.`;
      }

      const contentsArray: any[] = [];
      if (prompt) {
        contentsArray.push(prompt);
      }
      
      if (files && files.length > 0) {
        for (const f of files) {
          if (f.mimeType === 'text/plain') {
            const textContent = Buffer.from(f.data, 'base64').toString('utf-8');
            contentsArray.push(`\n\n--- Attached File: ${f.name} ---\n${textContent}`);
          } else {
            contentsArray.push({
              inlineData: { data: f.data, mimeType: f.mimeType }
            });
          }
        }
      }

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: contentsArray,
        config: {
          systemInstruction
        }
      });

      res.json({ text: response.text });
    } catch (e: any) {
      console.error(e);
      res.status(500).json({ error: e.message || 'Error communicating with AI' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
