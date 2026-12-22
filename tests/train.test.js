const test = require('node:test');
const assert = require('node:assert/strict');
const Train = require('../train.js');

const DT = 1 / 60;
// Jalankan simulasi sampai fase tertentu (atau batas waktu), kembalikan detik yang berlalu.
function runUntil(t, phase, maxSeconds = 60) {
  let time = 0;
  while (t.phase !== phase && time < maxSeconds) {
    Train.step(t, DT);
    time += DT;
  }
  assert.equal(t.phase, phase, `kereta tidak sampai fase ${phase} dalam ${maxSeconds} detik`);
  return time;
}

test('kereta datang mengerem dan berhenti tepat di s = 0 tanpa overshoot', () => {
  const t = Train.createTrain();
  let maxS = -Infinity;
  while (t.phase === 'arriving') {
    maxS = Math.max(maxS, t.s);
    Train.step(t, DT);
  }
  assert.equal(t.phase, 'dwell');
  assert.ok(maxS <= 0.35, `kereta overshoot sampai s=${maxS}`);
  assert.equal(t.s, 0);
  assert.equal(t.v, 0);
});

test('setelah berhenti di peron, kereta berangkat lalu pergi dan datang lagi', () => {
  const t = Train.createTrain();
  runUntil(t, 'dwell');
  const dwell = runUntil(t, 'departing');
  assert.ok(Math.abs(dwell - Train.DWELL_TIME) < 0.1, `berhenti ${dwell} detik`);
  runUntil(t, 'gone');
  assert.ok(t.s >= Train.EXIT_S);
  runUntil(t, 'arriving');
  assert.equal(t.s, Train.START_S);
});

test('kecepatan berangkat mulai dari 0 dan naik bertahap (jerk terbatas)', () => {
  const t = Train.createTrain();
  runUntil(t, 'departing');
  assert.equal(t.v, 0);
  let prevV = t.v, prevA = t.a;
  for (let i = 0; i < 60 * 5; i++) {
    Train.step(t, DT);
    assert.ok(t.v >= prevV, 'kecepatan berangkat tidak boleh turun');
    assert.ok(t.a <= Train.ACCEL + 1e-9, 'akselerasi melebihi batas');
    assert.ok(Math.abs(t.a - prevA) <= Train.JERK * DT + 1e-9, 'akselerasi berubah menyentak');
    prevV = t.v; prevA = t.a;
  }
  assert.ok(t.v > 3, 'kereta harus sudah bergerak setelah 5 detik berangkat');
  assert.ok(t.v < Train.MAX_SPEED, 'kecepatan naik bertahap, bukan langsung maksimum');
});

test('proyeksi perspektif monoton dan pose berhenti sama dengan frame 57', () => {
  let prev = Train.project(-110);
  for (let s = -109; s <= 130; s++) {
    const p = Train.project(s);
    assert.ok(p.noseX >= prev.noseX, `noseX mundur di s=${s}`);
    assert.ok(p.scale >= prev.scale, `scale mengecil di s=${s}`);
    assert.ok(p.bottomY >= prev.bottomY, `bottomY naik di s=${s}`);
    prev = p;
  }
  // Pose berhenti harus sama persis dengan potongan frame 57 di scene 960x540.
  assert.deepEqual(Train.project(0), { noseX: 960, bottomY: 405, scale: 1 });
  assert.deepEqual(Train.pose(0), { x: 443, y: 174, w: 517, h: 231, scale: 1 });
});

test('sudut roda tidak berubah saat kereta berhenti, berputar saat bergerak', () => {
  const t = Train.createTrain();
  const angle0 = t.wheelAngle;
  Train.step(t, 1);
  assert.ok(t.wheelAngle > angle0, 'roda berputar saat kereta datang');
  runUntil(t, 'dwell');
  const stoppedAngle = t.wheelAngle;
  Train.step(t, Train.DWELL_TIME / 2);
  assert.equal(t.phase, 'dwell');
  assert.equal(t.wheelAngle, stoppedAngle);
});

test('reset mengembalikan kereta ke awal kedatangan', () => {
  const t = Train.createTrain();
  runUntil(t, 'dwell');
  Train.reset(t);
  assert.equal(t.phase, 'arriving');
  assert.equal(t.s, Train.START_S);
  assert.ok(t.v > 0);
});
