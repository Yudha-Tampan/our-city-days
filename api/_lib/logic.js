'use strict';

// Logika murni backend v91 (tanpa Firebase/DOM) supaya bisa dites di Node
// lewat tests/backend.test.js. Sebagian fungsi (parseSave, validateDelta,
// applyDeltaToSave, mergeUsers) sengaja diduplikasi minimal dari admin.js di
// root repo: file di luar folder api/ belum tentu ikut ter-bundle ke fungsi
// serverless Vercel, jadi backend tidak boleh bergantung padanya. Kalau
// aturan di admin.js berubah, samakan juga di sini.

const ADMIN_EMAIL = 'yudhatampan977@gmail.com';
const MAX_DELTA = 10000000; // batas satu kali tambah/kurang saldo (sama dgn admin.js)
const START_MONEY = 500; // config.json startMoney / START_MONEY di game.js
const MAX_REASON_LENGTH = 200;
const MAX_ANNOUNCEMENT_LENGTH = 500;
const MAX_REDEEM_AMOUNT = 10000000;
const MAX_REDEEM_USES = 100000;
const DAILY_BASE = 100; // hadiah harian dasar (¥)
const DAILY_STREAK_BONUS = 20; // tambahan per hari streak
const DAILY_STREAK_BONUS_CAP = 200; // bonus streak maksimum (total maks ¥300)
const LEADERBOARD_LIMIT = 20;
const DAY_MS = 24 * 60 * 60 * 1000;

const normEmail = e => String(e || '').trim().toLowerCase();
const isAdminEmail = email => normEmail(email) === ADMIN_EMAIL;
const cleanMoney = v => Math.max(0, Math.floor(Number(v)) || 0);
const cleanLevel = v => Math.min(999, Math.max(1, Math.floor(Number(v)) || 1));

// ---------- Save game ----------

// Baca saldo+level dari save mentah (string JSON atau objek). null bila rusak.
function parseSave(raw) {
  try {
    const d = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!d || typeof d !== 'object' || !d.G || typeof d.G !== 'object') return null;
    return { money: cleanMoney(d.G.money), level: cleanLevel(d.G.level) };
  } catch (e) { return null; }
}

// Delta harus bilangan bulat bukan nol dalam batas wajar. null bila tidak valid.
function validateDelta(delta) {
  const n = Number(delta);
  if (!Number.isFinite(n) || !Number.isInteger(n) || n === 0) return null;
  if (Math.abs(n) > MAX_DELTA) return null;
  return n;
}

const adjustMoney = (money, delta) => Math.max(0, cleanMoney(money) + delta);

// Terapkan delta ke save mentah; kembalikan save baru + saldo hasil. null bila rusak.
function applyDeltaToSave(raw, delta) {
  const d = validateDelta(delta);
  if (d === null) return null;
  try {
    const obj = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!obj || typeof obj !== 'object' || !obj.G || typeof obj.G !== 'object') return null;
    const copy = JSON.parse(JSON.stringify(obj));
    copy.G.money = adjustMoney(copy.G.money, d);
    return { raw: JSON.stringify(copy), money: copy.G.money, level: cleanLevel(copy.G.level) };
  } catch (e) { return null; }
}

// G segar persis seperti "mulai baru" di game.js (baris Object.assign(G, {...})).
// fs/date/npc dibiarkan null: loadGame() menormalisasikannya (normFs/normDate/
// normalizeRelations menerima null), sama seperti G awal sebelum main.
function freshG() {
  return {
    level: 1, exp: 0, money: START_MONEY, hp: 100, food: 100, drink: 100,
    stage: 0, side: 'none', inv: {}, cart: {}, owned: {},
    fs: null, day: 1, fsDay: 0, date: null, npc: null
  };
}

// Save segar untuk reset: G diganti total, field level-atas lain (x, inStore,
// inRoom, picLoc, time) dipertahankan dari save lama bila ada supaya pemain
// tidak berpindah tempat. Tanpa save lama: posisi awal seperti saveGame baru.
function buildFreshSave(existingRaw) {
  let base = { x: 0, inStore: false, inRoom: false, picLoc: null, time: 420 };
  try {
    const obj = typeof existingRaw === 'string' ? JSON.parse(existingRaw) : existingRaw;
    if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
      base = Object.assign({}, obj);
      delete base.G;
    }
  } catch (e) { /* save lama rusak: pakai base awal */ }
  base.G = freshG();
  return { raw: JSON.stringify(base), money: START_MONEY, level: 1 };
}

// Tambah/kurang saldo dengan aman walau save hilang/rusak: kalau save valid
// dipakai apa adanya; kalau tidak, dibuat save segar dengan saldo awal dari
// profil users/{uid} (profileMoney), atau START_MONEY bila profil pun tidak
// ada (profileMoney === null). Hasil saldo tidak pernah negatif.
function creditSave(rawSave, profileMoney, delta) {
  const d = validateDelta(delta);
  if (d === null) return null;
  const applied = applyDeltaToSave(rawSave, d);
  if (applied) {
    return { raw: applied.raw, before: parseSave(rawSave).money, after: applied.money, level: applied.level };
  }
  const before = profileMoney === null || profileMoney === undefined
    ? START_MONEY : cleanMoney(profileMoney);
  const fresh = buildFreshSave(rawSave);
  const obj = JSON.parse(fresh.raw);
  obj.G.money = adjustMoney(before, d);
  return { raw: JSON.stringify(obj), before, after: obj.G.money, level: 1 };
}

// ---------- Validasi input ----------

// UID Firebase: string non-kosong tanpa karakter path/whitespace.
function validateUid(uid) {
  if (typeof uid !== 'string') return null;
  const u = uid.trim();
  if (!u || u.length > 128 || /[\s/]/.test(u)) return null;
  return u;
}

// Alasan opsional untuk audit; dipotong ke batas, bukan ditolak.
function validateReason(reason) {
  if (reason === undefined || reason === null) return '';
  return String(reason).trim().slice(0, MAX_REASON_LENGTH);
}

// Teks pengumuman: wajib, 1..500 karakter setelah trim. null bila tidak valid.
function validateAnnouncement(text) {
  if (typeof text !== 'string') return null;
  const t = text.trim();
  if (!t || t.length > MAX_ANNOUNCEMENT_LENGTH) return null;
  return t;
}

// Kode redeem dinormalisasi huruf besar. Format: 3-32 karakter A-Z 0-9 dan
// tanda hubung, diawali alfanumerik. null bila tidak valid.
const REDEEM_CODE_RE = /^[A-Z0-9][A-Z0-9-]{2,31}$/;
function normalizeRedeemCode(code) {
  if (typeof code !== 'string') return null;
  const c = code.trim().toUpperCase();
  return REDEEM_CODE_RE.test(c) ? c : null;
}

// Validasi pembuatan kode redeem. expiresAt boleh ms epoch (number) atau
// string ISO; kosong = tanpa kedaluwarsa (null). Mengembalikan
// { value: {code|null, amount, maxUses, expiresAt} } atau { error: pesan }.
// code null artinya admin tidak mengisi -> server membuatkan kode acak.
function validateRedeemCreate(input, now) {
  const body = input && typeof input === 'object' ? input : {};
  const at = Number(now) || Date.now();
  let code = null;
  if (body.code !== undefined && body.code !== null && String(body.code).trim() !== '') {
    code = normalizeRedeemCode(body.code);
    if (!code) return { error: 'Format kode tidak valid (3-32 karakter huruf/angka/tanda hubung).' };
  }
  const amount = Number(body.amount);
  if (!Number.isInteger(amount) || amount <= 0 || amount > MAX_REDEEM_AMOUNT) {
    return { error: 'Jumlah hadiah harus bilangan bulat 1 sampai ' + MAX_REDEEM_AMOUNT + '.' };
  }
  const maxUses = Number(body.maxUses);
  if (!Number.isInteger(maxUses) || maxUses <= 0 || maxUses > MAX_REDEEM_USES) {
    return { error: 'Batas pemakaian harus bilangan bulat 1 sampai ' + MAX_REDEEM_USES + '.' };
  }
  let expiresAt = null;
  if (body.expiresAt !== undefined && body.expiresAt !== null && body.expiresAt !== '') {
    expiresAt = typeof body.expiresAt === 'number' ? body.expiresAt : Date.parse(String(body.expiresAt));
    if (!Number.isFinite(expiresAt)) return { error: 'Tanggal kedaluwarsa tidak valid.' };
    expiresAt = Math.floor(expiresAt);
    if (expiresAt <= at) return { error: 'Tanggal kedaluwarsa harus di masa depan.' };
  }
  return { value: { code, amount, maxUses, expiresAt } };
}

// Kode acak 8 karakter dari alfabet tanpa huruf/angka yang mirip (0/O, 1/I/L).
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
function generateRedeemCode(randomInt) {
  const pick = typeof randomInt === 'function'
    ? randomInt
    : max => Math.floor(Math.random() * max);
  let out = '';
  for (let i = 0; i < 8; i++) out += CODE_ALPHABET[pick(CODE_ALPHABET.length) % CODE_ALPHABET.length];
  return out;
}

// Kelayakan redeem satu kode. Mengembalikan { ok:true } atau
// { ok:false, status, error } sesuai kontrak API.
function checkRedeemEligibility(input) {
  const { exists, expiresAt, used, maxUses, alreadyRedeemed, now } = input || {};
  if (!exists) return { ok: false, status: 404, error: 'code_not_found' };
  if (expiresAt !== null && expiresAt !== undefined && Number(expiresAt) <= (Number(now) || Date.now())) {
    return { ok: false, status: 410, error: 'code_expired' };
  }
  if (alreadyRedeemed) return { ok: false, status: 409, error: 'already_redeemed' };
  if (cleanMoney(used) >= Math.max(0, Math.floor(Number(maxUses)) || 0)) {
    return { ok: false, status: 409, error: 'code_used_up' };
  }
  return { ok: true };
}

// ---------- Direktori user, leaderboard, statistik ----------

// Peta identitas Firebase Auth (array [{uid,name,email}] atau objek
// {uid:{name,email}}), sama seperti authIdentityMap di admin.js.
function authIdentityMap(authIdentities) {
  const map = new Map();
  if (Array.isArray(authIdentities)) {
    for (const a of authIdentities) {
      if (a && a.uid) map.set(a.uid, { name: String(a.name || ''), email: String(a.email || '') });
    }
  } else if (authIdentities && typeof authIdentities === 'object') {
    for (const uid of Object.keys(authIdentities)) {
      const a = authIdentities[uid] || {};
      map.set(uid, { name: String(a.name || ''), email: String(a.email || '') });
    }
  }
  return map;
}

// Nama tampilan: nama -> email -> label akun belum login Google.
function displayName(user) {
  const u = user || {};
  return String(u.name || '').trim() || String(u.email || '').trim() ||
    ('User ' + String(u.uid || '').slice(0, 8) + ' (belum login Google)');
}

// Gabungkan profil users/{uid} + save saves/{uid} (seperti mergeUsers di
// admin.js) ditambah flag banned dan createdAt dari profil. Prioritas
// identitas: profil > identitas Auth (argumen ketiga, opsional) > kosong.
// Saldo/level dari sumber yang paling baru.
function mergeUsers(profiles, saves, authIdentities) {
  const byUid = new Map();
  for (const s of saves || []) {
    if (!s || !s.uid) continue;
    const parsed = parseSave(s.data);
    byUid.set(s.uid, {
      uid: s.uid, name: '', email: '',
      money: parsed ? parsed.money : 0,
      level: parsed ? parsed.level : 1,
      banned: false, createdAt: 0,
      updatedAt: Number(s.updatedAt) || 0,
      hasSave: !!parsed
    });
  }
  for (const p of profiles || []) {
    if (!p || !p.uid) continue;
    const cur = byUid.get(p.uid);
    const pAt = Number(p.updatedAt) || 0;
    if (!cur) {
      byUid.set(p.uid, {
        uid: p.uid, name: String(p.name || ''), email: String(p.email || ''),
        money: cleanMoney(p.money), level: cleanLevel(p.level),
        banned: p.banned === true, createdAt: Number(p.createdAt) || 0,
        updatedAt: pAt, hasSave: false
      });
    } else {
      cur.name = String(p.name || cur.name || '');
      cur.email = String(p.email || cur.email || '');
      cur.banned = p.banned === true;
      cur.createdAt = Number(p.createdAt) || 0;
      if (pAt >= cur.updatedAt) {
        cur.money = cleanMoney(p.money);
        cur.level = cleanLevel(p.level);
        cur.updatedAt = pAt;
      }
    }
  }
  const authByUid = authIdentityMap(authIdentities);
  for (const cur of byUid.values()) {
    const a = authByUid.get(cur.uid);
    if (a) {
      if (!cur.name) cur.name = a.name;
      if (!cur.email) cur.email = a.email;
    }
    cur.hasGoogle = !!cur.email;
  }
  return [...byUid.values()].sort((a, b) =>
    (a.name || a.email || a.uid).localeCompare(b.name || b.email || b.uid, 'id') ||
    a.uid.localeCompare(b.uid));
}

// Leaderboard publik: level tertinggi dulu, lalu saldo; user banned disaring;
// hanya nama (tanpa email/uid). Nama kosong ditampilkan sebagai "Pemain".
function leaderboardEntries(users, limit) {
  const n = Math.max(1, Math.floor(Number(limit)) || LEADERBOARD_LIMIT);
  return (users || [])
    .filter(u => u && !u.banned)
    .slice()
    .sort((a, b) =>
      cleanLevel(b.level) - cleanLevel(a.level) ||
      cleanMoney(b.money) - cleanMoney(a.money) ||
      String(a.name || '').localeCompare(String(b.name || ''), 'id'))
    .slice(0, n)
    .map((u, i) => ({
      rank: i + 1,
      name: String(u.name || '').trim() || 'Pemain',
      level: cleanLevel(u.level),
      money: cleanMoney(u.money)
    }));
}

// Statistik ringkas untuk panel admin. newUsers7d hanya menghitung user yang
// profilnya punya createdAt (dicap backend saat pertama kali klaim harian /
// redeem); user lama sebelum v91 tidak punya createdAt sehingga tidak
// terhitung — lihat BACKEND.md.
function computeStats(users, now) {
  const at = Number(now) || Date.now();
  const cutoff = at - 7 * DAY_MS;
  const list = users || [];
  return {
    totalUsers: list.length,
    active7d: list.filter(u => (Number(u.updatedAt) || 0) >= cutoff).length,
    totalBalance: list.reduce((sum, u) => sum + cleanMoney(u.money), 0),
    newUsers7d: list.filter(u => (Number(u.createdAt) || 0) >= cutoff && Number(u.createdAt) > 0).length
  };
}

// ---------- Hadiah harian (Asia/Jakarta) ----------

// Kunci tanggal kalender Asia/Jakarta, format YYYY-MM-DD.
function jakartaDateKey(date) {
  const d = date instanceof Date ? date : new Date(date === undefined ? Date.now() : date);
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(d);
  const get = type => parts.find(p => p.type === type).value;
  return get('year') + '-' + get('month') + '-' + get('day');
}

// Geser kunci tanggal YYYY-MM-DD sebanyak `days` hari (aritmetika UTC murni,
// tidak terpengaruh zona waktu).
function shiftDateKey(key, days) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key || ''));
  if (!m) return null;
  const t = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) + days * DAY_MS;
  const d = new Date(t);
  const pad = n => String(n).padStart(2, '0');
  return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
}

// Hitung klaim harian: sekali per hari kalender Jakarta. Streak naik bila
// kemarin klaim, reset ke 1 bila bolong. Hadiah = ¥100 + bonus streak
// ¥20/hari di atas hari pertama, bonus dibatasi ¥200 (maks total ¥300).
function calcDailyReward(input, todayKey) {
  const last = input && typeof input.lastDailyDate === 'string' ? input.lastDailyDate : null;
  const prevStreak = Math.max(0, Math.floor(Number(input && input.streak)) || 0);
  if (last === todayKey) {
    return { claimed: false, amount: 0, streak: prevStreak, date: todayKey };
  }
  const streak = last !== null && last === shiftDateKey(todayKey, -1) ? prevStreak + 1 : 1;
  const bonus = Math.min((streak - 1) * DAILY_STREAK_BONUS, DAILY_STREAK_BONUS_CAP);
  return { claimed: true, amount: DAILY_BASE + bonus, streak, date: todayKey };
}

module.exports = {
  ADMIN_EMAIL, MAX_DELTA, START_MONEY,
  MAX_REASON_LENGTH, MAX_ANNOUNCEMENT_LENGTH,
  MAX_REDEEM_AMOUNT, MAX_REDEEM_USES,
  DAILY_BASE, DAILY_STREAK_BONUS, DAILY_STREAK_BONUS_CAP,
  LEADERBOARD_LIMIT,
  normEmail, isAdminEmail, cleanMoney, cleanLevel,
  parseSave, validateDelta, adjustMoney, applyDeltaToSave,
  freshG, buildFreshSave, creditSave,
  validateUid, validateReason, validateAnnouncement,
  normalizeRedeemCode, validateRedeemCreate, generateRedeemCode,
  checkRedeemEligibility,
  mergeUsers, authIdentityMap, displayName,
  leaderboardEntries, computeStats,
  jakartaDateKey, shiftDateKey, calcDailyReward
};
