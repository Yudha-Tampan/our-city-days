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

test('lompat di peron diskala kedalaman: puncak sebanding ukuran karakter', () => {
  for (const feetY of [Train.PLATFORM_MIN_Y, 380, Train.PLATFORM_DEFAULT_Y, Train.PLATFORM_MAX_Y]) {
    // Simulasi fisika lompat seperti di game.js.
    let vy = Train.jumpVelocity(feetY), y = 0, apex = 0;
    for (let i = 0; i < 60 * 3 && (i === 0 || y < 0); i++) {
      vy += Train.jumpGravity(feetY) * DT;
      y += vy * DT;
      apex = Math.max(apex, -y);
    }
    const expected = Train.jumpApex(feetY);
    assert.ok(Math.abs(apex - expected) < 8, `feetY=${feetY} puncak ${apex} vs ${expected}`);
    // Puncak tidak pernah melebihi tinggi karakter di kedalaman itu (150 * skala).
    assert.ok(apex < 150 * Train.platformScale(feetY), `feetY=${feetY} lompat terlalu tinggi`);
  }
  // Karakter jauh (kecil) lompat lebih rendah di layar daripada karakter dekat.
  assert.ok(Train.jumpApex(Train.PLATFORM_MIN_Y) < Train.jumpApex(Train.PLATFORM_DEFAULT_Y));
  assert.ok(Train.jumpApex(Train.PLATFORM_MAX_Y) > Train.jumpApex(Train.PLATFORM_DEFAULT_Y));
});

test('benda padat peron: tapak rapat ke alas visual, tidak ada tembok tak terlihat', () => {
  // Alas visual terukur di latar 960x540: tiang utama berakhir y~347,
  // tiang tengah y~326, bangku kaki depan y~396. Solid tidak boleh
  // memblokir jauh di bawah alasnya (bug v90: tiang utama sampai y422).
  for (const b of Train.STATION_SOLIDS) {
    assert.ok(b.y1 - b.y0 <= 36, `${b.name} tapak kedalaman terlalu tebal`);
  }
  const main = Train.STATION_SOLIDS.find(b => b.name === 'tiang utama');
  assert.ok(main.y1 <= 352 && main.x0 >= 405 && main.x1 <= 445);
  // Jalan di depan tiang utama/tengah pada kedalaman yang dulu terblokir
  // (feetY 360-422 di x tiang) sekarang bebas.
  for (const feetY of [360, 380, 400, 422, 440]) {
    let cx = 340, fy = Train.clampPlatformY(cx, feetY);
    for (let i = 0; i < 200 && cx < 560; i++) {
      const r = Train.resolveStation(cx + 3, feetY, cx, fy, 12);
      cx = r.cx; fy = r.feetY;
      assert.ok(!Train.insideStationSolid(cx, fy, 12));
    }
    assert.ok(cx >= 560, `terhalang di depan tiang pada feetY=${feetY}, berhenti cx=${cx}`);
  }
  // Batas kiri mengikuti dinding, bukan 130/117 di lantai kosong.
  assert.ok(Train.platformLeftX(440) <= 40, `batas kiri default ${Train.platformLeftX(440)}`);
  assert.ok(Train.platformLeftX(502) <= 34);
  assert.ok(Train.platformLeftX(348) <= 60);
  for (const feetY of [348, 400, 440, 502]) {
    const r = Train.resolveStation(-500, feetY, -500, feetY, 12);
    assert.ok(r.cx >= Train.platformLeftX(r.feetY) - 0.01);
    assert.ok(!Train.insideStationSolid(r.cx, r.feetY, 12));
  }
  // Batas kanan tetap di peron.
  assert.ok(Train.resolveStation(2000, 480, 2000, 480, 12).cx <= Train.PLATFORM_RIGHT_X);
});

// Simulasi jalan seperti game.js: tiap frame minta geser (dx, dy) dari
// posisi sekarang, resolveStation yang memutuskan hasil akhir.
function simulate(startCx, startFy, dx, dy, done, maxSteps = 3000) {
  let cx = startCx, fy = Train.clampPlatformY(cx, startFy);
  let stuck = 0, maxStuck = 0;
  for (let i = 0; i < maxSteps; i++) {
    const r = Train.resolveStation(cx + dx, fy + dy, cx, fy, 12);
    assert.ok(!Train.insideStationSolid(r.cx, r.feetY, 12),
      `masuk benda padat di cx=${r.cx} fy=${r.feetY}`);
    assert.ok(r.feetY >= Train.yellowLineY(r.cx) + 16 - 0.01,
      `menyeberangi garis kuning di cx=${r.cx} fy=${r.feetY}`);
    assert.ok(r.cx >= Train.platformLeftX(r.feetY) - 0.01 && r.cx <= Train.PLATFORM_RIGHT_X);
    stuck = Math.hypot(r.cx - cx, r.feetY - fy) < 0.001 ? stuck + 1 : 0;
    maxStuck = Math.max(maxStuck, stuck);
    cx = r.cx; fy = r.feetY;
    if (done(cx, fy)) return { cx, fy, maxStuck, reached: true };
    if (stuck > 10) return { cx, fy, maxStuck, reached: false };
  }
  return { cx, fy, maxStuck, reached: false };
}

test('grid peron: jalan sepanjang peron di semua kedalaman, berhenti hanya di benda asli', () => {
  for (let feetY = 348; feetY <= 502; feetY += 10) {
    // Kiri -> kanan dari titik sah paling kiri di kedalaman ini.
    let startX = Train.platformLeftX(feetY);
    while (Train.insideStationSolid(startX, Train.clampPlatformY(startX, feetY), 12)) startX += 1;
    const right = simulate(startX, feetY, 3, 0, cx => cx >= 930);
    assert.ok(right.reached, `feetY=${feetY} tidak sampai ujung kanan (cx=${right.cx})`);
    // Kanan -> kiri sambil menahan kedalaman (dy mengimbangi garis kuning):
    // harus sampai batas dinding, atau berhenti tepat di tepi kanan benda
    // asli (bangku/tempat sampah) yang memang menempati kedalaman ini.
    let cx = 935, fy = Train.clampPlatformY(cx, feetY), stuck = 0;
    while (stuck <= 10 && cx > Train.platformLeftX(fy) + 1) {
      const r = Train.resolveStation(cx - 3, feetY, cx, fy, 12);
      assert.ok(!Train.insideStationSolid(r.cx, r.feetY, 12));
      stuck = Math.abs(r.cx - cx) < 0.001 ? stuck + 1 : 0;
      cx = r.cx; fy = r.feetY;
    }
    const atWall = cx <= Train.platformLeftX(fy) + 1.5;
    const atSolid = Train.STATION_SOLIDS.some(b =>
      fy >= b.y0 && fy <= b.y1 && Math.abs(cx - (b.x1 + 12)) < 1.5);
    assert.ok(atWall || atSolid,
      `feetY=${feetY} berhenti di tembok tak terlihat cx=${cx} fy=${fy}`);
    if (!atWall) {
      // Selalu ada jalan memutar: turun ke depan bangku, lalu ke dinding.
      const around = simulate(cx, fy, 0, 3, (x, y) => y >= 440);
      assert.ok(around.reached, `feetY=${feetY} tidak bisa memutar ke depan bangku`);
      const toWall = simulate(around.cx, around.fy, -3, 0,
        x => x <= Train.platformLeftX(440) + 1.5);
      assert.ok(toWall.reached, `feetY=${feetY} tidak sampai dinding setelah memutar`);
    }
  }
});

test('grid peron: jalan kedalaman penuh di semua x kecuali garis kuning/benda asli', () => {
  for (let x = 60; x <= 940; x += 40) {
    const minY = Train.clampPlatformY(x, 0);
    // Ke arah kamera (turun) selalu sampai kedalaman maksimum.
    const down = simulate(x, minY, 0, 3, (cx, fy) => fy >= 501);
    assert.ok(down.reached, `x=${x} tidak bisa turun ke depan (fy=${down.fy})`);
    // Menjauh (naik) sampai batas garis kuning, atau berhenti tepat di
    // tepi depan benda asli (bangku di x kecil).
    const up = simulate(x, 502, 0, -3, (cx, fy) => fy <= minY + 1.5);
    if (!up.reached) {
      const atSolid = Train.STATION_SOLIDS.some(b =>
        x + 12 > b.x0 && x - 12 < b.x1 && Math.abs(up.fy - (b.y1 + 0.5)) < 1.5);
      assert.ok(atSolid, `x=${x} berhenti naik di tembok tak terlihat fy=${up.fy}`);
      // Jalan memutar: geser kanan melewati benda, lalu naik penuh.
      const side = simulate(up.cx, up.fy, 3, 0, cx => cx >= 140);
      const upAgain = simulate(side.cx, side.fy, 0, -3, (cx, fy) => fy <= 349.5);
      assert.ok(upAgain.reached, `x=${x} tidak bisa naik setelah memutar bangku`);
    }
    // Di x >= 140 (di kanan bangku/sampah) kedalaman selalu penuh.
    if (x >= 140) assert.ok(up.reached, `x=${x} kedalaman terhalang fy=${up.fy} minY=${minY}`);
  }
});

test('tabrakan diagonal meluncur menyusuri benda, tidak pernah macet dua sumbu', () => {
  // Diagonal kiri-bawah menabrak sisi kaki bangku: x berhenti di tepi
  // bangku tapi kedalaman terus jalan, lalu x lanjut lagi di depan bangku.
  const diag = simulate(170, 372, -3, 2, (cx, fy) => cx <= Train.platformLeftX(fy) + 1.5);
  assert.ok(diag.reached, `diagonal bangku berhenti di cx=${diag.cx} fy=${diag.fy}`);
  assert.equal(diag.maxStuck, 0);
  // Diagonal kiri-atas menyusuri garis kuning dari ujung kanan jauh.
  const diagUp = simulate(935, 348, -3, -2, cx => cx <= 140);
  assert.ok(diagUp.reached, `diagonal garis kuning berhenti di cx=${diagUp.cx} fy=${diagUp.fy}`);
  assert.equal(diagUp.maxStuck, 0);
  // Diagonal kanan-atas menabrak sudut dudukan bangku lalu meluncur lewat.
  const corner = simulate(60, 430, 2, -3, (cx, fy) => fy <= 349.5);
  assert.ok(corner.reached, `diagonal sudut bangku berhenti di cx=${corner.cx} fy=${corner.fy}`);
  assert.equal(corner.maxStuck, 0);
});


test('drawPose layar lebar: badan kereta kaku, tidak direntangkan', () => {
  for (const width of [960, 1280, 1440]) {
    for (const s of [Train.START_S, -35, 0, 35, 70]) {
      const p = Train.drawPose(s, width);
      assert.ok(Math.abs(p.w / p.h - Train.SPRITE_W / Train.SPRITE_H) < 1e-9,
        `proporsi berubah di lebar ${width} s=${s}`);
      assert.equal(p.w, Train.pose(s).w, 'lebar sama di semua lebar layar');
      assert.equal(p.h, Train.pose(s).h);
    }
  }
  // Hidung berhenti di tepi kanan layar lebar, ekor mengikuti utuh.
  const stop = Train.drawPose(0, 1440);
  assert.equal(stop.noseX, 1440);
  assert.equal(stop.x, 1440 - 517);
  // Kedatangan jauh di layar lebar: kecil, di sisi rel garis kuning.
  const far = Train.drawPose(Train.START_S, 1440);
  assert.ok(far.w < 140 && far.bottomY <= 345);
});
