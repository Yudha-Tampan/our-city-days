(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.AdminLogic = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  // Logika murni panel admin (tanpa DOM/Firebase) supaya bisa dites di Node,
  // sama seperti train.js/vitals.js. Daftar email admin TIDAK di sini —
  // sumber tunggalnya ADMIN_EMAILS di firebase.js, diteruskan sebagai argumen.

  const MAX_DELTA = 10000000; // batas satu kali tambah/kurang saldo

  const normEmail = e => String(e || '').trim().toLowerCase();

  // Admin = email cocok salah satu daftar (tidak peka huruf besar/kecil).
  const isAdminEmail = (email, adminEmails) => {
    const e = normEmail(email);
    if (!e || !Array.isArray(adminEmails)) return false;
    return adminEmails.some(a => normEmail(a) === e);
  };

  const cleanMoney = v => Math.max(0, Math.floor(Number(v)) || 0);
  const cleanLevel = v => Math.min(999, Math.max(1, Math.floor(Number(v)) || 1));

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

  // Gabungkan direktori user: profil users/{uid} + save lama saves/{uid}.
  // Nama/email dari profil; saldo/level dari sumber yang paling baru.
  // Hasil terurut nama -> email -> uid, tanpa duplikat.
  function mergeUsers(profiles, saves) {
    const byUid = new Map();
    for (const s of saves || []) {
      if (!s || !s.uid) continue;
      const parsed = parseSave(s.data);
      byUid.set(s.uid, {
        uid: s.uid, name: '', email: '',
        money: parsed ? parsed.money : 0,
        level: parsed ? parsed.level : 1,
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
          updatedAt: pAt, hasSave: false
        });
      } else {
        cur.name = String(p.name || cur.name || '');
        cur.email = String(p.email || cur.email || '');
        if (pAt >= cur.updatedAt) {
          cur.money = cleanMoney(p.money);
          cur.level = cleanLevel(p.level);
          cur.updatedAt = pAt;
        }
      }
    }
    return [...byUid.values()].sort((a, b) =>
      (a.name || a.email || a.uid).localeCompare(b.name || b.email || b.uid, 'id') ||
      a.uid.localeCompare(b.uid));
  }

  const filterUsers = (users, query) => {
    const q = String(query || '').trim().toLowerCase();
    if (!q) return users || [];
    return (users || []).filter(u =>
      (u.name || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q) ||
      (u.uid || '').toLowerCase().includes(q));
  };

  // Stringify stabil (kunci terurut) untuk membandingkan dua save.
  function stable(v) {
    if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']';
    if (v && typeof v === 'object') {
      return '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}';
    }
    return JSON.stringify(v);
  }

  // Apakah perbedaan save lokal vs remote HANYA saldo? Untuk menerapkan
  // perubahan saldo dari admin tanpa reload. null bila tidak bisa dibandingkan.
  function moneyOnlyDiff(localRaw, remoteRaw) {
    try {
      const a = typeof localRaw === 'string' ? JSON.parse(localRaw) : localRaw;
      const b = typeof remoteRaw === 'string' ? JSON.parse(remoteRaw) : remoteRaw;
      if (!a || !b || !a.G || !b.G) return null;
      const money = cleanMoney(b.G.money);
      const aCopy = JSON.parse(JSON.stringify(a));
      const bCopy = JSON.parse(JSON.stringify(b));
      delete aCopy.G.money;
      delete bCopy.G.money;
      return { onlyMoney: stable(aCopy) === stable(bCopy), money };
    } catch (e) { return null; }
  }

  return {
    MAX_DELTA, normEmail, isAdminEmail, cleanMoney, cleanLevel,
    parseSave, validateDelta, adjustMoney, applyDeltaToSave,
    mergeUsers, filterUsers, moneyOnlyDiff
  };
});
