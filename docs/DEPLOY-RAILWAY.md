# Deploy 24 Jam — Railway (API + Web + PostgreSQL)

Panduan ini men-deploy aplikasi lengkap (bukan demo statis) ke [Railway](https://railway.com):
satu service **web** (Next.js, publik), satu service **api** (Express, privat), dan satu
database **PostgreSQL** terkelola.

> here.now tidak dipakai karena hanya menerima file statis, sedangkan aplikasi ini
> membutuhkan Express, sesi login, dan PostgreSQL.

---

## 1. Arsitektur

```
Internet → web (Next.js, publik, HTTPS)
                ├── /api/* → http://api.railway.internal:4000  (jaringan privat)
                └── api → PostgreSQL (DATABASE_URL)
```

- Hanya **web** yang diberi domain publik.
- **api** tetap privat (tanpa domain publik) → lebih aman.
- Database hanya bisa diakses dari service di project yang sama.

File yang disiapkan:

| File | Fungsi |
|---|---|
| `Dockerfile.api` | Build & jalankan API (`node dist/index.js`) |
| `Dockerfile.web` | Build & jalankan Next.js |
| `.dockerignore` | Mengecualikan `node_modules`, `.next`, `.runtime`, dokumen |
| `apps/api/prisma/seed-production.ts` | Bootstrap admin + layanan + terapis + bed **tanpa data demo** |
| `apps/api/.env.example` | Referensi variabel environment |

---

## 2. Prasyarat

1. Akun Railway (login GitHub/email).
2. Railway CLI (opsional, untuk deploy dari folder lokal tanpa GitHub):
   ```powershell
   npm install -g @railway/cli
   railway login
   ```
3. Aplikasi ini **bukan** repo git. Jika ingin auto-deploy dari GitHub, push folder ini
   ke repo privat terlebih dahulu. Tanpa GitHub, gunakan `railway up`.

> Catatan biaya: Railway memakai kredit trial/free terbatas. Untuk kebutuhan 24 jam
> biasanya cukup. Pantau usage di dashboard.

---

## 3. Buat project & database

1. Railway dashboard → **New Project** → **Deploy from repo** (atau **Empty Project**).
2. **New** → **Database** → **PostgreSQL**.
3. Tunggu status database **Active**. Variabel `DATABASE_URL` tersedia untuk service lain
   lewat reference `${{Postgres.DATABASE_URL}}`.

---

## 4. Service API

1. **New** → **GitHub Repo** (repo yang sama) atau siapkan untuk `railway up`.
2. Buka service → **Settings**:
   - **Build → Dockerfile Path**: `Dockerfile.api`
   - **Deploy → Pre-deploy Command**: `npm run db:push`
   - **Networking**: **jangan** buat domain publik (biarkan privat).
3. **Variables** (Settings → Variables → Raw Editor):

   ```env
   DATABASE_URL=${{Postgres.DATABASE_URL}}
   NODE_ENV=production
   PORT=4000
   WEB_ORIGIN=https://<domain-web-anda>
   APP_URL=https://<domain-web-anda>
   SESSION_SECRET=<hasil-generate>
   ```

   Generate `SESSION_SECRET` (PowerShell):
   ```powershell
   node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
   ```

4. Opsional (email konfirmasi) — isi bila sudah punya SMTP:
   ```env
   SMTP_HOST=
   SMTP_PORT=587
   SMTP_SECURE=false
   SMTP_USER=
   SMTP_PASS=
   SMTP_FROM="Bali Pondok Spa <no-reply@balipondokspa.com>"
   SMTP_REPLY_TO=pondokspaubud@gmail.com
   ```

5. Deploy. Pre-deploy `db:push` akan membuat seluruh tabel dari `prisma/schema.prisma`.
6. Catat alamat privat API: `http://<nama-service-api>.railway.internal:4000`
   (biasanya `http://api.railway.internal:4000`).

> `db:push` dipakai karena project belum memiliki folder migrasi. Untuk jangka panjang,
> pertimbangkan beralih ke `prisma migrate deploy`.

---

## 5. Service Web

1. **New** → repo yang sama → service baru (mis. nama `web`).
2. **Settings**:
   - **Build → Dockerfile Path**: `Dockerfile.web`
   - **Networking → Public Networking**: **Generate Domain** → salin URL `https://...up.railway.app`.
3. **Variables**:

   ```env
   NODE_ENV=production
   API_URL=http://api.railway.internal:4000
   ```

   > `API_URL` dipakai saat **build** (rewrites `/api/*` disimpan di build Next.js).
   > Railway meneruskan service variables sebagai Docker build args; `Dockerfile.web`
   > sudah mendeklarasikan `ARG API_URL`.

4. Deploy, lalu buka domain publik web. Halaman masuk harus tampil.
5. Kembali ke service **api**, pastikan `WEB_ORIGIN` dan `APP_URL` memakai domain web
   yang benar, lalu redeploy API bila baru diubah.

---

## 6. Bootstrap admin & data awal (tanpa data demo)

Jangan menjalankan `db:seed` (data demo) di produksi. Gunakan bootstrap berikut.

1. Di service **api**, tambahkan variables sementara:
   ```env
   ADMIN_EMAIL=admin@domainanda.com
   ADMIN_PASSWORD=<password-kuat-min-10-karakter>
   ADMIN_NAME=Nama Admin
   SPA_PHONE=+62 ...
   SPA_EMAIL=...
   SPA_MAPS_URL=...
   BUFFER_MINUTES=15
   ```

2. Jalankan sekali (pilih salah satu):
   - **Railway dashboard → service api → ⋯ → Run command**:
     ```
     npm run db:seed:production
     ```
   - Atau dari lokal dengan CLI:
     ```powershell
     railway run --service api npm run db:seed:production
     ```

3. Hasil: 1 akun admin, 13 layanan/paket, 3 terapis dengan jadwal, 3 bed,
   pengaturan spa dengan **mode demo nonaktif**. Tidak ada pelanggan/reservasi palsu.
4. Hapus `ADMIN_PASSWORD` dari variables setelah bootstrap (simpan di password manager).
   Bila perlu reset password nanti: set `ADMIN_PASSWORD` baru + `RESET_ADMIN_PASSWORD=true`,
   jalankan ulang, lalu hapus `RESET_ADMIN_PASSWORD`.

---

## 7. Checklist keamanan sebelum dibagikan

- [ ] Akun demo tidak ada di database produksi (bootstrap tidak membuatnya).
      Jika repo pernah di-seed demo, hapus akun `admin@balipondokspa.demo`,
      `sarah@demo.id`, `budi@demo.id`.
- [ ] `SESSION_SECRET` acak dan kuat (bukan default).
- [ ] `API_URL` web memakai alamat privat `*.railway.internal`, bukan IP publik.
- [ ] API **tidak** punya domain publik.
- [ ] `NODE_ENV=production` (cookie sesi otomatis `Secure`, wajib HTTPS).
- [ ] Database memakai `DATABASE_URL` reference, bukan kredensial hardcoded.
- [ ] Ganti nama terapis/bed/layanan lewat menu admin sesuai data asli.
- [ ] Jangan bagikan link admin + password ke publik.
- [ ] Aktifkan backup database (Railway mendukung backup volume/Postgres sesuai plan).

---

## 8. Deploy dari folder lokal (tanpa GitHub)

```powershell
cd "C:\Users\dripw\Documents\sistem_reservasi_online bali pondok spa"
railway login
railway init            # buat project, catat nama project
# tautkan service yang sudah dibuat di dashboard
railway service api
railway up              # upload folder sesuai Dockerfile service
railway service web
railway up
```

Atau buat dua service kosong di dashboard, set `RAILWAY_DOCKERFILE_PATH`
(`Dockerfile.api` / `Dockerfile.web`) lalu `railway up --service <nama>`.

Setelah upload pertama, atur variables & domain lewat dashboard seperti langkah 4–6.

---

## 9. Troubleshooting

| Gejala | Penyebab & solusi |
|---|---|
| Web 502 saat membuka `/api/...` | `API_URL` salah atau API belum jalan. Pastikan `http://<service-api>.railway.internal:4000` dan API Active. |
| Halaman admin meminta login terus | Cookie `Secure` membutuhkan HTTPS; akses lewat domain `https://`, bukan IP. Cek `SESSION_SECRET` konsisten. |
| `P1001` / database unreachable | `DATABASE_URL` belum memakai reference Postgres, atau database belum Active. |
| Tabel belum ada | Pre-deploy `npm run db:push` gagal; jalankan manual lewat Run command. |
| Email konfirmasi tidak terkirim | SMTP kosong → status `NOT_CONFIGURED` (normal). Isi variabel SMTP untuk mengaktifkan. |
| Build web lambat/gagal | Pastikan `API_URL` di-set sebagai service variable (build arg), lalu redeploy tanpa cache. |

---

## 10. Alternatif platform

- **Render**: Web Service (Dockerfile.web), Private Service (Dockerfile.api), PostgreSQL;
  set `API_URL` ke alamat internal Render.
- **Fly.io**: dua app (`fly launch` per Dockerfile) + `fly postgres`; gunakan
  `http://<api-app>.internal:4000`.

Prinsipnya sama: web publik, API privat, database terkelola, `SESSION_SECRET` kuat,
dan bootstrap admin tanpa data demo.
