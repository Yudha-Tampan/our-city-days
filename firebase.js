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
// Status blokir akun ini (users/{uid}.banned, diset admin lewat backend).
// Saat banned: cloud save dimatikan dan game menampilkan overlay blokir.
let banned = false;
let unsubProfile = null;

const isAdminUser = user =>
  !!user && !user.isAnonymous && !!AdminLogic && AdminLogic.isAdminEmail(user.email, ADMIN_EMAILS);

function emitAdminState() {
  window.adminState = {
    ready: true,
    isAdmin: isAdminUser(currentUser),
    email: currentUser && !currentUser.isAnonymous ? (currentUser.email || '') : '',
    name: currentUser && !currentUser.isAnonymous ? (currentUser.displayName || '') : '',
    uid: currentUser ? currentUser.uid : null
  };
  window.dispatchEvent(new CustomEvent('admin-state', { detail: window.adminState }));
}
window.adminState = { ready: false, isAdmin: false, email: '', name: '', uid: null };

function setBanned(value) {
  const next = !!value;
  if (next === banned && window.banState && window.banState.uid === uid) return;
  banned = next;
  if (banned) { clearTimeout(timer); pending = null; }
  window.banState = { banned, uid };
  window.dispatchEvent(new CustomEvent('ban-state', { detail: window.banState }));
}
window.banState = { banned: false, uid: null };

// --- Backend API (Vercel Functions di /api/*) -------------------------------
// Semua endpoint (selain GET /api/announcement) butuh Firebase ID token.
// backendApi mengembalikan { status, data } saat sukses; saat gagal melempar
// Error bertipe dengan .status, .code (data.error) dan .data. Backend yang
// belum dikonfigurasi menjawab 503 { error: 'backend_not_configured' } —
// pemanggil wajib fallback dengan anggun (lihat game.js).
window.getIdToken = async () => {
  try { if (auth.authStateReady) await auth.authStateReady(); } catch (e) { }
  const user = auth.currentUser || currentUser;
  if (!user) return null;
  try { return await user.getIdToken(); } catch (e) { return null; }
};

window.backendApi = async (method, path, body, opts) => {
  const url = path.startsWith('/') ? path : '/' + path;
  const headers = {};
  if (!opts || opts.auth !== false) {
    const token = await window.getIdToken();
    if (token) headers.Authorization = 'Bearer ' + token;
  }
  const init = { method: String(method || 'GET').toUpperCase(), headers };
  if (body !== undefined && init.method !== 'GET' && init.method !== 'HEAD') {
    headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(body || {});
  }
  let res;
  try {
    res = await fetch(url, init);
  } catch (e) {
    const err = new Error('Tidak bisa terhubung ke server. Periksa koneksi internetmu.');
    err.status = 0;
    err.code = 'network_error';
    err.data = null;
    throw err;
  }
  let data = null;
  try {
    const text = await res.text();
    data = text ? JSON.parse(text) : null;
  } catch (e) { data = null; }
  if (!res.ok) {
    const err = new Error((data && data.message) || ('Server menjawab ' + res.status + '.'));
    err.status = res.status;
    err.code = (data && data.error) ||
      (res.status === 503 ? 'backend_not_configured' : 'http_' + res.status);
    err.data = data;
    throw err;
  }
  return { status: res.status, data };
};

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
  if (!uid || !AdminLogic || banned) return;
  const parsed = AdminLogic.parseSave(raw);
  if (!parsed) return;
  const profile = { money: parsed.money, level: parsed.level, updatedAt: at };
  // Nama/email hanya ditulis bila login Google dan tidak kosong. Sesi
  // anonim TIDAK boleh mengosongkan identitas yang sudah ada di profil
  // (itu yang membuat kartu admin tampil "User <uid>").
  if (currentUser && !currentUser.isAnonymous) {
    if (currentUser.displayName) profile.name = currentUser.displayName;
    if (currentUser.email) profile.email = currentUser.email;
  }
  try {
    await setDoc(doc(db, 'users', uid), profile, { merge: true });
  } catch (err) { console.warn('Cermin profil user gagal.', err); }
}

// Backfill identitas Google ke users/{uid} begitu login terdeteksi, supaya
// panel admin langsung menampilkan nama/email walau belum ada cloud save
// baru. Hanya field identitas, best-effort.
async function backfillIdentity(user) {
  if (!user || user.isAnonymous) return;
  const patch = {};
  if (user.displayName) patch.name = user.displayName;
  if (user.email) patch.email = user.email;
  if (!Object.keys(patch).length) return;
  try {
    await setDoc(doc(db, 'users', user.uid), patch, { merge: true });
  } catch (err) { console.warn('Backfill identitas user gagal.', err); }
}

async function push(raw) {
  if (banned) return;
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
  if (!uid || !pending || banned) { pending = null; return Promise.resolve(false); }
  const raw = pending;
  pending = null;
  return push(raw)
    .then(() => true)
    .catch(err => { console.warn('Cloud save gagal.', err); return false; });
}
// Dorong save tertunda sekarang juga (dipakai sebelum redeem/hadiah harian
// supaya saldo di server sama dengan saldo lokal terakhir). Best-effort.
window.cloudSaveFlush = () => { clearTimeout(timer); return flushPending(); };

window.cloudSave = raw => {
  if (banned) return; // akun diblokir: cloud save mati, lokal tetap jalan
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
    // Mode langsung: identitas admin sendiri diteruskan supaya kartunya
    // tetap menampilkan nama/email Google walau profilnya masih kosong.
    const self = currentUser && !currentUser.isAnonymous
      ? [{ uid: currentUser.uid, name: currentUser.displayName || '', email: currentUser.email || '' }]
      : [];
    return AdminLogic.mergeUsers(profiles, saves, self);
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
        // Cegah save lokal lama menimpa perubahan cloud ini saat reload
        // (game.js memeriksa flag ini di saveGame; pending juga dibuang).
        window.__cloudReloading = true;
        clearTimeout(timer);
        pending = null;
        location.reload();
      }
    }
  }, err => console.warn('Listener cloud save gagal.', err));
}

// Dengarkan flag banned di profil sendiri: blokir/unblokir oleh admin
// langsung terasa tanpa reload. Error (mis. rules) diabaikan diam-diam
// supaya tidak spam konsol; cek awal saat login tetap dilakukan di bawah.
function startProfileListener(forUid) {
  if (unsubProfile) { unsubProfile(); unsubProfile = null; }
  unsubProfile = onSnapshot(doc(db, 'users', forUid), snap => {
    if (forUid !== uid) return;
    setBanned(!!(snap.exists() && snap.data().banned === true));
  }, () => { });
}

onAuthStateChanged(auth, async user => {
  if (!user) {
    currentUser = null;
    uid = null;
    if (unsubSave) { unsubSave(); unsubSave = null; }
    if (unsubProfile) { unsubProfile(); unsubProfile = null; }
    setBanned(false);
    paintLogin(null);
    emitAdminState();
    signInAnonymously(auth).catch(err => console.warn('Login anonim gagal.', err));
    return;
  }
  currentUser = user;
  uid = user.uid;
  paintLogin(user);
  emitAdminState();
  backfillIdentity(user);
  startProfileListener(uid);
  // Cek blokir sebelum sinkronisasi: akun banned tidak boleh push save lokal
  // (dan tidak perlu reload-restore), game cukup menampilkan overlay blokir.
  try {
    const profile = await getDoc(doc(db, 'users', uid));
    setBanned(!!(profile.exists() && profile.data().banned === true));
  } catch (err) { /* profil belum bisa dibaca: anggap tidak diblokir */ }
  if (banned) { startSaveListener(uid); return; }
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
        window.__cloudReloading = true;
        clearTimeout(timer);
        pending = null;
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
