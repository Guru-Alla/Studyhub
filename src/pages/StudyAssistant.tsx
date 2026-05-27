import React, { useState, useRef, useEffect } from 'react';
import Markdown from 'react-markdown';
import { Send, BrainCircuit, Loader2, Sparkles, Wand2, Paperclip, X, Globe } from 'lucide-react';

interface Message {
  role: 'user' | 'ai';
  content: string;
  files?: { name: string }[];
}

interface AttachedFile {
  file: File;
  data: string; // base64
}

export default function StudyAssistant() {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'ai', content: "Hi! I'm your friendly AI Study Assistant. I can answer questions, summarize your notes, or generate quizzes. How can I help you today?" }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<'chat' | 'summarize' | 'quiz'>('chat');
  const [language, setLanguage] = useState('English');
  const [attachedFiles, setAttachedFiles] = useState<AttachedFile[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      Array.from(e.target.files).forEach(file => {
        const reader = new FileReader();
        reader.onload = (event) => {
          if (event.target?.result) {
            const base64Data = (event.target.result as string).split(',')[1];
            setAttachedFiles(prev => [...prev, { file, data: base64Data }]);
          }
        };
        reader.readAsDataURL(file);
      });
    }
  };

  const removeFile = (index: number) => {
    setAttachedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!input.trim() && attachedFiles.length === 0) || loading) return;

    const userMessage = input;
    const currentFiles = [...attachedFiles];
    
    setMessages(prev => [
      ...prev, 
      { 
        role: 'user', 
        content: userMessage, 
        files: currentFiles.map(f => ({ name: f.file.name }))
      }
    ]);
    
    setInput('');
    setAttachedFiles([]);
    setLoading(true);

    try {
      const payloadFiles = currentFiles.map(f => ({
        name: f.file.name,
        mimeType: f.file.type,
        data: f.data
      }));

      const response = await fetch('/api/study-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          prompt: userMessage, 
          mode, 
          language,
          files: payloadFiles
        })
      });
      const data = await response.json();
      
      if (!response.ok) throw new Error(data.error || 'Server error');
      
      setMessages(prev => [...prev, { role: 'ai', content: data.text }]);
    } catch (err: any) {
      setMessages(prev => [...prev, { role: 'ai', content: `**Error:** ${err.message}` }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)]">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-white mb-1">AI Study Assistant</h1>
          <p className="text-slate-400 text-sm">Ask questions, attach files, or generate study materials instantly.</p>
        </div>
        <div className="flex gap-4">
          <div className="flex items-center gap-2 bg-white/5 border border-white/10 px-3 py-1 rounded-xl backdrop-blur-sm">
            <Globe className="w-4 h-4 text-slate-400" />
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="bg-transparent text-sm text-white focus:outline-none py-1 [&>option]:bg-slate-900"
            >
              <option value="English">English</option>
              <option value="Spanish">Spanish</option>
              <option value="French">French</option>
              <option value="German">German</option>
              <option value="Hindi">Hindi</option>
              <option value="Japanese">Japanese</option>
              <option value="Korean">Korean</option>
              <option value="Chinese">Chinese</option>
            </select>
          </div>
          <div className="flex bg-white/5 border border-white/10 p-1 rounded-xl backdrop-blur-sm">
            <button 
              onClick={() => setMode('chat')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition flex items-center gap-2 ${mode === 'chat' ? 'bg-white/10 text-white shadow-sm' : 'text-slate-400 hover:text-white'}`}
            >
              <BrainCircuit className="w-4 h-4" /> Chat
            </button>
            <button 
              onClick={() => setMode('summarize')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition flex items-center gap-2 ${mode === 'summarize' ? 'bg-white/10 text-white shadow-sm' : 'text-slate-400 hover:text-white'}`}
            >
              <Sparkles className="w-4 h-4" /> Summarize
            </button>
            <button 
              onClick={() => setMode('quiz')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition flex items-center gap-2 ${mode === 'quiz' ? 'bg-white/10 text-white shadow-sm' : 'text-slate-400 hover:text-white'}`}
            >
              <Wand2 className="w-4 h-4" /> Gen Quiz
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 bg-white/5 border border-white/10 rounded-[32px] backdrop-blur-md overflow-hidden flex flex-col relative">
        <div className="flex-1 overflow-y-auto p-8 space-y-6">
          {messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] rounded-2xl px-6 py-4 flex flex-col gap-2 ${
                msg.role === 'user' 
                  ? 'bg-gradient-to-tr from-violet-600 to-cyan-500 text-white rounded-tr-sm shadow-lg shadow-violet-500/20' 
                  : 'bg-black/40 border border-white/10 text-slate-200 rounded-tl-sm'
              }`}>
                {msg.role === 'ai' && (
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-8 h-8 rounded-lg bg-violet-500/20 flex-shrink-0 border border-violet-500/40 flex items-center justify-center">
                      <span className="text-white text-xs font-bold">AI</span>
                    </div>
                  </div>
                )}
                <div>
                  {msg.role === 'user' ? (
                    <div className="whitespace-pre-wrap">
                      {msg.files && msg.files.map((f, i) => (
                        <div key={i} className="mb-2 inline-flex items-center gap-1 bg-white/20 px-3 py-1 rounded-lg text-xs font-medium mr-2">
                          <Paperclip className="w-3 h-3" /> {f.name}
                        </div>
                      ))}
                      <div>{msg.content}</div>
                    </div>
                  ) : (
                    <div className="markdown-body prose prose-invert max-w-none text-sm leading-relaxed">
                      <Markdown>{msg.content}</Markdown>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="max-w-[80%] rounded-2xl bg-black/40 border border-white/10 rounded-tl-sm px-6 py-4 flex items-center gap-4 text-slate-400">
                <div className="w-8 h-8 rounded-lg bg-violet-500/20 flex-shrink-0 border border-violet-500/40 flex items-center justify-center">
                  <Loader2 className="w-4 h-4 text-violet-400 animate-spin" />
                </div>
                Processing request...
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
        
        <div className="p-4 bg-black/20 border-t border-white/10 flex flex-col gap-3">
          {attachedFiles.length > 0 && (
            <div className="flex flex-wrap gap-2 px-2">
              {attachedFiles.map((fileObj, idx) => (
                <div key={idx} className="flex items-center gap-2 bg-violet-500/20 border border-violet-500/30 text-violet-300 px-3 py-1.5 rounded-lg text-xs">
                  <Paperclip className="w-3 h-3" />
                  <span className="truncate max-w-[150px]">{fileObj.file.name}</span>
                  <button onClick={() => removeFile(idx)} className="hover:text-white transition-colors ml-1">
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
          <form onSubmit={handleSubmit} className="flex gap-4 items-center">
            <input 
              type="file" 
              multiple 
              accept="image/*,application/pdf,text/plain"
              className="hidden" 
              ref={fileInputRef}
              onChange={handleFileChange}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-12 h-12 bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 rounded-2xl flex items-center justify-center transition-colors flex-shrink-0"
            >
              <Paperclip className="w-5 h-5" />
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                mode === 'chat' ? "Ask me any study question..." :
                mode === 'summarize' ? "Paste notes or attach a file to summarize..." :
                "Enter a topic or attach a file for a quiz..."
              }
              className="flex-1 bg-black/40 border border-white/10 rounded-2xl px-5 py-4 text-sm text-white focus:outline-none focus:border-violet-500 transition-colors"
            />
            <button
              type="submit"
              disabled={loading || (!input.trim() && attachedFiles.length === 0)}
              className="bg-white text-black hover:bg-slate-200 px-6 py-4 rounded-2xl font-bold transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 flex-shrink-0"
            >
              <Send className="w-5 h-5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
