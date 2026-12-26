# AGENTS.md — AI Agent Context & Guardrails (Limetra)

Panduan ini adalah konteks wajib bagi AI Agent sebelum membaca, mengubah, atau memverifikasi kode di repository **Limetra**.

---

## 1. Ringkasan Proyek & Arsitektur

Limetra adalah monorepo platform negosiasi *rate card* kreator berbasis *deterministic financial guardrail* dan *Human-in-the-Loop (HITL)*.

- **Backend (`BE/`)**: Express.js 5, TypeScript, PostgreSQL (`pg`), Zod, JWT (`jsonwebtoken`), `bcryptjs`, `google-auth-library`, `express-rate-limit`, Resend (via `fetch`), Gemini REST API (via `fetch`).
  - Port dev default: **`http://localhost:4000`** (`npm run dev` via `tsx watch src/index.ts`).
  - Entry point: `BE/src/index.ts`.
  - Skema tabel & migrasi otomatis: `BE/src/config/db.ts` (`initDatabase()`).
  - Unit & contract test: `BE/src/__tests__/*.test.ts` (`npm test` via `tsx --test`).
- **Frontend (`FE/`)**: Next.js 16.5.3 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS 4, Three.js, Recharts, Lucide React, `@react-oauth/google`.
  - Port dev default: **`http://localhost:3000`** (`npm run dev` via `next dev`).
  - Komunikasi `FE ↔ BE`: seluruh request client menggunakan `apiFetch()` di `FE/src/lib/api.ts` (base URL `NEXT_PUBLIC_API_URL`, fallback `http://localhost:4000`, mengirim header `Authorization: Bearer <token>` dan `credentials: "include"`).
  - Route guard: `FE/src/proxy.ts` (Next.js 16 middleware replacement untuk `/dashboard/:path*` dan `/admin/:path*`).

### Struktur Folder Inti

```text
BE/src/
├── index.ts                  # Express app, CORS, trust proxy, /api/health, boot DB & seed
├── config/
│   ├── db.ts                 # Pool pg & initDatabase() (CREATE TABLE IF NOT EXISTS)
│   ├── seed.ts               # seedDefaults() (aktif hanya jika SEED_DEMO_DATA=true atau non-prod)
│   └── auditTypes.ts         # Enum tipe & severity audit log
├── middleware/
│   ├── auth.ts               # requireAuth, requireRole, extractToken, getJwtSecret
│   └── errorHandler.ts       # notFoundHandler (404) & errorHandler (400/403/500)
├── routes/
│   ├── auth.ts               # /api/auth/* (register, login, me, logout, forgot/reset, google, verify)
│   ├── campaigns.ts          # /api/campaigns/* (CRUD, invite, hitl-queue, agent-brain, kpis, trace, settings)
│   ├── negotiate.ts          # /api/negotiate/:token/* (publik kreator: start, counter, tradeoff, contract)
│   ├── negotiations.ts       # /api/negotiations/:negId/* (brand: messages, approve, reject, escalate, pdf)
│   ├── notifications.ts      # /api/notifications/* (in-app notifications)
│   └── admin.ts              # /api/admin/* (ops/status, kill-switch, audit-logs, kols, sandbox/reset)
├── guardrails/engine.ts      # detectPromptInjection, evaluateCounterOffer, PDF builder
├── agents/negotiator.ts      # composeNegotiationReply (Gemini parafrase + fallback deterministik)
├── services/                 # email.ts (Resend, escapeHtml, getPrimaryFrontendUrl), gemini.ts, killSwitch.ts
└── __tests__/                # guardrails.test.ts, security.test.ts, contracts.test.ts

FE/src/
├── proxy.ts                  # Cookie check untuk /dashboard/* & /admin/*
├── lib/                      # api.ts (apiFetch), format.ts, exportCsv.ts, auditTypes.ts
├── components/
│   ├── ErrorView.tsx         # Komponen UI error bersama (404 & 500)
│   ├── auth/                 # AuthSplitLayout (<GoogleLogin />), ForgotPasswordClient
│   ├── brand/                # BrandPortalContext, BrandShellLayout, NotificationBell, CreateCampaignModal
│   ├── admin/                # AdminPortalContext, AdminShellLayout, AdminLatencyChart
│   ├── kreator/              # KreatorPortalClient (portal publik /negotiate/[token])
│   ├── portal/               # WorkspaceShell, ContractPdfPreview, KpiCard, StatusPill
│   └── docs/                 # DocsClient (/dokumentasi)
└── app/
    ├── layout.tsx            # Root layout + metadata.icons (/images/limetra-l-white.png)
    ├── error.tsx             # Route error boundary (TANPA <html><body>)
    ├── global-error.tsx      # Root error boundary (WAJIB <html lang="id"><body>...</body></html>)
    ├── not-found.tsx         # Halaman 404
    ├── dashboard/            # Portal Brand & sub-halaman kampanye
    ├── admin/                # Konsol Super Admin
    ├── negotiate/[token]/    # Ruang chat publik kreator
    └── dokumentasi/          # Panduan pengguna (/dokumentasi)
```

---

## 2. Aturan Wajib & Guardrails (Do's & Don'ts)

### Next.js Error Boundaries
- `FE/src/app/error.tsx` **DILARANG** merender tag `<html>` atau `<body>` (menghindari nested HTML di dalam `RootLayout`).
- Hanya `FE/src/app/global-error.tsx` yang **WAJIB** merender `<html lang="id"><body>...</body></html>` dengan fallback inline style aman jika CSS gagal dimuat.
- Seluruh halaman error (`not-found.tsx`, `error.tsx`, `global-error.tsx`) **WAJIB** memakai komponen bersama `FE/src/components/ErrorView.tsx`.

### React Rules of Hooks
- **DILARANG** memanggil `useState`, `useEffect`, `useRef`, atau hook React lainnya setelah `early return` (contoh kasus historis yang sudah diperbaiki di `FE/src/components/brand/BrandShellLayout.tsx` — semua hook harus berada di atas seluruh `if (...) return ...`).
- Seluruh `useEffect` yang melakukan fetch asinkron harus memakai cleanup flag (`active = false`) atau `AbortController`.

### Keamanan, Auth & Anti-IDOR
- **DILARANG** meng-commit `BE/.env`, `FE/.env.local`, atau mencetak/menulis nilai API key asli ke kode, log, maupun dokumentasi.
- Query user di `BE/src/routes/auth.ts` (`/login`, `/me`, `/profile`, `/google`) dan `BE/src/middleware/auth.ts` (`requireAuth`) **WAJIB** menyertakan `email_verified`.
- `POST /api/auth/google` wajib menolak `409` jika email sudah terdaftar dengan `password_hash !== ""` (anti-account takeover) dan memvalidasi `payload.email_verified === true`.
- Semua endpoint Brand di `campaigns.ts` dan `negotiations.ts` wajib memverifikasi kepemilikan `user_id` (`getOwnedCampaign`, `getOwnedNegotiation`, `getOwnedNegotiationForUpdate`) untuk mencegah IDOR.
- Endpoint publik kreator (`GET /api/negotiate/:token`, `/contract`) **DILARANG** membocorkan `secret_ceiling`, `target_cpe`, `total_budget`, atau `audit_logs`.
- Seluruh interpolasi string user ke email HTML wajib melewati `escapeHtml()` (`BE/src/services/email.ts`), dan ekspor CSV wajib menetralkan prefix formula (`FE/src/lib/exportCsv.ts`).

### Transaksi Negosiasi & Concurrency
- Semua transisi status di `BE/src/routes/negotiate.ts` (`start`, `counter`, `tradeoff`) dan `BE/src/routes/negotiations.ts` (`messages`, `approve`, `reject`, `escalate`) **WAJIB** menggunakan transaksi `BEGIN / COMMIT / ROLLBACK` dengan row locking (`FOR UPDATE`) dan kondisi `WHERE id = $... AND status = $...`.
- **DILARANG** menahan lock `FOR UPDATE` DB saat menunggu panggilan HTTP eksternal ke Gemini (`composeNegotiationReply`). Hitung guardrail + panggil Gemini di luar transaksi, lalu lakukan transaksi singkat dengan optimistic check (`status = 'NEGOTIATING' AND rounds_used = $...`).
- Di `FE/src/app/dashboard/campaigns/[id]/takeover/page.tsx`, enum `sender` dari BE adalah `'creator'` (bukan `'kreator'`); pastikan `mapSender()` tetap menerima `'creator' || 'kreator'`.

### Tema, UI & Aset
- Halaman publik, auth, dokumentasi, dan error pages konsisten memakai tema gelap Limetra (`bg-[#090514]`).
- `metadata.icons` di `FE/src/app/layout.tsx` memakai ikon persegi huruf **"L"** (`/images/limetra-l-white.png` & `FE/src/app/icon.png`), bukan wordmark `LogoLimetra.png`.
- Tombol Help (`?`) di `FE/src/components/portal/WorkspaceShell.tsx` mengarah langsung ke `/dokumentasi`.

---

## 3. Status Integrasi & Mock Saat Ini

- **Live API (PostgreSQL + Backend)**:
  - Auth (`/masuk`, `/daftar`, `/lupa-sandi`, `/verifikasi-email`, Google OAuth).
  - Portal Brand (`/dashboard`, `/dashboard/campaigns/[id]/*` — overview, `hitl`, `agent-brain`, `contracts`, `audit`, `takeover`, `settings`, notifikasi in-app).
  - Portal Kreator (`/negotiate/[token]`).
  - Admin Audit Logs (`/admin/audit-logs`), Admin Kill-Switch global toggle (`POST /api/admin/kill-switch`), daftar KOL (`GET /api/admin/kols`), dan Sandbox reset (`POST /api/admin/sandbox/reset`).
- **Masih Simulasi / Parsial Mock (Jangan diklaim sebagai live telemetry)**:
  - `/admin` (`FE/src/app/admin/page.tsx` & `AdminLatencyChart.tsx`): KPI, distribusi, dan grafik latensi memakai `ADMIN_*` mock data.
  - `/admin/settings` (`FE/src/app/admin/settings/page.tsx`): state lokal browser saja (belum persist ke BE).
  - `/admin/sandbox` (`FE/src/app/admin/sandbox/page.tsx`): simulasi lokal client-side (kecuali tombol reset memanggil `POST /api/admin/sandbox/reset`).
  - `/admin/kill-switch`: daftar jeda granular per kampanye & riwayat aktivasi masih lokal/mock.
  - `/admin/master-kol`: tombol *Kalibrasi Ulang* & *Tandai Anomali* belum memanggil `PATCH /api/admin/kols/:id`.

---

## 4. Perintah Verifikasi Wajib Sebelum Selesai / Commit

Setiap perubahan kode **WAJIB** melewati verifikasi berikut dan menampilkan hasil nyata (dilarang menulis placeholder seperti `[Action: ...]`):

```bash
# 1. Jalankan unit & contract tests BE
cd BE && npm test

# 2. Build TypeScript BE
cd BE && npm run build

# 3. Build Next.js FE
cd FE && npm run build

# 4. Pastikan tidak ada file sensitif (.env / .env.local) atau file sementara (mis. FE/src/app/test-error)
git status
```
