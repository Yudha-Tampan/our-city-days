const test = require('node:test');
const assert = require('node:assert/strict');
const Admin = require('../admin.js');

const ADMINS = ['yudhatampan977@gmail.com'];
const save = (money, level = 3, extra = {}) =>
  JSON.stringify({ x: 10, inStore: false, G: { money, level, exp: 5, ...extra }, time: 420 });

test('isAdminEmail cocok tanpa peka huruf besar/kecil dan spasi', () => {
  assert.equal(Admin.isAdminEmail('yudhatampan977@gmail.com', ADMINS), true);
  assert.equal(Admin.isAdminEmail('  YudhaTampan977@Gmail.COM ', ADMINS), true);
  assert.equal(Admin.isAdminEmail('oranglain@gmail.com', ADMINS), false);
  assert.equal(Admin.isAdminEmail('', ADMINS), false);
  assert.equal(Admin.isAdminEmail(null, ADMINS), false);
  assert.equal(Admin.isAdminEmail('yudhatampan977@gmail.com', null), false);
});

test('parseSave membaca saldo dan level, menolak save rusak', () => {
  assert.deepEqual(Admin.parseSave(save(750, 4)), { money: 750, level: 4 });
  assert.deepEqual(Admin.parseSave(save(-50, 0)), { money: 0, level: 1 });
  assert.equal(Admin.parseSave('bukan json'), null);
  assert.equal(Admin.parseSave('{"x":1}'), null);
  assert.equal(Admin.parseSave(null), null);
});

test('validateDelta hanya menerima bilangan bulat bukan nol dalam batas', () => {
  assert.equal(Admin.validateDelta(1000), 1000);
  assert.equal(Admin.validateDelta(-500), -500);
  assert.equal(Admin.validateDelta(0), null);
  assert.equal(Admin.validateDelta(1.5), null);
  assert.equal(Admin.validateDelta('abc'), null);
  assert.equal(Admin.validateDelta(NaN), null);
  assert.equal(Admin.validateDelta(Admin.MAX_DELTA + 1), null);
  assert.equal(Admin.validateDelta(Admin.MAX_DELTA), Admin.MAX_DELTA);
});

test('applyDeltaToSave menambah/mengurang saldo dan tidak pernah negatif', () => {
  const up = Admin.applyDeltaToSave(save(500), 250);
  assert.equal(up.money, 750);
  assert.equal(Admin.parseSave(up.raw).money, 750);
  const down = Admin.applyDeltaToSave(save(500), -900);
  assert.equal(down.money, 0);
  // Field lain tidak berubah.
  const obj = JSON.parse(up.raw);
  assert.equal(obj.x, 10);
  assert.equal(obj.G.exp, 5);
  assert.equal(Admin.applyDeltaToSave('rusak', 100), null);
  assert.equal(Admin.applyDeltaToSave(save(500), 0), null);
});

test('mergeUsers menggabungkan profil dan save lama tanpa duplikat', () => {
  const profiles = [
    { uid: 'a', name: 'Clara', email: 'clara@x.id', money: 900, level: 5, updatedAt: 200 },
    { uid: 'c', name: 'Budi', email: 'budi@x.id', money: 100, level: 2, updatedAt: 100 }
  ];
  const saves = [
    { uid: 'a', data: save(800, 5), updatedAt: 150 },   // profil lebih baru
    { uid: 'b', data: save(300, 2), updatedAt: 120 },   // user lama tanpa profil
    { uid: 'c', data: save(450, 3), updatedAt: 300 }    // save lebih baru dari profil
  ];
  const users = Admin.mergeUsers(profiles, saves);
  assert.equal(users.length, 3);
  const byUid = Object.fromEntries(users.map(u => [u.uid, u]));
  assert.equal(byUid.a.money, 900);
  assert.equal(byUid.a.name, 'Clara');
  assert.equal(byUid.b.money, 300);
  assert.equal(byUid.b.email, '');
  assert.equal(byUid.c.money, 450); // saldo dari save yang lebih baru
  assert.equal(byUid.c.name, 'Budi');
  // Terurut nama/email/uid: b (tanpa nama) memakai uid, lalu Budi, lalu Clara.
  assert.deepEqual(users.map(u => u.uid), ['b', 'c', 'a']);
});

test('filterUsers mencari nama, email, dan uid', () => {
  const users = Admin.mergeUsers(
    [{ uid: 'uid1', name: 'Clara', email: 'clara@x.id', money: 1, level: 1, updatedAt: 1 }],
    [{ uid: 'uid2', data: save(2), updatedAt: 1 }]
  );
  assert.equal(Admin.filterUsers(users, '').length, 2);
  assert.equal(Admin.filterUsers(users, 'CLARA')[0].uid, 'uid1');
  assert.equal(Admin.filterUsers(users, 'uid2')[0].uid, 'uid2');
  assert.equal(Admin.filterUsers(users, 'tidakada').length, 0);
});

test('moneyOnlyDiff mendeteksi perubahan saldo saja', () => {
  const local = save(500, 3);
  assert.deepEqual(Admin.moneyOnlyDiff(local, save(1500, 3)), { onlyMoney: true, money: 1500 });
  // Level ikut berubah -> bukan saldo saja.
  assert.equal(Admin.moneyOnlyDiff(local, save(1500, 4)).onlyMoney, false);
  // Posisi berubah -> bukan saldo saja.
  const moved = JSON.stringify({ x: 99, inStore: false, G: { money: 1500, level: 3, exp: 5 }, time: 420 });
  assert.equal(Admin.moneyOnlyDiff(local, moved).onlyMoney, false);
  assert.equal(Admin.moneyOnlyDiff('rusak', local), null);
});

test('mergeUsers: identitas Auth mengisi nama/email profil yang kosong', () => {
  // Kasus Clara: profil/save ada tapi nama/email kosong (dibuat saat anonim
  // lalu ditautkan Google) -> identitas Auth yang dipakai, bukan "User <uid>".
  const users = Admin.mergeUsers(
    [{ uid: '4DhJPUezXXXX', name: '', email: '', money: 900, level: 5, updatedAt: 200 }],
    [{ uid: '4DhJPUezXXXX', data: save(900, 5), updatedAt: 200 }],
    [{ uid: '4DhJPUezXXXX', name: 'Clara', email: 'yudhatampan977@gmail.com' }]);
  assert.equal(users.length, 1);
  assert.equal(users[0].name, 'Clara');
  assert.equal(users[0].email, 'yudhatampan977@gmail.com');
  assert.equal(users[0].hasGoogle, true);
  assert.equal(Admin.displayName(users[0]), 'Clara');
});

test('mergeUsers: profil menang atas Auth, Auth hanya mengisi yang kosong', () => {
  const [u] = Admin.mergeUsers(
    [{ uid: 'a', name: 'Nama Profil', email: '', money: 1, level: 1, updatedAt: 1 }],
    [],
    { a: { name: 'Nama Auth', email: 'auth@x.id' } }); // bentuk objek juga diterima
  assert.equal(u.name, 'Nama Profil');
  assert.equal(u.email, 'auth@x.id');
  assert.equal(u.hasGoogle, true);
});

test('displayName: nama > email > label belum login Google', () => {
  assert.equal(Admin.displayName({ uid: 'x', name: 'Clara', email: 'c@x.id' }), 'Clara');
  assert.equal(Admin.displayName({ uid: 'x', name: '', email: 'c@x.id' }), 'c@x.id');
  assert.equal(Admin.displayName({ uid: 'abcdefgh1234', name: '', email: '' }),
    'User abcdefgh (belum login Google)');
  const [anon] = Admin.mergeUsers([], [{ uid: 'anon12345678', data: save(10), updatedAt: 1 }]);
  assert.equal(anon.hasGoogle, false);
  assert.equal(Admin.displayName(anon), 'User anon1234 (belum login Google)');
});

test('preferIdentity mengisi yang kosong tanpa menimpa yang sudah ada', () => {
  const filled = Admin.preferIdentity(
    { uid: 'a', name: '', email: '' }, { name: 'Clara', email: 'yudhatampan977@gmail.com' });
  assert.equal(filled.name, 'Clara');
  assert.equal(filled.email, 'yudhatampan977@gmail.com');
  const kept = Admin.preferIdentity(
    { uid: 'a', name: 'Tetap', email: 'tetap@x.id' }, { name: 'Lain', email: 'lain@x.id' });
  assert.equal(kept.name, 'Tetap');
  assert.equal(kept.email, 'tetap@x.id');
});
