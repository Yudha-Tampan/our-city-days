const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Season = require('../season.js');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

test('event akhir tahun aktif 24 Des – 2 Jan waktu Jakarta', () => {
  // 23 Des 17:30 UTC = 24 Des 00:30 WIB → sudah aktif.
  assert.equal(Season.isYearEnd(new Date('2026-12-23T17:30:00Z')), true);
  assert.equal(Season.isYearEnd(new Date('2026-12-23T16:30:00Z')), false); // 23:30 WIB 23 Des
  assert.equal(Season.isYearEnd(new Date('2026-12-25T05:00:00Z')), true);
  assert.equal(Season.isYearEnd(new Date('2026-12-31T16:59:00Z')), true); // 23:59 WIB 31 Des
  assert.equal(Season.isYearEnd(new Date('2027-01-02T16:59:00Z')), true); // 23:59 WIB 2 Jan
  assert.equal(Season.isYearEnd(new Date('2027-01-02T17:00:00Z')), false); // 3 Jan WIB
  assert.equal(Season.isYearEnd(new Date('2026-06-15T05:00:00Z')), false);
  assert.equal(Season.isYearEnd('bukan tanggal'), false);
});

test('lampu gantung melengkung turun di tengah dan kembali naik', () => {
  const bulbs = Season.lightString(100, 800, 17, 34);
  assert.equal(bulbs.length, 17);
  assert.equal(bulbs[0].x, 100);
  assert.equal(bulbs[16].x, 900);
  assert.ok(bulbs[8].y > bulbs[0].y + 30); // tengah paling rendah
  assert.equal(bulbs[0].y, bulbs[16].y);   // ujung sama tinggi
  for (const b of bulbs) assert.ok(Season.LIGHT_COLORS.includes(b.color));
});

test('game.js menggambar salju + lampu hanya saat event dan di luar ruangan', () => {
  const game = read('game.js');
  assert.match(game, /Season\.isYearEnd\(new Date\(\)\)/);
  assert.match(game, /drawYearEndFx\(\)/);
  assert.match(game, /if \(!yearEndOn\(\) \|\| !outdoorScene\(\)\) return;/);
});

test('index.html memuat season.js sebelum game.js dengan cache-busting seragam', () => {
  const html = read('index.html');
  const versions = [...html.matchAll(/\?v=(\d+)/g)].map(m => m[1]);
  assert.ok(versions.length >= 14);
  assert.equal(new Set(versions).size, 1);
  assert.ok(html.indexOf('season.js') < html.indexOf('game.js'));
});
