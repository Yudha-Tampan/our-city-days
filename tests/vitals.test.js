const test = require('node:test');
const assert = require('node:assert/strict');
const Vitals = require('../vitals.js');

const full = { food: 100, drink: 100, hp: 100 };

test('periodLabel matches the NPC and scene periods', () => {
  assert.equal(Vitals.periodLabel(360), 'Pagi');      // 06:00
  assert.equal(Vitals.periodLabel(659), 'Pagi');      // 10:59 (dulu salah tampil Siang)
  assert.equal(Vitals.periodLabel(660), 'Siang');     // 11:00
  assert.equal(Vitals.periodLabel(899), 'Siang');
  assert.equal(Vitals.periodLabel(900), 'Sore');      // 15:00
  assert.equal(Vitals.periodLabel(1079), 'Sore');
  assert.equal(Vitals.periodLabel(1080), 'Malam');    // 18:00
  assert.equal(Vitals.periodLabel(359), 'Malam');
  assert.equal(Vitals.periodLabel(-30), 'Malam');     // dibungkus ke hari sebelumnya
});

test('awake vitals decay at the normal rate', () => {
  const v = Vitals.vitalsStep(full, 60, false);
  assert.ok(Math.abs(v.food - (100 - 100 / 600 * 60)) < 1e-9);
  assert.ok(Math.abs(v.drink - (100 - 100 / 480 * 60)) < 1e-9);
});

test('sleeping slows hunger and thirst to 30% of the awake rate', () => {
  const awake = Vitals.vitalsStep(full, 60, false);
  const asleep = Vitals.vitalsStep(full, 60, true);
  assert.ok(Math.abs((100 - asleep.food) - (100 - awake.food) * 0.3) < 1e-9);
  assert.ok(Math.abs((100 - asleep.drink) - (100 - awake.drink) * 0.3) < 1e-9);
});

test('HP drains while weak, and more slowly while asleep', () => {
  const weak = { food: 10, drink: 90, hp: 80 };
  const awake = Vitals.vitalsStep(weak, 10, false);
  const asleep = Vitals.vitalsStep(weak, 10, true);
  assert.ok(awake.hp < 80);
  assert.ok(Math.abs((80 - asleep.hp) - (80 - awake.hp) / 2) < 1e-9);
  assert.equal(awake.weak, true);
});

test('HP never drops below the floor while weak', () => {
  const v = Vitals.vitalsStep({ food: 0, drink: 0, hp: 10.2 }, 100, false);
  assert.equal(v.hp, 10);
});

test('HP regenerates only when both food and drink are at least 50', () => {
  const ok = Vitals.vitalsStep({ food: 60, drink: 60, hp: 50 }, 10, false);
  assert.ok(ok.hp > 50);
  const notYet = Vitals.vitalsStep({ food: 49, drink: 90, hp: 50 }, 1, false);
  assert.equal(notYet.hp, 50);
});

test('HP regeneration is capped at 100', () => {
  const v = Vitals.vitalsStep({ food: 100, drink: 100, hp: 99.9 }, 60, false);
  assert.equal(v.hp, 100);
});

test('waking up with an empty stomach gives less HP back', () => {
  assert.equal(Vitals.wakeRecovery(80, 80), 40);
  assert.equal(Vitals.wakeRecovery(10, 80), 15);
  assert.equal(Vitals.wakeRecovery(80, 5), 15);
});

test('pruneCart drops unknown products, bad quantities and invalid prices', () => {
  const prices = { aqua: 60, oreo: 150, hilang: undefined };
  const priceOf = id => (id in prices ? prices[id] : null);
  const out = Vitals.pruneCart({ aqua: 2, oreo: '1', hilang: 3, nol: 0, aneh: -4, besar: 500 }, priceOf);
  assert.deepEqual(out, { aqua: 2, oreo: 1 });
});

test('pruneCart tolerates a missing cart', () => {
  assert.deepEqual(Vitals.pruneCart(undefined, () => 1), {});
});
