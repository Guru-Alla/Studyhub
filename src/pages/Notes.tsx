import React, { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, addDoc, serverTimestamp, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../contexts/AuthContext';
import { Plus, Trash2, Edit3, Save, X } from 'lucide-react';
import Markdown from 'react-markdown';
import { useLocation } from 'react-router-dom';

interface Note {
  id: string;
  title: string;
  content: string;
  category: string;
}

export default function Notes() {
  const { currentUser } = useAuth();
  const [notes, setNotes] = useState<Note[]>([]);
  const [activeNote, setActiveNote] = useState<Note | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [search, setSearch] = useState('');
  const location = useLocation();

  useEffect(() => {
    if (!currentUser) return;
    const q = query(collection(db, 'notes'), where('userId', '==', currentUser.uid));
    const unsub = onSnapshot(q, (snapshot) => {
      const data: Note[] = [];
      snapshot.forEach(doc => data.push({ id: doc.id, ...doc.data() } as Note));
      const sorted = data.sort((a,b) => a.title.localeCompare(b.title));
      setNotes(sorted);
      
      // Select note from navigation state if present
      if (location.state?.noteId) {
        const matchingNote = sorted.find(n => n.id === location.state.noteId);
        if (matchingNote) {
          setActiveNote(matchingNote);
        }
      }
    });
    return unsub;
  }, [currentUser, location.state]);

  const handleCreateNew = () => {
    setActiveNote(null);
    setEditTitle('');
    setEditContent('');
    setEditCategory('General');
    setIsEditing(true);
  };

  const handleSave = async () => {
    if (!currentUser || !editTitle.trim()) return;
    try {
      if (activeNote) {
        await updateDoc(doc(db, 'notes', activeNote.id), {
          title: editTitle,
          content: editContent,
          category: editCategory,
          updatedAt: serverTimestamp()
        });
      } else {
        const docRef = await addDoc(collection(db, 'notes'), {
          userId: currentUser.uid,
          title: editTitle,
          content: editContent,
          category: editCategory,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        setActiveNote({ id: docRef.id, title: editTitle, content: editContent, category: editCategory });
      }
      setIsEditing(false);
    } catch (e) {
      console.error(e);
      alert('Error saving note.');
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if(confirm('Delete this note?')) {
      await deleteDoc(doc(db, 'notes', id));
      if(activeNote?.id === id) setActiveNote(null);
    }
  };

  const filteredNotes = notes.filter(n => n.title.toLowerCase().includes(search.toLowerCase()) || n.category.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="flex h-[calc(100vh-8rem)] gap-6 fade-in">
      {/* Sidebar List */}
      <div className="w-1/3 bg-white/5 border border-white/10 rounded-[32px] backdrop-blur-md flex flex-col overflow-hidden">
        <div className="p-6 border-b border-white/10 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-white">My Notes</h2>
            <button onClick={handleCreateNew} className="p-2 bg-white/10 text-white rounded-lg hover:bg-white/20 transition">
              <Plus className="w-5 h-5" />
            </button>
          </div>
          <input 
            type="text" 
            placeholder="Search notes..." 
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-violet-500 transition-colors text-white"
          />
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {filteredNotes.map(n => (
            <div 
              key={n.id} 
              onClick={() => { setActiveNote(n); setIsEditing(false); }}
              className={`p-4 cursor-pointer rounded-2xl flex items-center justify-between group transition-colors border ${activeNote?.id === n.id ? 'bg-gradient-to-br from-violet-600/20 to-cyan-500/20 border-violet-500/50' : 'bg-white/5 border-white/5 hover:bg-white/10 hover:border-white/10'}`}
            >
              <div className="min-w-0">
                <p className="font-medium text-white truncate">{n.title}</p>
                <p className="text-[10px] text-slate-400 mt-1 uppercase tracking-wider font-semibold">{n.category}</p>
              </div>
              <button onClick={(e) => handleDelete(n.id, e)} className="p-2 text-slate-400 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
          {filteredNotes.length === 0 && (
            <div className="p-8 text-center text-slate-400 text-sm">No notes found.</div>
          )}
        </div>
      </div>

      {/* Editor / Viewer */}
      <div className="flex-1 bg-white/5 border border-white/10 rounded-[32px] backdrop-blur-md overflow-hidden relative flex flex-col">
        {isEditing ? (
          <div className="p-8 flex flex-col h-full bg-transparent">
            <div className="flex items-center justify-between mb-8">
              <input 
                value={editTitle}
                onChange={e => setEditTitle(e.target.value)}
                placeholder="Note Title"
                className="text-3xl font-bold bg-transparent border-none text-white focus:outline-none focus:ring-0 placeholder-white/30 truncate"
              />
              <div className="flex items-center gap-3">
                <button onClick={() => setIsEditing(false)} className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-white/10 text-white hover:bg-white/5 transition font-semibold text-sm">
                  <X className="w-4 h-4" /> Cancel
                </button>
                <button onClick={handleSave} className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-black hover:bg-slate-200 transition font-bold text-sm">
                  <Save className="w-4 h-4" /> Save
                </button>
              </div>
            </div>
            <input 
              value={editCategory}
              onChange={e => setEditCategory(e.target.value)}
              placeholder="Category (e.g., Biology, CS101)"
              className="mb-8 px-4 py-2 text-sm bg-black/40 border border-white/10 rounded-xl w-64 focus:outline-none focus:border-violet-500 text-white"
            />
            <textarea
              value={editContent}
              onChange={e => setEditContent(e.target.value)}
              placeholder="Start typing your markdown notes here..."
              className="flex-1 w-full resize-none p-6 bg-black/20 border border-white/5 rounded-2xl focus:outline-none focus:border-violet-500/50 text-slate-200 font-mono text-sm leading-relaxed"
            />
          </div>
        ) : activeNote ? (
          <div className="p-8 overflow-y-auto">
            <div className="flex items-start justify-between mb-8 pb-6 border-b border-white/10">
              <div>
                <h1 className="text-4xl font-bold tracking-tight text-white mb-3">{activeNote.title}</h1>
                <span className="px-3 py-1 bg-white/10 text-white text-xs rounded-lg font-semibold tracking-wider uppercase border border-white/10">{activeNote.category}</span>
              </div>
              <button 
                onClick={() => {
                  setEditTitle(activeNote.title);
                  setEditContent(activeNote.content);
                  setEditCategory(activeNote.category);
                  setIsEditing(true);
                }}
                className="flex items-center gap-2 px-5 py-2.5 border border-white/10 text-white hover:bg-white/10 rounded-xl transition font-semibold text-sm"
              >
                <Edit3 className="w-4 h-4" /> Edit
              </button>
            </div>
            <div className="markdown-body prose prose-invert max-w-none">
              <Markdown>{activeNote.content || '*Empty note*'}</Markdown>
            </div>
          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-slate-400">
            <div className="w-24 h-24 mb-6 relative">
              <div className="absolute inset-0 bg-violet-600/20 rounded-full animate-pulse blur-xl"></div>
              <FileIcon className="w-12 h-12 absolute inset-0 m-auto text-violet-400" />
            </div>
            <p className="text-lg font-medium text-white mb-2">Select a note to view</p>
            <p className="text-sm">or create a new one to get started.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function FileIcon(props: any) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
      <polyline points="14 2 14 8 20 8" />
    </svg>
  );
}
