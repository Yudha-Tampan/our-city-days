'use strict';

// POST /api/admin/reset-save { uid }
// Reset save pemain ke awal (saldo ¥500, level 1, tas kosong, dst.) dan
// samakan users/{uid}.money/level. Nama/email/banned profil tidak diubah.
// Respons: { ok:true, uid, money }

const backend = require('../_lib/backend.js');
const logic = require('../_lib/logic.js');

module.exports = async (req, res) => {
  if (!backend.begin(req, res, { methods: ['POST'], bucket: 'admin-reset-save', maxPerMinute: 30 })) return;
  const admin = await backend.requireAdmin(req, res);
  if (!admin) return;

  const body = backend.parseBody(req);
  const uid = logic.validateUid(body.uid);
  if (!uid) return backend.sendError(res, 400, 'invalid_request', 'UID pemain tidak valid.');

  try {
    const db = backend.getDb();
    const at = Date.now();
    const fresh = await db.runTransaction(async tx => {
      const saveRef = db.collection('saves').doc(uid);
      const userRef = db.collection('users').doc(uid);
      const [saveSnap, userSnap] = await Promise.all([tx.get(saveRef), tx.get(userRef)]);
      if (!saveSnap.exists && !userSnap.exists) {
        throw backend.httpError(404, 'user_not_found', 'Pemain tidak ditemukan.');
      }
      const built = logic.buildFreshSave(saveSnap.exists ? saveSnap.data().data : null);
      tx.set(saveRef, { data: built.raw, updatedAt: at });
      tx.set(userRef, { money: built.money, level: built.level, updatedAt: at }, { merge: true });
      tx.set(backend.auditRef(db), {
        type: 'reset-save', adminEmail: admin.email, targetUid: uid, at
      });
      return built;
    });
    return res.status(200).json({ ok: true, uid, money: fresh.money });
  } catch (err) {
    return backend.fail(res, err);
  }
};
