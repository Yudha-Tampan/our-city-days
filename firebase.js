import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getAnalytics } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-analytics.js';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import { getFirestore, doc, getDoc, setDoc } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';

const firebaseConfig = {
  apiKey: "AIzaSyBJY5YyflNVbe05dwhiBLCVYXsosSVGtlc",
  authDomain: "ourcitydays.firebaseapp.com",
  projectId: "ourcitydays",
  storageBucket: "ourcitydays.firebasestorage.app",
  messagingSenderId: "1048728281444",
  appId: "1:1048728281444:web:9a49d33bc06bb385ed9a71",
  measurementId: "G-SCH8NBBPBW"
};

const SAVE_KEY = 'ourCityDays.v3';
const META_KEY = 'ourCityDays.cloudAt';
const RESTORED_KEY = 'ourCityDays.restored';

const app = initializeApp(firebaseConfig);
try { getAnalytics(app); } catch (e) { }
const auth = getAuth(app);
const db = getFirestore(app);

let uid = null;
let pending = null;
let timer = 0;

function readLocal() {
  try { return localStorage.getItem(SAVE_KEY); } catch (e) { return null; }
}
function localStamp() {
  try { return Number(localStorage.getItem(META_KEY)) || 0; } catch (e) { return 0; }
}
function writeLocal(raw, at) {
  try {
    localStorage.setItem(SAVE_KEY, raw);
    localStorage.setItem(META_KEY, String(at));
  } catch (e) { }
}

async function push(raw) {
  const at = Date.now();
  try { localStorage.setItem(META_KEY, String(at)); } catch (e) { }
  await setDoc(doc(db, 'saves', uid), { data: raw, updatedAt: at });
}

function flushPending() {
  if (!uid || !pending) return;
  const raw = pending;
  pending = null;
  push(raw).catch(err => console.warn('Cloud save gagal.', err));
}

window.cloudSave = raw => {
  pending = raw;
  clearTimeout(timer);
  timer = setTimeout(flushPending, 1500);
};

onAuthStateChanged(auth, async user => {
  if (!user) return;
  uid = user.uid;
  try {
    const snap = await getDoc(doc(db, 'saves', uid));
    const local = readLocal();
    if (snap.exists()) {
      const remote = snap.data();
      const alreadyRestored = sessionStorage.getItem(RESTORED_KEY) === '1';
      if (!alreadyRestored && remote.data && remote.updatedAt > localStamp() && remote.data !== local) {
        writeLocal(remote.data, remote.updatedAt);
        sessionStorage.setItem(RESTORED_KEY, '1');
        location.reload();
        return;
      }
    }
    sessionStorage.removeItem(RESTORED_KEY);
    if (local) await push(local);
    flushPending();
  } catch (err) {
    console.warn('Sinkronisasi cloud gagal, game tetap memakai penyimpanan lokal.', err);
  }
});

signInAnonymously(auth).catch(err => console.warn('Login anonim gagal.', err));
