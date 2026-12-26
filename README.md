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

**Limetra** adalah platform *monorepo* (`FE/` + `BE/`) yang membantu tim *brand* dan agensi menegosiasikan *rate card* kreator secara otomatis tanpa pernah melewati batas anggaran (*overbudget*).

Limetra memisahkan **kecerdasan bahasa** dari **validasi matematis deterministik** di luar LLM, mengisolasi batas anggaran rahasia di server, dan mewajibkan **persetujuan manual manusia (*Human-in-the-Loop*)** sebelum kesepakatan disahkan menjadi kontrak PDF.

---

## Dokumentasi & Panduan

| Dokumen | Target Pembaca | Isi Utama |
|---|---|---|
| [`CONTRIBUTING.md`](./CONTRIBUTING.md) | **Developer Manusia** | Prasyarat, setup lokal dari nol, sinkronisasi `git pull`, daftar `process.env.*`, setup Resend & Google OAuth, konvensi PR, dan troubleshooting. |
| [`AGENTS.md`](./AGENTS.md) | **AI Coding Agent** | Arsitektur `BE`/`FE`, guardrails wajib (error boundaries, Rules of Hooks, keamanan/anti-IDOR, transaksi negosiasi `FOR UPDATE`), status API vs mock, dan perintah verifikasi. |
| [`/dokumentasi`](http://localhost:3000/dokumentasi) | **End User** | Panduan pengguna in-app untuk Brand, Kreator, Admin, notifikasi, dan FAQ. |

---

## Arsitektur Singkat

- **Frontend (`FE/`)**: Next.js 16.5 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS 4, Three.js, Recharts, `@react-oauth/google` → berjalan di `http://localhost:3000`.
- **Backend (`BE/`)**: Express.js 5, TypeScript, PostgreSQL (`pg`), Zod, JWT, `bcryptjs`, `google-auth-library`, Gemini REST API, Resend → berjalan di `http://localhost:4000`.

### Alur Peran Utama
1. **Brand (`/dashboard`)**: Mengatur batas anggaran rahasia, target CPE, dan mengundang kreator lewat *magic link*.
2. **Kreator (`/negotiate/[token]`)**: Bernegosiasi langsung tanpa login dan tanpa akses ke batas anggaran internal brand.
3. **Human-in-the-Loop (`/dashboard/campaigns/[id]/hitl` & `/takeover`)**: Brand Manager meninjau, mengambil alih chat manual, menyetujui deal (`AGREED`), dan mengunduh kontrak PDF.
4. **Super Admin (`/admin`)**: Mengawasi audit log lintas tenant dan *Global AI Kill-Switch*.

---

## Quick Start Lokal

```bash
# 1. Backend (http://localhost:4000)
cd BE
npm install
# Salin BE/.env.example -> BE/.env dan isi DATABASE_URL, JWT_SECRET, dll.
npm run dev

# 2. Frontend (http://localhost:3000)
cd FE
npm install
# Buat FE/.env.local berisi NEXT_PUBLIC_API_URL=http://localhost:4000
npm run dev
```

Verifikasi cepat:
- Health check API: `GET http://localhost:4000/api/health`
- Unit & contract tests BE: `cd BE && npm test`
- Build verifikasi: `cd BE && npm run build` dan `cd FE && npm run build`

Untuk detail lengkap setup database, env var, dan integrasi Resend/Google OAuth, lihat [`CONTRIBUTING.md`](./CONTRIBUTING.md).

---

## Tim Pengembang

**Tim Izin Kompe** — D3 Teknologi Informasi, **Universitas Brawijaya** *(Tech League 2026)*

| Nama | Peran | GitHub |
|---|---|---|
| **Mochammad Al Mizan Ya Hafidl** | Leader & Front End | [@mizanyf](https://github.com/mizanyf) |
| **Daffa Ahmad Al Attas** | Member & Back End | [@znlumins](https://github.com/znlumins) |

Dirilis di bawah lisensi [MIT License](./LICENSE).
