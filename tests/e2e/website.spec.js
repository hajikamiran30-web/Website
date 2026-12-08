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


  test('keyboard users can skip to the main content', async ({ page }) => {
    await page.goto('./');
    const skip = page.locator('.skip-link');
    await page.keyboard.press('Tab');
    await expect(skip).toBeFocused();
    await expect(skip).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#top$/);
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

  test('sticky header stays below the preview banner until it has fully left the viewport', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 844 });
    await page.goto('./');
    const banner = page.locator('.test-banner');
    const bannerHeight = await banner.evaluate(el => el.getBoundingClientRect().height);
    await page.evaluate(height => window.scrollTo(0, Math.max(0, height / 2)), bannerHeight);
    await page.waitForFunction(() => document.querySelector('.test-banner').getBoundingClientRect().bottom > 0);
    const beforeBannerClears = await page.evaluate(() => {
      const bannerRect = document.querySelector('.test-banner').getBoundingClientRect();
      const header = document.querySelector('.header');
      return {
        position: getComputedStyle(header).position,
        headerTop: header.getBoundingClientRect().top,
        bannerBottom: bannerRect.bottom
      };
    });
    expect(beforeBannerClears.position).toBe('sticky');
    expect(beforeBannerClears.headerTop + 1).toBeGreaterThanOrEqual(beforeBannerClears.bannerBottom);
    await page.evaluate(height => window.scrollTo(0, height + 2), bannerHeight);
    await page.waitForFunction(() => {
      const bannerBottom = document.querySelector('.test-banner').getBoundingClientRect().bottom;
      return bannerBottom <= 0 && document.querySelector('.header').classList.contains('is-scrolled');
    });
    await expect(page.locator('.header')).toHaveCSS('position', 'sticky');
  });

  test('mobile hero card, helper text and primary CTA fit in the first viewport', async ({ page }, testInfo) => {
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto('./');
      const panel = page.locator('.wp-hero-card');
      const cta = page.locator('#hero-start');
      const helper = panel.locator('p');
      const metrics = await page.evaluate(() => {
        const panel = document.querySelector('.wp-hero-card').getBoundingClientRect();
        const cta = document.querySelector('#hero-start').getBoundingClientRect();
        const helper = document.querySelector('.wp-hero-card p').getBoundingClientRect();
        return {
          panelTop: panel.top, panelBottom: panel.bottom,
          ctaTop: cta.top, ctaBottom: cta.bottom,
          helperTop: helper.top, helperBottom: helper.bottom,
          viewport: window.innerHeight
        };
      });
      console.log(`mobile hero composition at ${width}px: ${JSON.stringify(metrics)}`);
      expect(metrics.panelTop, `hero card starts outside viewport at ${width}px`).toBeGreaterThanOrEqual(0);
      expect(metrics.panelBottom, `hero card is clipped at ${width}px`).toBeLessThanOrEqual(metrics.viewport - 8);
      expect(metrics.ctaTop, `CTA starts outside viewport at ${width}px`).toBeGreaterThanOrEqual(0);
      expect(metrics.ctaBottom, `CTA is clipped at ${width}px`).toBeLessThanOrEqual(metrics.viewport - 8);
      expect(metrics.helperBottom, `helper copy is clipped at ${width}px`).toBeLessThanOrEqual(metrics.viewport - 8);
      await expect(panel).toBeVisible();
      await expect(cta).toBeVisible();
      await expect(helper).toBeVisible();
      await page.screenshot({ path: testInfo.outputPath(`hero-cta-${width}px.png`) });
    }
  });

  test('homepage remains usable across narrow, tablet and desktop widths', async ({ page }, testInfo) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./');
    for (const width of [320, 360, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const dimensions = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        content: document.documentElement.scrollWidth
      }));
      expect(dimensions.content, `horizontal overflow at ${width}px`).toBeLessThanOrEqual(dimensions.viewport + 4);
      if ([320, 390, 1440].includes(width)) {
        await page.screenshot({ path: testInfo.outputPath(`homepage-${width}px.png`) });
      }
    }
    const snap = await page.evaluate(() => getComputedStyle(document.documentElement).scrollSnapType);
    expect(snap).toBe('none');
  });

  test('cinematic scroll journey changes all three scenes and records visual evidence', async ({ page }, testInfo) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('./');
    const section = page.locator('[data-wp-journey]');
    await expect(section.locator('[data-wp-journey-scene]')).toHaveCount(3);
    await page.screenshot({ path: testInfo.outputPath('journey-scene-01.png') });
    const dimensions = await section.evaluate(el => ({
      top: el.getBoundingClientRect().top,
      travel: Math.max(1, el.offsetHeight - window.innerHeight)
    }));
    for (const [progress, expected, screenshot] of [
      [0.50, '02 / 03', 'journey-scene-02.png'],
      [0.99, '03 / 03', 'journey-scene-03.png']
    ]) {
      await page.evaluate(({ top, travel, progress }) => window.scrollTo(0, top + travel * progress), {
        ...dimensions, progress
      });
      await expect(page.locator('.wp-journey-counter b')).toHaveText(expected);
      await page.screenshot({ path: testInfo.outputPath(screenshot) });
    }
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

  test('theme switch updates its accessible state and changes the complete brand palette', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./');
    const toggle = page.locator('[data-theme-switch]');
    const heroCta = page.locator('#hero-start');
    const brandAccent = page.locator('.header .brand b');
    const navCta = page.locator('.header .navbtn');
    const installCta = page.locator('.header .pwa-install');
    await expect(toggle).toBeVisible();
    await expect(toggle).toContainText('Rot-Schwarz');
    await expect(toggle).toHaveAttribute('aria-label', /Rot-Schwarz/);
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await expect(heroCta).toHaveCSS('background-color', 'rgb(255, 51, 79)');
    await expect(brandAccent).toHaveCSS('color', 'rgb(255, 51, 79)');
    await expect(navCta).toHaveCSS('background-color', 'rgb(255, 51, 79)');
    await expect(installCta).toHaveCSS('background-color', 'rgb(255, 51, 79)');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await expect(toggle).toContainText('Blau-Schwarz');
    await expect(toggle).toHaveAttribute('aria-label', /Blau-Schwarz/);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'blue');
    await expect(heroCta).toHaveCSS('background-color', 'rgb(75, 131, 255)');
    await expect(brandAccent).toHaveCSS('color', 'rgb(75, 131, 255)');
    await expect(navCta).toHaveCSS('background-color', 'rgb(75, 131, 255)');
    await expect(installCta).toHaveCSS('background-color', 'rgb(75, 131, 255)');
  });

  test('industry selection links to the matching generator template', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./');
    const industry = page.locator('#hero-industry');
    await expect(industry).toBeVisible();
    const homepageOptions = await industry.locator('option').evaluateAll(options => options.map(option => option.value));
    const generatorHref = await page.locator('#primary-nav a[href="generator.html"]').first().getAttribute('href');
    await page.goto(generatorHref || './generator.html');
    const generatorOptions = await page.locator('#industry option').evaluateAll(options => options.map(option => option.value));
    expect(homepageOptions).toEqual(generatorOptions);
    expect(homepageOptions).toContain('general');
    await page.goto('./');
    await page.locator('#hero-industry').selectOption('general');
    const href = await page.locator('#hero-start').getAttribute('href');
    expect(href).toContain('industry=general');
    await page.goto(new URL(href, page.url()).toString());
    await expect(page).toHaveURL(/generator\.html\?industry=general/);
    await expect(page.locator('#industry')).toHaveValue('general');
  });

  test('renders a live preview and updates it when form data changes', async ({ page }, testInfo) => {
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
    await page.screenshot({ path: testInfo.outputPath('generator-live-preview.png') });
  });


  test('all fourteen industry templates generate a visible, populated preview', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./generator.html');
    await page.locator('#business').fill('Musterbetrieb Deutschland');
    const industry = page.locator('#industry');
    const industryValues = await industry.locator('option').evaluateAll(options => options.map(option => option.value));
    expect(industryValues).toHaveLength(14);
    const previewHeading = page.frameLocator('#preview').locator('h1');
    const previewBody = page.frameLocator('#preview').locator('body');
    for (const value of industryValues) {
      await industry.selectOption(value);
      await expect(previewHeading, `missing generated heading for industry: ${value}`).toBeVisible();
      await expect(previewBody).toContainText('Musterbetrieb Deutschland');
    }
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
  test('cinematic Earth opening follows the sticky header and precedes the architecture journey', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./');
    const intro = page.locator('#earth-intro');
    await expect(intro).toHaveCount(1);
    await expect(intro.locator('.earth-stage svg')).toBeAttached();
    await expect(intro.locator('.earth-real')).toHaveAttribute('src', /science.nasa.gov/);
    await expect(intro.locator('.earth-credit')).toHaveAttribute('href', /science.nasa.gov/);
    await expect(intro.locator('.cinematic-shot')).toHaveCount(4);
    await expect(page.locator('.cinematic-skip')).toBeVisible();
    const pageOrder = await page.evaluate(() => {
      const banner = document.querySelector('.test-banner');
      const header = document.querySelector('.header');
      const intro = document.querySelector('#earth-intro');
      const journey = document.querySelector('.wp-journey');
      const follows = (a, b) => Boolean(a && b && (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING));
      return follows(banner, header) && follows(header, intro) && follows(intro, journey);
    });
    expect(pageOrder).toBe(true);
  });

  test('cinematic intro skip control moves directly to the architecture journey', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./');
    await page.locator('.cinematic-skip').click();
    await expect(page.locator('.wp-journey')).toBeInViewport();
  });


  test('reference-video laptop build is framed as a live website preview', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./');
    const laptop = page.locator('.wp-build');
    await expect(laptop.locator('.wp-build-screen')).toBeAttached();
    await expect(laptop.locator('.wp-build-browser')).toContainText('websitepilot.de / live preview');
    await expect(laptop.locator('.wp-build-model [data-wp-build-layer]')).toHaveCount(9);
    await expect(laptop.locator('.wp-build-keyboard')).toBeAttached();
  });

  test('immersive reference chapter shows a clearly marked non-bookable viewing mockup', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./');
    await expect(page.locator('[data-cinema-scene]')).toHaveCount(8);
    await expect(page.locator('.cinema-index i')).toHaveCount(8);
    await expect(page.locator('.cinema-counter')).toContainText('08');
    const booking = page.locator('.cinema-booking-card');
    await expect(booking).toContainText('DEMO · NICHT BUCHBAR');
    await expect(booking.locator('a')).toHaveAttribute('href', 'generator.html?industry=immobilien');
  });


});
