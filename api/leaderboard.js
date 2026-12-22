'use strict';

// GET /api/leaderboard — 20 pemain teratas (level, lalu saldo).
// Wajib login (anonim boleh). Tanpa email/uid, pemain banned disaring.
// Respons: { entries:[{ rank, name, level, money }] }

const backend = require('./_lib/backend.js');
const logic = require('./_lib/logic.js');

module.exports = async (req, res) => {
  if (!backend.begin(req, res, { methods: ['GET'], bucket: 'leaderboard', maxPerMinute: 60 })) return;
  const user = await backend.requireUser(req, res);
  if (!user) return;
  try {
    const users = await backend.loadAllUsers(backend.getDb());
    return res.status(200).json({ entries: logic.leaderboardEntries(users) });
  } catch (err) {
    return backend.fail(res, err);
  }
};
