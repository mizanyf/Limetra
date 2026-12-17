# Limetra

**Mitigasi Risiko Finansial dalam Negosiasi *Rate Card* Kreator melalui Agen AI Berbasis *Guardrail* Deterministik dan *Human-in-the-Loop***

Limetra adalah platform *monorepo* untuk membantu *brand* mengelola dan menegosiasikan *rate card* kreator secara terukur, aman terhadap anggaran, dan transparan dengan pengawasan manusia.

---

## Struktur *Monorepo*

```text
Limetra/
├── FE/                 # Frontend (Next.js App Router + TypeScript + Tailwind CSS)
│   ├── src/app/        # Halaman & layout aplikasi
│   └── .env.example    # Contoh environment variables frontend
├── BE/                 # Backend (Express.js + TypeScript + Zod)
│   ├── src/
│   │   ├── index.ts    # Entry point server Express & endpoint /api/health
│   │   ├── routes/     # Definisi route API
│   │   ├── agents/     # Orkestrasi agen AI negosiasi
│   │   ├── guardrails/ # Aturan deterministic guardrail finansial
│   │   ├── tools/      # Tooling & integrasi eksternal agen
│   │   ├── config/     # Konfigurasi aplikasi & layanan
│   │   └── types/      # Definisi tipe TypeScript bersama
│   └── .env.example    # Contoh environment variables backend
├── .gitignore
├── LICENSE
└── README.md
```

---

## 1. Project Header

- **Nama Produk:** Limetra
- **Judul Resmi:** Mitigasi Risiko Finansial dalam Negosiasi *Rate Card* Kreator melalui Agen AI Berbasis *Guardrail* Deterministik dan *Human-in-the-Loop*
- **Ringkasan:** Sistem negosiasi *rate card* berbasis agen AI yang menegakkan batas anggaran secara deterministik sebelum penawaran dikirim atau disetujui.

---

## 2. Key Features

- ***Deterministic Guardrail*:** Lapisan validasi berbasis aturan (*rule-based*) untuk memastikan setiap angka penawaran, batas maksimum anggaran, dan ketentuan komersial tidak melanggar kebijakan finansial *brand*.
- ***Value-Swap Trade-Off*:** Mekanisme pertukaran nilai (*deliverables*, *usage rights*, *exclusivity*, atau *timeline*) ketika permintaan harga kreator melampaui anggaran agar negosiasi tetap konstruktif tanpa membebani kas.
- ***HITL Approval Gate* (*Human-in-the-Loop*):** Gerbang persetujuan manusia untuk keputusan berisiko tinggi atau penawaran di luar ambang batas otomatis sebelum eksekusi final dilakukan.
- **Konsol `/admin`:** Panel manajemen terpusat untuk memantau riwayat negosiasi, mengonfigurasi *guardrail*, meninjau antrean persetujuan *HITL*, dan mengaudit aktivitas sistem.

---

## 3. Tech Stack

- ***Frontend*:** Next.js (*App Router*), TypeScript, Tailwind CSS
- ***Backend*:** Express.js, TypeScript, Zod
- **Basis Data (Rencana Integrasi):** PostgreSQL / Supabase

---

## 4. System Prerequisites

Pastikan perangkat Anda telah terpasang:

- **Node.js** versi LTS (disarankan v20 atau lebih baru)
- **npm** (terpasang bersama Node.js)
- **Git**

---

## 5. Environment Variables

Salin masing-masing berkas contoh *environment variables* sebelum menjalankan aplikasi secara lokal:

- ***Frontend* (`FE/.env.example` → `FE/.env.local`):**
  - `NEXT_PUBLIC_API_URL` — URL dasar server *backend* (bawaan: `http://localhost:4000`)
- ***Backend* (`BE/.env.example` → `BE/.env`):**
  - `PORT` — *Port* server *backend* (bawaan: `4000`)
  - `FRONTEND_URL` — *Origin* yang diizinkan oleh *CORS* (bawaan: `http://localhost:3000`)
  - `DATABASE_URL` — *Connection string* PostgreSQL / Supabase
  - `LLM_API_KEY` — Kunci API penyedia *Large Language Model*
  - `RESEND_API_KEY` — Kunci API Resend untuk pengiriman *email*
  - `WEBHOOK_URL` — URL *webhook* notifikasi eksternal

---

## 6. Getting Started

### a. Menjalankan *Backend* (`BE/`)

```bash
cd BE
npm install
npm run dev
```

*Backend* akan berjalan di `http://localhost:4000`.

### b. Menjalankan *Frontend* (`FE/`)

Buka terminal baru dari *root* proyek:

```bash
cd FE
npm install
npm run dev
```

*Frontend* akan berjalan di `http://localhost:3000`.

---

## 7. Usage Example

1. **Cek *Health Check* *Backend*:**
   Buka `http://localhost:4000/api/health` di peramban atau jalankan:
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
2. **Buka Aplikasi *Frontend*:**
   Akses `http://localhost:3000` untuk melihat halaman utama Limetra beserta indikator status koneksi ke `/api/health`.

---

## 8. Demo Credentials

> *Placeholder* — akan diisi sebelum tahap *submission*.

| Peran | Email | Password |
| --- | --- | --- |
| *Brand* | *(akan diisi sebelum submission)* | *(akan diisi sebelum submission)* |
| *Super Admin* | *(akan diisi sebelum submission)* | *(akan diisi sebelum submission)* |

---

## 9. License & Acknowledgments

- **Lisensi:** Proyek ini dirilis di bawah lisensi [MIT License](./LICENSE).
- **Deklarasi & Apresiasi:** Pengembangan Limetra untuk **Tech League 2026** memanfaatkan berbagai *library open-source* (Next.js, React, Tailwind CSS, Express.js, TypeScript, Zod) serta alat bantu AI dalam proses perancangan, penulisan kode, dan dokumentasi, dengan seluruh arsitektur dan validasi akhir tetap ditinjau secara manual oleh tim pengembang.
