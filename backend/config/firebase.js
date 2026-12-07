const { initializeApp, getApps, getApp } = require('firebase/app');
const {
  getFirestore,
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
} = require('firebase/firestore');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY || "AIzaSyCbDNYeFnSDOOHfHXhfVi4N9uh9PpQ4Ylw",
  authDomain: process.env.FIREBASE_AUTH_DOMAIN || "ingage-lms.firebaseapp.com",
  projectId: process.env.FIREBASE_PROJECT_ID || "ingage-lms",
  storageBucket: process.env.FIREBASE_STORAGE_BUCKET || "ingage-lms.firebasestorage.app",
  messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID || "749999528820",
  appId: process.env.FIREBASE_APP_ID || "1:749999528820:web:44e22bfbfbf0028d086a21"
};

// Initialize Firebase App
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
const db = getFirestore(app);

const connectFirebase = async () => {
  try {
    console.log('Firebase Firestore Connected Successfully!');
    console.log(`Project: ${firebaseConfig.projectId}`);
    console.log(`Storage Bucket: ${firebaseConfig.storageBucket}`);
    return { app, db };
  } catch (error) {
    console.error('Firebase Connection Error:', error.message);
    throw error;
  }
};

module.exports = {
  app,
  db,
  connectFirebase,
  firebaseConfig,
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
};
