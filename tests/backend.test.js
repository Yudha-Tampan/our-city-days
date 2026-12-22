const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../api/_lib/logic.js');

const save = (money, level = 3, extra = {}) =>
  JSON.stringify({ x: 10, inStore: false, G: { money, level, exp: 5, ...extra }, time: 420 });

// ---------- Validasi ----------

test('validateUid menerima uid wajar, menolak kosong/path/spasi', () => {
  assert.equal(L.validateUid('abc123XYZ'), 'abc123XYZ');
  assert.equal(L.validateUid('  abc  '), 'abc');
  assert.equal(L.validateUid(''), null);
  assert.equal(L.validateUid('a/b'), null);
  assert.equal(L.validateUid('a b'), null);
  assert.equal(L.validateUid(123), null);
  assert.equal(L.validateUid(null), null);
  assert.equal(L.validateUid('x'.repeat(129)), null);
});

test('validateDelta sama seperti admin.js: bulat, bukan nol, maks 10 juta', () => {
  assert.equal(L.validateDelta(1000), 1000);
  assert.equal(L.validateDelta(-500), -500);
  assert.equal(L.validateDelta(0), null);
  assert.equal(L.validateDelta(1.5), null);
  assert.equal(L.validateDelta('abc'), null);
  assert.equal(L.validateDelta(L.MAX_DELTA), L.MAX_DELTA);
  assert.equal(L.validateDelta(L.MAX_DELTA + 1), null);
  assert.equal(L.validateDelta(-L.MAX_DELTA - 1), null);
});

test('validateReason opsional dan dipotong 200 karakter', () => {
  assert.equal(L.validateReason(undefined), '');
  assert.equal(L.validateReason(null), '');
  assert.equal(L.validateReason('  hadiah event  '), 'hadiah event');
  assert.equal(L.validateReason('x'.repeat(300)).length, 200);
});

test('validateAnnouncement wajib 1-500 karakter', () => {
  assert.equal(L.validateAnnouncement('  Halo pemain!  '), 'Halo pemain!');
  assert.equal(L.validateAnnouncement(''), null);
  assert.equal(L.validateAnnouncement('   '), null);
  assert.equal(L.validateAnnouncement('x'.repeat(500)).length, 500);
  assert.equal(L.validateAnnouncement('x'.repeat(501)), null);
  assert.equal(L.validateAnnouncement(42), null);
});

test('normalizeRedeemCode huruf besar, format 3-32 karakter', () => {
  assert.equal(L.normalizeRedeemCode(' hadiah-2026 '), 'HADIAH-2026');
  assert.equal(L.normalizeRedeemCode('ABC'), 'ABC');
  assert.equal(L.normalizeRedeemCode('AB'), null);
  assert.equal(L.normalizeRedeemCode('-ABC'), null);
  assert.equal(L.normalizeRedeemCode('kode rahasia'), null);
  assert.equal(L.normalizeRedeemCode('kode!'), null);
  assert.equal(L.normalizeRedeemCode('A'.repeat(33)), null);
  assert.equal(L.normalizeRedeemCode(null), null);
});

test('validateRedeemCreate: amount/maxUses/expiresAt/code', () => {
  const now = Date.UTC(2026, 11, 22);
  assert.deepEqual(
    L.validateRedeemCreate({ amount: 1000, maxUses: 50 }, now).value,
    { code: null, amount: 1000, maxUses: 50, expiresAt: null });
  assert.deepEqual(
    L.validateRedeemCreate(
      { code: 'event', amount: 500, maxUses: 1, expiresAt: '2027-01-01T00:00:00Z' }, now).value,
    { code: 'EVENT', amount: 500, maxUses: 1, expiresAt: Date.UTC(2027, 0, 1) });
  assert.equal(
    L.validateRedeemCreate({ amount: 500, maxUses: 1, expiresAt: now + 1000 }, now).value.expiresAt,
    now + 1000);
  assert.ok(L.validateRedeemCreate({ amount: 0, maxUses: 1 }, now).error);
  assert.ok(L.validateRedeemCreate({ amount: -5, maxUses: 1 }, now).error);
  assert.ok(L.validateRedeemCreate({ amount: 1.5, maxUses: 1 }, now).error);
  assert.ok(L.validateRedeemCreate({ amount: L.MAX_REDEEM_AMOUNT + 1, maxUses: 1 }, now).error);
  assert.ok(L.validateRedeemCreate({ amount: 100, maxUses: 0 }, now).error);
  assert.ok(L.validateRedeemCreate({ amount: 100, maxUses: L.MAX_REDEEM_USES + 1 }, now).error);
  assert.ok(L.validateRedeemCreate({ code: '!!', amount: 100, maxUses: 1 }, now).error);
  assert.ok(L.validateRedeemCreate({ amount: 100, maxUses: 1, expiresAt: now - 1 }, now).error);
  assert.ok(L.validateRedeemCreate({ amount: 100, maxUses: 1, expiresAt: 'bukan tanggal' }, now).error);
  assert.ok(L.validateRedeemCreate(null, now).error);
});

test('generateRedeemCode 8 karakter dari alfabet aman', () => {
  let i = 0;
  const code = L.generateRedeemCode(max => (i++) % max);
  assert.equal(code.length, 8);
  assert.equal(L.normalizeRedeemCode(code), code);
  assert.ok(!/[01ILO]/.test(code));
});

// ---------- Merge user + banned ----------

test('mergeUsers menggabungkan profil+save dan membawa flag banned', () => {
  const users = L.mergeUsers(
    [
      { uid: 'a', name: 'Ani', email: 'ani@x.id', money: 900, level: 5, banned: true, updatedAt: 200, createdAt: 100 },
      { uid: 'b', name: 'Budi', email: 'budi@x.id', money: 100, level: 2, updatedAt: 50 }
    ],
    [
      { uid: 'a', data: save(300, 4), updatedAt: 150 },
      { uid: 'c', data: save(700, 7), updatedAt: 300 }
    ]);
  assert.equal(users.length, 3);
  const byUid = Object.fromEntries(users.map(u => [u.uid, u]));
  // Profil a lebih baru dari save-nya: saldo/level dari profil, banned ikut.
  assert.deepEqual(
    { money: byUid.a.money, level: byUid.a.level, banned: byUid.a.banned, createdAt: byUid.a.createdAt },
    { money: 900, level: 5, banned: true, createdAt: 100 });
  assert.equal(byUid.b.banned, false);
  // c hanya punya save: tanpa nama/email, tidak banned.
  assert.deepEqual(
    { name: byUid.c.name, money: byUid.c.money, level: byUid.c.level, banned: byUid.c.banned },
    { name: '', money: 700, level: 7, banned: false });
});

test('mergeUsers: save lebih baru menang atas profil untuk saldo/level', () => {
  const [u] = L.mergeUsers(
    [{ uid: 'a', name: 'Ani', money: 100, level: 1, banned: true, updatedAt: 10 }],
    [{ uid: 'a', data: save(2000, 9), updatedAt: 20 }]);
  assert.equal(u.money, 2000);
  assert.equal(u.level, 9);
  assert.equal(u.banned, true); // banned selalu dari profil
});

// ---------- Leaderboard & statistik ----------

test('leaderboardEntries: level lalu saldo, banned disaring, maks 20, tanpa email', () => {
  const users = [
    { uid: '1', name: 'Rendah Kaya', email: 'a@x.id', level: 2, money: 99999 },
    { uid: '2', name: 'Tinggi', email: 'b@x.id', level: 10, money: 100 },
    { uid: '3', name: 'Tinggi Kaya', email: 'c@x.id', level: 10, money: 500 },
    { uid: '4', name: 'Banned', email: 'd@x.id', level: 99, money: 99999, banned: true },
    { uid: '5', name: '', email: 'e@x.id', level: 1, money: 0 }
  ];
  const entries = L.leaderboardEntries(users);
  assert.deepEqual(entries.map(e => e.name), ['Tinggi Kaya', 'Tinggi', 'Rendah Kaya', 'Pemain']);
  assert.deepEqual(entries[0], { rank: 1, name: 'Tinggi Kaya', level: 10, money: 500 });
  for (const e of entries) {
    assert.deepEqual(Object.keys(e).sort(), ['level', 'money', 'name', 'rank']);
  }
  const many = Array.from({ length: 30 }, (_, i) => ({ uid: String(i), name: 'P' + i, level: 1, money: i }));
  assert.equal(L.leaderboardEntries(many).length, 20);
  assert.equal(L.leaderboardEntries(many)[0].money, 29);
});

test('computeStats: total, aktif 7 hari, total saldo, user baru 7 hari', () => {
  const now = Date.UTC(2026, 11, 22);
  const day = 24 * 60 * 60 * 1000;
  const stats = L.computeStats([
    { uid: 'a', money: 100, updatedAt: now - day, createdAt: now - day },
    { uid: 'b', money: 250, updatedAt: now - 8 * day, createdAt: now - 30 * day },
    { uid: 'c', money: 50, updatedAt: now, createdAt: 0 } // user lama tanpa createdAt
  ], now);
  assert.deepEqual(stats, { totalUsers: 3, active7d: 2, totalBalance: 400, newUsers7d: 1 });
  assert.deepEqual(L.computeStats([], now),
    { totalUsers: 0, active7d: 0, totalBalance: 0, newUsers7d: 0 });
});

// ---------- Hadiah harian ----------

test('jakartaDateKey memakai kalender Asia/Jakarta (UTC+7)', () => {
  // 2026-12-22 16:59 UTC = 23:59 WIB masih tanggal 22.
  assert.equal(L.jakartaDateKey(new Date(Date.UTC(2026, 11, 22, 16, 59))), '2026-12-22');
  // 2026-12-22 17:00 UTC = 2026-12-23 00:00 WIB.
  assert.equal(L.jakartaDateKey(new Date(Date.UTC(2026, 11, 22, 17, 0))), '2026-12-23');
  assert.equal(L.jakartaDateKey(new Date(Date.UTC(2026, 0, 1, 0, 0))), '2026-01-01');
});

test('shiftDateKey melewati batas bulan/tahun', () => {
  assert.equal(L.shiftDateKey('2026-12-22', -1), '2026-12-21');
  assert.equal(L.shiftDateKey('2027-01-01', -1), '2026-12-31');
  assert.equal(L.shiftDateKey('2026-02-28', 1), '2026-03-01');
  assert.equal(L.shiftDateKey('rusak', 1), null);
});

test('calcDailyReward: klaim pertama, streak, bolong, sudah klaim, cap bonus', () => {
  assert.deepEqual(L.calcDailyReward({}, '2026-12-22'),
    { claimed: true, amount: 100, streak: 1, date: '2026-12-22' });
  assert.deepEqual(
    L.calcDailyReward({ lastDailyDate: '2026-12-21', streak: 1 }, '2026-12-22'),
    { claimed: true, amount: 120, streak: 2, date: '2026-12-22' });
  assert.deepEqual(
    L.calcDailyReward({ lastDailyDate: '2026-12-20', streak: 5 }, '2026-12-22'),
    { claimed: true, amount: 100, streak: 1, date: '2026-12-22' });
  assert.deepEqual(
    L.calcDailyReward({ lastDailyDate: '2026-12-22', streak: 3 }, '2026-12-22'),
    { claimed: false, amount: 0, streak: 3, date: '2026-12-22' });
  // Streak panjang: bonus dibatasi ¥200, total maks ¥300.
  assert.deepEqual(
    L.calcDailyReward({ lastDailyDate: '2026-12-21', streak: 30 }, '2026-12-22'),
    { claimed: true, amount: 300, streak: 31, date: '2026-12-22' });
  // Streak rusak di profil tidak membuat hadiah negatif/NaN.
  assert.equal(L.calcDailyReward({ lastDailyDate: '2026-12-21', streak: 'x' }, '2026-12-22').streak, 1);
});

// ---------- Redeem ----------

test('checkRedeemEligibility sesuai kontrak error', () => {
  const now = 1000000;
  const base = { exists: true, expiresAt: null, used: 0, maxUses: 10, alreadyRedeemed: false, now };
  assert.deepEqual(L.checkRedeemEligibility(base), { ok: true });
  assert.deepEqual(L.checkRedeemEligibility({ ...base, exists: false }),
    { ok: false, status: 404, error: 'code_not_found' });
  assert.deepEqual(L.checkRedeemEligibility({ ...base, expiresAt: now }),
    { ok: false, status: 410, error: 'code_expired' });
  assert.deepEqual(L.checkRedeemEligibility({ ...base, expiresAt: now + 1 }), { ok: true });
  assert.deepEqual(L.checkRedeemEligibility({ ...base, alreadyRedeemed: true }),
    { ok: false, status: 409, error: 'already_redeemed' });
  assert.deepEqual(L.checkRedeemEligibility({ ...base, used: 10 }),
    { ok: false, status: 409, error: 'code_used_up' });
});

// ---------- Save segar & kredit saldo ----------

test('buildFreshSave: G segar ¥500 level 1, field level-atas dipertahankan', () => {
  const fresh = L.buildFreshSave(save(99999, 50, { inv: { aqua: 3 } }));
  assert.equal(fresh.money, 500);
  assert.equal(fresh.level, 1);
  const obj = JSON.parse(fresh.raw);
  assert.equal(obj.x, 10);
  assert.equal(obj.time, 420);
  assert.deepEqual(
    {
      money: obj.G.money, level: obj.G.level, exp: obj.G.exp, hp: obj.G.hp,
      food: obj.G.food, drink: obj.G.drink, stage: obj.G.stage, side: obj.G.side,
      inv: obj.G.inv, cart: obj.G.cart, owned: obj.G.owned, day: obj.G.day
    },
    {
      money: 500, level: 1, exp: 0, hp: 100, food: 100, drink: 100,
      stage: 0, side: 'none', inv: {}, cart: {}, owned: {}, day: 1
    });
  // Tanpa save lama / save rusak: posisi awal.
  for (const raw of [null, undefined, 'bukan json', '{"x":1}']) {
    const f = JSON.parse(L.buildFreshSave(raw).raw);
    assert.equal(f.G.money, 500);
    assert.equal(f.G.level, 1);
  }
  assert.equal(JSON.parse(L.buildFreshSave(null).raw).time, 420);
});

test('creditSave: save valid, clamp nol, save hilang/rusak pakai saldo profil', () => {
  const up = L.creditSave(save(500, 4), 500, 250);
  assert.deepEqual({ before: up.before, after: up.after, level: up.level },
    { before: 500, after: 750, level: 4 });
  assert.equal(L.parseSave(up.raw).money, 750);

  const clamped = L.creditSave(save(100), 100, -500);
  assert.equal(clamped.after, 0);

  // Save hilang tapi profil ada: mulai dari saldo profil.
  const fromProfile = L.creditSave(null, 2000, 100);
  assert.deepEqual({ before: fromProfile.before, after: fromProfile.after },
    { before: 2000, after: 2100 });
  assert.equal(L.parseSave(fromProfile.raw).money, 2100);

  // Save rusak + profil ada: sama, field level-atas save lama dipertahankan.
  const fromBroken = L.creditSave('{"x":77,"G":"rusak"}', 300, 50);
  assert.equal(fromBroken.after, 350);
  assert.equal(JSON.parse(fromBroken.raw).x, 77);

  // Tidak ada save dan profil: mulai dari saldo awal ¥500.
  const brandNew = L.creditSave(null, null, 100);
  assert.deepEqual({ before: brandNew.before, after: brandNew.after },
    { before: 500, after: 600 });

  assert.equal(L.creditSave(save(500), 500, 0), null);
  assert.equal(L.creditSave(save(500), 500, L.MAX_DELTA + 1), null);
});

test('isAdminEmail hanya email admin, tidak peka huruf besar/kecil', () => {
  assert.equal(L.isAdminEmail('yudhatampan977@gmail.com'), true);
  assert.equal(L.isAdminEmail('  YudhaTampan977@Gmail.COM '), true);
  assert.equal(L.isAdminEmail('oranglain@gmail.com'), false);
  assert.equal(L.isAdminEmail(''), false);
  assert.equal(L.isAdminEmail(null), false);
});

// ---------- Identitas user (v92) ----------

test('mergeUsers backend: identitas Auth mengisi nama/email kosong, profil menang', () => {
  const users = L.mergeUsers(
    [
      { uid: 'admin1', name: '', email: '', money: 900, level: 5, updatedAt: 200 },
      { uid: 'b', name: 'Budi Profil', email: '', money: 100, level: 2, updatedAt: 100 }
    ],
    [{ uid: 'anon12345678', data: save(50, 1), updatedAt: 300 }],
    [
      { uid: 'admin1', name: 'Clara', email: 'yudhatampan977@gmail.com' },
      { uid: 'b', name: 'Budi Auth', email: 'budi@x.id' }
    ]);
  const byUid = Object.fromEntries(users.map(u => [u.uid, u]));
  assert.equal(byUid.admin1.name, 'Clara');
  assert.equal(byUid.admin1.email, 'yudhatampan977@gmail.com');
  assert.equal(byUid.admin1.hasGoogle, true);
  assert.equal(byUid.b.name, 'Budi Profil'); // profil tidak ditimpa Auth
  assert.equal(byUid.b.email, 'budi@x.id');  // yang kosong diisi Auth
  assert.equal(byUid.anon12345678.hasGoogle, false);
  assert.equal(L.displayName(byUid.anon12345678), 'User anon1234 (belum login Google)');
  assert.equal(L.displayName(byUid.admin1), 'Clara');
});
