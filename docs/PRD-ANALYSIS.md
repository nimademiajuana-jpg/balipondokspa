# Analisis PRD, Mockup, dan Keputusan Implementasi

## 1. Kondisi awal project

- Folder `Documents/sistem_reservasi_online bali pondok spa` **kosong** (greenfield), tanpa `package.json`, database, atau kode yang sudah berjalan.
- Dokumen yang tersedia: `BaliPondokSpaUbud-PRD-DESIGN-Mockup.docx` (PRD + DESIGN.md + 7 screenshot mockup v1.1) dan `kunciai-preview-*.html` (mockup admin interaktif berbasis localStorage).
- Mockup memakai jam operasional 07.00–23.00; **prompt terbaru menetapkan 06.00–23.00**, sehingga implementasi memakai 06.00–23.00.
- PRD lama menyebut tiga peran (termasuk Terapis) dan pelanggan memilih terapis. **Prompt terbaru mengalahkan PRD**: hanya Admin dan Pelanggan; tidak ada akun terapis; pelanggan tidak memilih terapis.

## 2. Matriks kebutuhan → implementasi

| Kebutuhan | Status | Implementasi |
|---|---|---|
| Homepage, layanan, harga/durasi/jumlah terapis | Selesai | `apps/web/src/app/(public)` |
| Form reservasi + tanggal/jam/tamu/catatan | Selesai | `BookingForm`, `POST /api/reservations` |
| Reservasi awal Menunggu Konfirmasi | Selesai | status `PENDING` |
| Lacak status + riwayat pelanggan | Selesai | `/lacak`, `/akun`, `/api/my/*` |
| Pembatalan sesuai kebijakan TBD | Selesai (TBD) | `cancellationCutoffHours = null`, UI menandai TBD |
| Dashboard aktual (bukan statis) | Selesai | `/api/admin/dashboard` |
| Kalender harian/mingguan per terapis & bed | Selesai | `/admin/kalender`, `/api/admin/calendar` |
| Notifikasi in-app + pengingat | Selesai | `Notification`, `/api/notifications` |
| CRM pelanggan (member + tamu, catatan) | Selesai | `/admin/pelanggan`, `CustomerNote` |
| Konfirmasi / tolak / reschedule | Selesai | `/api/admin/reservations/:id/*` |
| Penugasan banyak terapis | Selesai | tabel `ReservationTherapist` |
| Cegah benturan terapis & bed | Selesai | `checkSlot`, `getAvailability`, buffer 15 menit |
| Manajemen terapis + jam kerja + cuti | Selesai | `/admin/terapis`, `TherapistSchedule`, `TherapistTimeOff` |
| Manajemen layanan & paket | Selesai | `/admin/layanan` |
| Manajemen bed | Selesai | `/admin/bed` |
| Penyelesaian layanan (Selesai) tanpa status Menunggu/Mulai | Selesai | status `COMPLETED` + `completedAt` |
| Pembayaran di lokasi (cash/debit/kredit) | Selesai | `Payment`, nominal = total |
| Laporan + pemisahan estimasi vs diterima | Selesai | `/admin/laporan`, export CSV |
| RBAC pelanggan vs admin | Selesai | middleware API + guard layout |
| Validasi frontend + backend | Selesai | form validation + Zod |
| Data persisten setelah reload | Selesai | PostgreSQL + Prisma |
| Responsive desktop/tablet/mobile | Selesai | sidebar → drawer + bottom nav; tabel scroll |
| Tanpa testimoni/statistik fiktif | Selesai | konten faktual; data demo ditandai |
| Design token & tipografi PRD | Selesai | `globals.css`, Playfair + Jakarta |

## 3. Keputusan teknis

1. **Monorepo npm workspaces** (`apps/web`, `apps/api`) agar frontend Next.js dan backend Express tetap terpisah sesuai PRD, tetapi satu perintah `npm run dev`.
2. **Next rewrite** `/api/*` → Express, menghindari CORS dan masalah cookie lintas port di browser.
3. **PostgreSQL portable** karena tidak ada PostgreSQL/Docker terpasang. Port 55432 untuk menghindari konflik. Skema memakai provider `postgresql`.
4. **Auth lokal** karena kredensial Clerk tidak tersedia; PRD menyebut fallback lokal. Antarmuka sesi dipisah agar bisa diganti Clerk.
5. **Satu siklus status**: `status` reservasi kini mencakup `PENDING → CONFIRMED/RESCHEDULED → COMPLETED`, ditambah `REJECTED/CANCELLED`. Status layanan terpisah (`WAITING`, `IN_PROGRESS`) dihapus agar alur admin tidak berlapis; pembayaran independen dari status layanan.
6. **Tanggal disimpan sebagai `YYYY-MM-DD` + menit** untuk menghindari pergeseran zona waktu; semua perhitungan memakai `Asia/Makassar` (WITA).
7. **Buffer** 15 menit dari mockup/PRD dipakai saat memeriksa benturan, tetapi bukan bagian dari durasi treatment yang ditampilkan.
8. **Nominal pembayaran harus sama dengan total** karena status pembayaran hanya UNPAID/PAID (tidak ada konsep pembayaran parsial di PRD).

## 4. Perbedaan yang disengaja dari PRD lama

| PRD lama | Implementasi |
|---|---|
| 3 peran termasuk Terapis | 2 peran: Admin, Pelanggan |
| Pelanggan memilih terapis | Pelanggan tidak memilih; admin menugaskan |
| Jam 07.00–23.00 (mockup) | 06.00–23.00 (prompt terbaru) |
| Clerk v6 | Auth lokal aman (fallback), siap dimigrasikan |
| Figma sebagai sumber desain | Design token + screenshot mockup PRD |

## 5. Peningkatan Mangomint-inspired

- **Kalender** menjadi modul utama: harian, mingguan, daftar; kolom per terapis/bed; warna status; slot kosong dapat diklik untuk membuat reservasi; blok membuka detail yang sama dengan halaman reservasi.
- **Dashboard** mendapat strip kalender tujuh hari, pencarian global, dan notifikasi.
- **Booking pelanggan** diubah menjadi tiga langkah (treatment → jadwal → data) dengan ringkasan persisten; booking tamu dipertahankan.
- **CRM pelanggan** menggabungkan member dan tamu per nomor telepon, lengkap dengan treatment, pembayaran, dan catatan internal.
- **Checkout** dirapikan menjadi ringkasan tagihan + tiga metode pembayaran + waktu bayar.
- **Notifikasi** hanya in-app; tidak ada integrasi WhatsApp/SMS/email palsu.
- Identitas visual Bali (cokelat, krem, emas, Playfair + Jakarta) dipertahankan; ornamen dikurangi.

## 6. Rencana kerja yang dijalankan

1. Analisis project & dokumen (selesai).
2. Skema database + seed + API + validasi bisnis (selesai).
3. Frontend pelanggan (selesai).
4. Dashboard admin (selesai).
5. Integrasi & build produksi (selesai).
6. Pengujian alur & perbaikan bug (selesai — lihat `docs/TESTING.md`).

## 7. TBD yang sengaja tidak diisi

- **Batas pembatalan X jam** (DEC-004). Disimpan `null`, ditampilkan sebagai TBD, dan dapat diisi admin dari `/admin/pengaturan`. Tidak ada angka default.
- Kebijakan biaya pembatalan/denda tidak diimplementasikan karena belum ditentukan.
