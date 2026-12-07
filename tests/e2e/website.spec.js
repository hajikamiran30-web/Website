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


  test('homepage has one clear primary heading and accessible navigation', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./');
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toContainText('Dein Unternehmen');
    await expect(page.locator('#primary-nav')).toHaveAttribute('aria-label', 'Hauptnavigation');
    const unnamedButtons = await page.locator('button').evaluateAll(buttons =>
      buttons.filter(button => !(button.innerText || '').trim() && !button.getAttribute('aria-label') && !button.getAttribute('title')).length
    );
    expect(unnamedButtons, 'every button should have an accessible name').toBe(0);
  });

  test('homepage remains usable across narrow, tablet and desktop widths', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./');
    for (const width of [320, 360, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const dimensions = await page.evaluate(() => {
        const offenders = [...document.querySelectorAll('body *')].map(el => {
          const rect = el.getBoundingClientRect();
          return { tag: el.tagName, id: el.id, className: typeof el.className === 'string' ? el.className.slice(0, 80) : '', left: Math.round(rect.left), right: Math.round(rect.right), width: Math.round(rect.width) };
        }).filter(item => item.right > innerWidth + 1 || item.left < -1).sort((a, b) => b.right - a.right).slice(0, 8);
        return { viewport: document.documentElement.clientWidth, content: document.documentElement.scrollWidth, offenders };
      });
      expect(dimensions.content, `horizontal overflow at ${width}px: ${JSON.stringify(dimensions.offenders)}`).toBeLessThanOrEqual(dimensions.viewport + 4);
    }
    const snap = await page.evaluate(() => getComputedStyle(document.documentElement).scrollSnapType);
    expect(snap).toBe('none');
  });

  test('homepage has no uncaught JavaScript errors or broken in-page links', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('./');
    const missingTargets = await page.locator('a[href^="#"]').evaluateAll(links =>
      links.map(link => link.getAttribute('href')).filter(href => href && href.length > 1 && !document.getElementById(decodeURIComponent(href.slice(1))))
    );
    expect(missingTargets, 'in-page links should point to existing sections').toEqual([]);
    expect(errors, 'page should not throw uncaught JavaScript errors').toEqual([]);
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


  test('generated website navigation points to real sections', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./generator.html');
    const preview = page.locator('#preview');
    await expect.poll(async () => preview.evaluate(el => el.srcdoc.length)).toBeGreaterThan(1000);
    const missingTargets = await preview.evaluate(frame => {
      const doc = new DOMParser().parseFromString(frame.srcdoc, 'text/html');
      return [...doc.querySelectorAll('nav a[href^="#"]')]
        .map(link => link.getAttribute('href'))
        .filter(href => href && !doc.getElementById(href.slice(1)));
    });
    expect(missingTargets, 'generated navigation should never point to missing sections').toEqual([]);
  });

  test('generated website escapes untrusted business names', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./generator.html');
    const payload = '<img src=x onerror=alert(1)>';
    await page.locator('#business').fill(payload);
    const frame = page.frameLocator('#preview');
    await expect(frame.locator('body')).toContainText(payload);
    await expect(frame.locator('img[src="x"]')).toHaveCount(0);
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
