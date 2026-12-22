(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Train = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  // Sistem kereta Stasiun Kota: fisika sederhana di sepanjang rel + proyeksi perspektif.
  // Posisi s dalam meter relatif titik berhenti di peron (s = 0 kereta berhenti tepat di peron,
  // s negatif masih jauh di ujung stasiun, s positif sudah melewati peron ke kanan).
  // Modul ini murni logika (tanpa DOM/canvas) supaya bisa dites di Node, sama seperti vitals.js.

  const START_S = -85;        // kereta mulai datang dari 85 m sebelum titik berhenti
  const EXIT_S = 100;         // ekor kereta sudah keluar layar kanan
  const MAX_SPEED = 20;       // m/s
  const ACCEL = 1.3;          // m/s^2 saat berangkat
  const BRAKE = 1.6;          // m/s^2 pengereman layanan
  const JERK = 0.9;           // m/s^3 batas perubahan akselerasi, supaya tidak menyentak
  const DWELL_TIME = 4;       // detik berhenti di peron
  const GONE_TIME = 3;        // detik rel kosong sebelum kereta berikutnya datang
  const WHEEL_RADIUS = 0.42;  // meter, untuk sudut putaran roda

  // Ukuran sprite kereta (assets/stasiun-kereta/57.webp) dan pose berhentinya di koordinat
  // scene 960x540: x 443, y 174, w 517, h 231 (hidung di x 960, alas di y 405).
  const SPRITE_W = 517, SPRITE_H = 231;

  // Keyframe proyeksi perspektif: [s, noseX, bottomY, scale].
  // bottomY mengikuti garis rel di latar (di balik garis kuning) dari titik hilang
  // di kiri-tengah menuju kanan-bawah, jadi kereta selalu duduk di rel, bukan di peron.
  // Kedatangan dipetakan jauh lebih kecil/jauh ke kiri (dekat titik hilang rel)
  // supaya kereta muncul mungil dari kejauhan lalu membesar, bukan pop-in
  // sudah berukuran sedang di tengah layar (bug v82).
  const KEYS = [
    [-85, 450, 340, 0.24],
    [-60, 545, 356, 0.38],
    [-35, 680, 375, 0.58],
    [-15, 820, 392, 0.78],
    [0, 960, 405, 1.0],
    [35, 1250, 442, 1.25],
    [90, 1750, 492, 1.55],
    [130, 2250, 545, 1.85]
  ];

  // Interpolasi kubik monoton (Fritsch-Carlson): halus seperti Catmull-Rom,
  // tapi dijamin tidak overshoot, jadi noseX/scale selalu naik seiring s.
  function tangents(xs, ys) {
    const n = xs.length, d = [], m = new Array(n);
    for (let i = 0; i < n - 1; i++) d[i] = (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]);
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
    for (let i = 0; i < n - 1; i++) {
      if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
      const a = m[i] / d[i], b = m[i + 1] / d[i], q = a * a + b * b;
      if (q > 9) { const t = 3 / Math.sqrt(q); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
    }
    return m;
  }
  const CHANNELS = [1, 2, 3].map(c => {
    const xs = KEYS.map(k => k[0]), ys = KEYS.map(k => k[c]);
    return { xs, ys, m: tangents(xs, ys) };
  });
  function sample(ch, s) {
    const { xs, ys, m } = ch, n = xs.length;
    if (s <= xs[0]) return ys[0];
    if (s >= xs[n - 1]) return ys[n - 1];
    let i = 0;
    while (s > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], t = (s - xs[i]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i]
      + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
  }

  // Posisi hidung + alas kereta di koordinat scene 960x540 untuk posisi rel s.
  const project = s => ({
    noseX: sample(CHANNELS[0], s),
    bottomY: sample(CHANNELS[1], s),
    scale: sample(CHANNELS[2], s)
  });

  // Kotak gambar sprite (scene coords) yang dijangkar di hidung-bawah kereta.
  const pose = s => {
    const p = project(s), w = SPRITE_W * p.scale, h = SPRITE_H * p.scale;
    return { x: p.noseX - w, y: p.bottomY - h, w, h, scale: p.scale };
  };

  // Kotak gambar di layar selebar sceneWidth (festWidth). Latar memang
  // direntangkan horizontal di layar lebar, tetapi sprite kereta TIDAK boleh
  // ikut direntangkan: lebarnya tetap sebanding tingginya (badan kaku),
  // hanya posisi hidungnya yang mengikuti skala horizontal latar. v88
  // mengalikan lebar sprite dengan sx sehingga kereta melebar, ekornya
  // tertinggal/terpisah dari hidung, dan kedatangan kecilnya jatuh di atas
  // ubin peron di layar lebar.
  const drawPose = (s, sceneWidth) => {
    const p = project(s), sx = Math.max(960, sceneWidth || 960) / 960;
    const w = SPRITE_W * p.scale, h = SPRITE_H * p.scale;
    return { x: p.noseX * sx - w, y: p.bottomY - h, w, h, scale: p.scale, noseX: p.noseX * sx, bottomY: p.bottomY };
  };

  // Kecepatan awal saat mulai datang: tepat di kurva pengereman, jadi kereta
  // langsung mengerem halus tanpa harus mengejar kurva dari kecepatan berlebih.
  const startSpeed = () => Math.sqrt(2 * BRAKE * 0.72 * -START_S);

  const createTrain = () => ({
    s: START_S, v: startSpeed(), a: 0,
    phase: 'arriving', // arriving -> dwell -> departing -> gone -> arriving ...
    timer: 0,
    wheelAngle: 0,     // radian, dari jarak tempuh / jari-jari roda
    distance: 0
  });

  const approach = (cur, target, maxDelta) =>
    cur < target ? Math.min(target, cur + maxDelta) : Math.max(target, cur - maxDelta);

  function stepOnce(t, dt) {
    let targetA = 0;
    if (t.phase === 'arriving') {
      const dist = Math.max(0, -t.s);
      // Kurva pengereman: kecepatan yang diizinkan agar berhenti tepat di s = 0.
      // Faktor 0,72 memberi margin, jadi rem sungguhan (BRAKE) selalu cukup
      // untuk mengejar kurva dan kereta tidak overshoot melewati titik berhenti.
      const vAllow = Math.min(MAX_SPEED, Math.sqrt(2 * BRAKE * 0.72 * dist));
      targetA = Math.max(-BRAKE, Math.min(ACCEL, (vAllow - t.v) * 2.5));
      if (dist < 0.35 && t.v < 0.5) {
        t.s = 0; t.v = 0; t.a = 0; t.phase = 'dwell'; t.timer = DWELL_TIME;
        return;
      }
    } else if (t.phase === 'dwell') {
      t.v = 0; t.a = 0;
      t.timer -= dt;
      if (t.timer <= 0) t.phase = 'departing';
      return;
    } else if (t.phase === 'departing') {
      targetA = t.v < MAX_SPEED ? ACCEL * (1 - t.v / (MAX_SPEED * 2.2)) : 0;
    } else if (t.phase === 'gone') {
      t.v = 0; t.a = 0;
      t.timer -= dt;
      if (t.timer <= 0) {
        t.s = START_S; t.v = startSpeed(); t.phase = 'arriving';
      }
      return;
    }
    // Akselerasi berubah bertahap (jerk terbatas), lalu integrasi posisi.
    t.a = approach(t.a, targetA, JERK * dt);
    t.v = Math.max(0, t.v + t.a * dt);
    const ds = t.v * dt;
    t.s += ds;
    t.distance += ds;
    t.wheelAngle += ds / WHEEL_RADIUS;
    if (t.phase === 'departing' && t.s >= EXIT_S) {
      t.phase = 'gone'; t.timer = GONE_TIME; t.v = 0; t.a = 0;
    }
  }

  // Majukan kereta sebesar dt detik. Dipecah jadi sub-langkah kecil supaya
  // fisika tetap stabil walau dt frame besar. Mengubah dan mengembalikan t.
  const step = (t, dt) => {
    let rest = Math.max(0, dt);
    while (rest > 0) {
      const h = Math.min(rest, 1 / 120);
      stepOnce(t, h);
      rest -= h;
    }
    return t;
  };

  const reset = t => Object.assign(t, createTrain(), { wheelAngle: t.wheelAngle, distance: t.distance });

  // --- Area jalan bebas di peron (koordinat scene 960x540) ---
  // Garis kuning adalah diagonal dari (255,335) ke (960,455). Kaki pemain
  // (feetY) harus selalu di sisi peron, yaitu di bawah garis itu + margin,
  // jadi seberapa jauh pemain bisa mundur (ke arah rel) tergantung x-nya.
  const PLATFORM_MIN_Y = 348;   // kaki paling jauh (dekat titik hilang, kiri)
  const PLATFORM_MAX_Y = 502;   // kaki paling dekat kamera
  const PLATFORM_DEFAULT_Y = 440;
  const yellowLineY = x => 335 + (x - 255) * (120 / 705);
  // Batasi feetY agar tetap di peron untuk posisi scene x tertentu.
  const clampPlatformY = (x, feetY) => {
    const minY = Math.max(PLATFORM_MIN_Y, yellowLineY(x) + 16);
    return Math.max(minY, Math.min(PLATFORM_MAX_Y, feetY));
  };
  // Skala sprite pemain menurut kedalaman: jauh lebih kecil, dekat lebih besar.
  // Rentang dibatasi sempit supaya perubahan ukuran tidak terasa melompat.
  const platformScale = feetY => Math.max(0.78, Math.min(1.14, feetY / PLATFORM_DEFAULT_Y));

  // Lompat di peron diskala kedalaman: kecepatan awal dan gravitasi sama-sama
  // dikali platformScale, jadi tinggi puncak (px layar) sebanding ukuran
  // karakter. Tanpa ini karakter jauh yang kecil terbang setinggi karakter
  // dekat (bug v83: melesat sampai ke belakang HUD).
  const JUMP_VY = 690, JUMP_GRAVITY = 2200;
  const jumpVelocity = feetY => -JUMP_VY * platformScale(feetY);
  const jumpGravity = feetY => JUMP_GRAVITY * platformScale(feetY);
  const jumpApex = feetY => (JUMP_VY * JUMP_VY) / (2 * JUMP_GRAVITY) * platformScale(feetY);

  // Batas kiri area jalan mengikuti perspektif peron: jauh (kaki kecil)
  // batasnya lebih ke kanan (di kanan bangku), dekat kamera boleh lebih kiri.
  const platformLeftX = feetY => feetY <= 428 ? 130
    : 130 - (Math.min(PLATFORM_MAX_Y, feetY) - 428) * (82 / (PLATFORM_MAX_Y - 428));
  const PLATFORM_RIGHT_X = 940;

  // Benda padat di peron (koordinat scene): bangku kiri, tiang-tiang peron.
  // y0-y1 = rentang kedalaman kaki tempat benda itu menempati ruang; kaki
  // lebih dekat kamera dari y1 berarti lewat di depan benda (boleh).
  const STATION_SOLIDS = [
    { x0: -10, x1: 88, y0: 328, y1: 428 },   // bangku kiri
    { x0: 98, x1: 116, y0: 328, y1: 364 },   // tiang jauh kiri
    { x0: 176, x1: 196, y0: 328, y1: 372 },  // tiang tengah-jauh
    { x0: 296, x1: 320, y0: 328, y1: 388 },  // tiang tengah
    { x0: 410, x1: 455, y0: 328, y1: 422 }   // tiang utama dekat rel
  ];
  // Selesaikan tabrakan pemain (cx = tengah kaki scene x, feetY = kedalaman)
  // dengan benda padat + batas peron. Murni: mengembalikan posisi baru.
  const resolveStation = (cx, feetY, oldCx, oldFeetY, footHW) => {
    const hw = footHW || 12;
    feetY = clampPlatformY(cx, feetY);
    for (const b of STATION_SOLIDS) {
      if (cx + hw <= b.x0 || cx - hw >= b.x1 || feetY < b.y0 || feetY > b.y1) continue;
      if (oldCx + hw <= b.x0) cx = b.x0 - hw;
      else if (oldCx - hw >= b.x1) cx = b.x1 + hw;
      else if (oldFeetY > b.y1) feetY = b.y1 + 1;
      else if (oldFeetY < b.y0) feetY = b.y0 - 1;
      else cx = (cx - b.x0 < b.x1 - cx ? b.x0 - hw : b.x1 + hw);
      feetY = clampPlatformY(cx, feetY);
    }
    cx = Math.max(platformLeftX(feetY), Math.min(PLATFORM_RIGHT_X, cx));
    feetY = clampPlatformY(cx, feetY);
    return { cx, feetY };
  };

  return {
    START_S, EXIT_S, MAX_SPEED, ACCEL, BRAKE, JERK, DWELL_TIME, GONE_TIME,
    SPRITE_W, SPRITE_H, KEYS,
    PLATFORM_MIN_Y, PLATFORM_MAX_Y, PLATFORM_DEFAULT_Y, PLATFORM_RIGHT_X,
    JUMP_VY, JUMP_GRAVITY, STATION_SOLIDS,
    project, pose, drawPose, createTrain, step, reset,
    yellowLineY, clampPlatformY, platformScale,
    jumpVelocity, jumpGravity, jumpApex, platformLeftX, resolveStation
  };
});
