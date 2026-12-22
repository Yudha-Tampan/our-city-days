'use strict';

// GET /api/admin/users — daftar semua pemain untuk panel admin.
// Respons: { users: [{ uid, name, email, hasGoogle, level, money, banned, updatedAt }] }
// Nama/email kosong dilengkapi dari Firebase Auth + di-backfill ke profil.

const backend = require('../_lib/backend.js');

module.exports = async (req, res) => {
  if (!backend.begin(req, res, { methods: ['GET'], bucket: 'admin-users', maxPerMinute: 60 })) return;
  const admin = await backend.requireAdmin(req, res);
  if (!admin) return;
  try {
    const users = await backend.loadAllUsers(backend.getDb(), { enrichIdentity: true });
    return res.status(200).json({
      users: users.map(u => ({
        uid: u.uid, name: u.name, email: u.email, hasGoogle: !!u.email,
        level: u.level, money: u.money, banned: u.banned, updatedAt: u.updatedAt
      }))
    });
  } catch (err) {
    return backend.fail(res, err);
  }
};
