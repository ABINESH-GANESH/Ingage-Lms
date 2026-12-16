const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');
const { initializeApp: initAdminApp, getApps: getAdminApps, getApp: getAdminApp, cert } = require('firebase-admin/app');
const { getFirestore: getAdminFirestore, FieldValue } = require('firebase-admin/firestore');
const { initializeApp, getApps, getApp } = require('firebase/app');
const clientFirestore = require('firebase/firestore');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY || "AIzaSyCbDNYeFnSDOOHfHXhfVi4N9uh9PpQ4Ylw",
  authDomain: process.env.FIREBASE_AUTH_DOMAIN || "ingage-lms.firebaseapp.com",
  projectId: process.env.FIREBASE_PROJECT_ID || "ingage-lms",
  storageBucket: process.env.FIREBASE_STORAGE_BUCKET || "ingage-lms.firebasestorage.app",
  messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID || "749999528820",
  appId: process.env.FIREBASE_APP_ID || "1:749999528820:web:44e22bfbfbf0028d086a21"
};

function loadServiceAccount() {
  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON || process.env.FIREBASE_SERVICE_ACCOUNT;
  if (rawJson && rawJson.trim()) {
    try {
      const trimmed = rawJson.trim();
      if (trimmed.startsWith('{')) {
        return JSON.parse(trimmed);
      }
      const decoded = Buffer.from(trimmed, 'base64').toString('utf8');
      if (decoded.trim().startsWith('{')) {
        return JSON.parse(decoded);
      }
    } catch (err) {
      console.warn('[firebase] Could not parse FIREBASE_SERVICE_ACCOUNT_JSON:', err.message);
    }
  }

  const credPath = process.env.GOOGLE_APPLICATION_CREDENTIALS
    ? path.resolve(process.env.GOOGLE_APPLICATION_CREDENTIALS)
    : path.resolve(__dirname, '../serviceAccountKey.json');

  if (fs.existsSync(credPath)) {
    try {
      return JSON.parse(fs.readFileSync(credPath, 'utf8'));
    } catch (err) {
      console.warn('[firebase] Could not read service account file:', err.message);
    }
  }

  return null;
}

const serviceAccount = loadServiceAccount();
let useAdminSdk = false;
let app;
let db;

if (serviceAccount) {
  app =
    getAdminApps().length === 0
      ? initAdminApp({
          credential: cert(serviceAccount),
          projectId: serviceAccount.project_id || firebaseConfig.projectId,
          storageBucket: firebaseConfig.storageBucket,
        })
      : getAdminApp();
  db = getAdminFirestore(app);
  useAdminSdk = true;
} else {
  app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
  db = clientFirestore.getFirestore(app);
}

// Unified Firestore helpers supporting both firebase-admin (preferred) and client SDK fallback
const collection = (dbOrRef, ...pathSegments) =>
  useAdminSdk ? dbOrRef.collection(pathSegments.join('/')) : clientFirestore.collection(dbOrRef, ...pathSegments);

const doc = (dbOrColRef, ...pathSegments) => {
  if (!useAdminSdk) return clientFirestore.doc(dbOrColRef, ...pathSegments);
  if (pathSegments.length === 0) return dbOrColRef.doc();
  return dbOrColRef.doc(pathSegments.join('/'));
};

const getDocs = (qOrCol) => (useAdminSdk ? qOrCol.get() : clientFirestore.getDocs(qOrCol));

const getDoc = async (docRef) => {
  if (!useAdminSdk) return clientFirestore.getDoc(docRef);
  const snap = await docRef.get();
  return {
    id: snap.id,
    ref: snap.ref,
    exists: () => snap.exists,
    data: () => snap.data(),
  };
};

const setDoc = (docRef, data, options) =>
  useAdminSdk ? (options ? docRef.set(data, options) : docRef.set(data)) : clientFirestore.setDoc(docRef, data, options);

const addDoc = (colRef, data) => (useAdminSdk ? colRef.add(data) : clientFirestore.addDoc(colRef, data));

const updateDoc = (docRef, data) => (useAdminSdk ? docRef.update(data) : clientFirestore.updateDoc(docRef, data));

const deleteDoc = (docRef) => (useAdminSdk ? docRef.delete() : clientFirestore.deleteDoc(docRef));

const where = (field, op, value) =>
  useAdminSdk ? { __type: 'where', field, op, value } : clientFirestore.where(field, op, value);

const orderBy = (field, dir = 'asc') =>
  useAdminSdk ? { __type: 'orderBy', field, dir } : clientFirestore.orderBy(field, dir);

const limit = (n) => (useAdminSdk ? { __type: 'limit', n } : clientFirestore.limit(n));

const query = (colRef, ...constraints) => {
  if (!useAdminSdk) return clientFirestore.query(colRef, ...constraints);
  let q = colRef;
  for (const c of constraints) {
    if (!c) continue;
    if (c.__type === 'where') q = q.where(c.field, c.op, c.value);
    else if (c.__type === 'orderBy') q = q.orderBy(c.field, c.dir);
    else if (c.__type === 'limit') q = q.limit(c.n);
  }
  return q;
};

const serverTimestamp = () =>
  useAdminSdk ? FieldValue.serverTimestamp() : clientFirestore.serverTimestamp();

const connectFirebase = async () => {
  try {
    console.log(
      useAdminSdk
        ? 'Firebase Admin SDK Firestore Connected Successfully!'
        : 'Firebase Client SDK Firestore Connected (configure serviceAccountKey.json or FIREBASE_SERVICE_ACCOUNT_JSON for Admin SDK).'
    );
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
  useAdminSdk,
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
