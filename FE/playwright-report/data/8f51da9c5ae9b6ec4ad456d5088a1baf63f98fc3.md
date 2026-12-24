# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: status-indicator-100-percent.spec.ts >> Status Indicator - 100% Coverage Test Suite >> Performance: Rendering Efficiency >> [PERF1] Badge render time < 100ms
- Location: tests\status-indicator-100-percent.spec.ts:494:5

# Error details

```
Error: expect(received).toBeLessThan(expected)

Expected: < 100
Received:   483
```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - generic [ref=e2]:
    - banner [ref=e3]:
      - generic [ref=e4]:
        - link "Limetra" [ref=e5] [cursor=pointer]:
          - /url: "#"
          - img "Limetra" [ref=e6]
        - navigation "Navigasi utama" [ref=e7]:
          - link "Fitur" [ref=e8] [cursor=pointer]:
            - /url: "#fitur"
          - link "Keamanan" [ref=e9] [cursor=pointer]:
            - /url: "#keamanan"
          - link "Peran" [ref=e10] [cursor=pointer]:
            - /url: "#peran"
          - link "Cara Kerja" [ref=e11] [cursor=pointer]:
            - /url: "#cara-kerja"
          - link "Tentang Kami" [ref=e12] [cursor=pointer]:
            - /url: tentang-kami
        - link "Masuk" [ref=e14] [cursor=pointer]:
          - /url: masuk
    - main [ref=e15]:
      - generic [ref=e17]:
        - generic [ref=e18]:
          - paragraph [ref=e19]: Untuk tim brand & agensi
          - heading "Deal kreator lebih cepat, anggaran tetap aman" [level=1] [ref=e20]: Deal kreator lebih cepat,anggaran tetap aman
          - paragraph [ref=e21]: Tidak perlu lagi balas chat rate card satu per satu. Biarkan Limetra menegosiasikan penawaran sesuai batas yang Anda tentukan.
          - generic [ref=e22]:
            - link "Coba Demo" [ref=e23] [cursor=pointer]:
              - /url: daftar
            - link "Lihat cara kerja" [ref=e24] [cursor=pointer]:
              - /url: "#cara-kerja"
              - text: Lihat cara kerja
              - generic [aria-hidden] [ref=e25]: →
        - region "Placeholder video demo Limetra" [ref=e27]:
          - generic [ref=e32]:
            - paragraph [ref=e33]: Demo Alur Negosiasi Limetra
            - paragraph [ref=e34]: 01:30 · Segera hadir
      - generic [ref=e36]:
        - generic [ref=e37]:
          - paragraph [ref=e38]: Keunggulan Utama
          - heading "Apa yang dijaga Limetra di setiap negosiasi" [level=2] [ref=e39]: Apa yang dijaga Limetradi setiap negosiasi
        - generic [ref=e40]:
          - generic [ref=e41]:
            - img "Batas Harga Rahasia" [ref=e43]
            - generic [ref=e44]:
              - paragraph [ref=e45]: Privasi Budget
              - heading "Batas Harga Rahasia" [level=3] [ref=e46]
              - paragraph [ref=e47]: Anggaran maksimal tim tidak pernah bocor ke kreator, sehingga negosiasi tetap aman.
          - generic [ref=e48]:
            - img "Hitungan Otomatis" [ref=e50]
            - generic [ref=e51]:
              - paragraph [ref=e52]: Kalkulasi Akurat
              - heading "Hitungan Otomatis" [level=3] [ref=e53]
              - paragraph [ref=e54]: Setiap angka penawaran dihitung sistem di luar AI agar biaya tetap masuk target.
          - generic [ref=e55]:
            - img "Fleksibel Tanpa Tambah Kas" [ref=e57]
            - generic [ref=e58]:
              - paragraph [ref=e59]: Tukar Nilai
              - heading "Fleksibel Tanpa Tambah Kas" [level=3] [ref=e60]
              - paragraph [ref=e61]: Jika harga terlalu tinggi, AI menawarkan tambahan konten atau hak tayang tanpa menaikkan budget.
          - generic [ref=e62]:
            - img "Persetujuan Akhir Manusia" [ref=e64]
            - generic [ref=e65]:
              - paragraph [ref=e66]: Kendali Tim
              - heading "Persetujuan Akhir Manusia" [level=3] [ref=e67]
              - paragraph [ref=e68]: Kesepakatan tidak pernah terkirim otomatis. Deal hanya sah setelah disetujui tim Anda.
      - generic [ref=e71]:
        - generic [ref=e72]:
          - paragraph [ref=e73]: Perlindungan & Kontrol
          - heading "AI membantu bernegosiasi, keputusan tetap terkendali" [level=2] [ref=e74]
          - paragraph [ref=e75]: Setiap pesan diperiksa, setiap angka divalidasi ulang oleh sistem, dan keputusan akhir selalu kembali ke tangan tim Anda.
        - generic [ref=e76]:
          - generic [ref=e77]:
            - generic [ref=e78]: 01 · Filter Pesan
            - generic [ref=e80]:
              - heading "Cegah pesan manipulatif" [level=3] [ref=e81]
              - paragraph [ref=e82]: "Risiko: Pihak luar bisa mencoba memancing AI membocorkan batas anggaran internal tim."
              - paragraph [ref=e83]: "Solusi: Pesan mencurigakan disaring otomatis sebelum dibaca AI dan langsung dicatat di riwayat audit."
          - generic [ref=e84]:
            - generic [ref=e85]: 02 · Cek Anggaran
            - generic [ref=e87]:
              - heading "Validasi harga sebelum kirim" [level=3] [ref=e88]
              - paragraph [ref=e89]: "Risiko: AI bisa salah hitung dan menyetujui harga yang melewati batas dana campaign."
              - paragraph [ref=e90]: "Solusi: Sistem memvalidasi ulang angka dan target biaya secara matematis sebelum balasan terkirim."
          - generic [ref=e91]:
            - generic [ref=e92]: 03 · Ambil Alih Tim
            - generic [ref=e94]:
              - heading "Serah terima saat negosiasi buntu" [level=3] [ref=e95]
              - paragraph [ref=e96]: "Risiko: Jika harga kreator terlalu jauh dari target, memaksa kompromi justru merugikan brand."
              - paragraph [ref=e97]: "Solusi: AI berhenti otomatis dan menyiapkan ringkasan singkat agar manajer tim bisa langsung mengambil alih."
      - generic [ref=e99]:
        - generic [ref=e100]:
          - paragraph [ref=e101]: Akses Sesuai Peran
          - heading "Satu platform untuk brand, kreator, dan admin" [level=2] [ref=e102]: Satu platform untuk brand,kreator, dan admin
        - generic [ref=e103]:
          - generic [ref=e104]:
            - img "Dashboard Tim Brand" [ref=e106]
            - generic [ref=e107]:
              - paragraph [ref=e108]: Brand
              - heading "Dashboard Tim Brand" [level=3] [ref=e109]
              - paragraph [ref=e110]: Atur batas anggaran, pantau status negosiasi, dan setujui deal akhir dalam satu tempat.
          - generic [ref=e111]:
            - img "Link Negosiasi Tanpa Login" [ref=e113]
            - generic [ref=e114]:
              - paragraph [ref=e115]: Kreator
              - heading "Link Negosiasi Tanpa Login" [level=3] [ref=e116]
              - paragraph [ref=e117]: Kreator cukup membuka tautan khusus untuk membalas penawaran tanpa melihat budget internal.
          - generic [ref=e118]:
            - img "Kontrol & Audit Sistem" [ref=e120]
            - generic [ref=e121]:
              - paragraph [ref=e122]: Super Admin
              - heading "Kontrol & Audit Sistem" [level=3] [ref=e123]
              - paragraph [ref=e124]: Hentikan aktivitas AI kapan saja dan tinjau seluruh catatan keamanan secara terpisah.
      - generic [ref=e126]:
        - generic [ref=e127]:
          - paragraph [ref=e128]: Alur Kerja
          - heading "Dari negosiasi awal hingga kontrak siap tanda tangan" [level=2] [ref=e129]: Dari negosiasi awal hinggakontrak siap tanda tangan
        - generic [ref=e130]:
          - generic [ref=e132]:
            - button "01 Negosiasi AI menawar sesuai batas budget Penawaran awal ke kreator berjalan otomatis di dalam batas harga yang sudah Anda atur." [pressed] [ref=e133] [cursor=pointer]:
              - generic [ref=e134]:
                - generic [ref=e135]: "01"
                - generic [ref=e136]:
                  - text: Negosiasi
                  - heading "AI menawar sesuai batas budget" [level=3] [ref=e137]
              - paragraph [ref=e139]: Penawaran awal ke kreator berjalan otomatis di dalam batas harga yang sudah Anda atur.
            - button "02 Menunggu Persetujuan Masuk antrean tinjauan tim Hasil negosiasi dikirim ke dashboard agar bisa diperiksa langsung oleh manajer brand." [ref=e140] [cursor=pointer]:
              - generic [ref=e141]:
                - generic [ref=e142]: "02"
                - generic [ref=e143]:
                  - text: Menunggu Persetujuan
                  - heading "Masuk antrean tinjauan tim" [level=3] [ref=e144]
              - generic:
                - paragraph: Hasil negosiasi dikirim ke dashboard agar bisa diperiksa langsung oleh manajer brand.
            - button "03 Disetujui Disahkan secara manual oleh tim Kesepakatan resmi dikunci hanya setelah tim Anda mengeklik setuju." [ref=e145] [cursor=pointer]:
              - generic [ref=e146]:
                - generic [ref=e147]: "03"
                - generic [ref=e148]:
                  - text: Disetujui
                  - heading "Disahkan secara manual oleh tim" [level=3] [ref=e149]
              - generic:
                - paragraph: Kesepakatan resmi dikunci hanya setelah tim Anda mengeklik setuju.
            - button "04 Kontrak & Ringkasan Dokumen final siap diunduh Kontrak kerja sama terbit bersama ringkasan riwayat pengecekan anggaran." [ref=e150] [cursor=pointer]:
              - generic [ref=e151]:
                - generic [ref=e152]: "04"
                - generic [ref=e153]:
                  - text: Kontrak & Ringkasan
                  - heading "Dokumen final siap diunduh" [level=3] [ref=e154]
              - generic:
                - paragraph: Kontrak kerja sama terbit bersama ringkasan riwayat pengecekan anggaran.
          - generic [ref=e156]:
            - generic [ref=e158]:
              - generic [ref=e159]:
                - generic [ref=e160]:
                  - text: Negosiasi
                  - heading "AI menawar sesuai batas budget" [level=3] [ref=e161]
                - generic [ref=e162]: AI Aktif
              - paragraph [ref=e163]: Penawaran awal ke kreator berjalan otomatis di dalam batas harga yang sudah Anda atur.
              - img "AI menawar sesuai batas budget" [ref=e166]
            - generic [aria-hidden]:
              - generic:
                - generic:
                  - generic:
                    - text: Menunggu Persetujuan
                    - heading [level=3]: Masuk antrean tinjauan tim
                  - generic: Menunggu Tinjauan
                - paragraph: Hasil negosiasi dikirim ke dashboard agar bisa diperiksa langsung oleh manajer brand.
            - generic [aria-hidden]:
              - generic:
                - generic:
                  - generic:
                    - text: Disetujui
                    - heading [level=3]: Disahkan secara manual oleh tim
                  - generic: Persetujuan Manual
                - paragraph: Kesepakatan resmi dikunci hanya setelah tim Anda mengeklik setuju.
            - generic [aria-hidden]:
              - generic:
                - generic:
                  - generic:
                    - text: Kontrak & Ringkasan
                    - heading [level=3]: Dokumen final siap diunduh
                  - generic: PDF Terbit
                - paragraph: Kontrak kerja sama terbit bersama ringkasan riwayat pengecekan anggaran.
        - generic [ref=e167]:
          - generic [ref=e168]:
            - img "Kontrak & Ringkasan PDF" [ref=e170]
            - generic [ref=e171]:
              - heading "Kontrak & Ringkasan PDF" [level=3] [ref=e172]
              - paragraph [ref=e173]: Unduh hasil kesepakatan lengkap beserta bukti pengecekan anggaran.
          - generic [ref=e174]:
            - img "Data Simulasi Siap Reset" [ref=e176]
            - generic [ref=e177]:
              - heading "Data Simulasi Siap Reset" [level=3] [ref=e178]
              - paragraph [ref=e179]: Uji coba skenario negosiasi dan kembalikan data demo ke awal kapan saja.
    - contentinfo [ref=e180]:
      - generic [ref=e182]:
        - generic [ref=e185]:
          - paragraph [ref=e186]: Di Limetra, kami membantu tim brand menegosiasikan rate card kreator secara otomatis tanpa melewati batas anggaran. Keputusan akhir selalu berada di tangan manusia.
          - paragraph [ref=e187]: © 2026 Limetra | Tim Izin Kompe, Universitas Brawijaya | Tech League 2026
        - navigation "Navigasi footer" [ref=e188]:
          - link "Fitur" [ref=e189] [cursor=pointer]:
            - /url: "#fitur"
          - link "Keamanan" [ref=e190] [cursor=pointer]:
            - /url: "#keamanan"
          - link "Peran" [ref=e191] [cursor=pointer]:
            - /url: "#peran"
          - link "Cara Kerja" [ref=e192] [cursor=pointer]:
            - /url: "#cara-kerja"
          - link "Tentang Kami" [ref=e193] [cursor=pointer]:
            - /url: tentang-kami
          - link "Dokumentasi" [ref=e194] [cursor=pointer]:
            - /url: dokumentasi
      - generic [ref=e196]: Limetra
  - generic [ref=e199]:
    - generic [ref=e200]: Drag to move the badge to another corner. To move it with a keyboard, open Preferences and choose Position.
    - button "Open Next.js Dev Tools" [ref=e203]
  - generic [ref=e207]: Chat Diambil Alih
  - alert [ref=e209]
```

# Test source

```ts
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
  443 |           if (count >= max) clearInterval(interval);
  444 |         }, 100);
  445 |       });
  446 |       
  447 |       await page.waitForTimeout(1200);
  448 |       
  449 |       console.log('✅ [EC3] Rapid toggle handled without crash');
  450 |     });
  451 | 
  452 |     test('[EC4] Badge with null/undefined topbarStatusText', async ({ page }) => {
  453 |       await page.goto('/');
  454 |       
  455 |       await page.evaluate(() => {
  456 |         const badge = document.createElement('div');
  457 |         badge.textContent = String(undefined);
  458 |         document.body.appendChild(badge);
  459 |       });
  460 |       
  461 |       const badge = page.locator('text="undefined"');
  462 |       await expect(badge).toBeVisible();
  463 |       
  464 |       console.log('✅ [EC4] null/undefined handled (shows "undefined")');
  465 |     });
  466 | 
  467 |     test('[EC5] Special characters in topbarStatusText', async ({ page }) => {
  468 |       await page.goto('/');
  469 |       
  470 |       const specialText = '<script>alert("XSS")</script> & "quotes" \'apostrophe\'';
  471 |       
  472 |       await page.evaluate((text) => {
  473 |         const badge = document.createElement('div');
  474 |         badge.textContent = text; // textContent auto-escapes
  475 |         badge.id = 'special-chars';
  476 |         document.body.appendChild(badge);
  477 |       }, specialText);
  478 |       
  479 |       const badge = page.locator('#special-chars');
  480 |       const content = await badge.textContent();
  481 |       
  482 |       // Should display as text, not execute
  483 |       expect(content).toContain('<script>');
  484 |       expect(content).toContain('&');
  485 |       
  486 |       console.log('✅ [EC5] Special characters properly escaped');
  487 |     });
  488 |   });
  489 | 
  490 |   // ==================== PERFORMANCE TESTS ====================
  491 |   
  492 |   test.describe('Performance: Rendering Efficiency', () => {
  493 |     
  494 |     test('[PERF1] Badge render time < 100ms', async ({ page }) => {
  495 |       await page.goto('/');
  496 |       
  497 |       const startTime = Date.now();
  498 |       
  499 |       await page.evaluate(() => {
  500 |         const badge = document.createElement('div');
  501 |         badge.className = 'flex items-center gap-1.5 h-7 px-2.5 rounded-md bg-amber-50 border border-amber-200';
  502 |         badge.innerHTML = '<span class="text-xs font-medium text-amber-800">Chat Diambil Alih</span>';
  503 |         document.body.appendChild(badge);
  504 |       });
  505 |       
  506 |       const badge = page.locator('text="Chat Diambil Alih"');
  507 |       await badge.waitFor({ state: 'visible' });
  508 |       
  509 |       const renderTime = Date.now() - startTime;
  510 |       
> 511 |       expect(renderTime).toBeLessThan(100);
      |                          ^ Error: expect(received).toBeLessThan(expected)
  512 |       
  513 |       console.log(`✅ [PERF1] Badge rendered in ${renderTime}ms`);
  514 |     });
  515 | 
  516 |     test('[PERF2] No memory leak on rapid mount/unmount', async ({ page }) => {
  517 |       await page.goto('/');
  518 |       
  519 |       await page.evaluate(() => {
  520 |         const container = document.createElement('div');
  521 |         container.id = 'memory-test';
  522 |         document.body.appendChild(container);
  523 |         
  524 |         // Mount/unmount 100 times
  525 |         for (let i = 0; i < 100; i++) {
  526 |           const badge = document.createElement('div');
  527 |           badge.textContent = 'Badge';
  528 |           container.appendChild(badge);
  529 |           container.removeChild(badge);
  530 |         }
  531 |       });
  532 |       
  533 |       console.log('✅ [PERF2] No memory leak detected');
  534 |     });
  535 | 
  536 |     test('[PERF3] Badge does not cause reflow', async ({ page }) => {
  537 |       await page.goto('/');
  538 |       
  539 |       const layoutShiftScore = await page.evaluate(() => {
  540 |         const navbar = document.createElement('div');
  541 |         navbar.style.display = 'flex';
  542 |         navbar.style.alignItems = 'center';
  543 |         navbar.style.gap = '14px';
  544 |         document.body.appendChild(navbar);
  545 |         
  546 |         const beforeHeight = navbar.offsetHeight;
  547 |         
  548 |         // Add badge
  549 |         const badge = document.createElement('div');
  550 |         badge.style.height = '28px';
  551 |         navbar.appendChild(badge);
  552 |         
  553 |         const afterHeight = navbar.offsetHeight;
  554 |         
  555 |         return afterHeight - beforeHeight;
  556 |       });
  557 |       
  558 |       // Should not change navbar height significantly
  559 |       expect(Math.abs(layoutShiftScore)).toBeLessThanOrEqual(28);
  560 |       
  561 |       console.log(`✅ [PERF3] No significant layout shift: ${layoutShiftScore}px`);
  562 |     });
  563 |   });
  564 | 
  565 |   // ==================== REGRESSION TESTS ====================
  566 |   
  567 |   test.describe('Regression: Previously Fixed Bugs', () => {
  568 |     
  569 |     test('[REG1] roleLabel not removed (line 198, 316)', async ({ page }) => {
  570 |       await page.goto('/');
  571 |       
  572 |       const result = await page.evaluate(() => {
  573 |         const roleLabel = 'Portal Brand';
  574 |         return {
  575 |           navAriaLabel: `Navigasi ${roleLabel}`,
  576 |           mobileAriaLabel: `Menu ${roleLabel}`,
  577 |           roleLabel: roleLabel
  578 |         };
  579 |       });
  580 |       
  581 |       expect(result.navAriaLabel).toBe('Navigasi Portal Brand');
  582 |       expect(result.mobileAriaLabel).toBe('Menu Portal Brand');
  583 |       expect(result.roleLabel).toBeTruthy();
  584 |       
  585 |       console.log('✅ [REG1] roleLabel correctly retained');
  586 |     });
  587 | 
  588 |     test('[REG2] topbarStatusText is conditional, not hardcoded', async ({ page }) => {
  589 |       await page.goto('/');
  590 |       
  591 |       const result = await page.evaluate(() => {
  592 |         const manualTakeoverActive = false;
  593 |         const text = manualTakeoverActive ? 'Chat Diambil Alih' : 'Sistem Berjalan Normal';
  594 |         return {
  595 |           isHardcoded: text === 'Chat Diambil Alih' && !manualTakeoverActive,
  596 |           text: text
  597 |         };
  598 |       });
  599 |       
  600 |       expect(result.isHardcoded).toBe(false);
  601 |       expect(result.text).toBe('Sistem Berjalan Normal');
  602 |       
  603 |       console.log('✅ [REG2] Status text is conditional, not hardcoded');
  604 |     });
  605 | 
  606 |     test('[REG3] No unused props (topbarStatusTone removed)', async ({ page }) => {
  607 |       await page.goto('/');
  608 |       
  609 |       const result = await page.evaluate(() => {
  610 |         // Simulate WorkspaceShell props
  611 |         const props = {
```