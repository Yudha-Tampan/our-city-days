'use strict';

// GET /api/admin/stats — ringkasan untuk panel admin + 20 audit terakhir.
// Respons: { totalUsers, active7d, totalBalance, newUsers7d, audit:[...] }

const backend = require('../_lib/backend.js');
const logic = require('../_lib/logic.js');

// Hanya field audit yang dikenal yang diteruskan ke client.
const AUDIT_FIELDS = [
  'type', 'adminEmail', 'targetUid', 'delta', 'before', 'after', 'reason',
  'banned', 'text', 'code', 'amount', 'maxUses', 'expiresAt', 'streak', 'date', 'at'
];

module.exports = async (req, res) => {
  if (!backend.begin(req, res, { methods: ['GET'], bucket: 'admin-stats', maxPerMinute: 60 })) return;
  const admin = await backend.requireAdmin(req, res);
  if (!admin) return;
  try {
    const db = backend.getDb();
    const [users, auditSnap] = await Promise.all([
      backend.loadAllUsers(db),
      db.collection('auditLog').orderBy('at', 'desc').limit(20).get()
    ]);
    const stats = logic.computeStats(users, Date.now());
    const audit = auditSnap.docs.map(d => {
      const v = d.data();
      const entry = {};
      for (const field of AUDIT_FIELDS) {
        if (v[field] !== undefined) entry[field] = v[field];
      }
      return entry;
    });
    return res.status(200).json(Object.assign({}, stats, { audit }));
  } catch (err) {
    return backend.fail(res, err);
  }
};
