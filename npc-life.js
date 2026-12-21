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
    const lo = Math.max(walkLo, env.view.left + VIEW_MARGIN - NPC_HALF);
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
    talk
  };
});
