import React, { useState, useEffect } from 'react';
import { 
  collection, 
  query, 
  orderBy, 
  addDoc, 
  serverTimestamp, 
  onSnapshot,
  where
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../lib/firebase';
import { useAuth } from '../App';
import { SharedFile, Category } from '../types';
import { 
  Search, 
  File, 
  Share2, 
  ChevronDown,
  Link as LinkIcon,
  ExternalLink
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';

const CATEGORIES: Category[] = ['Math', 'ph', 'cs220', 'cs225', 'cs235', 'cs230', 'cs250', 'cs270'];
const SHARED_DRIVE_URL = "https://drive.google.com/drive/folders/1eCnE8p9O5swm7rsB81ExDBapY-PBDFFi?usp=sharing";

export default function Documents() {
  const { profile } = useAuth();
  const [files, setFiles] = useState<SharedFile[]>([]);
  const [isAddingLink, setIsAddingLink] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [newFile, setNewFile] = useState({ name: '', category: 'Math' as Category });
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<Category | 'All'>('All');

  useEffect(() => {
    const q = activeCategory === 'All' 
      ? query(collection(db, 'files'), orderBy('timestamp', 'desc'))
      : query(collection(db, 'files'), where('category', '==', activeCategory), orderBy('timestamp', 'desc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as SharedFile[];
      setFiles(fs);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'files');
    });

    return unsubscribe;
  }, [activeCategory]);

  const handleAddLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !newFile.name) return;

    setIsUploading(true);
    try {
      await addDoc(collection(db, 'files'), {
        name: newFile.name,
        url: SHARED_DRIVE_URL,
        category: newFile.category,
        uploadedBy: profile.name,
        uploadedByUid: profile.uid,
        timestamp: serverTimestamp(),
        size: 0
      });

      setIsAddingLink(false);
      setNewFile({ name: '', category: 'Math' as Category });
      alert('Document logic added! Others can now see what you uploaded to the Drive folder.');
    } catch (error: any) {
       handleFirestoreError(error, OperationType.CREATE, 'files');
    } finally {
      setIsUploading(false);
    }
  };

  const filteredFiles = files.filter(f => 
    f.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const shareToWhatsapp = (file: SharedFile) => {
    const text = `📚 *DropChat Resource Added*\n\nModule: ${file.category}\nDocument: ${file.name}\nView in Group Folder: ${SHARED_DRIVE_URL}`;
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
        <div>
          <h1 className="text-4xl font-bold mb-4 flex items-center gap-3">
            <span className="text-green-500">IT</span> Resources
          </h1>
          <p className="text-zinc-500 max-w-md">
            All files are stored in our shared Google Drive. Upload your docs there, then log the name here.
          </p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          <a 
            href={SHARED_DRIVE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-green-500 text-black hover:bg-green-400 transition-all font-bold"
          >
            <ExternalLink className="w-4 h-4" />
            Open Group Drive
          </a>
          <button 
            onClick={() => setIsAddingLink(true)}
            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-white text-black hover:bg-zinc-200 transition-all font-bold"
          >
            <Share2 className="w-4 h-4" />
            Log New Upload
          </button>
        </div>
      </div>

      {/* Add Log Modal */}
      <AnimatePresence>
        {isAddingLink && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-zinc-900 border border-white/10 p-8 rounded-2xl w-full max-w-md"
            >
              <h2 className="text-2xl font-bold mb-2">Log Your Upload</h2>
              <p className="text-zinc-500 text-sm mb-6 underline">Ensure you have already uploaded the file to the drive first!</p>
              
              <form onSubmit={handleAddLog} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-zinc-500 uppercase mb-2">Exact Document Name</label>
                  <input
                    type="text"
                    required
                    className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-green-500"
                    placeholder="e.g. Calculus Assignment 2.pdf"
                    value={newFile.name}
                    onChange={e => setNewFile({...newFile, name: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-500 uppercase mb-2">Module Category</label>
                  <select
                    className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-green-500 appearance-none"
                    value={newFile.category}
                    onChange={e => setNewFile({...newFile, category: e.target.value as Category})}
                  >
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setIsAddingLink(false)}
                    className="flex-1 px-6 py-3 border border-white/10 rounded-xl hover:bg-zinc-800 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isUploading}
                    className="flex-1 px-6 py-3 bg-white text-black font-bold rounded-xl hover:bg-zinc-200 disabled:opacity-50 text-sm"
                  >
                    {isUploading ? 'Adding...' : 'Confirm Log'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Controls */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 mb-8">
        <div className="md:col-span-8 relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500 w-5 h-5" />
          <input
            type="text"
            className="w-full bg-zinc-900 border border-white/10 rounded-xl px-12 py-3 focus:outline-none focus:border-green-500 transition-all text-white"
            placeholder="Search documents..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <div className="md:col-span-4 flex gap-2">
          <div className="flex-1 relative group">
             <select 
               className="w-full appearance-none bg-zinc-900 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-green-500 transition-all text-white cursor-pointer"
               value={activeCategory}
               onChange={(e) => setActiveCategory(e.target.value as any)}
             >
               <option value="All">All Modules</option>
               {CATEGORIES.map(c => (
                 <option key={c} value={c}>{c}</option>
               ))}
             </select>
             <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Categories Horizontal Scroll */}
      <div className="flex gap-2 overflow-x-auto pb-4 mb-8 scrollbar-hide">
        <button
          onClick={() => setActiveCategory('All')}
          className={cn(
            "px-6 py-2 rounded-full border text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap",
            activeCategory === 'All' 
              ? "bg-white border-white text-black" 
              : "border-white/10 text-zinc-500 hover:border-white/30"
          )}
        >
          All
        </button>
        {CATEGORIES.map(cat => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={cn(
              "px-6 py-2 rounded-full border text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap",
              activeCategory === cat 
                ? "bg-white border-white text-black" 
                : "border-white/10 text-zinc-500 hover:border-white/30"
            )}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Files Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        <AnimatePresence mode="popLayout">
          {filteredFiles.map((file) => (
            <motion.div
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              key={file.id}
              className="bg-zinc-900 border border-white/10 p-6 rounded-2xl group hover:border-white/30 transition-all flex flex-col"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="bg-zinc-800 p-3 rounded-xl group-hover:bg-zinc-700 transition-colors">
                  {file.url.includes('drive.google.com') ? (
                    <LinkIcon className="w-6 h-6 text-blue-400 group-hover:text-blue-300 transition-colors" />
                  ) : (
                    <File className="w-6 h-6 text-zinc-400 group-hover:text-white transition-colors" />
                  )}
                </div>
                <div className="flex items-center gap-2">
                   <button 
                    onClick={() => shareToWhatsapp(file)}
                    className="p-2 text-zinc-500 hover:text-green-500 transition-colors"
                  >
                    <Share2 className="w-4 h-4" />
                  </button>
                  <a 
                    href={file.url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="p-2 text-zinc-500 hover:text-white transition-colors"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              </div>

              <h3 className="font-bold text-lg mb-1 truncate" title={file.name}>
                {file.name}
              </h3>
              
              <div className="flex items-center gap-2 mb-4">
                <span className="text-[10px] uppercase font-bold text-green-500 bg-green-500/10 px-2 py-0.5 rounded">
                   {file.category}
                </span>
                <span className="text-[10px] text-zinc-500">
                  {Math.round(file.size / 1024 / 1024 * 100) / 100} MB
                </span>
              </div>

              <div className="mt-auto pt-4 border-t border-white/5 flex items-center justify-between">
                <div className="text-[10px] text-zinc-600">
                  <p>By {file.uploadedBy}</p>
                  <p>{file.timestamp?.seconds ? format(new Date(file.timestamp.seconds * 1000), 'MMM d, yyyy') : 'Recently'}</p>
                </div>
                <div className="bg-zinc-800 text-[9px] font-bold px-2 py-1 rounded text-zinc-400 uppercase">
                  PDF
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {filteredFiles.length === 0 && (
        <div className="text-center py-24 bg-zinc-900/50 rounded-3xl border border-dashed border-white/10">
          <File className="w-12 h-12 text-zinc-700 mx-auto mb-4" />
          <p className="text-zinc-500">No documents found in this category.</p>
        </div>
      )}
    </div>
  );
}

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}
