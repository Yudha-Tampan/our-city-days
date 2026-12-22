'use strict';

// POST /api/admin/ban { uid, banned, reason }
// Ban/unban pemain: users/{uid}.banned (merge, field lain utuh) + auditLog.
// Pemain banned disaring dari leaderboard dan ditolak redeem/hadiah harian.
// Respons: { ok:true, uid, banned }

const backend = require('../_lib/backend.js');
const logic = require('../_lib/logic.js');

module.exports = async (req, res) => {
  if (!backend.begin(req, res, { methods: ['POST'], bucket: 'admin-ban', maxPerMinute: 60 })) return;
  const admin = await backend.requireAdmin(req, res);
  if (!admin) return;

  const body = backend.parseBody(req);
  const uid = logic.validateUid(body.uid);
  const reason = logic.validateReason(body.reason);
  if (!uid) return backend.sendError(res, 400, 'invalid_request', 'UID pemain tidak valid.');
  if (typeof body.banned !== 'boolean') {
    return backend.sendError(res, 400, 'invalid_request', 'Field banned harus true atau false.');
  }
  const banned = body.banned;

  try {
    const db = backend.getDb();
    const at = Date.now();
    await db.runTransaction(async tx => {
      const saveRef = db.collection('saves').doc(uid);
      const userRef = db.collection('users').doc(uid);
      const [saveSnap, userSnap] = await Promise.all([tx.get(saveRef), tx.get(userRef)]);
      if (!saveSnap.exists && !userSnap.exists) {
        throw backend.httpError(404, 'user_not_found', 'Pemain tidak ditemukan.');
      }
      tx.set(userRef, { banned, updatedAt: at }, { merge: true });
      tx.set(backend.auditRef(db), {
        type: banned ? 'ban' : 'unban', adminEmail: admin.email,
        targetUid: uid, banned, reason, at
      });
    });
    return res.status(200).json({ ok: true, uid, banned });
  } catch (err) {
    return backend.fail(res, err);
  }
};
