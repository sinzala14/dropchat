import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: "AIzaSyDpNzzRv0VtT3wN_YBZS-lLxL_KBBAv_2s",
  authDomain: "chatdrop-7fc65.firebaseapp.com",
  projectId: "chatdrop-7fc65",
  storageBucket: "chatdrop-7fc65.firebasestorage.app",
  messagingSenderId: "612179724447",
  appId: "1:612179724447:web:560173617bb7c23209baaa",
  measurementId: "G-GQHP21Z6VP"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
