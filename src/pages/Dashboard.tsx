import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Target, CheckCircle, Clock, BookOpen, Quote, FileText, ChevronRight } from 'lucide-react';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { Link } from 'react-router-dom';

interface Task {
  id: string;
  title: string;
  status: 'pending' | 'completed';
  priority: 'low' | 'medium' | 'high';
  createdAt?: any;
}

interface Note {
  id: string;
  title: string;
  content: string;
  category: string;
  updatedAt?: any;
}

interface Subject {
  id: string;
  name: string;
  classesAttended: number;
  classesTotal: number;
}

const QUOTES = [
  { text: "Success is not final, failure is not fatal: it is the courage to continue that counts.", author: "Winston Churchill" },
  { text: "The only limit to our realization of tomorrow will be our doubts of today.", author: "Franklin D. Roosevelt" },
  { text: "It always seems impossible until it's done.", author: "Nelson Mandela" },
  { text: "Procrastination is the thief of time. Collar him.", author: "Charles Dickens" },
  { text: "You don't have to be great to start, but you have to start to be great.", author: "Zig Ziglar" },
  { text: "Live as if you were to die tomorrow. Learn as if you were to live forever.", author: "Mahatma Gandhi" },
  { text: "I find that the harder I work, the more luck I seem to have.", author: "Thomas Jefferson" }
];

export default function Dashboard() {
  const { currentUser } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);

  // Get greeting based on time of day
  const getGreeting = () => {
    const hrs = new Date().getHours();
    if (hrs < 12) return 'Good morning';
    if (hrs < 17) return 'Good afternoon';
    return 'Good evening';
  };

  // Select quote of the day
  const getQuoteOfTheDay = () => {
    const day = new Date().getDate();
    return QUOTES[day % QUOTES.length];
  };

  useEffect(() => {
    if (!currentUser) return;

    // Fetch Tasks
    const tasksQuery = query(collection(db, 'tasks'), where('userId', '==', currentUser.uid));
    const unsubTasks = onSnapshot(tasksQuery, (snapshot) => {
      const data: Task[] = [];
      snapshot.forEach(doc => data.push({ id: doc.id, ...doc.data() } as Task));
      setTasks(data);
    });

    // Fetch Notes
    const notesQuery = query(collection(db, 'notes'), where('userId', '==', currentUser.uid));
    const unsubNotes = onSnapshot(notesQuery, (snapshot) => {
      const data: Note[] = [];
      snapshot.forEach(doc => data.push({ id: doc.id, ...doc.data() } as Note));
      setNotes(data);
    });

    // Fetch Subjects
    const subjectsQuery = query(collection(db, 'subjects'), where('userId', '==', currentUser.uid));
    const unsubSubjects = onSnapshot(subjectsQuery, (snapshot) => {
      const data: Subject[] = [];
      snapshot.forEach(doc => data.push({ id: doc.id, ...doc.data() } as Subject));
      setSubjects(data);
    });

    return () => {
      unsubTasks();
      unsubNotes();
      unsubSubjects();
    };
  }, [currentUser]);

  // Calculations
  const completedTasksCount = tasks.filter(t => t.status === 'completed').length;
  const pendingTasks = tasks.filter(t => t.status === 'pending');
  const activeSubjectsCount = subjects.length;

  let totalAttended = 0;
  let totalClasses = 0;
  subjects.forEach(s => {
    totalAttended += s.classesAttended;
    totalClasses += s.classesTotal;
  });
  const avgAttendance = totalClasses === 0 ? 100 : Math.round((totalAttended / totalClasses) * 100);

  // Sorting
  // Sort notes by updatedAt desc, fallback to createdAt or id
  const recentNotes = [...notes]
    .sort((a, b) => {
      const timeA = a.updatedAt?.seconds || 0;
      const timeB = b.updatedAt?.seconds || 0;
      return timeB - timeA;
    })
    .slice(0, 3);

  // Sort upcoming tasks by priority (high > medium > low), then by date/id
  const priorityWeights = { high: 3, medium: 2, low: 1 };
  const upcomingTasks = [...pendingTasks]
    .sort((a, b) => priorityWeights[b.priority] - priorityWeights[a.priority])
    .slice(0, 3);

  const stats = [
    { title: 'Tasks Completed', value: `${completedTasksCount}`, icon: CheckCircle, color: 'bg-emerald-500', shadow: 'shadow-emerald-500/20' },
    { title: 'Pending Tasks', value: `${pendingTasks.length}`, icon: Clock, color: 'bg-blue-500', shadow: 'shadow-blue-500/20' },
    { title: 'Avg Attendance', value: `${avgAttendance}%`, icon: Target, color: avgAttendance < 75 ? 'bg-red-500' : 'bg-violet-500', shadow: avgAttendance < 75 ? 'shadow-red-500/20' : 'shadow-violet-500/20' },
    { title: 'Active Subjects', value: `${activeSubjectsCount}`, icon: BookOpen, color: 'bg-amber-500', shadow: 'shadow-amber-500/20' },
  ];

  const currentQuote = getQuoteOfTheDay();

  return (
    <div className="space-y-8 fade-in flex flex-col h-full">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-1">
            {getGreeting()}, {currentUser?.displayName?.split(' ')[0] || 'Student'}.
          </h1>
          <p className="text-slate-400 text-sm">Ready for another day of high-efficiency learning?</p>
        </div>
      </header>

      {/* Dynamic Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 tracking-wide">
        {stats.map((stat, i) => (
          <div key={i} className="bg-white/5 border border-white/10 p-5 rounded-3xl backdrop-blur-md flex items-center gap-4 hover:border-white/20 transition-colors">
            <div className={`${stat.color} w-14 h-14 rounded-xl flex items-center justify-center text-white shadow-xl ${stat.shadow}`}>
              <stat.icon className="w-6 h-6" />
            </div>
            <div>
              <p className="text-slate-400 text-xs mb-1 font-medium">{stat.title}</p>
              <h3 className="text-2xl font-bold text-white tracking-tight">{stat.value}</h3>
            </div>
          </div>
        ))}
      </div>

      {/* Quote Banner */}
      <div className="bg-gradient-to-br from-violet-600/20 to-cyan-500/20 border border-violet-500/30 rounded-3xl p-8 text-white relative overflow-hidden backdrop-blur-md">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-5 rounded-full blur-3xl -mr-20 -mt-20"></div>
        <Quote className="w-8 h-8 mb-4 text-violet-400 opacity-60" />
        <h2 className="text-xl md:text-2xl font-semibold tracking-wide mb-2 text-white">
          "{currentQuote.text}"
        </h2>
        <p className="text-slate-400 text-sm font-medium">— {currentQuote.author}</p>
      </div>

      {/* Recent Activity Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 flex-1 min-h-0">
        {/* Recent Notes */}
        <div className="bg-white/5 border border-white/10 rounded-3xl p-6 backdrop-blur-md flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-white">Recent Notes</h3>
            {notes.length > 0 && (
              <Link to="/notes" className="text-xs text-violet-400 hover:text-violet-300 font-medium flex items-center gap-1">
                View all <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
          
          <div className="flex-1 flex flex-col justify-start">
            {recentNotes.length > 0 ? (
              <div className="space-y-3 w-full">
                {recentNotes.map((note) => (
                  <Link
                    key={note.id}
                    to="/notes"
                    state={{ noteId: note.id }}
                    className="flex items-center justify-between p-4 bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/10 rounded-2xl transition-all group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center text-violet-400">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-white truncate">{note.title}</p>
                        <p className="text-[10px] text-slate-400 mt-0.5 uppercase tracking-wider font-semibold">{note.category}</p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-white transition-colors" />
                  </Link>
                ))}
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-slate-500 text-sm py-8">
                <BookOpen className="w-10 h-10 mb-3 opacity-20" />
                <p className="mb-4">No recent notes found.</p>
                <Link
                  to="/notes"
                  className="px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-white rounded-xl text-xs font-semibold transition"
                >
                  Create a Note
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Upcoming Tasks */}
        <div className="bg-white/5 border border-white/10 rounded-3xl p-6 backdrop-blur-md flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-white">Upcoming Tasks</h3>
            {tasks.length > 0 && (
              <Link to="/planner" className="text-xs text-violet-400 hover:text-violet-300 font-medium flex items-center gap-1">
                Open Planner <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>

          <div className="flex-1 flex flex-col justify-start">
            {upcomingTasks.length > 0 ? (
              <div className="space-y-3 w-full">
                {upcomingTasks.map((task) => {
                  const badgeColor =
                    task.priority === 'high' ? 'bg-red-500/10 text-red-400 border-red-500/20' :
                    task.priority === 'medium' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                    'bg-slate-500/10 text-slate-400 border-slate-500/20';

                  return (
                    <div
                      key={task.id}
                      className="flex items-center justify-between p-4 bg-white/5 border border-white/5 rounded-2xl"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-5 h-5 rounded-md border border-white/20 flex items-center justify-center">
                          {/* Circle matching list styling */}
                          <div className="w-2.5 h-2.5 rounded-full bg-slate-500/30"></div>
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-white truncate">{task.title}</p>
                          <span className={`inline-block text-[9px] px-2 py-0.5 mt-1 rounded border uppercase font-bold tracking-wider ${badgeColor}`}>
                            {task.priority} Priority
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-slate-500 text-sm py-8">
                <CheckCircle className="w-10 h-10 mb-3 opacity-20" />
                <p className="mb-4">All caught up!</p>
                <Link
                  to="/planner"
                  className="px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-white rounded-xl text-xs font-semibold transition"
                >
                  Add a Task
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
