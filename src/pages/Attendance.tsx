import React, { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, addDoc, serverTimestamp, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../contexts/AuthContext';
import { Plus, Trash2, CheckCircle2, XCircle, AlertCircle } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

interface Subject {
  id: string;
  name: string;
  classesAttended: number;
  classesTotal: number;
}

export default function Attendance() {
  const { currentUser } = useAuth();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [newSubName, setNewSubName] = useState('');

  useEffect(() => {
    if (!currentUser) return;
    const q = query(collection(db, 'subjects'), where('userId', '==', currentUser.uid));
    const unsub = onSnapshot(q, (snapshot) => {
      const data: Subject[] = [];
      snapshot.forEach(doc => data.push({ id: doc.id, ...doc.data() } as Subject));
      setSubjects(data.sort((a,b) => a.name.localeCompare(b.name)));
    });
    return unsub;
  }, [currentUser]);

  const handleAddSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !newSubName.trim()) return;
    try {
      await addDoc(collection(db, 'subjects'), {
        userId: currentUser.uid,
        name: newSubName.trim(),
        classesAttended: 0,
        classesTotal: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      setNewSubName('');
    } catch (e) {
      console.error(e);
    }
  };

  const updateAttendance = async (id: string, currentAttended: number, currentTotal: number, type: 'present' | 'absent') => {
    try {
      await updateDoc(doc(db, 'subjects', id), {
        classesTotal: currentTotal + 1,
        classesAttended: type === 'present' ? currentAttended + 1 : currentAttended,
        updatedAt: serverTimestamp()
      });
    } catch (e) {
      console.error(e);
    }
  };

  const handleDelete = async (id: string) => {
    if(confirm('Delete this subject?')) {
      await deleteDoc(doc(db, 'subjects', id));
    }
  };

  return (
    <div className="space-y-8 fade-in">
      <div>
        <h1 className="text-3xl font-bold tracking-tight mb-2 text-white">Attendance Tracker</h1>
        <p className="text-slate-400">Keep track of your classes to maintain a safe percentage (75%+).</p>
      </div>

      <div className="bg-white/5 border border-white/10 rounded-[32px] p-6 backdrop-blur-md">
        <form onSubmit={handleAddSubject} className="flex gap-4">
          <input
            type="text"
            value={newSubName}
            onChange={(e) => setNewSubName(e.target.value)}
            placeholder="E.g. Data Structures, Physics..."
            className="flex-1 bg-black/40 border border-white/10 rounded-2xl px-5 py-4 focus:outline-none focus:border-violet-500 transition-colors text-white text-sm"
          />
          <button type="submit" disabled={!newSubName.trim()} className="flex items-center gap-2 bg-white text-black hover:bg-slate-200 disabled:opacity-50 px-8 py-4 rounded-2xl font-bold transition">
            <Plus className="w-5 h-5" /> Add Subject
          </button>
        </form>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {subjects.map(sub => {
          const percentage = sub.classesTotal === 0 ? 100 : Math.round((sub.classesAttended / sub.classesTotal) * 100);
          const isLow = percentage < 75;
          const chartData = [
            { name: 'Attended', value: sub.classesAttended },
            { name: 'Missed', value: sub.classesTotal - sub.classesAttended }
          ];
          const COLORS = ['#8b5cf6', '#334155'];

          return (
            <div key={sub.id} className="bg-white/5 border border-white/10 rounded-[32px] p-6 relative group overflow-hidden backdrop-blur-md flex flex-col">
              <button 
                onClick={() => handleDelete(sub.id)}
                className="absolute top-4 right-4 p-2 text-slate-500 hover:text-red-400 bg-white/5 rounded-xl opacity-0 group-hover:opacity-100 transition"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              
              <h3 className="text-xl font-bold mb-6 pr-8 line-clamp-1 truncate text-white" title={sub.name}>{sub.name}</h3>
              
              <div className="flex items-center justify-between mb-8">
                <div className="text-center relative">
                  <div className="w-24 h-24">
                     {sub.classesTotal > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={chartData}
                            cx="50%"
                            cy="50%"
                            innerRadius={30}
                            outerRadius={40}
                            paddingAngle={5}
                            dataKey="value"
                            stroke="none"
                          >
                            {chartData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip contentStyle={{ borderRadius: '16px', border: '1px solid rgba(255,255,255,0.1)', background: '#0f0f15', color: '#fff' }} itemStyle={{ color: '#fff' }} />
                        </PieChart>
                      </ResponsiveContainer>
                     ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <div className="w-16 h-16 rounded-full border-4 border-white/5"></div>
                      </div>
                     )}
                  </div>
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                     <span className={`font-bold ${isLow ? 'text-red-400' : 'text-violet-400'}`}>
                        {percentage}%
                     </span>
                  </div>
                </div>
                
                <div className="flex-1 pl-6">
                  <p className="text-sm text-slate-400 mb-1">Total: <strong className="text-white">{sub.classesTotal}</strong></p>
                  <p className="text-sm text-slate-400 mb-1">Attended: <strong className="text-violet-400">{sub.classesAttended}</strong></p>
                  <p className="text-sm text-slate-400">Missed: <strong className="text-slate-300">{sub.classesTotal - sub.classesAttended}</strong></p>
                </div>
              </div>

               {isLow && sub.classesTotal > 0 && (
                <div className="flex items-center gap-2 text-red-300 bg-red-500/10 border border-red-500/20 p-3 rounded-xl text-sm mb-6">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <p>Below 75%. You need to attend the next classes.</p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 mt-auto">
                <button 
                  onClick={() => updateAttendance(sub.id, sub.classesAttended, sub.classesTotal, 'present')}
                  className="flex items-center justify-center gap-2 py-3 bg-white/5 hover:bg-white/10 border border-white/5 text-white rounded-xl font-medium transition text-sm"
                >
                  <CheckCircle2 className="w-4 h-4 text-violet-400" /> Present
                </button>
                <button 
                  onClick={() => updateAttendance(sub.id, sub.classesAttended, sub.classesTotal, 'absent')}
                  className="flex items-center justify-center gap-2 py-3 bg-white/5 hover:bg-white/10 border border-white/5 text-white rounded-xl font-medium transition text-sm"
                >
                  <XCircle className="w-4 h-4 text-slate-400" /> Absent
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
