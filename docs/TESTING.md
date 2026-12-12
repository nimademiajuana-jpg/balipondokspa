# Laporan Pengujian

Lingkungan: Windows, Node.js 26 (kompatibel Node 22+), PostgreSQL 17.6 portable (port 55432), Next.js 15.5.29, Express 5.3, Prisma 6.19.3.

## 1. Build & tipe

| Pemeriksaan | Hasil |
|---|---|
| `npm run build` (Next.js) | Lolos — 23 route, type-check lolos |
| `tsc --noEmit` (API) | Lolos tanpa error |
| `npm run db:push` | Skema tersinkron |
| `npm run db:seed` | Data demo dibuat ulang |

## 2. Pengujian API

| Skenario | Hasil |
|---|---|
| `GET /api/health` | 200, database up |
| Registrasi & login pelanggan | 200 + cookie sesi |
| Login admin | 200, role ADMIN |
| Buat reservasi tamu | 201, status PENDING |
| Lacak kode + telepon benar | 200 |
| Lacak dengan telepon salah | 404 |
| Konfirmasi tanpa benturan | 200, status CONFIRMED |
| Konfirmasi dengan terapis & bed yang sudah dipakai | **409** + detail konflik per field |
| Four Hands tanpa 2 terapis | ditolak validasi jumlah terapis |
| Reschedule | 200, status RESCHEDULED (jika sudah ditugaskan) |
| Tolak dengan alasan | 200, jadwal tidak lagi memblokir |
| Pembayaran nominal sesuai total | 200, status PAID |
| Pembayaran nominal berbeda | 400 |
| Batalkan catatan pembayaran | 200, status UNPAID |
| Hapus reservasi tanpa pembayaran | 200 |
| Hapus reservasi dengan pembayaran | 409 (harus batalkan pembayaran dulu) |
| Pelanggan mengakses reservasi orang lain | 403 |
| Admin endpoint tanpa sesi | 401 |
| Batalkan reservasi yang sudah lewat | 409 |
| Rate limit login | hanya endpoint login/register |
| Rate limit pembuatan reservasi | hanya POST /api/reservations |
| Bootstrap produksi (`db:seed:production`) | Admin + 13 layanan + 3 terapis + 3 bed dibuat; 0 reservasi; `demoMode=false`; dijalankan ulang tetap idempoten |
| API hasil build (`node dist/index.js`) | Smoke test `/api/health` 200 pada database produksi baru |

## 3. Pengujian UI (Playwright)

| Halaman/alur | Hasil |
|---|---|
| Homepage desktop & mobile | Render baik, tanpa error console (selain favicon yang sudah diperbaiki) |
| Login admin → dashboard | Berhasil, data aktual tampil |
| Dashboard: kartu, jadwal terapis, bed, pembayaran | Data sesuai database |
| Daftar reservasi: cari/filter/pagination | Berfungsi |
| Modal detail + konfirmasi + availability | Berfungsi; konflik ditandai dan opsi dinonaktifkan |
| Catat pembayaran dari modal | Berhasil, badge berubah Lunas |
| Terapis: daftar, jadwal harian, modal edit | Berfungsi |
| Layanan, bed, pelanggan, pembayaran, laporan, pengaturan | Semua route 200 dan data termuat |
| Form reservasi pelanggan (login) | Slot dicek, submit 201, halaman sukses menampilkan kode |
| Pembatalan oleh pelanggan | Berhasil, status Dibatalkan, jadwal tidak lagi memblokir |
| Responsive 390×844 | Tanpa horizontal overflow; nav drawer + bottom bar admin |
| Kalender harian/mingguan/daftar | Render, filter resource, klik blok membuka detail |
| Kalender bed/therapist | Kolom dan blok sesuai penugasan |
| Notifikasi admin | Reservasi baru, reminder H-1/hari ini, panel bell |
| Booking 2 langkah tamu | Step 1 (Treatment & Jadwal) → Step 2 (Ringkasan & Konfirmasi), submit 201, halaman sukses menyebut menunggu konfirmasi Admin |
| CRM pelanggan | Gabungan member/tamu, riwayat, treatment, pembayaran |
| Catatan pelanggan | Tambah & hapus catatan berhasil |
| Konfirmasi admin → halaman lacak pelanggan | Panel “Jadwal Anda sudah dikonfirmasi” menampilkan terapis, bed, kontak |
| Tandai selesai | Status berubah menjadi Selesai, `completedAt` terisi, notifikasi terkirim |
| Pembayaran tanpa status layanan | Tabel pembayaran hanya berisi data pembayaran; tidak ada kolom status layanan |
| Logo & email | Wordmark tampil di header/footer/login/sidebar; email resmi `pondokspaubud@gmail.com` tampil di header, footer, dan halaman konfirmasi |
| Login sebagai tampilan awal | `/` diarahkan ke `/masuk`; tamu bisa lanjut ke `/beranda` |
| Accordion layanan | Kategori dapat dibuka/tutup dengan animasi; detail harga, durasi, terapis tampil |
| Bahasa ID/EN | Switch di situs & admin; label, status, tanggal, mata uang, deskripsi treatment berubah; cookie bertahan |
| Email confirmation | Konfirmasi admin memicu `EmailLog`; tanpa SMTP status `NOT_CONFIGURED`, tidak diklaim terkirim |
| Email dedupe | Konfirmasi ulang tidak mengirim email ganda setelah status `SENT` |
| Workflow 4 tahap | Request Received → Admin Confirmed/Payment Pending → Paid → Service Complete |
| Payment guard | Pembayaran ditolak untuk booking Request Received; complete ditolak sebelum Paid |
| Nationality | 253 pilihan negara; tersimpan dan tampil di list/detail pelanggan |
| Availability terapis | Slot tersedia admin dan panel customer membaca jadwal + booking terkonfirmasi |
| Highest Value | Label Highest muncul otomatis di grafik dan layanan dengan nilai tertinggi |
| Grafik laporan | Sumbu Y dengan skala otomatis, label tanggal X, grid line, nilai di atas batang, tooltip hover/klik, dan penanda tertinggi |
| Grafik rentang panjang | Rentang >90 hari tetap menampilkan semua tanggal (dapat digeser), tanpa data yang dibuang |
| Empty state laporan | Rentang tanpa reservasi/pembayaran menampilkan pesan informatif, bukan grafik kosong |
| Dashboard ringkasan | 5 kartu ringkasan dapat diklik: reservasi hari ini, menunggu konfirmasi, belum lunas, layanan selesai, pembayaran hari ini |
| Dashboard perlu tindakan | Daftar reservasi menunggu konfirmasi & pembayaran belum lunas tampil dari database; baris membuka detail reservasi |
| Dashboard jadwal hari ini | Daftar jam, pelanggan, layanan, terapis/bed, dan status reservasi hari ini; baris membuka detail |
| Dashboard kalender | Tanggal mingguan menampilkan jumlah reservasi & yang menunggu; klik menuju kalender tanggal tersebut |
| Dashboard bed | Total bed, dipakai, dan kosong dihitung dari status reservasi yang berjalan saat ini |
| Customer form nama member | Nama lengkap terisi otomatis dari akun dan tidak dapat diubah di form; perubahan dilakukan melalui halaman akun |
| Customer tanggal | Dropdown 10 tanggal berformat "Senin, 7 Desember 2026" (ID) / "Monday, 7 December 2026" (EN); default hari ini; strip tanggal lama dihapus |
| Customer catatan | Kolom catatan berada di bagian bawah tahap 1 (Treatment & Jadwal), setelah panel ketersediaan bed |
| Customer terapis | Tidak ada pilihan/panel terapis pada form reservasi pelanggan |
| Customer nationality | Nationality diisi saat daftar akun dan saat reservasi; tampil di data pelanggan, detail reservasi, dan laporan nationality admin |
| Customer status | Halaman lacak & akun hanya menampilkan Confirm / Unconfirm; status pembayaran tidak ditampilkan |
| Customer bed | Panel ketersediaan bed dan pilihan bed **tidak lagi ditampilkan** di form pelanggan; bed tetap ditentukan admin dan tersimpan pada reservasi |
| Customer pratinjau | Pratinjau status bed di form pelanggan dihapus; slot jam tetap dihitung server dari jadwal, durasi, dan jeda layanan |
| Customer spare time | Reservasi 10.00-11.00 membuat bed Unavailable sampai 11.30; mulai 11.30 kembali Available (diuji via `/api/beds/availability`, tidak ditampilkan ke pelanggan) |
| Customer double booking | Booking pada jam layanan atau jeda 30 menit dengan seluruh bed terpakai ditolak `409 NO_BED`; booking setelah jeda berhasil |
| Customer jam otomatis | Dropdown jam diperbarui saat tanggal/treatment berubah dan hanya menampilkan slot tersedia (diuji: 22 slot pada 12-13 Des) |
| Customer terapis terkonfirmasi | Setelah admin mengonfirmasi, nama terapis tampil pada detail lacak/akun pelanggan (diuji: "Ni Made Ayu") |
| Customer pembatalan | Membatalkan reservasi langsung membebaskan bed pada jadwal tersebut |
| Customer blur | Overlay dialog tidak memakai blur; tampilan kembali normal setelah modal/menu ditutup |
| Tutup (X) semua menu & modal | X menutup seketika tanpa sisa overlay/blur (admin: detail reservasi, input reservasi, tambah bed/layanan/terapis; customer: detail, konfirmasi, panel notifikasi, menu mobile); halaman langsung bisa diklik tanpa refresh, 0 error konsol, diuji desktop 1440px & mobile 390px |
| Admin status pembayaran | Bagian pembayaran diberi label "Status Pembayaran" dengan pilihan Paid/Unpaid; Paid mencatat pembayaran, Unpaid menghapus catatan pembayaran |
| Admin terapis | Default sistem menetapkan terapis otomatis saat konfirmasi; admin tetap dapat mengubah penugasan lewat panel "Atur terapis" |
| Admin email konfirmasi | Tombol "Kirim email konfirmasi" mengirim email; status reservasi baru menjadi Confirm jika email berstatus SENT |
| Admin email gagal | Jika SMTP belum dikonfigurasi/gagal, status tetap Unconfirm dan penugasan otomatis dibatalkan |
| Admin bed | Hanya status Available/Unavailable; tombol aktifkan/nonaktifkan dan hapus bed dihilangkan, semua bed tetap tersimpan |
| Admin bed spare | Status Unavailable mencakup jam layanan dan jeda 30 menit sesudahnya; setelah jeda lewat otomatis kembali Available (diuji: reservasi berakhir 19.34 → Unavailable pada 19.44; reservasi berakhir 18.59 → Available pada 19.44) |
| Admin jadwal ulang | Mengubah jadwal reservasi langsung memindahkan ketersediaan bed ke jam baru |
| Admin daftar reservasi | Menampilkan tamu, tanggal, jam, layanan, bed, workflow, dan status pembayaran |
| Admin laporan bulanan | Memilih bulan & tahun menampilkan seluruh record reservasi periode itu dari database: nama tamu, nationality, layanan, tanggal, jam, bed, status, status pembayaran |
| Admin laporan ringkasan | Kartu Total booking, Pembayaran Paid, dan Unpaid dihitung dari reservasi periode terpilih (bukan data dummy) |
| Admin laporan kosong | Bulan tanpa reservasi menampilkan empty state, bukan tabel kosong |
| Admin laporan validasi | Format bulan tidak valid → `400`; tanpa login admin → `401` |
| Admin laporan otomatis | Data disegarkan saat tab kembali aktif dan setiap 30 detik sehingga reservasi baru langsung tercermin |
| Admin laporan filter eksklusif | Memilih tanggal mengosongkan bulan/rentang, memilih bulan mengosongkan tanggal/rentang; tombol "Hari ini"/"Bulan ini" langsung mengganti rentang tanpa konflik |
| Admin pembayaran terkunci | Reservasi COMPLETED tidak bisa diubah menjadi Unpaid (409); tombol Unpaid nonaktif dengan penjelasan |
| Admin hapus pembayaran | Pembayaran pada reservasi CONFIRMED masih bisa dibatalkan (200) setelah konfirmasi inline; data tidak langsung terhapus |
| Admin reschedule bed | Reservasi PENDING yang pindah jadwal memilih bed kosong pada jadwal baru (diuji: Bed 1 terpakai → otomatis Bed 2) |
| Admin reschedule validasi | Tanggal lampau dan jam di luar jam operasional ditolak 409 |
| Admin konfirmasi tanpa email | Tombol muncul saat status email NOT_CONFIGURED/NO_EMAIL; konfirmasi 200, status CONFIRMED, catatan audit "tanpa email" |
| Admin detail terurut | Urutan detail: informasi pelanggan/jadwal → informasi pembayaran → bed & terapis → kirim pesan konfirmasi |
| Admin penugasan inline | Bed (radio) dan terapis (checkbox) dipilih langsung di detail; tombol "Atur terapis" dihapus; "Simpan pilihan" menyimpan bed+terapis dan mencatat event |
| Admin WhatsApp prepare | "Kirim pesan konfirmasi" menyimpan penugasan, membuka `wa.me` dengan pesan berisi kode, treatment, tanggal, jam, bed, terapis, tamu, total & pembayaran; status tetap Unconfirm |
| Admin WhatsApp confirm | Status menjadi Confirm hanya setelah tombol "Tandai sudah dikirim & Confirm"; event "Dikonfirmasi via WhatsApp" tercatat; email tidak dipanggil |
| Admin detail mobile | Modal 358px pada viewport 390px, tanpa overflow; semua bagian tetap dapat diakses |
| Customer akses reservasi | Hanya reservasi milik akun (customerId) yang tampil/dapat diakses; reservasi tamu tetap dilacak via kode + telepon |
| Session secret produksi | `NODE_ENV=production` dengan SESSION_SECRET default/kosong → API berhenti dengan pesan jelas |
| Customer dropdown jam | Hanya slot tersedia yang tampil; jumlah menyesuaikan tanggal (8 Des 17 slot, 9 Des 20 slot) dan menampilkan jam selesai; placeholder "Pilih jam…" |
| Customer dropdown mobile | Desktop 1440px dan mobile 390px: dua dropdown selebar kartu, tanpa horizontal overflow, panel bed & catatan tetap tampil |
| Admin kolom Status | Daftar reservasi memakai satu kolom "Status" berisi badge Reservasi + Pembayaran; kolom terpisah dihapus; harga tabel tanpa awalan "Rp" |
| Admin edit paket | Mengubah treatment memperbarui durasi, kebutuhan terapis, harga, dan total tagihan; tersimpan ke database dan detail langsung diperbarui |
| Admin atur terapis | Memilih tepat 1 terapis (sesuai kebutuhan) berhasil disimpan, tervalidasi benturan jadwal, dan nama terapis tampil di detail |
| Laporan filter kombinasi | Bulan Des 2026 = 7 reservasi; status Request Received = 5; tanggal 2026-12-02 = 2; status+tanggal = 2; reset mengosongkan filter dan kembali month-to-date = 5 |
| Laporan PDF filter | "PDF filter" mengunduh laporan sesuai filter aktif: 1 halaman, 5 baris, ringkasan dan "Halaman 1 dari 1" |
| Laporan PDF semua data | "PDF semua data" mengunduh 20 reservasi dalam 2 halaman landscape; tidak ada sel terbungkus, baris tumpang tindih, atau halaman footer liar |
| Bahasa ID/EN menyeluruh | Audit 15 halaman admin + pelanggan dalam EN: tidak ada teks Indonesia tersisa (kecuali nama data seperti "Tamu Lokal"); pilihan bahasa bertahan setelah navigasi & reload |
| Console bersih | 15 halaman diuji: 0 error konsol, tidak ada request 4xx/5xx |

## 4. Bug yang ditemukan saat pengujian & perbaikannya

1. **Rate limiter global** mengenai `/api/auth/me` dan GET layanan → halaman 500 setelah beberapa load. Diperbaiki: limiter hanya pada login/register dan POST reservasi.
2. **Invalid DOM nesting** pada dialog konfirmasi (`<p>` berisi `<div>`) → hydration warning. Diperbaiki dengan container `<div>`.
3. **Konflik terapis/bed** awalnya hanya memeriksa reservasi pertama yang ditemukan; diperbaiki agar mencari reservasi yang benar-benar overlap.
4. **JSON rusak** mengembalikan 500; sekarang 400 `INVALID_JSON`.
5. **Tabel laporan** terpotong pada layout dua kolom; lebar minimum tabel disesuaikan.
6. **Redirect `next`** pada login dibatasi ke path internal agar tidak open redirect.
7. Badge status ganda (Dibatalkan + Batal) pada riwayat pelanggan dirapikan.
8. **PDF export halaman footer ganda**: footer diletakkan melewati margin bawah sehingga PDFKit menambah halaman kosong. Diperbaiki dengan memposisikan footer di dalam area konten.
9. **Sel status PDF terbungkus** dan menimpa baris berikutnya. Diperbaiki dengan label status ringkas dan batas lebar teks yang menyisakan margin aman.
10. **Teks EN tersisa** pada dashboard/kalender karena React memecah teks menjadi beberapa node (mis. `{n}` + " tamu"). AutoTranslate dibuat sadar fragmen, melewati node komentar React, dan menyinkronkan bentuk tunggal/jamak saat angka berubah.
11. **Format Rupiah pada hasil pola** tidak ikut berubah (Rp2.250.000). `localize()` kini diterapkan juga pada hasil pola sehingga menjadi Rp2,250,000.
12. **Filter laporan saling menimpa**: tanggal selalu menang atas bulan/rentang. UI kini membuat pilihan rentang saling eksklusif dan tombol cepat mengosongkan field lain.
13. **Pembayaran reservasi selesai bisa dihapus** dan tombol Unpaid langsung menghapus tanpa konfirmasi. API kini menolak (409) untuk COMPLETED, tombol dinonaktifkan, dan pembayaran lain memakai konfirmasi inline.
14. **Reschedule PENDING mempertahankan bed lama** sehingga bisa bentrok. Kini bed baru dipilih dari bed yang benar-benar kosong; jadwal confirmed divalidasi terhadap jam operasional dan tanggal lampau.
15. **Nomor telepon saja bisa dipakai mengakses reservasi tamu.** Riwayat akun kini hanya menampilkan reservasi milik akun; reservasi tamu tetap dapat dilacak dengan kode + telepon.
16. **Konfirmasi selalu gagal tanpa SMTP.** Ditambahkan opsi eksplisit "Konfirmasi tanpa email" dengan catatan audit, tanpa mengubah alur normal (email tetap wajib bila tersedia).
17. **SESSION_SECRET default di produksi.** API sekarang berhenti saat production memakai secret kosong/default.

## 5. Catatan pengujian yang belum dilakukan

- Uji beban/performance formal (target PRD <2 detik) belum diukur dengan alat; halaman lokal termuat jauh di bawah itu pada data demo.
- Uji perangkat fisik iOS/Android dan screen reader belum dilakukan.
- Uji deployment produksi (Vercel/Railway) dan Clerk belum dilakukan karena kredensial/lingkungan belum tersedia.
