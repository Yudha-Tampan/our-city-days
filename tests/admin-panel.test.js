const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const Panel = require('../admin-panel-logic.js');
const root = path.join(__dirname, '..');
const game = fs.readFileSync(path.join(root, 'game.js'), 'utf8');
const firebase = fs.readFileSync(path.join(root, 'firebase.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

// v94: panel admin macet "Memeriksa koneksi backend…" + "Silakan login
// dulu." padahal email admin tampil. Setiap hasil fetch harus berakhir
// di state akhir yang jelas.

test('decidePanelLoad: email admin ada -> fetch, walau belum ready', () => {
  assert.equal(Panel.decidePanelLoad(
    { ready: false, isAdmin: true, email: 'yudhatampan977@gmail.com', uid: 'x' }), 'fetch');
  assert.equal(Panel.decidePanelLoad(
    { ready: true, isAdmin: true, email: 'yudhatampan977@gmail.com', uid: 'x' }), 'fetch');
});

test('decidePanelLoad: belum ready tanpa identitas -> wait, bukan login-needed', () => {
  assert.equal(Panel.decidePanelLoad({ ready: false, isAdmin: false, email: '', uid: null }), 'wait');
  assert.equal(Panel.decidePanelLoad(null), 'wait');
});

test('decidePanelLoad: ready tapi bukan admin -> login-needed', () => {
  assert.equal(Panel.decidePanelLoad({ ready: true, isAdmin: false, email: '', uid: 'anon' }), 'login-needed');
  assert.equal(Panel.decidePanelLoad({ ready: true, isAdmin: false, email: 'lain@example.com', uid: 'y' }), 'login-needed');
});

test('outcome sukses -> backend, banner terhubung', () => {
  const st = Panel.panelStateForOutcome({ ok: true });
  assert.equal(st.mode, 'backend');
  assert.match(st.banner, /Terhubung ke backend ✓/);
  assert.equal(st.retry, false);
});

test('outcome 503/network/timeout -> direct fallback dengan alasan', () => {
  for (const o of [
    { ok: false, status: 503, code: 'backend_not_configured' },
    { ok: false, status: 0, code: 'network_error' },
    { ok: false, status: 0, code: 'timeout' },
    { ok: false, status: 0, code: 'backend_unavailable' }
  ]) {
    const st = Panel.panelStateForOutcome(o);
    assert.equal(st.mode, 'direct', JSON.stringify(o));
    assert.match(st.banner, /Mode langsung/);
    assert.equal(st.directFallback, true);
  }
});

test('outcome 401 -> error jelas + retry + opsi direct, bukan checking/login mentah', () => {
  const st = Panel.panelStateForOutcome({ ok: false, status: 401, code: 'unauthorized' });
  assert.equal(st.mode, 'error');
  assert.match(st.banner, /401/);
  assert.match(st.banner, /Muat ulang/);
  assert.ok(!/^Silakan login dulu\.?$/.test(st.banner));
  assert.equal(st.retry, true);
  assert.equal(st.directFallback, true);
});

test('outcome 403/500 -> error dengan retry', () => {
  for (const status of [403, 500, 429]) {
    const st = Panel.panelStateForOutcome({ ok: false, status });
    assert.equal(st.mode, 'error');
    assert.match(st.banner, new RegExp(String(status)));
    assert.equal(st.retry, true);
  }
});

test('tidak ada outcome yang berakhir di checking', () => {
  const outcomes = [{ ok: true },
    ...[0, 400, 401, 403, 404, 429, 500, 503].map(status => ({ ok: false, status }))];
  for (const o of outcomes) {
    assert.notEqual(Panel.panelStateForOutcome(o).mode, 'checking');
    assert.ok(Panel.MODES.includes(Panel.panelStateForOutcome(o).mode));
  }
  assert.notEqual(Panel.loginNeededState().mode, 'checking');
});

test('shouldReloadOnAuthChange: login selesai saat panel terbuka -> reload', () => {
  const admin = { isAdmin: true, email: 'yudhatampan977@gmail.com', uid: 'a', ready: true };
  assert.equal(Panel.shouldReloadOnAuthChange(
    { isAdmin: false, email: '', uid: null }, admin, true), true);
  assert.equal(Panel.shouldReloadOnAuthChange(
    { isAdmin: false, email: '', uid: 'anon' }, admin, true), true);
  // identitas sama: tidak reload berulang
  assert.equal(Panel.shouldReloadOnAuthChange(admin, { ...admin }, true), false);
  // panel tertutup / bukan admin: tidak reload
  assert.equal(Panel.shouldReloadOnAuthChange(null, admin, false), false);
  assert.equal(Panel.shouldReloadOnAuthChange(admin,
    { isAdmin: false, email: '', uid: null }, true), false);
});

test('shouldRetryWithFreshToken: 401 sekali saja', () => {
  assert.equal(Panel.shouldRetryWithFreshToken({ status: 401 }, false), true);
  assert.equal(Panel.shouldRetryWithFreshToken({ status: 401 }, true), false);
  assert.equal(Panel.shouldRetryWithFreshToken({ status: 403 }, false), false);
  assert.equal(Panel.shouldRetryWithFreshToken(null, false), false);
});

test('game.js: renderAdmin menunggu restore, finally menyelesaikan banner', () => {
  assert.match(game, /waitForAuthRestore\(8000\)/);
  assert.match(game, /decidePanelLoad\(adminState\)/);
  assert.match(game, /panelStateForOutcome/);
  assert.match(game, /data-admin-action="retry"/);
  assert.match(game, /data-admin-action="direct"/);
  assert.match(game, /shouldReloadOnAuthChange/);
  // tidak ada lagi jalur error yang membiarkan mode checking:
  // renderAdmin tidak menetapkan adminMode langsung di luar setAdminMode
  const assigns = [...game.matchAll(/adminMode = /g)].length;
  assert.equal(assigns, 2); // deklarasi awal + di dalam setAdminMode
});

test('firebase.js: token timeout + retry refresh paksa + fetch timeout', () => {
  assert.match(firebase, /window\.waitForAuthRestore/);
  assert.match(firebase, /user\.getIdToken\(!!forceRefresh\)/);
  assert.match(firebase, /user\.getIdToken\(true\)/);
  assert.match(firebase, /shouldRetryWithFreshToken/);
  assert.match(firebase, /AbortController/);
  assert.match(firebase, /withTimeout\(getRedirectResult\(auth\), 8000/);
});

test('index.html memuat admin-panel-logic sebelum game.js, versi seragam', () => {
  assert.ok(html.indexOf('admin-panel-logic.js?v=') < html.indexOf('game.js?v='));
  assert.ok(html.indexOf('admin-panel-logic.js?v=') > html.indexOf('auth-logic.js?v='));
});
