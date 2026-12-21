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
