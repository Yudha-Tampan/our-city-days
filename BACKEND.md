# Backend Our City Days (v91)

Backend serverless di folder `api/` (Vercel Functions) + Firebase Admin SDK.
Tujuannya: fitur yang tidak aman dilakukan dari client — ban pemain, kode
redeem, hadiah harian, pengumuman global, leaderboard, statistik, dan
catatan audit — dijalankan server dengan hak penuh ke Firestore, setelah
memverifikasi ID token Firebase pemain/admin.

## Arsitektur

- `api/_lib/logic.js` — logika murni (validasi, leaderboard, statistik,
  hadiah harian, redeem, save segar). Bisa dites: `node --test tests/*.test.js`.
  Sebagian fungsi diduplikasi minimal dari `admin.js` di root karena file
  di luar `api/` belum tentu ikut ter-bundle ke fungsi serverless.
- `api/_lib/backend.js` — inisialisasi Admin SDK dari environment variable,
  verifikasi token, rate limit per IP, helper error JSON, audit.
- Endpoint di `api/*.js` (pemain) dan `api/admin/*.js` (admin).
  Folder `api/_lib/` diawali garis bawah sehingga tidak menjadi endpoint.
- Koleksi Firestore: `saves/{uid}`, `users/{uid}` (sudah ada), ditambah
  `auditLog/{id}`, `redeemCodes/{CODE}` (+ subkoleksi `redeemedBy/{uid}`),
  dan `config/announcement`.
- Semua perubahan saldo (admin, redeem, hadiah harian, reset) berjalan
  dalam transaksi Firestore dan menulis entri `auditLog` yang sama
  transaksinya, jadi tidak ada perubahan tanpa catatan.
- Admin dikenali dari email `yudhatampan977@gmail.com` pada ID token yang
  terverifikasi (`email_verified`). Token pemain anonim diterima untuk
  leaderboard/redeem/hadiah harian.
- **Perilaku fallback:** selama environment variable belum dipasang, semua
  endpoint backend menjawab `503 {error:"backend_not_configured"}` (bukan
  crash). Game tetap jalan seperti v90; fitur backend di client tinggal
  menampilkan pesan "belum aktif" / menyembunyikan tombolnya.

## Daftar endpoint

Admin (header `Authorization: Bearer <ID token admin>`):

| Metode & path | Body | Respons sukses |
| --- | --- | --- |
| `GET /api/admin/users` | — | `{users:[{uid,name,email,level,money,banned,updatedAt}]}` |
| `POST /api/admin/balance` | `{uid,delta,reason}` | `{ok,uid,before,after,money}` |
| `POST /api/admin/ban` | `{uid,banned,reason}` | `{ok,uid,banned}` |
| `POST /api/admin/reset-save` | `{uid}` | `{ok,uid,money}` (save segar, ¥500) |
| `POST /api/admin/announcement` | `{text}` | `{ok,announcement:{text,at}}` |
| `DELETE /api/admin/announcement` | — | `{ok,announcement:null}` |
| `POST /api/admin/redeem-codes` | `{code?,amount,maxUses,expiresAt?}` | `{ok,code:{code,amount,maxUses,used,expiresAt}}` |
| `GET /api/admin/redeem-codes` | — | `{codes:[{code,amount,maxUses,used,expiresAt,createdAt}]}` |
| `GET /api/admin/stats` | — | `{totalUsers,active7d,totalBalance,newUsers7d,audit:[20 terakhir]}` |

Pemain (login, anonim boleh):

| Metode & path | Body | Respons sukses |
| --- | --- | --- |
| `GET /api/leaderboard` | — | `{entries:[{rank,name,level,money}]}` (20 teratas, tanpa email, banned disaring) |
| `POST /api/redeem` | `{code}` | `{ok,amount,money}` |
| `POST /api/daily-reward` | — | `{ok,claimed,amount?,money,streak,date}` |
| `GET /api/announcement` | — | `{announcement:{text,at}\|null}` (publik, tanpa login) |

Error umum: `401 unauthorized`, `403 forbidden` (bukan admin),
`403 banned` (redeem/hadiah harian untuk pemain yang di-ban),
`400 invalid_request`, `404 user_not_found` / `code_not_found`,
`409 code_exists` / `code_used_up` / `already_redeemed`,
`410 code_expired`, `429 rate_limited`, `405 method_not_allowed`,
`503 backend_not_configured`. Semua waktu (`at`, `updatedAt`, `expiresAt`,
`createdAt`) dalam milidetik epoch.

Aturan main:

- Delta saldo admin: bilangan bulat bukan nol, maks ±10.000.000, hasil
  tidak pernah negatif. Alasan (`reason`) opsional, maks 200 karakter,
  masuk audit.
- Hadiah harian: sekali per hari kalender **Asia/Jakarta**, ¥100 + bonus
  streak ¥20/hari (bonus maks ¥200, total maks ¥300). Streak reset bila
  bolong sehari.
- Kode redeem: 3–32 karakter huruf/angka/tanda hubung (huruf besar),
  sekali per pemain, `used` tidak melebihi `maxUses`, `expiresAt` opsional
  (ms epoch atau string ISO). Kode kosong = dibuatkan acak 8 karakter.
- Pengumuman maks 500 karakter.
- `newUsers7d` hanya menghitung pemain yang profilnya punya `createdAt`
  (dicap backend saat pertama kali klaim harian/redeem). Pemain lama
  sebelum v91 belum punya `createdAt`, jadi awalnya angka ini kecil —
  itu wajar, bukan bug.

Yang **sengaja tidak** dibuat: endpoint validasi save (`save-validate`).
Save game masih ditulis client (pemain secara teknis bisa mengubah saldo
sendiri lewat Firestore SDK, sama seperti sebelumnya) — memvalidasi save
di server berisiko menolak save sah dan merusak progres pemain. Backend
v91 mengamankan fitur lintas-pemain (redeem, ban, audit, dll.), bukan
mengunci save per pemain.

## Cara mengaktifkan (langkah Clara, sekali saja)

Backend butuh "kunci server" Firebase (service account). Kunci ini seperti
kata sandi utama database — **jangan pernah dikirim lewat chat, jangan
dimasukkan ke repo/GitHub, jangan dibagikan ke siapa pun.** Kunci hanya
ditempel langsung ke Vercel oleh Clara sendiri.

1. Buka [Firebase Console](https://console.firebase.google.com), pilih
   project **ourcitydays**.
2. Klik ikon gerigi **Project settings** → tab **Service accounts**.
3. Klik **Generate new private key** → **Generate key**. File JSON
   terunduh ke komputer.
4. Buka [Vercel](https://vercel.com), project **our-city-days** →
   **Settings** → **Environment Variables**.
5. Tambah variabel baru:
   - Name: `FIREBASE_SERVICE_ACCOUNT`
   - Value: **seluruh isi** file JSON yang terunduh tadi (buka file-nya,
     salin semua teksnya, tempel apa adanya — termasuk tanda kurungnya).
   - Environment: centang **Production** (boleh sekalian Preview).
   - Klik **Save**.
6. **Hapus file JSON** yang terunduh dari komputer (termasuk dari folder
   Downloads dan Recycle Bin/Trash) setelah ditempel ke Vercel.
7. Redeploy: di Vercel tab **Deployments**, deployment terakhir →
   menu `...` → **Redeploy** (atau push commit baru ke GitHub).
8. Terbitkan rules baru: Firebase Console → **Firestore Database** →
   tab **Rules** → ganti isinya dengan isi file `firestore.rules` terbaru
   dari repo → **Publish**.

Alternatif langkah 5 (bila menempel JSON utuh bermasalah): pakai tiga
variabel terpisah — `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, dan
`FIREBASE_PRIVATE_KEY` (isi `private_key` dari JSON; `\n` di dalamnya boleh
dibiarkan apa adanya, server mengubahnya jadi baris baru). Cukup salah
satu cara; jangan pakai dua-duanya.

## Cara mengecek sudah aktif

- Sebelum kunci dipasang: buka `https://our-city-days.vercel.app/api/announcement`
  → harus menjawab `{"error":"backend_not_configured",...}` (503). Itu
  tanda endpoint hidup tapi belum dikonfigurasi.
- Sesudah redeploy dengan kunci: URL yang sama menjawab
  `{"announcement":null}` (200). Lalu pasang pengumuman dari panel admin
  di game dan muat ulang — pengumuman harus muncul.

## Catatan rules

`firestore.rules` baru menambahkan: `auditLog` hanya dibaca admin dan
tidak bisa ditulis client; `redeemCodes` tidak bisa diakses client sama
sekali (supaya kode tidak bisa diintip); `config/announcement` dibaca
publik, ditulis admin; pemain tidak bisa mengubah flag `banned` miliknya
sendiri. Server (Admin SDK) melewati rules, jadi backend tetap bekerja
sebelum/sesudah rules diterbitkan — tapi rules baru tetap harus
diterbitkan (langkah 8) supaya perlindungan `banned` dan koleksi baru
berlaku untuk akses client langsung.

## Pengembangan

- Tes logika: `node --test tests/*.test.js` (termasuk `tests/backend.test.js`).
- Dependensi: `firebase-admin` (lihat `package.json`, Node ≥ 22).
- `vercel.json`: `api/chat.js` tetap `maxDuration` 50 detik, endpoint
  backend 30 detik.
