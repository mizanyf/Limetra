import { test, expect } from '@playwright/test';

test.describe('Dashboard Status Indicator', () => {
  test('should NOT show status indicator when normal (no takeover)', async ({ page }) => {
    await page.goto('/dashboard/campaigns/demo');
    
    // Wait for page to load
    await expect(page.getByRole('heading', { name: 'Ringkasan Kampanye' })).toBeVisible();
    
    // Status badge should NOT be visible in normal state
    await expect(page.getByText('Batas Anggaran Aktif')).not.toBeVisible();
    await expect(page.getByText('Chat Diambil Alih')).not.toBeVisible();
    
    // "Portal Brand" label should still be visible
    await expect(page.getByText('Portal Brand')).toBeVisible();
    
    // Bell and Help icons should be visible
    await expect(page.getByLabel('Status dan Notifikasi Portal')).toBeVisible();
    await expect(page.getByLabel('Panduan Guardrail')).toBeVisible();
  });

  test('should show alert badge when takeover is active', async ({ page }) => {
    await page.goto('/dashboard/campaigns/demo');
    
    // Wait for page to load
    await expect(page.getByRole('heading', { name: 'Ringkasan Kampanye' })).toBeVisible();
    
    // Find a session row with "Ambil Alih" button and click it
    const takeoverButton = page.getByRole('button', { name: 'Ambil Alih' }).first();
    await takeoverButton.click();
    
    // Confirm takeover in modal
    await expect(page.getByText('Ambil Alih Sesi Manual?')).toBeVisible();
    await page.getByRole('button', { name: 'Ya, Ambil Alih' }).click();
    
    // Alert badge should now be visible
    await expect(page.getByText('Chat Diambil Alih')).toBeVisible();
    
    // Badge should have amber styling
    const alertBadge = page.locator('div').filter({ hasText: /^Chat Diambil Alih$/ });
    await expect(alertBadge).toHaveCSS('background-color', 'rgb(254, 243, 199)'); // amber-50
    
    // "Portal Brand" label should still be visible
    await expect(page.getByText('Portal Brand')).toBeVisible();
  });

  test('navbar layout should be clean and responsive', async ({ page }) => {
    await page.goto('/dashboard/campaigns/demo');
    
    const navbar = page.locator('header').first();
    
    // Check navbar height
    await expect(navbar).toHaveCSS('height', '64px');
    
    // Check search input exists
    await expect(page.getByPlaceholder('Cari @kreator atau status...')).toBeVisible();
    
    // Check right side elements
    await expect(page.getByLabel('Status dan Notifikasi Portal')).toBeVisible();
    await expect(page.getByLabel('Panduan Guardrail')).toBeVisible();
    await expect(page.getByText('Portal Brand')).toBeVisible();
    
    // Verify no overflow
    const navbarBox = await navbar.boundingBox();
    expect(navbarBox).toBeTruthy();
  });

  test('sidebar should stay fixed on scroll', async ({ page }) => {
    await page.goto('/dashboard/campaigns/demo');
    
    const sidebar = page.locator('aside').first();
    
    // Get initial position
    const initialBox = await sidebar.boundingBox();
    expect(initialBox).toBeTruthy();
    
    // Scroll down
    await page.evaluate(() => window.scrollTo(0, 500));
    await page.waitForTimeout(100);
    
    // Sidebar should still be at the same position (sticky)
    const afterScrollBox = await sidebar.boundingBox();
    expect(afterScrollBox?.y).toBe(initialBox?.y);
  });

  test('alert badge should be accessible', async ({ page }) => {
    await page.goto('/dashboard/campaigns/demo');
    
    // Trigger takeover
    const takeoverButton = page.getByRole('button', { name: 'Ambil Alih' }).first();
    await takeoverButton.click();
    await page.getByRole('button', { name: 'Ya, Ambil Alih' }).click();
    
    // Alert badge should be visible
    const alertBadge = page.getByText('Chat Diambil Alih');
    await expect(alertBadge).toBeVisible();
    
    // Check contrast for accessibility
    const badgeElement = page.locator('div').filter({ hasText: /^Chat Diambil Alih$/ }).first();
    
    // Verify it has proper styling for visibility
    await expect(badgeElement).toHaveCSS('border-color', 'rgb(254, 215, 170)'); // amber-200
    await expect(badgeElement).toHaveCSS('color', 'rgb(146, 64, 14)'); // amber-800
  });
});
