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

  // Peta identitas dari Firebase Auth: terima array [{uid,name,email}]
  // atau objek {uid:{name,email}}. Dipakai mengisi nama/email yang kosong
  // di profil (mis. profil dibuat saat anonim lalu akun ditautkan Google,
  // atau cermin profil belum sempat menulis nama/email).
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

  // Isi nama/email user yang masih kosong dari identitas lain (Auth/admin
  // sendiri). Nilai yang sudah ada TIDAK ditimpa. Mengembalikan salinan.
  function preferIdentity(user, identity) {
    if (!user) return user;
    const id = identity || {};
    return Object.assign({}, user, {
      name: String(user.name || id.name || ''),
      email: String(user.email || id.email || '')
    });
  }

  // Nama tampilan kartu user: nama profil/Auth -> email -> label jelas
  // untuk akun lama/anonim yang belum pernah login Google.
  function displayName(user) {
    const u = user || {};
    return String(u.name || '').trim() || String(u.email || '').trim() ||
      ('User ' + String(u.uid || '').slice(0, 8) + ' (belum login Google)');
  }

  // Gabungkan direktori user: profil users/{uid} + save lama saves/{uid}.
  // Prioritas identitas: nama/email profil > identitas Auth (argumen ketiga,
  // opsional) > kosong (ditampilkan displayName sebagai belum login Google).
  // Saldo/level dari sumber yang paling baru.
  // Hasil terurut nama -> email -> uid, tanpa duplikat.
  function mergeUsers(profiles, saves, authIdentities) {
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
    mergeUsers, filterUsers, moneyOnlyDiff,
    authIdentityMap, preferIdentity, displayName
  };
});
