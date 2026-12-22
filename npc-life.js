(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.NpcLife = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  const DAY_MINUTES = 1440;
  const BLOCK_MINUTES = 360;
  const NPC_HALF = 22;
  const WALK_SPEED = 55;
  const TALK_RADIUS = 160;
  const PAUSE_LIMIT = 6;
  const ARRIVE_EPS = 2;
  const AFF_MAX = 100;
  const TIER_MIN = [0, 10, 40];
  const TIER_NAME = ['kenalan', 'teman', 'akrab'];
  const PERIOD_INDEX = { pagi: 0, siang: 1, sore: 2, malam: 3 };
  const GAIN = { greeting: 1, smallTalk: 2, askDay: 2, askDirection: 0 };
  const GATED_KINDS = ['greeting', 'smallTalk', 'askDay', 'gift'];
  const LIKED_GAIN = 8;
  const NEUTRAL_GAIN = 2;
  const KINDS = ['greeting', 'smallTalk', 'askDay', 'askDirection', 'gift'];

  const SPOTS = {
    minimarket: { x: 0.12, label: 'Minimarket' },
    apartemen: { x: 0.31, label: 'Depan Apartemen' },
    taman: { x: 0.85, label: 'Area Pohon Sakura' },
    pulang: { x: 0.93, label: 'Jalan Pulang' }
  };

  const NPC_DEFS = [
    {
      id: 'sakura',
      name: 'Sakura',
      startX: 0.25,
      walk: [0.02, 0.98],
      spotByPeriod: { pagi: 'minimarket', siang: 'minimarket', sore: 'taman', malam: 'pulang' },
      activityByPeriod: {
        pagi: 'berjalan menuju minimarket',
        siang: 'bekerja di minimarket',
        sore: 'duduk santai di taman',
        malam: 'pulang ke rumah'
      },
      likes: ['chitato', 'milo', 'pocky'],
      canShelter: true
    }
  ];

  const LINES = {
    greeting: {
      pagi: ['Pagi! Udah sarapan belum?', 'Pagi-pagi udah jalan, ya.'],
      siang: ['Siang! Lagi cari sesuatu?', 'Panas banget ya siang ini.'],
      sore: ['Sore gini enak buat jalan santai.', 'Hai, lagi nikmatin sore?'],
      malam: ['Udah malam, hati-hati di jalan ya.', 'Malam! Mau pulang juga?']
    },
    smallTalk: {
      pagi: ['Udara pagi di sini seger banget.', 'Kadang aku suka datang lebih awal cuma buat lihat suasananya.'],
      siang: ['Kerjaan lumayan rame hari ini.', 'Kalau capek, duduk sebentar di bangku juga enak.'],
      sore: ['Pohon sakura di taman lagi cantik banget.', 'Aku suka suasana sore di sekitar sini.'],
      malam: ['Lampu-lampu jalan bikin tenang ya.', 'Besok mau ngapain?']
    },
    giftLiked: ['Wah, ini favoritku! Makasih banyak.', 'Kamu inget ya. Makasih, serius.'],
    giftNeutral: ['Makasih ya, aku hargai banget.', 'Wah, makasih. Lain kali aku balas.'],
    again: ['Kamu udah ngasih sesuatu hari ini, makasih ya.']
  };

  const WEATHER_LINES = {
    cerah: 'Cerah banget hari ini, sayang kalau dilewatin.',
    berawan: 'Langitnya agak mendung, mungkin bakal turun hujan.',
    hujan: 'Hujan gini, jangan lupa bawa payung ya.'
  };

  const EVENT_LINES = {
    festival: 'Festival sekolah rame banget hari ini!'
  };

  const WEAK_LINES = [
    'Kamu kelihatan lemas, lho. Udah makan atau minum belum?',
    'Wajahmu agak pucat. Istirahat dulu sebentar, ya.'
  ];

  const TIER_TONE = ['Salam kenal, ya.', 'Seneng deh ketemu kamu lagi.', 'Kamu udah kayak teman dekat buatku.'];
  const TIER_UP_LINE = ['', 'Kayaknya kita udah jadi teman, nih.', 'Kamu udah kayak sahabat buatku.'];

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const compact = list => list.filter(Boolean);
  const pick = (list, seed) => list[Math.abs(seed | 0) % list.length];
  const wrapMinute = minute => ((minute % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES;

  const hash01 = seed => {
    let t = Math.imul((seed | 0) ^ 0x9e3779b9, 0x85ebca6b);
    t ^= t >>> 13;
    t = Math.imul(t, 0xc2b2ae35);
    t ^= t >>> 16;
    return (t >>> 0) / 4294967296;
  };

  const periodOf = minute => {
    const m = wrapMinute(minute);
    if (m >= 1080 || m < 360) return 'malam';
    if (m >= 900) return 'sore';
    if (m >= 660) return 'siang';
    return 'pagi';
  };

  const weatherAt = (day, minute) => {
    const block = Math.floor(wrapMinute(minute) / BLOCK_MINUTES);
    const roll = hash01(day * 4 + block + 1000003);
    if (roll < 0.5) return 'cerah';
    if (roll < 0.8) return 'berawan';
    return 'hujan';
  };

  const spotFraction = (def, period, day) => {
    const base = SPOTS[def.spotByPeriod[period]].x;
    const jitter = (hash01(day * 97 + PERIOD_INDEX[period] * 13 + def.name.length) - 0.5) * 0.02;
    return clamp(base + jitter, def.walk[0], def.walk[1]);
  };

  const SHELTER_SPOT = 'minimarket';
  const shelterFraction = def => clamp(SPOTS[SHELTER_SPOT].x, def.walk[0], def.walk[1]);
  const sheltersNow = (npc, env) => !!npc.def.canShelter && env.weather === 'hujan' && periodOf(env.minute) !== 'malam';

  const retarget = (npc, minute, day, worldW) => {
    const period = periodOf(minute);
    npc.periodKey = period;
    const frac = npc.sheltered ? shelterFraction(npc.def) : spotFraction(npc.def, period, day);
    npc.targetPx = frac * worldW - NPC_HALF;
    npc.nearT = 0;
  };

  const createNpc = (def, worldW, minute, day) => {
    const npc = {
      def,
      id: def.id,
      x: def.startX * worldW - NPC_HALF,
      targetPx: 0,
      face: -1,
      dir: 1,
      moving: false,
      anim: 0,
      periodKey: '',
      nearT: 0,
      sheltered: false
    };
    retarget(npc, minute, day, worldW);
    return npc;
  };

  const resetNpc = (npc, worldW, minute, day) => {
    npc.sheltered = false;
    npc.x = npc.def.startX * worldW - NPC_HALF;
    npc.face = -1;
    npc.dir = 1;
    npc.moving = false;
    npc.anim = 0;
    retarget(npc, minute, day, worldW);
  };

  const placeNpc = (npc, minute, day, worldW) => {
    retarget(npc, minute, day, worldW);
    npc.x = npc.targetPx;
    npc.moving = false;
    npc.face = 1;
  };

  const stepNpc = (npc, dt, env) => {
    const shelter = sheltersNow(npc, env);
    if (shelter !== npc.sheltered) { npc.sheltered = shelter; retarget(npc, env.minute, env.day, env.worldW); }
    if (periodOf(env.minute) !== npc.periodKey) retarget(npc, env.minute, env.day, env.worldW);

    const centerX = npc.x + NPC_HALF;
    const toPlayer = env.playerX - centerX;
    const near = Math.abs(toPlayer) < TALK_RADIUS;
    npc.nearT = near ? npc.nearT + dt : 0;

    if (near && npc.nearT < PAUSE_LIMIT) {
      npc.moving = false;
      npc.face = toPlayer < 0 ? -1 : 1;
      return;
    }

    const gap = npc.targetPx - npc.x;
    if (Math.abs(gap) < ARRIVE_EPS) {
      npc.moving = false;
      return;
    }

    const dir = gap < 0 ? -1 : 1;
    const travel = Math.min(Math.abs(gap), WALK_SPEED * dt);
    npc.dir = dir;
    npc.face = dir;
    npc.moving = true;
    npc.x = clamp(npc.x + dir * travel, npc.def.walk[0] * env.worldW - NPC_HALF, npc.def.walk[1] * env.worldW - NPC_HALF);
    npc.anim += travel * 0.09;
  };

  const freshRelation = () => ({ aff: 0, seen: {} });

  const normalizeRelation = raw => {
    const src = raw && typeof raw === 'object' ? raw : {};
    const seen = {};
    if (src.seen && typeof src.seen === 'object') {
      for (const kind of KINDS) {
        const day = Math.floor(Number(src.seen[kind]));
        if (day > 0) seen[kind] = day;
      }
    }
    return { aff: clamp(Math.floor(Number(src.aff)) || 0, 0, AFF_MAX), seen };
  };

  const normalizeRelations = raw => {
    const out = {};
    for (const def of NPC_DEFS) out[def.id] = normalizeRelation(raw && raw[def.id]);
    return out;
  };

  const tierOf = aff => TIER_MIN.reduce((tier, min, i) => (aff >= min ? i : tier), 0);

  const directionLine = env => {
    const spot = SPOTS[env.destKey];
    if (!spot) return 'Maaf, aku juga nggak tahu tempat itu.';
    const destX = spot.x * env.worldW;
    if (Math.abs(destX - env.playerX) < 60) return 'Kamu udah dekat banget kok dengan ' + spot.label + '.';
    return 'Kalau mau ke ' + spot.label + ', arahnya ke ' + (destX < env.playerX ? 'kiri' : 'kanan') + ' dari sini.';
  };

  const buildLines = (def, kind, rel, env) => {
    const period = periodOf(env.minute);
    const tier = tierOf(rel.aff);
    const seed = env.day + tier * 7 + PERIOD_INDEX[period] * 3;
    const weatherLine = env.weather ? WEATHER_LINES[env.weather] : null;
    const eventLine = env.event ? EVENT_LINES[env.event] : null;
    if (kind === 'greeting') {
      const weakLine = env.weak ? pick(WEAK_LINES, seed) : null;
      return compact([pick(LINES.greeting[period], seed), weatherLine, eventLine, weakLine, TIER_TONE[tier]]);
    }
    if (kind === 'smallTalk') {
      return compact([pick(LINES.smallTalk[period], seed), weatherLine, eventLine]);
    }
    if (kind === 'askDay') {
      return compact([
        'Hari ini kamu gimana?',
        env.sheltered ? 'Lagi neduh dulu di sini, nunggu hujannya reda.' : 'Aku sekarang lagi ' + def.activityByPeriod[period] + '.',
        tier > 0 ? 'Makasih udah nanya, ya.' : null
      ]);
    }
    if (kind === 'askDirection') return [directionLine(env)];
    if (kind === 'gift') {
      return [pick(def.likes.includes(env.giftId) ? LINES.giftLiked : LINES.giftNeutral, seed)];
    }
    return [];
  };

  const talk = (def, relation, kind, env) => {
    const before = normalizeRelation(relation);
    if (kind === 'gift' && before.seen.gift === env.day) {
      return { ok: false, rel: before, lines: LINES.again, gained: 0, tierUp: false };
    }
    const base = kind === 'gift'
      ? (def.likes.includes(env.giftId) ? LIKED_GAIN : NEUTRAL_GAIN)
      : (GAIN[kind] || 0);
    const gated = GATED_KINDS.includes(kind);
    const gain = gated && before.seen[kind] === env.day ? 0 : base;
    const seen = gated ? Object.assign({}, before.seen, { [kind]: env.day }) : before.seen;
    const aff = clamp(before.aff + gain, 0, AFF_MAX);
    const next = { aff, seen };
    const tierUp = tierOf(aff) > tierOf(before.aff);
    const lines = buildLines(def, kind, next, env);
    if (tierUp) lines.push(TIER_UP_LINE[tierOf(aff)]);
    return { ok: true, rel: next, lines, gained: aff - before.aff, tierUp };
  };

  const WALKER_DEFS = [
    {
      id: 'payung-pria',
      sprite: 'rain_m',
      entryX: 0.02,
      walk: [0.02, 0.98],
      route: ['apartemen', 'taman', 'pulang']
    }
  ];
  const WALKER_FADE = 0.4;
  const WALKER_WAIT = 2;
  const MORNING_START = 360;
  const MORNING_END = 600;

  const isMorning = minute => {
    const m = wrapMinute(minute);
    return m >= MORNING_START && m < MORNING_END;
  };

  const rainWalkerWanted = env => env.weather === 'hujan' && isMorning(env.minute);

  const createWalker = (def, worldW) => ({
    def,
    x: def.entryX * worldW - NPC_HALF,
    wp: 0,
    step: 1,
    targetPx: 0,
    waitT: 0,
    face: 1,
    dir: 1,
    patrol: 1,
    moving: false,
    anim: 0,
    nearT: 0,
    alpha: 0,
    live: false
  });

  const createWalkers = worldW => WALKER_DEFS.map(def => createWalker(def, worldW));

  const walkerTargetPx = (walker, worldW) => SPOTS[walker.def.route[walker.wp]].x * worldW - NPC_HALF;

  const spawnWalker = (walker, worldW) => {
    walker.x = walker.def.entryX * worldW - NPC_HALF;
    walker.wp = 0;
    walker.step = 1;
    walker.waitT = 0;
    walker.nearT = 0;
    walker.face = 1;
    walker.patrol = 1;
    walker.moving = false;
    walker.anim = 0;
    walker.targetPx = walkerTargetPx(walker, worldW);
    walker.live = true;
  };

  const advanceWalker = walker => {
    const last = walker.def.route.length - 1;
    const next = walker.wp + walker.step;
    if (next < 0 || next > last) walker.step = -walker.step;
    walker.wp += walker.step;
  };

  // Batas x walker agar tetap di dalam layar pemain (env.view = {left, right} dalam px dunia).
  // Tanpa ini NPC bisa berjalan keluar layar lalu muncul lagi dari tepi.
  const VIEW_MARGIN = 60;
  const viewBounds = (walker, env) => {
    if (!env.view) return null;
    const walkLo = walker.def.walk[0] * env.worldW - NPC_HALF;
    const walkHi = walker.def.walk[1] * env.worldW - NPC_HALF;
    let lo = Math.max(walkLo, env.view.left + VIEW_MARGIN - NPC_HALF);
    let hi = Math.min(walkHi, env.view.right - VIEW_MARGIN - NPC_HALF);
    if (hi < lo) hi = lo = clamp((env.view.left + env.view.right) / 2 - NPC_HALF, walkLo, walkHi);
    return { lo, hi };
  };

  const updateWalker = (walker, dt, env) => {
    const wanted = rainWalkerWanted(env);
    const fade = dt / WALKER_FADE;
    walker.alpha = wanted ? Math.min(1, walker.alpha + fade) : Math.max(0, walker.alpha - fade);
    if (wanted && !walker.live) spawnWalker(walker, env.worldW);
    if (!wanted && walker.alpha === 0) {
      walker.live = false;
      return;
    }
    if (!wanted || !env.outdoor) return;

    const bounds = viewBounds(walker, env);
    if (bounds) walker.x = clamp(walker.x, bounds.lo, bounds.hi);

    if (walker.waitT > 0) {
      walker.waitT -= dt;
      walker.moving = false;
      return;
    }

    const toPlayer = env.playerX - (walker.x + NPC_HALF);
    const near = Math.abs(toPlayer) < TALK_RADIUS;
    walker.nearT = near ? walker.nearT + dt : 0;
    if (near && walker.nearT < PAUSE_LIMIT) {
      walker.moving = false;
      walker.face = toPlayer < 0 ? -1 : 1;
      return;
    }

    // Titik tujuan di luar layar: walker patroli bolak-balik di tepi layar, bukan keluar layar.
    const inView = !bounds || (walker.targetPx >= bounds.lo && walker.targetPx <= bounds.hi);
    const goal = inView ? walker.targetPx : (walker.patrol > 0 ? bounds.hi : bounds.lo);
    const gap = goal - walker.x;
    if (Math.abs(gap) < ARRIVE_EPS) {
      walker.moving = false;
      walker.waitT = WALKER_WAIT;
      if (inView) {
        advanceWalker(walker);
        walker.targetPx = walkerTargetPx(walker, env.worldW);
      } else {
        walker.patrol = -walker.patrol;
      }
      return;
    }

    const dir = gap < 0 ? -1 : 1;
    const travel = Math.min(Math.abs(gap), WALK_SPEED * dt);
    walker.dir = dir;
    walker.face = dir;
    walker.moving = true;
    walker.x = clamp(
      walker.x + dir * travel,
      walker.def.walk[0] * env.worldW - NPC_HALF,
      walker.def.walk[1] * env.worldW - NPC_HALF
    );
    walker.anim += travel * 0.09;
  };

  const resetWalkers = walkers => {
    for (const walker of walkers) {
      walker.live = false;
      walker.alpha = 0;
      walker.moving = false;
      walker.waitT = 0;
    }
  };

  const walkerVisible = walker => walker.live && walker.alpha > 0;

  // ---- NPC pengelana (wander) untuk NPC yang tadinya diam di satu titik ----
  // Dipakai NPC festival/pantai/satpam mall/hotel dan ibu di jalan: NPC bergantian
  // diam (idle: berhenti, sesekali menoleh kiri/kanan) dan jalan santai ke titik
  // acak di dalam batasnya, lalu diam lagi. Murni logika, tanpa DOM/canvas.
  //
  // Konvensi koordinat: x = titik tengah sprite, y = posisi kaki, dalam satuan
  // pemanggil (scene px 0..960 untuk lokasi gambar seperti festival/pantai/mall/
  // stasiun, world px untuk jalan/ibu). Ini sama dengan cara NPC statis digambar
  // (drawImg di fx(fraksi)) dan jarak prompt bicara dihitung dari titik tengah
  // pemain, jadi parent tinggal mengganti fx(n.x) dengan w.x (dikonversi ke
  // koordinat layar) dan memakai w.face / w.moving / w.anim untuk gambar.
  // Beda dengan Sakura/walker hujan yang x-nya digeser NPC_HALF.
  //
  // createWanderer(def):
  //   def.homeX      posisi awal/tengah (alias: def.x). Wajib.
  //   def.minX/maxX  batas jalan titik tengah. Default homeX -/+ 80.
  //   def.y          posisi kaki tetap (1D). Default 0, parent yang menentukan
  //                  ground saat menggambar; y hanya berubah kalau depth aktif.
  //   def.minY/maxY  kalau keduanya diisi, wander jadi 2D (kedalaman peron):
  //                  target ikut mengacak y di [minY, maxY].
  //   def.speed      px/detik, default 34 (santai; Sakura 55).
  //   def.idleMin/idleMax  rentang detik diam di tiap pemberhentian (2.5..6).
  //   def.lookEvery  detik antar kesempatan menoleh saat idle (default 2.2).
  //   def.minWalk    jarak minimum target dari posisi sekarang (default
  //                  min(36, 30% lebar batas)) supaya tidak jalan di tempat.
  //   def.pauseRadius  berhenti + menghadap pemain kalau pemain sedekat ini
  //                  (default 80; 0 = tidak pernah berhenti karena pemain).
  //   def.face       arah hadap awal, -1 kiri / 1 kanan (default 1).
  //   def.rng        fungsi () => [0,1) untuk keacakan (tes menyuntik ini).
  //   def.seed       angka untuk PRNG bawaan; tanpa rng/seed, seed diturunkan
  //                  dari id/homeX jadi perilaku stabil antar muat ulang.
  //                  Mau benar-benar acak: rng: Math.random.
  //
  // stepWanderer(w, dt, env):
  //   env.playerX    titik tengah pemain (satuan sama dengan w.x); boleh kosong.
  //   env.playerY    kaki pemain; kalau diisi, jarak pause dihitung 2D.
  //   env.pauseRadius / env.pauseNear=false  menimpa/mematikan pause pemain.
  //   env.rng        menimpa rng def untuk langkah ini saja.
  //   env.resolve    (x, y, oldX, oldY) => posisi hasil tabrakan, boleh
  //                  mengembalikan {x, y} atau {cx, feetY} ala
  //                  Train.resolveStation, jadi di stasiun parent cukup
  //                  resolve: (x, y, ox, oy) => Train.resolveStation(x, y, ox, oy, 12)
  //                  untuk garis kuning + tiang/bangku. Wanderer menghitung
  //                  posisi yang diinginkan, resolve yang memutuskan hasil
  //                  akhir; anim maju dari jarak yang benar-benar ditempuh.
  //                  Kalau resolve menahan gerak > 0.7 detik (nabrak tiang),
  //                  wanderer menyerah dan idle, bukan mendorong selamanya.
  //
  // State w: { id, homeX, minX, maxX, y, minY, maxY (null kalau 1D), speed,
  //   state: 'idle'|'walk', x, targetX, targetY, timer (sisa detik idle),
  //   lookT, face, dir, moving, anim, alpha, nearT, stuckT }
  // moving = benar-benar berpindah pada langkah terakhir (termasuk langkah
  // tiba di target), jadi aman dipakai memilih frame jalan vs idle/bob.
  // anim maju 0.09 per px seperti NPC lain, jadi bob gambar cukup
  // -Math.abs(Math.sin(w.anim)) * 3 dan frame jalan dari w.anim.
  const WANDER_SPEED = 34;
  const WANDER_IDLE_MIN = 2.5;
  const WANDER_IDLE_MAX = 6;
  const WANDER_LOOK_EVERY = 2.2;
  const WANDER_PAUSE_RADIUS = 80;
  const WANDER_STUCK_LIMIT = 0.7;
  const ANIM_PER_PX = 0.09;

  const numOr = (v, fallback) => (Number.isFinite(Number(v)) && v !== null && v !== undefined && v !== '' ? Number(v) : fallback);

  // PRNG kecil (mulberry32) supaya wander bisa deterministik tanpa Math.random.
  const seedFrom = def => {
    if (Number.isFinite(def.seed)) return def.seed | 0;
    const label = String(def.id || '') + ':' + numOr(def.homeX, numOr(def.x, 0));
    let h = 2166136261;
    for (let i = 0; i < label.length; i++) h = Math.imul(h ^ label.charCodeAt(i), 16777619);
    return h | 0;
  };
  const randOf = (w, env) => {
    if (env && typeof env.rng === 'function') return clamp(env.rng(), 0, 0.999999);
    if (typeof w.rngFn === 'function') return clamp(w.rngFn(), 0, 0.999999);
    w.rngState = (w.rngState + 0x6D2B79F5) | 0;
    let t = w.rngState;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const idleDuration = (w, env) => w.idleMin + randOf(w, env) * Math.max(0, w.idleMax - w.idleMin);
  const lookDelay = (w, env) => w.lookEvery * (0.6 + randOf(w, env) * 0.8);

  const createWanderer = (def = {}) => {
    const homeX = numOr(def.homeX, numOr(def.x, 0));
    let minX = numOr(def.minX, homeX - 80);
    let maxX = numOr(def.maxX, homeX + 80);
    if (maxX < minX) { const t = minX; minX = maxX; maxX = t; }
    const depth = Number.isFinite(def.minY) && Number.isFinite(def.maxY);
    let minY = depth ? Math.min(def.minY, def.maxY) : null;
    let maxY = depth ? Math.max(def.minY, def.maxY) : null;
    const y = clamp(numOr(def.y, depth ? (minY + maxY) / 2 : 0), depth ? minY : -Infinity, depth ? maxY : Infinity);
    const idleMin = Math.max(0, numOr(def.idleMin, WANDER_IDLE_MIN));
    const w = {
      id: def.id || null,
      homeX: clamp(homeX, minX, maxX),
      minX, maxX, y, minY, maxY,
      homeY: y,
      speed: Math.max(1, numOr(def.speed, WANDER_SPEED)),
      idleMin,
      idleMax: Math.max(idleMin, numOr(def.idleMax, WANDER_IDLE_MAX)),
      lookEvery: Math.max(0.2, numOr(def.lookEvery, WANDER_LOOK_EVERY)),
      minWalk: Math.max(0, numOr(def.minWalk, Math.min(36, (maxX - minX) * 0.3))),
      pauseRadius: Math.max(0, numOr(def.pauseRadius, WANDER_PAUSE_RADIUS)),
      state: 'idle',
      x: clamp(homeX, minX, maxX),
      targetX: clamp(homeX, minX, maxX),
      targetY: y,
      timer: 0,
      lookT: 0,
      face: def.face < 0 ? -1 : 1,
      dir: def.face < 0 ? -1 : 1,
      moving: false,
      anim: 0,
      alpha: 1,
      nearT: 0,
      stuckT: 0,
      rngFn: typeof def.rng === 'function' ? def.rng : null,
      rngState: seedFrom(def)
    };
    // Jeda awal diacak supaya NPC yang dibuat bersamaan tidak jalan serempak.
    w.timer = numOr(def.idleFirst, idleDuration(w, null));
    w.lookT = lookDelay(w, null);
    return w;
  };

  const resetWanderer = w => {
    w.x = w.homeX;
    w.y = w.homeY;
    w.targetX = w.homeX;
    w.targetY = w.homeY;
    w.state = 'idle';
    w.moving = false;
    w.anim = 0;
    w.alpha = 1;
    w.nearT = 0;
    w.stuckT = 0;
    w.timer = idleDuration(w, null);
    w.lookT = lookDelay(w, null);
    return w;
  };

  // Terapkan batas wander + resolve tabrakan pemanggil ke posisi yang diinginkan.
  // Resolve adalah otoritas terakhir (garis kuning boleh mendorong y keluar dari
  // [minY, maxY] kalau batas pemanggil tidak kompatibel), tapi x selalu dijaga
  // di dalam [minX, maxX] kecuali resolve sendiri yang menggesernya.
  const applyResolve = (w, env, wantX, wantY, oldX, oldY, clampToBounds) => {
    let x = wantX, y = wantY;
    if (clampToBounds) {
      x = clamp(x, w.minX, w.maxX);
      if (w.minY !== null) y = clamp(y, w.minY, w.maxY);
    }
    if (env && typeof env.resolve === 'function') {
      const r = env.resolve(x, y, oldX, oldY);
      if (r) {
        x = numOr(r.x, numOr(r.cx, x));
        y = numOr(r.y, numOr(r.feetY, y));
      }
      if (clampToBounds) x = clamp(x, w.minX, w.maxX);
    }
    return { x, y };
  };

  // Jalan lurus menuju (tx, ty) sejauh speed*dt. Mengembalikan true kalau sampai
  // (atau menyerah karena terhalang resolve terlalu lama, lihat w.stuckT).
  // clampToBounds=false untuk kaki perjalanan penumpang stasiun (pintu/exit
  // boleh di luar batas wander tempat menunggu).
  const moveToward = (w, tx, ty, dt, env, speed, clampToBounds) => {
    const dx = tx - w.x, dy = ty - w.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= ARRIVE_EPS) { w.moving = false; w.stuckT = 0; return true; }
    const travel = Math.min(dist, speed * dt);
    const wantX = w.x + (dx / dist) * travel;
    const wantY = w.y + (dy / dist) * travel;
    const oldX = w.x, oldY = w.y;
    const got = applyResolve(w, env, wantX, wantY, oldX, oldY, clampToBounds);
    const moved = Math.hypot(got.x - oldX, got.y - oldY);
    w.x = got.x;
    w.y = got.y;
    if (Math.abs(dx) > 1) { w.dir = dx < 0 ? -1 : 1; w.face = w.dir; }
    w.moving = moved > 0.001;
    w.anim += moved * ANIM_PER_PX;
    if (travel > 0.01 && moved < travel * 0.25) {
      w.stuckT += dt;
      if (w.stuckT >= WANDER_STUCK_LIMIT) { w.moving = false; w.stuckT = 0; return true; }
    } else {
      w.stuckT = 0;
    }
    return dist - travel <= ARRIVE_EPS && moved >= travel * 0.5;
  };

  const pickWanderTarget = (w, env) => {
    let tx = w.x, ty = w.y;
    for (let i = 0; i < 8; i++) {
      tx = w.minX + randOf(w, env) * (w.maxX - w.minX);
      ty = w.minY !== null ? w.minY + randOf(w, env) * (w.maxY - w.minY) : w.y;
      if (Math.hypot(tx - w.x, ty - w.y) >= w.minWalk) break;
      if (i === 7) {
        // Batas sempit / selalu kena dekat: pergi ke ujung terjauh saja.
        tx = (w.x - w.minX > w.maxX - w.x) ? w.minX : w.maxX;
        if (w.minY !== null) ty = (w.y - w.minY > w.maxY - w.y) ? w.minY : w.maxY;
      }
    }
    w.targetX = tx;
    w.targetY = ty;
  };

  const stepWanderer = (w, dt, env = {}) => {
    if (!(dt > 0)) return w;
    // Berhenti dan menghadap pemain yang dekat (pola Sakura/walker hujan),
    // tapi paling lama PAUSE_LIMIT detik supaya tidak terkunci selamanya.
    const pauseRadius = env.pauseNear === false ? 0 : numOr(env.pauseRadius, w.pauseRadius);
    if (pauseRadius > 0 && Number.isFinite(env.playerX)) {
      const dx = env.playerX - w.x;
      const dist = Number.isFinite(env.playerY) ? Math.hypot(dx, env.playerY - w.y) : Math.abs(dx);
      w.nearT = dist < pauseRadius ? w.nearT + dt : 0;
      if (dist < pauseRadius && w.nearT < PAUSE_LIMIT) {
        w.moving = false;
        if (Math.abs(dx) > 1) w.face = dx < 0 ? -1 : 1;
        return w;
      }
    } else {
      w.nearT = 0;
    }

    if (w.state === 'idle') {
      w.moving = false;
      w.lookT -= dt;
      if (w.lookT <= 0) {
        if (randOf(w, env) < 0.5) w.face = -w.face;
        w.lookT = lookDelay(w, env);
      }
      w.timer -= dt;
      if (w.timer <= 0) {
        if (w.maxX - w.minX < 1 && (w.minY === null || w.maxY - w.minY < 1)) {
          w.timer = idleDuration(w, env); // tidak ada ruang jalan: tetap idle
        } else {
          pickWanderTarget(w, env);
          w.state = 'walk';
          w.stuckT = 0;
        }
      }
      return w;
    }

    // state 'walk': menuju target, sampai/terhalang -> idle dengan timer baru.
    if (moveToward(w, w.targetX, w.targetY, dt, env, w.speed, true)) {
      w.state = 'idle';
      w.timer = idleDuration(w, env);
      w.lookT = lookDelay(w, env);
    }
    return w;
  };

  // Ibu di jalan: wander pelan di sekitar titik rumahnya (world px).
  // createMomWanderer(MOM_X) cukup; opts menimpa field createWanderer apa pun,
  // opts.radius mengubah lebar batas (default +/- 90 dari homeX).
  const createMomWanderer = (homeX, opts = {}) => {
    const radius = Math.max(0, numOr(opts.radius, 90));
    return createWanderer(Object.assign({
      id: 'mom',
      homeX,
      minX: homeX - radius,
      maxX: homeX + radius,
      speed: 26,
      idleMin: 3,
      idleMax: 7,
      pauseRadius: 110
    }, opts, { homeX }));
  };

  // Pisahkan badan-badan yang tumpang tindih (penumpang + pemain di peron).
  // bodies: [{x, y, radiusX, radiusY, weight}] diubah di tempat. Jarak
  // dihitung elips supaya orang bisa lewat sedikit di depan/belakang tanpa
  // saling menembus. weight kecil = lebih sulit digeser (pemain), 0 = tetap.
  // opts.maxPush membatasi total geseran tiap badan per panggilan (px),
  // jadi pemisahan terasa lembut bertahap antar-frame, bukan sentakan
  // seperti menabrak tembok (v89: radius 34+34=68px tanpa batas dorong).
  const separateBodies = (bodies, iterations, opts) => {
    const list = (bodies || []).filter(b => b && Number.isFinite(b.x) && Number.isFinite(b.y));
    const start = list.map(b => ({ x: b.x, y: b.y }));
    for (let iter = 0; iter < (iterations || 4); iter++) {
      let any = false;
      for (let i = 0; i < list.length; i++) {
        for (let j = i + 1; j < list.length; j++) {
          const a = list[i], b = list[j];
          const rx = (a.radiusX || 38) + (b.radiusX || 38);
          const ry = (a.radiusY || 18) + (b.radiusY || 18);
          let dx = (b.x - a.x) / rx, dy = (b.y - a.y) / ry;
          let d = Math.hypot(dx, dy);
          if (d >= 1) continue;
          any = true;
          if (d < 1e-6) { dx = (i + j) % 2 ? 1 : -1; dy = 0.35; d = Math.hypot(dx, dy); }
          const push = (1 - d) / d;
          const wa = a.weight === undefined ? 1 : a.weight;
          const wb = b.weight === undefined ? 1 : b.weight;
          const total = wa + wb;
          if (total <= 0) continue;
          const pa = push * (wa / total), pb = push * (wb / total);
          a.x -= dx * pa * rx; a.y -= dy * pa * ry;
          b.x += dx * pb * rx; b.y += dy * pb * ry;
        }
      }
      if (!any) break;
    }
    const maxPush = opts && Number.isFinite(opts.maxPush) ? Math.max(0, opts.maxPush) : Infinity;
    if (maxPush !== Infinity) {
      // Batas diskala weight: badan ringan digeser (pemain) batasnya jauh
      // lebih kecil daripada NPC, jadi cap tidak menyamakan keduanya.
      const maxWeight = Math.max(0.0001, ...list.map(b => (b.weight === undefined ? 1 : b.weight)));
      list.forEach((b, i) => {
        const cap = maxPush * Math.min(1, (b.weight === undefined ? 1 : b.weight) / maxWeight);
        const dx = b.x - start[i].x, dy = b.y - start[i].y;
        const d = Math.hypot(dx, dy);
        if (d > cap) { b.x = start[i].x + dx * (cap / d); b.y = start[i].y + dy * (cap / d); }
      });
    }
    return list;
  };

  // Urutan gambar menurut kedalaman kaki: yang jauh (y kecil) digambar dulu.
  const depthOrder = bodies => (bodies || []).slice().sort((a, b) => a.y - b.y);

  // ---- Penumpang stasiun ----
  // State machine kecil yang bereaksi ke fase kereta train.js
  // ('arriving' | 'dwell' | 'departing' | 'gone'). Koordinat scene 960x540,
  // x titik tengah, y kaki, sama seperti wanderer.
  //
  // createStationPassenger(def): semua field createWanderer (homeX/minX/maxX/
  //   y/minY/maxY/speed/rng/seed/...) untuk perilaku menunggu, ditambah:
  //   def.role   'boarder' (default): menunggu dekat garis kuning, saat dwell
  //              mulai jalan ke pintu lalu memudar masuk kereta; muncul lagi
  //              menunggu setelah kereta 'gone'.
  //              'alighter': mulai di dalam kereta (tidak terlihat), saat dwell
  //              mulai muncul di pintu lalu jalan ke exit dan memudar;
  //              siap turun lagi di kereta berikutnya.
  //              'waiter': hanya menunggu/mengelana di peron, tidak naik/turun.
  //   def.doorX/doorY  titik pintu kereta berhenti (default 720, 438: sisi peron
  //              garis kuning). Parent boleh menimpanya per langkah lewat env.
  //   def.exitX/exitY  titik keluar peron untuk alighter (default 110, 470).
  //   def.trainDir     arah hadap menoleh ke kereta yang datang (default -1,
  //              kereta muncul dari kiri/titik hilang).
  //   def.boardSpeed   kecepatan jalan ke pintu/exit (default speed * 1.35,
  //              dwell cuma 4 detik jadi boarder sebaiknya menunggu <= ~120px
  //              dari doorX supaya sempat naik).
  //
  // stepStationPassenger(p, dt, env):
  //   env.trainPhase  fase kereta saat ini (wajib; tanpa ini dianggap 'gone').
  //   env.doorX/doorY/exitX/exitY/trainDir  menimpa def untuk langkah ini.
  //   env.resolve     sama seperti stepWanderer (garis kuning + benda padat).
  //   env.playerX/playerY  pause menghadap pemain hanya saat menunggu.
  //
  // State p: { id, role, state, x, y, face, dir, moving, anim, alpha,
  //   homeX, homeY, doorX, doorY, exitX, exitY, trainPhase, wander }
  //   state: 'waiting' | 'boarding' | 'boarded' | 'inTrain' | 'alighting' | 'left'
  // Gambar hanya kalau stationPassengerVisible(p), pakai p.alpha sebagai
  // globalAlpha, skala kedalaman dari p.y (Train.platformScale(p.y)).
  // Transisi dipicu perubahan fase; fase pertama yang terlihat juga dihitung
  // perubahan, jadi penumpang yang dibuat saat dwell langsung bereaksi.
  // Kalau dwell keburu habis sebelum boarder sampai pintu, ia batal naik dan
  // kembali menunggu; alighter yang sudah turun tetap jalan ke exit.
  const PASSENGER_FADE = 0.4; // detik, sama seperti walker hujan

  const createStationPassenger = (def = {}) => {
    const role = ['boarder', 'alighter', 'waiter'].includes(def.role) ? def.role : 'boarder';
    const wander = createWanderer(Object.assign({
      speed: 36,
      idleMin: 2,
      idleMax: 5,
      pauseRadius: 70
    }, def));
    const p = {
      id: def.id || null,
      role,
      state: role === 'alighter' ? 'inTrain' : 'waiting',
      x: wander.x,
      y: wander.y,
      face: wander.face,
      dir: wander.dir,
      moving: false,
      anim: 0,
      alpha: role === 'alighter' ? 0 : 1,
      homeX: wander.homeX,
      homeY: wander.homeY,
      doorX: numOr(def.doorX, 720),
      doorY: numOr(def.doorY, 438),
      exitX: numOr(def.exitX, 110),
      exitY: numOr(def.exitY, 470),
      entranceX: numOr(def.entranceX, 85),
      entranceY: numOr(def.entranceY, 478),
      enterSpeed: Math.max(1, numOr(def.enterSpeed, 62)),
      trainDir: def.trainDir > 0 ? 1 : -1,
      boardSpeed: Math.max(1, numOr(def.boardSpeed, wander.speed * 1.35)),
      trainPhase: null,
      lookT: 0,
      wander
    };
    if (role === 'alighter') { p.x = p.doorX; p.y = p.doorY; }
    return p;
  };

  const createStationPassengers = defs => (defs || []).map(def => createStationPassenger(def));

  const resetStationPassenger = p => {
    resetWanderer(p.wander);
    p.state = p.role === 'alighter' ? 'inTrain' : 'waiting';
    p.x = p.role === 'alighter' ? p.doorX : p.homeX;
    p.y = p.role === 'alighter' ? p.doorY : p.homeY;
    p.alpha = p.role === 'alighter' ? 0 : 1;
    p.moving = false;
    p.anim = 0;
    p.trainPhase = null;
    p.lookT = 0;
    return p;
  };

  const stationPassengerVisible = p => p.alpha > 0 && p.state !== 'inTrain' && p.state !== 'boarded';

  // Salin posisi/anim dari wander internal ke penumpang (saat menunggu), atau
  // sebaliknya sebelum wander dilanjutkan dari posisi penumpang sekarang.
  const syncFromWander = p => {
    p.x = p.wander.x; p.y = p.wander.y;
    p.face = p.wander.face; p.dir = p.wander.dir;
    p.moving = p.wander.moving; p.anim = p.wander.anim;
  };
  const syncToWander = p => {
    p.wander.x = p.x; p.wander.y = p.y;
    p.wander.face = p.face; p.wander.dir = p.dir;
    p.wander.anim = p.anim;
    p.wander.state = 'idle';
    p.wander.moving = false;
    p.wander.timer = idleDuration(p.wander, null);
    p.wander.stuckT = 0;
  };

  const stepStationPassenger = (p, dt, env = {}) => {
    if (!(dt > 0)) return p;
    const phase = ['arriving', 'dwell', 'departing', 'gone'].includes(env.trainPhase) ? env.trainPhase : 'gone';
    const doorX = numOr(env.doorX, p.doorX);
    const doorY = numOr(env.doorY, p.doorY);
    const exitX = numOr(env.exitX, p.exitX);
    const exitY = numOr(env.exitY, p.exitY);
    const trainDir = env.trainDir > 0 ? 1 : env.trainDir < 0 ? -1 : p.trainDir;
    const phaseChanged = phase !== p.trainPhase;
    p.trainPhase = phase;
    const fade = dt / PASSENGER_FADE;

    if (phaseChanged) {
      if (phase === 'dwell' && p.role === 'boarder' && p.state === 'waiting') {
        p.state = 'boarding';
        p.moving = false;
        p.wander.stuckT = 0;
      } else if (phase === 'dwell' && p.role === 'alighter' && p.state === 'inTrain') {
        p.state = 'alighting';
        p.x = doorX; p.y = doorY;
        p.alpha = 0;
        p.face = exitX < doorX ? -1 : 1;
        p.dir = p.face;
        p.wander.stuckT = 0;
      } else if (phase === 'departing' && p.state === 'boarding') {
        p.state = 'waiting'; // ketinggalan kereta: batal naik, tunggu lagi
        syncToWander(p);
      }
    }
    // Reset siklus dicek tiap langkah, bukan cuma saat fase berubah: alighter
    // bisa sampai exit justru saat fase sudah 'gone'.
    if (p.state === 'boarded' && p.alpha <= 0 && phase !== 'dwell') {
      // Penumpang berikutnya TIDAK teleport ke titik tunggu (bug v88: satpam
      // tiba-tiba muncul di tengah peron). Ia masuk berjalan dari pintu
      // masuk stasiun di kiri-depan menuju area tunggunya.
      p.state = 'entering';
      p.x = p.entranceX; p.y = p.entranceY;
      p.alpha = 1;
      p.face = 1; p.dir = 1;
      p.wander.stuckT = 0;
    } else if ((phase === 'gone' || phase === 'arriving') && p.state === 'left') {
      p.state = 'inTrain'; // siap turun dari kereta berikutnya
      p.x = doorX; p.y = doorY;
      p.alpha = 0;
      p.moving = false;
    }

    if (p.state === 'waiting') {
      p.alpha = Math.min(1, p.alpha + fade);
      stepWanderer(p.wander, dt, env);
      syncFromWander(p);
      // Kereta sedang datang: sesekali menoleh ke arah kereta.
      if (phase === 'arriving' && !p.moving) {
        p.lookT -= dt;
        if (p.lookT <= 0) {
          p.face = trainDir;
          p.wander.face = trainDir;
          p.lookT = 1.2 + randOf(p.wander, env) * 1.6;
        }
      } else {
        p.lookT = 0;
      }
    } else if (p.state === 'entering') {
      p.alpha = 1;
      p.wander.x = p.x; p.wander.y = p.y;
      p.wander.face = p.face; p.wander.dir = p.dir; p.wander.anim = p.anim;
      const arrived = moveToward(p.wander, p.homeX, p.homeY, dt, env, p.enterSpeed, false);
      syncFromWander(p);
      if (arrived) { p.state = 'waiting'; syncToWander(p); }
    } else if (p.state === 'boarding' || p.state === 'alighting') {
      p.alpha = Math.min(1, p.alpha + fade);
      // Gerak memakai wander sebagai badan (speed/anim/stuck), tapi tanpa
      // batas wander: pintu/exit boleh di luar area menunggu.
      p.wander.x = p.x; p.wander.y = p.y;
      p.wander.face = p.face; p.wander.dir = p.dir; p.wander.anim = p.anim;
      const tx = p.state === 'boarding' ? doorX : exitX;
      const ty = p.state === 'boarding' ? doorY : exitY;
      const arrived = moveToward(p.wander, tx, ty, dt, env, p.boardSpeed, false);
      syncFromWander(p);
      if (arrived) p.state = p.state === 'boarding' ? 'boarded' : 'left';
    } else {
      // boarded / left: memudar di tempat. inTrain: tetap tidak terlihat.
      p.moving = false;
      p.alpha = p.state === 'inTrain' ? 0 : Math.max(0, p.alpha - fade);
    }
    return p;
  };

  return {
    WALKER_DEFS,
    createWalkers,
    updateWalker,
    resetWalkers,
    walkerVisible,
    isMorning,
    rainWalkerWanted,
    NPC_DEFS,
    SPOTS,
    TIER_NAME,
    periodOf,
    weatherAt,
    createNpc,
    resetNpc,
    placeNpc,
    stepNpc,
    normalizeRelations,
    tierOf,
    talk,
    WANDER_SPEED,
    createWanderer,
    stepWanderer,
    resetWanderer,
    createMomWanderer,
    createStationPassenger,
    createStationPassengers,
    stepStationPassenger,
    resetStationPassenger,
    stationPassengerVisible,
    separateBodies,
    depthOrder
  };
});
