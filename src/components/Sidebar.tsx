import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  LayoutDashboard,
  BrainCircuit,
  BookOpenCheck,
  CalendarCheck2,
  FileText,
  LogOut,
  Moon,
  Sun
} from 'lucide-react';

interface SidebarProps {
  darkMode: boolean;
  setDarkMode: (val: boolean) => void;
}

export default function Sidebar({ darkMode, setDarkMode }: SidebarProps) {
  const { logOut, currentUser } = useAuth();

  const navItems = [
    { name: 'Dashboard', icon: LayoutDashboard, path: '/' },
    { name: 'AI Assistant', icon: BrainCircuit, path: '/assistant' },
    { name: 'Notes', icon: FileText, path: '/notes' },
    { name: 'Attendance', icon: BookOpenCheck, path: '/attendance' },
    { name: 'Planner', icon: CalendarCheck2, path: '/planner' },
  ];

  return (
    <aside className="w-64 h-full border-r border-white/5 bg-black/20 backdrop-blur-md flex flex-col pt-6 pb-6 px-4 z-20 fixed left-0 top-0">
      <div className="flex items-center gap-3 px-2 mb-10">
        <div className="w-8 h-8 bg-gradient-to-tr from-violet-600 to-cyan-400 rounded-lg flex items-center justify-center text-white shadow-lg shadow-violet-500/20">
          <BookOpenCheck className="w-5 h-5" />
        </div>
        <h1 className="text-xl font-bold tracking-tight text-white">StudyHub</h1>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium border ${
                isActive
                  ? 'bg-white/5 text-white border-white/10 shadow-lg'
                  : 'text-slate-400 border-transparent hover:text-white hover:bg-white/5'
              }`
            }
          >
            <item.icon className="w-5 h-5" />
            {item.name}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto pt-6">
        <div className="p-4 rounded-2xl bg-gradient-to-br from-violet-600/20 to-cyan-500/20 border border-violet-500/30 mb-6">
          <p className="text-xs text-violet-300 font-semibold mb-1 uppercase tracking-wider">Pro Plan</p>
          <p className="text-sm text-white mb-3">Get 200 more AI tokens</p>
          <button className="w-full py-2 bg-white text-black text-xs font-bold rounded-lg shadow-xl shadow-white/5 hover:bg-slate-200 transition">Upgrade Now</button>
        </div>

        <div className="flex items-center gap-3 px-2 mb-2">
          {currentUser?.photoURL ? (
            <img src={currentUser.photoURL} alt="Avatar" className="w-9 h-9 rounded-full bg-slate-800 border-2 border-violet-500 p-0.5" />
          ) : (
            <div className="w-9 h-9 rounded-full border-2 border-violet-500 p-0.5">
               <div className="w-full h-full rounded-full bg-slate-800 flex items-center justify-center text-xs font-bold text-white">
                 {currentUser?.displayName?.[0] || 'U'}
               </div>
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-white truncate">
              {currentUser?.displayName}
            </p>
            <p className="text-[10px] text-emerald-400 truncate">Premium User</p>
          </div>
        </div>
        <button
          onClick={logOut}
          className="w-full flex items-center gap-3 px-2 py-2 text-slate-400 hover:text-red-400 transition font-medium text-sm mt-3"
        >
          <LogOut className="w-4 h-4" />
          Log Out
        </button>
      </div>
    </aside>
  );
}
