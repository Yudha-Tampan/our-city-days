# Panel Admin — Our City Days

Panel admin ada di dalam HP di game (ikon **Admin** di layar HP) dan hanya
muncul kalau kamu login Google dengan akun admin:
**yudhatampan977@gmail.com**

Di panel itu kamu bisa melihat semua user beserta saldonya, mencari user,
lalu menambah/mengurangi saldo tiap user (termasuk saldomu sendiri).
User yang sedang bermain akan langsung menerima perubahan saldonya
(ada pemberitahuan di game), tanpa perlu reload.

## Wajib sekali: pasang aturan keamanan Firestore

Panel admin **tidak akan bisa** menampilkan/mengubah saldo user lain sebelum
aturan keamanan ini dipasang. Ini juga yang membuat panelnya aman beneran —
tanpa rules ini, siapa pun yang paham teknis bisa mengubah data user lain,
karena menyembunyikan tombol di game bukan pengaman.

Langkahnya (sekali saja, ±2 menit):

1. Buka [Firebase Console](https://console.firebase.google.com/) dan pilih
   proyek **ourcitydays**.
2. Di menu kiri, buka **Build → Firestore Database**.
3. Klik tab **Rules** di bagian atas.
4. Hapus isi editornya, lalu salin-tempel seluruh isi file
   [`firestore.rules`](firestore.rules) dari repo ini.
5. Klik **Publish** dan tunggu sampai ada tanda berhasil.

Setelah itu, buka game, login Google dengan akun admin, buka HP →
**Admin**. Daftar user akan terisi dari user yang sudah pernah login/simpan
ke cloud. User lama yang belum punya profil tetap muncul (nama/email kosong,
ditampilkan sebagai "User xxxxxxxx" dari UID-nya) dan saldonya tetap bisa
diubah.

## Catatan

- Ganti admin: ubah email di `ADMIN_EMAILS` (file `firebase.js`) **dan**
  email di `firestore.rules`, lalu publish ulang rules-nya.
- Email admin terlihat di kode publik repo — itu wajar untuk desain
  daftar-email seperti ini; yang melindungi data adalah rules di atas,
  bukan kerahasiaan emailnya.
- Satu kali tambah/kurang saldo dibatasi maksimal ¥10.000.000, dan saldo
  tidak pernah bisa minus (mentok di ¥0).
