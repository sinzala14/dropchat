import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { doc, setDoc } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { useAuth } from '../App';
import { motion } from 'motion/react';
import { UserPlus } from 'lucide-react';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';

export default function Registration() {
  const { user, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: user?.displayName || '',
    studentId: '',
    whatsappNumber: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setIsSubmitting(true);
    const path = `users/${user.uid}`;
    try {
      const profile = {
        uid: user.uid,
        name: formData.name,
        studentId: formData.studentId,
        whatsappNumber: formData.whatsappNumber,
        email: user.email || '',
        createdAt: Date.now()
      };

      await setDoc(doc(db, 'users', user.uid), profile);
      await refreshProfile();
      navigate('/chat');
    } catch (error) {
       handleFirestoreError(error, OperationType.WRITE, path);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto p-6 pt-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-zinc-900 border border-white/10 p-8 rounded-2xl"
      >
        <div className="flex items-center gap-3 mb-6">
          <div className="bg-green-500/10 p-3 rounded-full">
            <UserPlus className="text-green-500 w-6 h-6" />
          </div>
          <h2 className="text-2xl font-bold">Student Registration</h2>
        </div>
        
        <p className="text-zinc-400 mb-8">
          Welcome! Please complete your profile to access document sharing and group chat.
        </p>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-zinc-400 mb-2">Full Name</label>
            <input
              type="text"
              required
              className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-green-500 transition-colors"
              placeholder="John Doe"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-400 mb-2">Student ID</label>
            <input
              type="text"
              required
              className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-green-500 transition-colors"
              placeholder="202X-XXXXX"
              value={formData.studentId}
              onChange={(e) => setFormData({ ...formData, studentId: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-400 mb-2">WhatsApp Number</label>
            <input
              type="tel"
              required
              className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-green-500 transition-colors"
              placeholder="+260 XXX XXXXXX"
              value={formData.whatsappNumber}
              onChange={(e) => setFormData({ ...formData, whatsappNumber: e.target.value })}
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-white text-black font-bold py-4 rounded-xl hover:bg-zinc-200 disabled:opacity-50 transition-all flex items-center justify-center gap-2"
          >
            {isSubmitting ? 'Joining...' : 'Complete Registration'}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
