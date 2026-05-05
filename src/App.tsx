/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState, createContext, useContext } from 'react';
import { 
  BrowserRouter as Router, 
  Routes, 
  Route, 
  Navigate,
  Link,
  useLocation
} from 'react-router-dom';
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut,
  User 
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from './lib/firebase';
import { UserProfile } from './types';
import { handleFirestoreError, OperationType } from './lib/firestore-errors';
import { 
  MessageSquare, 
  FileText, 
  User as UserIcon, 
  LogOut, 
  Menu, 
  X,
  Upload,
  Download
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';

// Components
import Registration from './components/Registration';
import Chat from './components/Chat';
import Documents from './components/Documents';

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  signIn: () => Promise<void>;
  logOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshProfile = async () => {
    if (auth.currentUser) {
      const path = `users/${auth.currentUser.uid}`;
      try {
        const docRef = doc(db, 'users', auth.currentUser.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setProfile(docSnap.data() as UserProfile);
        } else {
          setProfile(null);
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, path);
      }
    } else {
      setProfile(null);
    }
  };

  useEffect(() => {
    const timeout = setTimeout(() => {
      setLoading(false);
    }, 5000); // Failsafe: Stop loading after 5 seconds

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setUser(user);
      try {
        if (user) {
          await refreshProfile();
        } else {
          setProfile(null);
        }
      } catch (e) {
        console.error("Auth state loading error:", e);
      } finally {
        setLoading(false);
        clearTimeout(timeout);
      }
    });
    return () => {
      unsubscribe();
      clearTimeout(timeout);
    };
  }, []);

  const [isSigningIn, setIsSigningIn] = useState(false);

  const signIn = async () => {
    if (isSigningIn) return;
    setIsSigningIn(true);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, provider);
    } catch (error: any) {
      console.error("Sign in error:", error);
      if (error.code === 'auth/popup-blocked') {
        alert('Sign-in popup was blocked. Please allow popups for this site in your browser settings.');
      } else if (error.code === 'auth/configuration-not-found') {
        alert('Google Sign-In is not enabled in your Firebase Console. Please enable it in Authentication > Sign-in method.');
      } else if (error.code === 'auth/internal-error' || error.message.includes('INTERNAL ASSERTION FAILED')) {
        alert('A connection issue occurred. Please refresh the page and try again.');
      } else if (error.code !== 'auth/cancelled-popup-request') {
        alert(`Login failed: ${error.message}`);
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const logOut = async () => {
    await signOut(auth);
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, signIn, logOut, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const { user, profile, loading, logOut } = useAuth();
  const location = useLocation();

  if (loading) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-black text-white p-6 text-center">
      <div className="w-12 h-12 border-4 border-white/10 border-t-white rounded-full animate-spin mb-4" />
      <h2 className="text-xl font-bold mb-2">Connecting to DropChat...</h2>
      <p className="text-zinc-500 text-sm max-w-xs mb-8">
        If this takes too long, please check your Firebase Console setup and ensure Firestore is initialized.
      </p>
      <button 
        onClick={() => logOut()}
        className="px-6 py-2 bg-zinc-900 border border-white/10 rounded-lg hover:bg-zinc-800 transition-colors text-sm"
      >
        Sign Out & Retry
      </button>
    </div>
  );
  
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  if (!profile && location.pathname !== '/register') return <Navigate to="/register" replace />;
  
  return <>{children}</>;
}

function Navbar() {
  const { profile, logOut } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();

  const navItems = [
    { name: 'Group Chat', path: '/chat', icon: MessageSquare },
    { name: 'Documents', path: '/docs', icon: FileText },
  ];

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-black border-b border-white/10 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="flex items-center gap-2">
            <span className="text-2xl font-bold tracking-tighter flex items-center">
              <span className="text-green-500">Drop</span>
              <span className="text-orange-500">Chat</span>
            </span>
          </Link>

          {profile && (
            <>
              {/* Desktop Menu */}
              <div className="hidden md:flex items-center gap-6">
                {navItems.map((item) => (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={cn(
                      "flex items-center gap-2 text-sm font-medium transition-colors hover:text-white",
                      location.pathname === item.path ? "text-white" : "text-zinc-500"
                    )}
                  >
                    <item.icon className="w-4 h-4" />
                    {item.name}
                  </Link>
                ))}
                <button
                  onClick={() => logOut()}
                  className="flex items-center gap-2 text-sm text-zinc-500 hover:text-red-500 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              </div>

              {/* Mobile Menu Button */}
              <div className="md:hidden flex items-center">
                <button
                  onClick={() => setIsOpen(!isOpen)}
                  className="text-zinc-500 hover:text-white p-2"
                >
                  {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="md:hidden bg-black border-b border-white/10 px-4 pt-2 pb-6 flex flex-col gap-4"
          >
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setIsOpen(false)}
                className={cn(
                  "flex items-center gap-2 text-base font-medium px-4 py-2 rounded-lg",
                  location.pathname === item.path ? "bg-zinc-900 text-white" : "text-zinc-500"
                )}
              >
                <item.icon className="w-5 h-5" />
                {item.name}
              </Link>
            ))}
            <button
              onClick={() => {
                setIsOpen(false);
                logOut();
              }}
              className="flex items-center gap-2 text-base text-red-500 px-4 py-2 hover:bg-red-500/10 rounded-lg transition-colors"
            >
              <LogOut className="w-5 h-5" />
              Logout
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}

function Login() {
  const { signIn, user, profile, loading } = useAuth();
  const location = useLocation();
  const from = (location.state as any)?.from?.pathname || '/';

  if (loading) return null;
  if (user && profile) return <Navigate to={from} replace />;
  if (user && !profile) return <Navigate to="/register" replace />;

  return (
    <div className="min-h-screen pt-16 flex flex-col items-center justify-center p-6 bg-black">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md text-center"
      >
        <span className="text-6xl font-bold tracking-tighter flex items-center justify-center mb-8">
          <span className="text-green-500">Drop</span>
          <span className="text-orange-500">Chat</span>
        </span>
        <h1 className="text-4xl font-bold text-white mb-4 tracking-tight">Study Together.</h1>
        <p className="text-zinc-400 mb-8 text-lg">
          Share documents and chat in real-time with your IT Anatomy group.
        </p>
        <button
          onClick={() => signIn()}
          className="w-full px-6 py-4 bg-white text-black font-semibold rounded-xl hover:bg-zinc-200 transition-all flex items-center justify-center gap-3 text-lg"
        >
          <img src="https://www.google.com/favicon.ico" className="w-5 h-5" alt="Google" />
          Continue with Google
        </button>
      </motion.div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="min-h-screen bg-black text-white selection:bg-green-500/30">
          <Navbar />
          <main className="pt-16">
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route 
                path="/register" 
                element={
                  <PrivateRoute>
                    <Registration />
                  </PrivateRoute>
                } 
              />
              <Route 
                path="/chat" 
                element={
                  <PrivateRoute>
                    <Chat />
                  </PrivateRoute>
                } 
              />
              <Route 
                path="/docs" 
                element={
                  <PrivateRoute>
                    <Documents />
                  </PrivateRoute>
                } 
              />
              <Route path="/" element={<Navigate to="/chat" replace />} />
            </Routes>
          </main>
        </div>
      </Router>
    </AuthProvider>
  );
}
