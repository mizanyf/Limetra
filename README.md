<div align="center">

# Limetra

**Mitigasi Risiko Finansial dalam Negosiasi *Rate Card* Kreator melalui Agen AI Berbasis *Guardrail* Deterministik dan *Human-in-the-Loop***

![Preview Limetra](./docs/screenshots/landing-hero.png)

[![Tech League 2026](https://img.shields.io/badge/Tech%20League-2026-6D28D9?style=flat-square)](https://github.com/mizanyf/Limetra)
[![Next.js](https://img.shields.io/badge/Frontend-Next.js%2016-090514?style=flat-square&logo=next.js)](https://nextjs.org/)
[![Express.js](https://img.shields.io/badge/Backend-Express.js%205-0F766E?style=flat-square&logo=express)](https://expressjs.com/)
[![TypeScript](https://img.shields.io/badge/Language-TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-slate?style=flat-square)](./LICENSE)

</div>

---

## Tentang Limetra

**Limetra** adalah platform *monorepo* yang membantu tim *brand* dan agensi menegosiasikan *rate card* kreator secara otomatis tanpa pernah melewati batas anggaran (*overbudget*).

Alih-alih menyerahkan keputusan angka sepenuhnya kepada AI, Limetra memisahkan **kecerdasan bahasa** dari **validasi matematis deterministik** dan mewajibkan **persetujuan manual manusia (*Human-in-the-Loop*)** sebelum kesepakatan resmi disahkan.

---

## Pratinjau Halaman

| Keunggulan Utama (`#fitur`) | Halaman Masuk (`/masuk`) |
| --- | --- |
| ![Keunggulan Limetra](./docs/screenshots/landing-fitur.png) | ![Halaman Masuk](./docs/screenshots/auth-masuk.png) |

| Tentang Kami (`/tentang-kami`) | Halaman 404 (`not-found.tsx`) |
| --- | --- |
| ![Tentang Kami](./docs/screenshots/tentang-kami.png) | ![Halaman 404](./docs/screenshots/page-404.png) |

---

## Aktor & Alur Kerja

| Aktor | Cara Akses | Peran Utama |
| --- | --- | --- |
| **Brand** (*Campaign Manager*) | Daftar / Login (`/daftar`, `/masuk`) | Mengatur batas anggaran rahasia, memantau negosiasi AI, menyetujui deal secara manual, mengambil alih saat *escalated*, dan mengunduh kontrak PDF. |
| **Kreator** (KOL) | **Tanpa login** (*magic link*) | Membuka tautan khusus untuk membalas penawaran *rate card* atau opsi tukar nilai tanpa melihat batas anggaran internal *brand*. |
| **Super Admin** (*AI Ops*) | Login khusus (`/admin`) | Mengonfigurasi *guardrail*, memantau log keamanan/audit, mengaktifkan *Global AI Kill-Switch*, dan melakukan *reset sandbox* demo. |

### Ringkasan Alur
1. **Brand** menentukan batas anggaran maksimal (rahasia) dan target *deliverables*.
2. **Sistem** mengirim *magic link* unik ke kreator tanpa mewajibkan pembuatan akun.
3. **AI Limetra** menegosiasikan harga dan opsi *value-swap* sambil divalidasi secara matematis di luar LLM.
4. **Human-in-the-Loop:** AI tidak pernah mengesahkan kesepakatan sendiri — tim *brand* meninjau dan mengeklik **Setujui**.
5. **Kontrak PDF & Audit:** Ringkasan kesepakatan dan bukti pengecekan *guardrail* siap diunduh.

---

## Fitur Utama

- ***Deterministic Guardrail*:** Lapisan validasi berbasis aturan di luar model bahasa untuk memastikan penawaran tidak melanggar plafon anggaran dan ketentuan komersial *brand*.
- **Isolasi Plafon Rahasia:** Batas anggaran internal tidak diekspos ke kreator maupun ke *prompt* bebas yang rentan manipulasi (*prompt injection*).
- ***Value-Swap Trade-Off*:** Saat permintaan harga kreator terlalu tinggi, sistem menawarkan penyesuaian *deliverables*, *usage rights*, atau *timeline* tanpa menambah kas.
- ***HITL Approval Gate*:** Gerbang persetujuan manusia sebelum penawaran beralih menjadi kesepakatan final.
- **Konsol `/admin` *(Rencana Integrasi)*:** Panel untuk memantau riwayat negosiasi, mengonfigurasi *guardrail*, audit log, dan *kill-switch* AI.

---

## Halaman Frontend yang Tersedia

| Route | Deskripsi |
| --- | --- |
| `/` | Landing page dengan hero Three.js interaktif & parallax scroll, placeholder video demo, 4 pilar utama (ilustrasi 3D *frosted-glass*), blok keamanan editorial, 3 peran, stepper *auto-advance* 4 detik, dan footer editorial. |
| `/masuk` | Halaman login *split-screen* dengan panel kiri Three.js gelap, toggle sandi, dan *remember switch*. |
| `/daftar` | Halaman pendaftaran akun *brand*/agensi dengan layout *split-screen* yang seragam di semua resolusi desktop. |
| `/tentang-kami` | Profil **Tim Izin Kompe** (Universitas Brawijaya) dan latar belakang pembuatan Limetra. |
| `/*` (404) | Halaman *not-found* kustom bertema gelap `#090514` dengan gelombang partikel Three.js dan kartu `4 0 4`. |

---

## Struktur *Monorepo*

```text
Limetra/
├── docs/
│   └── screenshots/              # Screenshot pratinjau untuk README
├── FE/                           # Frontend (Next.js 16 App Router + TypeScript + Tailwind CSS)
│   ├── public/
│   │   ├── LogoLimetra.png       # Logo utama navbar
│   │   └── images/               # Ilustrasi 3D frosted-glass (pilar, role, flow, util) & foto tim
│   ├── src/
│   │   ├── app/
│   │   │   ├── page.tsx          # Landing page utama
│   │   │   ├── masuk/page.tsx    # Halaman login (/masuk)
│   │   │   ├── daftar/page.tsx   # Halaman register (/daftar)
│   │   │   ├── tentang-kami/     # Halaman profil tim (/tentang-kami)
│   │   │   ├── not-found.tsx     # Halaman 404 kustom
│   │   │   ├── layout.tsx        # Root layout & metadata (Plus Jakarta Sans)
│   │   │   └── icon.png          # Favicon emblem L Limetra
│   │   └── components/
│   │       ├── auth/             # AuthSplitLayout (dipakai /masuk & /daftar)
│   │       ├── hero/             # HeroThreeScene (gelombang partikel WebGL Three.js)
│   │       └── timeline/         # VerticalStepperTimeline (auto-advance 4 detik)
│   └── .env.example              # Contoh environment variables frontend
├── BE/                           # Backend (Express.js 5 + TypeScript + Zod)
│   ├── src/
│   │   ├── index.ts              # Entry point server Express & endpoint /api/health
│   │   ├── routes/               # Definisi route API
│   │   ├── agents/               # Orkestrasi agen AI negosiasi
│   │   ├── guardrails/           # Aturan deterministic guardrail finansial
│   │   ├── tools/                # Tooling & integrasi eksternal agen
│   │   ├── config/               # Konfigurasi aplikasi & layanan
│   │   └── types/                # Definisi tipe TypeScript bersama
│   └── .env.example              # Contoh environment variables backend
├── .gitignore
├── LICENSE
└── README.md
```

---

## Tech Stack

- **Frontend:** Next.js 16 (*App Router*, Turbopack), React 19, TypeScript, Tailwind CSS 4, Three.js, Lucide React
- **Backend:** Express.js 5, TypeScript, Zod, CORS, dotenv, `tsx`
- **Basis Data *(Rencana Integrasi)*:** PostgreSQL / Supabase

---

## Persyaratan Sistem

- **Node.js** versi LTS (disarankan v20 atau lebih baru)
- **npm** (terpasang bersama Node.js)
- **Git**

---

## Environment Variables

Salin masing-masing berkas contoh sebelum menjalankan aplikasi secara lokal:

- **Frontend (`FE/.env.example` → `FE/.env.local`):**
  - `NEXT_PUBLIC_API_URL` — URL dasar server *backend* (bawaan: `http://localhost:4000`)
- **Backend (`BE/.env.example` → `BE/.env`):**
  - `PORT` — *Port* server *backend* (bawaan: `4000`)
  - `FRONTEND_URL` — *Origin* yang diizinkan oleh *CORS* (bawaan: `http://localhost:3000`)
  - `DATABASE_URL` — *Connection string* PostgreSQL / Supabase
  - `LLM_API_KEY` — Kunci API Google AI Studio (Gemini) untuk balasan agen negosiasi (jika kosong memakai template deterministik)
  - `LLM_MODEL` — Model Gemini yang dipakai (bawaan: `gemini-3.5-flash-lite`)
  - `RESEND_API_KEY` — Kunci API Resend untuk pengiriman *email*
  - `RESEND_FROM` — Alamat pengirim email Resend (opsional; bawaan `Limetra <onboarding@resend.dev>`)
  - `WEBHOOK_URL` — URL *webhook* notifikasi eksternal (belum dipakai kode)

---

## Cara Menjalankan secara Lokal

### 1. Jalankan *Backend* (`BE/`)

```bash
cd BE
npm install
npm run dev
```

*Backend* berjalan di `http://localhost:4000`.

### 2. Jalankan *Frontend* (`FE/`)

Buka terminal baru dari *root* proyek:

```bash
cd FE
npm install
npm run dev
```

*Frontend* berjalan di `http://localhost:3000`.

---

## Verifikasi Cepat

Cek *health check* backend:

```bash
curl http://localhost:4000/api/health
```

Respons yang diharapkan:

```json
{
  "status": "ok",
  "service": "limetra-backend",
  "timestamp": "2026-01-01T00:00:00.000Z"
}
```

---

## Kredensial Demo

> *Placeholder* — akan diisi setelah autentikasi backend terhubung sebelum tahap *submission*.

| Peran | Email | Password |
| --- | --- | --- |
| *Brand* | *(akan diisi sebelum submission)* | *(akan diisi sebelum submission)* |
| *Super Admin* | *(akan diisi sebelum submission)* | *(akan diisi sebelum submission)* |

*(Peran **Kreator** tidak memerlukan akun karena mengakses negosiasi melalui magic link.)*

---

## Tim Pengembang

**Tim Izin Kompe** — D3 Teknologi Informasi, **Universitas Brawijaya** *(Tech League 2026)*

| Nama | Peran | GitHub |
| --- | --- | --- |
| **Mochammad Al Mizan Ya Hafidl** | Leader & Front End | [@mizanyf](https://github.com/mizanyf) |
| **Daffa Ahmad Al Attas** | Member & Back End | [@znlumins](https://github.com/znlumins) |

---

## Lisensi & Apresiasi

- Dirilis di bawah lisensi [MIT License](./LICENSE).
- Dikembangkan untuk **Tech League 2026** menggunakan pustaka *open-source* (Next.js, React, Tailwind CSS, Three.js, Lucide React, Express.js, TypeScript, Zod) serta alat bantu AI dalam proses perancangan, penulisan kode, aset visual, dan dokumentasi, dengan seluruh arsitektur dan validasi akhir tetap ditinjau secara manual oleh tim pengembang.
