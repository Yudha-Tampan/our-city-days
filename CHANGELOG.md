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

# Our City Days — v70

## Ditambahkan
- Modul `vitals.js` berisi aturan lapar, haus, HP, dan periode waktu dalam satu tempat, dengan tes sendiri.
- Sakura memperhatikan pemain yang sedang lemas: saat disapa, ia bertanya apakah pemain sudah makan atau minum.
- Saat tidur, lapar dan haus turun lebih pelan (30% kecepatan normal), dan HP turun lebih pelan jika pemain tidur dalam keadaan lemas.
- Bangun dengan perut kosong hanya memulihkan 15 HP (biasanya 40), dengan pesan yang menjelaskan kondisinya.
- Toast saat periode waktu berganti (Pagi, Siang, Sore, Malam).
- Menu "Beri hadiah" kini berhalaman: 3 barang per halaman dengan tombol "Lainnya ›".

## Diperbaiki
- Menu "Beri hadiah" hanya menampilkan 4 jenis barang pertama; barang berikutnya tidak bisa diberikan.
- Label waktu di HUD sekarang sama dengan periode yang dipakai NPC dan latar. Sebelumnya "Pagi" berakhir pukul 10.00, padahal NPC dan latar berganti pukul 11.00.
- Memuat save dengan nilai waktu atau posisi yang rusak tidak lagi menghasilkan NaN.
- Memuat save membersihkan status sementara (dialog, chat, portal, tas, dan popup pasangan) yang bisa tertinggal dari sesi sebelumnya.
- Keranjang yang berisi produk yang sudah tidak ada di konfigurasi dibuang saat memuat save, sehingga total belanja tidak error.
- Barang yang dibutuhkan untuk quest Sakura (Aqua dan Oreo saat tahap 1) dijaga agar tidak bisa dimakan atau diberikan. Menu sosial dengan Sakura baru terbuka di tahap 2, jadi ini pengaman tambahan.

## Tes
- Tes `vitals.test.js` baru: 10 tes untuk periode waktu, peluruhan saat tidur, HP, pemulihan saat bangun, dan pembersihan keranjang.
- Tes NPC bertambah 2 (sapaan saat lemas dan saat sehat).

# Our City Days — v71

## Ditambahkan
- Dialog NPC di Pantai dan City Mall kini menanggapi cuaca dan waktu. Misalnya, pengunjung pantai berkomentar saat hujan atau malam, dan pengunjung lain menyebut panas di siang hari.
- Satpam Mall menyarankan pemain makan dulu jika tas hampir penuh.

## Diperbaiki
- Dialog NPC pantai dan mall tidak lagi sama setiap kali diajak bicara.

# Our City Days — v72

## Ditambahkan
- Quest sampingan "Antar Teh Botol". Satpam City Mall meminta pemain membawa Teh Botol dari 24h Convenience ke pengunjung pantai yang kehausan. Hadiahnya ¥150 dan 30 EXP.
- Teh Botol untuk quest ini dijaga agar tidak bisa dimakan selama quest aktif.
- Quest sampingan muncul di aplikasi Quest, dan statusnya tersimpan di save.

# Our City Days — v73

## Ditambahkan
- Animasi jalan baru untuk karakter laki-laki: 8 frame dari video walk cycle, dengan latar hijau dihapus (transparan). Ukuran dan posisi kaki dibuat sama dengan sprite lama.

## Diubah
- Perempuan tetap memakai dua frame jalan yang bergantian, seperti sebelumnya, sekarang lewat peta frame yang sama dengan laki-laki.
- Kecepatan animasi jalan: 8 frame per detik.

# Our City Days — v75

## Diperbaiki
- Animasi lompat, jatuh, dan mendarat untuk karakter laki-laki sebelumnya terpotong di bagian atas saat puncak lompatan (kepala dan tangan keluar dari kanvas sprite), sehingga karakter terlihat hilang. Frame udara kini dibuat ulang dari video jump cycle baru dengan kanvas yang lebih tinggi.
- Ukuran karakter saat di udara disesuaikan (faktor 1.231) agar sama dengan ukuran saat berjalan.

# Our City Days — v76

## Ditambahkan
- Animasi lemas untuk karakter laki-laki: siklus jalan 8 frame dari video weak walk cycle, dan sprite diam lemas.
- Karakter menjadi lemas saat stamina habis (lari sampai bar kosong). Kondisi lemas hilang saat bar stamina penuh lagi.

## Diubah
- Saat lemas karena stamina habis, karakter tidak bisa lari atau lompat, dan kecepatan jalannya dibatasi, sama seperti lemas karena lapar/haus.

# Our City Days — v77

## Ditambahkan
- NPC pemegang payung (pria, pagi saat hujan) kini memakai animasi jalan: 8 frame dari video umbrella walk, dengan latar transparan. Saat diam, NPC tetap memakai sprite lama.

# Our City Days — v78

## Diperbaiki
- NPC pemegang payung (pria, pagi saat hujan) tidak lagi keluar dari layar saat berjalan. Sebelumnya NPC bisa berjalan jauh di luar layar, sehingga terlihat tiba-tiba hilang lalu muncul lagi dari tepi. Kini NPC berpatroli bolak-balik di dalam area layar pemain.

# Our City Days — v79

## Ditambahkan
- Lokasi baru: Stasiun Kota (peron 1). Bisa dituju lewat aplikasi Portal di HP.
- Animasi kereta di stasiun: kereta datang dari kiri, berhenti di peron, lalu berangkat ke kanan sambil membesar, lalu jeda sebelum kereta berikutnya.

# Our City Days — v80

## Diperbaiki
- Kereta di Stasiun Kota kini berjalan tepat di atas rel. Sebelumnya alas kereta terlalu rendah dan melayang di depan rel. Saat berangkat, kereta juga mengikuti kemiringan rel.

# Our City Days — v81

## Diperbaiki
- Kereta di Stasiun Kota kini memakai potongan frame asli dari video referensi. Posisi, ukuran, dan alas kereta di rel sama dengan video, termasuk saat mendekat dan berangkat. Sebelumnya posisi kereta ditebak dari perkiraan sehingga tidak tepat di rel.

# Our City Days — v82

## Diperbaiki
- Kereta di Stasiun Kota kini digerakkan sistem fisika baru (`train.js`): kereta datang mengerem halus mengikuti kurva pengereman dan berhenti tepat di peron, berhenti sekitar 4 detik, lalu berangkat dengan akselerasi bertahap, pergi, dan jeda rel kosong sebelum kereta berikutnya. Sebelumnya kereta memakai 87 potongan frame video yang diputar berdasarkan jam dinding, sehingga saat datang kereta meluncur melayang di atas lantai peron, gerakannya patah-patah di 6 fps, dan masuk stasiun di tengah siklus membuat kereta teleport ke fase acak.
- Waktu kereta kini hanya maju selama pemain berada di stasiun dan ikut berhenti saat pause, membuka HP, atau dialog. Masuk stasiun selalu memulai kedatangan kereta dari jauh.
- Kereta selalu duduk di rel di balik garis kuning mengikuti perspektif latar, dan lewat di belakang tiang peron serta tepi lantai peron (okusi latar), tidak lagi menembus atau melayang di atas ubin peron.
- Pemain tidak lagi bisa berjalan sampai ke garis kuning/area rel di ujung kanan peron, dan tidak bisa menembus tiang peron stasiun.
- Aset kereta diringkas dari 87 frame menjadi 1 sprite, sehingga ukuran game lebih kecil dan loading lebih ringan.

## Tes
- Tes `train.test.js` baru: 6 tes untuk pengereman berhenti tepat tanpa overshoot, fase berhenti-berangkat-pergi-datang lagi, akselerasi berangkat bertahap (jerk terbatas), proyeksi perspektif monoton dan pose berhenti yang sama dengan frame lama, sudut roda yang diam saat kereta berhenti, dan reset kedatangan.

# Our City Days — v83

## Diperbaiki
- Kereta kini datang dari jauh di ujung kiri rel: muncul mungil dekat titik hilang, membesar sambil mendekat dan mengerem sampai berhenti di peron. Sebelumnya kereta tiba-tiba muncul (pop-in) sudah berukuran sedang di tengah layar.
- Bintik hitam dan tambalan robek di bodi bawah kereta dihilangkan. Penyebabnya sprite kereta berlubang di bagian skirt/bogie (sisa potongan frame video) dan latar stasiun yang berbintik di area rel; keduanya kini dibersihkan, jadi bodi kereta utuh di semua rasio layar.
- Pemain kini bisa jalan-jalan bebas di seluruh peron Stasiun Kota, termasuk bergerak mendekat dan menjauh dari kamera (tombol W/▲ dan S/▼ di keyboard, tombol ▲▼ di layar sentuh saat di stasiun). Ukuran karakter menyesuaikan kedalaman, dan lompat tetap bisa dari kedalaman mana pun. Di lokasi lain tombol bawah tetap untuk jongkok.
- Batas jalan di peron mengikuti garis kuning: pemain bisa berjalan sampai ujung kanan peron melewati hidung kereta di sisi peron, tapi tidak bisa menyeberang ke area rel, menembus tiang peron, atau menembus bangku.

## Tes
- Tes `train.test.js` bertambah 2: kedatangan mulai mungil dari jauh di kiri dan membesar terus, serta area jalan peron yang tidak pernah menyeberangi garis kuning. Total 47 tes lulus.

# Our City Days — v84

## Diperbaiki
- Lompat di peron Stasiun Kota kini diskala kedalaman: karakter yang jauh (kecil) lompat lebih rendah di layar, karakter dekat kamera lompat lebih tinggi, dan mendarat di kedalaman yang sama. Sebelumnya tinggi lompat tetap, jadi karakter jauh melesat absurd sampai ke belakang HUD. Gerak mendekat/menjauh juga diperhalus supaya perubahan ukuran tidak terasa melompat.
- Bangku kiri dan semua tiang peron kini benda padat yang konsisten di semua kedalaman, dan batas kiri area jalan mengikuti perspektif peron. Sebelumnya karakter bisa berdiri di dalam area bangku dan jalan sampai tepi ekstrem kiri di belakang HUD. Lewat di depan bangku/tiang (lebih dekat kamera) tetap bisa.
- Bintik/tambalan di bodi bawah kereta dan jejak bintik di rel benar-benar dihilangkan. Sprite kereta direkonstruksi offline (skirt, garis merah, pintu, underframe, bogie) dan latar stasiun dibersihkan offline (inpaint area rel + muka peron jauh dicat ulang); keduanya ditanam sebagai data URI di `station-assets.js` karena push GitHub hanya menerima file teks. Perbaikan canvas runtime v83 yang tidak cukup bersih dihapus.

## Tes
- Tes `train.test.js` bertambah 2: puncak lompat sebanding skala kedalaman (simulasi fisika), dan bangku/tiang tidak bisa ditembus di kedalaman mana pun (simulasi jalan) sementara lewat di depannya tetap bisa. Total 49 tes lulus.

# Our City Days — v85

## Ditambahkan
- Karakter perempuan kini punya set animasi lengkap seperti laki-laki: jalan 8 frame, lari 8 frame (grounded, satu kaki selalu menapak, tanpa fase melayang), lompat/jatuh/mendarat, jongkok, dan jalan lemas 8 frame. Frame ditanam sebagai data URI di `girl-assets.js`.
- Animasi tidur untuk kedua karakter: badan naik-turun pelan mengikuti napas dan huruf Zzz melayang naik lalu memudar di atas kepala. Posisi tidur perempuan diperbaiki ke atas kasur (sebelumnya terbalik sampai ke meja).
- NPC kini bergerak di semua lokasi: panitia festival, pengunjung pantai, satpam mall (patroli), dan tamu hotel berjalan-jalan, berhenti dan menoleh saat pemain dekat; prompt Bicara mengikuti posisi mereka. Ibu di jalan utama juga berjalan santai di sekitar tempatnya.
- Stasiun Kota kini punya 3 penumpang: satu menunggu lalu naik saat kereta berhenti, satu turun dari kereta lalu jalan ke pintu keluar, dan satu menunggu kereta berikutnya. Mereka menghormati garis kuning, tiang, dan bangku, dan bisa diajak bicara saat menunggu.
- Pengumuman stasiun: toast saat kereta akan tiba, tiba di Peron 1, dan berangkat.
- Emote lambaian tangan (tombol 👋 atau tombol V): karakter melompat kecil gembira, hati/not melayang, NPC terdekat menoleh.
- Debu kaki saat lari dan saat mendarat dari lompat.

## Diperbaiki
- Tombol keluar di Stasiun Kota kini berfungsi (Kembali Pulang); sebelumnya tidak melakukan apa-apa.
- Crash pada NPC pejalan hujan di layar sangat sempit diperbaiki, dan satu error runtime tidak lagi membekukan game selamanya (frame berikutnya selalu dijadwalkan).
- Soft-lock tombol PACARAN setelah reload di tengah pengakuan diperbaiki; riwayat chat dibatasi 200 pesan.
- Save kini disanitasi (uang/level/EXP, isi tas, kepemilikan kamar) dan interpolasi toko/tas di-escape; save rusak memberi pesan, bukan diam saja.
- Cloud save tidak lagi menimpa progres lokal yang lebih baru: stempel waktu hanya maju setelah push berhasil, push tertunda di-flush saat tab ditutup, dan error login Google tidak lagi membuat tombol macet.
- Tombol menu utama nonaktif sampai aset/config/festival siap, dan satu gambar yang macet tidak lagi menggagalkan boot (timeout 9 detik).
- Panel toko tidak lagi bisa difokus/dibeli dari luar layar dengan keyboard.
- API chat kini memeriksa origin dan membatasi 20 permintaan/menit per IP; server lokal tidak lagi crash pada URL rusak dan tidak menyajikan file internal; `.vercelignore` ditambahkan.
- Thumbnail portal stasiun tidak lagi menanam data URI 200KB; regex lookbehind yang membuat game gagal total di Safari lama diganti; favicon, meta description/theme-color, dan aria-live untuk toast ditambahkan.

## Tes
- Tes `npc-life.test.js` bertambah 15: NPC pengelana (batas, idle/jalan, menoleh, pause dekat pemain, kedalaman + garis kuning, terhalang tiang), ibu, dan siklus penumpang stasiun (naik/turun/menunggu, ketinggalan kereta, reset). Total 64 tes lulus.

# Our City Days — v86

## Diperbaiki
- Animasi jalan dan lari karakter perempuan dibuat ulang: tangan kini berayun berlawanan dengan kaki, badan lengkap di semua frame, dan lari tetap grounded (satu kaki selalu menapak, tanpa fase melayang). Frame dicek di checkerboard, di latar jalan pada skala game, dan sebagai GIF loop sebelum dirilis — versi v85 terlihat kaku dan jelek saat dimainkan.
- Pose diam dan diam-lemas karakter perempuan kini tampak samping seperti pose jalan, bukan sprite sempit lama yang mudah tertutup tombol prompt sampai hanya kaki yang kelihatan.
- Tombol prompt (Bicara, Masuk Gedung, Masuk Toko, dll.) dipindah ke kanan di atas tombol aksi, tidak lagi menutupi badan karakter di tengah layar. Kotak dialog juga dibuat lebih ramping.
- NPC yang berjalan (panitia festival, pengunjung pantai, satpam mall, tamu hotel, ibu, Sakura, dan penumpang stasiun) kini memakai frame jalan tampak samping dengan warna pembeda; sprite tampak depan hanya dipakai saat mereka diam. Sebelumnya sprite tampak depan meluncur menyamping seperti hantu.

## Tes
- Seluruh 64 tes yang ada tetap lulus; tidak ada logika baru yang perlu tes tambahan.

# Our City Days — v87

## Diperbaiki
- NPC tidak lagi berubah wujud saat berjalan. Di v86 semua NPC memakai frame jalan karakter pemain yang cuma diganti tint warna, jadi ibu berubah jadi anak sekolah, satpam jadi cowok seragam, dan jalanan penuh kembaran pemain. Sekarang tiap NPC punya siklus jalan 4 frame dari sprite aslinya sendiri (ditulis di npc-assets.js): Sakura tetap seragam sailor pita merah kaus kaki putih, ibu tetap celemek, panitia festival tetap kimono/hakama, pengunjung pantai tetap baju renang, satpam tetap berseragam, tamu hotel dan penumpang stasiun mengikuti sprite mereka. Frame dicek berdampingan dengan sprite diamnya pada skala game dan di komposit stasiun sebelum dirilis.

## Tes
- Seluruh 64 tes yang ada tetap lulus; tidak ada logika baru yang perlu tes tambahan.

# Our City Days — v88

## Ditambahkan
- Panel admin di dalam HP dalam game, hanya muncul untuk akun admin yang login Google (yudhatampan977@gmail.com). Isinya daftar semua user beserta nama, email, level, dan saldonya, pencarian user, tombol muat ulang, serta tambah/kurang saldo tiap user dengan konfirmasi. User lama tanpa profil tetap muncul dari save cloud-nya.
- Profil ringkas user (nama, email, saldo, level) dicerminkan ke Firestore `users/{uid}` setiap cloud save, supaya panel admin bisa menampilkan direktori user.
- Perubahan saldo dari admin langsung terasa di game user yang sedang bermain (pemberitahuan "Saldo kamu diperbarui admin") tanpa reload; mengubah saldo sendiri juga langsung diterapkan.
- `firestore.rules` + `ADMIN.md`: aturan keamanan Firestore (user hanya bisa mengakses datanya sendiri; hanya admin yang bisa membaca semua user dan mengubah saldo user lain) dan panduan memasangnya di Firebase Console. Panel tidak bisa menampilkan/mengubah saldo user lain sebelum rules dipublish.

## Tes
- Tes unit baru `tests/admin.test.js` (7 tes: pencocokan email admin, baca save, validasi jumlah, tambah/kurang saldo, gabung direktori user, pencarian, deteksi perubahan saldo saja). Seluruh tes lulus.

# Our City Days — v89

## Diperbaiki
- Stasiun: penumpang dan pemain tidak lagi saling menembus. Badan yang tumpang tindih didorong terpisah dengan lembut (NPC bergeser lebih banyak, pemain hanya sedikit), dan urutan gambar mengikuti kedalaman kaki sehingga yang jauh selalu di belakang yang dekat, dengan skala menurut kedalaman.
- Penumpang yang naik kereta tidak lagi teleport muncul di tengah peron pada siklus berikutnya: penumpang berikutnya masuk berjalan dari pintu masuk stasiun di kiri menuju area tunggunya. Yang turun tetap muncul dari pintu kereta dan yang menunggu tetap di peron.
- Kereta di layar lebar tidak lagi melebar/terpisah: lebar sprite kereta tidak lagi direntangkan mengikuti lebar layar, hanya posisi hidungnya, jadi badan kereta kaku dengan proporsi tetap di semua rasio. Kedatangan juga dimulai lebih kecil dan lebih jauh di rel di balik garis kuning, bukan melayang di atas ubin peron.
- Pengumuman stasiun (toast) dipindah lebih ke bawah supaya tidak menutupi pill HUD atas (nama lokasi/hari) di layar lebar maupun sempit.

## Tes
- Tes baru: pemisahan badan penumpang/pemain, urutan kedalaman, siklus penumpang masuk dari pintu masuk, dan proporsi kereta kaku di lebar 960/1280/1440. Seluruh 74 tes lulus.

# Our City Days — v90

## Diperbaiki
- Tembok tak terlihat di Stasiun Kota hilang. Kotak tabrakan tiang/bangku sebelumnya jauh lebih besar daripada bendanya: tiang utama alasnya berakhir di y~347 tapi memblokir jalan sampai kedalaman y422, tiang tengah alas y~326 memblokir sampai y388, ada kotak penghalang di x176-196 yang tidak ada bendanya, dan batas kiri peron berhenti di x130 (x117 di kedalaman awal) padahal lantai di kirinya kosong sampai bangku. Sekarang tapak tabrakan diukur rapat dari alas visual tiap tiang, bangku (dudukan dan kaki depan terpisah), dan tempat sampah, dan batas kiri mengikuti kaki dinding kaca (x~38 di kedalaman awal), jadi pemain bisa jalan di depan tiang dan di depan bangku tanpa kepentok apa pun. Tiang sisi rel memang berada di balik garis kuning, jadi kaki pemain selalu lewat di depannya dengan mulus.
- Menabrak benda secara diagonal (jalan menyamping sambil maju/mundur kedalaman) kini membuat karakter meluncur menyusuri benda itu, bukan berhenti total seperti kena tembok.
- Dorongan antar-badan penumpang diperlembut: radius badan 23px (sebelumnya 34px, terasa seperti medan gaya 68px), dorongan dibatasi tiap frame, dan NPC mengalah jauh lebih banyak daripada pemain. Pemisahan badan juga tidak lagi bisa mendorong pemain masuk bangku/tiang atau menyentakkannya ke tepi benda.

## Tes
- Tes grid simulasi baru: jalan kiri-kanan dan kanan-kiri di semua kedalaman kaki (348-502 tiap 10px) dan jalan kedalaman di semua x (tiap 40px), memastikan selalu sampai tujuan atau berhenti hanya di tepi benda asli dengan jalan memutar, tidak pernah masuk benda, dan garis kuning selalu dihormati. Ditambah tes meluncur diagonal, tapak rapat ke alas visual, dan pemisahan badan lembut/tidak mendorong masuk bangku. Seluruh 79 tes lulus.

# Our City Days — v91

## Diperbaiki
- Pill nama lokasi (mis. "Stasiun Kota") tidak lagi menutupi jam di kanan atas pada layar sempit/HP landscape: di lebar ≤1400px pill turun ke baris kedua di tengah, di antara kartu status dan kartu quest. Pengumuman (toast) tetap di bawahnya, dan nama lokasi panjang dipotong rapi dengan elipsis supaya tidak menabrak kartu quest.

## Ditambahkan (backend)
- Backend lengkap di Vercel (serverless functions `api/`): command admin (daftar user, tambah/kurang saldo dengan alasan, blokir/buka blokir, reset save, pengumuman global, buat/daftar kode redeem, statistik + log aktivitas), dan fitur pemain (leaderboard top 20, tukar kode redeem, hadiah harian sekali per hari Asia/Jakarta dengan bonus streak, banner pengumuman). Semua perubahan saldo transaksional dan dicatat di log audit Firestore.
- Keamanan: setiap command memverifikasi token login Google di server; command admin hanya untuk email admin terverifikasi. Kunci service account Firebase dibaca dari Environment Variable Vercel (`FIREBASE_SERVICE_ACCOUNT`), tidak ada di kode/repo. Panduan pemasangan ada di `BACKEND.md`; aturan Firestore baru di `firestore.rules` (log audit & kode redeem tidak bisa diakses klien, user tidak bisa membuka blokir dirinya sendiri).
- Panel admin di HP kini mencoba backend dulu dan otomatis kembali ke mode langsung (Firestore) bila backend belum aktif, dengan keterangan mode yang sedang dipakai. Aplikasi HP baru: Peringkat dan Hadiah. Akun yang diblokir admin melihat layar blokir dan cloud save-nya dimatikan.
- Selama Environment Variable belum dipasang, endpoint backend menjawab 503 dan game tetap bisa dimainkan penuh seperti sebelumnya (panel admin mode langsung tetap bekerja).

## Tes
- 18 tes backend baru (validasi input, urutan leaderboard, statistik, tanggal/streak hadiah harian, kelayakan redeem, gabung user + status blokir, save segar untuk reset, kredit saldo). Seluruh 97 tes lulus.

# Our City Days — v92

## Diperbaiki
- Panel admin tidak lagi menampilkan versi lama dari cache browser: semua script dan `style.css` kini dimuat dengan penanda versi (`?v=92`), dan `index.html` dikirim dengan `Cache-Control: no-cache, must-revalidate` (di `vercel.json`) supaya deploy berikutnya langsung sampai ke pemain tanpa perlu refresh paksa. Ini penyebab panel admin masih tampak seperti versi lama (tanpa statistik/pengumuman/redeem/log) padahal backend v91 sudah aktif.
- Panel admin kini bertab: Pengguna | Statistik | Pengumuman | Redeem | Log, langsung di bawah judul panel, dengan tab Pengguna terbuka secara default. Sebelumnya semua bagian bertumpuk dalam satu scroll panjang sehingga bagian di bawah daftar pengguna sulit ditemukan. Di layar portrait sempit tab membungkus dua baris supaya kelimanya tetap terlihat; banner status backend ("Terhubung ke backend ✓" / mode langsung / "Memeriksa koneksi backend…") selalu terlihat di bawah judul tanpa scroll, dan tombol Tutup HP selalu terjangkau di bawah sementara isi tab scroll di tengah (landscape maupun portrait).
- Kartu admin sendiri tidak lagi tampil sebagai "User <uid>": nama/email yang kosong di profil dilengkapi dari Firebase Auth oleh backend (`GET /api/admin/users` memakai Admin SDK `getUsers`, lalu di-backfill ke `users/{uid}`), dilengkapi juga saat login Google di klien, dan sesi anonim tidak lagi mengosongkan nama/email yang sudah tersimpan di profil. Akun lama/anonim yang memang belum pernah login Google kini berlabel jelas "User <uid> (belum login Google)".

## Tes
- Tes identitas baru: prioritas nama/email profil > identitas Auth > label belum login Google (`tests/admin.test.js` +4, `tests/backend.test.js` +1), dan tes struktural panel admin baru `tests/admin-ui.test.js` (6 tes: urutan/default tab, id kontrol unik di pane yang benar, banner tidak tersembunyi, layout tab/banner/footer tetap dengan isi scroll, cache-busting `?v=` seragam, header no-cache di `vercel.json`). Seluruh 108 tes lulus.

# Our City Days — v93

## Diperbaiki
- Login Google tidak lagi hilang setelah refresh: sesi kini dipasang eksplisit ke penyimpanan lokal browser (`browserLocalPersistence`) saat boot dan sebelum login popup/redirect, jadi sesi bertahan melewati refresh, tutup tab, dan buka lagi sampai logout manual. Sebelumnya persistence tidak pernah dipasang eksplisit, hasil login redirect tidak ditunggu, dan status auth awal tidak ditunggu sebelum game memutuskan "belum login" — callback tanpa user langsung membuat sesi anonim dan tombol langsung menampilkan "Masuk Google", sehingga sesi Google yang sedang dipulihkan bisa tertimpa/terlihat hilang dan pemain disuruh login ulang.
- Selama sesi dipulihkan tombol login menampilkan "Memulihkan sesi…" dan nonaktif, bukan ajakan login; setelah pulih, nama akun/panel admin langsung tersedia tanpa login ulang.
- Sesi anonim sekarang hanya dibuat sebagai fallback tamu setelah pemulihan sesi awal selesai dan terbukti tidak ada user, dan tidak pernah menggantikan sesi Google. Login Google dari tamu anonim tetap menautkan akun yang sama (save cloud tamu tidak hilang); bila akun Google yang dipilih sudah punya save cloud sendiri, save cloud akun Google yang menang atas save lokal tamu.
- Cache-busting dinaikkan ke `?v=93` untuk semua script dan `style.css`.

## Tes
- Tes baru `tests/auth.test.js` (11 tes: keputusan auth murni di `auth-logic.js` — belum restored selalu menunggu tanpa ajakan login, Google dipertahankan, tamu anonim dipertahankan, anonim hanya dibuat setelah restored dan tidak ada user; metode login link/sign-in/already; merge save termasuk save cloud Google menang saat pindah dari tamu; urutan boot persistence → redirect → authStateReady → anonim; `signInAnonymously` hanya lewat penjaga; UI awal "Memulihkan sesi…"). Seluruh 119 tes lulus.

# Our City Days — v94

## Diperbaiki
- Panel admin tidak lagi macet di banner "Memeriksa koneksi backend…" dengan isi "Silakan login dulu." padahal email admin tampil di panel. Penyebabnya: request ke backend bisa terkirim tanpa token yang valid (pengambilan token gagal/menggantung tanpa timeout dan tanpa percobaan ulang), backend menjawab 401, dan jalur error panel hanya menampilkan pesan mentah server tanpa pernah memperbarui banner dari status "memeriksa".
- Membuka panel admin kini menunggu pemulihan sesi selesai (maksimal ±8 detik) sebelum memutuskan apa pun; bila email admin sudah tampil, panel langsung memuat data. "Silakan login Google sebagai admin dulu" hanya muncul bila setelah pemulihan benar-benar tidak ada akun admin.
- Pengambilan ID token diberi timeout dan dicoba ulang sekali dengan refresh paksa bila gagal; request backend yang menjawab 401 juga dicoba ulang sekali dengan token segar. Fetch backend diberi timeout 12 detik supaya jaringan macet berubah jadi fallback, bukan macet.
- Banner status panel selalu berakhir di state yang jelas: hijau "Terhubung ke backend ✓", kuning mode langsung (backend 503/tidak terjangkau, daftar & saldo lewat Firestore), atau merah berisi alasan kegagalan (mis. 401/403) dengan tombol "Coba lagi" dan "Pakai mode langsung". Tombol Muat ulang bisa dipakai dari state apa pun, termasuk saat muatan sebelumnya belum selesai.
- Bila login selesai/ganti akun saat panel admin sedang terbuka, panel memuat ulang datanya sendiri tanpa perlu ditutup-dibuka.
- Cache-busting dinaikkan ke `?v=94` untuk semua script dan `style.css`.

## Tes
- Tes baru `tests/admin-panel.test.js` (13 tes: state machine panel di `admin-panel-logic.js` — email admin selalu fetch, belum ready menunggu, bukan admin login-needed; outcome sukses/503/network/timeout/401/403/500 selalu berakhir di state akhir bukan "checking"; reload saat identitas auth berubah; retry token segar hanya sekali untuk 401; pemeriksaan struktural game.js/firebase.js/index.html). Seluruh 132 tes lulus.

# Our City Days — v95

## Ditambahkan
- Event akhir tahun (24 Desember – 2 Januari waktu Asia/Jakarta): salju lembut turun dan lampu gantung warna-warni berkelip di lokasi luar ruangan (jalan utama, festival sekolah, festival pantai, pantai). Di luar tanggal itu dan di dalam ruangan game tampil seperti biasa. Murni visual — karakter, NPC, dan gameplay tidak berubah.
- Modul murni `season.js` (jendela tanggal event + geometri lampu gantung) supaya aturannya bisa dites di Node.
- Cache-busting dinaikkan ke `?v=95` untuk semua script dan `style.css`.

## Tes
- Tes baru `tests/season.test.js` (4 tes: batas tanggal event waktu Jakarta termasuk pergantian tahun, lengkung lampu gantung, salju/lampu hanya saat event di luar ruangan, `season.js` dimuat sebelum `game.js` dengan cache-busting seragam).
