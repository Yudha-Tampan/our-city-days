const test = require('node:test');
const assert = require('node:assert/strict');
const NpcLife = require('../npc-life.js');

const W = 3840;
const DT = 0.05;
const FAR_PLAYER = -100000;
const sakuraDef = NpcLife.NPC_DEFS[0];

const runFor = (npc, fromMinute, seconds, playerX, day = 1) => {
  let minute = fromMinute;
  const steps = Math.round(seconds / DT);
  for (let i = 0; i < steps; i++) {
    NpcLife.stepNpc(npc, DT, { minute, day, worldW: W, playerX });
    minute += DT;
  }
  return minute;
};

test('periodOf respects schedule boundaries and wraps around midnight', () => {
  const cases = [
    [0, 'malam'], [359, 'malam'], [360, 'pagi'], [659, 'pagi'], [660, 'siang'],
    [899, 'siang'], [900, 'sore'], [1079, 'sore'], [1080, 'malam'], [1439, 'malam'],
    [1440, 'malam'], [1440 + 420, 'pagi'], [-1, 'malam']
  ];
  for (const [minute, expected] of cases) {
    assert.equal(NpcLife.periodOf(minute), expected, 'minute ' + minute);
  }
});

test('weatherAt is deterministic and only returns known values', () => {
  const allowed = new Set(['cerah', 'berawan', 'hujan']);
  const seen = new Set();
  for (let day = 1; day <= 60; day++) {
    for (let minute = 0; minute < 1440; minute += 360) {
      const first = NpcLife.weatherAt(day, minute);
      assert.ok(allowed.has(first));
      assert.equal(NpcLife.weatherAt(day, minute), first);
      seen.add(first);
    }
  }
  assert.equal(seen.size, 3);
});

test('placeNpc teleports to the scheduled spot for the given time', () => {
  const npc = NpcLife.createNpc(sakuraDef, W, 420, 1);
  NpcLife.placeNpc(npc, 1000, 1, W);
  const spotPx = NpcLife.SPOTS.taman.x * W - 22;
  assert.ok(Math.abs(npc.x - spotPx) < 0.05 * W, 'sore di taman');
  assert.equal(npc.moving, false);
});

test('NPC never leaves its walkable bounds across a full in-game day', () => {
  const npc = NpcLife.createNpc(sakuraDef, W, 0, 1);
  const lo = sakuraDef.walk[0] * W - 22;
  const hi = sakuraDef.walk[1] * W - 22;
  let minute = 0;
  for (let i = 0; i < Math.round(1440 / 1 / DT); i++) {
    NpcLife.stepNpc(npc, DT, { minute, day: 1, worldW: W, playerX: FAR_PLAYER });
    minute = (minute + DT) % 1440;
    assert.ok(npc.x >= lo - 1e-9 && npc.x <= hi + 1e-9, 'x out of bounds: ' + npc.x);
  }
});

test('NPC walks toward the scheduled spot instead of wandering randomly', () => {
  const npc = NpcLife.createNpc(sakuraDef, W, 420, 1);
  const startX = npc.x;
  runFor(npc, 420, 60, FAR_PLAYER);
  const target = npc.targetPx;
  const before = Math.abs(startX - target);
  const after = Math.abs(npc.x - target);
  assert.ok(after < before, 'mendekat ke target');
  assert.ok(Math.abs(npc.x - target) < 2, 'sudah sampai di target');
});

test('period change re-targets the NPC to the new spot', () => {
  const npc = NpcLife.createNpc(sakuraDef, W, 420, 1);
  const pagiTarget = npc.targetPx;
  NpcLife.stepNpc(npc, DT, { minute: 1000, day: 1, worldW: W, playerX: FAR_PLAYER });
  assert.equal(npc.periodKey, 'sore');
  assert.notEqual(npc.targetPx, pagiTarget);
});

test('NPC pauses near the player but never stays blocked permanently', () => {
  const npc = NpcLife.createNpc(sakuraDef, W, 1000, 1);
  const sideX = npc.x + 22 + 100;
  const startX = npc.x;
  runFor(npc, 1000, 3, sideX);
  assert.equal(npc.moving, false, 'berhenti saat pemain dekat');
  assert.equal(npc.x, startX, 'belum jalan sebelum batas jeda');
  let moved = false;
  let minute = 1003;
  for (let i = 0; i < Math.round(10 / DT); i++) {
    NpcLife.stepNpc(npc, DT, { minute, day: 1, worldW: W, playerX: sideX });
    minute += DT;
    if (npc.moving) moved = true;
  }
  assert.ok(moved, 'tetap bergerak walau pemain diam');
  assert.notEqual(npc.x, startX, 'posisi berubah setelah batas jeda');
});

test('save sync: teleporting after load matches the state reached by walking', () => {
  const walker = NpcLife.createNpc(sakuraDef, W, 420, 1);
  const minute = runFor(walker, 420, 200, FAR_PLAYER);
  const loaded = NpcLife.createNpc(sakuraDef, W, minute, 1);
  NpcLife.placeNpc(loaded, minute, 1, W);
  assert.equal(loaded.periodKey, walker.periodKey);
  assert.equal(loaded.targetPx, walker.targetPx);
});

test('normalizeRelations sanitises junk save data', () => {
  const junk = NpcLife.normalizeRelations({ sakura: { aff: 9999, seen: { greeting: 'x', askDay: 3, nope: 5 } } });
  assert.equal(junk.sakura.aff, 100);
  assert.deepEqual(junk.sakura.seen, { askDay: 3 });
  const empty = NpcLife.normalizeRelations(null);
  assert.deepEqual(empty.sakura, { aff: 0, seen: {} });
});

test('greeting gains affection once per day only', () => {
  const env = { minute: 700, day: 3, playerX: 0, worldW: W, weather: 'cerah' };
  const first = NpcLife.talk(sakuraDef, undefined, 'greeting', env);
  assert.equal(first.ok, true);
  assert.equal(first.gained, 1);
  const second = NpcLife.talk(sakuraDef, first.rel, 'greeting', env);
  assert.equal(second.gained, 0);
  const nextDay = NpcLife.talk(sakuraDef, first.rel, 'greeting', Object.assign({}, env, { day: 4 }));
  assert.equal(nextDay.gained, 1);
});

test('askDirection gives direction relative to the player and no affection', () => {
  const env = { minute: 700, day: 1, playerX: W * 0.5, worldW: W, destKey: 'minimarket' };
  const res = NpcLife.talk(sakuraDef, undefined, 'askDirection', env);
  assert.equal(res.gained, 0);
  assert.ok(res.lines[0].includes('kiri'));
  const eastEnv = Object.assign({}, env, { destKey: 'taman' });
  assert.ok(NpcLife.talk(sakuraDef, undefined, 'askDirection', eastEnv).lines[0].includes('kanan'));
});

test('gift: liked item gives more affection, second gift same day is refused', () => {
  const env = { minute: 700, day: 2, playerX: 0, worldW: W, giftId: 'milo' };
  const liked = NpcLife.talk(sakuraDef, undefined, 'gift', env);
  assert.equal(liked.ok, true);
  assert.equal(liked.gained, 8);
  const neutral = NpcLife.talk(sakuraDef, undefined, 'gift', Object.assign({}, env, { giftId: 'aqua' }));
  assert.equal(neutral.gained, 2);
  const again = NpcLife.talk(sakuraDef, liked.rel, 'gift', env);
  assert.equal(again.ok, false);
  assert.equal(again.gained, 0);
});

test('friendship tier up is reported exactly once when crossing a threshold', () => {
  let rel = { aff: 8, seen: {} };
  const res = NpcLife.talk(sakuraDef, rel, 'gift', { minute: 700, day: 5, playerX: 0, worldW: W, giftId: 'milo' });
  assert.equal(res.tierUp, true);
  assert.equal(NpcLife.tierOf(res.rel.aff), 1);
  assert.ok(res.lines[res.lines.length - 1].length > 0);
  const followUp = NpcLife.talk(sakuraDef, res.rel, 'askDay', { minute: 700, day: 5, playerX: 0, worldW: W });
  assert.equal(followUp.tierUp, false);
});

test('dialogue reflects time, weather, and event context', () => {
  const env = { minute: 1000, day: 1, playerX: 0, worldW: W, weather: 'hujan', event: 'festival' };
  const res = NpcLife.talk(sakuraDef, undefined, 'smallTalk', env);
  assert.ok(res.lines.some(l => l.includes('payung') || l.includes('Hujan')));
  assert.ok(res.lines.some(l => l.includes('Festival')));
  const malam = NpcLife.talk(sakuraDef, undefined, 'greeting', { minute: 1200, day: 1, playerX: 0, worldW: W });
  assert.ok(malam.lines[0].toLowerCase().includes('malam'));
});

test('performance: stepping many NPCs over many frames stays cheap', () => {
  const npcs = [];
  for (let i = 0; i < 500; i++) npcs.push(NpcLife.createNpc(sakuraDef, W, 420, 1));
  const t0 = process.hrtime.bigint();
  let minute = 420;
  for (let f = 0; f < 2000; f++) {
    for (const npc of npcs) NpcLife.stepNpc(npc, DT, { minute, day: 1, worldW: W, playerX: FAR_PLAYER });
    minute += DT;
  }
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  assert.ok(ms < 2000, 'took ' + ms.toFixed(1) + 'ms');
});

const walkerDef = NpcLife.WALKER_DEFS[0];
const rainMorning = { minute: 420, day: 2, worldW: W, playerX: FAR_PLAYER, weather: 'hujan', outdoor: true };

const runWalker = (walker, seconds, envBase) => {
  const steps = Math.round(seconds / DT);
  let env = Object.assign({}, envBase);
  for (let i = 0; i < steps; i++) {
    NpcLife.updateWalker(walker, DT, env);
    env = Object.assign({}, env, { minute: env.minute + DT });
  }
  return env;
};

test('rain walker spawns only when morning and raining', () => {
  assert.equal(NpcLife.rainWalkerWanted({ minute: 420, weather: 'hujan' }), true);
  assert.equal(NpcLife.rainWalkerWanted({ minute: 420, weather: 'cerah' }), false);
  assert.equal(NpcLife.rainWalkerWanted({ minute: 700, weather: 'hujan' }), false, 'siang');
  assert.equal(NpcLife.rainWalkerWanted({ minute: 300, weather: 'hujan' }), false, 'malam');
  assert.equal(NpcLife.rainWalkerWanted({ minute: 600, weather: 'hujan' }), false, 'batas pagi berakhir');
});

test('rain walker enters from the scheduled edge and becomes visible', () => {
  const [walker] = NpcLife.createWalkers(W);
  assert.equal(NpcLife.walkerVisible(walker), false);
  NpcLife.updateWalker(walker, DT, rainMorning);
  assert.equal(walker.live, true);
  assert.ok(Math.abs(walker.x - (walkerDef.entryX * W - 22)) < 60, 'masuk dari tepi');
  runWalker(walker, 1, rainMorning);
  assert.equal(NpcLife.walkerVisible(walker), true);
});

test('rain walker fades out and disappears once weather stops raining', () => {
  const [walker] = NpcLife.createWalkers(W);
  runWalker(walker, 2, rainMorning);
  assert.equal(walker.alpha, 1);
  runWalker(walker, 0.5, Object.assign({}, rainMorning, { weather: 'cerah' }));
  assert.equal(NpcLife.walkerVisible(walker), false);
  assert.equal(walker.live, false);
});

test('rain walker disappears when the morning ends even if still raining', () => {
  const [walker] = NpcLife.createWalkers(W);
  runWalker(walker, 2, rainMorning);
  runWalker(walker, 0.5, Object.assign({}, rainMorning, { minute: 610 }));
  assert.equal(NpcLife.walkerVisible(walker), false);
});

test('rain walker does not move indoors but stays spawned', () => {
  const [walker] = NpcLife.createWalkers(W);
  runWalker(walker, 1, rainMorning);
  const xBefore = walker.x;
  runWalker(walker, 5, Object.assign({}, rainMorning, { outdoor: false }));
  assert.equal(walker.x, xBefore);
  assert.equal(walker.live, true);
});

test('rain walker follows its route and patrols back and forth within bounds', () => {
  const [walker] = NpcLife.createWalkers(W);
  const lo = walkerDef.walk[0] * W - 22;
  const hi = walkerDef.walk[1] * W - 22;
  const visited = new Set();
  let env = Object.assign({}, rainMorning);
  for (let i = 0; i < Math.round(240 / DT); i++) {
    NpcLife.updateWalker(walker, DT, env);
    env = Object.assign({}, env, { minute: env.minute + DT > 600 ? 420 : env.minute + DT });
    visited.add(walker.wp);
    assert.ok(walker.x >= lo - 1e-9 && walker.x <= hi + 1e-9, 'x out of bounds');
  }
  assert.equal(visited.size, walkerDef.route.length, 'semua titik rute dikunjungi');
});

test('rain walker pauses near the player then resumes after the limit', () => {
  const [walker] = NpcLife.createWalkers(W);
  runWalker(walker, 1, rainMorning);
  const sideX = walker.x + 22 + 100;
  const startX = walker.x;
  runWalker(walker, 3, Object.assign({}, rainMorning, { playerX: sideX }));
  assert.equal(walker.x, startX, 'diam saat pemain dekat');
  runWalker(walker, 8, Object.assign({}, rainMorning, { playerX: sideX }));
  assert.notEqual(walker.x, startX, 'jalan lagi setelah batas jeda');
});

test('resetWalkers clears visibility for a new game', () => {
  const walkers = NpcLife.createWalkers(W);
  runWalker(walkers[0], 1, rainMorning);
  NpcLife.resetWalkers(walkers);
  assert.equal(NpcLife.walkerVisible(walkers[0]), false);
  assert.equal(walkers[0].alpha, 0);
});

// ---- Sakura berteduh saat hujan ----
const simWeather = (npc, fromMinute, seconds, weather, day = 1) => {
  let minute = fromMinute;
  const steps = Math.round(seconds / DT);
  for (let i = 0; i < steps; i++) {
    NpcLife.stepNpc(npc, DT, { minute, day, worldW: W, playerX: FAR_PLAYER, weather });
    minute += DT;
  }
  return minute;
};
const minimarketPx = () => NpcLife.SPOTS.minimarket.x * W - 22;

test('Sakura walks to the minimarket shelter when it rains in the afternoon', () => {
  const npc = NpcLife.createNpc(sakuraDef, W, 920, 1);
  NpcLife.placeNpc(npc, 920, 1, W);
  assert.ok(Math.abs(npc.x - NpcLife.SPOTS.taman.x * W + 22) < 0.05 * W, 'mulai di taman');
  simWeather(npc, 920, 120, 'hujan');
  assert.equal(npc.sheltered, true);
  assert.ok(Math.abs(npc.x - minimarketPx()) < 0.02 * W, 'berteduh di minimarket');
  assert.equal(npc.moving, false, 'diam saat berteduh');
});

test('Sakura returns to her afternoon spot once the rain stops', () => {
  const npc = NpcLife.createNpc(sakuraDef, W, 930, 1);
  NpcLife.placeNpc(npc, 930, 1, W);
  const m = simWeather(npc, 930, 60, 'hujan');
  simWeather(npc, m, 70, 'cerah'); // tetap di periode sore (sebelum 18:00)
  assert.equal(npc.sheltered, false);
  assert.ok(Math.abs(npc.x - (NpcLife.SPOTS.taman.x * W - 22)) < 0.05 * W, 'kembali ke taman');
});

test('Sakura does not seek shelter at night, when she is heading home', () => {
  const npc = NpcLife.createNpc(sakuraDef, W, 1100, 1);
  simWeather(npc, 1100, 30, 'hujan');
  assert.equal(npc.sheltered, false);
});

test('Sakura never leaves her walkable bounds while sheltering', () => {
  const npc = NpcLife.createNpc(sakuraDef, W, 920, 1);
  NpcLife.placeNpc(npc, 920, 1, W);
  const lo = sakuraDef.walk[0] * W - 22, hi = sakuraDef.walk[1] * W - 22;
  let m = 920;
  for (let i = 0; i < Math.round(300 / DT); i++) {
    NpcLife.stepNpc(npc, DT, { minute: m, day: 1, worldW: W, playerX: FAR_PLAYER, weather: 'hujan' });
    assert.ok(npc.x >= lo - 0.01 && npc.x <= hi + 0.01);
    m += DT;
  }
});

test('Sakura notices when the player is weak and asks whether they have eaten', () => {
  const lines = NpcLife.talk(sakuraDef, undefined, 'greeting', {
    minute: 700, day: 1, playerX: 0, worldW: W, weather: 'cerah', weak: true
  }).lines.join(' ');
  assert.match(lines, /lemas|pucat/);
});

test('Sakura does not mention weakness when the player is fine', () => {
  const lines = NpcLife.talk(sakuraDef, undefined, 'greeting', {
    minute: 700, day: 1, playerX: 0, worldW: W, weather: 'cerah', weak: false
  }).lines.join(' ');
  assert.doesNotMatch(lines, /lemas|pucat/);
});

// ---- NPC pengelana (wander): festival/pantai/satpam/hotel/ibu ----
const seqRng = values => {
  let i = 0;
  return () => values[i++ % values.length];
};
const festWanderer = (extra = {}) => NpcLife.createWanderer(Object.assign({
  id: 'fest-female', homeX: 0.42 * 960, minX: 0.42 * 960 - 70, maxX: 0.42 * 960 + 70, seed: 7
}, extra));

test('wanderer stays in bounds and alternates idle/walk over a long simulation', () => {
  const w = festWanderer();
  const states = new Set();
  let walkSteps = 0, idleSteps = 0;
  for (let i = 0; i < Math.round(600 / DT); i++) {
    NpcLife.stepWanderer(w, DT, {});
    states.add(w.state);
    if (w.state === 'walk') walkSteps++; else idleSteps++;
    assert.ok(w.x >= w.minX - 1e-9 && w.x <= w.maxX + 1e-9, 'x out of bounds: ' + w.x);
    assert.ok(w.targetX >= w.minX && w.targetX <= w.maxX, 'target out of bounds');
  }
  assert.deepEqual([...states].sort(), ['idle', 'walk']);
  assert.ok(walkSteps > 1000 && idleSteps > 1000, 'dua-duanya sering terjadi');
});

test('wanderer faces its movement and anim advances only while moving', () => {
  const w = festWanderer();
  let prevX = w.x, prevAnim = w.anim, movedSteps = 0;
  for (let i = 0; i < Math.round(300 / DT); i++) {
    NpcLife.stepWanderer(w, DT, {});
    const dx = w.x - prevX;
    if (w.moving) {
      movedSteps++;
      assert.ok(Math.abs(dx) > 0, 'moving tapi diam');
      assert.equal(w.face, dx < 0 ? -1 : 1, 'menghadap arah jalan');
      assert.ok(w.anim > prevAnim, 'anim maju saat jalan');
      assert.ok(Math.abs(dx) <= w.speed * DT + 1e-9, 'tidak lebih cepat dari speed');
    } else {
      assert.equal(dx, 0, 'diam saat tidak moving');
      assert.equal(w.anim, prevAnim, 'anim beku saat idle');
    }
    prevX = w.x; prevAnim = w.anim;
  }
  assert.ok(movedSteps > 500);
});

test('wanderer arrival switches to idle with a fresh timer near the target', () => {
  const w = festWanderer({ idleMin: 2, idleMax: 4 });
  w.timer = 0;
  NpcLife.stepWanderer(w, DT, {});
  assert.equal(w.state, 'walk');
  const target = w.targetX;
  assert.ok(Math.abs(target - w.x) >= w.minWalk - 1e-9, 'target cukup jauh, bukan jalan di tempat');
  for (let i = 0; i < Math.round(30 / DT) && w.state === 'walk'; i++) NpcLife.stepWanderer(w, DT, {});
  assert.equal(w.state, 'idle');
  assert.ok(Math.abs(w.x - target) <= 2.5, 'berhenti di dekat target');
  NpcLife.stepWanderer(w, DT, {});
  assert.equal(w.moving, false, 'langkah idle berikutnya sudah diam');
  assert.ok(w.timer >= 2 && w.timer <= 4, 'timer idle baru dalam rentang');
});

test('wanderer idles in place, occasionally looking left and right', () => {
  const w = festWanderer({ idleMin: 1000, idleMax: 1000, lookEvery: 1 });
  const faces = new Set();
  for (let i = 0; i < Math.round(60 / DT); i++) {
    NpcLife.stepWanderer(w, DT, {});
    faces.add(w.face);
    assert.equal(w.state, 'idle');
    assert.equal(w.x, w.homeX);
    assert.equal(w.anim, 0);
  }
  assert.deepEqual([...faces].sort(), [-1, 1], 'menoleh ke dua arah');
});

test('wanderer is deterministic with an injected rng and with a seed', () => {
  const run = make => {
    const w = make();
    const trace = [];
    for (let i = 0; i < Math.round(120 / DT); i++) {
      NpcLife.stepWanderer(w, DT, {});
      trace.push([w.x, w.state, w.face, w.anim]);
    }
    return trace;
  };
  const values = [0.13, 0.87, 0.42, 0.66, 0.05, 0.95, 0.31, 0.58];
  assert.deepEqual(
    run(() => festWanderer({ seed: undefined, rng: seqRng(values) })),
    run(() => festWanderer({ seed: undefined, rng: seqRng(values) })),
    'rng suntikan sama -> jejak sama'
  );
  assert.deepEqual(run(() => festWanderer()), run(() => festWanderer()), 'seed sama -> jejak sama');
  assert.notDeepEqual(run(() => festWanderer()), run(() => festWanderer({ seed: 99 })), 'seed beda -> jejak beda');
});

test('wanderer pauses facing a nearby player, then resumes after the limit', () => {
  const w = festWanderer();
  w.timer = 0;
  NpcLife.stepWanderer(w, DT, {});
  assert.equal(w.state, 'walk');
  const startX = w.x;
  for (let i = 0; i < Math.round(3 / DT); i++) NpcLife.stepWanderer(w, DT, { playerX: startX - 50 });
  assert.equal(w.x, startX, 'berhenti saat pemain dekat');
  assert.equal(w.moving, false);
  assert.equal(w.face, -1, 'menghadap pemain di kiri');
  let moved = false;
  for (let i = 0; i < Math.round(10 / DT); i++) {
    NpcLife.stepWanderer(w, DT, { playerX: startX - 50 });
    if (w.moving) moved = true;
  }
  assert.ok(moved, 'jalan lagi setelah batas jeda, tidak terkunci');
  const noPause = festWanderer({ pauseRadius: 0 });
  noPause.timer = 0;
  NpcLife.stepWanderer(noPause, DT, { playerX: noPause.x + 10 });
  NpcLife.stepWanderer(noPause, DT, { playerX: noPause.x + 10 });
  assert.equal(noPause.moving, true, 'pauseRadius 0 mematikan pause');
});

test('depth wanderer respects y bounds and a caller resolve (yellow line)', () => {
  const yellowMinY = x => 335 + (x - 255) * (120 / 705) + 16;
  // Bentuk {cx, feetY} ala Train.resolveStation harus diterima apa adanya.
  const resolve = (x, y) => ({ cx: x, feetY: Math.max(y, yellowMinY(x)) });
  const w = NpcLife.createWanderer({
    id: 'peron', homeX: 600, minX: 300, maxX: 850, y: 440, minY: 400, maxY: 490, seed: 5
  });
  let sawDepthChange = false;
  for (let i = 0; i < Math.round(600 / DT); i++) {
    NpcLife.stepWanderer(w, DT, { resolve });
    assert.ok(w.x >= 300 && w.x <= 850, 'x di dalam batas');
    assert.ok(w.y >= 400 - 1e-9 && w.y <= 490 + 1e-9, 'y di dalam batas: ' + w.y);
    assert.ok(w.y >= yellowMinY(w.x) - 1e-9, 'kaki tidak menyeberang garis kuning');
    if (Math.abs(w.y - 440) > 5) sawDepthChange = true;
  }
  assert.ok(sawDepthChange, 'kedalaman benar-benar berubah');
});

test('wanderer blocked by a solid gives up instead of pushing forever', () => {
  // Tiang di x 500..530: resolve menolak masuk, seperti benda padat peron.
  const resolve = (x, y, oldX) => ({ x: x > 500 && x < 530 ? oldX : x, y });
  const w = NpcLife.createWanderer({
    id: 'terhalang', homeX: 470, minX: 430, maxX: 560, speed: 40,
    rng: seqRng([0, 0.99]) // idleFirst 0, lalu target di ujung kanan (melewati tiang)
  });
  let sawIdleAfterBlock = false;
  for (let i = 0; i < Math.round(60 / DT); i++) {
    NpcLife.stepWanderer(w, DT, { resolve, pauseNear: false });
    assert.ok(!(w.x > 500 && w.x < 530), 'tidak pernah di dalam tiang');
    if (i > 20 && w.state === 'idle') sawIdleAfterBlock = true;
  }
  assert.ok(sawIdleAfterBlock, 'menyerah jadi idle saat terhalang');
});

test('mom wanderer stays in a narrow band around home at a gentle speed', () => {
  const homeX = 0.28 * W;
  const mom = NpcLife.createMomWanderer(homeX, { seed: 11 });
  assert.equal(mom.minX, homeX - 90);
  assert.equal(mom.maxX, homeX + 90);
  assert.ok(mom.speed < NpcLife.WANDER_SPEED, 'lebih pelan dari wander biasa');
  let prevX = mom.x, visited = new Set();
  for (let i = 0; i < Math.round(600 / DT); i++) {
    NpcLife.stepWanderer(mom, DT, {});
    assert.ok(mom.x >= mom.minX && mom.x <= mom.maxX);
    assert.ok(Math.abs(mom.x - prevX) <= mom.speed * DT + 1e-9);
    visited.add(Math.round(mom.x / 30));
    prevX = mom.x;
  }
  assert.ok(visited.size >= 4, 'benar-benar berpindah-pindah di sekitar rumah');
  NpcLife.resetWanderer(mom);
  assert.equal(mom.x, homeX);
  assert.equal(mom.state, 'idle');
  assert.equal(mom.anim, 0);
});

// ---- Penumpang stasiun ----
const stationEnv = phase => ({ trainPhase: phase });
const runPassenger = (p, phase, seconds, extra = {}) => {
  for (let i = 0; i < Math.round(seconds / DT); i++) {
    NpcLife.stepStationPassenger(p, DT, Object.assign(stationEnv(phase), extra));
  }
};
const boarder = (extra = {}) => NpcLife.createStationPassenger(Object.assign({
  id: 'naik', role: 'boarder', homeX: 620, minX: 560, maxX: 680,
  y: 430, minY: 415, maxY: 455, doorX: 720, doorY: 438, seed: 3
}, extra));
const alighter = (extra = {}) => NpcLife.createStationPassenger(Object.assign({
  id: 'turun', role: 'alighter', homeX: 500, minX: 460, maxX: 540,
  y: 430, minY: 415, maxY: 455, doorX: 720, doorY: 438, exitX: 110, exitY: 470, seed: 4
}, extra));

test('boarder waits near the yellow line, looks at the arriving train, boards on dwell', () => {
  const p = boarder();
  assert.equal(p.state, 'waiting');
  let lookedAtTrain = false;
  for (let i = 0; i < Math.round(10 / DT); i++) {
    NpcLife.stepStationPassenger(p, DT, stationEnv('arriving'));
    assert.equal(p.state, 'waiting', 'belum naik sebelum dwell');
    assert.ok(p.x >= p.wander.minX && p.x <= p.wander.maxX, 'menunggu di area tunggu');
    assert.ok(p.y >= 415 && p.y <= 455, 'kaki di pita dekat garis kuning');
    if (!p.moving && p.face === -1) lookedAtTrain = true;
  }
  assert.ok(lookedAtTrain, 'menoleh ke arah kereta datang (kiri)');
  runPassenger(p, 'dwell', 0.1);
  assert.equal(p.state, 'boarding', 'dwell mulai -> jalan ke pintu');
  runPassenger(p, 'dwell', 3.9); // sisa dwell 4 detik ala train.js
  assert.equal(p.state, 'boarded', 'sempat naik dalam dwell');
  assert.ok(Math.abs(p.x - 720) <= 3 && Math.abs(p.y - 438) <= 3, 'berakhir di pintu');
  runPassenger(p, 'departing', 1);
  assert.equal(p.state, 'entering', 'penumpang berikutnya masuk dari pintu masuk, bukan teleport');
  assert.ok(p.x < 200, 'mulai dari pintu masuk kiri, bukan titik tunggu');
  assert.equal(p.alpha, 1);
  assert.equal(NpcLife.stationPassengerVisible(p), true);
  runPassenger(p, 'gone', 12);
  assert.equal(p.state, 'waiting', 'sampai di area tunggu setelah berjalan masuk');
  assert.ok(Math.abs(p.x - p.homeX) < 60, 'kembali di sekitar titik tunggu');
  assert.equal(p.alpha, 1);
});

test('alighter appears at the door on dwell and walks to the exit', () => {
  const p = alighter();
  assert.equal(p.state, 'inTrain');
  assert.equal(NpcLife.stationPassengerVisible(p), false);
  runPassenger(p, 'arriving', 5);
  assert.equal(p.state, 'inTrain', 'belum turun sebelum dwell');
  assert.equal(p.alpha, 0);
  runPassenger(p, 'dwell', DT);
  assert.equal(p.state, 'alighting');
  assert.ok(Math.abs(p.x - 720) < 5 && Math.abs(p.y - 438) < 5, 'muncul di pintu');
  runPassenger(p, 'dwell', 4);
  assert.equal(p.state, 'alighting', 'masih jalan ke exit, tidak ikut kereta pergi');
  assert.ok(p.x < 720, 'bergerak menjauhi pintu');
  assert.equal(p.face, -1, 'menghadap arah exit');
  runPassenger(p, 'departing', 20);
  assert.equal(p.state, 'left');
  assert.ok(Math.abs(p.x - 110) <= 3 && Math.abs(p.y - 470) <= 3, 'sampai di exit');
  assert.equal(p.alpha, 0);
  runPassenger(p, 'gone', 1);
  assert.equal(p.state, 'inTrain', 'siap turun dari kereta berikutnya');
  runPassenger(p, 'arriving', 2);
  runPassenger(p, 'dwell', DT);
  assert.equal(p.state, 'alighting', 'turun lagi di siklus berikutnya');
});

test('waiter only waits through the whole train cycle', () => {
  const p = boarder({ id: 'nunggu', role: 'waiter' });
  for (const [phase, seconds] of [['arriving', 8], ['dwell', 4], ['departing', 6], ['gone', 3]]) {
    runPassenger(p, phase, seconds);
    assert.equal(p.state, 'waiting', 'tetap menunggu saat ' + phase);
    assert.equal(p.alpha, 1);
    assert.ok(p.x >= p.wander.minX && p.x <= p.wander.maxX);
    assert.ok(p.y >= 415 && p.y <= 455);
  }
});

test('boarder who cannot reach the door during dwell gives up and waits again', () => {
  const p = boarder({ homeX: 300, minX: 280, maxX: 320, speed: 20, boardSpeed: 25 });
  runPassenger(p, 'arriving', 2);
  runPassenger(p, 'dwell', 4);
  assert.equal(p.state, 'boarding', 'masih di jalan saat dwell habis');
  runPassenger(p, 'departing', DT);
  assert.equal(p.state, 'waiting', 'batal naik, kembali menunggu');
  assert.equal(p.alpha, 1, 'tidak ikut memudar');
});

test('station passengers honour the caller resolve while boarding/alighting', () => {
  const yellowMinY = x => 335 + (x - 255) * (120 / 705) + 16;
  const resolve = (x, y) => ({ cx: x, feetY: Math.max(y, yellowMinY(x)) });
  const b = boarder();
  const a = alighter();
  for (const [phase, seconds] of [['arriving', 6], ['dwell', 4], ['departing', 8], ['gone', 3]]) {
    for (let i = 0; i < Math.round(seconds / DT); i++) {
      NpcLife.stepStationPassenger(b, DT, { trainPhase: phase, resolve });
      NpcLife.stepStationPassenger(a, DT, { trainPhase: phase, resolve });
      for (const p of [b, a]) {
        if (NpcLife.stationPassengerVisible(p)) {
          assert.ok(p.y >= yellowMinY(p.x) - 1e-9, 'kaki di sisi peron garis kuning');
        }
      }
    }
  }
  assert.equal(b.state, 'waiting');
  assert.equal(a.state, 'inTrain');
});

test('station passenger reset and batch creation restore initial states', () => {
  const [b, a] = NpcLife.createStationPassengers([
    { role: 'boarder', homeX: 620, minX: 560, maxX: 680, y: 430, seed: 3 },
    { role: 'alighter', homeX: 500, minX: 460, maxX: 540, y: 430, seed: 4 }
  ]);
  runPassenger(b, 'dwell', 4);
  runPassenger(a, 'dwell', 4);
  NpcLife.resetStationPassenger(b);
  NpcLife.resetStationPassenger(a);
  assert.equal(b.state, 'waiting');
  assert.equal(b.x, 620);
  assert.equal(b.alpha, 1);
  assert.equal(a.state, 'inTrain');
  assert.equal(a.alpha, 0);
  assert.equal(a.trainPhase, null);
});


test('separateBodies: penumpang dan pemain tidak saling menembus', () => {
  const bodies = [
    { x: 500, y: 440, radiusX: 34, radiusY: 16, weight: 0.35 },
    { x: 505, y: 442, radiusX: 34, radiusY: 16, weight: 1 },
    { x: 498, y: 438, radiusX: 34, radiusY: 16, weight: 1 }
  ];
  NpcLife.separateBodies(bodies, 8);
  for (let i = 0; i < bodies.length; i++) {
    for (let j = i + 1; j < bodies.length; j++) {
      const dx = (bodies[j].x - bodies[i].x) / 68;
      const dy = (bodies[j].y - bodies[i].y) / 32;
      assert.ok(Math.hypot(dx, dy) >= 0.98, `badan ${i}/${j} masih tumpang tindih`);
    }
  }
  // Pemain (weight kecil) bergeser lebih sedikit daripada NPC.
  assert.ok(Math.abs(bodies[0].x - 500) < 40);
});

test('separateBodies v90: radius kecil, dorongan lembut, NPC mengalah lebih banyak', () => {
  // Badan berjarak 50px tidak lagi saling dorong (v89: medan gaya 68px).
  const far = [
    { x: 500, y: 440, radiusX: 23, radiusY: 10, weight: 0.18 },
    { x: 550, y: 440, radiusX: 23, radiusY: 10, weight: 1 }
  ];
  NpcLife.separateBodies(far, 3, { maxPush: 5 });
  assert.equal(far[0].x, 500);
  assert.equal(far[1].x, 550);
  // Tumpang tindih: geseran per panggilan dibatasi maxPush dan pemain
  // (weight kecil) bergeser jauh lebih sedikit daripada NPC.
  const bodies = [
    { x: 500, y: 440, radiusX: 23, radiusY: 10, weight: 0.18 },
    { x: 510, y: 440, radiusX: 23, radiusY: 10, weight: 1 }
  ];
  NpcLife.separateBodies(bodies, 3, { maxPush: 5 });
  const playerMoved = Math.abs(bodies[0].x - 500);
  const npcMoved = Math.abs(bodies[1].x - 510);
  assert.ok(playerMoved <= 5 && npcMoved <= 5, 'dorongan melebihi batas lembut');
  assert.ok(playerMoved < npcMoved / 3,
    `pemain bergeser ${playerMoved}, NPC ${npcMoved}: NPC harus mengalah lebih banyak`);
  // Diterapkan berulang antar-frame, badan akhirnya terpisah penuh.
  for (let i = 0; i < 30; i++) NpcLife.separateBodies(bodies, 3, { maxPush: 5 });
  assert.ok(Math.abs(bodies[1].x - bodies[0].x) >= 45, 'badan tidak terpisah setelah beberapa frame');
});

test('pemisahan badan tidak mendorong pemain masuk benda padat stasiun', () => {
  const Train = require('../train.js');
  // Pemain tepat di kanan kaki bangku (tepi sah cx=82, fy=380), NPC
  // tumpang tindih dari kanan mendorong pemain ke arah bangku.
  const player = { x: 84, y: 380, radiusX: 23, radiusY: 10, weight: 0.18 };
  const npc = { x: 100, y: 380, radiusX: 23, radiusY: 10, weight: 1 };
  for (let frame = 0; frame < 30; frame++) {
    const pre = [{ x: player.x, y: player.y }, { x: npc.x, y: npc.y }];
    const bodies = [player, npc];
    NpcLife.separateBodies(bodies, 3, { maxPush: 5 });
    bodies.forEach((b, i) => {
      // Clamp ulang dari posisi sebelum pemisahan, seperti game.js.
      const r = Train.resolveStation(b.x, b.y, pre[i].x, pre[i].y, 12);
      b.x = r.cx; b.y = r.feetY;
      assert.ok(!Train.insideStationSolid(b.x, b.y, 12),
        `frame ${frame}: badan ${i} masuk bangku di cx=${b.x} fy=${b.y}`);
    });
  }
  // Pemain tidak terjebak: tetap bisa jalan pergi ke kanan dan ke depan.
  assert.ok(player.x >= 80, `pemain terdorong masuk bangku cx=${player.x}`);
});

test('depthOrder: yang jauh digambar sebelum yang dekat', () => {
  const ordered = NpcLife.depthOrder([{ y: 470 }, { y: 410 }, { y: 440 }]);
  assert.deepEqual(ordered.map(b => b.y), [410, 440, 470]);
});
