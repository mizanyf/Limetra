## Ringkasan Perubahan

Jelaskan secara singkat apa yang diubah dan mengapa:
- 

## Jenis Perubahan

- [ ] `feat:` Fitur baru
- [ ] `fix:` Perbaikan bug
- [ ] `docs:` Pembaruan dokumentasi
- [ ] `refactor:` Refactor tanpa mengubah perilaku

## Checklist Wajib Sebelum Merge

### Build & Test
- [ ] `cd BE && npm test` lulus seluruhnya
- [ ] `cd BE && npm run build` (`tsc`) lulus tanpa error
- [ ] `cd FE && npm run build` (`next build`) lulus tanpa error

### Keamanan & Secrets
- [ ] Tidak ada `BE/.env`, `FE/.env.local`, API key, atau kredensial asli yang ter-commit
- [ ] Jika ada env var baru, `BE/.env.example` / `FE/.env.local.example` dan `CONTRIBUTING.md` sudah diperbarui

### Kepatuhan Aturan `AGENTS.md`
- [ ] `FE/src/app/error.tsx` tidak merender `<html>`/`<body>` bersarang dan memakai `FE/src/components/ErrorView.tsx`
- [ ] Tidak ada React Hooks (`useState`/`useEffect`) yang dipanggil setelah `early return`
- [ ] Query & mutasi kepemilikan data Brand memverifikasi `user_id` (anti-IDOR) dan tidak membocorkan `secret_ceiling` ke endpoint publik kreator
- [ ] Transisi status negosiasi memakai transaksi DB (`BEGIN/COMMIT/ROLLBACK` + `FOR UPDATE`) tanpa menahan lock selama panggilan HTTP eksternal

### UI & Error State
- [ ] Halaman/komponen baru memiliki `loading state`, `error state` (saat API gagal/500), dan `empty state`
- [ ] Tampilan responsif di desktop & mobile dan konsisten dengan tema Limetra
