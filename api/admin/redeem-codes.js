'use strict';

// GET  /api/admin/redeem-codes — daftar kode redeem.
// POST /api/admin/redeem-codes { code?, amount, maxUses, expiresAt? }
//      Buat kode baru di redeemCodes/{CODE}; kode dibuatkan acak bila
//      kosong. 409 code_exists bila kode sudah dipakai.
// Respons POST: { ok:true, code:{ code, amount, maxUses, used, expiresAt } }
// Respons GET:  { codes:[{ code, amount, maxUses, used, expiresAt, createdAt }] }

const { randomInt } = require('crypto');
const backend = require('../_lib/backend.js');
const logic = require('../_lib/logic.js');

module.exports = async (req, res) => {
  if (!backend.begin(req, res, { methods: ['GET', 'POST'], bucket: 'admin-redeem-codes', maxPerMinute: 60 })) return;
  const admin = await backend.requireAdmin(req, res);
  if (!admin) return;

  try {
    const db = backend.getDb();

    if (req.method === 'GET') {
      const snap = await db.collection('redeemCodes').get();
      const codes = snap.docs
        .map(d => {
          const v = d.data();
          return {
            code: d.id,
            amount: logic.cleanMoney(v.amount),
            maxUses: Math.max(0, Math.floor(Number(v.maxUses)) || 0),
            used: Math.max(0, Math.floor(Number(v.used)) || 0),
            expiresAt: v.expiresAt === undefined ? null : v.expiresAt,
            createdAt: Number(v.createdAt) || 0
          };
        })
        .sort((a, b) => b.createdAt - a.createdAt || a.code.localeCompare(b.code));
      return res.status(200).json({ codes });
    }

    const checked = logic.validateRedeemCreate(backend.parseBody(req), Date.now());
    if (checked.error) return backend.sendError(res, 400, 'invalid_request', checked.error);
    const { amount, maxUses, expiresAt } = checked.value;
    const at = Date.now();

    // Kode pilihan admin: sekali coba, konflik = 409. Kode acak: coba
    // beberapa kali sampai dapat yang belum dipakai.
    const attempts = checked.value.code ? 1 : 5;
    for (let i = 0; i < attempts; i++) {
      const code = checked.value.code || logic.generateRedeemCode(randomInt);
      try {
        await db.runTransaction(async tx => {
          const ref = db.collection('redeemCodes').doc(code);
          const snap = await tx.get(ref);
          if (snap.exists) {
            throw backend.httpError(409, 'code_exists', 'Kode "' + code + '" sudah ada.');
          }
          tx.set(ref, {
            amount, maxUses, used: 0, expiresAt,
            createdAt: at, createdBy: admin.email
          });
          tx.set(backend.auditRef(db), {
            type: 'redeem-code-create', adminEmail: admin.email,
            code, amount, maxUses, expiresAt, at
          });
        });
        return res.status(200).json({
          ok: true, code: { code, amount, maxUses, used: 0, expiresAt }
        });
      } catch (err) {
        const isConflict = err && err.error === 'code_exists';
        if (!isConflict || i === attempts - 1) throw err;
      }
    }
    // Tidak tercapai (loop selalu return/throw), jaga-jaga saja.
    return backend.sendError(res, 500, 'internal_error', 'Terjadi kesalahan di server. Coba lagi nanti.');
  } catch (err) {
    return backend.fail(res, err);
  }
};
