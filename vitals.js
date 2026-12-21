(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Vitals = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  const FOOD_DECAY = 100 / 600;
  const DRINK_DECAY = 100 / 480;
  const HP_MAX = 100;
  const HP_MIN = 10;
  const HP_DRAIN = 0.6;
  const HP_REGEN = 0.35;
  const LEMAS_AT = 20;   // di bawah ini badan terasa lemas
  const REGEN_AT = 50;   // minimal makanan dan minuman agar HP bisa pulih
  const SLEEP_DECAY_MULT = 0.3;      // saat tidur, lapar dan haus turun lebih pelan
  const SLEEP_HP_DRAIN_MULT = 0.5;   // saat tidur dalam keadaan lemas, HP turun lebih pelan
  const WAKE_HP_GAIN = 40;
  const WAKE_HP_GAIN_HUNGRY = 15;    // bangun dengan perut kosong hanya memulihkan sedikit

  // Periode harian yang sama dengan NPC dan latar: Pagi 06–11, Siang 11–15, Sore 15–18, Malam 18–06.
  const periodLabel = minute => {
    const m = ((minute % 1440) + 1440) % 1440;
    if (m >= 1080 || m < 360) return 'Malam';
    if (m >= 900) return 'Sore';
    if (m >= 660) return 'Siang';
    return 'Pagi';
  };

  const isWeak = (food, drink) => food < LEMAS_AT || drink < LEMAS_AT;

  // Memajukan lapar, haus, dan HP sebesar dt detik. Mengembalikan nilai baru; tidak mengubah v.
  const vitalsStep = (v, dt, sleeping) => {
    const decay = sleeping ? SLEEP_DECAY_MULT : 1;
    const food = Math.max(0, v.food - FOOD_DECAY * decay * dt);
    const drink = Math.max(0, v.drink - DRINK_DECAY * decay * dt);
    const weak = isWeak(food, drink);
    let hp = v.hp;
    if (weak) hp = Math.max(HP_MIN, hp - HP_DRAIN * (sleeping ? SLEEP_HP_DRAIN_MULT : 1) * dt);
    else if (food >= REGEN_AT && drink >= REGEN_AT && hp < HP_MAX) hp = Math.min(HP_MAX, hp + HP_REGEN * dt);
    return { food, drink, hp, weak };
  };

  const wakeRecovery = (food, drink) => (isWeak(food, drink) ? WAKE_HP_GAIN_HUNGRY : WAKE_HP_GAIN);

  // Membuang entri keranjang yang tidak valid (produk hilang, jumlah nol, atau harga tidak valid).
  const pruneCart = (cart, priceOf) => {
    const out = {};
    for (const [id, raw] of Object.entries(cart || {})) {
      const qty = Math.floor(Number(raw)) || 0;
      const price = priceOf(id);
      if (qty > 0 && qty <= 99 && typeof price === 'number' && Number.isFinite(price)) out[id] = qty;
    }
    return out;
  };

  return {
    LEMAS_AT,
    periodLabel,
    isWeak,
    vitalsStep,
    wakeRecovery,
    pruneCart
  };
});
