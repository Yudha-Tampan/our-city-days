'use strict';

// POST /api/daily-reward — hadiah harian sekali per hari kalender
// Asia/Jakarta per pemain. ¥100 + bonus streak (lihat logic.js).
// Respons klaim:        { ok:true, claimed:true,  amount, money, streak, date }
// Respons sudah klaim:  { ok:true, claimed:false, money, streak, date }
// Error: 403 banned.

const backend = require('./_lib/backend.js');
const logic = require('./_lib/logic.js');

module.exports = async (req, res) => {
  if (!backend.begin(req, res, { methods: ['POST'], bucket: 'daily-reward', maxPerMinute: 20 })) return;
  const user = await backend.requireUser(req, res);
  if (!user) return;

  try {
    const db = backend.getDb();
    const at = Date.now();
    const date = logic.jakartaDateKey(new Date(at));
    const result = await db.runTransaction(async tx => {
      const saveRef = db.collection('saves').doc(user.uid);
      const userRef = db.collection('users').doc(user.uid);
      const [saveSnap, userSnap] = await Promise.all([tx.get(saveRef), tx.get(userRef)]);
      const profile = userSnap.exists ? userSnap.data() : null;
      if (profile && profile.banned === true) {
        throw backend.httpError(403, 'banned', 'Akun kamu diblokir admin.');
      }
      const calc = logic.calcDailyReward(
        { lastDailyDate: profile ? profile.lastDailyDate : null, streak: profile ? profile.streak : 0 },
        date
      );
      if (!calc.claimed) {
        const parsed = saveSnap.exists ? logic.parseSave(saveSnap.data().data) : null;
        const money = parsed ? parsed.money : logic.cleanMoney(profile && profile.money);
        return { claimed: false, money, streak: calc.streak, date };
      }
      const credited = logic.creditSave(
        saveSnap.exists ? saveSnap.data().data : null,
        profile ? profile.money : null,
        calc.amount
      );
      tx.set(saveRef, { data: credited.raw, updatedAt: at });
      const patch = {
        money: credited.after, level: credited.level, updatedAt: at,
        lastDailyDate: date, streak: calc.streak
      };
      if (!profile || !profile.createdAt) patch.createdAt = at;
      if (!profile) {
        patch.name = String(user.name || '');
        patch.email = String(user.email || '');
      }
      tx.set(userRef, patch, { merge: true });
      tx.set(backend.auditRef(db), {
        type: 'daily-reward', targetUid: user.uid, amount: calc.amount,
        before: credited.before, after: credited.after,
        streak: calc.streak, date, at
      });
      return {
        claimed: true, amount: calc.amount, money: credited.after,
        streak: calc.streak, date
      };
    });
    return res.status(200).json(Object.assign({ ok: true }, result));
  } catch (err) {
    return backend.fail(res, err);
  }
};
