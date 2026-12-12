# Deploy: Web (Vercel) + API & PostgreSQL (Railway)

Arsitektur ini memakai dua platform:

```
Browser → Vercel (Next.js)
              └── /api/*  →  https://<api>.up.railway.app  (rewrite)
                                   └── PostgreSQL (Railway)
```

- **Web** di Vercel (publik, HTTPS).
- **API** Express di Railway (publik, HTTPS karena Vercel harus bisa menjangkau).
- **PostgreSQL** di Railway.
- Cookie login tetap same-origin karena browser hanya melihat domain Vercel; rewrite meneruskan `Set-Cookie`.

> Jangan deploy Root Directory `./` di Vercel. Repo ini monorepo; deploy **apps/web** saja.

---

## 1. Deploy API + PostgreSQL ke Railway (lakukan dulu)

Ikuti `docs/DEPLOY-RAILWAY.md` dengan penyesuaian:

1. Buat project Railway + **PostgreSQL**.
2. Service **api** dari repo GitHub yang sama:
   - Dockerfile: `Dockerfile.api`
   - Pre-deploy command: `npm run db:push`
   - **Generate Domain** (public) → catat `https://<api>.up.railway.app`
     (berbeda dari panduan lama yang privat, karena Vercel mengakses lewat internet)
3. Variables API:
   ```env
   DATABASE_URL=${{Postgres.DATABASE_URL}}
   NODE_ENV=production
   PORT=4000
   SESSION_SECRET=<random-panjang>
   WEB_ORIGIN=https://<domain-vercel>
   APP_URL=https://<domain-vercel>
   ```
   `WEB_ORIGIN` boleh diisi sementara; perbarui setelah domain Vercel diketahui.
4. Bootstrap produksi (tanpa data demo):
   ```env
   ADMIN_EMAIL=...
   ADMIN_PASSWORD=...
   ```
   Jalankan `npm run db:seed:production` sekali, lalu hapus `ADMIN_PASSWORD`.
5. Cek `https://<api>.up.railway.app/api/health` → `{"ok":true,"database":"up"}`.

---

## 2. Deploy Web ke Vercel

Pada layar Vercel yang mendeteksi dua aplikasi:

1. **Jangan** pilih “Create Services”/Root `./`.
2. Pilih kartu **web — Next.js** (bukan api/Express).
3. Setting project:
   - **Root Directory**: `apps/web`
   - **Framework Preset**: Next.js
   - **Build Command**: default (`next build`)
   - **Install Command**: default
4. **Environment Variables** (Production, Preview, Development):
   ```env
   API_URL=https://<api>.up.railway.app
   ```
   `API_URL` dipakai saat build (rewrite `/api` dikompilasi), jadi isi sebelum deploy pertama.
5. Deploy → catat domain `https://<project>.vercel.app`.
6. Kembali ke Railway → API → ubah:
   ```env
   WEB_ORIGIN=https://<project>.vercel.app
   APP_URL=https://<project>.vercel.app
   ```
   Redeploy API.

Jika `API_URL` berubah di kemudian hari, **redeploy web** agar rewrite ikut diperbarui.

---

## 3. Verifikasi

- Buka `https://<project>.vercel.app/beranda` → tampil.
- `https://<project>.vercel.app/api/health` → `{"ok":true,...}` (bukti rewrite ke Railway).
- Login admin di `/masuk` → masuk ke `/admin`.
- Buat reservasi pelanggan → muncul di admin.
- Export PDF laporan → terunduh.

---

## 4. Catatan penting

- Vercel **bukan** tempat database; PostgreSQL tetap di Railway.
- API harus punya domain publik agar bisa dijangkau Vercel.
- Jangan commit `.env`. Semua secret diisi lewat dashboard Vercel/Railway.
- Untuk produksi: ganti akun demo, set `SESSION_SECRET` acak, dan jangan bagikan link admin.
- Alternatif all-Vercel (API sebagai serverless function) memerlukan perubahan kode backend dan tidak termasuk panduan ini.
