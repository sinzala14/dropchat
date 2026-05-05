import React, { useState, useEffect, useRef } from 'react';
import { 
  collection, 
  query, 
  orderBy, 
  limit, 
  addDoc, 
  serverTimestamp, 
  onSnapshot 
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../App';
import { Message } from '../types';
import { Send, Smile } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';

export default function Chat() {
  const { profile } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const q = query(
      collection(db, 'messages'),
      orderBy('timestamp', 'asc'),
      limit(100)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Message[];
      setMessages(msgs);
      setIsLoading(false);
      setTimeout(() => {
        scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'messages');
    });

    return unsubscribe;
  }, []);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !profile) return;

    const text = newMessage;
    setNewMessage('');

    try {
      await addDoc(collection(db, 'messages'), {
        userId: profile.uid,
        userName: profile.name,
        text: text,
        timestamp: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'messages');
    }
  };

  return (
    <div className="max-w-4xl mx-auto h-[calc(100vh-64px)] flex flex-col p-4">
      {/* Header */}
      <div className="flex items-center justify-between py-4 border-b border-white/10 mb-4">
        <div>
          <h2 className="text-xl font-bold text-white">IT Anatomy group</h2>
          <p className="text-xs text-zinc-500 uppercase tracking-widest">Study Group Chat</p>
        </div>
        <div className="flex -space-x-2">
           <div className="w-8 h-8 rounded-full border-2 border-black bg-zinc-800 flex items-center justify-center text-[10px] font-bold">IT</div>
           <div className="w-8 h-8 rounded-full border-2 border-black bg-zinc-700 flex items-center justify-center text-[10px] font-bold">AN</div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-4 pr-2 scrollbar-hide">
        {isLoading ? (
          <div className="flex flex-col gap-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-20 bg-zinc-900/50 animate-pulse rounded-2xl" />
            ))}
          </div>
        ) : (
          messages.map((msg, idx) => {
            const isMe = msg.userId === profile?.uid;
            return (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, x: isMe ? 20 : -20 }}
                animate={{ opacity: 1, x: 0 }}
                className={cn(
                  "flex flex-col",
                  isMe ? "items-end" : "items-start"
                )}
              >
                {!isMe && (
                   <span className="text-[10px] uppercase font-bold text-zinc-500 ml-3 mb-1">
                     {msg.userName}
                   </span>
                )}
                <div
                  className={cn(
                    "max-w-[80%] px-4 py-3 rounded-2xl text-sm",
                    isMe 
                      ? "bg-white text-black rounded-tr-none" 
                      : "bg-zinc-900 text-white rounded-tl-none border border-white/10"
                  )}
                >
                  <p>{msg.text}</p>
                </div>
                <span className={cn(
                  "text-[9px] text-zinc-600 mt-1",
                  isMe ? "mr-1" : "ml-1"
                )}>
                  {msg.timestamp?.seconds && format(new Date(msg.timestamp.seconds * 1000), 'HH:mm')}
                </span>
              </motion.div>
            );
          })
        )}
        <div ref={scrollRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSendMessage} className="mt-4 shrink-0">
        <div className="relative group">
          <input
            type="text"
            className="w-full bg-zinc-900 border border-white/10 rounded-2xl px-6 py-4 pr-24 focus:outline-none focus:border-green-500 transition-all text-white placeholder-zinc-500"
            placeholder="Typing to group..."
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
          />
          <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
             <button
              type="button"
              className="p-2 text-zinc-500 hover:text-white transition-colors"
            >
              <Smile className="w-5 h-5" />
            </button>
            <button
              type="submit"
              disabled={!newMessage.trim()}
              className="bg-white p-2.5 rounded-xl text-black hover:bg-zinc-200 transition-colors disabled:opacity-50"
            >
              <Send className="w-5 h-5" />
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

// Utility function duplicated here for safety in case it fails to import or for isolation
function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}
