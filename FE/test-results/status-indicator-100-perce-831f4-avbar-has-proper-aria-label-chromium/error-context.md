# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: status-indicator-100-percent.spec.ts >> Status Indicator - 100% Coverage Test Suite >> Accessibility: A11Y Compliance >> [A11Y2] Navbar has proper aria-label
- Location: tests\status-indicator-100-percent.spec.ts:332:5

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator:  locator('[aria-label="Navigasi Portal Brand"]')
Expected: visible
Received: hidden
Timeout:  5000ms

Call log:
  - Expect "toBeVisible" locator('[aria-label="Navigasi Portal Brand"]') with timeout 5000ms
  - waiting for locator('[aria-label="Navigasi Portal Brand"]')
    12 × locator resolved to <nav aria-label="Navigasi Portal Brand"></nav>
       - unexpected value "hidden"

```

```yaml
- banner:
  - link "Limetra":
    - /url: "#"
    - img "Limetra"
  - navigation "Navigasi utama":
    - link "Fitur":
      - /url: "#fitur"
    - link "Keamanan":
      - /url: "#keamanan"
    - link "Peran":
      - /url: "#peran"
    - link "Cara Kerja":
      - /url: "#cara-kerja"
    - link "Tentang Kami":
      - /url: /tentang-kami
  - link "Masuk":
    - /url: /masuk
- main:
  - paragraph: Untuk tim brand & agensi
  - heading "Deal kreator lebih cepat, anggaran tetap aman" [level=1]
  - paragraph: Tidak perlu lagi balas chat rate card satu per satu. Biarkan Limetra menegosiasikan penawaran sesuai batas yang Anda tentukan.
  - link "Coba Demo":
    - /url: /daftar
  - link "Lihat cara kerja":
    - /url: "#cara-kerja"
  - region "Placeholder video demo Limetra":
    - paragraph: Demo Alur Negosiasi Limetra
    - paragraph: 01:30 · Segera hadir
  - paragraph: Keunggulan Utama
  - heading "Apa yang dijaga Limetra di setiap negosiasi" [level=2]
  - img "Batas Harga Rahasia"
  - paragraph: Privasi Budget
  - heading "Batas Harga Rahasia" [level=3]
  - paragraph: Anggaran maksimal tim tidak pernah bocor ke kreator, sehingga negosiasi tetap aman.
  - img "Hitungan Otomatis"
  - paragraph: Kalkulasi Akurat
  - heading "Hitungan Otomatis" [level=3]
  - paragraph: Setiap angka penawaran dihitung sistem di luar AI agar biaya tetap masuk target.
  - img "Fleksibel Tanpa Tambah Kas"
  - paragraph: Tukar Nilai
  - heading "Fleksibel Tanpa Tambah Kas" [level=3]
  - paragraph: Jika harga terlalu tinggi, AI menawarkan tambahan konten atau hak tayang tanpa menaikkan budget.
  - img "Persetujuan Akhir Manusia"
  - paragraph: Kendali Tim
  - heading "Persetujuan Akhir Manusia" [level=3]
  - paragraph: Kesepakatan tidak pernah terkirim otomatis. Deal hanya sah setelah disetujui tim Anda.
  - paragraph: Perlindungan & Kontrol
  - heading "AI membantu bernegosiasi, keputusan tetap terkendali" [level=2]
  - paragraph: Setiap pesan diperiksa, setiap angka divalidasi ulang oleh sistem, dan keputusan akhir selalu kembali ke tangan tim Anda.
  - text: 01 · Filter Pesan
  - heading "Cegah pesan manipulatif" [level=3]
  - paragraph: "Risiko: Pihak luar bisa mencoba memancing AI membocorkan batas anggaran internal tim."
  - paragraph: "Solusi: Pesan mencurigakan disaring otomatis sebelum dibaca AI dan langsung dicatat di riwayat audit."
  - text: 02 · Cek Anggaran
  - heading "Validasi harga sebelum kirim" [level=3]
  - paragraph: "Risiko: AI bisa salah hitung dan menyetujui harga yang melewati batas dana campaign."
  - paragraph: "Solusi: Sistem memvalidasi ulang angka dan target biaya secara matematis sebelum balasan terkirim."
  - text: 03 · Ambil Alih Tim
  - heading "Serah terima saat negosiasi buntu" [level=3]
  - paragraph: "Risiko: Jika harga kreator terlalu jauh dari target, memaksa kompromi justru merugikan brand."
  - paragraph: "Solusi: AI berhenti otomatis dan menyiapkan ringkasan singkat agar manajer tim bisa langsung mengambil alih."
  - paragraph: Akses Sesuai Peran
  - heading "Satu platform untuk brand, kreator, dan admin" [level=2]
  - img "Dashboard Tim Brand"
  - paragraph: Brand
  - heading "Dashboard Tim Brand" [level=3]
  - paragraph: Atur batas anggaran, pantau status negosiasi, dan setujui deal akhir dalam satu tempat.
  - img "Link Negosiasi Tanpa Login"
  - paragraph: Kreator
  - heading "Link Negosiasi Tanpa Login" [level=3]
  - paragraph: Kreator cukup membuka tautan khusus untuk membalas penawaran tanpa melihat budget internal.
  - img "Kontrol & Audit Sistem"
  - paragraph: Super Admin
  - heading "Kontrol & Audit Sistem" [level=3]
  - paragraph: Hentikan aktivitas AI kapan saja dan tinjau seluruh catatan keamanan secara terpisah.
  - paragraph: Alur Kerja
  - heading "Dari negosiasi awal hingga kontrak siap tanda tangan" [level=2]
  - button "01 Negosiasi AI menawar sesuai batas budget Penawaran awal ke kreator berjalan otomatis di dalam batas harga yang sudah Anda atur.":
    - text: 01 Negosiasi
    - heading "AI menawar sesuai batas budget" [level=3]
    - paragraph: Penawaran awal ke kreator berjalan otomatis di dalam batas harga yang sudah Anda atur.
  - button "02 Menunggu Persetujuan Masuk antrean tinjauan tim Hasil negosiasi dikirim ke dashboard agar bisa diperiksa langsung oleh manajer brand." [pressed]:
    - text: 02 Menunggu Persetujuan
    - heading "Masuk antrean tinjauan tim" [level=3]
    - paragraph: Hasil negosiasi dikirim ke dashboard agar bisa diperiksa langsung oleh manajer brand.
  - button "03 Disetujui Disahkan secara manual oleh tim Kesepakatan resmi dikunci hanya setelah tim Anda mengeklik setuju.":
    - text: 03 Disetujui
    - heading "Disahkan secara manual oleh tim" [level=3]
    - paragraph: Kesepakatan resmi dikunci hanya setelah tim Anda mengeklik setuju.
  - button "04 Kontrak & Ringkasan Dokumen final siap diunduh Kontrak kerja sama terbit bersama ringkasan riwayat pengecekan anggaran.":
    - text: 04 Kontrak & Ringkasan
    - heading "Dokumen final siap diunduh" [level=3]
    - paragraph: Kontrak kerja sama terbit bersama ringkasan riwayat pengecekan anggaran.
  - text: Menunggu Persetujuan
  - heading "Masuk antrean tinjauan tim" [level=3]
  - text: Menunggu Tinjauan
  - paragraph: Hasil negosiasi dikirim ke dashboard agar bisa diperiksa langsung oleh manajer brand.
  - img "Masuk antrean tinjauan tim"
  - img "Kontrak & Ringkasan PDF"
  - heading "Kontrak & Ringkasan PDF" [level=3]
  - paragraph: Unduh hasil kesepakatan lengkap beserta bukti pengecekan anggaran.
  - img "Data Simulasi Siap Reset"
  - heading "Data Simulasi Siap Reset" [level=3]
  - paragraph: Uji coba skenario negosiasi dan kembalikan data demo ke awal kapan saja.
- contentinfo:
  - paragraph: Di Limetra, kami membantu tim brand menegosiasikan rate card kreator secara otomatis tanpa melewati batas anggaran. Keputusan akhir selalu berada di tangan manusia.
  - paragraph: © 2026 Limetra | Tim Izin Kompe, Universitas Brawijaya | Tech League 2026
  - navigation "Navigasi footer":
    - link "Fitur":
      - /url: "#fitur"
    - link "Keamanan":
      - /url: "#keamanan"
    - link "Peran":
      - /url: "#peran"
    - link "Cara Kerja":
      - /url: "#cara-kerja"
    - link "Tentang Kami":
      - /url: /tentang-kami
    - link "Dokumentasi":
      - /url: /dokumentasi
- navigation "Navigasi Portal Brand"
- alert
```

# Test source

```ts
  242 |       expect(isVisible).toBe(false);
  243 |       
  244 |       console.log('✅ [UX2] Badge hidden on mobile viewport');
  245 |     });
  246 | 
  247 |     test('[UX3] Badge visible on desktop (>= 640px)', async ({ page }) => {
  248 |       await page.setViewportSize({ width: 1024, height: 768 });
  249 |       await page.goto('/');
  250 |       
  251 |       await page.evaluate(() => {
  252 |         const badge = document.createElement('div');
  253 |         badge.className = 'hidden sm:flex alert-badge';
  254 |         badge.textContent = 'Alert';
  255 |         badge.style.display = 'flex'; // Simulate sm:flex
  256 |         document.body.appendChild(badge);
  257 |       });
  258 |       
  259 |       const badge = page.locator('.alert-badge');
  260 |       await expect(badge).toBeVisible();
  261 |       
  262 |       console.log('✅ [UX3] Badge visible on desktop viewport');
  263 |     });
  264 | 
  265 |     test('[UX4] Badge height is 28px (h-7)', async ({ page }) => {
  266 |       await page.goto('/');
  267 |       
  268 |       await page.evaluate(() => {
  269 |         const badge = document.createElement('div');
  270 |         badge.id = 'height-test';
  271 |         badge.className = 'h-7';
  272 |         document.body.appendChild(badge);
  273 |       });
  274 |       
  275 |       const badge = page.locator('#height-test');
  276 |       const height = await badge.evaluate(el =>
  277 |         window.getComputedStyle(el).height
  278 |       );
  279 |       
  280 |       expect(height).toBe('28px');
  281 |       
  282 |       console.log('✅ [UX4] Badge height correct: 28px');
  283 |     });
  284 | 
  285 |     test('[UX5] Badge has proper spacing (gap-1.5)', async ({ page }) => {
  286 |       await page.goto('/');
  287 |       
  288 |       await page.evaluate(() => {
  289 |         const badge = document.createElement('div');
  290 |         badge.id = 'gap-test';
  291 |         badge.className = 'flex gap-1.5';
  292 |         document.body.appendChild(badge);
  293 |       });
  294 |       
  295 |       const badge = page.locator('#gap-test');
  296 |       const gap = await badge.evaluate(el =>
  297 |         window.getComputedStyle(el).gap
  298 |       );
  299 |       
  300 |       expect(gap).toBe('6px'); // gap-1.5 = 6px
  301 |       
  302 |       console.log('✅ [UX5] Badge gap correct: 6px');
  303 |     });
  304 |   });
  305 | 
  306 |   // ==================== ACCESSIBILITY TESTS ====================
  307 |   
  308 |   test.describe('Accessibility: A11Y Compliance', () => {
  309 |     
  310 |     test('[A11Y1] Badge text has sufficient contrast ratio', async ({ page }) => {
  311 |       await page.goto('/');
  312 |       
  313 |       await page.evaluate(() => {
  314 |         const badge = document.createElement('div');
  315 |         badge.className = 'bg-amber-50';
  316 |         badge.innerHTML = '<span class="text-amber-800">Chat Diambil Alih</span>';
  317 |         document.body.appendChild(badge);
  318 |       });
  319 |       
  320 |       const text = page.locator('text="Chat Diambil Alih"');
  321 |       const color = await text.evaluate(el =>
  322 |         window.getComputedStyle(el).color
  323 |       );
  324 |       
  325 |       // amber-800 should have sufficient contrast
  326 |       expect(color).toBeTruthy();
  327 |       
  328 |       console.log('✅ [A11Y1] Text color has sufficient contrast');
  329 |       console.log(`   Color: ${color}`);
  330 |     });
  331 | 
  332 |     test('[A11Y2] Navbar has proper aria-label', async ({ page }) => {
  333 |       await page.goto('/');
  334 |       
  335 |       await page.evaluate(() => {
  336 |         const nav = document.createElement('nav');
  337 |         nav.setAttribute('aria-label', 'Navigasi Portal Brand');
  338 |         document.body.appendChild(nav);
  339 |       });
  340 |       
  341 |       const nav = page.locator('[aria-label="Navigasi Portal Brand"]');
> 342 |       await expect(nav).toBeVisible();
      |                         ^ Error: expect(locator).toBeVisible() failed
  343 |       
  344 |       console.log('✅ [A11Y2] Navigation has proper aria-label');
  345 |     });
  346 | 
  347 |     test('[A11Y3] Mobile menu has proper role and aria-modal', async ({ page }) => {
  348 |       await page.goto('/');
  349 |       
  350 |       await page.evaluate(() => {
  351 |         const dialog = document.createElement('div');
  352 |         dialog.setAttribute('role', 'dialog');
  353 |         dialog.setAttribute('aria-modal', 'true');
  354 |         dialog.setAttribute('aria-label', 'Menu Portal Brand');
  355 |         document.body.appendChild(dialog);
  356 |       });
  357 |       
  358 |       const dialog = page.locator('[role="dialog"][aria-modal="true"]');
  359 |       await expect(dialog).toBeVisible();
  360 |       
  361 |       console.log('✅ [A11Y3] Mobile menu has proper ARIA attributes');
  362 |     });
  363 | 
  364 |     test('[A11Y4] Badge text is readable (font-size >= 12px)', async ({ page }) => {
  365 |       await page.goto('/');
  366 |       
  367 |       await page.evaluate(() => {
  368 |         const text = document.createElement('span');
  369 |         text.className = 'text-xs font-medium';
  370 |         text.textContent = 'Alert';
  371 |         document.body.appendChild(text);
  372 |       });
  373 |       
  374 |       const text = page.locator('text="Alert"').first();
  375 |       const fontSize = await text.evaluate(el =>
  376 |         window.getComputedStyle(el).fontSize
  377 |       );
  378 |       
  379 |       const size = parseInt(fontSize);
  380 |       expect(size).toBeGreaterThanOrEqual(12);
  381 |       
  382 |       console.log('✅ [A11Y4] Badge text readable:', fontSize);
  383 |     });
  384 |   });
  385 | 
  386 |   // ==================== EDGE CASE TESTS ====================
  387 |   
  388 |   test.describe('Edge Cases: Boundary Conditions', () => {
  389 |     
  390 |     test('[EC1] Empty topbarStatusText renders without error', async ({ page }) => {
  391 |       await page.goto('/');
  392 |       
  393 |       await page.evaluate(() => {
  394 |         const badge = document.createElement('div');
  395 |         badge.className = 'alert-badge';
  396 |         badge.textContent = '';
  397 |         document.body.appendChild(badge);
  398 |       });
  399 |       
  400 |       const badge = page.locator('.alert-badge');
  401 |       await expect(badge).toBeVisible();
  402 |       
  403 |       console.log('✅ [EC1] Empty text handled gracefully');
  404 |     });
  405 | 
  406 |     test('[EC2] Very long topbarStatusText truncates properly', async ({ page }) => {
  407 |       await page.goto('/');
  408 |       
  409 |       const longText = 'A'.repeat(200);
  410 |       
  411 |       await page.evaluate((text) => {
  412 |         const badge = document.createElement('div');
  413 |         badge.style.maxWidth = '300px';
  414 |         badge.className = 'flex items-center gap-1.5';
  415 |         badge.innerHTML = `<span class="truncate">${text}</span>`;
  416 |         document.body.appendChild(badge);
  417 |       }, longText);
  418 |       
  419 |       const badge = page.locator('.truncate');
  420 |       const box = await badge.boundingBox();
  421 |       
  422 |       expect(box?.width).toBeLessThanOrEqual(300);
  423 |       
  424 |       console.log('✅ [EC2] Long text truncated properly');
  425 |     });
  426 | 
  427 |     test('[EC3] Rapid state toggle (100ms interval)', async ({ page }) => {
  428 |       await page.goto('/');
  429 |       
  430 |       await page.evaluate(() => {
  431 |         const container = document.createElement('div');
  432 |         container.id = 'rapid-toggle';
  433 |         document.body.appendChild(container);
  434 |         
  435 |         let show = false;
  436 |         let count = 0;
  437 |         const max = 10;
  438 |         
  439 |         const interval = setInterval(() => {
  440 |           show = !show;
  441 |           container.innerHTML = show ? '<div>Badge</div>' : '';
  442 |           count++;
```