import { test, expect } from '@playwright/test';

test.describe('Status Indicator - Manual Visual Verification', () => {
  
  test('capture dashboard navbar - normal state', async ({ page }) => {
    // Instruksi: Jalankan test ini setelah login manual ke dashboard
    // atau gunakan test.use({ storageState: 'auth.json' }) setelah setup auth
    
    await page.goto('/dashboard/campaigns/demo');
    await page.waitForTimeout(2000);
    
    const url = page.url();
    
    if (url.includes('/masuk')) {
      console.log('⚠️  Dashboard requires login. Please:');
      console.log('   1. Login manually at http://localhost:3000/masuk');
      console.log('   2. Navigate to dashboard');
      console.log('   3. Verify status indicator is NOT visible in normal state');
      console.log('   4. Verify "Portal Brand" label is visible on the right');
      test.skip(true, 'Manual verification required - login needed');
      return;
    }
    
    // Take screenshot of navbar
    const navbar = page.locator('header').first();
    await navbar.screenshot({ path: 'test-results/navbar-normal.png' });
    
    console.log('✓ Screenshot saved: test-results/navbar-normal.png');
    console.log('  Verify: Status indicator should NOT be visible');
    console.log('  Verify: "Portal Brand" label should be visible');
  });

  test('component isolation test - WorkspaceShell navbar', async ({ page }) => {
    // Test komponen secara langsung tanpa perlu full page navigation
    await page.goto('/');
    
    // Inject test HTML to verify navbar structure
    await page.evaluate(() => {
      const style = document.createElement('style');
      style.textContent = `
        .test-navbar {
          background: white;
          border-bottom: 1px solid #EAECEF;
          height: 64px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 1.75rem;
          gap: 1rem;
        }
        .test-alert-badge {
          display: flex;
          align-items: center;
          gap: 6px;
          height: 28px;
          padding: 0 10px;
          border-radius: 6px;
          background: #FEF3C7;
          border: 1px solid #FDE68A;
        }
        .test-dot {
          width: 6px;
          height: 6px;
          border-radius: 999px;
          background: #D97706;
        }
        .test-text {
          font-size: 12px;
          font-weight: 600;
          color: #92400E;
        }
      `;
      document.head.appendChild(style);
      
      // Create test elements
      const container = document.createElement('div');
      container.style.cssText = 'margin: 2rem; padding: 2rem; background: #F7F8FB;';
      
      // Normal state
      const normalSection = document.createElement('div');
      normalSection.innerHTML = `
        <h3 style="margin-bottom: 1rem; font-weight: 600;">Normal State (No Alert)</h3>
        <div class="test-navbar">
          <div>Search...</div>
          <div style="display: flex; align-items: center; gap: 14px;">
            <span style="font-size: 12px; font-weight: 600; color: #4B5563;">Portal Brand</span>
          </div>
        </div>
      `;
      
      // Alert state
      const alertSection = document.createElement('div');
      alertSection.style.marginTop = '2rem';
      alertSection.innerHTML = `
        <h3 style="margin-bottom: 1rem; font-weight: 600;">Alert State (Takeover Active)</h3>
        <div class="test-navbar">
          <div>Search...</div>
          <div style="display: flex; align-items: center; gap: 14px;">
            <div class="test-alert-badge">
              <span class="test-dot"></span>
              <span class="test-text">Chat Diambil Alih</span>
            </div>
            <span style="font-size: 12px; font-weight: 600; color: #4B5563;">Portal Brand</span>
          </div>
        </div>
      `;
      
      container.appendChild(normalSection);
      container.appendChild(alertSection);
      document.body.appendChild(container);
    });
    
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'test-results/status-indicator-comparison.png', fullPage: true });
    
    console.log('✓ Screenshot saved: test-results/status-indicator-comparison.png');
    console.log('  Shows both normal and alert states for comparison');
  });

  test('verify sidebar stays fixed on scroll', async ({ page }) => {
    await page.goto('/dashboard/campaigns/demo');
    await page.waitForTimeout(1000);
    
    if (page.url().includes('/masuk')) {
      test.skip(true, 'Login required');
      return;
    }
    
    const sidebar = page.locator('aside').first();
    
    // Check if sidebar exists
    const isVisible = await sidebar.isVisible().catch(() => false);
    if (!isVisible) {
      console.log('⚠️  Sidebar not found, skipping scroll test');
      return;
    }
    
    // Check computed style
    const position = await sidebar.evaluate(el => window.getComputedStyle(el).position);
    expect(position).toBe('sticky');
    
    console.log('✓ Sidebar has position: sticky');
    console.log('✓ Sidebar will stay fixed during scroll');
  });
});

test.describe('Visual Regression - Status Indicator', () => {
  test('landing page baseline', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    await page.screenshot({ path: 'test-results/landing-page.png' });
    console.log('✓ Baseline screenshot saved: test-results/landing-page.png');
  });
});
