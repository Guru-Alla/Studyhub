# StudyHub

An AI-powered Student Productivity Platform designed for college students to organize, study, and thrive.

## Features

- **User Authentication**: Secure Google Sign-In powered by Firebase.
- **Dashboard**: A personalized hub with daily productivity statistics and motivational quotes.
- **AI Study Assistant**: Chat, summarize lecture notes, or generate quizzes instantly using server-side GenAI (`gemini-3.5-flash`).
- **Attendance Tracker**: Add subjects, log "Present" or "Absent", and monitor your percentages visually securely using Firebase Firestore. 
- **Study Planner**: Implement tasks categorized by low/medium/high priority, check them off, and utilize the built-in Pomodoro timer to enforce study blocks.
- **Notes Manager**: Rich text capabilities using Markdown. Write, edit, and categorize your study notes in a dual-pane responsive layout.
- **Responsive Navigation**: Full dark mode context engine with a modern glassmorphism Sidebar wrapper using Tailwind.

## Tech Stack
- Frontend: React + Vite + Tailwind CSS + Lucide React + Recharts
- Backend: Express + tsx + esbuild
- AI Services: Google Gemini API (`@google/genai`)
- Database: Firebase Firestore (+ Firebase Authentication)

## Getting Started

1. Install definitions using `npm install`.
2. Configure `.env` file containing `GEMINI_API_KEY` mapped from Google AI Studio.
3. Launch with `npm run dev` to preview locally.
4. App deploys statically and binds Express on port 3000 to match container routing (`npm run start`).

## Security Notes
All Firestore accesses are strictly provisioned under Attribute-Based Access Control (ABAC). Refer to `firestore.rules` where documents validate that `request.auth.uid` matches the required operation user bounds for robust PII integrity.
