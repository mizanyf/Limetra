# Panduan Kontribusi & Developer Onboarding — Limetra

Dokumen ini berisi panduan teknis lengkap bagi pengembang untuk melakukan setup lokal, sinkronisasi pembaruan, mengelola environment variables, dan mengirim Pull Request di repository **Limetra**.

---

## 1. Prasyarat Sistem

- **Node.js**: v20 LTS atau lebih baru (terverifikasi berjalan di Node.js v22.15.1)
- **npm**: Terpasang bersama Node.js
- **PostgreSQL**: v14+ (lokal atau instance PostgreSQL/Supabase)
- **Git**

---

## 2. Setup dari Nol (Setelah `git clone`)

### A. Setup Database PostgreSQL
1. Pastikan service PostgreSQL berjalan dan buat database (misalnya `limetra`):
   ```sql
   CREATE DATABASE limetra;
   ```
2. Skema seluruh tabel (`users`, `campaigns`, `campaign_team_members`, `negotiations`, `negotiation_messages`, `audit_logs`, `master_kols`, `password_reset_codes`, `email_verification_tokens`, `notifications`, `system_settings`) dibuat **otomatis** saat server backend pertama kali dijalankan melalui `initDatabase()` di `BE/src/config/db.ts`.

### B. Setup Backend (`BE/`)
```bash
cd BE
npm install
cp BE/.env.example BE/.env   # atau salin manual .env.example -> .env
```
Isi variabel wajib di `BE/.env` (`DATABASE_URL`, `JWT_SECRET`, `FRONTEND_URL`, dan kunci integrasi sesuai kebutuhan), lalu jalankan:
```bash
npm run dev
```
Backend berjalan di **`http://localhost:4000`**. Cek health check di `http://localhost:4000/api/health`.

> **Data Demo (`SEED_DEMO_DATA`):** Saat `NODE_ENV` bukan `production` dan `SEED_DEMO_DATA` tidak diset `false`, backend otomatis mengisi akun & kampanye demo lewat `BE/src/config/seed.ts`. **Jangan aktifkan `SEED_DEMO_DATA=true` di produksi.**

### C. Setup Frontend (`FE/`)
Buka terminal baru dari root repository:
```bash
cd FE
npm install
```
Buat file `FE/.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:4000
NEXT_PUBLIC_GOOGLE_CLIENT_ID=
```
Jalankan dev server:
```bash
npm run dev
```
Frontend berjalan di **`http://localhost:3000`**.

---

## 3. Sinkronisasi Setelah `git pull`

Setiap kali menarik pembaruan dari branch utama:
1. Cek apakah ada perubahan dependensi di `BE/package.json` atau `FE/package.json` → jalankan `npm install` di folder terkait.
2. Cek apakah ada variabel baru di `BE/.env.example` → tambahkan ke `BE/.env` (dan `FE/.env.local` jika ada variabel `NEXT_PUBLIC_*` baru).
3. Restart server `BE` agar `initDatabase()` menjalankan `CREATE TABLE IF NOT EXISTS` / `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` terbaru.
4. Jalankan verifikasi build & test:
   ```bash
   cd BE && npm test && npm run build
   cd ../FE && npm run build
   ```

---

## 4. Daftar Lengkap Environment Variables (`process.env.*`)

> **Peringatan Keamanan:** Jangan pernah memasukkan nilai rahasia/API key asli ke dalam Git, `BE/.env.example`, atau dokumentasi.

### Backend (`BE/.env`)

| Nama Variabel | Wajib? | Default / Keterangan |
|---|---|---|
| `DATABASE_URL` | **Wajib** | Connection string PostgreSQL. Server gagal boot jika kosong. |
| `JWT_SECRET` | **Wajib** | Secret penandatanganan JWT sesi login. Server gagal boot jika kosong. |
| `FRONTEND_URL` | **Wajib di prod** | Origin CORS yang diizinkan (bisa dipisah koma jika lebih dari satu); origin pertama dipakai sebagai base URL tautan email & magic link (default dev: `http://localhost:3000`). |
| `PORT` | Opsional | Port HTTP Express (default: `4000`). |
| `NODE_ENV` | Opsional | `development` / `production`. Saat `production`, cookie auth diset `secure: true; sameSite: "none"` dan `FRONTEND_URL` wajib diisi. |
| `SEED_DEMO_DATA` | Opsional | Set `true` untuk seed akun/kampanye demo; di produksi wajib `false`/kosong. |
| `GOOGLE_CLIENT_ID` | Opsional | OAuth Client ID Google untuk verifikasi ID Token di `POST /api/auth/google`. Jika kosong, login Google mengembalikan `503`. |
| `LLM_API_KEY` | Opsional | API key Google AI Studio (Gemini) untuk memparafrase balasan agen negosiasi. Jika kosong, sistem otomatis memakai template deterministik. |
| `LLM_MODEL` | Opsional | Nama model Gemini (default: `gemini-3.5-flash-lite`). |
| `RESEND_API_KEY` | Opsional | API key Resend untuk mengirim email verifikasi, reset kata sandi, dan notifikasi negosiasi. Jika kosong, pengiriman email dilewati diam-diam. |
| `RESEND_FROM` | Opsional | Alamat pengirim email Resend (default: `Limetra <onboarding@resend.dev>`). |

### Frontend (`FE/.env.local`)

| Nama Variabel | Wajib? | Default / Keterangan |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | **Wajib saat build prod** | Base URL backend untuk `apiFetch()` (default: `http://localhost:4000`). |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Opsional | Client ID Google yang sama persis dengan `GOOGLE_CLIENT_ID` di `BE/.env`. Jika kosong, tombol login Google disembunyikan. |

---

## 5. Panduan Singkat Setup Integrasi Eksternal

### Resend (Email Verifikasi, Reset Sandi & Notifikasi)
1. Buat akun di Resend dan tambahkan domain pengirim Anda di menu **Domains**.
2. Tambahkan record DNS (**SPF**, **DKIM**, dan optional **DMARC**) hingga status domain terverifikasi.
3. Buat API key dengan izin **Sending access** (least privilege), lalu isi `RESEND_API_KEY` dan `RESEND_FROM` (mis. `"Limetra <no-reply@domainanda.com>"`) di `BE/.env`.
   *(Catatan: default `onboarding@resend.dev` hanya bisa mengirim ke email pemilik akun Resend.)*

### Google OAuth
1. Buka Google Cloud Console → **APIs & Services → OAuth consent screen** → pilih tipe **External** (tambahkan test users jika masih mode *Testing*).
2. Buka **Credentials → Create Credentials → OAuth client ID** → pilih **Web application**.
3. Pada **Authorized JavaScript origins**, tambahkan `http://localhost:3000` (dan domain produksi FE saat deploy).
4. Salin **Client ID** ke `GOOGLE_CLIENT_ID` di `BE/.env` dan `NEXT_PUBLIC_GOOGLE_CLIENT_ID` di `FE/.env.local` (keduanya harus identik).

---

## 6. Konvensi Branch, Commit & Checklist PR

- **Branch naming**: `feat/<ringkas>`, `fix/<ringkas>`, `docs/<ringkas>`, `refactor/<ringkas>`.
- **Format Commit Message** (Conventional Commits):
  - `feat:` fitur baru
  - `fix:` perbaikan bug
  - `docs:` pembaruan dokumentasi
  - `refactor:` perapian kode tanpa mengubah perilaku
- **Checklist Sebelum Pull Request**:
  - [ ] `cd BE && npm test` lulus seluruhnya
  - [ ] `cd BE && npm run build` (`tsc`) lulus tanpa error
  - [ ] `cd FE && npm run build` (`next build`) lulus tanpa error
  - [ ] `git status` bersih dari `.env`, `.env.local`, dan route/file uji sementara
  - [ ] Aturan error boundary (`ErrorView`, tanpa `<html><body>` di `error.tsx`) dan transaksi DB (`FOR UPDATE`) tetap terjaga

---

## 7. Troubleshooting Dev Lokal

- **Browser menampilkan aplikasi/cache lain di `localhost:3000` (mis. Service Worker lama):**
  Buka DevTools (`F12`) → **Application → Storage → Clear site data** (centang *Unregister service workers*) lalu hard reload (`Ctrl + Shift + R`), atau uji di Incognito.
- **CORS error / redirect loop `/masuk` saat login:**
  Pastikan `FRONTEND_URL` di `BE/.env` persis sama dengan origin browser (`http://localhost:3000`) dan `NEXT_PUBLIC_API_URL` di `FE/.env.local` mengarah ke `http://localhost:4000`.
- **Perubahan `.env` tidak berefek:**
  Restart terminal `npm run dev` pada `BE` maupun `FE` karena `dotenv` dan Next.js membaca env saat proses dimulai.
- **Email tidak terkirim padahal API mengembalikan `200`:**
  Periksa `RESEND_API_KEY` dan pastikan domain di `RESEND_FROM` sudah terverifikasi di dashboard Resend.
