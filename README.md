# pNongki! v2.0.0

Platform direktori dan komunitas untuk menemukan tempat nongkrong, nugas/coworking, olahraga, dan fasilitas publik di sekitar kampus (fokus awal Bandung & sekitarnya). Versi v2 menggabungkan antarmuka **React 19 + Vite 8 + Tailwind CSS v4 + Leaflet** dengan **REST API NestJS 12**, **Prisma ORM 6 (Supabase PostgreSQL)**, autentikasi **JWT (Access + Refresh Token rotation)**, penyimpanan media **Cloudflare R2**, dan rekomendasi cerdas berbasis **Google Gemini AI**.

---

## Tautan Produksi (Live Deployment)

| Layanan | URL | Platform |
| --- | --- | --- |
| **Frontend Web App** | https://pnongki.vercel.app | Vercel (`vite`) |
| **Backend REST API** | https://pnongki-web.onrender.com/api | Render Web Service (`nestjs`) |
| **Health Check** | https://pnongki-web.onrender.com/api/health | Render Web Service |
| **Dokumentasi API (Swagger / OpenAPI)** | https://pnongki-web.onrender.com/api/docs | Swagger UI (OpenAPI JSON: `/api/docs-json`) |

> Catatan: Backend berjalan pada **Render Web Service (Free Tier)** — jika tidak aktif lebih dari ~15 menit, permintaan pertama dapat mengalami *cold start* singkat (~30–50 detik). Project backend lama di Vercel (`pnongki-api`, [`backend/vercel.json`](./backend/vercel.json)) saat ini berstatus *paused* sebagai cadangan.

---

## Fitur Utama pNongki! v2

- **Eksplorasi Spot & Peta Interaktif**: Pencarian kata kunci, filter **multi-kategori** (`NONGKRONG`, `NUGAS`, `OLAHRAGA`, `FASILITAS_PUBLIK`), fasilitas, rating minimum, status buka/24 jam, perhitungan jarak dari koordinat pengguna, paginasi, peta interaktif berbasis **Leaflet**, bilah pencarian hero yang menempel (*sticky*) saat scroll, serta bilah pencarian Explore yang otomatis bersembunyi saat scroll ke bawah dengan sinkronisasi state filter/pencarian.
- **Rekomendasi, Asisten Penulisan & Audit AI**: Berbasis **Google Gemini** (`@google/genai`) dengan validasi anti-halusinasi terhadap data tempat `APPROVED`, caching, dan fallback deterministik saat API AI tidak tersedia:
  - Rekomendasi spot (`POST /api/ai/recommend`) dan ringkasan insight ulasan (`POST /api/places/:id/ai-insight`).
  - Asisten penulisan multi-turn untuk deskripsi tempat (`POST /api/ai/assist/place-description`), ulasan pengunjung (`POST /api/ai/assist/review`), dan utas komunitas feeds (`POST /api/ai/assist/thread`).
  - Asisten audit & moderasi khusus Admin (`POST /api/ai/assist/admin-audit`) untuk memeriksa kelengkapan data, potensi spam/testing, duplikat di database, dan menyusun draf catatan moderasi.
- **Autentikasi JWT, Reset Password & RBAC (4 Role)**: Registrasi, login, rotasi *refresh token*, reset password (`POST /api/auth/reset-password`, `ResetPasswordPage.jsx`, serta tautan langsung di pengaturan profil), logout, dan proteksi endpoint berbasis role (`USER`, `OWNER`, `ADMIN`, `SUPER_ADMIN`) dengan password hashing `bcryptjs`.
- **Komunitas Feeds & Ajak Nongkrong**: Utas diskusi dengan asisten penulisan AI (`POST /api/ai/assist/thread`) dan form utas yang disederhanakan, ajakan nongkrong (kapasitas slot, waktu, status tutup), fitur *like*, dan komentar bersarang.
- **Ulasan Multi-Aspek, Favorit & Gamifikasi**: Rating tempat beserta sub-rating (`facility_score`, `atmosphere_score`, `value_score`, `service_score`), asisten penulisan ulasan AI, balasan pemilik (*owner reply*), daftar favorit, notifikasi, XP & 4 tier badge (`Warga Baru`, `Hobi Nugas`, `Sepuh Kopi`, `Master Nongki`), serta penukaran poin ke voucer/merchandise.
- **Unggah Media ke Cloudflare R2**: Endpoint `POST /api/upload` menggunakan `multer` `memoryStorage()` (batas **2 MB**, format JPG/JPEG/PNG/WEBP) dan penyimpanan S3-compatible ke Cloudflare R2.
- **Kontribusi, Portal Mitra & Dashboard Admin**:
  - Wizard 4 langkah pengajuan tempat baru (`TambahTempatPage.jsx`) dengan *map picker* interaktif, pilihan multi-kategori, asisten AI deskripsi, dan dialog konfirmasi saat meninggalkan form (`ConfirmLeaveDialog.jsx`).
  - Wizard 3 langkah klaim kemitraan bisnis (`PartnershipPage.jsx`).
  - Portal Owner (`OwnerDashboardPage.jsx`): kelola profil tempat, multi-kategori, menu, promosi banner, reservasi masuk, perbaikan dialog hapus menu/reservasi, dan insight ulasan AI.
  - Dashboard Admin & Super Admin (`AdminDashboardPage.jsx`, `AdminAuditPage.jsx`): halaman audit **alur 4 tahap** dengan panel audit AI (`AdminAiAuditPanel.jsx`), **banner promosi cadangan (*fallback*)** dengan rotasi promo beranda otomatis, validasi unggah gambar reward & perbaikan dialog aksi admin, klaim kemitraan, badge, moderasi ulasan, serta manajemen pengguna & tim admin.

---

## Arsitektur & Tech Stack

```mermaid
flowchart LR
    User["Pengguna (USER / OWNER / ADMIN / SUPER_ADMIN)"] --> FE["Frontend React 19 + Vite 8\n(pnongki.vercel.app)"]
    FE -- "HTTPS REST /api/* + Bearer JWT" --> BE["Backend NestJS 12 API\n(pnongki-web.onrender.com · Render)"]
    BE -- "Prisma ORM 6 (PgBouncer 6543)" --> DB["Supabase PostgreSQL\n(ap-southeast-1)"]
    BE -- "S3 API (maks 2 MB)" --> R2["Cloudflare R2\n(Object Storage)"]
    BE -- "@google/genai" --> AI["Google Gemini AI"]
```

| Lapisan | Teknologi |
| --- | --- |
| **Frontend** | React 19, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`), Leaflet & React-Leaflet, Lucide React, Oxlint |
| **Backend** | NestJS 12 (ESM), TypeScript 6, Express (`@nestjs/platform-express`), Swagger/OpenAPI (`@nestjs/swagger`), `class-validator`, `class-transformer`, `bcryptjs`, `@nestjs/jwt`, `@nestjs/cache-manager`, `helmet`, `compression` |
| **Database & ORM** | PostgreSQL (Supabase Singapore), Prisma ORM 6 (`binaryTargets: ["native", "rhel-openssl-3.0.x"]`) |
| **Storage & AI** | Cloudflare R2 (`@aws-sdk/client-s3`), Google Gemini (`@google/genai`) |
| **Testing & Quality** | Vitest 4 (unit & E2E Supertest), Oxlint, Prettier |
| **Deployment** | Vercel (Frontend Vite) & Render Web Service (Backend NestJS); cadangan Vercel Functions (`backend/vercel.json`) |

---

## Struktur Direktori

```text
PNongki/
├── frontend/                       # SPA React 19 + Vite 8 + Tailwind CSS v4
│   ├── public/                     # Aset logo, favicon, dan robots.txt
│   ├── src/
│   │   ├── components/             # admin, ai, auth, detail, explore, feed, landing, map, owner, partnership, profile, tambah-tempat
│   │   ├── context/                # AuthContext & useAuth (JWT session)
│   │   ├── lib/                    # api.js (centralized REST client)
│   │   ├── pages/                  # 13 halaman: Landing, Explore, Detail, Feed, Auth, ResetPassword, Profile,
│   │   │                           # TambahTempat, WriteReview, Partnership, OwnerDashboard, AdminDashboard, AdminAudit
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── package.json
│   ├── vercel.json                 # Rewrite SPA, cache aset, dan security headers
│   └── vite.config.js              # Konfigurasi Vite & manual vendor chunk splitting
│
├── backend/                        # REST API NestJS 12 + TypeScript 6 + Prisma 6
│   ├── prisma/
│   │   ├── migrations/             # 7 migrasi SQL (init, RLS lockdown, subratings, facility_score, role USER, multi-kategori, banner fallback)
│   │   ├── schema.prisma           # Skema 12+ model PostgreSQL (enum, relasi, index)
│   │   └── seed.ts                 # Seeder: 4 badges, 4 rewards, 4 akun demo, 20 tempat
│   ├── src/
│   │   ├── ai/                     # Rekomendasi tempat, insight ulasan, asisten penulisan & audit AI admin (Gemini + fallback)
│   │   ├── auth/                   # Register, login, refresh rotation, reset password, logout, JWT guard & decorators
│   │   ├── common/                 # AllExceptionsFilter, InputSanitizationPipe, RateLimitGuard (ESM)
│   │   ├── feeds/                  # Utas komunitas, ajakan nongkrong, like, komentar (/api/posts)
│   │   ├── gamification/           # Perhitungan XP, poin, dan naik level badge
│   │   ├── places/                 # Katalog, detail, ulasan, reservasi, promosi, kurasi (/api/places)
│   │   ├── prisma/                 # PrismaService singleton
│   │   ├── rewards/                # Katalog reward, badge, klaim voucer/merch (/api/rewards)
│   │   ├── upload/                 # Unggah gambar ke Cloudflare R2 (/api/upload)
│   │   ├── users/                  # Profil, favorit, notifikasi, klaim bisnis, manajemen admin (/api/users)
│   │   ├── app.controller.ts       # Health check (/api/health)
│   │   ├── app.module.ts           # Root module NestJS
│   │   ├── app.setup.ts            # Helmet, compression, CORS, body limit 2 MB, pipes, filter, Swagger
│   │   └── main.ts                 # Dual-mode: cached serverless handler (Vercel) & app.listen (lokal/Render)
│   ├── test/                       # 13 suite pengujian E2E (Vitest + Supertest)
│   ├── .env.example
│   ├── package.json
│   └── vercel.json                 # Konfigurasi cadangan Vercel Functions (region sin1)
│
├── render.yaml                     # Referensi konfigurasi Render Blueprint
└── package.json                    # Workspace scripts (dev:frontend, dev:backend, build:*)
```

---

## Akun Demo Pengujian (Seeded)

Data seed menyediakan **4 akun demo aktif** (mengikuti `SEED_DEFAULT_PASSWORD` pada `backend/.env.example`, default: **`Password123!`**):

| Role | Email | Nama | Password Default | Wewenang Utama |
| --- | --- | --- | --- | --- |
| `SUPER_ADMIN` | `superadmin@admin.pnongki` | Super Admin pNongki | `Password123!` | Akses penuh: kurasi tempat, kemitraan, promosi, reward, moderasi ulasan, serta manajemen user & tim admin |
| `ADMIN` | `admin@admin.pnongki` | Admin Kurasi pNongki | `Password123!` | Kurasi tempat baru, persetujuan kemitraan/promosi, moderasi ulasan, dan kelola reward |
| `OWNER` | `owner@pnongki.id` | Pemilik Koffie & Co | `Password123!` | Portal Owner untuk mengelola *Koffie & Co. Workspace & Roastery* & *Ruang Teduh Backyard Cafe*, menu, promosi, reservasi, dan insight AI |
| `USER` | `user@gmail.com` | User Uji pNongki | `Password123!` | Eksplorasi spot, rekomendasi AI, ulasan bintang, reservasi, feeds komunitas, favorit, tambah tempat, ajukan kemitraan, dan klaim reward |

**Kebijakan Registrasi & Role:**
- Pendaftaran mandiri melalui `#register` otomatis mendapatkan role **`USER`** (kolom `campus` bersifat opsional).
- Alamat email berdomain **`@admin.pnongki`** ditolak pada pendaftaran publik dan hanya dapat dikelola oleh `SUPER_ADMIN` melalui Dashboard Admin.

---

## Panduan Instalasi & Menjalankan Secara Lokal

### Prasyarat
- Node.js **22+** (direkomendasikan 22 LTS atau 24 LTS) & npm
- Database PostgreSQL / Supabase (pooled `DATABASE_URL` port `6543` dan direct `DIRECT_URL` port `5432`)
- Bucket Cloudflare R2 (untuk fitur unggah foto) & Google Gemini API Key (untuk rekomendasi AI)

### 1. Salin Environment Variables

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Lengkapi nilai kredensial di `backend/.env` (`DATABASE_URL`, `DIRECT_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `R2_*`, `GEMINI_API_KEY`, `GEMINI_MODEL`). Untuk pengembangan lokal, `frontend/.env` sudah mengarah ke `VITE_BACKEND_API_URL=http://localhost:3000/api`.

### 2. Instalasi, Migrasi & Seed Database

```bash
npm --prefix backend install
npm --prefix frontend install

cd backend
npx prisma generate
npx prisma migrate deploy
npx prisma db seed
cd ..
```

### 3. Menjalankan Server Development

Buka dua terminal di root repositori:

```bash
# Terminal 1 — Backend NestJS (http://localhost:3000/api · Swagger: /api/docs)
npm run dev:backend

# Terminal 2 — Frontend Vite (http://localhost:5173)
npm run dev:frontend
```

---

## Ringkasan Modul REST API (`/api/*`)

| Prefix | Fungsi Utama |
| --- | --- |
| `GET /api/health` | Status kesehatan layanan backend |
| `/api/auth/*` | Registrasi, login, refresh token, reset password, logout, dan profil token aktif (`/me`) |
| `/api/places/*` | Katalog spot, detail, tambah/hapus tempat, reservasi, ulasan, promosi aktif (termasuk fallback banner), insight AI, serta kurasi admin |
| `/api/posts/*` | Forum komunitas Feeds, ajakan nongkrong, toggle like, dan komentar |
| `/api/rewards/*` | Daftar reward, daftar badge XP, klaim reward, dan manajemen admin |
| `/api/users/*` | Profil, aktivitas, favorit, notifikasi, klaim bisnis, manajemen role/status user & tim admin |
| `POST /api/upload` | Unggah gambar multipart ke Cloudflare R2 (JPG/JPEG/PNG/WEBP, maks 2 MB) |
| `/api/ai/*` | Rekomendasi spot (`POST /recommend`), asisten penulisan deskripsi (`POST /assist/place-description`), asisten ulasan (`POST /assist/review`), asisten utas feeds (`POST /assist/thread`), dan audit moderasi khusus Admin (`POST /assist/admin-audit`) |
| `GET /api/docs` | Antarmuka dokumentasi interaktif Swagger / OpenAPI (`GET /api/docs-json` untuk skema JSON) |

---

## Keamanan, Performa & Pengujian

### Keamanan
- **Helmet** (HTTP security headers), **CORS whitelist** dari `FRONTEND_URL` (dipisahkan koma), **rate limiting** via `RateLimitGuard` native ESM (`100 req/menit` global, `10 req/menit` pada `/api/auth/register`, `/api/auth/login`, dan `/api/ai/recommend`, serta `15 req/menit` pada `/api/ai/assist/*`).
- Batas payload JSON/URL-encoded **2 MB** (`413 Payload Too Large` jika melebihi batas).
- Validasi ketat DTO (`whitelist: true`, `forbidNonWhitelisted: true`) dan sanitasi HTML/script melalui `InputSanitizationPipe`.
- Penanganan exception seragam (`AllExceptionsFilter`) termasuk pemetaan kode error Prisma (`P2002` → `409`, `P2025` → `404`, `P2003` → `400`).
- Rotasi token JWT (`accessToken` 15 menit, `refreshToken` 7 hari di-hash di DB) dan migrasi *RLS lockdown* pada database PostgreSQL.

### Optimasi Performa & UX Frontend
- Lazy-loading seluruh halaman, peta Leaflet, dan modal berat (`index.js` awal ~117 KB) serta *vendor chunk splitting* di `frontend/vite.config.js`.
- Pemuatan Google Fonts & Material Symbols non-blocking dan header cache immutable di `frontend/vercel.json`.
- Pola 3-status UI konsisten di halaman data: *loading skeleton* (`animate-pulse`), *success*, dan *error state* dengan tombol `"Coba Lagi"` tanpa reload halaman.
- Hasil audit Chrome Lighthouse pada build produksi lokal (sebelum koneksi URL backend live): **Performance 97**, **Accessibility 100**, **Best Practices 96**, **SEO 100** (`FCP 1.7s`, `LCP 1.7s`, `TBT 50ms`, `CLS 0.085`).

### Perintah Verifikasi & Pengujian

```bash
# Backend (lint, typecheck bersih, build, unit test, dan E2E test)
cd backend
npx tsc --noEmit -p tsconfig.build.json --incremental false
npm run lint
npm run build
npm test
npm run test:e2e

# Frontend (lint & production build)
cd ../frontend
npm run lint
npm run build
```

---

## Deployment

### Produksi Aktif: Vercel (Frontend) + Render (Backend)
- **Frontend (`pnongki` di Vercel)**: `Root Directory: frontend`, konfigurasi [`frontend/vercel.json`](./frontend/vercel.json), env var `VITE_BACKEND_API_URL=https://pnongki-web.onrender.com/api`.
- **Backend (`pnongki-web` di Render)**: Web Service Node.js (`plan: free`), `Root Directory: backend`, branch `pnongkiv2`, `healthCheckPath: /api/health`, `FRONTEND_URL=https://pnongki.vercel.app`, entrypoint standalone Express pada `backend/src/main.ts` (`app.listen(process.env.PORT)` saat `VERCEL` tidak diset). Pastikan `Start Command` menjalankan `npx prisma migrate deploy && npm run start:prod` dengan `DIRECT_URL` (port `5432`) terkonfigurasi agar migrasi skema terbaru (termasuk `categories[]` dan banner *fallback*) otomatis diterapkan saat deploy. Referensi konfigurasi juga tersedia di [`render.yaml`](./render.yaml).

### Cadangan (*Paused*): Vercel Functions (`pnongki-api`)
- Project `pnongki-api` di Vercel saat ini berstatus *paused* sebagai cadangan. Entrypoint dual-mode di `backend/src/main.ts` (`export default handler` cached) dan [`backend/vercel.json`](./backend/vercel.json) (`sin1`) tetap dipertahankan bila sewaktu-waktu perlu diaktifkan kembali.
- **Penting (khusus Vercel Functions)**: Jika mengaktifkan kembali backend di Vercel, jangan menambahkan `NODE_ENV=production` sebagai env var build-time di Vercel karena dapat memangkas `devDependencies` (`prisma`, `@nestjs/cli`, `typescript`) saat `npm install`. Vercel menyuntikkan `NODE_ENV=production` otomatis saat runtime.
