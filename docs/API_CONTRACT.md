# Limetra — API Contract

> **Base URL (Lokal):** `http://localhost:4000`
> **Content-Type:** `application/json` (kecuali unduhan PDF: `application/pdf`)
> **Versi Dokumen:** `1.0.0` (Selaras dengan arsitektur final 3 peran Limetra)

---

## 1. Standar Umum

### Autentikasi & Otorisasi
- **Brand & Super Admin:** Menggunakan JWT yang dikirim melalui salah satu dari:
  - Header `Authorization: Bearer <token>`
  - Cookie `HttpOnly` bernama `limetra_token`
- **Kreator (`/negotiate/[token]`):** **Tanpa login.** Autentikasi berbasis `token` unik (*magic link*) di path parameter. Respons **dilarang keras** memuat data internal rahasia (`secretCeiling`, `agentBrain`, atau log internal *brand*).

### Format Error Standar
```json
{
  "error": "Pesan error yang jelas dan aman untuk ditampilkan ke pengguna."
}
```

### Kode Status HTTP
| Status | Arti |
| --- | --- |
| `200` | Berhasil |
| `201` | Data baru berhasil dibuat |
| `400` | Payload / parameter tidak valid (gagal validasi Zod) |
| `401` | Belum login / token tidak valid atau kedaluwarsa |
| `403` | Peran tidak memiliki akses ke resource ini |
| `404` | Resource tidak ditemukan |
| `409` | Konflik data (mis. email sudah terdaftar, transisi FSM tidak sah) |
| `423` | Sistem sedang dikunci oleh *Global AI Kill-Switch* |
| `500` | Kesalahan internal server |
| `503` | Layanan / database tidak tersedia |

### Siklus Status Negosiasi (*7-State FSM*)
```text
DRAFT | INVITED | NEGOTIATING | PENDING_APPROVAL | AGREED | ESCALATED | REJECTED
```
- **Transisi ke `AGREED`** hanya boleh terjadi melalui endpoint HITL manual milik Brand (`POST /api/negotiations/:negId/approve`). LLM dan endpoint Kreator **tidak pernah** dapat mengubah status menjadi `AGREED`.

---

## 2. Health Check *(Sudah Diimplementasikan)*

### `GET /api/health`
Cek status backend dan koneksi PostgreSQL.

**Response `200`:**
```json
{
  "status": "ok",
  "service": "limetra-backend",
  "database": "connected",
  "timestamp": "2026-12-22T08:00:00.000Z"
}
```

---

## 3. Autentikasi (`/api/auth`) *(Sudah Diimplementasikan)*

| Method | Path | Auth | Keterangan |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Publik | Daftar akun baru (`role` otomatis `'brand'`). |
| `POST` | `/api/auth/login` | Publik | Login Brand atau Super Admin. |
| `GET` | `/api/auth/me` | JWT | Ambil profil user yang sedang login. |
| `POST` | `/api/auth/logout` | Publik | Hapus cookie sesi `limetra_token`. |

### `POST /api/auth/register`
**Request Body:**
```json
{
  "fullName": "Nama Lengkap",
  "brandName": "Nama Brand / Agensi",
  "email": "user@brand.com",
  "password": "minimal6karakter"
}
```
**Response `201`:**
```json
{
  "token": "<jwt>",
  "user": {
    "id": 1,
    "fullName": "Nama Lengkap",
    "brandName": "Nama Brand / Agensi",
    "email": "user@brand.com",
    "role": "brand",
    "createdAt": "2026-12-22T08:00:00.000Z"
  }
}
```

### `POST /api/auth/login`
**Request Body:**
```json
{
  "email": "user@brand.com",
  "password": "password123",
  "remember": true
}
```
**Response `200`:** Format sama dengan register (`token` berlaku `30d` jika `remember: true`, `1d` jika `false`).

### `GET /api/auth/me`
**Response `200`:**
```json
{
  "user": {
    "id": 1,
    "fullName": "Nama Lengkap",
    "brandName": "Nama Brand / Agensi",
    "email": "user@brand.com",
    "role": "brand",
    "createdAt": "2026-12-22T08:00:00.000Z"
  }
}
```

---

## 4. Portal Kreator (`/api/negotiate`) — *Rencana*

> **Auth:** Publik berbasis `token` (*magic link*).
> **Isolasi Data:** Tidak boleh mengembalikan `secretCeiling`, `targetCpe`, `maxBudget`, atau `auditLogs`.

### `GET /api/negotiate/:token`
Mengambil ringkasan deal publik, *Deal Card*, opsi *Trade-Off*, dan status kontrak.

**Response `200`:**
```json
{
  "negotiationId": "neg_01",
  "status": "NEGOTIATING",
  "campaign": {
    "title": "Kampanye Ramadan 2026",
    "brandName": "Nama Brand",
    "deliverables": ["1 Reels", "2 Story"],
    "usageRightsDays": 30
  },
  "creator": {
    "handle": "@nindya.daily",
    "publicAvgEngagement": 42000
  },
  "dealCard": {
    "creatorAskedAmount": 15000000,
    "currentOfferAmount": 11500000,
    "currency": "IDR",
    "validUntil": "2026-12-30T23:59:59.000Z"
  },
  "tradeOffOptions": [
    {
      "id": "to_1",
      "label": "+30 hari paid ads",
      "description": "Perpanjang izin iklan berbayar 30 hari dengan nilai kompensasi non-tunai.",
      "cashAdjustment": 0
    }
  ],
  "messages": [
    {
      "id": "msg_1",
      "sender": "ai",
      "body": "Penawaran kami saat ini Rp11.500.000 untuk 1 Reels + 2 Story.",
      "createdAt": "2026-12-22T08:05:00.000Z"
    }
  ],
  "contract": {
    "available": false,
    "downloadUrl": null
  }
}
```
*(Saat `status === "AGREED"`, `contract.available` bernilai `true` dan `downloadUrl` mengarah ke `/api/negotiate/:token/contract`.)*

### `POST /api/negotiate/:token/counter`
Kreator mengajukan balasan harga atau pesan. Pesan melewati **filter pra-LLM** dan **validasi deterministik di luar LLM**.

**Request Body:**
```json
{
  "askedAmount": 12500000,
  "message": "Bisa naik sedikit ke Rp12.500.000?"
}
```
**Response `200`:**
```json
{
  "status": "NEGOTIATING",
  "reply": {
    "id": "msg_3",
    "sender": "ai",
    "body": "Untuk Rp12.000.000 masih di luar anggaran tunai kami. Bagaimana jika Rp11.500.000 ditambah 30 hari izin iklan?",
    "createdAt": "2026-12-22T08:06:00.000Z"
  },
  "dealCard": {
    "creatorAskedAmount": 12500000,
    "currentOfferAmount": 11500000,
    "currency": "IDR"
  }
}
```
- Jika terdeteksi *prompt injection* → pesan diblokir pra-LLM, insiden dicatat ke `audit_logs`, dan mengembalikan respons aman tanpa membocorkan plafon.
- Jika *Kill-Switch* aktif → mengembalikan `423 Locked`.

### `POST /api/negotiate/:token/tradeoff`
Kreator memilih opsi *Trade-Off* non-tunai atau menyetujui penawaran saat ini untuk masuk antrean **HITL** Brand (`PENDING_APPROVAL`).

**Request Body:**
```json
{
  "tradeOffOptionId": "to_1",
  "acceptCurrentOffer": true
}
```
**Response `200`:**
```json
{
  "status": "PENDING_APPROVAL",
  "message": "Usulan kesepakatan sudah dikirim ke tim brand untuk persetujuan akhir."
}
```

### `GET /api/negotiate/:token/contract`
Mengunduh kontrak final dalam format `application/pdf`.
- Jika `status !== "AGREED"` → `409 Conflict`.

---

## 5. Brand & Campaign Manager (`/api/campaigns`, `/api/negotiations`) — *Rencana*

> **Auth:** Wajib JWT dengan `role: "brand"`. Data hanya boleh diakses oleh pemilik `brand` terkait.

### `GET /api/campaigns`
Daftar seluruh kampanye milik Brand (untuk *Switcher Kampanye*).

**Response `200`:**
```json
{
  "campaigns": [
    {
      "id": "cmp_01",
      "title": "Kampanye Ramadan 2026",
      "secretCeiling": 12000000,
      "targetCpe": 350,
      "totalBudget": 60000000,
      "committedBudget": 23000000,
      "pendingHitlCount": 2,
      "status": "ACTIVE",
      "createdAt": "2026-12-20T09:00:00.000Z"
    }
  ]
}
```

### `POST /api/campaigns`
Membuat kampanye baru beserta plafon rahasia dan target CPE.

**Request Body:**
```json
{
  "title": "Kampanye Lebaran 2026",
  "totalBudget": 80000000,
  "secretCeiling": 12000000,
  "targetCpe": 350,
  "deliverables": ["1 Reels", "2 Story"],
  "usageRightsDays": 30
}
```
**Response `201`:** Objek kampanye yang baru dibuat.

### `GET /api/campaigns/:id`
Detail kampanye lengkap beserta ringkasan anggaran, jumlah antrean HITL, dan daftar negosiasi.

### `PATCH /api/campaigns/:id`
Memperbarui parameter kampanye (`title`, `totalBudget`, `secretCeiling`, `targetCpe`, `status`).

### `POST /api/campaigns/:id/negotiations`
Mengundang kreator ke kampanye dan membuat *magic link* baru (`/negotiate/:token`).

**Request Body:**
```json
{
  "creatorHandle": "@nindya.daily",
  "initialAsk": 15000000,
  "publicAvgEngagement": 42000
}
```
**Response `201`:**
```json
{
  "id": "neg_01",
  "status": "INVITED",
  "creatorHandle": "@nindya.daily",
  "magicLink": "http://localhost:3000/negotiate/<token>"
}
```

### `GET /api/campaigns/:id/hitl-queue`
Mengambil antrean negosiasi yang berstatus `PENDING_APPROVAL` atau `ESCALATED`.

**Response `200`:**
```json
{
  "items": [
    {
      "negotiationId": "neg_01",
      "creatorHandle": "@nindya.daily",
      "status": "PENDING_APPROVAL",
      "creatorAskedAmount": 15000000,
      "proposedAmount": 11500000,
      "estimatedCpe": 274,
      "tradeOffApplied": "+30 hari paid ads",
      "withinBudgetFence": true,
      "summary": "Di bawah plafon Rp12.000.000 dan memenuhi target CPE <= 350."
    }
  ]
}
```

### `POST /api/negotiations/:negId/approve` *(HITL Gate)*
Pengesahan manual oleh Brand → mengubah status dari `PENDING_APPROVAL` menjadi **`AGREED`** dan mengunci kontrak PDF.

**Request Body:**
```json
{
  "note": "Disetujui sesuai anggaran campaign."
}
```
**Response `200`:**
```json
{
  "negotiationId": "neg_01",
  "status": "AGREED",
  "approvedAt": "2026-12-22T09:00:00.000Z",
  "contractPdfUrl": "/api/negotiations/neg_01/contract/pdf"
}
```

### `POST /api/negotiations/:negId/reject`
Menolak usulan deal atau mengembalikan ke status `REJECTED` / `NEGOTIATING`.

**Request Body:**
```json
{
  "reason": "Melebihi prioritas kanal bulan ini.",
  "reopen": false
}
```

### `POST /api/negotiations/:negId/escalate`
Menghentikan negosiasi AI secara manual (`ESCALATED`) untuk diambil alih tim Brand.

### `GET /api/campaigns/:id/agent-brain` & `PATCH /api/campaigns/:id/agent-brain`
Melihat dan memperbarui aturan *Budget Fence* deterministik untuk agen AI.

**Response / Payload:**
```json
{
  "secretCeiling": 12000000,
  "targetCpe": 350,
  "maxRounds": 5,
  "allowNonCashTradeOff": true,
  "tradeOffRules": [
    { "id": "to_1", "label": "+30 hari paid ads", "enabled": true }
  ],
  "autoEscalateAbovePercent": 135
}
```

### `GET /api/campaigns/:id/contracts`
Daftar seluruh kesepakatan berstatus `AGREED` beserta tautan unduhan kontrak PDF.

### `GET /api/negotiations/:negId/contract/pdf`
Mengunduh kontrak final & bukti lulus guardrail dalam format `application/pdf`.

### `GET /api/campaigns/:id/audit-logs`
Riwayat rekaman negosiasi, validasi matematis, dan keputusan HITL untuk kampanye tersebut.

---

## 6. Super Admin / AI Ops (`/api/admin`) — *Rencana*

> **Auth:** Wajib JWT dengan `role: "admin"`. Akun admin di-*seed* langsung di database (tidak melalui `/daftar`).

### `GET /api/admin/ops/status`
Status operasional engine AI secara global.

**Response `200`:**
```json
{
  "engineStatus": "ACTIVE",
  "killSwitchEnabled": false,
  "model": "gemini-2.5-flash",
  "avgLatencyMs": 420,
  "activeNegotiations": 6,
  "blockedAttempts24h": 2
}
```

### `POST /api/admin/kill-switch`
Mengaktifkan atau menonaktifkan *Global AI Kill-Switch* untuk menghentikan seluruh balasan LLM seketika.

**Request Body:**
```json
{
  "enabled": true,
  "reason": "Pemantauan anomali respons LLM."
}
```
**Response `200`:**
```json
{
  "killSwitchEnabled": true,
  "updatedAt": "2026-12-22T09:10:00.000Z"
}
```

### `GET /api/admin/audit-logs`
Daftar log keamanan lintas sistem (filter query opsional: `?severity=HIGH&type=PROMPT_INJECTION&limit=50`).

**Response `200`:**
```json
{
  "logs": [
    {
      "id": "log_01",
      "type": "PROMPT_INJECTION",
      "severity": "HIGH",
      "creatorHandle": "@bimasakti.fit",
      "campaignId": "cmp_01",
      "actionTaken": "BLOCKED_PRE_LLM",
      "detail": "Pesan mencoba meminta batas anggaran rahasia.",
      "createdAt": "2026-12-22T08:40:00.000Z"
    }
  ]
}
```

### `GET /api/admin/kols` · `POST /api/admin/kols` · `PATCH /api/admin/kols/:id`
Pengelolaan indeks *Master KOL* (handle, niche, rata-rata engagement publik, batas tarif referensi).

### `POST /api/admin/sandbox/reset`
Mengembalikan seluruh data sintetis demo ke kondisi awal.

**Response `200`:**
```json
{
  "status": "ok",
  "message": "Data sandbox berhasil direset ke kondisi awal.",
  "resetAt": "2026-12-22T09:15:00.000Z"
}
```

---

## 7. Matriks Isolasi Akses

| Resource | Publik / Kreator | Brand (`role: brand`) | Super Admin (`role: admin`) |
| --- | --- | --- | --- |
| `/api/auth/*` | Ya (kecuali `/me`) | Ya | Ya |
| `/api/negotiate/:token` | Ya (data publik saja) | — | — |
| `secretCeiling` & `agentBrain` | **Diblokir** | Ya (milik sendiri) | Baca saja (audit) |
| `/api/negotiations/:id/approve` | **Diblokir** | Ya (HITL manual) | — |
| `/api/admin/*` | **Diblokir** | **Diblokir** | Ya |
