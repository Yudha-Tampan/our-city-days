# Our City Days — v68

## Ditambahkan
- Efek hujan di layar (garis hujan dan lapisan biru redup) untuk lokasi luar ruangan: jalan utama, festival sekolah, festival pantai, dan pantai.
- Efek mendung (lapisan abu-abu) saat cuaca berawan.
- Toast saat cuaca berganti, misalnya "Hujan mulai turun. Jangan lupa bawa payung!".
- Sistem HP: HP berkurang perlahan saat badan lemas (makanan atau minuman di bawah 20), dan pulih perlahan saat makanan dan minuman sudah cukup (minimal 50). HP tidak turun di bawah 10.
- Peringatan saat HP di bawah 30.
- Bangun tidur memulihkan 40 HP (maksimal 100).
- Transisi latar siang → sore → malam dibuat halus (crossfade sekitar 20 menit game) di jalan dan lokasi festival, menggantikan perpindahan gambar yang tiba-tiba.
- Toast saat tombol HP ditekan ketika dialog masih berjalan, supaya pemain tahu penyebabnya.

## Diperbaiki
- Bar HP sebelumnya tidak pernah berubah; sekarang terhubung ke sistem makan dan minum serta tidur.
- Fungsi `nightFactor` yang tidak pernah dipakai dihapus dan digantikan oleh sistem transisi latar.
- Nilai HP lama di save file tanpa field `hp` otomatis dinormalisasi ke 100.

# Our City Days — v69

## Ditambahkan
- Suara hujan ambient (noise yang difilter) yang volumenya mengikuti intensitas hujan di lokasi luar. Audio dimulai setelah pemain pertama kali berinteraksi, sesuai aturan browser, dan dibisukan saat di menu atau pause.
- Sakura berteduh saat hujan di siang dan sore: ia berjalan ke minimarket (yang punya atap), berdiri diam di sana, lalu kembali ke jadwalnya saat cuaca cerah. Saat malam ia tetap pulang seperti biasa.
- Jika ditanya saat berteduh, Sakura menjawab bahwa ia sedang berteduh menunggu hujan reda.
- Tombol HP tampak redup selama dialog berjalan, dan toast menjelaskan bahwa HP baru bisa dibuka setelah percakapan selesai.

## Tes
- Tes unit NPC bertambah 4 (perilaku berteduh, kembali ke jadwal, tidak berteduh di malam, dan batas area jalan).
