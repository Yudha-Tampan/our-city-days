import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getAnalytics } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-analytics.js';
import {
  getAuth, signInAnonymously, onAuthStateChanged, GoogleAuthProvider,
  signInWithPopup, signInWithRedirect, linkWithPopup, linkWithRedirect,
  signInWithCredential, getRedirectResult
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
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
const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: 'select_account' });

const loginBtn = document.getElementById('btn-login');
const loginText = document.getElementById('btn-login-text');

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
  await setDoc(doc(db, 'saves', uid), { data: raw, updatedAt: at });
  // Stempel lokal hanya maju setelah push benar-benar berhasil, supaya
  // save lokal yang lebih baru tidak tertimpa data cloud yang lebih lama.
  try { localStorage.setItem(META_KEY, String(at)); } catch (e) { }
}

function flushPending() {
  if (!uid || !pending) return;
  const raw = pending;
  pending = null;
  push(raw).catch(err => console.warn('Cloud save gagal.', err));
}

window.cloudSave = raw => {
  pending = raw;
  // Tandai save lokal ini sebagai yang terbaru sejak sekarang juga.
  try { localStorage.setItem(META_KEY, String(Date.now())); } catch (e) { }
  clearTimeout(timer);
  timer = setTimeout(flushPending, 1500);
};
// Jangan sampai push tertunda hilang saat tab ditutup/disembunyikan.
window.addEventListener('pagehide', flushPending);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') flushPending();
});

function paintLogin(user) {
  if (!loginBtn || !loginText) return;
  const signedIn = !!user && !user.isAnonymous;
  loginBtn.classList.toggle('on', signedIn);
  if (!signedIn) loginText.textContent = 'Masuk Google';
  else loginText.textContent = user.displayName ? 'Halo, ' + user.displayName.split(' ')[0] : 'Terhubung';
}

function flashLogin(msg) {
  if (!loginText) return;
  loginText.textContent = msg;
  setTimeout(() => paintLogin(auth.currentUser), 2600);
}

async function loginGoogle() {
  if (!loginBtn || loginBtn.disabled) return;
  const user = auth.currentUser;
  if (user && !user.isAnonymous) return;
  loginBtn.disabled = true;
  loginText.textContent = 'Menghubungkan...';
  try {
    if (user) await linkWithPopup(user, provider);
    else await signInWithPopup(auth, provider);
    paintLogin(auth.currentUser);
  } catch (err) {
    try {
      if (err.code === 'auth/credential-already-in-use') {
        const cred = GoogleAuthProvider.credentialFromError(err);
        if (!cred) throw err;
        await signInWithCredential(auth, cred);
        paintLogin(auth.currentUser);
      } else if (err.code === 'auth/popup-blocked' || err.code === 'auth/operation-not-supported-in-this-environment') {
        if (user) await linkWithRedirect(user, provider);
        else await signInWithRedirect(auth, provider);
      } else if (err.code === 'auth/popup-closed-by-user' || err.code === 'auth/cancelled-popup-request') {
        paintLogin(auth.currentUser);
      } else {
        console.warn('Login Google gagal.', err);
        flashLogin('Gagal, coba lagi');
      }
    } catch (err2) {
      console.warn('Login Google gagal.', err2);
      flashLogin('Gagal, coba lagi');
    }
  } finally {
    loginBtn.disabled = false;
  }
}

if (loginBtn) loginBtn.addEventListener('click', loginGoogle);

getRedirectResult(auth).catch(err => console.warn('Hasil login redirect gagal.', err));

onAuthStateChanged(auth, async user => {
  if (!user) {
    paintLogin(null);
    signInAnonymously(auth).catch(err => console.warn('Login anonim gagal.', err));
    return;
  }
  uid = user.uid;
  paintLogin(user);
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
