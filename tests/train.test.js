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
  let prev = Train.project(Train.START_S);
  for (let s = Train.START_S + 1; s <= 130; s++) {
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

test('kedatangan mulai mungil dari jauh di kiri, bukan pop-in di tengah', () => {
  const far = Train.project(Train.START_S);
  assert.ok(far.scale <= 0.32, `skala awal ${far.scale} terlalu besar`);
  assert.ok(far.noseX <= 500, `hidung awal x=${far.noseX} terlalu ke kanan`);
  const pose = Train.pose(Train.START_S);
  assert.ok(pose.x < 340, `ekor awal x=${pose.x} harus dekat titik hilang kiri`);
  // Membesar terus selama datang sampai pose berhenti.
  let prevScale = far.scale;
  for (let s = Train.START_S + 5; s <= 0; s += 5) {
    const p = Train.project(s);
    assert.ok(p.scale > prevScale, `skala tidak membesar di s=${s}`);
    prevScale = p.scale;
  }
});

test('area jalan peron: kaki tidak pernah menyeberangi garis kuning', () => {
  for (let x = 0; x <= 960; x += 20) {
    const y = Train.clampPlatformY(x, 0); // minta sejauh mungkin ke rel
    assert.ok(y >= Train.yellowLineY(x) + 16 - 1e-9, `x=${x} kaki y=${y} di area rel`);
    assert.ok(y >= Train.PLATFORM_MIN_Y);
  }
  // Di ujung kanan peron pemain tetap bisa jalan (kaki mengikuti garis kuning).
  assert.ok(Train.clampPlatformY(940, 380) > 460);
  // Dekat kamera dibatasi bawah layar.
  assert.equal(Train.clampPlatformY(480, 9999), Train.PLATFORM_MAX_Y);
  // Skala kedalaman: jauh lebih kecil, dekat lebih besar, default 1.
  assert.ok(Train.platformScale(360) < 0.9);
  assert.equal(Train.platformScale(Train.PLATFORM_DEFAULT_Y), 1);
  assert.ok(Train.platformScale(500) > 1.1);
});
