'use strict';

// GET /api/announcement — pengumuman global saat ini. Publik, tanpa login.
// Respons: { announcement:{ text, at } } atau { announcement:null }.
// Tetap 503 backend_not_configured bila backend belum dikonfigurasi.

const backend = require('./_lib/backend.js');

module.exports = async (req, res) => {
  if (!backend.begin(req, res, { methods: ['GET'], bucket: 'announcement', maxPerMinute: 120 })) return;
  try {
    const snap = await backend.getDb().collection('config').doc('announcement').get();
    if (!snap.exists) return res.status(200).json({ announcement: null });
    const v = snap.data();
    const text = typeof v.text === 'string' ? v.text : '';
    if (!text) return res.status(200).json({ announcement: null });
    return res.status(200).json({ announcement: { text, at: Number(v.at) || 0 } });
  } catch (err) {
    return backend.fail(res, err);
  }
};
