# Deploy multi-pengguna: Web di Vercel + API & PostgreSQL di Railway

Panduan ini mengubah aplikasi dari **mode demo browser** menjadi aplikasi online
dengan satu database bersama, sehingga reservasi dari pengguna mana pun terlihat
oleh admin.

```
Browser -> https://balipondokspaubud.vercel.app (Next.js di Vercel)
                     |
                     +-- /api/* -> https://<api>.up.railway.app (Express)
                                        |
                                        +-- PostgreSQL (Railway)
```

> Web tetap di Vercel. Yang ditambahkan ke Railway hanya **API + PostgreSQL**.

---

## File yang sudah disiapkan

| File | Fungsi |
|---|---|
| `railway.json` | Konfigurasi build/deploy API di Railway (Dockerfile, pre-deploy `db:push`, healthcheck). |
| `Dockerfile.api` | Build API Express + Prisma menjadi image produksi. |
| `docs/railway.env.example` | Daftar environment variable untuk service API. |
| `apps/api/prisma/seed-production.ts` | Membuat admin, layanan, terapis, dan bed tanpa data demo. |
| `scripts/check-deploy.ps1` | Cek API, Vercel, dan proxy `/api` setelah deploy. |

---

## 1. Buat project Railway + PostgreSQL

1. Buka <https://railway.com> dan login dengan GitHub.
2. **New Project** -> **Empty Project**.
3. Klik **+ New** -> **Database** -> **PostgreSQL**.
4. Tunggu sampai database berstatus **Active**.
5. Buka service PostgreSQL -> tab **Variables**, pastikan `DATABASE_URL` ada.

**Checkpoint:** database sudah Active dan `DATABASE_URL` tersedia.

---

## 2. Buat service API

1. Di project yang sama: **+ New** -> **GitHub Repo**.
2. Pilih repo `nimademiajuana-jpg/balipondokspa_uas`.
3. Buka service tersebut, lalu **Settings**:
   - **Build -> Builder**: `Dockerfile`
   - **Build -> Dockerfile Path**: `Dockerfile.api`
   - **Networking -> Public Networking**: klik **Generate Domain**
     (Vercel harus bisa menjangkau API lewat internet, jadi domain publik diperlukan)
4. Catat domain API, contoh:
   ```
   https://bali-pondok-spa-api.up.railway.app
   ```
5. Buka **Variables** -> **Raw Editor**, isi berdasarkan
   `docs/railway.env.example`:

   ```env
   DATABASE_URL=${{Postgres.DATABASE_URL}}
   NODE_ENV=production
   PORT=4000
   SESSION_SECRET=<hasil-generate>
   WEB_ORIGIN=https://balipondokspaubud.vercel.app
   APP_URL=https://balipondokspaubud.vercel.app
   ```

   Generate `SESSION_SECRET` di PowerShell:

   ```powershell
   node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
   ```

6. Deploy. `railway.json` otomatis menjalankan:
   - build dari `Dockerfile.api`
   - pre-deploy `npm run db:push` (membuat tabel)
   - healthcheck `GET /api/health`

**Checkpoint:** buka `https://<domain-api>/api/health` di browser.
Hasil yang benar:

```json
{"ok":true,"service":"bali-pondok-spa-api","database":"up"}
```

Kalau hasilnya 503 atau error, jangan lanjut ke Vercel dulu.

---

## 3. Buat akun admin produksi (sekali saja)

1. Tambahkan variables sementara di service API:

   ```env
   ADMIN_EMAIL=admin@domainanda.com
   ADMIN_PASSWORD=<password-kuat-minimal-10-karakter>
   ADMIN_NAME=Admin Bali Pondok Spa
   ```

2. Buka service API -> menu **...** -> **Run command**, jalankan:

   ```
   npm run db:seed:production
   ```

   Atau lewat Railway CLI:

   ```powershell
   railway run --service api npm run db:seed:production
   ```

3. Setelah berhasil, **hapus `ADMIN_PASSWORD`** dari Variables (simpan password
   di tempat aman). Jangan hapus `ADMIN_EMAIL`.

**Checkpoint:** login admin bisa dipakai setelah `API_URL` di Vercel diatur.
Database produksi tidak berisi akun demo.

---

## 4. Hubungkan Vercel ke API

1. Buka Vercel -> project `bali_pondok_spa_ubud` -> **Settings** ->
   **Environment Variables**.
2. Tambahkan untuk Production, Preview, dan Development:

   ```env
   API_URL=https://<domain-api-railway>
   ```

3. **Deployments** -> deploy terakhir -> **Redeploy** (tanpa cache).

Setelah `API_URL` ada, `next.config.ts` tidak lagi mengaktifkan mode demo.
Semua data masuk ke PostgreSQL dan bisa diakses dari perangkat mana pun.

**Checkpoint:** banner "Mode demo" di situs harus hilang setelah redeploy.

---

## 5. Verifikasi satu per satu

Jalankan script yang sudah disiapkan:

```powershell
.\scripts\check-deploy.ps1 -ApiUrl "https://<domain-api-railway>" -WebUrl "https://balipondokspaubud.vercel.app"
```

Script memeriksa:

- [x] API hidup dan database terhubung
- [x] `/masuk` Vercel merespons 200
- [x] Banner mode demo sudah hilang
- [x] Proxy `/api/health` dari Vercel berhasil ke Railway

Lalu cek manual:

- [ ] Login admin -> dashboard tampil
- [ ] Buat reservasi dari HP -> muncul di dashboard admin di laptop
- [ ] Login pelanggan `sarah@demo.id` **tidak** berlaku lagi di produksi
      (akun demo hanya ada di mode browser)
- [ ] Ganti data terapis/bed/layanan lewat menu admin
- [ ] Coba buka dari jaringan/HP lain

---

## 6. Checklist keamanan

- [ ] `SESSION_SECRET` acak dan kuat, bukan contoh.
- [ ] `ADMIN_PASSWORD` sudah dihapus dari Variables setelah bootstrap.
- [ ] `WEB_ORIGIN` dan `APP_URL` memakai domain Vercel yang benar.
- [ ] API memakai HTTPS (domain publik Railway).
- [ ] Jangan bagikan link `/admin` dan password admin ke publik.
- [ ] Data demo (`sarah@demo.id`, `budi@demo.id`) tidak ada di database produksi.
- [ ] Backup database Railway diaktifkan bila tersedia di plan Anda.

---

## 7. Troubleshooting

| Gejala | Penyebab & solusi |
|---|---|
| API 503 di `/api/health` | PostgreSQL belum Active atau `DATABASE_URL` salah. Pastikan memakai `${{Postgres.DATABASE_URL}}`. |
| Deploy API gagal di pre-deploy | Cek log `db:push`. Pastikan `DATABASE_URL` terpasang dan database bisa diakses. |
| Vercel masih menampilkan "Mode demo" | `API_URL` belum diisi atau belum redeploy. Set lalu redeploy tanpa cache. |
| `/api/health` di Vercel 404 | Rewrite tidak terbentuk. Pastikan `API_URL` diisi saat build lalu redeploy. |
| Login berhasil tetapi balik ke `/masuk` | Cookie `Secure` membutuhkan HTTPS. Akses lewat domain Vercel, bukan IP/localhost. |
| Reservasi tidak muncul di admin | Frontend masih memakai localStorage (mode demo). Pastikan `API_URL` aktif. |
| `P1001` database unreachable | Database Railway belum Active atau reference variable salah. |
| CORS error | `WEB_ORIGIN` harus persis `https://balipondokspaubud.vercel.app` (tanpa slash di akhir). |

---

## 8. Catatan tentang mode demo

Mode demo sekarang berguna untuk presentasi tanpa backend. Tapi datanya
**hanya tersimpan di browser masing-masing** dan tidak bisa dipakai multi-pengguna.
Setelah `API_URL` diatur, aplikasi otomatis memakai database Railway.

Untuk kembali ke mode demo sementara: hapus `API_URL` dari environment Vercel,
lalu redeploy. Untuk produksi, biarkan `API_URL` terpasang.
