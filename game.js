(() => {
  'use strict';

  const W = 3840, H = 540, GROUND = 388;
  const SW = 960, SGROUND = 440;

  const STORE_DOOR_X = 0.185 * W, APT_DOOR_X = 0.337 * W, ENTRY_X = 0.337 * W;
  const ROOM_GROUND = 460, MOM_X = 0.28 * W, BED_X = 240;
  const INDOOR_SCALE = 1.35;
  const SLEEP_X = 0.40;

  const SLEEP_HEAD_X = 0.35;
  const BOY_SLEEP_LEN = 0.13, BOY_SLEEP_TILT = -0.06, BOY_SLEEP_TOP = 0.2;
  const SLEEP_LEN = 0.20;
  const SLEEP_Y = 332;
  const SLEEP_TILT = -0.2;

  const ROOM_SOLIDS = [
    { name: 'kasur', x0: -1, x1: 0.39, top: 340, bottom: ROOM_GROUND + 40 },
  ];
  const FOOT_HW = 12;

  let ROOM_PRICE = 650, START_MONEY = 500, QUEST_REWARD = { money: 200, exp: 80 };
  let CHAT_API = { enabled: false, url: 'api/chat', timeoutMs: 50000 };
  let CHAT_TRAITS = {};
  const STORE_CART_X = 150, STORE_EXIT_X = 344;
  const SAVE_KEY = 'ourCityDays.v3';

  const FOOD_GAIN = 30, DRINK_GAIN = 35;
  const ZONES = [['Jalan Utama', 0], ['Minimarket', 0.10 * W], ['Depan Apartemen', 0.31 * W],
                 ['Area Pohon Sakura', 0.85 * W], ['Jalan Pulang', 0.93 * W]];
  const QUESTS = [
    'Temui Sakura-san di depan minimarket.',
    'Beli Aqua dan Oreo di 24h Convenience, lalu berikan ke Sakura-san.',
    'Quest selesai. Sampai jumpa!'
  ];
  const QUEST_LIST = [
    { title: 'Temui Sakura-san', desc: 'Sakura-san ada di depan minimarket. Ajak bicara dia untuk mendapat quest.',
      reward: 'Tanpa hadiah' },
    { title: 'Antar Aqua & Oreo', desc: 'Beli Aqua dan Oreo di 24h Convenience, lalu berikan ke Sakura-san.',
      reward: '' }
  ];
  let PRODUCTS = [
    { id: 'chitato', name: 'Chitato', price: 120, cat: 'Makanan Ringan' },
    { id: 'taro', name: 'Taro', price: 110, cat: 'Makanan Ringan' },
    { id: 'qtela', name: 'Qtela', price: 100, cat: 'Makanan Ringan' },
    { id: 'cheetos', name: 'Cheetos', price: 130, cat: 'Makanan Ringan' },
    { id: 'oreo', name: 'Oreo', price: 150, cat: 'Makanan Ringan' },
    { id: 'beng-beng', name: 'Beng-Beng', price: 80, cat: 'Makanan Ringan' },
    { id: 'pocky', name: 'Pocky', price: 90, cat: 'Makanan Ringan' },
    { id: 'roma', name: 'Biskuit Roma', price: 110, cat: 'Makanan Ringan' },
    { id: 'aqua', name: 'Aqua', price: 60, cat: 'Minuman' },
    { id: 'tehbotol', name: 'Teh Botol', price: 100, cat: 'Minuman' },
    { id: 'pocari', name: 'Pocari Sweat', price: 180, cat: 'Minuman' },
    { id: 'coca', name: 'Coca-Cola', price: 150, cat: 'Minuman' },
    { id: 'milo', name: 'Milo', price: 220, cat: 'Minuman' },
    { id: 'indomilk', name: 'Susu Kotak', price: 150, cat: 'Minuman' }
  ];
  let PRODUCT = Object.fromEntries(PRODUCTS.map(p => [p.id, p]));

  const SIDE_QUEST = { title: 'Antar Teh Botol', desc: 'Satpam Mall minta kamu membawa Teh Botol ke pengunjung pantai yang kehausan.', item: 'tehbotol', money: 150, exp: 30 };

  const FEST_W = 960;
  const FEST_GROUND = 440;
  const HOTEL1_GROUND = 456;
  const HOTEL2_GROUND = 400;
  const FEST_DOOR_X = 0.955 * W;
  const FEST_NPC_X = { female_npc: 0.42, male_npc: 0.56 };
  const FEST_NPC_KEYS = Object.keys(FEST_NPC_X);

  const PIC_NAMES = ['fest', 'fpantai', 'beach', 'mall', 'hotel1', 'hotel2', 'stasiun'];
  const PIC_IMG = { fest: 'fest', fpantai: 'fpantai', beach: 'beach', mall: 'mall', hotel1: 'hotel1', hotel2: 'hotel2', stasiun: 'station' };
  const FP_STALLS = [{ id: 'es_kelapa_muda', at: 0.15, color: '#2fb5a0' }];
  const BEACH_NPCS = [
    { img: 'bnpc_m', x: 0.40, name: 'Pengunjung Pantai', lines: ['Pantainya cerah banget hari ini!', 'Enak juga duduk santai sambil lihat ombak.'],
      ctx: { hujan: 'Hujan begini ombaknya malah makin besar. Hati-hati, ya.', berawan: 'Langitnya mendung, tapi ombaknya tetap enak dilihat.',
             malam: 'Malam di pantai sepi, cuma suara ombak. Tenang banget.' } },
    { img: 'bnpc_f', x: 0.60, name: 'Pengunjung Pantai', lines: ['Kalau haus, es kelapa muda di festival pantai segar sekali.'],
      ctx: { hujan: 'Aku sempat mau pesan es kelapa tadi, tapi hujan turun. Kabur deh.', siang: 'Panasnya ampun. Es kelapa muda paling pas sekarang.', malam: 'Udah malam, lampu pantai bikin suasananya romantis, ya.' } }
  ];
  const MALL_NPCS = [
    { img: 'guard', x: 0.36, name: 'Satpam Mall', lines: ['Selamat datang di City Mall!', 'Jaga barang bawaanmu, ya. Di dalam lagi ramai.'],
      ctx: { hujan: 'Hujan di luar. Kalau mau nunggu reda, mall ini tempat yang aman.', malam: 'Mall buka sampai larut. Tapi jangan lupa istirahat, ya.', full: 'Tasmu kelihatannya penuh. Makan dulu biar ada ruang, ya.' } }
  ];
  const FEST_STALLS = [
    { id: 'takoyaki', at: 0.09, color: '#e0484f' },
    { id: 'es_serut', at: 0.245, color: '#2f6fd6' },
    { id: 'permen_kapas', at: 0.764, color: '#f06bb5' },
    { id: 'sosis_bakar', at: 0.918, color: '#f5a623' }
  ];
  const FEST_NPC_NAME_DEFAULT = 'Panitia Festival';
  const FEST_STATUS = { not_started: 'Belum Dimulai', in_progress: 'Sedang Berlangsung', completed: 'Selesai', claimed: 'Sudah Diklaim' };
  let FS_PRODUCTS = [], FS_PRODUCT = {}, FS_POOL = [], FS_NPC_NAME = {};
  let picLoc = null, festShop = null;
  // NPC pengelana (v85): semua NPC lokasi gambar kini berjalan-jalan,
  // berhenti dan menoleh saat pemain dekat. Logika murni di npc-life.js,
  // koordinat scene 0..960 (x = tengah sprite), sesi saja tidak disimpan.
  const WANDERERS = {
    fest_f: NpcLife.createWanderer({ id: 'fest_f', homeX: 403, minX: 348, maxX: 458, speed: 30, idleMin: 3, idleMax: 6, rng: Math.random }),
    fest_m: NpcLife.createWanderer({ id: 'fest_m', homeX: 538, minX: 483, maxX: 593, speed: 30, idleMin: 3, idleMax: 6, rng: Math.random }),
    beach_m: NpcLife.createWanderer({ id: 'beach_m', homeX: 384, minX: 309, maxX: 459, speed: 28, idleMin: 3, idleMax: 7, rng: Math.random }),
    beach_f: NpcLife.createWanderer({ id: 'beach_f', homeX: 576, minX: 501, maxX: 651, speed: 28, idleMin: 3, idleMax: 7, rng: Math.random }),
    guard: NpcLife.createWanderer({ id: 'guard', homeX: 346, minX: 291, maxX: 401, speed: 38, idleMin: 1.5, idleMax: 3.5, rng: Math.random }),
    hotel1_guest: NpcLife.createWanderer({ id: 'hotel1_guest', homeX: 336, minX: 260, maxX: 430, speed: 30, idleMin: 3, idleMax: 6, rng: Math.random }),
    hotel2_guest: NpcLife.createWanderer({ id: 'hotel2_guest', homeX: 520, minX: 440, maxX: 620, speed: 30, idleMin: 3, idleMax: 6, rng: Math.random })
  };
  const HOTEL_NPCS = {
    hotel1: { w: WANDERERS.hotel1_guest, img: 'bnpc_m', name: 'Tamu Hotel',
      lines: ['Lobinya nyaman, ya. Aku lagi nunggu teman check-in.', 'Kamar di lantai 2 pemandangannya bagus, katanya.'] },
    hotel2: { w: WANDERERS.hotel2_guest, img: 'fnpc_m', name: 'Tamu Hotel',
      lines: ['Koridor lantai 2 sepi, enak buat santai.', 'Kamu tinggal di sini juga? Kamar kita tetanggaan, dong.'] }
  };
  const ST_PASSENGERS = NpcLife.createStationPassengers([
    { id: 'naik', role: 'boarder', homeX: 620, minX: 560, maxX: 680, y: 430, minY: 415, maxY: 455, doorX: 720, doorY: 438, entranceX: 85, entranceY: 478, rng: Math.random },
    { id: 'turun', role: 'alighter', homeX: 500, minX: 460, maxX: 540, y: 430, minY: 415, maxY: 455, doorX: 720, doorY: 438, exitX: 110, exitY: 470, rng: Math.random },
    { id: 'nunggu', role: 'waiter', homeX: 470, minX: 400, maxX: 540, y: 425, minY: 405, maxY: 460, rng: Math.random }
  ]);
  const ST_PASSENGER_IMG = { naik: 'guard', turun: 'mom', nunggu: 'fnpc_f' };
  const ST_PASSENGER_LINES = {
    naik: ['Kereta ke Kota sebentar lagi datang. Jangan lewat garis kuning, ya.'],
    turun: ['Baru turun dari kereta. Peronnya ramai juga, ya.'],
    nunggu: ['Aku nunggu kereta berikutnya. Duduk dulu, ah.']
  };
  const stationTrain = Train.createTrain();
  let wasStasiun = false; // untuk mendeteksi baru masuk stasiun (kereta di-reset ke awal kedatangan)
  let stY = Train.PLATFORM_DEFAULT_Y; // kedalaman kaki pemain di peron (scene Y), sesi saja
  let stDepthVel = 0; // kecepatan gerak kedalaman di peron (scene px/detik)
  let lastTrainPhase = 'gone'; // untuk pengumuman stasiun saat fase kereta berubah
  const puffs = []; // debu kaki saat lari/mendarat {x,y,vx,vy,t,life,r}
  let puffT = 0;
  let emoteT = 0; // sisa waktu emote lambaian tangan
  const hearts = []; // partikel hati/not saat emote {x,y,t}
  const inPic = () => picLoc !== null;
  const productOf = id => PRODUCT[id] || FS_PRODUCT[id];
  const itemName = id => (productOf(id) ? productOf(id).name : id);

  const ANIM = {
    idle:     { frames: ['idle'],              fps: 1,  s: 1 / 3,    breathe: true },
    walk:     { frames: ['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7', 'w8'], fps: 8, s: 1 / 3, bob: 1 },
    run:      { frames: ['runA', 'run1'],      fps: 11, s: 1 / 3,    bob: 1.6, lean: 0.06 },
    jump:     { frames: ['jump'],              fps: 1,  s: 1 / 3 },
    fall:     { frames: ['fall'],              fps: 1,  s: 1 / 3,    lean: 0.2 },
    land:     { frames: ['crouch'],            fps: 1,  s: 0.75 / 3 },
    crouch:   { frames: ['crouch', 'crouch2'], fps: 3,  s: 0.75 / 3 },
    interact: { frames: ['interact'],          fps: 1,  s: 0.8 / 3 },
    weak:     { frames: ['weak'],              fps: 1,  s: 1 / 3,    bob: 0.6 },
    weakidle: { frames: ['weak'],              fps: 1,  s: 1 / 3,    bob: 0.6 }
  };
  const FILES = {
    idle: 'assets/idle.png', walk: 'assets/walk.png', walk2: 'assets/walk2.png', run1: 'assets/run1.png',
    jump: 'assets/jump.png', crouch: 'assets/crouch.png', crouch2: 'assets/crouch2.png',
    interact: 'assets/interact.png', npc: 'assets/npc.png',
    street: 'assets/bg-outdoor.jpg', store: 'assets/store.jpg',
    mom: 'assets/mom.png', sleep: 'assets/sleep_rot.png', room: 'assets/room.jpg', weak: 'assets/weak.png'
  };
  // Gambar produk dimuat langsung oleh <img> toko/tas, tidak perlu preload canvas.
  FILES.elev_up = 'assets/elevator-up.jpg'; FILES.elev_down = 'assets/elevator-down.jpg';
  Object.assign(FILES, {
    fest: 'assets/bg-festival.jpg', fnpc_f: 'assets/fs-npc-female.png', fnpc_m: 'assets/fs-npc-male.png',
    street_sore: 'assets/bg-outdoor-sore.jpg', street_malam: 'assets/bg-outdoor-malam.jpg',
    fest_sore: 'assets/bg-festival-sore.jpg', fest_malam: 'assets/bg-festival-malam.jpg'
  });
  Object.assign(FILES, {
    fpantai: 'assets/bg-fest-pantai.jpg', beach: 'assets/bg-pantai.jpg',
    bnpc_m: 'assets/beach-npc-male.png', bnpc_f: 'assets/beach-npc-female.png'
  });
  Object.assign(FILES, { portal_fx: 'assets/portal-effect.png' });
  Object.assign(FILES, { station: 'assets/stasiun.jpg' });
  // Satu sprite kereta saja; gerakannya dihitung sistem fisika di train.js.
  Object.assign(FILES, { strain: 'assets/stasiun-kereta/57.webp' });
  // v84: pakai aset stasiun versi bersih yang ditanam di station-assets.js
  // (bodi bawah sprite asli berlubang dan latar berbintik; perbaikan runtime
  // v83 tidak cukup bersih, dan push GitHub tidak bisa mengirim biner).
  if (typeof StationAssets !== 'undefined') {
    FILES.station = StationAssets.bg;
    FILES.strain = StationAssets.train;
  }
  Object.assign(FILES, { mall: 'assets/bg-mall.jpg', mall_sore: 'assets/bg-mall-sore.jpg', mall_malam: 'assets/bg-mall-malam.jpg', guard: 'assets/guard-npc.png', rain_m: 'assets/rain-npc-boy.png' });
  // NPC payung yang berjalan: 8 frame dari video umbrella walk (latar transparan). Dipakai saat moving.
  for (let n = 1; n <= 8; n++) FILES['rain_w' + n] = 'assets/rain-npc-walk_' + n + '.png';
  const RAIN_WALK_S = 1 / 3 * 1.027; // menyamakan tinggi NPC berjalan dengan sprite diam (768px)
  const RAIN_WALK_FPS = 1.2; // frame per unit walker.anim (walker.anim bertambah travel * 0.09)
  Object.assign(FILES, { hotel1: 'assets/bg-hotel-1.jpg', hotel2: 'assets/bg-hotel-2.jpg' });

  Object.assign(FILES, {
    b_idle: 'assets/boy/idle.png', b_walk: 'assets/boy/walk.png', b_runstop: 'assets/boy/runstop.png',
    b_run1: 'assets/boy/run1.png', b_jump: 'assets/boy/jump.png', b_fall: 'assets/boy/fall.png',
    b_crouch: 'assets/boy/crouch.png', b_interact: 'assets/boy/interact.png', b_weak: 'assets/boy/weak.png',
    b_sleep: 'assets/boy/sleep.png'
  });
  // Siklus jalan 8 frame untuk laki-laki (dari video walk cycle, latar sudah transparan).
  for (let n = 1; n <= 8; n++) FILES['b_w' + n] = 'assets/boy/walk_' + n + '.png';
  // Siklus jalan lemas (8 frame dari video weak walk cycle, latar transparan).
  for (let n = 1; n <= 8; n++) FILES['b_wk' + n] = 'assets/boy/weak_' + n + '.png';

  // Animasi lari (21 frame) dan lompat (naik/turun/mendarat) untuk laki-laki, latar transparan.
  const BOY_RUN_N = 21;
  const BOY_AIR = { jump: 8, fall: 4, land: 4 };
  for (let n = 1; n <= BOY_RUN_N; n++) FILES['b_run' + n] = 'assets/boy/run_' + String(n).padStart(2, '0') + '.png';
  Object.keys(BOY_AIR).forEach(k => {
    for (let n = 1; n <= BOY_AIR[k]; n++) FILES['b_' + k + n] = 'assets/boy/' + k + '_' + n + '.png';
  });

  // v85: perempuan punya set animasi lengkap (jalan 8f, lari grounded 8f,
  // lompat/jatuh/mendarat, jalan lemas 8f) ditanam di girl-assets.js.
  if (typeof GirlAssets !== 'undefined') {
    for (let n = 1; n <= 8; n++) {
      FILES['g_w' + n] = GirlAssets['walk_' + n];
      FILES['g_run' + n] = GirlAssets['run_' + n];
      FILES['g_wk' + n] = GirlAssets['weak_' + n];
    }
    FILES.g_jump1 = GirlAssets.jump_1_crouch;
    FILES.g_jump2 = GirlAssets.jump_2_rise;
    FILES.g_jump3 = GirlAssets.jump_3_peak;
    FILES.g_jump4 = GirlAssets.jump_4_fall;
    FILES.g_jump5 = GirlAssets.jump_5_land;
  }
  // v87: frame jalan tiap NPC dari sprite aslinya sendiri (npc-assets.js),
  // supaya NPC tidak berubah wujud jadi pemain saat berjalan (bug v86).
  const NPC_WALK_IDS = ['sakura', 'mom', 'fest_f', 'fest_m', 'beach_m', 'beach_f', 'guard'];
  if (typeof NpcAssets !== 'undefined') {
    for (const id of NPC_WALK_IDS)
      for (let n = 1; n <= 4; n++) FILES[id + '_w' + n] = NpcAssets[id + '_w' + n];
  }
  const GIRL_FRAME = { runA: 'walk', fall: 'crouch2', w1: 'walk', w2: 'walk2', w3: 'walk', w4: 'walk2',
    w5: 'walk', w6: 'walk2', w7: 'walk', w8: 'walk2' };
  const BOY_FRAME = { idle: 'b_idle', w1: 'b_w1', w2: 'b_w2', w3: 'b_w3', w4: 'b_w4', w5: 'b_w5', w6: 'b_w6',
    w7: 'b_w7', w8: 'b_w8', runA: 'b_runstop', run1: 'b_run1', jump: 'b_jump',
    fall: 'b_fall', crouch: 'b_crouch', crouch2: 'b_crouch', interact: 'b_interact', weak: 'b_weak' };
  let charSel = 'girl';
  try { if (localStorage.getItem('ourCityDays.char') === 'boy') charSel = 'boy'; } catch (e) {  }
  function charFrame(k) {
    if (charSel === 'boy') return k.startsWith('b_') ? k : (BOY_FRAME[k] || 'b_idle');
    return k.startsWith('g_') ? k : (GIRL_FRAME[k] || k);
  }
  // Animasi khusus laki-laki. byVy: frame dipilih dari kecepatan vertikal agar pas dengan fisika lompat.
  const rng = (p, n) => Array.from({ length: n }, (_, i) => p + (i + 1));
  // Frame udara (lompat/jatuh/mendarat) dibuat dari video jump cycle: kanvasnya lebih tinggi agar
  // kepala saat lompat tidak terpotong, jadi tubuhnya lebih kecil di kanvas. Faktor 1.231 mengembalikan
  // tinggi karakter di layar agar sama dengan sprite jalan (tubuh 431px dari kanvas 450px).
  const BOY_AIR_S = 1.045 / 3 * 1.231;
  const ANIM_BOY = {
    run:  { frames: rng('b_run', BOY_RUN_N), fps: 22, s: 1.045 / 3, bob: 0 },
    jump: { frames: rng('b_jump', BOY_AIR.jump), fps: 1, s: BOY_AIR_S, byVy: 'up' },
    fall: { frames: rng('b_fall', BOY_AIR.fall), fps: 1, s: BOY_AIR_S, byVy: 'down' },
    land: { frames: rng('b_land', BOY_AIR.land), fps: 28, s: BOY_AIR_S, once: true },
    // Lemas: siklus jalan pelan (ratio 1.013 menyamakan tinggi karakter dengan sprite jalan).
    weak:     { frames: rng('b_wk', 8), fps: 6, s: 1 / 3 * 1.013, bob: 0 },
    weakidle: { frames: ['b_weak'],     fps: 1, s: 1 / 3,         bob: 0.6 }
  };
  const ANIM_GIRL = typeof GirlAssets === 'undefined' ? {} : {
    // v86: pose diam tampak samping (frame passing jalan), bukan sprite sempit
    // lama yang gampang ketutup prompt sampai cuma kaki yang kelihatan.
    idle: { frames: ['g_w3'], fps: 1, s: 1 / 3, breathe: true },
    weakidle: { frames: ['g_wk3'], fps: 1, s: 1 / 3, bob: 0.6 },
    walk: { frames: rng('g_w', 8), fps: 9, s: 1 / 3, bob: 0.5 },
    // Lari grounded: satu kaki selalu menapak, tanpa fase melayang/lompat.
    run:  { frames: rng('g_run', 8), fps: 13, s: 1 / 3, bob: 0.4, lean: 0.03 },
    jump: { frames: ['g_jump2', 'g_jump3'], fps: 1, s: 1 / 3, byVy: 'up' },
    fall: { frames: ['g_jump3', 'g_jump4'], fps: 1, s: 1 / 3, byVy: 'down' },
    land: { frames: ['g_jump5'], fps: 1, s: 1 / 3, once: true },
    crouch: { frames: ['g_jump1'], fps: 1, s: 1 / 3 },
    weak: { frames: rng('g_wk', 8), fps: 6, s: 1 / 3, bob: 0.3 }
  };
  const animOf = st => (charSel === 'boy' ? ANIM_BOY[st] : ANIM_GIRL[st]) || ANIM[st] || ANIM.idle;
  function frameIdx(A) {
    const n = A.frames.length;
    if (A.byVy === 'up') { const jv = 690 * (P.jumpScale || 1); return clamp(Math.floor(clamp((P.vy + jv) / jv, 0, 0.999) * n), 0, n - 1); }
    if (A.byVy === 'down') return clamp(Math.floor(clamp(P.vy / (700 * (P.jumpScale || 1)), 0, 0.999) * n), 0, n - 1);
    if (A.once) return Math.min(P.frame, n - 1);
    return P.frame % n;
  }
  function setChar(c) {
    charSel = c;
    try { localStorage.setItem('ourCityDays.char', c); } catch (e) {  }
    markChar();
  }
  function markChar() {
    document.querySelectorAll('.char-opt').forEach(b => b.classList.toggle('on', b.dataset.char === charSel));
  }
  function showTitleMain(on) {
    $('title-main').hidden = !!on;
    $('title-char').hidden = !on;
    $('title').classList.toggle('choosing', !!on);
    if (on) markChar();
  }

  const $ = id => document.getElementById(id);
  const cv = $('world'), g = cv.getContext('2d');
  const coarse = window.matchMedia('(pointer: coarse)');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pad = n => String(n).padStart(2, '0');
  const txt = (id, v) => { const el = $(id), s = String(v); if (el.textContent !== s) el.textContent = s; };
  const rupiah = n => '¥' + n.toLocaleString('id-ID');
  let S = 1, VW = 1;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(innerWidth * dpr);
    cv.height = Math.round(innerHeight * dpr);
    S = cv.height / H;
    VW = cv.width / S;
    $('rotate').hidden = !(coarse.matches && innerHeight > innerWidth);
    document.body.classList.toggle('touch', coarse.matches);
  }
  window.addEventListener('resize', resize);
  resize();

  function applyConfig(cfg) {
    if (typeof cfg.startMoney === 'number') START_MONEY = cfg.startMoney;
    if (typeof cfg.roomPrice === 'number') ROOM_PRICE = cfg.roomPrice;
    if (cfg.questReward) {
      QUEST_REWARD = { money: Number(cfg.questReward.money) || 0, exp: Number(cfg.questReward.exp) || 0 };
    }
    if (Array.isArray(cfg.products) && cfg.products.length) {
      PRODUCTS = cfg.products.map(p => ({
        id: String(p.id),
        name: String(p.name),
        price: Math.max(0, Math.round(Number(p.price) || 0)),
        cat: p.category || 'Lainnya'
      }));
      PRODUCT = Object.fromEntries(PRODUCTS.map(p => [p.id, p]));
    }
    if (cfg.chatApi && typeof cfg.chatApi === 'object') CHAT_API = Object.assign({}, CHAT_API, cfg.chatApi);
    if (cfg.chatTraits && typeof cfg.chatTraits === 'object') CHAT_TRAITS = cfg.chatTraits;
    QUEST_LIST[1].reward = '¥' + QUEST_REWARD.money + ' · ' + QUEST_REWARD.exp + ' EXP';
  }
  function loadConfig() {
    return fetch('config.json', { cache: 'no-store' })
      .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(applyConfig)
      .catch(err => console.warn('config.json tidak dimuat, memakai nilai bawaan.', err));
  }

  const IMG = {};
  const loading = Object.entries(FILES).map(([k, src]) => new Promise(res => {
    const im = new Image();
    const done = () => res();
    const timer = setTimeout(done, 9000); // satu gambar macet tidak boleh menggagalkan boot
    im.onload = () => { IMG[k] = im; clearTimeout(timer); done(); };
    im.onerror = () => { clearTimeout(timer); done(); };
    im.src = src;
  }));

  let scene = 'title', inStore = false, shopOpen = false, bagOpen = false, fading = false;
  let bagSel = null;
  const BAG_SLOTS = 15;
  let time = 420, cam = 0, dlg = null, zoneIdx = -1, autosaveT = 0;
  let inRoom = false, sleeping = false, sleepReady = false, sleepT = 0;
  let phoneOpen = false, phonePage = 'home', phoneTimer = 0;
  const G = { level: 1, exp: 0, money: START_MONEY, hp: 100, food: 100, drink: 100, stage: 0, inv: {}, cart: {}, owned: {}, day: 1, fsDay: 0, date: null };
  let wasWeak = false, hpWarned = false, lastPeriod = '';
  const PERIOD_TOAST = {
    Pagi: 'Pagi sudah tiba. Kota mulai ramai.',
    Siang: 'Siang hari. Matahari mulai terik.',
    Sore: 'Sore hari. Lampu-lampu jalan mulai menyala.',
    Malam: 'Malam sudah tiba. Hati-hati di jalan.'
  };
  let rainLvl = 0, cloudLvl = 0;
  const P = { x: 120, y: GROUND - 90, w: 44, h: 90, vx: 0, vy: 0, face: 1, ground: true, stam: 100,
              landT: 0, jumpScale: 1, anim: 0, itT: 0, state: 'idle', frame: 0, frameT: 0, prevState: 'idle', crouch: false, exhausted: false };
  const NPC = NpcLife.createNpc(NpcLife.NPC_DEFS[0], W, time, G.day);
  const momW = NpcLife.createMomWanderer(MOM_X, { rng: Math.random });
  const RAIN_WALKERS = NpcLife.createWalkers(W);
  const req = { jump: 0, int: 0 };
  const kb = {}, tc = {};
  const petals = Array.from({ length: 26 }, () => ({ x: Math.random() * W, y: Math.random() * H, s: 20 + Math.random() * 30 }));

  const indoor = () => inStore || inRoom;
  const OUTDOOR_PICS = ['fest', 'fpantai', 'beach'];
  const outdoorScene = () => !indoor() && (!inPic() || OUTDOOR_PICS.includes(picLoc));
  const picGround = () => (picLoc === 'stasiun' ? stY : picLoc === 'hotel1' ? HOTEL1_GROUND : picLoc === 'hotel2' ? HOTEL2_GROUND : FEST_GROUND);
  const gnd = () => (inRoom ? ROOM_GROUND : inStore ? SGROUND : inPic() ? picGround() : GROUND);
  const worldW = () => (indoor() ? SW : inPic() ? FEST_W : W);
  const roomLeft = () => Math.min(0, (SW - VW) / 2);
  const roomWidth = () => Math.max(SW, VW);
  const rx = f => roomLeft() + f * roomWidth();
  const festLeft = () => Math.min(0, (FEST_W - VW) / 2);
  const festWidth = () => Math.max(FEST_W, VW);
  const fx = f => festLeft() + f * festWidth();
  const sceneX = x => festLeft() + x / 960 * festWidth(); // scene 0..960 -> layar
  const playerSceneX = () => (P.x + P.w / 2 - festLeft()) / (festWidth() / 960);

  let actx = null;
  let ambient = null;
  function ensureAmbient() {
    if (ambient) return ambient;
    ambient = { gn: null };
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const len = actx.sampleRate * 2, buf = actx.createBuffer(1, len, actx.sampleRate), d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) { last = last * 0.92 + (Math.random() * 2 - 1) * 0.08; d[i] = last * 3.2; }
      const src = actx.createBufferSource();
      src.buffer = buf; src.loop = true;
      const lp = actx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200;
      const gn = actx.createGain(); gn.gain.value = 0;
      src.connect(lp); lp.connect(gn); gn.connect(actx.destination);
      src.start();
      ambient.gn = gn;
    } catch (e) {  }
    return ambient;
  }
  function setAmbientVolume(v) {
    if (!ambient || !ambient.gn || !actx) return;
    ambient.gn.gain.setTargetAtTime(v, actx.currentTime, 0.4);
  }
  // Browsers only start audio after a user gesture, so resume the context on the first one.
  const unlockAudio = () => {
    ensureAmbient();
    if (actx && actx.state === 'suspended') actx.resume().catch(() => {});
    window.removeEventListener('pointerdown', unlockAudio);
    window.removeEventListener('keydown', unlockAudio);
  };
  window.addEventListener('pointerdown', unlockAudio);
  window.addEventListener('keydown', unlockAudio);

  function beep(kind) {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const freq = { add: 880, buy: 1320, fail: 220, quest: 660 }[kind] || 600;
      const o = actx.createOscillator(), gn = actx.createGain();
      o.frequency.value = freq;
      o.connect(gn); gn.connect(actx.destination);
      gn.gain.setValueAtTime(0.08, actx.currentTime);
      gn.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + 0.18);
      o.start(); o.stop(actx.currentTime + 0.2);
    } catch (e) {  }
  }

  const MAP = { KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r',
                ShiftLeft: 'run', ShiftRight: 'run', KeyS: 'crouch', ArrowDown: 'crouch',
                KeyW: 'up', ArrowUp: 'up' };
  const held = k => !!(kb[k] || tc[k]);

  // Emote lambaian tangan (tombol 👋 / V): karakter melompat kecil gembira,
  // hati/not melayang, NPC terdekat menoleh (ditangani saat NPC digambar).
  function wave() {
    if (scene !== 'game' || sleeping || dlg || shopOpen || phoneOpen) return;
    emoteT = 1.2;
    for (let i = 0; i < 5; i++) hearts.push({ x: P.x + P.w / 2 + (Math.random() - 0.5) * 46,
      y: P.y - 6 - Math.random() * 18, t: -i * 0.14, seed: Math.random() * 6,
      ch: ['💗', '♪', '✨', '💛', '♪'][i] });
  }

  window.addEventListener('keydown', e => {
    if (e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) { if (e.code === 'Escape' && !e.repeat) closePhone(); return; }
    if (e.code === 'Escape' && !e.repeat) {
      if (shopOpen) closeShop();
      else if (phoneOpen) closePhone();
      else if (scene === 'game') setScene('pause');
      else if (scene === 'pause') setScene('game');
      return;
    }
    if (MAP[e.code]) { kb[MAP[e.code]] = true; if (scene === 'game') e.preventDefault(); }
    if (scene !== 'game') return;
    if (e.code === 'KeyQ' && !e.repeat && !shopOpen) { toggleQuest(); return; }
    if (phoneOpen) return;
    if (e.code === 'Space') { if (!e.repeat) req.jump = 1; e.preventDefault(); }
    if (e.code === 'KeyE' && !e.repeat) req.int = 1;
    if (e.code === 'KeyB' && !e.repeat && !shopOpen) toggleBag();
    if (e.code === 'KeyV' && !e.repeat && !shopOpen) wave();
  });
  window.addEventListener('keyup', e => { if (MAP[e.code]) kb[MAP[e.code]] = false; });
  window.addEventListener('blur', () => { for (const k in kb) kb[k] = false; for (const k in tc) tc[k] = false; });

  document.querySelectorAll('[data-k]').forEach(btn => {
    const k = btn.dataset.k;
    const down = e => {
      e.preventDefault(); btn.classList.add('on');
      if (k === 'jump') req.jump = 1;
      else if (k === 'int') req.int = 1;
      else if (k === 'wave') wave();
      else tc[k] = true;
    };
    const up = () => { btn.classList.remove('on'); tc[k] = false; };
    btn.addEventListener('pointerdown', down);
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointerleave', up);
    btn.addEventListener('pointercancel', up);
  });
  $('dialog').addEventListener('pointerdown', () => { req.int = 1; });
  $('prompt').addEventListener('click', () => { const p = getPrompt(); if (p) p.run(); });

  function hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } }
  // Saat save cloud asing diterapkan via reload (mis. reset save oleh admin),
  // save lokal lama tidak boleh menimpa hasil reset saat halaman dimuat ulang.
  let suppressSave = false;
  function saveGame() {
    if (suppressSave || window.__cloudReloading) return;
    try {
      const raw = JSON.stringify({ x: P.x, inStore, inRoom, picLoc, G, time });
      localStorage.setItem(SAVE_KEY, raw);
      if (window.cloudSave) window.cloudSave(raw);
    } catch (e) {  }
  }
  function loadGame() {
    try {
      const d = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (!d) return false;
      Object.assign(G, d.G);
      if (!G.inv || typeof G.inv !== 'object' || Array.isArray(G.inv)) G.inv = {};
      if (!G.cart || typeof G.cart !== 'object' || Array.isArray(G.cart)) G.cart = {};
      // Sanitasi angka & isi tas dari save rusak/asing.
      G.money = Math.max(0, Math.floor(Number(G.money)) || 0);
      G.level = clamp(Math.floor(Number(G.level)) || 1, 1, 999);
      G.exp = Math.max(0, Math.floor(Number(G.exp)) || 0);
      for (const id of Object.keys(G.inv)) {
        const q = Math.floor(Number(G.inv[id]));
        if (!productOf(id) || !Number.isFinite(q) || q <= 0) delete G.inv[id];
        else G.inv[id] = Math.min(q, 999);
      }
      G.stage = clamp(G.stage, 0, 2);
      G.side = ['none', 'active', 'done'].includes(G.side) ? G.side : 'none';
      G.food = clamp(typeof G.food === 'number' ? G.food : 100, 0, 100);
      G.drink = clamp(typeof G.drink === 'number' ? G.drink : 100, 0, 100);
      G.hp = clamp(typeof G.hp === 'number' ? G.hp : 100, 0, 100);
      inStore = !!d.inStore; inRoom = !!d.inRoom && !inStore;
      picLoc = inStore || inRoom ? null : (PIC_NAMES.includes(d.picLoc) ? d.picLoc : (d.inFest ? 'fest' : null));
      if (!G.owned || typeof G.owned !== 'object' || Array.isArray(G.owned)) G.owned = {};
      G.fs = normFs(G.fs);
      G.date = normDate(G.date);
      G.npc = NpcLife.normalizeRelations(G.npc);
      G.day = Math.max(1, Math.floor(Number(G.day)) || 1);
      if (G.fsDay !== G.day) rotateFest(true);
      sleeping = false; sleepReady = false;
      P.x = clamp(Number(d.x) || 0, 0, worldW() - P.w);
      P.y = gnd() - P.h; P.vy = 0; P.ground = true;
      const savedTime = Number(d.time);
      time = Number.isFinite(savedTime) ? ((savedTime % 1440) + 1440) % 1440 : 420;
      G.cart = Vitals.pruneCart(G.cart, cartPriceOf);
      resetTransient();
      NpcLife.placeNpc(NPC, time, G.day, W);
      NpcLife.resetWalkers(RAIN_WALKERS);
      return true;
    } catch (e) { return false; }
  }

  // Membersihkan status sementara (dialog, chat, portal, tas) saat memuat save.
  function resetTransient() {
    lastPeriod = '';
    dlg = null; hideChoices(); $('dialog').hidden = true;
    clearTimeout(chatTimer); clearTimeout(matchTimer);
    chatBusy = false; chatOpen = false;
    $('date-match').hidden = true; $('date-match').classList.remove('show');
    portalFx = null;
    bagOpen = false; $('bag').hidden = true;
    sleepReady = false; $('sleep-ui').hidden = true;
  }

  function setScene(s) {
    if (s !== 'game' && shopOpen) closeShop();
    if (s !== 'game' && phoneOpen) closePhone(true);
    if (s !== 'game') setWeatherOpen(false);
    scene = s;
    if (s !== 'game') setAmbientVolume(0);
    $('title').hidden = s !== 'title';
    if (s === 'title') showTitleMain(false);
    $('pause').hidden = s !== 'pause';
    $('hud').hidden = s === 'title';
    $('mobile').hidden = s !== 'game';
    $('btn-cont').disabled = !hasSave();
    if (s === 'pause') saveGame();
    if (s === 'game') checkAnnouncement();
    updateStoreUI();
  }

  function toast(text) {
    const d = document.createElement('div');
    d.className = 'toast';
    d.textContent = text;
    $('toasts').appendChild(d);
    setTimeout(() => d.remove(), 3100);
  }
  function showZone(name) {
    const el = $('zone');
    el.textContent = name;
    el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  }
  function say(name, lines, cb) {
    dlg = { name, lines, i: 0, t: 0, cb };
    $('dialog').hidden = false;
    $('dl-name').textContent = name;
    $('dl-name').hidden = !name;
    $('dl-text').textContent = '';
  }
  function closeDialog() { hideChoices(); dlg = null; $('dialog').hidden = true; }
  function ask(name, lines, options) {
    dlg = { name, lines, i: 0, t: 0, options };
    $('dialog').hidden = false;
    $('dl-name').textContent = name;
    $('dl-name').hidden = !name;
    $('dl-text').textContent = '';
    hideChoices();
  }
  function hideChoices() { const box = $('choices'); box.hidden = true; box.classList.remove('armed'); box.innerHTML = ''; }
  function showChoices(options) {
    dlg.waiting = true;
    const box = $('choices');
    box.innerHTML = '';
    options.forEach(opt => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = opt.label;
      b.addEventListener('pointerdown', e => e.stopPropagation());
      b.addEventListener('click', () => {
        if (!box.classList.contains('armed')) return;
        closeDialog(); opt.run();
      });
      box.appendChild(b);
    });
    box.classList.remove('armed');
    box.hidden = false;

    setTimeout(() => { if (!box.hidden) box.classList.add('armed'); }, 700);
  }
  function addExp(n) {
    G.exp += n;
    while (G.exp >= G.level * 100) { G.exp -= G.level * 100; G.level++; toast('Level Up! Lv ' + G.level); }
  }
  function fadeTo(fn) {
    if (fading) return;
    fading = true;
    $('fade').classList.add('on');
    setTimeout(() => {
      fn();
      $('fade').classList.remove('on');
      setTimeout(() => { fading = false; }, 350);
    }, 350);
  }

  function take(id, n) {
    G.inv[id] = (G.inv[id] || 0) - n;
    if (G.inv[id] <= 0) delete G.inv[id];
  }
  function addItem(id, n) { G.inv[id] = (G.inv[id] || 0) + n; }

  const bagUsed = () => Object.values(G.inv).filter(q => q > 0).length;

  function bagFullFor(ids) {
    const fresh = new Set(ids.filter(id => !(G.inv[id] > 0)));
    return bagUsed() + fresh.size > BAG_SLOTS;
  }
  const bagFullMsg = () => 'Tas penuh (' + bagUsed() + '/' + BAG_SLOTS + ' slot). Makan atau keluarkan barang dulu.';
  const itemImg = id => PRODUCT[id] ? 'assets/products/' + id + '.png' : (FS_PRODUCT[id] ? FS_PRODUCT[id].img : '');

  function talkNPC() {
    NPC.face = (P.x + P.w / 2) < (NPC.x + 22) ? -1 : 1;
    if (G.stage >= 2) return talkSocial();
    if (G.stage === 0) {
      say('Sakura', ['Hai! Kamu anak baru di sekitar sini, ya? Aku Sakura.',
                     'Bisa tolong belikan aku Aqua dan Oreo di 24h Convenience? Setelah itu bawa ke sini ya.'],
          () => { G.stage = 1; beep('quest'); toast('Quest baru: beli Aqua dan Oreo'); });
    } else if (G.stage === 1) {
      if ((G.inv.aqua || 0) >= 1 && (G.inv.oreo || 0) >= 1) {
        say('Sakura', ['Wah, Aqua dan Oreo! Makasih ya.', 'Ini hadiah kecil untukmu.'], () => {
          take('aqua', 1); take('oreo', 1);
          G.stage = 2; G.money += QUEST_REWARD.money; addExp(QUEST_REWARD.exp);
          beep('buy'); toast('Quest selesai! +' + QUEST_REWARD.exp + ' EXP, +¥' + QUEST_REWARD.money);
        });
      } else say('Sakura', ['Aku masih menunggu Aqua dan Oreo, ya. Belilah di 24h Convenience.']);
    } else say('Sakura', ['Terima kasih sudah membantuku hari ini. Jaga dirimu!']);
  }

  const freshFs = () => ({ female_npc: { status: 'not_started', progress: {}, questId: null }, male_npc: { status: 'not_started', progress: {}, questId: null } });
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let lastQuestHtml = '';

  function normFs(raw) {
    const base = freshFs();
    if (!raw || typeof raw !== 'object') return base;
    for (const k of Object.keys(base)) {
      const s = raw[k];
      if (!s || !FEST_STATUS[s.status]) continue;
      base[k].status = s.status;
      base[k].questId = typeof s.questId === 'string' ? s.questId : null;
      const pr = s.progress && typeof s.progress === 'object' ? s.progress : {};
      for (const id in pr) base[k].progress[id] = Math.max(0, Math.round(Number(pr[id]) || 0));
    }
    return base;
  }
  function festQuestDone(key) {
    const q = questOf(key), pr = G.fs[key].progress;
    return !!q && q.requirements.every(r => (pr[r.product_id] || 0) >= r.amount);
  }
  function rewardLabel(r) {
    if (r.type === 'currency') return rupiah(r.amount);
    if (r.type === 'exp') return r.amount + ' EXP';
    if (r.type === 'item') return r.amount + '× ' + itemName(r.product_id);
    return '';
  }
  function progressText(key) {
    const q = questOf(key), pr = G.fs[key].progress;
    return 'Progres: ' + q.requirements.map(r => itemName(r.product_id) + ' ' + Math.min(r.amount, pr[r.product_id] || 0) + '/' + r.amount).join(', ') + '.';
  }

  function questProgress(id, qty) {
    for (const key of FEST_NPC_KEYS) {
      const st = G.fs[key], q = questOf(key);
      if (!q || st.status !== 'in_progress') continue;
      const r = q.requirements.find(x => x.product_id === id);
      if (!r) continue;
      st.progress[id] = Math.min(r.amount, (st.progress[id] || 0) + qty);
      if (festQuestDone(key)) {
        st.status = 'completed'; beep('quest');
        toast('Quest selesai: ' + q.name + '! Ambil hadiah dari ' + q.npc + ' atau lewat HP.');
      }
    }
  }
  function acceptFest(key) {
    const st = G.fs[key], q = questOf(key);
    if (!q || st.status !== 'not_started') return;
    st.status = 'in_progress'; st.progress = {};
    beep('quest'); toast('Quest baru: ' + q.name);
    saveGame();
  }
  function claimFest(key) {
    const st = G.fs[key], q = questOf(key);
    if (!q) return;
    if (st.status === 'claimed') return toast('Hadiah quest ini sudah diklaim.');
    if (st.status !== 'completed') return toast('Quest ini belum selesai.');
    if (bagFullFor(q.rewards.filter(r => r.type === 'item' && r.product_id).map(r => r.product_id))) {
      beep('fail'); return toast('Tas penuh. Kosongkan slot dulu untuk menerima hadiah barang.');
    }
    st.status = 'claimed';
    const got = [];
    for (const r of q.rewards) {
      if (r.type === 'currency') G.money += r.amount;
      else if (r.type === 'exp') addExp(r.amount);
      else if (r.type === 'item' && r.product_id) addItem(r.product_id, r.amount);
      else continue;
      got.push(rewardLabel(r));
    }
    beep('buy');
    toast('Hadiah diterima: ' + (got.join(', ') || '-') + '!');
    renderBag(); renderQuest(); saveGame();
  }

  function socialEnv(extra) {
    return Object.assign({
      minute: time, day: G.day, playerX: P.x + P.w / 2, worldW: W,
      weather: NpcLife.weatherAt(G.day, time), event: null, sheltered: !!NPC.sheltered, weak: isWeak()
    }, extra);
  }
  function runSocial(kind, extra) {
    const def = NpcLife.NPC_DEFS[0];
    if (kind === 'gift' && giftable(extra.giftId) < 1) return say(def.name, ['Barang itu sudah tidak ada di tasmu.']);
    const res = NpcLife.talk(def, G.npc[def.id], kind, socialEnv(extra));
    if (!res.ok) return say(def.name, res.lines);
    G.npc[def.id] = res.rel;
    if (kind === 'gift') take(extra.giftId, 1);
    if (res.tierUp) toast('Hubungan dengan ' + def.name + ' naik: ' + NpcLife.TIER_NAME[NpcLife.tierOf(res.rel.aff)]);
    saveGame();
    say(def.name, res.lines);
  }
  function askDirectionMenu() {
    const def = NpcLife.NPC_DEFS[0];
    const options = Object.keys(NpcLife.SPOTS).map(key => ({
      label: NpcLife.SPOTS[key].label,
      run: () => runSocial('askDirection', { destKey: key })
    }));
    ask(def.name, ['Mau tanya arah ke mana?'], options);
  }
  const GIFT_PAGE = 3;
  function giftMenu(page) {
    const def = NpcLife.NPC_DEFS[0];
    const ids = Object.keys(G.inv).filter(id => giftable(id) > 0).sort();
    if (!ids.length) return say(def.name, ['Kamu belum punya barang untuk diberikan.']);
    const last = Math.ceil(ids.length / GIFT_PAGE) - 1;
    const p = clamp(Math.floor(Number(page)) || 0, 0, last);
    const options = ids.slice(p * GIFT_PAGE, p * GIFT_PAGE + GIFT_PAGE)
      .map(id => ({ label: itemName(id), run: () => runSocial('gift', { giftId: id }) }));
    if (p < last) options.push({ label: 'Lainnya ›', run: () => giftMenu(p + 1) });
    options.push({ label: 'Batal', run: () => {} });
    ask(def.name, ['Pilih barang yang mau kamu kasih.'], options);
  }
  function talkSocial() {
    const def = NpcLife.NPC_DEFS[0];
    const options = [
      { label: 'Sapa', run: () => runSocial('greeting') },
      { label: 'Ngobrol santai', run: () => runSocial('smallTalk') },
      { label: 'Tanya kabarmu', run: () => runSocial('askDay') },
      { label: 'Tanya arah', run: askDirectionMenu },
      { label: 'Beri hadiah', run: giftMenu },
      { label: 'Nanti aja', run: () => {} }
    ];
    ask(def.name, ['Hai lagi! Mau ngobrol apa?'], options);
  }
  function talkFest(key) {
    const q = questOf(key), st = G.fs[key];
    if (!q) return say(FEST_NPC_NAME_DEFAULT, ['Tugas hari ini belum siap. Coba lagi nanti ya.']);
    const who = q.npc;
    if (st.status === 'not_started') {
      const reward = q.rewards.map(rewardLabel).filter(Boolean).join(' dan ');
      ask(who, ['Selamat datang di Festival Sekolah! Stand-stand di sini menjual jajanan khas festival.',
        q.name + ': ' + q.description + (reward ? ' Hadiahnya ' + reward + '.' : '')], [
        { label: 'Baik, saya terima tugasnya.', run: () => { acceptFest(key); say(who, ['Terima kasih! Selamat bersenang-senang di festival.']); } },
        { label: 'Nanti saja.', run: () => say(who, ['Baik, mampir lagi ya kalau sudah siap.']) }
      ]);
    } else if (st.status === 'in_progress') {
      say(who, ['Tugasnya masih berjalan. ' + progressText(key)]);
    } else if (st.status === 'completed') {
      say(who, ['Wah, semua syaratnya sudah lengkap! Ini hadiahmu.'], () => claimFest(key));
    } else {
      say(who, ['Terima kasih sudah ikut meramaikan festival! Nikmati harimu.']);
    }
  }

  function festQuestHtml() {
    let html = '';
    for (const key of FEST_NPC_KEYS) {
      const q = questOf(key), st = G.fs[key];
      if (!q) continue;
      const total = q.requirements.reduce((s, r) => s + r.amount, 0);
      const have = q.requirements.reduce((s, r) => s + Math.min(r.amount, st.progress[r.product_id] || 0), 0);
      const pct = total ? Math.round(have / total * 100) : 0;
      const reqs = q.requirements.map(r => {
        const n = Math.min(r.amount, st.progress[r.product_id] || 0), ok = n >= r.amount;
        return '<li class="' + (ok ? 'ok' : '') + '"><span class="chk">' + (ok ? '✓' : '') + '</span>' +
          '<span class="rn">' + esc(itemName(r.product_id)) + '</span><b>' + n + '/' + r.amount + '</b></li>';
      }).join('');
      const reward = q.rewards.map(rewardLabel).filter(Boolean).join(' · ') || '-';
      const claim = st.status === 'completed' ? '<button type="button" class="fsq-claim" data-fs-claim="' + key + '">Klaim Hadiah</button>' : '';
      html += '<article class="fsq st-' + st.status + '">' +
        '<header class="fsq-top"><div><b>' + esc(q.name) + '</b><small>Pemberi quest: ' + esc(q.npc) + '</small></div>' +
        '<span class="fsq-status">' + FEST_STATUS[st.status] + '</span></header>' +
        (q.description ? '<p class="fsq-desc">' + esc(q.description) + '</p>' : '') +
        '<ul class="fsq-req">' + reqs + '</ul>' +
        '<div class="fsq-prog"><div class="fsq-bar"><div class="fsq-fill" style="width:' + pct + '%"></div></div><span>' + pct + '%</span></div>' +
        '<div class="fsq-foot"><span class="fsq-reward">Hadiah: ' + esc(reward) + '</span>' + claim + '</div>' +
        '</article>';
    }
    if (!html) return '';
    return '<section class="fsq-wrap"><div class="fsq-title">🎪 Festival School Quest · Hari ' + G.day + '</div>' + html + '</section>';
  }

  function stallOf(id) { return FEST_STALLS.find(s => s.id === id) || { color: '#ff8fc0' }; }
  function openFestShop(id) {
    const p = FS_PRODUCT[id];
    if (!inPic() || fading || shopOpen) return;
    if (!p) { beep('fail'); return toast('Stand ini belum tersedia.'); }
    festShop = { id, qty: 1 };
    shopOpen = true;
    $('fest-shop').style.setProperty('--stall', stallOf(id).color);
    $('fs-msg').textContent = ''; $('fs-msg').className = 'fs-msg';
    $('fest-shop').hidden = false;
    $('mobile').hidden = true;
    document.body.classList.add('shop-open');
    renderFestShop();
  }
  function renderFestShop() {
    if (!festShop) return;
    const p = FS_PRODUCT[festShop.id];
    if (!p) return;
    const img = $('fs-img');
    if (img.getAttribute('src') !== p.img) img.src = p.img;
    img.alt = p.name;
    txt('fs-name', p.name);
    txt('fs-price', rupiah(p.price));
    txt('fs-n', festShop.qty);
    const total = p.price * festShop.qty;
    txt('fs-total', rupiah(total));
    txt('fs-saldo', rupiah(G.money));
    txt('fs-sisa', total > G.money ? 'Kurang ' + rupiah(total - G.money) : rupiah(G.money - total));
  }
  function changeFestQty(d) {
    if (!festShop) return;
    festShop.qty = clamp(festShop.qty + d, 1, 20);
    beep('add'); renderFestShop();
  }
  function festFeedback(kind, msg) {
    const card = $('fest-shop');
    card.classList.remove('ok', 'fail'); void card.offsetWidth; card.classList.add(kind);
    const m = $('fs-msg'); m.textContent = msg; m.className = 'fs-msg ' + kind;
  }
  function buyFest() {
    if (!festShop) return;
    const p = FS_PRODUCT[festShop.id], qty = festShop.qty, total = p.price * qty;
    if (bagFullFor([p.id])) {
      beep('fail');
      festFeedback('fail', bagFullMsg());
      return toast('Tas penuh, ' + p.name + ' tidak bisa dibeli.');
    }
    if (total > G.money) {
      beep('fail');
      festFeedback('fail', 'Saldo tidak cukup. Kurang ' + rupiah(total - G.money) + '.');
      return toast('Saldo tidak mencukupi untuk membeli ' + p.name + '.');
    }
    G.money -= total;
    addItem(p.id, qty);
    questProgress(p.id, qty);
    beep('buy');
    festFeedback('ok', 'Berhasil! ' + p.name + ' x' + qty + ' masuk tas.');
    toast('Pembelian berhasil: ' + p.name + ' x' + qty);
    renderFestShop(); renderBag(); saveGame();
  }

  function picPrompt(pc) {
    let best = null;
    const offer = (d, lim, p) => { if (d < lim && (!best || d < best.d)) best = { d, p }; };
    if (picLoc === 'fest') {
      offer(Math.abs(pc - fx(0.02)), 60, { label: 'Kembali Pulang', run: picBack });
      offer(Math.abs(pc - fx(0.98)), 60, { label: 'Festival Pantai', run: festToPantai });
      for (const s of FEST_STALLS) {
        if (!FS_PRODUCT[s.id]) continue;
        offer(Math.abs(pc - fx(s.at)), 70, { label: 'Buka ' + itemName(s.id), run: () => openFestShop(s.id) });
      }
      for (const key of FEST_NPC_KEYS) offer(Math.abs(pc - sceneX(WANDERERS[key === 'female_npc' ? 'fest_f' : 'fest_m'].x)), 90, { label: 'Bicara', run: () => talkFest(key) });
    } else if (picLoc === 'fpantai') {
      offer(Math.abs(pc - fx(0.02)), 60, { label: 'Festival Sekolah', run: pantaiToFest });
      offer(Math.abs(pc - fx(0.98)), 60, { label: 'Pantai', run: pantaiToBeach });
      for (const s of FP_STALLS) {
        if (!FS_PRODUCT[s.id]) continue;
        offer(Math.abs(pc - fx(s.at)), 70, { label: 'Beli ' + itemName(s.id), run: () => openFestShop(s.id) });
      }
    } else if (picLoc === 'beach') {
      offer(Math.abs(pc - fx(0.02)), 60, { label: 'Festival Pantai', run: beachToPantai });
      offer(Math.abs(pc - fx(0.98)), 60, { label: 'City Mall', run: beachToMall });
      BEACH_NPCS.forEach((n, i) => offer(Math.abs(pc - sceneX(WANDERERS[i === 0 ? 'beach_m' : 'beach_f'].x)), 90, { label: 'Bicara', run: () => talkBeach(i) }));
    } else if (picLoc === 'mall') {
      offer(Math.abs(pc - fx(0.02)), 60, { label: 'Pantai', run: mallToBeach });
      MALL_NPCS.forEach((n, i) => offer(Math.abs(pc - sceneX(WANDERERS.guard.x)), 90, { label: 'Bicara', run: () => talkMall(i) }));
      offer(Math.abs(pc - fx(0.5)), 70, { label: 'Masuk Hotel', run: mallToHotel });
    } else if (picLoc === 'hotel1' || picLoc === 'hotel2') {
      const hn = HOTEL_NPCS[picLoc];
      offer(Math.abs(pc - sceneX(hn.w.x)), 90, { label: 'Bicara', run: () => say(hn.name, hn.lines) });
      if (picLoc === 'hotel1') {
        offer(Math.abs(pc - fx(0.02)), 60, { label: 'Keluar Mall', run: hotelToMall });
        offer(Math.abs(pc - fx(0.98)), 60, { label: 'Lantai 2', run: hotelUp });
      } else {
        offer(Math.abs(pc - fx(0.02)), 60, { label: 'Lantai 1', run: hotelDown });
      }
    } else if (picLoc === 'stasiun') {
      for (const p of ST_PASSENGERS) {
        if (!NpcLife.stationPassengerVisible(p) || p.state !== 'waiting') continue;
        offer(Math.hypot(pc - sceneX(p.x), (stY - p.y) * 1.4), 95,
          { label: 'Bicara', run: () => say('Penumpang', ST_PASSENGER_LINES[p.id]) });
      }
    }
    return best ? best.p : null;
  }

  function goPic(loc, spawn, zone, msg) {
    closeShop();
    fadeTo(() => {
      picLoc = loc; inStore = false; inRoom = false;
      P.x = fx(spawn); P.vx = 0; P.vy = 0; P.y = picGround() - P.h; P.ground = true;
      cam = 0; zoneIdx = -1;
      if (zone) showZone(zone);
      if (msg) toast(msg);
      updateStoreUI();
    });
  }
  function enterFest() { goPic('fest', 0.0, 'Festival Sekolah', 'Selamat datang di Festival Sekolah!'); }
  function festToPantai() { goPic('fpantai', 0.0, 'Festival Pantai', 'Selamat datang di Festival Pantai!'); }
  function pantaiToFest() { goPic('fest', 0.96, 'Festival Sekolah', null); }
  function pantaiToBeach() { goPic('beach', 0.0, 'Pantai', null); }
  function beachToPantai() { goPic('fpantai', 0.96, 'Festival Pantai', null); }
  function beachToMall() { goPic('mall', 0.0, 'City Mall', null); }
  function mallToBeach() { goPic('beach', 0.96, 'Pantai', null); }
  function mallToHotel() { goPic('hotel1', 0.1, 'Hotel Lantai 1', null); }
  function hotelToMall() { goPic('mall', 0.86, 'City Mall', null); }

  let elevBusy = false;
  function elevatorTo(loc, spawn, zone, dir) {
    if (elevBusy || fading) return;
    elevBusy = true;
    $('elevator-img').src = dir === 'up' ? 'assets/elevator-up.jpg' : 'assets/elevator-down.jpg';
    $('elevator').hidden = false;
    setTimeout(() => {
      $('elevator').hidden = true;
      elevBusy = false;
      goPic(loc, spawn, zone, null);
    }, 3000);
  }
  function hotelUp() { elevatorTo('hotel2', 0.1, 'Hotel Lantai 2', 'up'); }
  function hotelDown() { elevatorTo('hotel1', 0.84, 'Hotel Lantai 1', 'down'); }
  function festToStreet() {
    closeShop();
    fadeTo(() => {
      picLoc = null;
      P.x = ENTRY_X + 80; P.vx = 0; P.vy = 0; P.y = GROUND - P.h; P.ground = true;
      zoneIdx = -1;
      updateStoreUI();
    });
  }
  function picBack() {
    if (picLoc === 'fest') festToStreet();
    else if (picLoc === 'fpantai') pantaiToFest();
    else if (picLoc === 'beach') beachToPantai();
    else if (picLoc === 'mall') mallToBeach();
    else if (picLoc === 'hotel1') hotelToMall();
    else if (picLoc === 'hotel2') hotelDown();
    else if (picLoc === 'stasiun') festToStreet();
  }
  function picBackLabel() {
    return { fest: 'Kembali Pulang', fpantai: 'Festival Sekolah', beach: 'Festival Pantai', mall: 'Pantai', hotel1: 'Keluar Mall', hotel2: 'Lantai 1', stasiun: 'Kembali Pulang' }[picLoc] || 'Keluar';
  }
  // Dialog NPC pantai dan mall mengikuti cuaca, waktu, dan kondisi tas pemain.
  function ambientLines(n) {
    const out = n.lines.slice();
    const ctx = n.ctx || {};
    const wx = NpcLife.weatherAt(G.day, time), per = Vitals.periodLabel(time).toLowerCase();
    const extra = (wx !== 'cerah' && ctx[wx]) || ctx[per] || null;
    if (extra) out.push(extra);
    if (ctx.full && bagUsed() >= BAG_SLOTS - 2) out.push(ctx.full);
    return out;
  }
  function talkBeach(i) {
    const n = BEACH_NPCS[i];
    if (i === 1 && G.side === 'active') return deliverTea(n);
    say(n.name, ambientLines(n));
  }
  function deliverTea(n) {
    if (!(G.inv[SIDE_QUEST.item] > 0)) return say(n.name, ['Haus banget dari tadi... Kalau ada teh botol, rasanya pasti enak.']);
    say(n.name, ['Wah, teh botol! Makasih banyak, kamu baik sekali.'], () => {
      take(SIDE_QUEST.item, 1);
      G.side = 'done'; G.money += SIDE_QUEST.money; addExp(SIDE_QUEST.exp);
      beep('buy');
      toast('Quest selesai: ' + SIDE_QUEST.title + '! +¥' + SIDE_QUEST.money + ', +' + SIDE_QUEST.exp + ' EXP');
      renderQuest(); saveGame();
    });
  }
  function talkMall(i) {
    const n = MALL_NPCS[i];
    if (i === 0 && G.side === 'none') {
      return ask(n.name, ['Eh, kamu anak baru di sini, ya? Aku titip satu tugas kecil.',
        'Ada pengunjung pantai yang kehausan. Bisa tolong bawakan Teh Botol dari 24h Convenience ke sana?'], [
        { label: 'Baik, saya bantu.', run: () => {
          G.side = 'active'; beep('quest'); toast('Quest baru: ' + SIDE_QUEST.title);
          renderQuest(); saveGame();
          say(n.name, ['Makasih! Dia ada di area pantai, dekat sisi kanan.']);
        } },
        { label: 'Nanti saja.', run: () => say(n.name, ['Oke, kalau sempat ya.']) }
      ]);
    }
    if (i === 0 && G.side === 'active') return say(n.name, ['Pengunjung yang kehausan ada di pantai. Jangan sampai teh botolnya kamu minum sendiri, ya.']);
    say(n.name, ambientLines(n));
  }
  function roundRectPath(x, y, w, h, r) {
    g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  function drawFestSign() {
    const x = FEST_DOOR_X, bw = 230, bh = 58, top = GROUND - 205, bx = x - bw / 2;
    g.save();
    g.fillStyle = '#8a5a3a';
    g.fillRect(bx + 14, top + bh - 4, 9, GROUND - top - bh + 4);
    g.fillRect(bx + bw - 23, top + bh - 4, 9, GROUND - top - bh + 4);
    g.beginPath(); roundRectPath(bx, top, bw, bh, 14);
    const grd = g.createLinearGradient(0, top, 0, top + bh);
    grd.addColorStop(0, '#ff9fd0'); grd.addColorStop(1, '#ff6fb1');
    g.fillStyle = grd; g.fill();
    g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke();
    g.fillStyle = '#fff'; g.font = '800 22px system-ui, -apple-system, "Segoe UI", sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('Festival Sekolah ›', x, top + bh / 2 + 1);
    g.restore();
  }

  function applyFestProducts(cfg) {
    const list = cfg && cfg.festival_school && Array.isArray(cfg.festival_school.products) ? cfg.festival_school.products : [];
    FS_PRODUCTS = list.map(p => ({
      id: String(p.id), name: String(p.name), price: Math.max(0, Math.round(Number(p.price) || 0)),
      cat: p.category || 'Makanan', img: 'assets/products/fs/' + p.image
    }));
    FS_PRODUCT = Object.fromEntries(FS_PRODUCTS.map(p => [p.id, p]));
  }
  function applyFestQuests(cfg) {
    const src = (cfg && cfg.festival_school_quests) || {};
    FS_NPC_NAME = {};
    for (const key of FEST_NPC_KEYS) FS_NPC_NAME[key] = String((src[key] && src[key].npc_name) || FEST_NPC_NAME_DEFAULT);
    FS_POOL = (Array.isArray(src.daily_pool) ? src.daily_pool : []).map(q => ({
      id: String(q.quest_id), name: String(q.name || 'Quest'), description: String(q.description || ''),
      requirements: (q.requirements || []).map(r => ({ product_id: String(r.product_id), amount: Math.max(1, Math.round(Number(r.amount) || 1)) })),
      rewards: (q.rewards || []).map(r => ({ type: String(r.type), amount: Number(r.amount) || 0, product_id: r.product_id ? String(r.product_id) : null }))
    })).filter(q => q.requirements.length);
  }

  function mulberry32(a) {
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function questOf(key) {
    const st = G.fs && G.fs[key];
    const q = st && st.questId ? FS_POOL.find(x => x.id === st.questId) : null;
    return q ? Object.assign({}, q, { npc: FS_NPC_NAME[key] || FEST_NPC_NAME_DEFAULT }) : null;
  }

  function rotateFest(silent) {
    if (!FS_POOL.length) return;
    const prevIds = FEST_NPC_KEYS.map(k => G.fs[k].questId).filter(Boolean);
    const used = new Set();
    for (const key of FEST_NPC_KEYS) if (G.fs[key].status === 'completed' && questOf(key)) used.add(G.fs[key].questId);
    let expired = false;
    for (const key of FEST_NPC_KEYS) {
      const st = G.fs[key];
      if (st.status === 'completed' && questOf(key)) continue;
      let cands = FS_POOL.filter(q => !used.has(q.id) && !prevIds.includes(q.id));
      if (!cands.length) cands = FS_POOL.filter(q => !used.has(q.id));
      if (!cands.length) cands = FS_POOL;
      const rng = mulberry32(G.day * 7919 + (key === 'male_npc' ? 104729 : 0));
      const pick = cands[Math.floor(rng() * cands.length)];
      if (st.status === 'in_progress') expired = true;
      used.add(pick.id);
      st.questId = pick.id; st.status = 'not_started'; st.progress = {};
    }
    G.fsDay = G.day;
    if (!silent) {
      if (expired) toast('Quest kemarin belum selesai dan sudah berakhir.');
      toast('Hari ke-' + G.day + ': quest festival baru sudah tersedia!');
    }
  }
  function loadFestival() {
    const get = f => fetch(f, { cache: 'no-store' }).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
    return Promise.all([
      get('festival-products.json').then(applyFestProducts).catch(err => console.warn('festival-products.json tidak dimuat.', err)),
      get('festival-quests.json').then(applyFestQuests).catch(err => console.warn('festival-quests.json tidak dimuat.', err))
    ]);
  }

  $('phone-quest-list').addEventListener('click', e => {
    const b = e.target.closest('[data-fs-claim]');
    if (b) claimFest(b.dataset.fsClaim);
  });
  $('fs-inc').addEventListener('click', () => changeFestQty(1));
  $('fs-dec').addEventListener('click', () => changeFestQty(-1));
  $('fs-buy').addEventListener('click', buyFest);
  $('fs-back').addEventListener('click', closeShop);

  function talkMom() {
    NPC.face = 1;
    if (!G.owned.room) ask('Bu Hana', ['Selamat datang di Gedung Sakura! Kamu pasti penghuni baru di sekitar sini, ya?',
      'Aku punya satu kamar kosong yang nyaman, lengkap dengan kasur dan meja belajar. Mau lihat-lihat?'], menuOptions());
    else ask('Bu Hana', ['Halo lagi! Kamarmu masih rapi kok. Mau masuk ke sana?'], [
      { label: 'Iya, saya masuk dulu.', run: enterBuilding },
      { label: 'Nanti saja.', run: () => say('Bu Hana', ['Baik, jaga dirimu ya!']) }
    ]);
  }
  function menuOptions() {
    return [
      { label: 'Saya ingin membeli kamar.', run: buyRoomFlow },
      { label: 'Berapa harga kamarnya?', run: priceFlow },
      { label: 'Nanti saja.', run: () => say('Bu Hana', ['Baik, kapan-kapan saja ya. Hati-hati di jalan!']) }
    ];
  }
  function priceFlow() {
    ask('Bu Hana', ['Harganya ¥' + ROOM_PRICE + ', sekali bayar.',
      'Itu sudah termasuk akses gedung dan kamar ini selamanya. Bagaimana?'], menuOptions());
  }
  function buyRoomFlow() {
    if (G.owned.room) return say('Bu Hana', ['Kamu sudah punya kamar di sini kok. Silakan masuk kapan saja.']);
    ask('Bu Hana', ['Baik! Harga kamarnya ¥' + ROOM_PRICE + ', sekali bayar dan milikmu selamanya.',
      'Mau langsung dibayar sekarang?'], [
      { label: 'Ya, saya bayar.', run: payRoom },
      { label: 'Tunggu dulu.', run: () => say('Bu Hana', ['Tentu, pikirkan dulu ya.']) }
    ]);
  }
  function payRoom() {
    if (G.owned.room) return say('Bu Hana', ['Kamarmu sudah lunas, tidak ada biaya lagi.']);
    if (G.money < ROOM_PRICE) {
      beep('fail');
      toast('Uangmu belum mencukupi (¥' + ROOM_PRICE + ').');
      return say('Bu Hana', ['Hmm, uangmu sepertinya belum cukup. Kumpulkan dulu ya.']);
    }
    G.money -= ROOM_PRICE;
    G.owned.room = true;
    beep('buy');
    toast('Kamar berhasil dibeli! Pintu gedung sekarang bisa dimasuki.');
    saveGame();
    say('Bu Hana', ['Terima kasih! Kamarmu sudah siap. Ini kuncinya, selamat menempati ya.']);
  }
  function enterBuilding() {
    if (!G.owned.room) {
      beep('fail');
      return toast('Kamu harus membeli kamar terlebih dahulu.');
    }
    fadeTo(() => {
      inRoom = true; inStore = false;
      P.x = rx(0.4); P.vx = 0; P.vy = 0; P.y = ROOM_GROUND - P.h; P.ground = true;
      cam = 0; zoneIdx = -1;
      showZone('Gedung Sakura');
      updateStoreUI();
    });
  }
  function exitRoom() {
    fadeTo(() => {
      inRoom = false;
      P.x = ENTRY_X - 60; P.vx = 0; P.vy = 0; P.y = GROUND - P.h; P.ground = true;
      zoneIdx = -1;
      updateStoreUI();
    });
  }
  function startSleep() {
    fadeTo(() => {
      sleeping = true; sleepReady = false; sleepT = 0;
      P.vx = 0; P.vy = 0;
      $('sleep-ui').hidden = false;
    });
  }
  function wakeUp() {
    fadeTo(() => {
      sleeping = false; sleepReady = false;
      $('sleep-ui').hidden = true;
      P.x = rx(0.4); P.vx = 0; P.vy = 0; P.y = ROOM_GROUND - P.h; P.ground = true;
      P.stam = 100; P.exhausted = false;
      const hungry = isWeak();
      G.hp = clamp(G.hp + Vitals.wakeRecovery(G.food, G.drink), 0, 100);
      time = 6 * 60 + 30;
      G.day++; rotateFest(false);
      dateMorning();
      toast(hungry
        ? 'Kamu bangun dengan perut kosong. Segera makan atau minum.'
        : 'Selamat pagi! Kamu sudah bangun dan merasa segar.');
      saveGame();
    });
  }

  function enterStore() {
    fadeTo(() => {
      inStore = true;
      P.x = 360; P.vx = 0; P.vy = 0; P.y = SGROUND - P.h; P.ground = true;
      cam = 0; zoneIdx = -1;
      showZone('24h Convenience');
      toast('Selamat datang di 24h Convenience!');
      updateStoreUI();
    });
  }
  function exitStore() {
    closeShop();
    fadeTo(() => {
      inStore = false;
      P.x = STORE_DOOR_X - 40; P.vx = 0; P.vy = 0; P.y = GROUND - P.h; P.ground = true;
      zoneIdx = -1;
      updateStoreUI();
    });
  }
  function updateStoreUI() {
    $('btn-exit').hidden = !((indoor() || inPic()) && scene === 'game');
    $('btn-exit').textContent = inRoom ? 'Keluar Gedung' : inPic() ? picBackLabel() : 'Keluar Toko';
  }

  function openShop() {
    if (!inStore || fading) return;
    shopOpen = true;
    $('shop').classList.add('open');
    $('mobile').hidden = true;
    document.body.classList.add('shop-open');
    renderShop();
  }
  function closeShop() {
    shopOpen = false;
    festShop = null; $('fest-shop').hidden = true;
    $('shop').classList.remove('open');
    $('mobile').hidden = scene !== 'game';
    document.body.classList.remove('shop-open');
    saveGame();
  }
  const cartPriceOf = id => (PRODUCT[id] ? PRODUCT[id].price : null);
  function cartTotal() {
    return Object.entries(G.cart).reduce((s, [id, q]) => s + (cartPriceOf(id) || 0) * q, 0);
  }
  function changeCart(id, delta) {
    const q = clamp((G.cart[id] || 0) + delta, 0, 99);
    if (q === 0) delete G.cart[id]; else G.cart[id] = q;
    beep('add');
    renderShop();
  }
  function renderShop() {
    const list = $('shop-list');
    let html = '';
    for (const cat of [...new Set(PRODUCTS.map(p => p.cat))]) {
      html += '<h3 class="cat">' + esc(cat) + '</h3>';
      for (const p of PRODUCTS.filter(x => x.cat === cat)) {
        const q = G.cart[p.id] || 0;
        html += '<div class="item' + (q ? ' picked' : '') + '">' +
          '<img src="assets/products/' + esc(p.id) + '.png" alt="' + esc(p.name) + '">' +
          '<div class="meta"><b>' + esc(p.name) + '</b><span>' + rupiah(p.price) + '</span></div>' +
          '<div class="qty"><button data-act="dec" data-id="' + esc(p.id) + '" aria-label="Kurangi">−</button>' +
          '<span class="n">' + q + '</span>' +
          '<button data-act="inc" data-id="' + esc(p.id) + '" aria-label="Tambah">+</button></div></div>';
      }
    }
    list.innerHTML = html;
    const total = cartTotal();
    txt('shop-saldo', rupiah(G.money));
    txt('shop-total', rupiah(total));
    txt('shop-sisa', total > G.money ? 'Kurang ' + rupiah(total - G.money) : rupiah(G.money - total));
    $('shop-pay').disabled = total === 0 || total > G.money || bagFullFor(Object.keys(G.cart).filter(id => G.cart[id] > 0));
    $('shop-clear').disabled = total === 0;
  }
  function pay() {
    const total = cartTotal();
    if (total === 0) { beep('fail'); return toast('Keranjang masih kosong.'); }
    if (total > G.money) { beep('fail'); return toast('Saldo tidak cukup untuk pembelian ini.'); }
    if (bagFullFor(Object.keys(G.cart).filter(id => G.cart[id] > 0))) { beep('fail'); return toast(bagFullMsg()); }
    G.money -= total;
    for (const [id, q] of Object.entries(G.cart)) { addItem(id, q); questProgress(id, q); }
    G.cart = {};
    beep('buy');
    toast('Pembelian berhasil! Barang masuk tas.');
    renderShop(); renderBag(); saveGame();
  }

  const PORTAL_MS = 900, PORTAL_ANCHOR = 0.88;
  const PORTAL_DESTS = [
    { id: 'street', name: 'Kembali Pulang', tag: 'Jalan depan gedung', base: 'street' },
    { id: 'fest', name: 'Festival Sekolah', tag: 'Tempat festival sekolah', base: 'fest' },
    { id: 'fpantai', name: 'Festival Pantai', tag: 'Stand es kelapa muda', base: 'fpantai' },
    { id: 'beach', name: 'Pantai', tag: 'Pantai dengan pengunjung', base: 'beach' },
    { id: 'mall', name: 'City Mall', tag: 'Depan City Mall', base: 'mall' },
    { id: 'stasiun', name: 'Stasiun Kota', tag: 'Peron 1 stasiun', base: 'station' }
  ];
  let portalFx = null;
  const portalBusy = () => !!portalFx && performance.now() - portalFx.t < PORTAL_MS;
  function startPortalFx() { portalFx = { x: P.x + P.w / 2, y: P.y + P.h, t: performance.now() }; }
  function drawPortalFx() {
    const im = IMG.portal_fx;
    if (!portalFx || !im) return;
    const k = (performance.now() - portalFx.t) / PORTAL_MS;
    if (k >= 1) { portalFx = null; return; }
    const a = k < 0.2 ? k / 0.2 : k > 0.7 ? (1 - k) / 0.3 : 1;
    const dh = 300, dw = dh * im.naturalWidth / im.naturalHeight;
    g.save();
    g.globalAlpha = a;
    g.drawImage(im, portalFx.x - dw / 2, portalFx.y - dh * PORTAL_ANCHOR, dw, dh);
    g.restore();
  }

  function portalPlace(dest) {
    const street = dest === 'street', d = PORTAL_DESTS.find(x => x.id === dest);
    picLoc = street ? null : dest;
    if (dest === 'stasiun') stY = Train.PLATFORM_DEFAULT_Y;
    inStore = false; inRoom = false;
    P.x = street ? ENTRY_X + 80 : fx(0.5) - P.w / 2;
    P.vx = 0; P.vy = 0; P.y = (street ? GROUND : picGround()) - P.h; P.ground = true;
    cam = 0; zoneIdx = -1;
    if (!street) showZone(d.name);
    updateStoreUI();
  }
  function portalTo(dest) {
    if (portalBusy() || fading || sleeping || dlg || shopOpen) return;
    if (indoor()) { beep('fail'); return toast('Portal hanya bisa dipakai di luar ruangan.'); }
    if ((picLoc || 'street') === dest) return toast('Kamu sudah di sini.');
    closePhone();
    startPortalFx();
    fadeTo(() => { portalPlace(dest); startPortalFx(); });
  }
  function renderPortal() {
    const cur = picLoc || 'street', per = scenePeriod();
    $('portal-list').innerHTML = PORTAL_DESTS.map(d => {
      // Thumbnail portal pakai file biasa, bukan data URI stasiun 200KB.
      const src = d.base === 'station' ? 'assets/stasiun.jpg'
        : FILES[per === 'day' ? d.base : d.base + '_' + per] || FILES[d.base];
      const here = d.id === cur;
      return '<button class="portal-card" type="button" data-dest="' + d.id + '"' + (here ? ' disabled' : '') +
        ' style="--bg:url(&quot;' + src + '&quot;)"><span class="portal-name">' + d.name + '</span>' +
        '<span class="portal-tag">' + (here ? 'Kamu di sini' : d.tag) + '</span></button>';
    }).join('');
  }

  function openPhone(page) {
    page = page || phonePage || 'home';
    if (phoneOpen) return showPhonePage(page);
    if (scene !== 'game' || fading || sleeping || dlg || shopOpen) return;
    if (bagOpen) toggleBag();
    phoneOpen = true;
    for (const k in kb) kb[k] = false;
    for (const k in tc) tc[k] = false;
    req.jump = 0; req.int = 0;
    clearTimeout(phoneTimer);
    const el = $('phone');
    el.hidden = false;
    $('mobile').hidden = true;
    refreshPhoneInfo();
    showPhonePage(page);
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('show')));
  }
  function closePhone(immediate) {
    if (!phoneOpen) return;
    phoneOpen = false;
    const el = $('phone');
    el.classList.remove('show');
    clearTimeout(phoneTimer);
    if (immediate) el.hidden = true;
    else phoneTimer = setTimeout(() => { el.hidden = true; }, 300);
    $('mobile').hidden = scene !== 'game' || shopOpen;
  }

  function refreshPhoneInfo() {
    const d = new Date();
    txt('phone-day', d.toLocaleDateString('id-ID', { weekday: 'long' }));
    txt('phone-date', d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long' }));
    txt('phone-year', d.getFullYear());
    txt('phone-gameday', 'Hari ke-' + G.day + ' di kota');
    txt('phone-clock', pad(Math.floor(time / 60)) + ':' + pad(Math.floor(time % 60)));
    txt('phone-money', rupiah(G.money));
  }
  function showPhonePage(name) {
    if (name === 'admin' && !adminState.isAdmin && adminState.ready) name = 'home';
    phonePage = name;
    const pages = { home: 'phone-home', quest: 'phone-quest', chat: 'phone-chat', portal: 'phone-portal', date: 'phone-search', admin: 'phone-admin', rank: 'phone-rank', reward: 'phone-reward' };
    for (const k in pages) $(pages[k]).hidden = k !== name;
    const cur = $(pages[name]);
    cur.classList.remove('page-in'); void cur.offsetWidth; cur.classList.add('page-in');
    if (name === 'quest') renderQuest();
    if (name === 'portal') renderPortal();
    if (name === 'chat') renderChat();
    if (name === 'date') renderDate(false);
    if (name === 'admin') { setAdminTab('pengguna'); renderAdmin(true); }
    if (name === 'rank') renderLeaderboard();
    if (name === 'reward') refreshReward();
  }

  // --- Backend (v91) -------------------------------------------------------
  // Endpoint /api/* butuh env key di server; sebelum Clara memasangnya server
  // menjawab 503 backend_not_configured dan semua fitur di bawah fallback
  // dengan anggun: panel admin memakai jalur Firestore langsung yang lama,
  // fitur pemain menampilkan catatan "belum aktif". Tanpa polling berulang.
  const BACKEND_OFF_MSG = 'Fitur ini aktif setelah backend dinyalakan admin.';
  const PanelLogic = window.AdminPanelLogic || null;
  const isBackendOff = err => PanelLogic ? PanelLogic.isBackendOffError(err)
    : !!err && (err.status === 503 || err.status === 0 ||
      err.code === 'backend_not_configured' || err.code === 'network_error' ||
      err.code === 'backend_unavailable');
  const errMsg = (err, fallback) => (err && err.message) ? err.message : fallback;
  const num0 = v => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? n : 0; };
  async function backendCall(method, path, body, opts) {
    if (typeof window.backendApi !== 'function') {
      const err = new Error(BACKEND_OFF_MSG);
      err.status = 0; err.code = 'backend_unavailable';
      throw err;
    }
    const res = await window.backendApi(method, path, body, opts);
    return res ? res.data : null;
  }
  // Terapkan saldo dari server ke game + HUD + save lokal/cloud (pola yang
  // sama dengan penyesuaian saldo sendiri di panel admin sejak v90).
  function applyServerMoney(money) {
    if (!Number.isFinite(Number(money))) return false;
    G.money = Math.max(0, Math.floor(Number(money)));
    refreshPhoneInfo();
    txt('reward-money', rupiah(G.money));
    saveGame();
    return true;
  }
  // Dorong save lokal ke cloud dulu (best-effort, maks ~3 dtk) supaya server
  // menghitung redeem/hadiah dari saldo terbaru, bukan salinan lama.
  async function flushCloudSave() {
    saveGame();
    if (typeof window.cloudSaveFlush !== 'function') return;
    try {
      await Promise.race([window.cloudSaveFlush(),
        new Promise(r => setTimeout(r, 3000))]);
    } catch (e) { }
  }
  function fmtWhen(at) {
    const t = typeof at === 'number' ? at : Date.parse(at);
    if (!Number.isFinite(t) || t <= 0) return '';
    return new Date(t).toLocaleString('id-ID',
      { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  }

  // --- Panel admin (hanya muncul untuk akun admin, lihat firebase.js) ---
  let adminState = { isAdmin: false, email: '', name: '', uid: null };
  let adminUsers = [];
  let adminLoading = false;
  let adminGen = 0; // generasi muat: hasil lama tidak menimpa yang baru
  // 'checking' | 'backend' | 'direct' | 'error' | 'login-needed' (v94:
  // banner tidak boleh macet di checking setelah fetch selesai/gagal)
  let adminMode = 'checking';
  let adminModeMsg = '';
  let adminStats = null;
  let adminCodes = null;
  let adminTab = 'pengguna';
  // Tab panel admin: satu bagian per tab supaya Statistik/Pengumuman/
  // Redeem/Log tidak terkubur di bawah daftar pengguna.
  function setAdminTab(name) {
    adminTab = name;
    document.querySelectorAll('[data-admin-tab]').forEach(b => {
      const on = b.dataset.adminTab === name;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    document.querySelectorAll('[data-admin-pane]').forEach(p => {
      p.hidden = p.dataset.adminPane !== name;
    });
    const sc = $('admin-scroll');
    if (sc) sc.scrollTop = 0;
  }
  function applyAdminState(state) {
    const prev = adminState;
    adminState = state || adminState;
    $('app-admin').hidden = !adminState.isAdmin;
    txt('admin-email', adminState.email || '-');
    if (adminState.ready) checkAnnouncement();
    // Panel sedang terbuka dan identitas auth berubah (login selesai /
    // ganti akun): muat ulang sendiri, tanpa tutup-buka panel. Bila
    // ternyata bukan admin, renderAdmin menampilkan login-needed —
    // panel tidak ditendang ke home di tengah jalan.
    const panelOpen = phoneOpen && phonePage === 'admin';
    const reload = PanelLogic
      ? PanelLogic.shouldReloadOnAuthChange(prev, adminState, panelOpen)
      : (panelOpen && adminState.isAdmin && prev.uid !== adminState.uid);
    if (reload) renderAdmin(true);
    else if (panelOpen && adminState.ready && !adminState.isAdmin &&
             (prev.isAdmin || prev.uid !== adminState.uid)) renderAdmin(true);
  }
  window.addEventListener('admin-state', e => applyAdminState(e.detail));
  if (window.adminState) applyAdminState(window.adminState);

  const normAdminUser = u => ({
    uid: String((u && u.uid) || ''),
    name: String((u && u.name) || ''),
    email: String((u && u.email) || ''),
    level: Math.max(1, num0(u && u.level) || 1),
    money: Math.max(0, num0(u && u.money)),
    banned: !!(u && u.banned),
    hasGoogle: !!((u && u.hasGoogle) || (u && u.email)),
    updatedAt: num0(u && u.updatedAt)
  });

  function setAdminMode(mode, msg) {
    adminMode = mode;
    adminModeMsg = msg || '';
    renderAdminMode();
  }
  function renderAdminMode() {
    const el = $('admin-mode');
    el.hidden = false; // banner status selalu terlihat tanpa scroll
    el.classList.toggle('is-backend', adminMode === 'backend');
    el.classList.toggle('is-direct', adminMode === 'direct');
    el.classList.toggle('is-error', adminMode === 'error' || adminMode === 'login-needed');
    el.classList.toggle('is-checking', adminMode === 'checking');
    if (adminModeMsg) {
      el.textContent = adminModeMsg;
    } else if (adminMode === 'direct') {
      el.textContent = 'Mode langsung (backend belum aktif) — daftar & saldo lewat Firestore. Statistik, pengumuman, kode redeem, ban, dan reset save butuh backend.';
    } else if (adminMode === 'backend') {
      el.textContent = 'Terhubung ke backend ✓';
    } else if (adminMode === 'login-needed') {
      el.textContent = 'Silakan login Google sebagai admin dulu, lalu buka panel ini lagi.';
    } else if (adminMode === 'error') {
      el.textContent = 'Gagal memuat data admin. Tap Muat ulang untuk coba lagi.';
    } else {
      el.textContent = 'Memeriksa koneksi backend…';
    }
    // Kontrol khusus backend hanya aktif saat benar-benar terhubung.
    const off = adminMode !== 'backend';
    for (const id of ['ann-text', 'ann-post', 'ann-clear', 'code-new',
      'code-amount', 'code-max', 'code-create']) $(id).disabled = off;
  }

  const AUDIT_LABEL = {
    balance: 'Ubah saldo', ban: 'Blokir', unban: 'Buka blokir',
    reset_save: 'Reset save', announcement: 'Pengumuman',
    redeem_code_create: 'Buat kode', redeem: 'Redeem',
    daily_reward: 'Hadiah harian'
  };
  function renderAdminExtras() {
    renderAdminMode();
    const statsBox = $('admin-stats-body');
    const auditBox = $('admin-audit');
    if (adminMode !== 'backend') {
      statsBox.innerHTML = '<div class="admin-note">Statistik aktif setelah backend terhubung.</div>';
      auditBox.innerHTML = '<div class="admin-note">Log aktivitas aktif setelah backend terhubung.</div>';
      $('code-list').innerHTML = '<div class="admin-note">Kode redeem aktif setelah backend terhubung.</div>';
      return;
    }
    if (adminStats === false) {
      statsBox.innerHTML = '<div class="admin-note">Statistik tidak tersedia saat ini.</div>';
      auditBox.innerHTML = '<div class="admin-note">Log aktivitas tidak tersedia saat ini.</div>';
    } else if (adminStats) {
      const tile = (label, val) => '<div class="stat-tile"><b>' + esc(val) +
        '</b><span>' + esc(label) + '</span></div>';
      statsBox.innerHTML = '<div class="stat-grid">' +
        tile('Total pengguna', num0(adminStats.totalUsers).toLocaleString('id-ID')) +
        tile('Aktif 7 hari', num0(adminStats.active7d).toLocaleString('id-ID')) +
        tile('Pengguna baru 7 hari', num0(adminStats.newUsers7d).toLocaleString('id-ID')) +
        tile('Total saldo beredar', rupiah(Math.max(0, num0(adminStats.totalBalance)))) +
        '</div>';
      const audit = Array.isArray(adminStats.audit) ? adminStats.audit.slice(0, 15) : [];
      auditBox.innerHTML = audit.length ? audit.map(a => {
        const bits = [AUDIT_LABEL[a.type] || String(a.type || 'aktivitas')];
        if (a.targetUid) bits.push('→ ' + String(a.targetUid).slice(0, 8));
        if (Number.isFinite(Number(a.delta)) && a.delta !== null && a.delta !== undefined)
          bits.push((Number(a.delta) > 0 ? '+' : '') + rupiah(num0(a.delta)));
        if (a.before !== undefined && a.after !== undefined &&
            a.before !== null && a.after !== null)
          bits.push(rupiah(Math.max(0, num0(a.before))) + ' → ' + rupiah(Math.max(0, num0(a.after))));
        const sub = [a.adminEmail, a.reason, fmtWhen(a.at)].filter(Boolean).join(' · ');
        return '<div class="audit-row"><div>' + esc(bits.join(' ')) + '</div>' +
          (sub ? '<small>' + esc(sub) + '</small>' : '') + '</div>';
      }).join('') : '<div class="admin-note">Belum ada log aktivitas.</div>';
    }
    if (adminCodes === false) {
      $('code-list').innerHTML = '<div class="admin-note">Daftar kode tidak tersedia saat ini.</div>';
    } else if (adminCodes) {
      $('code-list').innerHTML = adminCodes.length ? adminCodes.map(c =>
        '<div class="code-row"><b>' + esc(c.code || '-') + '</b>' +
        '<span>' + rupiah(Math.max(0, num0(c.amount))) + '</span>' +
        '<span>terpakai ' + num0(c.used) + '/' + num0(c.maxUses) + '</span>' +
        (c.expiresAt ? '<span>s.d. ' + esc(fmtWhen(c.expiresAt)) + '</span>' : '') +
        '</div>').join('')
        : '<div class="admin-note">Belum ada kode redeem.</div>';
    }
  }

  // Statistik + kode + pengumuman aktif; kegagalan di sini tidak boleh
  // menggagalkan daftar pengguna (mis. endpoint belum siap).
  async function loadAdminExtras() {
    const jobs = [
      backendCall('GET', '/api/admin/stats').then(d => { adminStats = d; })
        .catch(() => { if (!adminStats) adminStats = false; }),
      backendCall('GET', '/api/admin/redeem-codes')
        .then(d => { adminCodes = (d && Array.isArray(d.codes)) ? d.codes : []; })
        .catch(() => { if (!adminCodes) adminCodes = false; }),
      backendCall('GET', '/api/announcement', undefined, { auth: false })
        .then(d => {
          const ann = d && d.announcement;
          const box = $('ann-text');
          if (document.activeElement !== box) box.value = ann && ann.text ? ann.text : '';
          txt('ann-status', ann && ann.text
            ? 'Pengumuman aktif sejak ' + fmtWhen(ann.at) + '.'
            : 'Tidak ada pengumuman aktif.');
        }).catch(() => { })
    ];
    await Promise.all(jobs);
    renderAdminExtras();
  }

  function renderAdminList() {
    const list = $('admin-list');
    const users = AdminLogic.filterUsers(adminUsers, $('admin-search').value);
    if (!users.length) {
      list.innerHTML = '<div class="admin-msg">' +
        (adminUsers.length ? 'Tidak ada user yang cocok dengan pencarian.' : 'Belum ada user di cloud.') + '</div>';
      return;
    }
    const direct = adminMode === 'direct';
    list.innerHTML = users.map(u => {
      const name = AdminLogic.displayName(u);
      const sub = [u.email, 'Lv ' + u.level, 'UID ' + u.uid.slice(0, 8),
        u.uid === adminState.uid ? 'kamu (admin)' : ''].filter(Boolean).join(' · ');
      return '<div class="admin-user" data-uid="' + esc(u.uid) + '">' +
        '<div class="au-top"><span class="au-name">' + esc(name) +
        (u.banned ? ' <span class="au-banned">DIBLOKIR</span>' : '') + '</span>' +
        '<span class="au-money">' + rupiah(u.money) + '</span></div>' +
        '<div class="au-sub">' + esc(sub) + '</div>' +
        '<div class="au-row">' +
        '<input class="au-amt" type="number" inputmode="numeric" min="1" step="1" value="1000" aria-label="Jumlah saldo">' +
        '<button class="au-btn au-add" type="button" data-dir="1">+ Tambah</button>' +
        '<button class="au-btn au-sub-btn" type="button" data-dir="-1">− Kurang</button>' +
        '</div>' +
        '<div class="au-row au-row2">' +
        '<button class="au-btn2 au-ban" type="button" data-act="ban"' +
        (direct ? ' disabled title="Butuh backend"' : '') + '>' +
        (u.banned ? 'Buka Blokir' : 'Blokir') + '</button>' +
        '<button class="au-btn2 au-reset" type="button" data-act="reset"' +
        (direct ? ' disabled title="Butuh backend"' : '') + '>Reset Save</button>' +
        '</div></div>';
    }).join('') + (direct
      ? '<div class="admin-note">Blokir &amp; reset save butuh backend — aktif setelah backend dinyalakan admin.</div>'
      : '');
  }

  // Kartu admin sendiri tidak boleh tampil "User <uid>": lengkapi nama/
  // email kosong dari sesi Google yang sedang login.
  function patchSelfIdentity(users) {
    return (users || []).map(u => u.uid === adminState.uid
      ? Object.assign(AdminLogic.preferIdentity(u,
          { name: adminState.name, email: adminState.email }),
          { hasGoogle: !!(u.email || adminState.email) })
      : u);
  }

  // Pesan error di daftar user selalu dengan jalan keluar: coba lagi
  // (backend) atau mode langsung (Firestore) — tidak pernah buntu.
  function renderAdminError(msg, showDirect) {
    $('admin-list').innerHTML = '<div class="admin-msg">' + esc(msg) + '</div>' +
      '<div class="au-row" style="justify-content:center;gap:8px;margin-top:8px">' +
      '<button class="au-btn au-add" type="button" data-admin-action="retry">↻ Coba lagi</button>' +
      (showDirect
        ? '<button class="au-btn2" type="button" data-admin-action="direct">Pakai mode langsung</button>'
        : '') +
      '</div>';
  }

  async function loadAdminDirect(gen) {
    adminStats = null; adminCodes = null;
    adminUsers = patchSelfIdentity((await window.adminApi.listUsers()).map(normAdminUser));
    if (gen !== adminGen) return false;
    setAdminMode('direct',
      'Mode langsung (backend tidak terjangkau) — daftar & saldo lewat Firestore. Statistik, pengumuman, kode redeem, ban, dan reset save butuh backend.');
    renderAdminExtras();
    renderAdminList();
    return true;
  }

  async function renderAdmin(refresh, forceDirect) {
    txt('admin-email', adminState.email || '-');
    if (!refresh) {
      renderAdminMode();
      // State error/login-needed: jangan timpa pesan + tombol coba lagi
      // hanya karena kolom pencarian disentuh.
      if (adminMode !== 'error' && adminMode !== 'login-needed') renderAdminList();
      return;
    }
    // Muat ulang selalu bisa dari state apa pun: panggilan baru
    // menggantikan yang lama (generasi), hasil lama dibuang.
    const gen = ++adminGen;
    adminLoading = true;
    $('admin-refresh').disabled = true;
    setAdminMode('checking');
    $('admin-list').innerHTML = '<div class="admin-msg">Memuat daftar user...</div>';
    try {
      // Tunggu pemulihan sesi (maks ~8 dtk) sebelum memutuskan apa pun:
      // panel yang dibuka sesaat setelah refresh tidak boleh menyimpulkan
      // "belum login" dari sesi yang masih dimuat.
      if (typeof window.waitForAuthRestore === 'function') {
        await window.waitForAuthRestore(8000);
      }
      if (gen !== adminGen) return;
      if (window.adminState) adminState = window.adminState;
      txt('admin-email', adminState.email || '-');
      const decision = PanelLogic
        ? PanelLogic.decidePanelLoad(adminState)
        : (adminState.isAdmin ? 'fetch' : 'login-needed');
      if (decision === 'login-needed') {
        // Benar-benar tidak ada user Google admin setelah pemulihan.
        const st = PanelLogic ? PanelLogic.loginNeededState()
          : { mode: 'login-needed', banner: 'Silakan login Google sebagai admin dulu, lalu buka panel ini lagi.' };
        adminUsers = [];
        setAdminMode(st.mode, st.banner);
        renderAdminExtras();
        renderAdminError(st.banner, false);
        return;
      }
      if (forceDirect) { await loadAdminDirect(gen); return; }
      try {
        const data = await backendCall('GET', '/api/admin/users');
        if (gen !== adminGen) return;
        adminUsers = patchSelfIdentity(((data && data.users) || []).map(normAdminUser).filter(u => u.uid));
        const st = PanelLogic ? PanelLogic.panelStateForOutcome({ ok: true })
          : { mode: 'backend', banner: 'Terhubung ke backend ✓' };
        setAdminMode(st.mode, st.banner);
        renderAdminExtras();
        renderAdminList();
        loadAdminExtras();
      } catch (err) {
        if (gen !== adminGen) return;
        const st = PanelLogic
          ? PanelLogic.panelStateForOutcome({ ok: false, status: err && err.status, code: err && err.code })
          : null;
        if (isBackendOff(err)) {
          // Backend belum aktif/tidak terjangkau: jalur Firestore lama.
          try {
            await loadAdminDirect(gen);
          } catch (err2) {
            if (gen !== adminGen) return;
            adminUsers = [];
            setAdminMode('error',
              'Backend tidak terjangkau dan mode langsung juga gagal: ' +
              errMsg(err2, 'gagal membaca data user.'));
            renderAdminExtras();
            renderAdminError(adminModeMsg, false);
          }
          return;
        }
        // 401/403/lainnya (401 sudah dicoba ulang dengan token segar di
        // backendApi): banner menyebut alasannya + tombol coba lagi /
        // mode langsung. Bukan "Silakan login dulu." mentah, dan banner
        // tidak tertinggal di "Memeriksa koneksi backend…".
        adminUsers = [];
        setAdminMode(st ? st.mode : 'error',
          st ? st.banner : ('Gagal memuat data admin: ' + errMsg(err, 'kesalahan tidak dikenal.')));
        renderAdminExtras();
        renderAdminError(adminModeMsg, true);
      }
    } catch (err) {
      if (gen !== adminGen) return;
      adminUsers = [];
      setAdminMode('error', 'Gagal memuat daftar user: ' + errMsg(err, 'kesalahan tidak dikenal.'));
      renderAdminExtras();
      renderAdminError(adminModeMsg, true);
    } finally {
      if (gen === adminGen) {
        adminLoading = false;
        $('admin-refresh').disabled = false;
        renderAdminMode(); // banner selalu state akhir, tidak pernah checking
      }
    }
  }

  const adminReason = () => $('admin-reason').value.trim().slice(0, 120);

  async function adminAdjust(card, dir) {
    const uid = card.dataset.uid;
    const user = adminUsers.find(u => u.uid === uid);
    if (!user) return;
    const amt = AdminLogic.validateDelta(Math.abs(Number(card.querySelector('.au-amt').value)));
    if (amt === null) return toast('Isi jumlah yang valid dulu (bilangan bulat, maksimal ' + rupiah(AdminLogic.MAX_DELTA) + ').');
    const delta = dir * amt;
    const name = AdminLogic.displayName(user);
    const next = AdminLogic.adjustMoney(user.money, delta);
    const ok = window.confirm((delta > 0 ? 'Tambah' : 'Kurangi') + ' saldo ' + name +
      ' sebesar ' + rupiah(amt) + '?\nSaldo: ' + rupiah(user.money) + ' → ' + rupiah(next));
    if (!ok) return;
    const btns = card.querySelectorAll('button');
    btns.forEach(b => { b.disabled = true; });
    try {
      let res = null;
      if (adminMode !== 'direct') {
        try {
          res = await backendCall('POST', '/api/admin/balance',
            { uid, delta, reason: adminReason() });
          setAdminMode('backend');
        } catch (err) {
          if (!isBackendOff(err)) throw err;
          setAdminMode('direct'); // backend mati di tengah jalan: fallback
        }
      }
      if (!res) res = await window.adminApi.adjustBalance(uid, delta);
      toast('Saldo ' + name + ' sekarang ' + rupiah(Math.max(0, num0(res.money))) + '.');
      if (uid === adminState.uid) applyServerMoney(res.money);
      await renderAdmin(true);
    } catch (err) {
      toast(errMsg(err, 'Gagal mengubah saldo.'));
      btns.forEach(b => {
        b.disabled = adminMode === 'direct' && b.classList.contains('au-btn2');
      });
      renderAdminMode();
    }
  }

  async function adminBan(card) {
    const uid = card.dataset.uid;
    const user = adminUsers.find(u => u.uid === uid);
    if (!user) return;
    if (adminMode === 'direct') return toast(BACKEND_OFF_MSG);
    const name = AdminLogic.displayName(user);
    const banned = !user.banned;
    if (!window.confirm((banned ? 'Blokir ' : 'Buka blokir ') + name + '?' +
      (banned ? '\nPemain ini tidak bisa bermain & cloud save-nya dimatikan.' : ''))) return;
    const btns = card.querySelectorAll('button');
    btns.forEach(b => { b.disabled = true; });
    try {
      await backendCall('POST', '/api/admin/ban',
        { uid, banned, reason: adminReason() });
      toast(banned ? name + ' diblokir.' : 'Blokir ' + name + ' dibuka.');
      await renderAdmin(true);
    } catch (err) {
      if (isBackendOff(err)) { setAdminMode('direct'); renderAdminExtras(); renderAdminList(); }
      toast(isBackendOff(err) ? BACKEND_OFF_MSG : errMsg(err, 'Gagal mengubah status blokir.'));
      btns.forEach(b => { b.disabled = false; });
    }
  }

  async function adminResetSave(card) {
    const uid = card.dataset.uid;
    const user = adminUsers.find(u => u.uid === uid);
    if (!user) return;
    if (adminMode === 'direct') return toast(BACKEND_OFF_MSG);
    const name = AdminLogic.displayName(user);
    if (!window.confirm('Reset save ' + name + '?\nProgres & saldo pemain ini kembali ke awal. Tindakan ini tidak bisa dibatalkan.')) return;
    const btns = card.querySelectorAll('button');
    btns.forEach(b => { b.disabled = true; });
    try {
      await backendCall('POST', '/api/admin/reset-save', { uid });
      toast('Save ' + name + ' sudah direset.');
      if (uid === adminState.uid) {
        // Save sendiri direset server: muat ulang supaya progres lokal lama
        // tidak menimpa hasil reset (saveGame dimatikan selama reload).
        suppressSave = true;
        setTimeout(() => location.reload(), 700);
        return;
      }
      await renderAdmin(true);
    } catch (err) {
      if (isBackendOff(err)) { setAdminMode('direct'); renderAdminExtras(); renderAdminList(); }
      toast(isBackendOff(err) ? BACKEND_OFF_MSG : errMsg(err, 'Gagal mereset save.'));
      btns.forEach(b => { b.disabled = false; });
    }
  }

  async function adminPostAnnouncement() {
    const text = $('ann-text').value.trim();
    if (!text) return toast('Tulis isi pengumumannya dulu.');
    if (adminMode === 'direct') return toast(BACKEND_OFF_MSG);
    $('ann-post').disabled = true;
    try {
      const res = await backendCall('POST', '/api/admin/announcement', { text });
      const ann = res && res.announcement;
      txt('ann-status', 'Pengumuman terkirim' + (ann && ann.at ? ' · ' + fmtWhen(ann.at) : '') + '.');
      toast('Pengumuman terkirim ke semua pemain.');
      await renderAdmin(true);
    } catch (err) {
      toast(isBackendOff(err) ? BACKEND_OFF_MSG : errMsg(err, 'Gagal mengirim pengumuman.'));
    }
    $('ann-post').disabled = adminMode === 'direct';
  }

  async function adminClearAnnouncement() {
    if (adminMode === 'direct') return toast(BACKEND_OFF_MSG);
    if (!window.confirm('Hapus pengumuman aktif?')) return;
    $('ann-clear').disabled = true;
    try {
      await backendCall('DELETE', '/api/admin/announcement');
      $('ann-text').value = '';
      txt('ann-status', 'Tidak ada pengumuman aktif.');
      toast('Pengumuman dihapus.');
      await renderAdmin(true);
    } catch (err) {
      toast(isBackendOff(err) ? BACKEND_OFF_MSG : errMsg(err, 'Gagal menghapus pengumuman.'));
    }
    $('ann-clear').disabled = adminMode === 'direct';
  }

  async function adminCreateCode() {
    if (adminMode === 'direct') return toast(BACKEND_OFF_MSG);
    const code = $('code-new').value.trim();
    const amount = Math.floor(Number($('code-amount').value));
    const maxUses = Math.floor(Number($('code-max').value));
    if (!Number.isFinite(amount) || amount <= 0) return toast('Isi jumlah hadiah kode (lebih dari 0).');
    if (!Number.isFinite(maxUses) || maxUses <= 0) return toast('Isi maksimal pemakaian kode (lebih dari 0).');
    $('code-create').disabled = true;
    try {
      const body = { amount, maxUses };
      if (code) body.code = code;
      const res = await backendCall('POST', '/api/admin/redeem-codes', body);
      const created = res && res.code;
      toast('Kode ' + (created && created.code ? created.code : code) + ' dibuat: ' +
        rupiah(Math.max(0, num0(created && created.amount))) + '.');
      $('code-new').value = ''; $('code-amount').value = ''; $('code-max').value = '';
      await renderAdmin(true);
    } catch (err) {
      toast(isBackendOff(err) ? BACKEND_OFF_MSG : errMsg(err, 'Gagal membuat kode.'));
    }
    $('code-create').disabled = adminMode === 'direct';
  }

  // --- Fitur pemain: peringkat, redeem, hadiah harian, pengumuman --------
  let rankLoading = false;
  async function renderLeaderboard() {
    const list = $('rank-list');
    if (rankLoading) return;
    rankLoading = true;
    list.innerHTML = '<div class="admin-msg">Memuat peringkat...</div>';
    try {
      const data = await backendCall('GET', '/api/leaderboard');
      const entries = ((data && data.entries) || []).slice(0, 20);
      list.innerHTML = entries.length ? entries.map(e => {
        const rank = num0(e.rank);
        const medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : String(rank);
        const self = !!adminState.name && e.name === adminState.name;
        return '<div class="rank-row' + (self ? ' self' : '') + '">' +
          '<span class="rank-no">' + esc(medal) + '</span>' +
          '<span class="rank-name">' + esc(e.name || 'Pemain') +
          (self ? ' <small>(kamu)</small>' : '') + '</span>' +
          '<span class="rank-lv">Lv ' + Math.max(1, num0(e.level) || 1) + '</span>' +
          '<span class="rank-money">' + rupiah(Math.max(0, num0(e.money))) + '</span></div>';
      }).join('') : '<div class="admin-msg">Belum ada data peringkat.</div>';
    } catch (err) {
      list.innerHTML = '<div class="admin-msg">' + esc(isBackendOff(err)
        ? 'Peringkat belum aktif. ' + BACKEND_OFF_MSG
        : errMsg(err, 'Gagal memuat peringkat.')) + '</div>';
    }
    rankLoading = false;
  }

  function refreshReward() { txt('reward-money', rupiah(G.money)); }

  let rewardBusy = false;
  async function claimDaily() {
    if (rewardBusy) return;
    rewardBusy = true;
    $('daily-claim').disabled = true;
    try {
      await flushCloudSave();
      const res = await backendCall('POST', '/api/daily-reward', {});
      if (res) applyServerMoney(res.money);
      const streak = num0(res && res.streak);
      if (res && res.claimed) {
        beep('buy');
        toast('Hadiah harian +' + rupiah(Math.max(0, num0(res.amount))) +
          '! Streak ' + streak + ' hari.');
        txt('daily-status', 'Sudah klaim hari ini · streak ' + streak +
          ' hari · saldo ' + rupiah(G.money) + '.');
      } else {
        toast('Hadiah hari ini sudah kamu klaim. Balik lagi besok, ya!');
        txt('daily-status', 'Sudah klaim hari ini · streak ' + streak + ' hari.');
      }
    } catch (err) {
      const msg = isBackendOff(err) ? BACKEND_OFF_MSG
        : errMsg(err, 'Gagal klaim hadiah harian.');
      toast(msg);
      txt('daily-status', msg);
    }
    rewardBusy = false;
    $('daily-claim').disabled = false;
    refreshReward();
  }

  async function redeemCode() {
    if (rewardBusy) return;
    const code = $('redeem-code').value.trim();
    if (!code) return toast('Masukkan kodenya dulu.');
    rewardBusy = true;
    $('redeem-btn').disabled = true;
    try {
      await flushCloudSave();
      const res = await backendCall('POST', '/api/redeem', { code });
      if (res) applyServerMoney(res.money);
      beep('buy');
      toast('Kode berhasil! +' + rupiah(Math.max(0, num0(res && res.amount))) +
        ' · saldo ' + rupiah(G.money) + '.');
      txt('redeem-status', 'Berhasil menukar kode ' + code.toUpperCase() +
        ' · saldo ' + rupiah(G.money) + '.');
      $('redeem-code').value = '';
    } catch (err) {
      const msg = isBackendOff(err) ? BACKEND_OFF_MSG
        : errMsg(err, 'Kode tidak bisa ditukar.');
      toast(msg);
      txt('redeem-status', msg);
    }
    rewardBusy = false;
    $('redeem-btn').disabled = false;
    refreshReward();
  }

  // Pengumuman admin: dicek sekali per sesi (saat login / masuk game),
  // ditampilkan sebagai banner. Backend mati -> diam saja, tanpa spam.
  let annChecked = false;
  async function checkAnnouncement() {
    if (annChecked) return;
    annChecked = true;
    try {
      const data = await backendCall('GET', '/api/announcement', undefined, { auth: false });
      const ann = data && data.announcement;
      if (!ann || !ann.text) return;
      const seenKey = String(ann.at || '') + '|' + ann.text;
      try {
        if (sessionStorage.getItem('ourCityDays.annSeen') === seenKey) return;
        sessionStorage.setItem('ourCityDays.annSeen', seenKey);
      } catch (e) { }
      txt('ann-banner-text', ann.text);
      $('ann-banner').hidden = false;
      setTimeout(() => { $('ann-banner').hidden = true; }, 20000);
    } catch (err) { /* 503 / offline: pengumuman memang belum aktif */ }
  }

  // Akun diblokir admin: overlay penuh + game berhenti bergerak.
  // (Cloud save dimatikan di firebase.js.)
  let playerBanned = false;
  function applyBanState(state) {
    playerBanned = !!(state && state.banned);
    $('banned-overlay').hidden = !playerBanned;
    if (playerBanned && phoneOpen) closePhone(true);
  }
  window.addEventListener('ban-state', e => applyBanState(e.detail));
  if (window.banState) applyBanState(window.banState);

  // Perubahan save dari cloud (mis. saldo diubah admin saat bermain).
  // Kalau hanya saldo yang berubah, terapkan langsung tanpa reload.
  window.onCloudSaveRemote = (raw, updatedAt) => {
    let local = null;
    try { local = localStorage.getItem(SAVE_KEY); } catch (e) { }
    const diff = AdminLogic.moneyOnlyDiff(local, raw);
    if (!diff || !diff.onlyMoney) return false;
    try {
      localStorage.setItem(SAVE_KEY, raw);
      localStorage.setItem('ourCityDays.cloudAt', String(updatedAt));
    } catch (e) { }
    if (scene === 'game' && diff.money !== G.money) {
      G.money = diff.money;
      refreshPhoneInfo();
      toast('Saldo kamu diperbarui admin: ' + rupiah(diff.money));
    } else if (scene !== 'game') {
      G.money = diff.money;
    }
    return true;
  };
  function toggleQuest() {
    if (phoneOpen && phonePage === 'quest') closePhone();
    else openPhone('quest');
  }
  function sideQuestHtml() {
    if (G.side === 'none') return '';
    const done = G.side === 'done';
    return '<div class="qitem ' + (done ? 'done' : 'active') + '"><div class="qhead"><b>' + SIDE_QUEST.title + '</b>' +
      '<span class="qstate">' + (done ? 'Selesai' : 'Aktif') + '</span></div>' +
      '<small>' + SIDE_QUEST.desc + '</small><small class="qreward">Hadiah: ¥' + SIDE_QUEST.money + ' · ' + SIDE_QUEST.exp + ' EXP</small></div>';
  }
  function renderQuest() {
    const html = QUEST_LIST.map((q, i) => {
      const state = G.stage > i ? 'done' : G.stage === i ? 'active' : 'locked';
      const label = state === 'done' ? 'Selesai' : state === 'active' ? 'Aktif' : 'Terkunci';
      return '<div class="qitem ' + state + '"><div class="qhead"><b>' + q.title + '</b><span class="qstate">' + label + '</span></div>' +
        '<small>' + q.desc + '</small><small class="qreward">Hadiah: ' + q.reward + '</small></div>';
    }).join('') + sideQuestHtml() + festQuestHtml();
    if (html !== lastQuestHtml) { lastQuestHtml = html; $('phone-quest-list').innerHTML = html; }
  }
  function toggleBag() {
    bagOpen = !bagOpen;
    $('bag').hidden = !bagOpen;
    if (bagOpen) renderBag();
  }
  function renderBag() {
    const entries = Object.entries(G.inv).filter(([, q]) => q > 0);
    if (bagSel && !(G.inv[bagSel] > 0)) bagSel = null;
    txt('bag-count', entries.length + '/' + BAG_SLOTS);
    let html = '';
    for (const [id, q] of entries) {
      html += '<button type="button" class="bag-slot' + (id === bagSel ? ' sel' : '') + '" data-id="' + esc(id) + '" aria-label="' + esc(itemName(id)) + ' ' + q + 'x">' +
        '<span class="bag-pic"><img src="' + esc(itemImg(id)) + '" alt=""></span>' +
        '<span class="bag-qty">' + q + 'x</span><span class="bag-name">' + esc(itemName(id)) + '</span></button>';
    }
    for (let i = entries.length; i < BAG_SLOTS; i++) html += '<div class="bag-slot empty" aria-hidden="true"></div>';
    $('bag-list').innerHTML = html;
    renderBagDetail();
  }
  function renderBagDetail() {
    const box = $('bag-detail');
    if (!bagSel) { box.innerHTML = '<p class="bag-hint">Ketuk barang untuk melihat detail dan memakannya.</p>'; return; }
    const p = productOf(bagSel), drink = !!p && p.cat === 'Minuman';
    box.innerHTML = '<span class="bag-pic bag-pic-lg"><img src="' + esc(itemImg(bagSel)) + '" alt=""></span>' +
      '<span class="bag-info"><b>' + esc(itemName(bagSel)) + '</b><small>' + (drink ? 'Minuman' : 'Makanan') + ' · Jumlah ' + G.inv[bagSel] + '</small></span>' +
      '<button class="eat" type="button" data-id="' + esc(bagSel) + '">' + (drink ? 'Minum' : 'Makan') + '</button>';
  }

  // Aqua dan Oreo wajib disimpan untuk quest Sakura (tahap 1).
  const questReserved = id => (((G.stage === 1 && (id === 'aqua' || id === 'oreo')) ||
    (G.side === 'active' && id === SIDE_QUEST.item)) ? 1 : 0);
  const giftable = id => (G.inv[id] || 0) - questReserved(id);

  function consume(id) {
    const p = productOf(id);
    if (!p || !(G.inv[id] > 0)) return;
    if (G.inv[id] <= questReserved(id)) { beep('fail'); return toast('Item ini untuk quest Sakura-san, belum bisa dimakan.'); }
    take(id, 1);
    const drink = p.cat === 'Minuman';
    if (drink) G.drink = Math.min(100, G.drink + DRINK_GAIN);
    else G.food = Math.min(100, G.food + FOOD_GAIN);
    beep('buy');
    toast((drink ? 'Kamu minum ' : 'Kamu makan ') + p.name + '.');
    renderBag(); saveGame();
  }
  $('bag-list').addEventListener('click', e => {
    const s = e.target.closest('.bag-slot[data-id]');
    if (!s) return;
    bagSel = bagSel === s.dataset.id ? null : s.dataset.id;
    beep('add'); renderBag();
  });
  $('bag-detail').addEventListener('click', e => {
    const b = e.target.closest('button.eat');
    if (b) consume(b.dataset.id);
  });

  function getPrompt() {
    if (dlg || shopOpen || phoneOpen || fading || scene !== 'game') return null;
    const pc = P.x + P.w / 2;
    if (sleeping) return sleepReady ? { label: 'Bangun', run: wakeUp } : null;
    if (inRoom) {
      if (Math.abs(pc - rx(SLEEP_X)) < 120) return { label: 'Tidur', run: startSleep };
      if (Math.abs(pc - rx(0.07)) < 80) return { label: 'Jendela', run: () => say('', ['Dari jendela terlihat pohon sakura yang sedang mekar.']) };
      if (Math.abs(pc - rx(0.52)) < 90) return { label: 'Meja Komputer', run: () => say('', ['Komputernya masih mati. Layarnya memantulkan cahaya lampu.']) };
      if (Math.abs(pc - rx(0.72)) < 90) return { label: 'Lemari', run: () => say('', ['Lemari pakaian berisi baju-baju yang tertata rapi.']) };
      if (Math.abs(pc - rx(0.85)) < 50) return { label: 'Rak Buku', run: () => say('', ['Rak buku berisi komik dan novel favoritmu.']) };
      if (Math.abs(pc - rx(0.96)) < 60) return { label: 'Keluar Gedung', run: exitRoom };
      return null;
    }
    if (inPic()) return picPrompt(pc);
    if (inStore) {
      if (Math.abs(pc - STORE_CART_X) < 110) return { label: '🛒 Buka Keranjang', run: openShop };
      if (Math.abs(pc - STORE_EXIT_X) < 70) return { label: 'Keluar Toko', run: exitStore };
      return null;
    }
    if (Math.abs(pc - STORE_DOOR_X) < 120) return { label: 'Masuk Toko', run: enterStore };
    if (Math.abs(pc - (NPC.x + 22)) < 110) return { label: 'Bicara', run: talkNPC };
    if (Math.abs(pc - momW.x) < 110) return { label: 'Berbicara', run: talkMom };
    if (Math.abs(pc - ENTRY_X) < 70) return { label: 'Masuk Gedung', run: enterBuilding };
    if (Math.abs(pc - FEST_DOOR_X) < 120) return { label: 'Festival Sekolah', run: enterFest };
    return null;
  }
  function interact() {
    P.itT = 0.4;
    const p = getPrompt();
    if (p) p.run();
    else toast('Tidak ada yang bisa diperiksa di sini.');
  }

  function isWeak() { return Vitals.isWeak(G.food, G.drink); }

  function scenePeriod() {
    const t = time;
    if (t >= 1080 || t < 360) return 'malam';
    if (t >= 900) return 'sore';
    return 'day';
  }
  const SCENE_BLEND = 20;
  const SCENE_EDGES = [{ at: 360, from: 'malam', to: 'day' }, { at: 900, from: 'day', to: 'sore' }, { at: 1080, from: 'sore', to: 'malam' }];
  const periodAt = t => (t >= 1080 || t < 360 ? 'malam' : t >= 900 ? 'sore' : 'day');
  function scenePhase(t) {
    for (const e of SCENE_EDGES) {
      const d = ((t - e.at + 720) % 1440 + 1440) % 1440 - 720;
      if (Math.abs(d) <= SCENE_BLEND) {
        const x = clamp((d + SCENE_BLEND) / (2 * SCENE_BLEND), 0, 1);
        return { from: e.from, to: e.to, k: x * x * (3 - 2 * x) };
      }
    }
    const p = periodAt(t);
    return { from: p, to: p, k: 0 };
  }
  function sceneFile(base, period) {
    return IMG[period === 'day' ? base : base + '_' + period] || IMG[base];
  }
  function drawSceneImg(base, x, w) {
    const ph = scenePhase(time);
    const a = sceneFile(base, ph.from), b = sceneFile(base, ph.to);
    if (!a && !b) return;
    if (!a || !b || a === b || ph.k <= 0 || ph.k >= 1) {
      const src = (ph.k >= 1 && b) || a || b;
      g.drawImage(src, x, 0, w, H);
      return;
    }
    g.globalAlpha = 1 - ph.k; g.drawImage(a, x, 0, w, H);
    g.globalAlpha = ph.k; g.drawImage(b, x, 0, w, H);
    g.globalAlpha = 1;
  }

  function newGame() {
    Object.assign(G, { level: 1, exp: 0, money: START_MONEY, hp: 100, food: 100, drink: 100, stage: 0, side: 'none', inv: {}, cart: {}, owned: {}, fs: freshFs(), day: 1, fsDay: 0, date: freshDate(), npc: NpcLife.normalizeRelations(null) });
    dateOrder = []; dateI = 0; chatOpen = false; chatBusy = false; clearTimeout(chatTimer);
    rotateFest(true);
    Object.assign(P, { x: 120, y: GROUND - P.h, vx: 0, vy: 0, face: 1, ground: true, stam: 100, exhausted: false, landT: 0, itT: 0 });
    inStore = false; inRoom = false; picLoc = null; sleeping = false; sleepReady = false; $('sleep-ui').hidden = true;
    shopOpen = false; bagOpen = false; $('bag').hidden = true;
    closePhone(true);
    time = 420; zoneIdx = -1;
    NpcLife.resetNpc(NPC, W, time, G.day);
    NpcLife.resetWalkers(RAIN_WALKERS);
    setScene('game');
    say('', ['Hari baru di kota ini... musim semi baru saja tiba.']);
  }

  const CHAR_IDS = ['aiko', 'rina', 'mika'];
  const CH = {};
  let CH_ERROR = '';
  const MAX_AFFECTION = 100;
  const dateStage = (aff, dating) => dating ? 'Pacaran' : aff >= 100 ? 'Siap Pacaran' : aff >= 76 ? 'PDKT' : aff >= 51 ? 'Sahabat' : aff >= 26 ? 'Mulai Dekat' : 'Baru Kenal';
  const freshRel = () => ({ affection: 0, used: [], msgs: [], mem: {}, dating: false, datingAt: null, pendingConfession: false, morningDay: 0, lastIdx: {} });
  const freshDate = () => ({ partner: null, rel: {} });
  function normRel(r) {
    const f = freshRel();
    if (r && typeof r === 'object') Object.assign(f, r);
    f.affection = clamp(Math.round(Number(f.affection) || 0), 0, MAX_AFFECTION);
    if (!Array.isArray(f.used)) f.used = [];
    if (!Array.isArray(f.msgs)) f.msgs = [];
    f.msgs = f.msgs.filter(m => m && typeof m === 'object' && typeof m.text === 'string').slice(-200);
    f.pendingConfession = false; // status sementara, jangan sampai soft-lock setelah reload
    f.dating = !!f.dating;
    if (f.dating && !Number.isFinite(Number(f.datingAt))) f.datingAt = Date.now();
    if (!f.mem || typeof f.mem !== 'object') f.mem = {};
    if (!f.lastIdx || typeof f.lastIdx !== 'object') f.lastIdx = {};
    return f;
  }
  function normDate(d) {
    const f = freshDate();
    if (d && typeof d === 'object') {
      f.partner = CHAR_IDS.includes(d.partner) ? d.partner : null;
      if (d.rel && typeof d.rel === 'object') for (const id of CHAR_IDS) if (d.rel[id]) f.rel[id] = normRel(d.rel[id]);

      if (f.partner && !f.rel[f.partner] && Array.isArray(d.msgs)) {
        f.rel[f.partner] = normRel({ affection: d.pts || 0, msgs: d.msgs, mem: d.mem, morningDay: d.morningDay });
      }
    }
    if (f.partner && !f.rel[f.partner]) f.rel[f.partner] = freshRel();
    return f;
  }
  const relOf = id => { if (!G.date.rel[id]) G.date.rel[id] = freshRel(); return G.date.rel[id]; };
  const partnerId = () => G.date.partner;
  const partnerData = () => (partnerId() && CH[partnerId()]) || null;
  const relPartner = () => (partnerId() ? relOf(partnerId()) : null);

  function loadCharacters() {
    try {
      if (!window.CHAR_DATA) throw new Error('no data');
      for (const id of CHAR_IDS) {
        const d = window.CHAR_DATA[id];
        if (!d || !d.profile || !d.conv) throw new Error('missing ' + id);
        CH[id] = { profile: d.profile, conv: d.conv };
      }
      CH_ERROR = '';
    } catch (e) {
      CH_ERROR = 'Data karakter tidak ditemukan. Pastikan file characters/data.js ikut di folder game.';
    }
    if (phoneOpen && phonePage === 'date') renderDate(false);
    if (phoneOpen && phonePage === 'chat') renderChat();
  }

  let dateOrder = [], dateI = 0;
  let chatOpen = false, chatBusy = false, chatTimer = null, matchTimer = null;
  function shuffleIds(avoid) {
    const ids = CHAR_IDS.slice();
    for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
    if (ids.length > 1 && ids[0] === avoid) [ids[0], ids[1]] = [ids[1], ids[0]];
    return ids;
  }
  function dateCurrentId() {
    if (!dateOrder.length) dateOrder = shuffleIds(null);
    return dateOrder[dateI % dateOrder.length];
  }
  function closeProfile() { $('date-profile').hidden = true; }
  function dateSkip() {
    closeProfile();
    dateI++;
    if (dateI >= dateOrder.length) { const last = dateOrder[dateOrder.length - 1]; dateOrder = shuffleIds(last); dateI = 0; }
    renderDate(true);
  }
  function setPhoto(el, src) { if (el.getAttribute('src') !== src) el.src = src; }

  function renderDate(animate) {
    const pid = partnerId();
    const data = pid ? CH[pid] : CH[dateCurrentId()];
    const note = $('date-note');
    if (!data) {
      $('date-card').hidden = true; $('date-actions').hidden = true; $('date-partner').hidden = true;
      note.hidden = false; txt('date-note', CH_ERROR || 'Memuat data karakter...');
      return;
    }
    $('date-card').hidden = false;
    const p = data.profile, r = pid ? relOf(pid) : null;
    setPhoto($('date-img'), p.img);
    $('date-photo').style.setProperty('--bgimg', 'url("' + p.img + '")');
    $('date-img').alt = p.name;
    txt('date-name', p.name);
    txt('date-age', p.age + ' tahun');
    txt('profile-title', p.name + ', ' + p.age + ' tahun');
    txt('date-job', p.job);
    txt('date-personality', p.personality);
    txt('date-habits', p.habits);
    txt('date-hobbies', p.hobbies);
    txt('date-likes', p.likes);
    txt('date-dislikes', p.dislikes);
    txt('date-food', p.food);
    txt('date-interests', p.interests);
    txt('date-bio', p.bio);
    txt('date-badge', pid ? (r.dating ? '❤️ Pacar kamu' : '❤️ Pasangan') : '❤️ Cari Pasangan');
    $('date-badge').classList.toggle('active', !!pid);
    $('date-partner').hidden = !pid;
    $('date-actions').hidden = !!pid;
    note.hidden = !pid;
    if (pid) {
      txt('date-status', dateStage(r.affection, r.dating));
      txt('date-pct', r.affection + '%');
      $('date-bar-fill').style.width = r.affection + '%';
      txt('date-note', r.dating ? 'Kalian resmi berpacaran sejak Hari ke-' + r.datingAt.day + '.' : 'Ngobrol di Chat untuk menaikkan kedekatan.');
    }
    if (animate) {
      const card = $('date-card');
      card.classList.remove('swap'); void card.offsetWidth; card.classList.add('swap');
    }
  }

  function showMatch(title, name, sub) {
    txt('date-match-title', title); txt('date-match-name', name); txt('date-match-sub', sub);
    $('date-match').hidden = false;
    requestAnimationFrame(() => $('date-match').classList.add('show'));
  }
  function hideMatchLater(ms, then) {
    clearTimeout(matchTimer);
    matchTimer = setTimeout(() => {
      $('date-match').classList.remove('show');
      setTimeout(() => { $('date-match').hidden = true; }, 300);
      if (then) then();
    }, ms);
  }
  function acceptPartner() {
    if (partnerId() || !CH[dateCurrentId()]) return;
    closeProfile();
    const id = dateCurrentId(), data = CH[id];
    G.date.partner = id;
    const r = relOf(id);
    r.msgs.push({ from: 'her', text: data.conv.opener, t: time });
    r.morningDay = G.day;
    saveGame();
    beep('buy');
    dateOrder = []; dateI = 0;
    $('date-match-img').src = data.profile.img;
    showMatch('Pasangan ditemukan!', data.profile.name, 'Sekarang kalian pasangan. Ngobrol di aplikasi Chat, ya.');
    hideMatchLater(2200, () => { chatOpen = true; showPhonePage('chat'); });
  }

  function unreadCount(r) {
    let n = 0;
    for (let i = (r.seen || 0); i < r.msgs.length; i++) if (r.msgs[i].from === 'her') n++;
    return n;
  }
  const clockIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
  function renderChat() {
    const pid = partnerId();
    $('chat-list').hidden = chatOpen;
    $('chat-thread').hidden = !chatOpen;
    $('phone-chat').classList.toggle('in-thread', !!(chatOpen && pid && CH[pid]));

    const ids = CHAR_IDS.filter(id => G.date.rel[id] && CH[id]);
    if (!ids.length) {
      chatOpen = false;
      $('chat-list').innerHTML = CH_ERROR && !Object.keys(CH).length
        ? '<div class="phone-empty"><p>' + CH_ERROR + '</p></div>'
        : '<div class="phone-empty"><p>Belum ada percakapan. Cari pasangan lewat aplikasi Date dulu.</p></div>';
      return;
    }
    if (chatOpen && pid && CH[pid]) return renderThread();
    ids.sort((x, y) => (x === pid ? -1 : y === pid ? 1 : 0));
    $('chat-list').innerHTML = ids.map(id => {
      const data = CH[id].profile, r = relOf(id), last = r.msgs[r.msgs.length - 1];
      const prev = !last ? 'Belum ada pesan' : last.sys ? last.text : (last.from === 'me' ? 'Kamu: ' : '') + last.text;
      const time = last && !last.sys ? pad(Math.floor(last.t / 60) % 24) + ':' + pad(Math.floor(last.t % 60)) : '';
      const unread = unreadCount(r);
      return '<button type="button" class="chat-contact" data-open-chat data-chat-id="' + id + '">' +
        '<span class="cc-avatar"><img src="' + data.img + '" alt=""><i class="cc-heart" aria-hidden="true">❤</i></span>' +
        '<span class="cc-main">' +
          '<span class="cc-name-row"><b class="cc-name">' + escapeHtml(data.name) + '</b>' + (r.dating ? '<i class="cc-verified" title="Pacar" aria-label="Pacar">✔</i>' : '') + '</span>' +
          '<span class="cc-time">' + clockIcon + '<span>' + time + '</span></span>' +
          '<span class="cc-status">' + dateStage(r.affection, r.dating) + '</span>' +
          '<span class="cc-preview">' + escapeHtml(prev) + '</span>' +
        '</span>' +
        '<span class="cc-side">' + (unread ? '<span class="cc-unread" aria-label="' + unread + ' pesan belum dibaca">' + unread + '</span>' : '<span class="cc-unread-gap"></span>') +
          '<span class="cc-chev" aria-hidden="true">›</span></span>' +
      '</button>';
    }).join('');
  }
  function renderThread() {
    const pid = partnerId();
    if (!pid || !CH[pid]) return renderChat();
    const r = relOf(pid), p = CH[pid].profile;
    r.seen = r.msgs.length;
    $('chat-img').src = p.img;
    txt('chat-name', p.name);
    txt('chat-status', dateStage(r.affection, r.dating));
    txt('chat-pct', r.affection + '%');
    $('chat-pct-fill').style.width = r.affection + '%';

    const pac = $('chat-pacaran');
    const ready = r.affection >= MAX_AFFECTION;
    pac.hidden = r.dating || !ready;
    pac.disabled = chatBusy || r.pendingConfession;
    $('chat-lock').hidden = r.dating || ready;
    $('chat-pacrow').hidden = r.dating;
    const box = $('chat-msgs');
    const keepTop = box.scrollTop;
    const newThread = box.dataset.pid !== pid || r.msgs.length > (+box.dataset.n || 0);
    box.dataset.pid = pid; box.dataset.n = r.msgs.length;
    box.innerHTML = r.msgs.map(m => {
      if (m.sys) return '<div class="chat-sys">' + escapeHtml(m.text) + '</div>';
      const clock = pad(Math.floor(m.t / 60) % 24) + ':' + pad(Math.floor(m.t % 60));
      if (m.from === 'me') {
        const tick = '<i class="tick' + (m.read ? ' read' : '') + '">' + (m.read ? '✓✓' : '✓') + '</i>';
        return '<div class="msg-row me"><div class="bubble me"><span>' + escapeHtml(m.text) + '</span>' +
          '<small>' + clock + ' ' + tick + '</small></div>' +
          '<span class="msg-av me-av" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="8.5" r="4"/><path d="M4.5 21c.6-4.2 3.6-6.6 7.5-6.6s6.9 2.4 7.5 6.6z"/></svg></span></div>';
      }
      return '<div class="msg-row her"><img class="msg-av" src="' + p.img + '" alt="">' +
        '<div class="bubble her"><span>' + escapeHtml(m.text) + '</span><small>' + clock + '</small></div></div>';
    }).join('');
    box.scrollTop = box.scrollHeight;
    $('chat-typing').hidden = !chatBusy;
    $('chat-send').disabled = chatBusy;
    $('chat-input').disabled = chatBusy;
    renderHints(pid, r);
    box.scrollTop = newThread ? box.scrollHeight : keepTop;
  }

  function renderHints(pid, r) {
    const box = $('chat-hints');
    if (r.dating || chatBusy) { box.innerHTML = ''; return; }
    const list = CH[pid].conv.conversations.filter(c => !r.used.includes(c.id) && r.affection >= c.min).slice(0, 3);
    box.innerHTML = list.map(c => '<button type="button" class="chat-hint" data-hint="' + escapeHtml(c.player_message) + '">' + escapeHtml(c.player_message) + '</button>').join('');
  }
  const escapeHtml = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

  function fill(text, r) {
    const nick = r.mem.nick || 'kamu';
    const suka = r.mem.suka || 'makanan manis';
    const waktu = time < 660 ? 'pagi' : time < 900 ? 'siang' : time < 1080 ? 'sore' : 'malam';
    return text.replace(/\{nick\}/g, nick).replace(/\{suka\}/g, suka).replace(/\{waktu\}/g, waktu);
  }

  function pickVariant(list, key, r) {
    let idx = Math.floor(Math.random() * list.length);
    if (list.length > 1 && r.lastIdx[key] === idx) idx = (idx + 1) % list.length;
    r.lastIdx[key] = idx;
    return list[idx];
  }
  const wordMatch = (text, kw) => new RegExp('(^|\\s)' + kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=\\s|$|[?!.,])').test(text);
  const countMatch = (c, text) => c.keywords.reduce((n, k) => n + (wordMatch(text, k) ? 1 : 0), 0);

  function answerFor(pid, text) {
    const data = CH[pid], r = relOf(pid), conv = data.conv;
    const t = text.toLowerCase().replace(/[^\w\s?]/g, ' ').replace(/\s+/g, ' ').trim();
    const raw = text.replace(/[^\w\s?]/g, ' ');
    let m = raw.match(/panggil(?: aku| saya)? (?:aku |saya |gue |gw )?([A-Za-z]{2,15})/i) || raw.match(/nama (?:aku|saya|gue|gw) (?:adalah )?([A-Za-z]{2,15})/i);
    if (m && !['aku', 'saya', 'gue', 'kamu'].includes(m[1].toLowerCase())) r.mem.nick = m[1];
    m = t.match(/(?:aku|saya|gue) suka ([a-z]{3,15})/);
    if (m && !['kamu', 'dia', 'kalian', 'banget', 'bgt'].includes(m[1])) r.mem.suka = m[1];

    const pick = (list, key) => fill(pickVariant(list, key, r), r);
    if (r.dating) {
      const hit = conv.conversations.filter(c => !r.used.includes(c.id) && countMatch(c, t) > 0)[0];
      if (hit) { r.used.push(hit.id); return { text: fill(pickVariant(hit.replies, hit.id, r), r), gain: 0 }; }
      return { text: pick(conv.after_dating, 'after'), gain: 0 };
    }
    const eligible = conv.conversations.filter(c => !r.used.includes(c.id) && r.affection >= c.min);
    let best = null, bestN = 0;
    for (const c of eligible) { const n = countMatch(c, t); if (n > bestN) { best = c; bestN = n; } }
    if (best) {
      const gain = Math.min(best.affection, MAX_AFFECTION - r.affection);
      r.affection += gain;
      r.used.push(best.id);
      return { text: fill(pickVariant(best.replies, best.id, r), r), gain, topic: best.topic };
    }

    if (conv.conversations.some(c => r.used.includes(c.id) && countMatch(c, t) > 0)) return { text: pick(conv.repeat, 'repeat'), gain: 0 };
    return { text: pick(conv.fallback, 'fallback'), gain: 0 };
  }

  function sendText(text) {
    const pid = partnerId();
    if (!pid || !CH[pid] || chatBusy) return;
    const r = relOf(pid);
    text = String(text || '').trim().slice(0, 200);
    if (!text) return;
    r.msgs.push({ from: 'me', text, t: time, read: false });
    chatBusy = true;
    saveGame(); renderThread();
    clearTimeout(chatTimer);
    chatTimer = setTimeout(async () => {
      let res = null;
      try {
        res = answerFor(pid, text);
      } catch (err) {
        r.msgs.push({ sys: true, text: 'Balasan belum bisa dikirim. Coba kirim lagi.' });
      }
      if (res) {
        const apiText = CHAT_API.enabled ? await askChatApi(pid, r) : null;
        if (apiText) res.text = apiText;
        r.msgs.forEach(x => { if (x.from === 'me') x.read = true; });
        r.msgs.push({ from: 'her', text: res.text, t: time });
        if (res.gain > 0) showGain(res.gain);
      }
      chatBusy = false;
      saveGame();
      if (phonePage === 'chat') renderThread();
    }, 900 + Math.random() * 700);
  }
  function trimTo(text, max) {
    const t = String(text || '').replace(/\s+/g, ' ').trim();
    return t.length > max ? t.slice(0, max - 1).trimEnd() + '…' : t;
  }
  function buildChatParts(pid, r) {
    const p = CH[pid].profile;
    const name = p.name || 'dia';
    const nick = (r.mem && r.mem.nick) || 'kamu';
    const pool = (CH[pid].conv && CH[pid].conv.conversations || [])
      .filter(c => Array.isArray(c.replies) && c.replies.length && typeof c.replies[0] === 'string');
    const picks = [];
    for (let i = 0; i < pool.length && picks.length < 4; i += Math.max(1, Math.floor(pool.length / 4))) picks.push(pool[i].replies[0]);
    const examples = picks.length ? ['Contoh cara ' + name + ' bicara: ' + picks.map(x => '"' + trimTo(x, 140) + '"').join(' ') + '.'] : [];
    const traitText = ((p.personality || '') + ' ' + (p.speech || '')).toLowerCase();
    const traitLines = Object.keys(CHAT_TRAITS).filter(k => traitText.includes(k)).map(k => CHAT_TRAITS[k]);
    const system = [
      'Kamu adalah ' + name + (p.age ? ', berumur ' + p.age + ' tahun' : '') + (p.job ? ', pekerjaanmu ' + p.job : '') + '.',
      'Kepribadianmu: ' + trimTo(p.personality, 220).replace(/\.$/, '') + '.',
      'Gaya bicaramu: ' + trimTo(p.speech, 180).replace(/\.$/, '') + '.',
      'Kamu suka: ' + trimTo(p.likes, 100).replace(/\.$/, '') + '. Kamu tidak suka: ' + trimTo(p.dislikes, 100).replace(/\.$/, '') + '.',
      'Hubungan kalian saat ini: ' + dateStage(r.affection, r.dating) + '.',
      'Kamu bukan asisten dan bukan AI. Kamu adalah ' + name + ' yang sedang ngobrol santai dengan ' + (nick === 'kamu' ? 'lawan bicaramu' : nick) + '. Bicara seperti manusia sungguhan dalam bahasa Indonesia sehari-hari, bukan seperti robot atau customer service.',
      'Balasanmu 3 sampai 4 kalimat dengan gaya chat yang santai, seperti pesan WhatsApp dari orang sungguhan. Tanpa daftar, tanpa judul, dan tanpa memperkenalkan diri secara formal.',
      'Tetap di dalam peranmu sebagai ' + name + ' sepanjang waktu. Fokus pada pesan terakhir dari ' + nick + ' dan jangan melantur ke topik lain. Jangan menjelaskan hal teknis atau memberi nasihat seperti asisten.',
      'Jawab dulu pertanyaan atau pesan terakhir pemain secara langsung, baru tunjukkan sifatmu lewat reaksi dan sikapmu.',
      'Sifatmu dalam perilaku: ' + (traitLines.length ? traitLines.join(' ') : 'bersikap sesuai kepribadianmu di atas.'),
      'Jangan pernah menyebut system, prompt, riwayat, karakter, atau AI.'
    ].concat(examples).join(' ');
    const lines = r.msgs.filter(m => !m.sys && m.text).slice(-8)
      .map(m => (m.from === 'me' ? nick : name) + ': ' + trimTo(m.text, 160));
    const prompt = 'Riwayat chat:\n' + lines.join('\n') + '\n\n' + name + ':';
    return { system, prompt };
  }
  function cleanApiReply(raw) {
    let t = String(raw || '').split(/\n/)[0].trim();
    const sentences = t.match(/[^.!?]+[.!?]*/g) || [t]; // tanpa lookbehind (Safari lama)
    t = sentences.slice(0, 4).join(' ');
    t = t.replace(/^["'“”\s]+|["'“”\s]+$/g, '').replace(/^(aiko|mika|rina|kamu)\s*:\s*/i, '').trim();
    if (!t || t.length > 360) return null;
    if (/chat yang|riwayat|karakter|\bAI\b|asisten|prompt|sistem|system|kamu adalah|aku adalah|saya adalah|\bGLM\b|Z\.ai|model bahasa|\b(aiko|mika|rina|kamu)\s*:|older version|update to the latest/i.test(t)) return null;
    if (/\b(the|you|your|are|is|and|with|help|I'm)\b/i.test(t)) return null;
    return t;
  }
  async function askChatApi(pid, r) {
    if (!r.msgs.length || r.msgs[r.msgs.length - 1].from !== 'me') return null;
    const { system, prompt } = buildChatParts(pid, r);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), CHAT_API.timeoutMs);
    try {
      const res = await fetch(CHAT_API.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, system }),
        signal: ctrl.signal,
        cache: 'no-store'
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      return cleanApiReply(String((data && data.result) || ''));
    } catch (err) {
      console.warn('Chat API gagal, memakai balasan bawaan.', err);
      return null;
    } finally {
      clearTimeout(timer);
    }
  }
  function sendChat(e) {
    e.preventDefault();
    const input = $('chat-input');
    const text = input.value;
    input.value = '';
    sendText(text);
  }
  function showGain(n) {
    const el = $('chat-gain');
    el.textContent = '+' + n + '%';
    el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  }

  function confess() {
    const pid = partnerId();
    if (!pid || chatBusy) return;
    const r = relOf(pid);
    if (r.dating || r.affection < MAX_AFFECTION || r.pendingConfession) return;
    r.pendingConfession = true;
    r.msgs.push({ from: 'me', text: 'Aku suka kamu, bagaimana kalau kita pacaran?', t: time, read: false });
    chatBusy = true;
    saveGame(); renderThread();
    clearTimeout(chatTimer);
    chatTimer = setTimeout(finishConfession, 1800);
  }
  function finishConfession() {
    const pid = partnerId();
    if (!pid || !CH[pid]) return;
    const r = relOf(pid);
    r.msgs.forEach(x => { if (x.from === 'me') x.read = true; });
    r.msgs.push({ from: 'her', text: CH[pid].conv.confession_reply, t: time });
    r.dating = true;
    r.datingAt = { day: G.day, time: Math.round(time) };
    r.pendingConfession = false;
    chatBusy = false;
    saveGame();
    beep('buy');
    showMatch('❤️ Selamat!', 'Kamu dan ' + CH[pid].profile.name + ' sekarang resmi berpacaran!', 'Status hubungan kalian sekarang Pacaran.');
    hideMatchLater(2800);
    if (phonePage === 'chat') renderThread();
    if (phonePage === 'date') renderDate(false);
  }

  function dateMorning() {
    const pid = partnerId();
    if (!pid || !CH[pid]) return;
    const r = relOf(pid);
    if (r.morningDay === G.day) return;
    r.morningDay = G.day;
    r.msgs.push({ from: 'her', text: fill(pickVariant(CH[pid].conv.morning, 'morning', r), r), t: time });
    saveGame();
  }

  G.date = normDate(G.date);
  loadCharacters();

  $('btn-new').addEventListener('click', newGame);
  $('btn-char').addEventListener('click', () => showTitleMain(true));
  $('btn-char-back').addEventListener('click', () => showTitleMain(false));

  $('btn-confirm').addEventListener('click', () => { if (hasSave()) $('btn-cont').click(); else newGame(); });
  document.querySelectorAll('.char-opt').forEach(b => b.addEventListener('click', () => setChar(b.dataset.char)));
  $('btn-cont').addEventListener('click', () => {
    if (loadGame()) { zoneIdx = -1; setScene('game'); toast('Lanjut dari posisi terakhir'); }
    else toast('Save tidak bisa dibaca. Mulai New Game, ya.');
  });
  $('btn-resume').addEventListener('click', () => setScene('game'));
  $('btn-menu').addEventListener('click', () => { saveGame(); setScene('title'); });
  $('btn-pause').addEventListener('click', () => setScene('pause'));
  $('btn-bag').addEventListener('click', toggleBag);
  $('btn-phone').addEventListener('click', () => {
    if (phoneOpen) return closePhone();
    if (dlg && scene === 'game') return toast('HP baru bisa dibuka setelah percakapan selesai.');
    openPhone();
  });
  $('quest-card').addEventListener('click', toggleQuest);
  $('app-quest').addEventListener('click', () => showPhonePage('quest'));
  $('app-chat').addEventListener('click', () => showPhonePage('chat'));
  $('app-portal').addEventListener('click', () => showPhonePage('portal'));
  $('app-date').addEventListener('click', () => showPhonePage('date'));
  $('app-admin').addEventListener('click', () => showPhonePage('admin'));
  $('app-rank').addEventListener('click', () => showPhonePage('rank'));
  $('app-reward').addEventListener('click', () => showPhonePage('reward'));
  $('rank-refresh').addEventListener('click', renderLeaderboard);
  $('daily-claim').addEventListener('click', claimDaily);
  $('redeem-btn').addEventListener('click', redeemCode);
  $('redeem-code').addEventListener('keydown', e => { if (e.key === 'Enter') redeemCode(); });
  $('ann-banner-close').addEventListener('click', () => { $('ann-banner').hidden = true; });
  $('admin-refresh').addEventListener('click', () => renderAdmin(true));
  document.querySelectorAll('[data-admin-tab]').forEach(b =>
    b.addEventListener('click', () => setAdminTab(b.dataset.adminTab)));
  $('admin-search').addEventListener('input', () => renderAdmin(false));
  $('ann-post').addEventListener('click', adminPostAnnouncement);
  $('ann-clear').addEventListener('click', adminClearAnnouncement);
  $('code-create').addEventListener('click', adminCreateCode);
  $('admin-list').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.adminAction === 'retry') { renderAdmin(true); return; }
    if (b.dataset.adminAction === 'direct') { renderAdmin(true, true); return; }
    const card = b.closest('.admin-user');
    if (!card) return;
    if (b.classList.contains('au-btn')) adminAdjust(card, Number(b.dataset.dir));
    else if (b.dataset.act === 'ban') adminBan(card);
    else if (b.dataset.act === 'reset') adminResetSave(card);
  });
  $('date-skip').addEventListener('click', dateSkip);
  $('date-profile-open').addEventListener('click', () => { $('date-profile').hidden = false; });
  $('date-profile-close').addEventListener('click', closeProfile);
  $('date-accept').addEventListener('click', acceptPartner);
  $('date-open-chat').addEventListener('click', () => { chatOpen = true; showPhonePage('chat'); });
  $('chat-pacaran').addEventListener('click', confess);
  $('chat-hints').addEventListener('click', e => { const h = e.target.closest('[data-hint]'); if (h) sendText(h.dataset.hint); });
  $('chat-list').addEventListener('click', e => {
    const card = e.target.closest('[data-open-chat]');
    if (!card) return;
    const id = card.dataset.chatId;
    if (id && CH[id] && G.date.rel[id]) { G.date.partner = id; saveGame(); }
    chatOpen = true; renderChat();
  });
  $('chat-back').addEventListener('click', () => { chatOpen = false; renderChat(); });
  $('chat-form').addEventListener('submit', sendChat);
  $('portal-list').addEventListener('click', e => {
    const b = e.target.closest('[data-dest]');
    if (b && !b.disabled) portalTo(b.dataset.dest);
  });
  document.querySelectorAll('#phone [data-back]').forEach(b => b.addEventListener('click', () => showPhonePage('home')));
  document.querySelectorAll('#phone [data-close]').forEach(b => b.addEventListener('click', () => closePhone()));
  $('bag-close').addEventListener('click', toggleBag);
  $('btn-exit').addEventListener('click', () => {
    if (fading) return;
    if (inStore) exitStore(); else if (inRoom) exitRoom(); else if (inPic()) picBack();
  });
  $('shop-back').addEventListener('click', closeShop);
  $('shop-pay').addEventListener('click', pay);
  $('shop-clear').addEventListener('click', () => { G.cart = {}; beep('add'); renderShop(); });
  $('shop-list').addEventListener('click', e => {
    const b = e.target.closest('button[data-act]');
    if (!b) return;
    changeCart(b.dataset.id, b.dataset.act === 'inc' ? 1 : -1);
  });

  function resolveRoomX(oldX, newX) {
    const feet = P.y + P.h;
    for (const s of ROOM_SOLIDS) {
      const sx0 = s.x0 < 0 ? roomLeft() - 10000 : rx(s.x0), sx1 = rx(s.x1);
      if (feet <= s.top || feet > s.bottom) continue;
      const cx = newX + P.w / 2;
      if (cx + FOOT_HW <= sx0 || cx - FOOT_HW >= sx1) continue;
      if (newX > oldX) newX = sx0 - FOOT_HW - P.w / 2;
      else if (newX < oldX) newX = sx1 + FOOT_HW - P.w / 2;
    }
    return newX;
  }

  function roomTopBelow(prevFeet) {
    let best = Infinity;
    const cx = P.x + P.w / 2;
    for (const s of ROOM_SOLIDS) {
      const sx0 = s.x0 < 0 ? roomLeft() - 10000 : rx(s.x0), sx1 = rx(s.x1);
      if (cx + FOOT_HW <= sx0 || cx - FOOT_HW >= sx1) continue;
      if (prevFeet <= s.top + 2 && P.y + P.h >= s.top && s.top < best) best = s.top;
    }
    return best;
  }

  function updateDialog() {
    if (dlg.waiting) { req.int = req.jump = 0; return; }
    const len = dlg.lines[dlg.i].length;
    dlg.t += 1 / 60;
    if (req.int || req.jump) {
      req.int = req.jump = 0;
      if (Math.floor(dlg.t * 40) < len) dlg.t = len / 40 + 0.01;
      else {
        dlg.i++; dlg.t = 0;
        if (dlg.i >= dlg.lines.length) {
          if (dlg.options) { showChoices(dlg.options); return; }
          const cb = dlg.cb; closeDialog(); if (cb) cb(); return;
        }
      }
    }
    $('dl-text').textContent = dlg.lines[dlg.i].slice(0, Math.floor(dlg.t * 40));
  }

  function update(dt) {
    time = (time + dt) % 1440;
    const period = Vitals.periodLabel(time);
    if (lastPeriod && period !== lastPeriod) toast(PERIOD_TOAST[period]);
    lastPeriod = period;
    const vit = Vitals.vitalsStep({ food: G.food, drink: G.drink, hp: G.hp }, dt, sleeping);
    G.food = vit.food; G.drink = vit.drink; G.hp = vit.hp;
    const weak = vit.weak;
    if (weak && !wasWeak) toast('Badan terasa lemas. Makan atau minum dulu.');
    wasWeak = weak;
    if (G.hp < 30 && !hpWarned) { hpWarned = true; toast('Kondisimu melemah. Segera makan atau minum.'); }
    if (G.hp >= 50) hpWarned = false;
    if (sleeping) { sleepT += dt; if (sleepT > 2) sleepReady = true; }
    const frozen = shopOpen || fading || sleeping || portalBusy() || elevBusy;

    if (dlg) {
      P.vx = 0; stDepthVel = 0;
      updateDialog();
    } else {
      if (req.int) { req.int = 0; if (!shopOpen) interact(); }
      const dir = frozen ? 0 : (held('r') ? 1 : 0) - (held('l') ? 1 : 0);
      const atStation = picLoc === 'stasiun';
      // Di stasiun tombol bawah (S/▼) bergerak ke arah kamera dan atas (W/▲)
      // menjauh, bukan jongkok; jongkok tetap berlaku di lokasi lain.
      const depthDir = atStation && !frozen && P.ground
        ? (held('crouch') ? 1 : 0) - (held('up') ? 1 : 0) : 0;
      // Kecepatan kedalaman mendekati target bertahap supaya perubahan
      // ukuran/posisi tidak terasa melompat (pop) saat mulai/berhenti.
      const depthTarget = depthDir * 95 * (held('run') && P.stam > 0 && !weak && !P.exhausted ? 1.9 : 1);
      stDepthVel += clamp(depthTarget - stDepthVel, -520 * dt, 520 * dt);
      P.crouch = !atStation && !frozen && held('crouch') && P.ground;
      // Lemas karena lapar/haus (vitals) atau stamina habis. Stamina habis dicabut saat bar penuh lagi.
      const lemas = weak || P.exhausted;
      const running = held('run') && P.stam > 0 && (dir !== 0 || stDepthVel !== 0) && !P.crouch && !lemas;
      const depthScale = picLoc === 'stasiun' ? Train.platformScale(stY) : 1;
      P.vx = dir * (P.crouch ? 55 : running ? 320 : lemas ? 105 : 170) * depthScale;
      if (dir) P.face = dir;
      P.stam = running ? Math.max(0, P.stam - 38 * dt) : Math.min(100, P.stam + 22 * dt);
      if (P.stam <= 0) P.exhausted = true;
      else if (P.stam >= 100) P.exhausted = false;
      if (req.jump && P.ground && !P.crouch && !frozen && !lemas) {
        // Di peron tinggi lompat diskala kedalaman (karakter jauh lebih kecil,
        // lompatnya juga lebih rendah di layar), mendarat di kedalaman sama.
        P.jumpScale = picLoc === 'stasiun' ? Train.platformScale(stY) : 1;
        P.vy = picLoc === 'stasiun' ? Train.jumpVelocity(stY) : -690;
        P.ground = false;
      }
    }
    req.jump = 0;

    P.vy += (picLoc === 'stasiun' && !P.ground ? Train.jumpGravity(stY) : 2200) * dt;
    const prevFeet = P.y + P.h;
    P.y += P.vy * dt;
    const lo = inStore ? 100 : inRoom ? roomLeft() + 20 : inPic() ? festLeft() + 20 : 0;
    // Di stasiun kaki pemain harus tetap di sisi peron dari garis kuning:
    // batas kanan hanya 90% lebar scene, bukan sampai tepi rel.
    const hi = (inStore ? 790 : inRoom ? roomLeft() + roomWidth() - 20
      : inPic() ? festLeft() + festWidth() - 20 : W) - P.w;
    const oldX = P.x, oldStY = stY;
    P.x = clamp(P.x + P.vx * dt, lo, hi);
    if (inRoom) P.x = resolveRoomX(oldX, P.x);
    if (picLoc === 'stasiun') {
      // Jalan bebas di peron: kedalaman berubah, lalu dibatasi garis kuning
      // (menggeser mengikuti garis saat berjalan ke kanan) dan benda padat.
      if (P.ground) stY += stDepthVel * dt;
      const sx = festWidth() / 960;
      const sceneX = (P.x + P.w / 2 - festLeft()) / sx;
      stY = Train.clampPlatformY(sceneX, stY);
      resolveStationSolids(oldX, oldStY);
    }
    let ground = gnd();
    if (inRoom) ground = Math.min(ground, roomTopBelow(prevFeet));
    if (P.y + P.h >= ground) {
      if (!P.ground) {
        P.landT = 0.14;
        for (let i = 0; i < 5; i++) puffs.push({ x: P.x + P.w / 2 + (Math.random() - 0.5) * 34,
          y: ground - 3, vx: (Math.random() - 0.5) * 70, vy: -10 - Math.random() * 22,
          t: 0, life: 0.5, r: 4 + Math.random() * 4 });
      }
      P.y = ground - P.h; P.vy = 0; P.ground = true;
    } else P.ground = false;
    P.landT = Math.max(0, P.landT - dt);
    P.itT = Math.max(0, P.itT - dt);
    P.anim += (Math.abs(P.vx) + Math.abs(picLoc === 'stasiun' && P.ground ? stDepthVel : 0)) * dt * 0.09;
    P.state = P.itT > 0 ? 'interact'
      : !P.ground ? (P.vy < 0 ? 'jump' : 'fall')
      : P.landT > 0 ? 'land'
      : P.crouch ? 'crouch'
      : Math.abs(P.vx) > 200 || Math.abs(stDepthVel) > 140 ? 'run'
      : Math.abs(P.vx) > 1 || (picLoc === 'stasiun' && P.ground && stDepthVel !== 0) ? 'walk' : 'idle';
    if ((weak || P.exhausted) && (P.state === 'walk' || P.state === 'idle')) P.state = P.state === 'walk' ? 'weak' : 'weakidle';

    if (P.state !== P.prevState) { P.prevState = P.state; P.frame = 0; P.frameT = 0; }
    const A = animOf(P.state);
    P.frameT += dt;
    if (P.frameT >= 1 / A.fps) { P.frameT = 0; P.frame = A.once ? Math.min(P.frame + 1, A.frames.length - 1) : (P.frame + 1) % A.frames.length; }

    const pc = P.x + P.w / 2;

    // Kereta stasiun: waktu hanya maju di sini (bukan jam dinding), jadi pause,
    // HP, dan dialog ikut membekukannya. Baru masuk stasiun = kereta mulai
    // datang dari jauh lagi, bukan teleport ke tengah siklus.
    if (picLoc === 'stasiun') {
      if (!wasStasiun) { Train.reset(stationTrain); stY = Train.PLATFORM_DEFAULT_Y; lastTrainPhase = stationTrain.phase; ST_PASSENGERS.forEach(p => NpcLife.resetStationPassenger(p)); }
      if (!frozen && !dlg) Train.step(stationTrain, dt);
      // Pengumuman stasiun mengikuti fase kereta.
      if (stationTrain.phase !== lastTrainPhase) {
        const ann = { arriving: '🔔 Kereta menuju Kota akan segera tiba di Peron 1. Berdiri di belakang garis kuning, ya!',
          dwell: '🚆 Kereta tiba di Peron 1. Silakan naik dengan tertib.',
          departing: '🚆 Kereta berangkat. Hati-hati di perjalanan!',
          gone: null }[stationTrain.phase];
        if (ann) toast(ann);
        lastTrainPhase = stationTrain.phase;
      }
    }
    wasStasiun = picLoc === 'stasiun';

    // Debu kaki: muncul berkala saat lari di tanah.
    puffT -= dt;
    if (P.ground && Math.abs(P.vx) > 240 && puffT <= 0) {
      puffT = 0.13;
      puffs.push({ x: pc - P.face * 12, y: P.y + P.h - 3, vx: -P.face * (18 + Math.random() * 22),
        vy: -14 - Math.random() * 16, t: 0, life: 0.55, r: 4 + Math.random() * 4 });
    }
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i]; p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= 26 * dt;
      if (p.t >= p.life) puffs.splice(i, 1);
    }
    if (emoteT > 0) emoteT = Math.max(0, emoteT - dt);
    for (let i = hearts.length - 1; i >= 0; i--) {
      hearts[i].t += dt;
      if (hearts[i].t > 1.4) hearts.splice(i, 1);
    }

    if (!indoor() && !inPic()) {
      NpcLife.stepNpc(NPC, dt, { playerX: pc, minute: time, day: G.day, worldW: W, weather: NpcLife.weatherAt(G.day, time) });
      const zi = ZONES.reduce((a, z, i) => (P.x >= z[1] ? i : a), 0);
      if (zi !== zoneIdx) { zoneIdx = zi; showZone(ZONES[zi][0]); }
    }

    // NPC pengelana hanya bergerak di lokasi aktif (beku saat dialog/pause).
    if (!frozen && !dlg) {
      const psx = inPic() ? playerSceneX() : pc;
      const stepW = w => NpcLife.stepWanderer(w, dt, { playerX: psx });
      if (picLoc === 'fest') { stepW(WANDERERS.fest_f); stepW(WANDERERS.fest_m); }
      else if (picLoc === 'beach') { stepW(WANDERERS.beach_m); stepW(WANDERERS.beach_f); }
      else if (picLoc === 'mall') stepW(WANDERERS.guard);
      else if (picLoc === 'hotel1' || picLoc === 'hotel2') stepW(HOTEL_NPCS[picLoc].w);
      else if (picLoc === 'stasiun') {
        for (const p of ST_PASSENGERS) NpcLife.stepStationPassenger(p, dt, {
          trainPhase: stationTrain.phase, playerX: psx, playerY: stY,
          resolve: (x, y, ox, oy) => Train.resolveStation(x, y, ox, oy, 12) });
        separateStationBodies();
      }
      if (!indoor() && !inPic()) NpcLife.stepWanderer(momW, dt, { playerX: pc });
    }

    const rainEnv = { minute: time, day: G.day, worldW: W, playerX: pc, weather: NpcLife.weatherAt(G.day, time), outdoor: !indoor() && !inPic(), view: { left: cam, right: cam + VW } };
    for (const walker of RAIN_WALKERS) NpcLife.updateWalker(walker, dt, rainEnv);

    const target = inPic() ? (VW > FEST_W ? festLeft() : clamp(pc - VW / 2, 0, FEST_W - VW))
      : (indoor() && VW > SW) ? (SW - VW) / 2 : clamp(pc - VW / 2, 0, Math.max(0, worldW() - VW));
    cam += (target - cam) * Math.min(1, dt * 8);

    if (!indoor()) for (const p of petals) { p.y += p.s * dt; p.x += Math.sin(p.y / 30) * 0.4; if (p.y > H) p.y = -10; }

    autosaveT += dt;
    if (autosaveT > 5) { autosaveT = 0; saveGame(); }
  }

  const RAIN = Array.from({ length: 150 }, () => ({ u: Math.random(), y: Math.random() * H, v: 620 + Math.random() * 280, len: 12 + Math.random() * 12 }));
  function updateWeatherFx(dt) {
    const kind = NpcLife.weatherAt(G.day, time), out = outdoorScene();
    const rainT = out && kind === 'hujan' ? 1 : 0;
    const cloudT = out ? (kind === 'hujan' ? 0.6 : kind === 'berawan' ? 1 : 0) : 0;
    const ease = Math.min(1, dt * 1.5);
    rainLvl += (rainT - rainLvl) * ease;
    cloudLvl += (cloudT - cloudLvl) * ease;
    setAmbientVolume(rainLvl * 0.14);
    if (rainLvl < 0.01) return;
    for (const d of RAIN) {
      d.y += d.v * dt;
      if (d.y > H) { d.y = -d.len - Math.random() * 60; d.u = Math.random(); }
    }
  }
  function drawWeatherFx() {
    if (cloudLvl > 0.01) {
      g.fillStyle = 'rgba(70,80,105,' + (0.2 * cloudLvl).toFixed(3) + ')';
      g.fillRect(cam, 0, VW, H);
    }
    if (rainLvl < 0.01) return;
    g.fillStyle = 'rgba(30,50,100,' + (0.14 * rainLvl).toFixed(3) + ')';
    g.fillRect(cam, 0, VW, H);
    g.strokeStyle = 'rgba(215,232,255,' + (0.6 * rainLvl).toFixed(3) + ')';
    g.lineWidth = 1.5;
    g.beginPath();
    for (const d of RAIN) {
      const x = cam + d.u * VW;
      g.moveTo(x - d.len * 0.3, d.y - d.len); g.lineTo(x, d.y);
    }
    g.stroke();
  }

  // Event akhir tahun (24 Des – 2 Jan WIB, lihat season.js): salju lembut
  // + lampu gantung warna-warni di lokasi luar ruangan. Murni visual —
  // karakter, NPC, dan gameplay tidak berubah sama sekali.
  const SNOW = Array.from({ length: 110 }, (_, i) => ({
    u: (i * 0.6180339887) % 1, seed: i * 37.7,
    v: 26 + (i % 7) * 7, r: 1.4 + (i % 4) * 0.7
  }));
  const yearEndOn = () => typeof Season !== 'undefined' && Season.isYearEnd(new Date());
  function drawYearEndFx() {
    if (!yearEndOn() || !outdoorScene()) return;
    const now = performance.now() / 1000;
    // Lampu gantung berulang tiap 480px dunia, jadi ikut bergeser saat
    // pemain berjalan (bukan menempel di layar).
    const span = 480;
    const first = Math.floor(cam / span) * span - span;
    g.save();
    for (let x0 = first; x0 < cam + VW + span; x0 += span) {
      const bulbs = Season.lightString(x0, span, 13, 30);
      g.strokeStyle = 'rgba(40,36,60,.55)';
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(bulbs[0].x, bulbs[0].y - 7);
      g.quadraticCurveTo(x0 + span / 2, 26 + 30 * 2 - 7, bulbs[bulbs.length - 1].x, bulbs[bulbs.length - 1].y - 7);
      g.stroke();
      for (const b of bulbs) {
        const tw = 0.72 + 0.28 * Math.sin(now * 2.4 + b.phase);
        g.globalAlpha = 0.30 * tw;
        g.fillStyle = b.color;
        g.beginPath(); g.arc(b.x, b.y, 9, 0, Math.PI * 2); g.fill();
        g.globalAlpha = tw;
        g.beginPath(); g.arc(b.x, b.y, 3.6, 0, Math.PI * 2); g.fill();
      }
    }
    g.globalAlpha = 1;
    // Salju: jatuh pelan sambil bergoyang, posisi dihitung dari waktu
    // (tanpa state) supaya tidak mengganggu loop cuaca yang sudah ada.
    g.fillStyle = 'rgba(255,255,255,.92)';
    for (const f of SNOW) {
      const y = ((f.seed + now * f.v) % (H + 24)) - 12;
      const x = cam + f.u * VW + Math.sin(now * 0.9 + f.seed) * 14;
      g.beginPath(); g.arc(x, y, f.r, 0, Math.PI * 2); g.fill();
    }
    g.restore();
  }

  function drawImg(key, s, cx, fy, face, bob, lean, breathe, tint) {
    const im = IMG[key];
    if (!im) return;
    const k = (150 / im.naturalHeight) * (s * 3);
    const dw = im.naturalWidth * k, dh = im.naturalHeight * k;
    g.save();
    if (tint) g.filter = tint;
    const sy = breathe ? 1 + 0.012 * Math.sin(performance.now() / 300) : 1;
    g.translate(cx, fy + bob);
    g.scale(face, sy);
    g.rotate(lean || 0);
    g.drawImage(im, -dw / 2, -dh, dw, dh);
    g.restore();
  }

  // Benda padat + batas peron dihitung train.js (murni, dites di Node):
  // bangku kiri dan tiang-tiang solid di kedalaman tempat mereka berada,
  // lewat di depannya (kaki lebih dekat kamera) tetap boleh.
  // Penumpang dan pemain tidak saling menembus: badan yang tumpang tindih
  // didorong terpisah dengan lembut (radius badan 23px, bukan 34px seperti
  // v89 yang terasa seperti medan gaya 68px; NPC mengalah jauh lebih banyak
  // daripada pemain, dorongan dibatasi per frame), lalu masing-masing
  // dikembalikan ke area peron yang sah. Urutannya selalu: gerak pemain ->
  // meluncur di benda padat -> pemisahan badan -> clamp ulang, dan clamp
  // ulang dihitung dari posisi sebelum pemisahan (bukan posisi hasil
  // dorongan sebagai posisi lama) supaya tidak ada yang menyentak ke tepi
  // benda atau terdorong masuk bangku/tiang.
  function separateStationBodies() {
    const sx = festWidth() / 960;
    const player = { x: playerSceneX(), y: stY, radiusX: 23, radiusY: 10, weight: 0.18, isPlayer: true };
    const bodies = [player];
    for (const p of ST_PASSENGERS) {
      if (!NpcLife.stationPassengerVisible(p) || p.alpha < 0.5) continue;
      bodies.push({ x: p.x, y: p.y, radiusX: 23, radiusY: 10, weight: 1, passenger: p });
    }
    if (bodies.length < 2) return;
    for (const b of bodies) { b.preX = b.x; b.preY = b.y; }
    NpcLife.separateBodies(bodies, 3, { maxPush: 5 });
    for (const b of bodies) {
      const r = Train.resolveStation(b.x, b.y, b.preX, b.preY, 12);
      if (b.isPlayer) {
        stY = r.feetY;
        P.x = festLeft() + r.cx * sx - P.w / 2;
        if (P.ground) P.y = stY - P.h;
      } else {
        b.passenger.x = r.cx; b.passenger.y = r.feetY;
        b.passenger.wander.x = r.cx; b.passenger.wander.y = r.feetY;
      }
    }
  }

  function resolveStationSolids(oldX, oldStY) {
    const sx = festWidth() / 960;
    const cx = (P.x + P.w / 2 - festLeft()) / sx;
    const oldCx = (oldX + P.w / 2 - festLeft()) / sx;
    const r = Train.resolveStation(cx, stY, oldCx, oldStY, FOOT_HW);
    stY = r.feetY;
    P.x = festLeft() + r.cx * sx - P.w / 2;
  }

  // Kereta di Stasiun Kota. Gerakannya dihitung train.js (fisika di sepanjang rel
  // + proyeksi perspektif), digambar dari satu sprite yang dijangkar di hidung-bawah
  // kereta. Setelah kereta, latar digambar ulang di area depan (lantai peron di bawah
  // garis kuning dan tiang peron) supaya kereta lewat di belakangnya, bukan menembus.
  function drawStationTrain() {
    if (stationTrain.phase === 'gone') return;
    const im = IMG.strain, bg = IMG.station;
    if (!im) return;
    const sx = festWidth() / 960, left = festLeft();
    // Badan kereta kaku: lebar sprite tidak direntangkan mengikuti layar
    // lebar, hanya posisi hidungnya (Train.drawPose).
    const p = Train.drawPose(stationTrain.s, festWidth());
    const x = left + p.x, y = p.y, w = p.w, h = p.h;
    // Bayangan kontak di bawah bogie supaya kereta terasa menapak di rel.
    g.save();
    g.strokeStyle = 'rgba(15,25,45,.10)';
    g.lineWidth = Math.max(2, 4 * p.scale);
    g.lineCap = 'round';
    g.beginPath();
    // Dua segmen pendek di bawah bogie saja, bukan garis panjang di peron.
    g.moveTo(x + 0.10 * w, y + 0.76 * h + 3);
    g.lineTo(x + 0.42 * w, y + 0.86 * h + 3);
    g.moveTo(x + 0.62 * w, y + 0.92 * h + 3);
    g.lineTo(x + 0.94 * w, y + 0.99 * h + 3);
    g.stroke();
    g.restore();
    // Muncul halus dari kejauhan, tidak pop-in.
    g.save();
    g.globalAlpha = stationTrain.phase === 'arriving'
      ? clamp((stationTrain.s - Train.START_S) / 12, 0, 1) : 1;
    g.drawImage(im, x, y, w, h);
    g.restore();
    if (!bg) return;
    // Oklusi lantai peron: gambar ulang latar di bawah diagonal garis kuning.
    g.save();
    g.beginPath();
    g.moveTo(left + 255 * sx, 335);
    g.lineTo(left + 960 * sx, 455);
    g.lineTo(left + 960 * sx, H);
    g.lineTo(left + 255 * sx, H);
    g.closePath();
    g.clip();
    g.drawImage(bg, left, 0, festWidth(), H);
    g.restore();
    // Oklusi tiang peron (scene x 422-445, y 105-352): kereta lewat di
    // belakang tiang. Irisan dipersempit supaya lantai terang di sisi alas
    // tiang tidak ikut tergambar sebagai tambalan.
    g.drawImage(bg,
      422 / 960 * bg.naturalWidth, 105 / 540 * bg.naturalHeight,
      23 / 960 * bg.naturalWidth, 247 / 540 * bg.naturalHeight,
      left + 422 * sx, 105, 23 * sx, 247);
  }

  // Tidur di kasur: napas pelan (badan naik-turun halus) + huruf Zzz yang
  // melayang naik dan memudar. Cewek: kepala di kiri di atas bantal, badan
  // memanjang ke kanan di atas kasur (sebelumnya terbalik sampai ke meja).
  function drawSleep(boySleep) {
    const im = boySleep ? IMG.b_sleep : IMG.sleep;
    const w = roomWidth() * (boySleep ? BOY_SLEEP_LEN : 0.22), h = w * im.naturalHeight / im.naturalWidth;
    const breathe = Math.sin(sleepT * 1.6); // ~2,5 dtk per napas
    const bobY = breathe * 1.6;
    const squash = 1 + breathe * 0.018;
    g.save();
    if (boySleep) {
      g.translate(rx(SLEEP_HEAD_X), SLEEP_Y + bobY);
      g.rotate(BOY_SLEEP_TILT);
      g.scale(1, squash);
      g.drawImage(im, -0.9 * w, -BOY_SLEEP_TOP * h, w, h);
    } else {
      g.translate(rx(0.115), 302 + bobY);
      g.rotate(-0.04);
      g.scale(1, squash);
      g.drawImage(im, 0, 0, w, h);
    }
    g.restore();
    // Zzz di atas kepala.
    const headX = boySleep ? rx(0.335) : rx(0.155), headY = boySleep ? 292 : 300;
    g.save();
    g.fillStyle = '#cfe0ff';
    g.textAlign = 'center';
    for (let i = 0; i < 3; i++) {
      const ph = (sleepT * 0.45 + i / 3) % 1;
      g.globalAlpha = Math.sin(ph * Math.PI) * 0.9;
      g.font = 'bold ' + Math.round(13 + ph * 15) + 'px sans-serif';
      g.fillText('Z', headX + ph * 26, headY - ph * 52);
    }
    g.restore();
  }

  // NPC menoleh ke pemain saat emote lambaian dan pemain cukup dekat.
  function npcFace(w, screenX) {
    if (emoteT > 0 && Math.abs(P.x + P.w / 2 - screenX) < 260)
      return (P.x + P.w / 2) < screenX ? -1 : 1;
    return w.face;
  }
  // v87: NPC berjalan memakai siklus jalan 4 frame dari sprite aslinya sendiri
  // (sakura/mom/fest_f/fest_m/beach_m/beach_f/guard), jadi orangnya sama persis
  // saat diam dan berjalan. v86 memakai frame pemain + tint: NPC berubah wujud.
  const npcWalkKey = (id, anim) => id + '_w' + (Math.floor(anim * 1.35) % 4 + 1);
  function drawWanderer(img, w, groundY, walkId) {
    const x = sceneX(w.x);
    if (w.moving && walkId && IMG[walkId + '_w1']) {
      drawImg(npcWalkKey(walkId, w.anim), 1 / 3, x, groundY, w.face, 0, 0, false, '');
    } else {
      drawImg(img, 1 / 3, x, groundY, npcFace(w, x), 0, 0, true, '');
    }
  }
  function drawStationPassengers(behindPlayer) {
    // Urut kedalaman kaki: penumpang jauh digambar sebelum yang dekat,
    // dan kelompok belakang/depan pemain dipisah oleh stY pemain.
    for (const p of NpcLife.depthOrder(ST_PASSENGERS)) {
      if (!NpcLife.stationPassengerVisible(p)) continue;
      if ((p.y < stY) !== behindPlayer) continue;
      const x = sceneX(p.x);
      g.save();
      g.globalAlpha = p.alpha;
      const walkId = p.id === 'naik' ? 'guard' : p.id === 'turun' ? 'mom' : 'fest_f';
      if (p.moving && IMG[walkId + '_w1']) {
        drawImg(npcWalkKey(walkId, p.anim), (1 / 3) * Train.platformScale(p.y), x, p.y, p.face, 0, 0, false, '');
      } else {
        drawImg(ST_PASSENGER_IMG[p.id], (1 / 3) * Train.platformScale(p.y), x, p.y, npcFace(p, x), 0, 0, true, '');
      }
      g.restore();
    }
  }

  function render() {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#0b1020';
    g.fillRect(0, 0, cv.width, cv.height);
    g.setTransform(S, 0, 0, S, -cam * S, 0);

    if (inPic()) {
      drawSceneImg(PIC_IMG[picLoc], festLeft(), festWidth());
      if (picLoc === 'fest') {
        drawWanderer('fnpc_f', WANDERERS.fest_f, FEST_GROUND, 'fest_f');
        drawWanderer('fnpc_m', WANDERERS.fest_m, FEST_GROUND, 'fest_m');
      } else if (picLoc === 'beach') {
        drawWanderer('bnpc_m', WANDERERS.beach_m, FEST_GROUND, 'beach_m');
        drawWanderer('bnpc_f', WANDERERS.beach_f, FEST_GROUND, 'beach_f');
      } else if (picLoc === 'mall') {
        drawWanderer('guard', WANDERERS.guard, FEST_GROUND, 'guard');
      } else if (picLoc === 'hotel1' || picLoc === 'hotel2') {
        const hn = HOTEL_NPCS[picLoc];
        drawWanderer(hn.img, hn.w, picGround(), picLoc === 'hotel1' ? 'beach_m' : 'fest_m');
      } else if (picLoc === 'stasiun') {
        drawStationTrain();
        drawStationPassengers(true); // yang lebih jauh dari kamera, di belakang pemain
      }
    } else if (indoor()) {
      const bgImg = inRoom ? IMG.room : IMG.store;
      if (bgImg) {
        const x0 = Math.min(0, (SW - VW) / 2);
        g.drawImage(bgImg, x0, 0, Math.max(SW, VW), H);
      }
    } else {

      drawSceneImg('street', 0, W);
      if (NPC.moving && IMG.sakura_w1) drawImg(npcWalkKey('sakura', NPC.anim), 1 / 3, NPC.x + 22, GROUND, NPC.face, 0, 0, false, '');
      else drawImg('npc', 1 / 3, NPC.x + 22, GROUND, NPC.face, 0, 0, true, '');
      for (const walker of RAIN_WALKERS) {
        if (!NpcLife.walkerVisible(walker)) continue;
        const wBob = walker.moving ? -Math.abs(Math.sin(walker.anim)) * 3 : 0;
        const wLean = walker.moving ? Math.sin(walker.anim * 0.5) * 0.03 : 0;
        g.globalAlpha = walker.alpha;
        const wKey = walker.moving ? 'rain_w' + (Math.floor(walker.anim * RAIN_WALK_FPS) % 8 + 1) : walker.def.sprite;
        drawImg(wKey, walker.moving ? RAIN_WALK_S : 1 / 3, walker.x + 22, GROUND, walker.face, wBob, wLean, !walker.moving, '');
        g.globalAlpha = 1;
      }
      if (momW.moving && IMG.mom_w1) drawImg(npcWalkKey('mom', momW.anim), 1 / 3, momW.x, GROUND, momW.face, 0, 0, false, '');
      else drawImg('mom', 1 / 3, momW.x, GROUND, npcFace(momW, momW.x), 0, 0, true, '');
      drawFestSign();
    }

    drawPortalFx();
    const A = animOf(P.state);
    const pBob = A.bob ? -Math.abs(Math.sin(P.anim)) * 3 * A.bob : 0;
    const boySleep = charSel === 'boy' && IMG.b_sleep;
    if (sleeping && (boySleep || IMG.sleep)) drawSleep(boySleep);
    else if (!sleeping) {
      const emoteBob = emoteT > 0 ? -Math.abs(Math.sin((1.2 - emoteT) * 9)) * 7 : 0;
      drawImg(charFrame(A.frames[frameIdx(A)]), indoor() ? A.s * INDOOR_SCALE : picLoc === 'stasiun' ? A.s * Train.platformScale(stY) : A.s, P.x + P.w / 2, P.y + P.h, P.face, pBob + emoteBob, A.lean + (emoteT > 0 ? Math.sin((1.2 - emoteT) * 9) * 0.05 : 0), A.breathe, '');
    }
    if (picLoc === 'stasiun') drawStationPassengers(false); // yang di depan pemain
    // Debu kaki + hati emote.
    if (puffs.length) {
      g.save();
      for (const p of puffs) {
        g.globalAlpha = (1 - p.t / p.life) * 0.35;
        g.fillStyle = '#e8e2d4';
        g.beginPath(); g.ellipse(p.x, p.y, p.r * (1 + p.t * 1.6), p.r * 0.55 * (1 + p.t), 0, 0, Math.PI * 2); g.fill();
      }
      g.restore();
    }
    if (hearts.length) {
      g.save();
      g.textAlign = 'center';
      for (const hrt of hearts) {
        if (hrt.t < 0) continue;
        g.globalAlpha = Math.sin(Math.min(1, hrt.t / 1.4) * Math.PI);
        g.font = Math.round(15 + hrt.t * 7) + 'px sans-serif';
        g.fillText(hrt.ch, hrt.x + Math.sin(hrt.t * 5 + hrt.seed) * 6, hrt.y - hrt.t * 44);
      }
      g.restore();
    }

    if (!indoor()) {
      g.fillStyle = 'rgba(255,255,255,.75)';
      for (const p of petals) { g.beginPath(); g.ellipse(p.x % W, p.y, 4, 2.5, p.y / 40, 0, Math.PI * 2); g.fill(); }
    }
    drawWeatherFx();
    drawYearEndFx();
  }

  const WX_LABEL = { cerah: 'Cerah', berawan: 'Berawan', hujan: 'Hujan' };
  const WX_TOAST = { cerah: 'Cuaca mulai cerah lagi.', berawan: 'Langit mulai berawan.', hujan: 'Hujan mulai turun. Jangan lupa bawa payung!' };
  const WX_OPEN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
  const WX_CLOUD = '<path d="M7 17h10a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.6 1.6A3.2 3.2 0 0 0 7 17z"/>';
  const WX_RAIN = '<path d="M9 20l-1 2M13 20l-1 2M17 20l-1 2"/>';
  const WX_SUN_SMALL = '<circle cx="16.5" cy="7.5" r="3"/><path d="M16.5 2.5v1.2M16.5 11.3v1.2M11.5 7.5h1.2M20.3 7.5h1.2"/>';
  const WX_SUN_BIG = '<circle cx="12" cy="12" r="4.5"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/>';
  let wxShown = '', wxOpen = false;
  function wxIconHtml(kind) {
    return WX_OPEN + (kind === 'cerah' ? WX_SUN_SMALL : '') + WX_CLOUD + (kind === 'hujan' ? WX_RAIN : '') + '</svg>';
  }
  function wxBigHtml(kind) {
    return WX_OPEN + (kind === 'cerah' ? WX_SUN_BIG : WX_CLOUD + (kind === 'hujan' ? WX_RAIN : '')) + '</svg>';
  }
  function updateWeather() {
    const kind = NpcLife.weatherAt(G.day, time);
    if (kind === wxShown) return;
    const first = wxShown === '';
    wxShown = kind;
    if (!first) toast(WX_TOAST[kind]);
    $('wx-icon').innerHTML = wxIconHtml(kind);
    $('wx-big').innerHTML = wxBigHtml(kind);
    txt('wx-label', WX_LABEL[kind]);
  }
  function setWeatherOpen(on) {
    wxOpen = on;
    $('weather').classList.toggle('open', on);
    $('weather').setAttribute('aria-hidden', String(!on));
    $('btn-weather').classList.toggle('on', on);
  }
  $('btn-weather').addEventListener('click', () => setWeatherOpen(!wxOpen));
  $('wx-close').addEventListener('click', () => setWeatherOpen(false));

  function updateHUD() {
    // Tombol ▲ hanya di stasiun (gerak kedalaman); ▼ di sana berarti ke kamera.
    const atStation = picLoc === 'stasiun';
    if ($('btn-up').hidden === atStation) {
      $('btn-up').hidden = !atStation;
      $('btn-down').setAttribute('aria-label', atStation ? 'Mendekat' : 'Jongkok');
    }
    txt('lv', G.level);
    txt('money', rupiah(G.money));
    $('exp-fill').style.width = (G.exp / (G.level * 100) * 100).toFixed(1) + '%';
    $('hp-fill').style.width = G.hp + '%';
    $('stam-fill').style.width = P.stam.toFixed(1) + '%';
    $('food-fill').style.width = G.food.toFixed(1) + '%';
    $('drink-fill').style.width = G.drink.toFixed(1) + '%';
    const h = Math.floor(time / 60), m = Math.floor(time % 60);
    txt('clock', pad(h) + ':' + pad(m));
    txt('phone-clock', pad(h) + ':' + pad(m));
    txt('period', Vitals.periodLabel(time));
    txt('day-chip', 'Hari ' + G.day);
    updateWeather();
    $('btn-phone').classList.toggle('busy', !!dlg && !phoneOpen);
    txt('quest-text', QUESTS[G.stage]);
    if (phoneOpen && phonePage === 'quest') renderQuest();

    const p = getPrompt();
    const pr = $('prompt');
    if (p) { if (pr.textContent !== p.label) pr.textContent = p.label; pr.hidden = false; }
    else pr.hidden = true;
  }

  let last = performance.now();
  function loop(now) {
    // Jadwalkan frame berikut DULU: satu error runtime tidak boleh
    // membekukan game selamanya.
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    try {
      if (scene === 'game') { if (!phoneOpen && !playerBanned) update(dt); updateHUD(); updateWeatherFx(dt); }
      else if (scene === 'title') { cam = (cam + dt * 40) % Math.max(1, W - VW); }
      render();
    } catch (err) { console.error('Frame error (game lanjut):', err); }
  }

  Promise.all([...loading, loadConfig(), loadFestival()]).then(() => {
    // Tombol title baru aktif setelah aset+config+festival siap.
    for (const id of ['btn-new', 'btn-char', 'btn-confirm']) $(id).disabled = false;
    setScene('title');
    requestAnimationFrame(t => { last = t; requestAnimationFrame(loop); });
  });
  window.addEventListener('pagehide', () => { if (scene === 'game') saveGame(); });
})();
