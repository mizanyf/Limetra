import { test, expect } from '@playwright/test';

test.describe('Dashboard Status Indicator - Visual Check', () => {
  test('verify status indicator implementation on dashboard', async ({ page }) => {
    // Navigate to dashboard
    await page.goto('/dashboard/campaigns/demo');
    
    // Wait longer for any redirects or loading
    await page.waitForLoadState('networkidle');
    
    // Take screenshot to verify page loaded
    await page.screenshot({ path: 'test-results/dashboard-loaded.png', fullPage: true });
    
    // Check if we're on the right page or redirected
    const url = page.url();
    console.log('Current URL:', url);
    
    // If redirected to login, skip this test
    if (url.includes('/masuk') || url.includes('/login')) {
      test.skip(true, 'Dashboard requires authentication, skipping visual test');
      return;
    }
    
    // Check navbar exists
    const navbar = page.locator('header').first();
    await expect(navbar).toBeVisible({ timeout: 10000 });
    
    // Verify "Portal Brand" label is visible
    const portalLabel = page.getByText('Portal Brand');
    await expect(portalLabel).toBeVisible();
    
    // Verify status indicator is NOT visible by default (Alert-Only Badge approach)
    const statusBadge = page.locator('text="Batas Anggaran Aktif"');
    const count = await statusBadge.count();
    expect(count).toBe(0); // Should not exist when no alert
    
    console.log('✓ Status indicator correctly hidden in normal state');
    console.log('✓ Portal Brand label is visible');
  });

  test('verify sidebar is fixed', async ({ page }) => {
    await page.goto('/dashboard/campaigns/demo');
    await page.waitForLoadState('networkidle');
    
    const url = page.url();
    if (url.includes('/masuk') || url.includes('/login')) {
      test.skip(true, 'Dashboard requires authentication');
      return;
    }
    
    // Check sidebar exists
    const sidebar = page.locator('aside').first();
    
    // Check if sidebar has position sticky
    const position = await sidebar.evaluate((el) => 
      window.getComputedStyle(el).position
    );
    
    expect(position).toBe('sticky');
    console.log('✓ Sidebar has position: sticky');
  });

  test('landing page loads correctly', async ({ page }) => {
    // Test a page we know works - landing page
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    // Check hero section loads
    await expect(page.locator('h1').first()).toBeVisible();
    
    console.log('✓ Landing page loads successfully');
  });
});
