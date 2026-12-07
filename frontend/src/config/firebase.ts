import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getAuth, GoogleAuthProvider, GithubAuthProvider, signInWithPopup } from 'firebase/auth';

// Your web app's Firebase configuration
export const firebaseConfig = {
  apiKey: "AIzaSyCbDNYeFnSDOOHfHXhfVi4N9uh9PpQ4Ylw",
  authDomain: "ingage-lms.firebaseapp.com",
  projectId: "ingage-lms",
  storageBucket: "ingage-lms.firebasestorage.app",
  messagingSenderId: "749999528820",
  appId: "1:749999528820:web:44e22bfbfbf0028d086a21"
};

// Initialize Firebase (singleton pattern)
export const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Firebase Services
export const db = getFirestore(app);
export const storage = getStorage(app);
export const auth = getAuth(app);

// Google Auth Provider
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

// GitHub Auth Provider
export const githubProvider = new GithubAuthProvider();
githubProvider.addScope('read:user');
githubProvider.addScope('user:email');

export { signInWithPopup, GoogleAuthProvider, GithubAuthProvider };

export default app;
