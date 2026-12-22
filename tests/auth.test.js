const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const AuthLogic = require('../auth-logic.js');

const root = path.join(__dirname, '..');
const firebase = fs.readFileSync(path.join(root, 'firebase.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

const google = { uid: 'g1', isAnonymous: false, email: 'yudhatampan977@gmail.com' };
const anon = { uid: 'a1', isAnonymous: true };

// Regresi v93: "padahal akun tadi udah terhubung, kok suruh login ulang ya"
// setelah refresh. Keputusan auth tidak boleh diambil sebelum pemulihan
// sesi awal selesai, dan sesi anonim tidak boleh menimpa sesi Google.

test('belum restored: selalu wait, tanpa ajakan login, user apa pun', () => {
  for (const user of [null, undefined, anon, google]) {
    const d = AuthLogic.decideAuthAction({ restored: false, user });
    assert.equal(d.action, 'wait');
    assert.equal(d.showLoginPrompt, false);
    assert.equal(d.label, 'Memulihkan sesi…');
  }
  assert.equal(AuthLogic.decideAuthAction().action, 'wait');
  assert.equal(AuthLogic.decideAuthAction({}).action, 'wait');
});

test('restored + Google: sesi dipertahankan, tidak disuruh login lagi', () => {
  const d = AuthLogic.decideAuthAction({ restored: true, user: google });
  assert.equal(d.action, 'keep-google');
  assert.equal(d.kind, 'google');
  assert.equal(d.showLoginPrompt, false);
});

test('restored + anonim: tamu dipertahankan, tombol Masuk Google untuk upgrade', () => {
  const d = AuthLogic.decideAuthAction({ restored: true, user: anon });
  assert.equal(d.action, 'keep-anon-guest');
  assert.equal(d.kind, 'anon');
  assert.equal(d.showLoginPrompt, true);
});

test('restored + tidak ada user: satu-satunya jalur membuat sesi anonim', () => {
  const d = AuthLogic.decideAuthAction({ restored: true, user: null });
  assert.equal(d.action, 'sign-in-anonymous');
  assert.equal(d.kind, 'none');
});

test('classifyUser membedakan google/anon/none', () => {
  assert.equal(AuthLogic.classifyUser(google), 'google');
  assert.equal(AuthLogic.classifyUser(anon), 'anon');
  assert.equal(AuthLogic.classifyUser(null), 'none');
  assert.equal(AuthLogic.classifyUser(undefined), 'none');
});

test('login dari anonim = link (uid/save tetap), dari kosong = sign-in, Google = already', () => {
  assert.equal(AuthLogic.decideLoginMethod(anon), 'link');
  assert.equal(AuthLogic.decideLoginMethod(null), 'sign-in');
  assert.equal(AuthLogic.decideLoginMethod(google), 'already');
});

test('merge save: cloud lebih baru menang, lokal lebih baru di-push (aturan lama)', () => {
  assert.equal(AuthLogic.decideSaveSync({
    hasRemote: true, remoteData: 'R', remoteAt: 200,
    localData: 'L', localAt: 100, alreadyRestored: false
  }), 'restore-cloud');
  assert.equal(AuthLogic.decideSaveSync({
    hasRemote: true, remoteData: 'R', remoteAt: 100,
    localData: 'L', localAt: 200, alreadyRestored: false
  }), 'push-local');
  // Sudah pernah restore di sesi tab ini: jangan reload berulang.
  assert.equal(AuthLogic.decideSaveSync({
    hasRemote: true, remoteData: 'R', remoteAt: 200,
    localData: 'L', localAt: 100, alreadyRestored: true
  }), 'push-local');
});

test('merge save: pindah tamu -> akun Google lama, save cloud Google menang', () => {
  // Save lokal tamu lebih baru sekalipun tidak boleh menimpa cloud Google.
  assert.equal(AuthLogic.decideSaveSync({
    hasRemote: true, remoteData: 'R', remoteAt: 100,
    localData: 'L', localAt: 999, alreadyRestored: false, forceCloud: true
  }), 'restore-cloud');
  // Akun Google belum punya save cloud: save lokal dimigrasi (push).
  assert.equal(AuthLogic.decideSaveSync({
    hasRemote: false, remoteData: null, remoteAt: 0,
    localData: 'L', localAt: 999, forceCloud: true
  }), 'push-local');
  assert.equal(AuthLogic.decideSaveSync({}), 'noop');
  assert.equal(AuthLogic.decideSaveSync({
    hasRemote: true, remoteData: 'SAMA', remoteAt: 200,
    localData: 'SAMA', localAt: 100
  }), 'push-local');
});

test('firebase.js: persistence lokal eksplisit sebelum login & saat boot', () => {
  assert.match(firebase, /setPersistence,\s*\n?\s*browserLocalPersistence/);
  const boot = firebase.slice(firebase.indexOf('async function initAuth()'));
  assert.ok(boot.indexOf('setPersistence(auth, browserLocalPersistence)') <
    boot.indexOf('getRedirectResult(auth)'), 'persistence sebelum hasil redirect');
  assert.ok(boot.indexOf('getRedirectResult(auth)') <
    boot.indexOf('auth.authStateReady()'), 'redirect ditunggu sebelum status awal');
  assert.ok(boot.indexOf('auth.authStateReady()') <
    boot.indexOf('authRestored = true'), 'restored hanya setelah status menetap');
  assert.ok(boot.indexOf('authRestored = true') <
    boot.indexOf('ensureAnonymousGuest()'), 'anonim hanya setelah restored');
  // Login popup/redirect juga memasang persistence lokal lebih dulu.
  const login = firebase.slice(firebase.indexOf('async function loginGoogle()'),
    firebase.indexOf('if (loginBtn) loginBtn.addEventListener'));
  assert.ok(login.indexOf('setPersistence(auth, browserLocalPersistence)') <
    login.indexOf('linkWithPopup'), 'persistence sebelum popup');
  assert.match(login, /linkWithRedirect/);
  assert.match(login, /signInWithRedirect/);
});

test('firebase.js: signInAnonymously hanya lewat ensureAnonymousGuest yang terjaga', () => {
  const calls = [...firebase.matchAll(/signInAnonymously\(auth\)/g)];
  assert.equal(calls.length, 1, 'tepat satu pemanggilan signInAnonymously');
  const guard = firebase.slice(firebase.indexOf('function ensureAnonymousGuest()'),
    firebase.indexOf('// Boot auth v93'));
  assert.match(guard, /decideAuthAction\(\{ restored: authRestored, user: auth\.currentUser \}\)/);
  assert.match(guard, /decision\.action !== 'sign-in-anonymous'/);
  // Callback !user sebelum restored tidak membuat anonim / tidak paint login.
  const listener = firebase.slice(firebase.indexOf('onAuthStateChanged(auth'));
  const notRestored = listener.slice(listener.indexOf('if (!authRestored)'),
    listener.indexOf('// Pemulihan sudah selesai'));
  assert.match(notRestored, /paintRestoring\(\)/);
  assert.ok(!/ensureAnonymousGuest|signInAnonymously|paintLogin\(null\)/.test(notRestored));
});

test('UI awal: "Memulihkan sesi…" nonaktif, bukan "Masuk Google"; auth-logic termuat', () => {
  assert.match(html, /id="btn-login"[^>]*disabled/);
  assert.match(html, /id="btn-login-text">Memulihkan sesi…</);
  assert.ok(html.search(/auth-logic\.js\?v=\d+/) > -1);
  assert.ok(html.search(/auth-logic\.js\?v=\d+/) < html.search(/firebase\.js\?v=\d+/));
  assert.ok(!html.includes('?v=92') && !html.includes('?v=93'));
});
