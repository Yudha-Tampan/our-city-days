'use strict';

// POST /api/admin/balance { uid, delta, reason }
// Tambah/kurang saldo pemain secara transaksional di saves/{uid} (saldo
// tidak pernah negatif), cerminkan ke users/{uid}.money, catat auditLog.
// Respons: { ok:true, uid, before, after, money }

const backend = require('../_lib/backend.js');
const logic = require('../_lib/logic.js');

module.exports = async (req, res) => {
  if (!backend.begin(req, res, { methods: ['POST'], bucket: 'admin-balance', maxPerMinute: 60 })) return;
  const admin = await backend.requireAdmin(req, res);
  if (!admin) return;

  const body = backend.parseBody(req);
  const uid = logic.validateUid(body.uid);
  const delta = logic.validateDelta(body.delta);
  const reason = logic.validateReason(body.reason);
  if (!uid) return backend.sendError(res, 400, 'invalid_request', 'UID pemain tidak valid.');
  if (delta === null) {
    return backend.sendError(res, 400, 'invalid_request',
      'Delta harus bilangan bulat bukan nol, maksimal ' + logic.MAX_DELTA + '.');
  }

  try {
    const db = backend.getDb();
    const at = Date.now();
    const result = await db.runTransaction(async tx => {
      const saveRef = db.collection('saves').doc(uid);
      const userRef = db.collection('users').doc(uid);
      const [saveSnap, userSnap] = await Promise.all([tx.get(saveRef), tx.get(userRef)]);
      if (!saveSnap.exists && !userSnap.exists) {
        throw backend.httpError(404, 'user_not_found', 'Pemain tidak ditemukan.');
      }
      const profile = userSnap.exists ? userSnap.data() : null;
      const credited = logic.creditSave(
        saveSnap.exists ? saveSnap.data().data : null,
        profile ? profile.money : null,
        delta
      );
      tx.set(saveRef, { data: credited.raw, updatedAt: at });
      tx.set(userRef, { money: credited.after, level: credited.level, updatedAt: at }, { merge: true });
      tx.set(backend.auditRef(db), {
        type: 'balance', adminEmail: admin.email, targetUid: uid,
        delta, before: credited.before, after: credited.after, reason, at
      });
      return credited;
    });
    return res.status(200).json({
      ok: true, uid, before: result.before, after: result.after, money: result.after
    });
  } catch (err) {
    return backend.fail(res, err);
  }
};
