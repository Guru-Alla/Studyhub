/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth, AuthProvider } from './contexts/AuthContext';
import Sidebar from './components/Sidebar';
import Login from './pages/Login';

// Placeholders for routes
import Dashboard from './pages/Dashboard';
import StudyAssistant from './pages/StudyAssistant';
import Notes from './pages/Notes';
import Attendance from './pages/Attendance';
import Planner from './pages/Planner';

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const { currentUser } = useAuth();
  return currentUser ? <>{children}</> : <Navigate to="/login" />;
}

function MainLayout() {
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('theme') === 'dark' || 
      (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches);
  });

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  return (
    <div className="flex h-screen w-full bg-[#050508] text-slate-200 font-sans transition-colors relative overflow-hidden">
      {/* Background Atmospheric Glows */}
      <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] bg-violet-600/10 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-cyan-500/10 rounded-full blur-[100px] pointer-events-none"></div>
      
      <Sidebar darkMode={darkMode} setDarkMode={setDarkMode} />
      <main className="flex-1 ml-64 p-8 overflow-y-auto h-screen relative z-10">
        <div className="max-w-6xl mx-auto flex flex-col gap-8 h-full">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/assistant" element={<StudyAssistant />} />
            <Route path="/notes" element={<Notes />} />
            <Route path="/attendance" element={<Attendance />} />
            <Route path="/planner" element={<Planner />} />
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </div>
      </main>
      
      {/* Universal Floating Action Button Placeholder (optional layout polish) */}
      <div className="absolute bottom-8 right-8 z-20 pointer-events-none hidden lg:block">
        <div className="w-14 h-14 bg-gradient-to-tr from-violet-600 to-cyan-500 rounded-full flex items-center justify-center text-white shadow-2xl shadow-violet-600/30 ring-4 ring-black opacity-20">
          {/* Decorative element matching the immersive UI */}
        </div>
      </div>
    </div>
  );
}

function AppRoutes() {
  const { currentUser } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={currentUser ? <Navigate to="/" /> : <Login />} />
      <Route path="/*" element={<PrivateRoute><MainLayout /></PrivateRoute>} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
