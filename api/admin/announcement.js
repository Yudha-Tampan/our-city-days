'use strict';

// POST   /api/admin/announcement { text } — pasang pengumuman global.
// DELETE /api/admin/announcement          — hapus pengumuman.
// Tersimpan di config/announcement { text, at, by } + auditLog.
// Respons: { ok:true, announcement:{ text, at } } atau announcement:null.

const backend = require('../_lib/backend.js');
const logic = require('../_lib/logic.js');

module.exports = async (req, res) => {
  if (!backend.begin(req, res, { methods: ['POST', 'DELETE'], bucket: 'admin-announcement', maxPerMinute: 30 })) return;
  const admin = await backend.requireAdmin(req, res);
  if (!admin) return;

  try {
    const db = backend.getDb();
    const at = Date.now();
    const ref = db.collection('config').doc('announcement');

    if (req.method === 'DELETE') {
      const batch = db.batch();
      batch.delete(ref);
      batch.set(backend.auditRef(db), {
        type: 'announcement-clear', adminEmail: admin.email, at
      });
      await batch.commit();
      return res.status(200).json({ ok: true, announcement: null });
    }

    const text = logic.validateAnnouncement(backend.parseBody(req).text);
    if (!text) {
      return backend.sendError(res, 400, 'invalid_request',
        'Teks pengumuman wajib diisi, maksimal ' + logic.MAX_ANNOUNCEMENT_LENGTH + ' karakter.');
    }
    const batch = db.batch();
    batch.set(ref, { text, at, by: admin.email });
    batch.set(backend.auditRef(db), {
      type: 'announcement', adminEmail: admin.email, text, at
    });
    await batch.commit();
    return res.status(200).json({ ok: true, announcement: { text, at } });
  } catch (err) {
    return backend.fail(res, err);
  }
};
