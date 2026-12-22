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

  // Batas kiri area jalan mengikuti kaki dinding kaca di latar: garis
  // dinding-lantai miring dari sekitar (58,348) ke (42,400) lalu lantai
  // terbuka sampai tepi layar di depan bangku. v89 memakai 130 untuk semua
  // kedalaman <= 428 (117 di kedalaman default 440), jadi ada tembok tak
  // terlihat di lantai kosong jauh di kanan bangku.
  const LEFT_EDGE = [[348, 58], [400, 42], [502, 32]];
  const platformLeftX = feetY => {
    const y = Math.max(LEFT_EDGE[0][0], Math.min(PLATFORM_MAX_Y, feetY));
    for (let i = 0; i < LEFT_EDGE.length - 1; i++) {
      const [y0, x0] = LEFT_EDGE[i], [y1, x1] = LEFT_EDGE[i + 1];
      if (y <= y1) return x0 + (x1 - x0) * ((y - y0) / (y1 - y0));
    }
    return LEFT_EDGE[LEFT_EDGE.length - 1][1];
  };
  const PLATFORM_RIGHT_X = 940;

  // Benda padat di peron (koordinat scene 960x540), diukur dari alas visual
  // di latar bersih (station-assets): x0-x1 = lebar alas, y0-y1 = tapak
  // kedalaman alasnya (y1 = tepi bawah alas di layar, y0 = tepi belakang).
  // Kaki lebih dekat kamera dari y1 = lewat di depan benda (boleh); kaki
  // di atas y0 = di belakang benda (boleh, sejauh garis kuning mengizinkan).
  // v89 memberi y1 jauh di bawah alas (tiang utama alasnya berakhir y~347
  // tapi memblokir sampai y422, tiang tengah alas y~326 memblokir sampai
  // y388, plus kotak x176-196 yang tidak ada bendanya), sehingga pemain
  // menabrak tembok tak terlihat padahal kakinya sudah jauh di depan tiang.
  // Tiang-tiang sisi rel memang berada di balik garis kuning: kaki pemain
  // selalu di depan alasnya, jadi mereka tidak lagi memblokir jalan.
  const STATION_SOLIDS = [
    { name: 'bangku (dudukan)', x0: -10, x1: 90, y0: 330, y1: 362 },
    { name: 'bangku (kaki depan)', x0: -10, x1: 70, y0: 362, y1: 396 },
    { name: 'tiang kiri depan', x0: 50, x1: 88, y0: 334, y1: 350 },
    { name: 'tempat sampah', x0: 90, x1: 118, y0: 336, y1: 350 },
    { name: 'tiang kiri jauh', x0: 98, x1: 118, y0: 312, y1: 326 },
    { name: 'tiang jauh 1', x0: 222, x1: 236, y0: 297, y1: 311 },
    { name: 'tiang jauh 2', x0: 240, x1: 258, y0: 300, y1: 316 },
    { name: 'tiang tengah', x0: 301, x1: 325, y0: 311, y1: 327 },
    { name: 'tiang utama', x0: 408, x1: 442, y0: 331, y1: 349 }
  ];
  const insideSolid = (b, cx, feetY, hw) =>
    cx + hw > b.x0 && cx - hw < b.x1 && feetY >= b.y0 && feetY <= b.y1;
  // Apakah titik kaki (cx, feetY) berada di dalam benda padat mana pun?
  const insideStationSolid = (cx, feetY, footHW) =>
    STATION_SOLIDS.some(b => insideSolid(b, cx, feetY, footHW || 12));

  // Dorong keluar dari benda padat lewat sisi terdekat (untuk posisi yang
  // terlanjur di dalam, mis. hasil dorongan pemisahan badan). Menghormati
  // batas kiri/kanan: keluar ke kiri bangku tidak boleh menembus dinding.
  const depenetrate = (cx, feetY, hw) => {
    for (let iter = 0; iter < 8; iter++) {
      const b = STATION_SOLIDS.find(s => insideSolid(s, cx, feetY, hw));
      if (!b) break;
      const exits = [
        { d: cx - (b.x0 - hw), cx: b.x0 - hw, feetY },
        { d: (b.x1 + hw) - cx, cx: b.x1 + hw, feetY },
        { d: feetY - (b.y0 - 0.5), cx, feetY: b.y0 - 0.5 },
        { d: (b.y1 + 0.5) - feetY, cx, feetY: b.y1 + 0.5 }
      ].filter(e => e.cx >= platformLeftX(e.feetY) - 0.01
        && e.cx <= PLATFORM_RIGHT_X
        && e.feetY >= Math.max(PLATFORM_MIN_Y, yellowLineY(e.cx) + 16) - 0.01
        && e.feetY <= PLATFORM_MAX_Y);
      if (!exits.length) break;
      // Utamakan keluar yang tidak mendarat di benda lain (dudukan dan
      // kaki bangku bersebelahan), baru jarak terdekat.
      exits.sort((a, z) =>
        (insideStationSolid(a.cx, a.feetY, hw) ? 1 : 0)
        - (insideStationSolid(z.cx, z.feetY, hw) ? 1 : 0) || a.d - z.d);
      cx = exits[0].cx; feetY = exits[0].feetY;
    }
    return { cx, feetY };
  };

  // Selesaikan gerak pemain (cx = tengah kaki scene x, feetY = kedalaman)
  // dari posisi lama ke posisi yang diinginkan, melawan benda padat +
  // batas peron + garis kuning. Gerak dipecah per sumbu (X dulu, lalu
  // kedalaman) dalam sub-langkah kecil: menabrak benda secara diagonal
  // membuat pemain meluncur menyusuri benda itu, bukan berhenti total
  // (kedua sumbu batal) seperti logika v89. Murni: kembalikan posisi baru.
  const resolveStation = (cx, feetY, oldCx, oldFeetY, footHW) => {
    const hw = footHW || 12;
    let x = Number.isFinite(oldCx) ? oldCx : cx;
    let y = Number.isFinite(oldFeetY) ? oldFeetY : feetY;
    // Posisi awal yang terlanjur di dalam benda dikeluarkan dulu dengan
    // lembut, supaya gerak berikutnya tidak menyentak ke tepi terjauh.
    ({ cx: x, feetY: y } = depenetrate(
      Math.max(platformLeftX(y), Math.min(PLATFORM_RIGHT_X, x)),
      clampPlatformY(x, y), hw));
    const dx = cx - x, dy = feetY - y;
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 4));
    for (let i = 0; i < steps; i++) {
      // Sumbu X pada kedalaman sekarang: berhenti tepat di sisi benda,
      // sumbu kedalaman di bawah tetap jalan (meluncur).
      let nx = x + dx / steps;
      nx = Math.max(platformLeftX(y), Math.min(PLATFORM_RIGHT_X, nx));
      for (const b of STATION_SOLIDS) {
        if (!insideSolid(b, nx, y, hw)) continue;
        nx = dx > 0 ? Math.min(nx, b.x0 - hw) : Math.max(nx, b.x1 + hw);
      }
      x = nx;
      // Sumbu kedalaman pada x hasil sumbu X.
      let ny = clampPlatformY(x, y + dy / steps);
      for (const b of STATION_SOLIDS) {
        if (!insideSolid(b, x, ny, hw)) continue;
        ny = dy < 0 ? Math.max(ny, b.y1 + 0.5) : Math.min(ny, b.y0 - 0.5);
      }
      y = clampPlatformY(x, ny);
      // Garis kuning/batas kiri bisa mendorong kaki masuk benda (mis.
      // jalan ke kanan di kedalaman jauh); keluarkan lewat sisi terdekat.
      if (insideStationSolid(x, y, hw)) ({ cx: x, feetY: y } = depenetrate(x, y, hw));
    }
    // Batas akhir tanpa pernah mendorong masuk benda.
    x = Math.max(platformLeftX(y), Math.min(PLATFORM_RIGHT_X, x));
    y = clampPlatformY(x, y);
    if (insideStationSolid(x, y, hw)) ({ cx: x, feetY: y } = depenetrate(x, y, hw));
    return { cx: x, feetY: y };
  };

  return {
    START_S, EXIT_S, MAX_SPEED, ACCEL, BRAKE, JERK, DWELL_TIME, GONE_TIME,
    SPRITE_W, SPRITE_H, KEYS,
    PLATFORM_MIN_Y, PLATFORM_MAX_Y, PLATFORM_DEFAULT_Y, PLATFORM_RIGHT_X,
    JUMP_VY, JUMP_GRAVITY, STATION_SOLIDS,
    project, pose, drawPose, createTrain, step, reset,
    yellowLineY, clampPlatformY, platformScale,
    jumpVelocity, jumpGravity, jumpApex, platformLeftX, resolveStation,
    insideStationSolid
  };
});
