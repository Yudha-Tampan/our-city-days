'use strict';

// POST /api/redeem { code } — tukar kode redeem jadi saldo, sekali per
// pemain per kode, transaksional (kode + penanda redeemedBy + save +
// profil + audit sekaligus).
// Respons: { ok:true, amount, money }
// Error: 404 code_not_found, 410 code_expired, 409 code_used_up /
// already_redeemed, 403 banned.

const backend = require('./_lib/backend.js');
const logic = require('./_lib/logic.js');

module.exports = async (req, res) => {
  if (!backend.begin(req, res, { methods: ['POST'], bucket: 'redeem', maxPerMinute: 20 })) return;
  const user = await backend.requireUser(req, res);
  if (!user) return;

  const code = logic.normalizeRedeemCode(backend.parseBody(req).code);
  if (!code) {
    return backend.sendError(res, 400, 'invalid_request', 'Format kode tidak valid.');
  }

  try {
    const db = backend.getDb();
    const at = Date.now();
    const result = await db.runTransaction(async tx => {
      const codeRef = db.collection('redeemCodes').doc(code);
      const redeemedRef = codeRef.collection('redeemedBy').doc(user.uid);
      const saveRef = db.collection('saves').doc(user.uid);
      const userRef = db.collection('users').doc(user.uid);
      const [codeSnap, redeemedSnap, saveSnap, userSnap] = await Promise.all([
        tx.get(codeRef), tx.get(redeemedRef), tx.get(saveRef), tx.get(userRef)
      ]);
      const profile = userSnap.exists ? userSnap.data() : null;
      if (profile && profile.banned === true) {
        throw backend.httpError(403, 'banned', 'Akun kamu diblokir admin.');
      }
      const codeData = codeSnap.exists ? codeSnap.data() : null;
      const eligibility = logic.checkRedeemEligibility({
        exists: codeSnap.exists,
        expiresAt: codeData ? codeData.expiresAt : null,
        used: codeData ? codeData.used : 0,
        maxUses: codeData ? codeData.maxUses : 0,
        alreadyRedeemed: redeemedSnap.exists,
        now: at
      });
      if (!eligibility.ok) {
        const messages = {
          code_not_found: 'Kode tidak ditemukan.',
          code_expired: 'Kode sudah kedaluwarsa.',
          code_used_up: 'Kode sudah habis dipakai.',
          already_redeemed: 'Kamu sudah pernah memakai kode ini.'
        };
        throw backend.httpError(eligibility.status, eligibility.error, messages[eligibility.error]);
      }
      const amount = logic.cleanMoney(codeData.amount);
      const credited = logic.creditSave(
        saveSnap.exists ? saveSnap.data().data : null,
        profile ? profile.money : null,
        amount
      );
      tx.set(codeRef, { used: (Math.floor(Number(codeData.used)) || 0) + 1 }, { merge: true });
      tx.set(redeemedRef, { uid: user.uid, at, amount });
      tx.set(saveRef, { data: credited.raw, updatedAt: at });
      const patch = { money: credited.after, level: credited.level, updatedAt: at };
      if (!profile || !profile.createdAt) patch.createdAt = at;
      if (!profile) {
        patch.name = String(user.name || '');
        patch.email = String(user.email || '');
      }
      tx.set(userRef, patch, { merge: true });
      tx.set(backend.auditRef(db), {
        type: 'redeem', targetUid: user.uid, code, amount,
        before: credited.before, after: credited.after, at
      });
      return { amount, money: credited.after };
    });
    return res.status(200).json({ ok: true, amount: result.amount, money: result.money });
  } catch (err) {
    return backend.fail(res, err);
  }
};
