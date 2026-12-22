import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getAnalytics } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-analytics.js';
import {
  getAuth, signInAnonymously, onAuthStateChanged, GoogleAuthProvider,
  signInWithPopup, signInWithRedirect, linkWithPopup, linkWithRedirect,
  signInWithCredential, getRedirectResult
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import {
  getFirestore, doc, getDoc, setDoc, collection, getDocs, onSnapshot, runTransaction
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';

// Satu-satunya sumber daftar admin. Panel admin di HP hanya muncul untuk
// email ini, TAPI keamanan sebenarnya ada di firestore.rules (lihat ADMIN.md):
// menyembunyikan panel di klien bukan pengaman.
const ADMIN_EMAILS = ['yudhatampan977@gmail.com'];
const AdminLogic = window.AdminLogic;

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
let currentUser = null;
let pending = null;
let timer = 0;
// Save cloud terakhir yang kita ketahui (hasil push sendiri / diterima),
// untuk membedakan echo push sendiri dari perubahan admin di onSnapshot.
let lastCloudData = null;
let lastCloudAt = 0;
let unsubSave = null;

const isAdminUser = user =>
  !!user && !user.isAnonymous && !!AdminLogic && AdminLogic.isAdminEmail(user.email, ADMIN_EMAILS);

function emitAdminState() {
  window.adminState = {
    ready: true,
    isAdmin: isAdminUser(currentUser),
    email: currentUser && !currentUser.isAnonymous ? (currentUser.email || '') : '',
    uid: currentUser ? currentUser.uid : null
  };
  window.dispatchEvent(new CustomEvent('admin-state', { detail: window.adminState }));
}
window.adminState = { ready: false, isAdmin: false, email: '', uid: null };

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

// Cerminkan profil ringkas ke users/{uid} supaya panel admin bisa menampilkan
// nama/email/saldo/level tanpa membaca semua save. Best-effort: kegagalan
// (mis. rules belum dipublish) tidak boleh menggagalkan cloud save.
async function mirrorProfile(raw, at) {
  if (!uid || !AdminLogic) return;
  const parsed = AdminLogic.parseSave(raw);
  if (!parsed) return;
  const google = currentUser && !currentUser.isAnonymous;
  try {
    await setDoc(doc(db, 'users', uid), {
      name: google ? (currentUser.displayName || '') : '',
      email: google ? (currentUser.email || '') : '',
      money: parsed.money,
      level: parsed.level,
      updatedAt: at
    }, { merge: true });
  } catch (err) { console.warn('Cermin profil user gagal.', err); }
}

async function push(raw) {
  const at = Date.now();
  await setDoc(doc(db, 'saves', uid), { data: raw, updatedAt: at });
  lastCloudData = raw;
  lastCloudAt = at;
  // Stempel lokal hanya maju setelah push benar-benar berhasil, supaya
  // save lokal yang lebih baru tidak tertimpa data cloud yang lebih lama.
  try { localStorage.setItem(META_KEY, String(at)); } catch (e) { }
  mirrorProfile(raw, at);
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

// --- Panel admin -----------------------------------------------------------
// Hanya bisa dipakai akun admin; Firestore rules yang menegakkannya di server.
window.adminApi = {
  isAdmin: () => isAdminUser(currentUser),
  async listUsers() {
    if (!isAdminUser(currentUser)) throw new Error('Hanya admin yang bisa melihat daftar user.');
    const grab = async name => {
      const snap = await getDocs(collection(db, name));
      return snap.docs.map(d => ({ uid: d.id, ...d.data() }));
    };
    let profiles = [], saves = [], firstErr = null;
    try { profiles = await grab('users'); } catch (e) { firstErr = e; }
    try { saves = await grab('saves'); } catch (e) { firstErr = firstErr || e; }
    if (!profiles.length && !saves.length && firstErr) {
      throw new Error('Tidak bisa membaca data user. Pastikan firestore.rules sudah dipublish di Firebase Console (lihat ADMIN.md).');
    }
    return AdminLogic.mergeUsers(profiles, saves);
  },
  async adjustBalance(targetUid, delta) {
    if (!isAdminUser(currentUser)) throw new Error('Hanya admin yang bisa mengubah saldo.');
    const d = AdminLogic.validateDelta(delta);
    if (d === null) throw new Error('Jumlah tidak valid. Isi bilangan bulat bukan nol, maksimal ' + AdminLogic.MAX_DELTA.toLocaleString('id-ID') + '.');
    if (!targetUid) throw new Error('User tidak dipilih.');
    const at = Date.now();
    const result = await runTransaction(db, async tx => {
      const saveRef = doc(db, 'saves', targetUid);
      const snap = await tx.get(saveRef);
      if (!snap.exists()) throw new Error('User ini belum punya save di cloud.');
      const applied = AdminLogic.applyDeltaToSave(snap.data().data, d);
      if (!applied) throw new Error('Save user ini rusak, saldo tidak diubah.');
      tx.set(saveRef, { data: applied.raw, updatedAt: at });
      tx.set(doc(db, 'users', targetUid),
        { money: applied.money, level: applied.level, updatedAt: at }, { merge: true });
      return { uid: targetUid, money: applied.money, delta: d, updatedAt: at };
    });
    // Kalau mengubah saldo sendiri, tandai sebagai data cloud terakhir supaya
    // listener tidak menganggapnya perubahan asing; game menerapkannya langsung.
    if (targetUid === uid) { lastCloudAt = at; }
    return result;
  }
};

// Dengarkan perubahan save sendiri di cloud (mis. saldo diubah admin saat
// user sedang bermain). Echo push sendiri diabaikan lewat lastCloudData/At.
function startSaveListener(forUid) {
  if (unsubSave) { unsubSave(); unsubSave = null; }
  unsubSave = onSnapshot(doc(db, 'saves', forUid), snap => {
    if (!snap.exists() || forUid !== uid) return;
    const remote = snap.data();
    if (!remote.data || remote.data === lastCloudData) return;
    if ((Number(remote.updatedAt) || 0) <= lastCloudAt) return;
    if (remote.data === readLocal()) { lastCloudData = remote.data; lastCloudAt = remote.updatedAt; return; }
    // Perubahan asing yang lebih baru: batalkan push lokal tertunda supaya
    // tidak menimpa perubahan admin, lalu serahkan ke game untuk diterapkan.
    clearTimeout(timer);
    pending = null;
    lastCloudData = remote.data;
    lastCloudAt = Number(remote.updatedAt) || Date.now();
    let handled = false;
    try {
      handled = typeof window.onCloudSaveRemote === 'function' &&
        window.onCloudSaveRemote(remote.data, lastCloudAt) === true;
    } catch (err) { console.warn('Menerapkan save cloud gagal.', err); }
    if (!handled) {
      // Fallback lama: tulis lokal lalu reload sekali per stempel.
      const guard = String(lastCloudAt);
      if (sessionStorage.getItem(RESTORED_KEY) !== guard) {
        writeLocal(remote.data, lastCloudAt);
        sessionStorage.setItem(RESTORED_KEY, guard);
        location.reload();
      }
    }
  }, err => console.warn('Listener cloud save gagal.', err));
}

onAuthStateChanged(auth, async user => {
  if (!user) {
    currentUser = null;
    uid = null;
    if (unsubSave) { unsubSave(); unsubSave = null; }
    paintLogin(null);
    emitAdminState();
    signInAnonymously(auth).catch(err => console.warn('Login anonim gagal.', err));
    return;
  }
  currentUser = user;
  uid = user.uid;
  paintLogin(user);
  emitAdminState();
  try {
    const snap = await getDoc(doc(db, 'saves', uid));
    const local = readLocal();
    if (snap.exists()) {
      const remote = snap.data();
      lastCloudData = remote.data || null;
      lastCloudAt = Number(remote.updatedAt) || 0;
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
  startSaveListener(uid);
});
