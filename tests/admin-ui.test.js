const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'style.css'), 'utf8');
const game = fs.readFileSync(path.join(root, 'game.js'), 'utf8');

// Panel admin v92: bertab, banner status selalu terlihat, cache-busting.
// Tes struktural ini menjaga regresi "panel lama dari cache / bagian
// terkubur di scroll" yang dilaporkan Clara.

test('panel admin punya 5 tab dengan urutan Pengguna dulu', () => {
  const tabs = [...html.matchAll(/data-admin-tab="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(tabs, ['pengguna', 'statistik', 'pengumuman', 'redeem', 'log']);
  const panes = [...html.matchAll(/data-admin-pane="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(panes, tabs);
  // Tab Pengguna aktif secara default, pane lain tersembunyi.
  assert.match(html, /class="admin-tab is-active"[^>]*data-admin-tab="pengguna"/);
  assert.match(html, /data-admin-pane="pengguna">/);
  for (const p of ['statistik', 'pengumuman', 'redeem', 'log']) {
    assert.match(html, new RegExp('data-admin-pane="' + p + '" hidden>'));
  }
});

test('semua id kontrol admin tetap ada dan unik di dalam pane-nya', () => {
  const ids = ['admin-email', 'admin-refresh', 'admin-mode', 'admin-scroll',
    'admin-search', 'admin-reason', 'admin-list', 'admin-stats-body',
    'ann-text', 'ann-post', 'ann-clear', 'ann-status',
    'code-new', 'code-amount', 'code-max', 'code-create', 'code-list',
    'admin-audit'];
  for (const id of ids) {
    const hits = html.split('id="' + id + '"').length - 1;
    assert.equal(hits, 1, 'id ' + id + ' harus tepat satu');
  }
  const paneOf = id => {
    const at = html.indexOf('id="' + id + '"');
    const before = html.slice(0, at);
    const panes = [...before.matchAll(/data-admin-pane="([^"]+)"/g)];
    return panes.length ? panes[panes.length - 1][1] : null;
  };
  assert.equal(paneOf('admin-list'), 'pengguna');
  assert.equal(paneOf('admin-reason'), 'pengguna');
  assert.equal(paneOf('admin-stats-body'), 'statistik');
  assert.equal(paneOf('ann-post'), 'pengumuman');
  assert.equal(paneOf('code-create'), 'redeem');
  assert.equal(paneOf('admin-audit'), 'log');
});

test('banner status backend tidak hidden dan di atas tab bar', () => {
  const mode = html.match(/<div id="admin-mode"[^>]*>/)[0];
  assert.ok(!/\bhidden\b/.test(mode), 'admin-mode tidak boleh hidden');
  assert.ok(html.indexOf('id="admin-mode"') < html.indexOf('class="admin-tabs"'));
  assert.ok(html.indexOf('class="admin-tabs"') < html.indexOf('id="admin-scroll"'));
  // game.js tidak pernah menyembunyikan banner lagi.
  assert.ok(!/admin-mode'\)[\s\S]{0,200}el\.hidden = true/.test(game));
  assert.match(game, /Memeriksa koneksi backend/);
  assert.match(game, /Terhubung ke backend ✓/);
});

test('layout panel: tab/banner/footer tetap, hanya isi yang scroll', () => {
  assert.match(css, /#phone-admin \.admin-tabs\{flex:none/);
  assert.match(css, /#phone-admin \.admin-scroll\{flex:1 1 0;min-height:0;overflow-y:auto/);
  assert.match(css, /#phone-admin>\.phone-close\{flex:none\}/);
  assert.match(css, /#phone-admin \.admin-pane\[hidden\]\{display:none\}/);
  assert.match(css, /#phone-admin \.admin-mode\{flex:none\}/);
});

test('cache-busting: style + semua script lokal memakai ?v= yang sama', () => {
  const style = html.match(/href="style\.css\?v=(\d+)"/);
  assert.ok(style, 'style.css harus berversi');
  const v = style[1];
  const scripts = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map(m => m[1]);
  assert.ok(scripts.length >= 10);
  for (const src of scripts) {
    if (/^https?:\/\//.test(src)) continue;
    assert.ok(src.endsWith('?v=' + v), src + ' harus memakai ?v=' + v);
  }
});

test('vercel.json: index no-cache, functions config utuh', () => {
  const cfg = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
  assert.ok(cfg.functions && cfg.functions['api/admin/*.js']);
  const sources = Object.fromEntries((cfg.headers || []).map(h => [h.source, h.headers]));
  for (const src of ['/', '/index.html']) {
    assert.ok(sources[src], 'header untuk ' + src);
    const cc = sources[src].find(h => h.key === 'Cache-Control');
    assert.match(cc.value, /no-cache/);
    assert.match(cc.value, /must-revalidate/);
  }
});
