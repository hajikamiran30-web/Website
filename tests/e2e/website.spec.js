const { test, expect } = require('@playwright/test');

test.describe('WebsitePilot homepage', () => {
  test('loads the homepage with core sections and no horizontal overflow', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./');
    await expect(page).toHaveTitle(/WebsitePilot/i);
    await expect(page.getByRole('heading', { name: /Dein Unternehmen/i }).first()).toBeVisible();
    await expect(page.locator('#branchen')).toBeAttached();
    await expect(page.locator('#leistungen')).toBeAttached();
    await expect(page.locator('#ablauf')).toBeAttached();
    await expect(page.locator('#preise')).toBeAttached();
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth
    }));
    expect(dimensions.content, 'page should not overflow horizontally').toBeLessThanOrEqual(dimensions.viewport + 4);
  });

  test('mobile navigation opens and closes accessibly', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'mobile-only interaction');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./');
    const toggle = page.locator('.menu-toggle');
    const nav = page.locator('#primary-nav');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(nav).toHaveClass(/open/);
    await nav.getByRole('link', { name: /Leistungen/i }).click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(nav).not.toHaveClass(/open/);
  });

  test('theme switch updates its accessible state', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./');
    const toggle = page.locator('[data-theme-switch]');
    await expect(toggle).toBeVisible();
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'blue');
  });

  test('industry selection links to the matching generator template', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./');
    const industry = page.locator('#hero-industry');
    await expect(industry).toBeVisible();
    await industry.selectOption('restaurant');
    const href = await page.locator('#hero-start').getAttribute('href');
    expect(href).toContain('industry=restaurant');
    await page.goto(new URL(href, page.url()).toString());
    await expect(page).toHaveURL(/generator\.html\?industry=restaurant/);
    await expect(page.locator('#industry')).toHaveValue('restaurant');
  });
});

test.describe('Website generator', () => {
  test('renders a live preview and updates it when form data changes', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./generator.html?industry=immobilien');
    await expect(page.locator('#industry')).toHaveValue('immobilien');
    const preview = page.locator('#preview');
    await expect(preview).toHaveAttribute('title', /Live-Vorschau/);
    await expect.poll(async () => preview.evaluate(el => el.srcdoc.length)).toBeGreaterThan(1000);
    const before = await preview.evaluate(el => el.srcdoc);
    await page.locator('#business').fill('Test Architektur GmbH');
    await expect.poll(async () => preview.evaluate(el => el.srcdoc)).not.toBe(before);
    await expect.poll(async () => preview.evaluate(el => el.srcdoc.includes('Test Architektur GmbH'))).toBe(true);
  });

  test('switches preview viewport and keeps accessible button state', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./generator.html');
    await page.locator('#mobile').click();
    await expect(page.locator('#mobile')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#desktop')).toHaveAttribute('aria-pressed', 'false');
    await page.locator('#desktop').click();
    await expect(page.locator('#desktop')).toHaveAttribute('aria-pressed', 'true');
  });

  test('download control creates a local HTML file', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./generator.html');
    const download = page.waitForEvent('download');
    await page.locator('#download').click();
    const file = await download;
    expect(file.suggestedFilename()).toBe('website-vorschau.html');
  });

  test('generator fields have programmatic labels and no horizontal overflow', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./generator.html');
    for (const id of ['business', 'industry', 'city', 'tagline', 'services', 'style']) {
      await expect(page.locator(`label[for="${id}"]`), `label missing for #${id}`).toBeAttached();
    }
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth
    }));
    expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport + 4);
  });
});
