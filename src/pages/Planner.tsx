import React, { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, addDoc, serverTimestamp, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../contexts/AuthContext';
import { Plus, CheckCircle2, Circle, Clock, Trash2, Calendar, GripVertical } from 'lucide-react';
import { format } from 'date-fns';

interface Task {
  id: string;
  title: string;
  description: string;
  status: 'pending' | 'completed';
  priority: 'low' | 'medium' | 'high';
}

export default function Planner() {
  const { currentUser } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<'low'|'medium'|'high'>('medium');

  // Pomodoro state
  const [time, setTime] = useState(25 * 60);
  const [isActive, setIsActive] = useState(false);
  const [isBreak, setIsBreak] = useState(false);

  useEffect(() => {
    let interval: any = null;
    if (isActive && time > 0) {
      interval = setInterval(() => {
        setTime((time) => time - 1);
      }, 1000);
    } else if (time === 0) {
      setIsActive(false);
      if(!isBreak) {
        setTime(5 * 60);
        setIsBreak(true);
        alert('Pomodoro session complete! Take a 5 minute break.');
      } else {
        setTime(25 * 60);
        setIsBreak(false);
        alert('Break is over! Ready for the next session?');
      }
    }
    return () => clearInterval(interval);
  }, [isActive, time, isBreak]);

  const toggleTimer = () => setIsActive(!isActive);
  const resetTimer = () => {
    setIsActive(false);
    setTime(isBreak ? 5 * 60 : 25 * 60);
  };

  useEffect(() => {
    if (!currentUser) return;
    const q = query(collection(db, 'tasks'), where('userId', '==', currentUser.uid));
    const unsub = onSnapshot(q, (snapshot) => {
      const data: Task[] = [];
      snapshot.forEach(doc => data.push({ id: doc.id, ...doc.data() } as Task));
      setTasks(data.sort((a,b) => {
        if(a.status === b.status) {
           const pA = a.priority === 'high' ? 3 : a.priority === 'medium' ? 2 : 1;
           const pB = b.priority === 'high' ? 3 : b.priority === 'medium' ? 2 : 1;
           return pB - pA;
        }
        return a.status === 'completed' ? 1 : -1;
      }));
    });
    return unsub;
  }, [currentUser]);

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !title.trim()) return;
    try {
      await addDoc(collection(db, 'tasks'), {
        userId: currentUser.uid,
        title: title.trim(),
        description: '',
        status: 'pending',
        priority,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      setTitle('');
    } catch (e) {
      console.error(e);
    }
  };

  const toggleTask = async (id: string, currentStatus: string) => {
    await updateDoc(doc(db, 'tasks', id), {
      status: currentStatus === 'pending' ? 'completed' : 'pending',
      updatedAt: serverTimestamp()
    });
  };

  const deleteTask = async (id: string) => {
    if(confirm('Delete this task?')) {
      await deleteDoc(doc(db, 'tasks', id));
    }
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const priorityColors = {
    low: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
    medium: 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400',
    high: 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400'
  };

  return (
    <div className="flex gap-8 h-[calc(100vh-8rem)] fade-in">
      <div className="flex-1 flex flex-col space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-2 text-white">Study Planner</h1>
          <p className="text-slate-400">Organize your tasks and focus with the Pomodoro technique.</p>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-[32px] p-6 backdrop-blur-md">
          <form onSubmit={handleAddTask} className="flex gap-4">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Add a new task..."
              className="flex-1 bg-black/40 border border-white/10 rounded-2xl px-5 py-4 focus:outline-none focus:border-violet-500 transition-colors text-white text-sm"
            />
            <select 
              value={priority} 
              onChange={e => setPriority(e.target.value as any)}
              className="bg-black/40 border border-white/10 rounded-2xl px-5 py-4 focus:outline-none focus:border-violet-500 transition-colors text-white text-sm"
            >
              <option value="low">Low Priority</option>
              <option value="medium">Medium Priority</option>
              <option value="high">High Priority</option>
            </select>
            <button type="submit" disabled={!title.trim()} className="bg-white text-black hover:bg-slate-200 px-6 py-4 rounded-2xl font-bold transition disabled:opacity-50">
              <Plus className="w-5 h-5" />
            </button>
          </form>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-[32px] backdrop-blur-md flex-1 overflow-hidden flex flex-col">
          <div className="px-6 py-6 border-b border-white/10 flex items-center justify-between">
            <h2 className="font-semibold text-white">Priority Tasks</h2>
            <span className="text-xs font-semibold text-violet-400 bg-violet-500/10 px-3 py-1 rounded-lg border border-violet-500/20">{tasks.filter(t => t.status === 'completed').length} / {tasks.length} Completed</span>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {tasks.map(task => (
              <div 
                key={task.id} 
                className={`flex items-start gap-3 p-4 rounded-2xl border transition-all ${
                  task.status === 'completed' ? 'opacity-50 bg-white/5 border-white/5' : 'bg-white/5 border-white/10 group'
                }`}
              >
                <button onClick={() => toggleTask(task.id, task.status)} className={`flex-shrink-0 mt-0.5 rounded-md flex items-center justify-center transition-colors ${
                  task.status === 'completed' ? 'w-5 h-5 bg-violet-500 border border-violet-500 text-white' : 'w-5 h-5 border border-white/30 hover:border-violet-500'
                }`}>
                  {task.status === 'completed' && <CheckCircle2 className="w-3 h-3" strokeWidth={3} />}
                </button>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium ${task.status === 'completed' ? 'line-through text-slate-500' : 'text-white'}`}>{task.title}</p>
                  <p className="text-[10px] text-slate-400 mt-1 uppercase font-semibold tracking-wider">{task.priority} Priority</p>
                </div>
                <div className="flex items-center gap-3 relative">
                   <button onClick={() => deleteTask(task.id)} className={`p-2 text-slate-400 hover:text-red-400 transition-opacity rounded-lg ${task.status === 'completed' ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                     <Trash2 className="w-4 h-4" />
                   </button>
                </div>
              </div>
            ))}
            {tasks.length === 0 && (
              <div className="h-full flex items-center justify-center text-slate-500 text-sm">
                No tasks yet. Add one above!
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="w-80 flex flex-col space-y-6">
        <div className="bg-[#0f0f15] border border-white/10 rounded-[32px] p-8 text-center relative overflow-hidden backdrop-blur-md">
          <p className="text-xs text-slate-500 font-bold uppercase tracking-widest mb-8">{isBreak ? 'Break Session' : 'Deep Study Mode'}</p>
          
          <div className="relative w-40 h-40 mx-auto mb-8">
            <svg className="w-full h-full -rotate-90">
              <circle cx="80" cy="80" r="72" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-white/5" />
              <circle 
                cx="80" 
                cy="80" 
                r="72" 
                stroke="currentColor" 
                strokeWidth="8" 
                fill="transparent" 
                strokeDasharray={452}
                strokeDashoffset={452 - (452 * (time / (isBreak ? 5 * 60 : 25 * 60)))}
                className={`${isBreak ? 'text-cyan-400' : 'text-violet-500'} transition-all duration-1000 ease-linear shadow-glow drop-shadow-[0_0_15px_rgba(139,92,246,0.5)]`} 
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-4xl font-bold text-white tracking-tighter tabular-nums">{formatTime(time)}</span>
            </div>
          </div>
          
          <div className="flex justify-center gap-4">
            <button 
              onClick={resetTimer}
              className="px-6 py-3 bg-white/5 border border-white/10 hover:bg-white/10 text-white rounded-xl text-sm font-semibold transition-colors"
            >
              Reset
            </button>
            <button 
              onClick={toggleTimer}
              className={`px-8 py-3 rounded-xl text-sm font-bold transition-all ${
                isActive ? 'bg-white/10 text-white border border-white/20' : 'bg-white text-black hover:bg-slate-200'
              }`}
            >
              {isActive ? 'Pause' : 'Start'}
            </button>
          </div>
        </div>

        <div className="bg-gradient-to-br from-violet-600/10 to-cyan-500/10 border border-white/10 rounded-[32px] p-6 text-white backdrop-blur-md">
          <h3 className="font-semibold text-sm mb-6 uppercase tracking-wider text-slate-400">Study Stats</h3>
          <div className="space-y-6">
            <div>
               <div className="flex justify-between text-xs mb-2 font-bold uppercase tracking-wider text-slate-300">
                 <span>Productivity</span>
                 <span className="text-violet-400">85%</span>
               </div>
               <div className="w-full bg-black/40 rounded-full h-1.5 overflow-hidden">
                 <div className="bg-violet-500 h-full rounded-full" style={{ width: '85%' }}></div>
               </div>
            </div>
            <div>
               <div className="flex justify-between text-xs mb-2 font-bold uppercase tracking-wider text-slate-300">
                 <span>Weekly Goal</span>
                 <span className="text-cyan-400">12 / 15 hrs</span>
               </div>
               <div className="w-full bg-black/40 rounded-full h-1.5 overflow-hidden">
                 <div className="bg-cyan-500 h-full rounded-full" style={{ width: '80%' }}></div>
               </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
