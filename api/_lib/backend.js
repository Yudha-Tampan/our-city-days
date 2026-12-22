'use strict';

// Infrastruktur bersama endpoint backend v91: inisialisasi Firebase Admin
// SDK dari environment variable, verifikasi ID token, rate limit, dan
// helper respons JSON. TIDAK ada rahasia di file ini — service account
// hanya dibaca dari env Vercel (lihat BACKEND.md).

const logic = require('./logic.js');

const ADMIN_EMAIL = logic.ADMIN_EMAIL;

// ---------- Inisialisasi Admin SDK (lazy, sekali per instance) ----------

let app = null;
let initTried = false;

// Baca kredensial dari env. Dua cara:
// 1) FIREBASE_SERVICE_ACCOUNT = seluruh isi file JSON service account.
// 2) FIREBASE_PROJECT_ID + FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY
//    (private key boleh memakai \n literal, akan diubah jadi baris baru).
// Mengembalikan null bila belum dikonfigurasi / tidak valid — endpoint
// menjawab 503 backend_not_configured, bukan crash.
function readCredentials() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (raw && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.project_id && parsed.client_email && parsed.private_key) {
        return {
          projectId: parsed.project_id,
          clientEmail: parsed.client_email,
          privateKey: String(parsed.private_key).replace(/\\n/g, '\n')
        };
      }
    } catch (e) { /* JSON rusak: anggap belum dikonfigurasi */ }
    return null;
  }
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY;
  if (projectId && clientEmail && privateKey) {
    return {
      projectId: projectId.trim(),
      clientEmail: clientEmail.trim(),
      privateKey: privateKey.replace(/\\n/g, '\n')
    };
  }
  return null;
}

function getApp() {
  if (app) return app;
  if (initTried) return null;
  initTried = true;
  const cred = readCredentials();
  if (!cred) return null;
  try {
    // Require di dalam fungsi: bila env belum ada, firebase-admin tidak
    // perlu dimuat sama sekali dan endpoint tetap bisa menjawab 503.
    const { initializeApp, cert, getApps } = require('firebase-admin/app');
    app = getApps().length
      ? getApps()[0]
      : initializeApp({ credential: cert(cred), projectId: cred.projectId });
    return app;
  } catch (e) {
    console.error('backend: gagal inisialisasi Firebase Admin:', e && e.message);
    return null;
  }
}

// Firestore Admin, atau null bila backend belum dikonfigurasi.
function getDb() {
  const a = getApp();
  if (!a) return null;
  const { getFirestore } = require('firebase-admin/firestore');
  return getFirestore(a);
}

function isConfigured() {
  return getApp() !== null;
}

// ---------- Auth ----------

// Verifikasi header "Authorization: Bearer <ID token Firebase>".
// Mengembalikan decoded token ({uid, email, ...}) atau null.
async function verifyUser(req) {
  const a = getApp();
  if (!a) return null;
  const header = String((req.headers && req.headers.authorization) || '');
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  if (!match) return null;
  try {
    const { getAuth } = require('firebase-admin/auth');
    return await getAuth(a).verifyIdToken(match[1].trim());
  } catch (e) {
    return null;
  }
}

// Admin = email cocok DAN terverifikasi (login Google Clara terverifikasi).
// Syarat email_verified mencegah akun email/password tak terverifikasi yang
// memakai alamat admin.
function isAdminUser(decoded) {
  return !!decoded && logic.isAdminEmail(decoded.email) && decoded.email_verified === true;
}

// ---------- Respons & penjaga request ----------

function sendError(res, status, error, message) {
  return res.status(status).json({ error, message: message || error });
}

// Error berkode yang dilempar dari dalam transaksi; ditangkap fail().
function httpError(status, error, message) {
  const e = new Error(message || error);
  e.status = status;
  e.error = error;
  return e;
}

// Penangkap error terakhir: error berkode diteruskan apa adanya, sisanya
// 500 generik. Stack trace / detail internal tidak pernah dikirim ke client.
function fail(res, err) {
  if (err && err.status && err.error) {
    return sendError(res, err.status, err.error, err.message);
  }
  console.error('backend: error tak terduga:', err && err.message);
  return sendError(res, 500, 'internal_error', 'Terjadi kesalahan di server. Coba lagi nanti.');
}

// Rate limit sederhana per IP + bucket (instance serverless, best-effort),
// pola yang sama seperti api/chat.js.
const hits = new Map();
function rateLimited(bucket, ip, maxPerMinute) {
  const now = Date.now();
  const key = bucket + '|' + ip;
  const arr = (hits.get(key) || []).filter(t => now - t < 60000);
  arr.push(now);
  hits.set(key, arr);
  if (hits.size > 1000) hits.clear();
  return arr.length > maxPerMinute;
}

function clientIp(req) {
  return String((req.headers && req.headers['x-forwarded-for']) || '').split(',')[0].trim() || 'unknown';
}

// Pemeriksaan awal setiap endpoint, berurutan:
// 503 bila backend belum dikonfigurasi (sebelum cek auth, supaya cek live
// sebelum kunci dipasang menjawab 503, bukan crash) -> 405 metode salah ->
// 403 origin asing (sama seperti api/chat.js) -> 429 rate limit.
// Mengembalikan true bila request boleh dilanjutkan.
function begin(req, res, options) {
  const opts = options || {};
  res.setHeader('Cache-Control', 'no-store');
  if (!isConfigured()) {
    sendError(res, 503, 'backend_not_configured',
      'Backend belum dikonfigurasi. Admin perlu memasang FIREBASE_SERVICE_ACCOUNT di Vercel (lihat BACKEND.md).');
    return false;
  }
  const methods = opts.methods || ['GET'];
  if (!methods.includes(req.method)) {
    res.setHeader('Allow', methods.join(', '));
    sendError(res, 405, 'method_not_allowed', 'Metode tidak diizinkan.');
    return false;
  }
  const origin = (req.headers && (req.headers.origin || req.headers.referer)) || '';
  const host = (req.headers && req.headers.host) || '';
  if (origin && host && !origin.includes(host)) {
    sendError(res, 403, 'forbidden_origin', 'Permintaan dari origin lain ditolak.');
    return false;
  }
  if (rateLimited(opts.bucket || 'api', clientIp(req), opts.maxPerMinute || 60)) {
    sendError(res, 429, 'rate_limited', 'Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.');
    return false;
  }
  return true;
}

// Wajib login (termasuk anonim). Mengirim 401 dan mengembalikan null bila gagal.
async function requireUser(req, res) {
  const decoded = await verifyUser(req);
  if (!decoded) {
    sendError(res, 401, 'unauthorized', 'Silakan login dulu.');
    return null;
  }
  return decoded;
}

// Wajib admin. 401 bila token tidak ada/rusak, 403 bila bukan admin.
async function requireAdmin(req, res) {
  const decoded = await verifyUser(req);
  if (!decoded) {
    sendError(res, 401, 'unauthorized', 'Silakan login dulu.');
    return null;
  }
  if (!isAdminUser(decoded)) {
    sendError(res, 403, 'forbidden', 'Hanya admin yang bisa mengakses ini.');
    return null;
  }
  return decoded;
}

// Body JSON: Vercel sudah mem-parse bila Content-Type JSON, tapi terima
// juga string mentah. Body rusak -> {} (validasi berikutnya yang menolak).
function parseBody(req) {
  if (!req.body) return {};
  if (typeof req.body === 'string') {
    try {
      const parsed = JSON.parse(req.body);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (e) { return {}; }
  }
  return typeof req.body === 'object' ? req.body : {};
}

// ---------- Audit ----------

// Tulis satu entri auditLog di luar transaksi. Di dalam transaksi pakai
// tx.set(auditRef(db), {...entry, at}) supaya atomik dengan perubahannya.
function auditRef(db) {
  return db.collection('auditLog').doc();
}

async function audit(db, entry) {
  await auditRef(db).set(Object.assign({}, entry, { at: entry.at || Date.now() }));
}

// Lengkapi nama/email yang kosong dari Firebase Auth (Admin SDK getUsers,
// maks 100 uid per panggilan) lalu backfill ke users/{uid} supaya profil
// ikut sembuh. Ini yang membuat kartu admin sendiri menampilkan nama/email
// Google-nya walau cermin profil belum pernah menulisnya (profil dibuat
// saat anonim, lalu akun ditautkan ke Google). Best-effort: kegagalan Auth
// tidak boleh menggagalkan daftar user; akun anonim memang tidak punya
// nama/email dan tetap tampil sebagai "belum login Google".
async function enrichUserIdentities(db, users) {
  const need = (users || []).filter(u => u && (!u.name || !u.email));
  if (!need.length) return users;
  const a = getApp();
  if (!a) return users;
  try {
    const { getAuth } = require('firebase-admin/auth');
    const auth = getAuth(a);
    const byUid = new Map();
    for (let i = 0; i < need.length; i += 100) {
      const chunk = need.slice(i, i + 100);
      const result = await auth.getUsers(chunk.map(u => ({ uid: u.uid })));
      for (const rec of result.users || []) {
        byUid.set(rec.uid, { name: rec.displayName || '', email: rec.email || '' });
      }
    }
    const writes = [];
    for (const u of users) {
      const id = byUid.get(u.uid);
      if (id) {
        const patch = {};
        if (!u.name && id.name) { u.name = id.name; patch.name = id.name; }
        if (!u.email && id.email) { u.email = id.email; patch.email = id.email; }
        if (Object.keys(patch).length) {
          writes.push(db.collection('users').doc(u.uid)
            .set(patch, { merge: true }).catch(() => { }));
        }
      }
      u.hasGoogle = !!u.email;
    }
    await Promise.all(writes);
  } catch (e) {
    console.error('backend: melengkapi identitas user gagal:', e && e.message);
  }
  return users;
}

// Baca seluruh direktori user (profil + save) lalu gabungkan.
// opts.enrichIdentity: lengkapi nama/email kosong dari Firebase Auth
// (dipakai panel admin; leaderboard/statistik tidak perlu).
async function loadAllUsers(db, opts) {
  const [profilesSnap, savesSnap] = await Promise.all([
    db.collection('users').get(),
    db.collection('saves').get()
  ]);
  const profiles = profilesSnap.docs.map(d => Object.assign({ uid: d.id }, d.data()));
  const saves = savesSnap.docs.map(d => Object.assign({ uid: d.id }, d.data()));
  const users = logic.mergeUsers(profiles, saves);
  if (opts && opts.enrichIdentity) await enrichUserIdentities(db, users);
  return users;
}

module.exports = {
  ADMIN_EMAIL,
  getDb, isConfigured, verifyUser, isAdminUser,
  sendError, httpError, fail, begin, requireUser, requireAdmin,
  parseBody, auditRef, audit, loadAllUsers, enrichUserIdentities
};
