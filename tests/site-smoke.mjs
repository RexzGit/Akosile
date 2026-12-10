import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { chromium } from 'playwright';

const root = process.cwd();
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.json': 'application/json; charset=utf-8'
};

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    let pathname = decodeURIComponent(url.pathname);
    if (pathname === '/') pathname = '/index.html';
    const file = resolve(root, '.' + pathname);
    if (!(file === root || file.startsWith(root + sep))) {
      res.writeHead(403).end('Forbidden');
      return;
    }
    const info = await stat(file);
    if (!info.isFile()) {
      res.writeHead(404).end('Not found');
      return;
    }
    const content = await readFile(file);
    res.writeHead(200, {
      'Content-Type': mime[extname(file).toLowerCase()] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Cache-Control': 'no-store'
    });
    res.end(content);
  } catch {
    res.writeHead(404).end('Not found');
  }
});

await new Promise((resolveListen, reject) => {
  server.once('error', reject);
  server.listen(0, '127.0.0.1', resolveListen);
});

const address = server.address();
const baseUrl = `http://127.0.0.1:${address.port}`;
const browser = await chromium.launch({
  headless: true,
  args: ['--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader']
});

const failures = [];
const results = [];
await import('node:fs/promises').then(({ mkdir }) => mkdir('artifacts', { recursive: true }));
const viewports = [
  { name: 'desktop', width: 1440, height: 960 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'mobile', width: 390, height: 844 },
  { name: 'compact-mobile', width: 320, height: 740 }
];

async function checkPage(page, label, errors) {
  await page.waitForTimeout(1100);
  const layout = await page.evaluate(() => {
    const slats = document.querySelector('#heroSlats');
    const shell = document.querySelector('.shell');
    const heading = document.querySelector('#top h1');
    const reveal = document.querySelector('.hero h1');
    const app = document.querySelector('#wsRoot .app');
    const fontSelect = document.querySelector('#workspaceFontSelect');
    return {
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
      duplicateIds: (() => {
        const seen = new Set();
        const duplicates = new Set();
        document.querySelectorAll('[id]').forEach(element => {
          if (seen.has(element.id)) duplicates.add(element.id);
          seen.add(element.id);
        });
        return [...duplicates];
      })(),
      unnamedButtons: [...document.querySelectorAll('button')].filter(button => {
        const text = (button.innerText || button.textContent || '').replace(/\s+/g, ' ').trim();
        return !text && !button.getAttribute('aria-label') && !button.getAttribute('title');
      }).map(button => button.outerHTML.slice(0, 180)),
      documentWidth: document.documentElement.scrollWidth,
      bodyWidth: document.body.scrollWidth,
      landingBackground: getComputedStyle(document.body).backgroundColor,
      browserThemeColor: document.querySelector('meta[name="theme-color"]')?.content ?? null,
      ratePillLabel: document.querySelector('#ratePillBtn')?.getAttribute('aria-label') || '',
      landingNavLinks: document.querySelectorAll('body.landing-page nav .navlinks a').length,
      nichePrompt: document.querySelector('#categories .orbit-center p')?.textContent?.trim() || '',
      nicheDescriptions: [...document.querySelectorAll('#categories .orbit-item span')].map(el => el.textContent.trim()),
      marqueeCopy: document.querySelector('.marquee-track')?.textContent?.replace(/\s+/g, ' ').trim() || '',
      heroDemoLabel: document.querySelector('#heroCard .ba-after .ba-tag')?.textContent?.trim() || '',
      heroTrustCopy: document.querySelector('.hero .micro')?.textContent?.replace(/\s+/g, ' ').trim() || '',
      sampleProfitLabel: [...document.querySelectorAll('#heroCard svg text')].find(el => el.textContent.trim() === 'SAMPLE PROFIT')?.textContent?.trim() || '',
      landingNavLinksDisplay: (() => {
        const links = document.querySelector('body.landing-page nav .navlinks');
        return links ? getComputedStyle(links).display : 'missing';
      })(),
      heroHeadingColor: heading ? getComputedStyle(heading).color : null,
      primaryActionBackground: (() => {
        const action = document.querySelector('.heroactions .btn.primary');
        return action ? getComputedStyle(action).backgroundColor : null;
      })(),
      comparisonBackground: (() => {
        const panel = document.querySelector('#heroCard .ba-container');
        return panel ? getComputedStyle(panel).backgroundColor : null;
      })(),
      marqueeBackground: (() => {
        const strip = document.querySelector('.marquee-shell');
        return strip ? getComputedStyle(strip).backgroundColor : null;
      })(),
      marqueeAnimationDuration: (() => {
        const track = document.querySelector('.marquee-track');
        return track ? getComputedStyle(track).animationDuration : null;
      })(),
      featureVisualBackground: (() => {
        const visual = document.querySelector('.bento-visual');
        return visual ? getComputedStyle(visual).backgroundColor : null;
      })(),
      featureSectionHeadingColor: (() => {
        const title = document.querySelector('#how-it-works h2');
        return title ? getComputedStyle(title).color : null;
      })(),
      footerTextColor: (() => {
        const footer = document.querySelector('footer');
        return footer ? getComputedStyle(footer).color : null;
      })(),
      notFoundSurface: (() => {
        const card = document.querySelector('#notFoundView');
        return card ? getComputedStyle(card).backgroundColor : null;
      })(),
      notFoundSurfaceImage: (() => {
        const card = document.querySelector('#notFoundView');
        return card ? getComputedStyle(card).backgroundImage : null;
      })(),
      legalDialogSurface: (() => {
        const modal = document.querySelector('#legalModal .modal');
        return modal ? getComputedStyle(modal).backgroundColor : null;
      })(),
      legalDialogSurfaceImage: (() => {
        const modal = document.querySelector('#legalModal .modal');
        return modal ? getComputedStyle(modal).backgroundImage : null;
      })(),
      featureGridTracks: (() => {
        const grid = document.querySelector('.bento-grid');
        return grid ? getComputedStyle(grid).gridTemplateColumns.trim().split(/\s+/).length : 0;
      })(),
      orbitItemPosition: (() => {
        const item = document.querySelector('#categories .orbit-item');
        return item ? getComputedStyle(item).position : null;
      })(),
      cookieBounds: (() => {
        const banner = document.querySelector('.cookie-banner.show');
        if (!banner) return null;
        const rect = banner.getBoundingClientRect();
        return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom, width: rect.width, height: rect.height };
      })(),
      cookiePrimaryBackground: (() => {
        const button = document.querySelector('.cookie-banner .btn.primary');
        return button ? getComputedStyle(button).backgroundColor : null;
      })(),
      cookieDisclosureLength: document.querySelector('.cookie-banner p')?.textContent?.trim()?.length ?? 0,
      cookieDisclosureText: document.querySelector('.cookie-banner p')?.textContent?.trim() ?? '',
      cookieBannerHeight: (() => {
        const banner = document.querySelector('.cookie-banner.show');
        return banner ? Math.round(banner.getBoundingClientRect().height) : 0;
      })(),
      cookieBannerPosition: (() => {
        const banner = document.querySelector('.cookie-banner.show');
        return banner ? getComputedStyle(banner).position : null;
      })(),
      cookieOverlapsHero: (() => {
        const banner = document.querySelector('.cookie-banner.show');
        const hero = document.querySelector('.hero');
        if (!banner || !hero) return false;
        const consent = banner.getBoundingClientRect();
        const content = hero.getBoundingClientRect();
        return consent.bottom > content.top + 1 && consent.top < content.bottom - 1;
      })(),
      headingText: heading?.innerText?.trim() || '',
      slatsPosition: slats ? getComputedStyle(slats).position : null,
      slatsZ: slats ? Number(getComputedStyle(slats).zIndex) : null,
      slatsCanvas: !!slats?.querySelector('canvas'),
      slatsFallback: !!slats?.classList.contains('hero-slats--fallback'),
      mainContentBackground: document.querySelector('#mainContent') ? getComputedStyle(document.querySelector('#mainContent')).backgroundColor : null,
      shellZ: shell ? Number(getComputedStyle(shell).zIndex) : null,
      emphasisStyle: (() => {
        const span = document.querySelector('#top h1 .animated-gradient-text');
        if (!span) return null;
        const style = getComputedStyle(span);
        return {
          backgroundImage: style.backgroundImage,
          backgroundColor: style.backgroundColor,
          backgroundClip: style.backgroundClip,
          webkitTextFillColor: style.webkitTextFillColor,
          fontFamily: style.fontFamily
        };
      })(),
      revealReady: document.documentElement.classList.contains('lux-reveal-ready'),
      heroRevealed: !!reveal?.classList.contains('is-visible'),
      workspaceGrid: app ? getComputedStyle(app).gridTemplateColumns : null,
      workspaceButtonRadius: (() => {
        const button = document.querySelector('#wsRoot .btn');
        return button ? getComputedStyle(button).borderRadius : null;
      })(),
      workspaceCardRadius: (() => {
        const card = document.querySelector('#wsRoot .stats .stat');
        return card ? getComputedStyle(card).borderRadius : null;
      })(),
      fontOptions: fontSelect?.options?.length ?? 0
    };
  });

  if (layout.documentWidth > layout.viewportWidth + 1 || layout.bodyWidth > layout.viewportWidth + 1) {
    failures.push(`${label}: horizontal overflow (viewport=${layout.viewportWidth}, document=${layout.documentWidth}, body=${layout.bodyWidth})`);
  }
  if (label.endsWith('landing')) {
    const orbitFirst = page.locator('#categories .orbit-item').first();
    if (await orbitFirst.count()) {
      await page.locator('#categories').hover({ position: { x: 8, y: 8 } });
      const orbitTransformBeforeHover = await orbitFirst.evaluate(el => getComputedStyle(el).transform);
      await orbitFirst.hover();
      const orbitTransformAfterHover = await orbitFirst.evaluate(el => getComputedStyle(el).transform);
      if (orbitTransformBeforeHover !== orbitTransformAfterHover) {
        failures.push(`${label}: orbit item jumps from its animated position on hover`);
      }
      await page.mouse.move(0, 0);
    }
    const comparisonSlider = page.locator('#baBox');
    if (await comparisonSlider.count()) {
      // Avoid smooth-scroll settling from focus placement contaminating the
      // keyboard-scroll assertion on narrow mobile viewports.
      await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; });
      await comparisonSlider.evaluate(el => el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' }));
      const sliderBounds = await comparisonSlider.boundingBox();
      if (sliderBounds) {
        // Set pointer position before focusing, leaving keyboard input in control.
        await page.mouse.move(
          sliderBounds.x + sliderBounds.width * 0.64,
          sliderBounds.y + sliderBounds.height / 2
        );
      }
      await comparisonSlider.focus();
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      await page.evaluate(() => {
        window.__lastSliderKeyPrevented = false;
        document.addEventListener('keydown', event => {
          if (event.target?.id === 'baBox') window.__lastSliderKeyPrevented = event.defaultPrevented;
        }, { once: true });
      });
      const sliderFocusedBeforeArrow = await comparisonSlider.evaluate(el => document.activeElement === el);
      const beforeArrowScroll = await page.evaluate(() => window.scrollY);
      await page.keyboard.press('ArrowRight');
      const rightValue = Number(await comparisonSlider.getAttribute('aria-valuenow'));
      const rightValueText = await comparisonSlider.getAttribute('aria-valuetext');
      const keyPrevented = await page.evaluate(() => window.__lastSliderKeyPrevented);
      const afterArrowScroll = await page.evaluate(() => window.scrollY);
      await page.keyboard.press('Home');
      const homeValue = Number(await comparisonSlider.getAttribute('aria-valuenow'));
      await page.keyboard.press('End');
      const endValue = Number(await comparisonSlider.getAttribute('aria-valuenow'));
      const endPosition = await comparisonSlider.evaluate(el => el.style.getPropertyValue('--split'));
      // Move the pointer away while keyboard focus remains. The keyboard-selected
      // value must not be reset by the pointer-leave handler.
      const pointerExit = page.viewportSize() || { width: 390, height: 844 };
      await page.mouse.move(pointerExit.width - 3, pointerExit.height - 3);
      const finalSliderState = await comparisonSlider.evaluate(el => ({
        focused: document.activeElement === el,
        value: el.getAttribute('aria-valuenow'),
        position: el.style.getPropertyValue('--split')
      }));
      if (rightValue !== 70) failures.push(`${label}: comparison slider ArrowRight did not advance by one step`);
      if (rightValueText !== '70 percent comparison position') failures.push(`${label}: comparison slider does not announce its value to screen readers`);
      if (homeValue !== 6 || endValue !== 94) failures.push(`${label}: comparison slider Home/End boundaries are incorrect`);
      if (endPosition !== '94.00%' || !finalSliderState.focused || finalSliderState.value !== '94' || finalSliderState.position !== '94.00%') {
        failures.push(`${label}: comparison slider reset while keyboard-focused pointer left (end=${endPosition}, final=${JSON.stringify(finalSliderState)})`);
      }
      if (!sliderFocusedBeforeArrow || !keyPrevented) failures.push(`${label}: comparison slider did not receive/prevent ArrowRight (focused=${sliderFocusedBeforeArrow}, prevented=${keyPrevented})`);
      if (afterArrowScroll !== beforeArrowScroll) failures.push(`${label}: comparison slider arrow key scrolled the page (${beforeArrowScroll} → ${afterArrowScroll})`);
    }
    if (label.endsWith('landing')) {
      if (!layout.nichePrompt.includes('illustrative deal preset') || !layout.nichePrompt.includes('editable assumptions')) {
        failures.push(`${label}: niche presets are not clearly described as editable examples`);
      }
      if (layout.nicheDescriptions.length !== 6 ||
          layout.nicheDescriptions.some(description => !description.includes('assumed fee')) ||
          layout.nicheDescriptions.some(description => /avg margin/i.test(description))) {
        failures.push(`${label}: niche tags do not consistently label illustrative fee assumptions`);
      }
      if (!layout.heroDemoLabel.includes('Live Demo')) failures.push(`${label}: hero comparison is not identified as demo data`);
      if (/central bank exchange feed|avg margin/i.test(layout.marqueeCopy) ||
          !/example fee/i.test(layout.marqueeCopy)) {
        failures.push(`${label}: marquee contains unsupported live-source or marketplace-margin claims`);
      }
      if (!layout.sampleProfitLabel) failures.push(`${label}: illustrative profit in the ledger artwork is not labelled as a sample`);
      if (!layout.heroTrustCopy.includes('Private Google sign-in') ||
          !layout.heroTrustCopy.includes('Offline edits sync when you reconnect') ||
          /No sign.?up required|Works offline in your browser/i.test(layout.heroTrustCopy)) {
        failures.push(`${label}: hero trust copy does not match the actual sign-in and offline-sync behavior`);
      }
    }
    if (!layout.headingText) failures.push(`${label}: landing hero heading is missing`);
    if (layout.landingBackground !== 'rgb(10, 10, 10)') failures.push(`${label}: landing page is not using the dark commerce background (${layout.landingBackground})`);
    if (layout.browserThemeColor !== '#0a0a0a') failures.push(`${label}: browser toolbar theme colour is not matte black (${layout.browserThemeColor})`);
    if (layout.viewportWidth <= 560 && (layout.landingNavLinks !== 3 || layout.landingNavLinksDisplay === 'none')) {
      failures.push(`${label}: landing section navigation is hidden or incomplete on mobile (${layout.landingNavLinks}, ${layout.landingNavLinksDisplay})`);
    }
    if (label.endsWith('landing') &&
        (!layout.ratePillLabel.includes('Frankfurter') || !layout.ratePillLabel.includes('reference rate') || !layout.ratePillLabel.includes('One US dollar equals'))) {
      failures.push(`${label}: FX rate control is missing a descriptive accessible name`);
    }
    if (layout.heroHeadingColor !== 'rgb(255, 255, 255)') failures.push(`${label}: landing hero heading is not high-contrast white (${layout.heroHeadingColor})`);
    if (layout.primaryActionBackground !== 'rgb(200, 245, 96)') failures.push(`${label}: lime primary action styling is missing (${layout.primaryActionBackground})`);
    if (layout.comparisonBackground !== 'rgb(17, 17, 17)') failures.push(`${label}: hero comparison surface is not dark (${layout.comparisonBackground})`);
    if (layout.marqueeBackground !== 'rgba(17, 17, 17, 0.72)') failures.push(`${label}: marketplace strip is not using its dark surface (${layout.marqueeBackground})`);
    if (layout.marqueeAnimationDuration !== '44s') failures.push(`${label}: marketplace strip animation is not active (${layout.marqueeAnimationDuration})`);
    if (layout.featureVisualBackground !== 'rgb(18, 18, 18)') failures.push(`${label}: feature illustration tiles are not dark (${layout.featureVisualBackground})`);
    if (layout.featureSectionHeadingColor !== 'rgb(255, 255, 255)') failures.push(`${label}: feature section heading is not white (${layout.featureSectionHeadingColor})`);
    if (layout.footerTextColor !== 'rgb(142, 142, 147)') failures.push(`${label}: footer text contrast colour is incorrect (${layout.footerTextColor})`);
    if (layout.notFoundSurface !== 'rgb(22, 22, 22)' || !layout.notFoundSurfaceImage?.includes('linear-gradient')) failures.push(`${label}: 404 surface is not using the graphite landing treatment (${layout.notFoundSurface})`);
    if (layout.legalDialogSurface !== 'rgb(25, 25, 25)' || !layout.legalDialogSurfaceImage?.includes('linear-gradient')) failures.push(`${label}: legal dialog surface is not using the dark commerce treatment (${layout.legalDialogSurface})`);
    const expectedTracks = layout.viewportWidth > 1080 ? 3 : layout.viewportWidth > 560 ? 2 : 1;
    if (layout.featureGridTracks !== expectedTracks) failures.push(`${label}: feature grid has ${layout.featureGridTracks} columns; expected ${expectedTracks}`);
    if (layout.orbitItemPosition !== 'relative') failures.push(`${label}: resale niches are not using the responsive chip-grid layout (${layout.orbitItemPosition})`);
    if (layout.cookieBounds && (layout.cookieBounds.left < -1 || layout.cookieBounds.right > layout.viewportWidth + 1 || layout.cookieBounds.top < -1 || layout.cookieBounds.bottom > layout.viewportHeight + 1)) {
      failures.push(`${label}: cookie banner extends outside the viewport`);
    }
    if (layout.cookieBannerPosition !== 'relative') failures.push(`${label}: consent banner is not in normal document flow (${layout.cookieBannerPosition})`);
    if (label.endsWith('landing') && layout.cookieOverlapsHero) failures.push(`${label}: consent banner overlaps the hero content`);
    if (layout.cookiePrimaryBackground !== 'rgb(200, 245, 96)') failures.push(`${label}: cookie banner primary action is not lime (${layout.cookiePrimaryBackground})`);
    if (layout.cookieDisclosureLength > 130) failures.push(`${label}: cookie notice has grown beyond its compact copy limit (${layout.cookieDisclosureLength} chars)`);
    if (!layout.cookieDisclosureText.includes('Workspace and appearance sync with Firebase') ||
        !layout.cookieDisclosureText.includes('Usage counters stay local') ||
        !layout.cookieDisclosureText.includes('fonts/effects load externally')) {
      failures.push(`${label}: cookie notice does not accurately describe cloud sync and local usage counters`);
    }
    if (layout.viewportWidth <= 560 && layout.cookieBannerHeight > 82) {
      failures.push(`${label}: mobile consent banner is still too tall (${layout.cookieBannerHeight}px)`);
    }
    if (layout.slatsPosition !== 'fixed') failures.push(`${label}: slats are not fixed to the viewport`);
    if (!(layout.shellZ > layout.slatsZ)) failures.push(`${label}: slat layer does not sit below page content`);
    if (!layout.slatsCanvas && !layout.slatsFallback) failures.push(`${label}: slat canvas has neither WebGL nor CSS fallback`);
    if (layout.mainContentBackground !== 'rgba(0, 0, 0, 0)') failures.push(`${label}: landing content background is covering the slat layer (${layout.mainContentBackground})`);
    if (!layout.emphasisStyle ||
        layout.emphasisStyle.backgroundImage !== 'none' ||
        layout.emphasisStyle.backgroundColor !== 'rgba(0, 0, 0, 0)' ||
        layout.emphasisStyle.backgroundClip !== 'border-box' ||
        layout.emphasisStyle.webkitTextFillColor !== 'rgb(200, 245, 96)') {
      failures.push(`${label}: emphasized hero text is still being styled as a dark text chip`);
    }
    if (!layout.revealReady || !layout.heroRevealed) failures.push(`${label}: hero fade-up did not become visible`);
    if (layout.revealReady) {
      const revealStats = await page.evaluate(async () => {
        const previousScrollBehavior = document.documentElement.style.scrollBehavior;
        document.documentElement.style.scrollBehavior = 'auto';
        const visibleTargets = [...document.querySelectorAll('.lux-reveal')]
          .filter(element => !element.hidden && element.getBoundingClientRect().height > 0);
        for (const element of visibleTargets) {
          element.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
          await new Promise(resolveWait => requestAnimationFrame(() =>
            requestAnimationFrame(resolveWait)
          ));
          await new Promise(resolveWait => setTimeout(resolveWait, 160));
        }
        await new Promise(resolveWait => setTimeout(resolveWait, 450));
        const missingTargets = visibleTargets
          .filter(element => !element.classList.contains('is-visible'))
          .map(element => element.tagName.toLowerCase() + (element.className ? '.' + String(element.className).trim().split(/\s+/).join('.') : ''));
        return {
          total: visibleTargets.length,
          revealed: visibleTargets.length - missingTargets.length,
          missingTargets
        };
      });
      if (revealStats.revealed !== revealStats.total) {
        failures.push(`${label}: scroll reveals incomplete (${revealStats.revealed}/${revealStats.total}); missing: ${revealStats.missingTargets.join(', ')}`);
      }
      await page.evaluate(() => {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        document.documentElement.style.scrollBehavior = '';
      });
      await page.waitForTimeout(180);
    }
  } else {
    if (!layout.workspaceGrid) failures.push(`${label}: workspace app layout is missing`);
    if (layout.workspaceButtonRadius !== '999px') failures.push(`${label}: workspace action buttons are not pill-shaped (${layout.workspaceButtonRadius})`);
    if (layout.workspaceCardRadius !== '13px') failures.push(`${label}: workspace metric cards are not using the refined radius (${layout.workspaceCardRadius})`);
    if (layout.fontOptions < 23) failures.push(`${label}: expected workspace font choices were not found (got ${layout.fontOptions})`);
  }
  if (layout.duplicateIds?.length) {
    failures.push(`${label}: duplicate element IDs found (${layout.duplicateIds.join(', ')})`);
  }
  if (layout.unnamedButtons?.length) {
    failures.push(`${label}: icon-only buttons lack an accessible name: ${layout.unnamedButtons.join(' | ')}`);
  }
  if (errors.length) failures.push(...errors.map(message => `${label}: uncaught page error: ${message}`));
  results.push({ label, ...layout, pageErrors: errors });
}

try {
  for (const viewport of viewports) {
    const page = await browser.newPage({ viewport });
    const pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.message));
    await page.goto(baseUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await checkPage(page, `${viewport.name} landing`, pageErrors);
    const currencySwitch = await page.evaluate(() => {
      setCurrency('NGN');
      const ngnActive = document.querySelector('#btnCurrNGN')?.classList.contains('active') === true;
      const ngnButtonState = document.querySelector('#btnCurrNGN')?.getAttribute('aria-pressed');
      setCurrency('USD');
      const usdActive = document.querySelector('#btnCurrUSD')?.classList.contains('active') === true;
      const usdButtonState = document.querySelector('#btnCurrUSD')?.getAttribute('aria-pressed');
      return { ngnActive, usdActive, ngnButtonState, usdButtonState };
    });
    if (!currencySwitch.ngnActive || !currencySwitch.usdActive ||
        currencySwitch.ngnButtonState !== 'true' || currencySwitch.usdButtonState !== 'true') {
      failures.push(`${viewport.name} landing: USD/NGN switcher did not update its visual and accessible active states correctly`);
    }
    const landingFallback = await page.evaluate(() => {
      const previous = { status: state.rateStatus, date: state.rateDate, rate: state.ngnRate };
      state.rateStatus = 'offline';
      state.rateDate = '';
      syncCurrencyLabels();
      const fallback = {
        nav: document.querySelector('#navRateText')?.textContent || '',
        aria: document.querySelector('#ratePillBtn')?.getAttribute('aria-label') || '',
        button: document.querySelector('#heroFxBtn')?.textContent || ''
      };
      state.rateDate = '2026-12-01';
      syncCurrencyLabels();
      const cached = {
        aria: document.querySelector('#ratePillBtn')?.getAttribute('aria-label') || '',
        button: document.querySelector('#heroFxBtn')?.textContent || ''
      };
      state.rateStatus = previous.status;
      state.rateDate = previous.date;
      state.ngnRate = previous.rate;
      syncCurrencyLabels();
      return { fallback, cached };
    });
    if (!landingFallback.fallback.nav.includes('≈') ||
        !landingFallback.fallback.aria.toLowerCase().includes('built-in fallback estimate') ||
        !landingFallback.fallback.button.toLowerCase().includes('fallback estimate')) {
      failures.push(`${viewport.name} landing: offline built-in fallback is not clearly labelled as approximate`);
    }
    if (!landingFallback.cached.aria.toLowerCase().includes('saved frankfurter reference rate') ||
        !landingFallback.cached.button.toLowerCase().includes('cached reference')) {
      failures.push(`${viewport.name} landing: dated offline reference is not identified as cached`);
    }
    const landingPreset = await page.evaluate(() => {
      const start = window.FL_start;
      const track = window.trackEvent;
      window.FL_start = () => {};
      window.trackEvent = () => {};
      try {
        loadOrbitPreset('Rare Game Cosmetic', 'In-Game Items', 35, 60, 10);
        return JSON.parse(sessionStorage.getItem('fl_pending_preset') || 'null');
      } finally {
        window.FL_start = start;
        window.trackEvent = track;
      }
    });
    if (landingPreset?.category !== 'In-Game Items' || landingPreset?.costUsd !== 35 ||
        landingPreset?.sellUsd !== 60 || landingPreset?.fee !== 10) {
      failures.push(`${viewport.name} landing: In-Game Items preset did not store its expected values`);
    }
    await page.screenshot({ path: `artifacts/${viewport.name}-landing.png`, fullPage: true });
    // Legal dialog: verify open, keyboard close, and backdrop close paths.
    const legalDialog = page.locator('#legalModal');
    await page.evaluate(() => {
      document.querySelector('#baBox')?.focus();
      openLegalModal('privacy');
    });
    await page.waitForFunction(() => {
      const modal = document.querySelector('#legalModal');
      return !!modal?.classList.contains('show') && modal.contains(document.activeElement);
    }, null, { timeout: 2000 });
    if (!(await legalDialog.evaluate(el => el.classList.contains('show')))) {
      failures.push(`${viewport.name} landing: Privacy Policy dialog did not open`);
    }
    if (!(await page.locator('#legalContent').innerText()).includes('External services')) {
      failures.push(`${viewport.name} landing: Privacy Policy content is missing`);
    }
    const legalFocusInside = await legalDialog.evaluate(el => el.contains(document.activeElement));
    if (!legalFocusInside) failures.push(`${viewport.name} landing: opening the legal dialog did not move keyboard focus inside`);
    await page.keyboard.press('Escape');
    if (await legalDialog.evaluate(el => el.classList.contains('show'))) {
      failures.push(`${viewport.name} landing: Escape did not close the legal dialog`);
    }
    if (!(await page.evaluate(() => document.activeElement?.id === 'baBox'))) {
      failures.push(`${viewport.name} landing: closing the legal dialog did not restore focus to its trigger`);
    }
    await page.evaluate(() => openLegalModal('terms'));
    await page.evaluate(() => {
      const backdrop = document.querySelector('#legalModal');
      backdrop?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    if (await legalDialog.evaluate(el => el.classList.contains('show'))) {
      failures.push(`${viewport.name} landing: clicking the legal backdrop did not close the dialog`);
    }
    if (!(await page.evaluate(() => document.activeElement?.id === 'baBox'))) {
      failures.push(`${viewport.name} landing: backdrop close did not restore focus`);
    }
    const consentBanner = page.locator('body.landing-page .cookie-banner');
    const consentChoice = page.locator('body.landing-page .cookie-banner .btn').first();
    if (!(await consentBanner.isVisible())) {
      failures.push(`${viewport.name} landing: first-visit cookie consent banner was hidden`);
    } else {
      await consentChoice.click();
      await page.waitForFunction(() => {
        const banner = document.querySelector('body.landing-page .cookie-banner');
        return !banner || getComputedStyle(banner).display === 'none';
      }, null, { timeout: 2000 });
      if (await consentBanner.isVisible()) {
        failures.push(`${viewport.name} landing: cookie banner remained visible after a saved consent choice`);
      }
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(150);
      if (await consentBanner.isVisible()) {
        failures.push(`${viewport.name} landing: dismissed cookie banner reappeared after reload`);
      }
    }
    pageErrors.length = 0;
    await page.goto(`${baseUrl}/workspace.html`, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await checkPage(page, `${viewport.name} workspace`, pageErrors);
    await page.evaluate(() => {
      document.body.tabIndex = -1;
      document.body.focus();
      openModal('confirmModal');
    });
    await page.waitForFunction(() => {
      const modal = document.querySelector('#confirmModal');
      return !!modal?.classList.contains('show') && modal.contains(document.activeElement);
    }, null, { timeout: 2000 });
    const focusCycle = await page.evaluate(() => {
      const modal = document.querySelector('#confirmModal');
      const focusables = getModalFocusables(modal);
      return {
        count: focusables.length,
        firstText: focusables[0]?.textContent?.trim() || '',
        lastText: focusables.at(-1)?.textContent?.trim() || ''
      };
    });
    if (focusCycle.count < 2) failures.push(`${viewport.name} workspace: confirmation dialog does not expose two keyboard controls`);
    await page.keyboard.press('Tab');
    const tabWrapped = await page.evaluate(() => {
      const controls = getModalFocusables(document.querySelector('#confirmModal'));
      return document.activeElement === controls.at(-1);
    });
    if (focusCycle.count >= 2 && !tabWrapped) failures.push(`${viewport.name} workspace: Tab did not cycle through dialog controls`);
    await page.keyboard.press('Tab');
    const tabReturned = await page.evaluate(() => {
      const controls = getModalFocusables(document.querySelector('#confirmModal'));
      return document.activeElement === controls[0];
    });
    if (focusCycle.count >= 2 && !tabReturned) failures.push(`${viewport.name} workspace: Tab did not wrap to the first dialog control`);
    await page.keyboard.press('Escape');
    if (await page.locator('#confirmModal').evaluate(el => el.classList.contains('show'))) {
      failures.push(`${viewport.name} workspace: Escape did not close the confirmation dialog`);
    }
    if (!(await page.evaluate(() => document.activeElement === document.body))) {
      failures.push(`${viewport.name} workspace: closing the confirmation dialog did not restore prior focus`);
    }
    await page.evaluate(() => {
      // The workspace chrome is behind the Google sign-in gate in CI.
      // Use a focusable page element to test dialog focus return without
      // pretending the hidden header control is visible.
      document.body.tabIndex = -1;
      document.body.focus();
      openRateModal();
    });
    await page.waitForFunction(() => {
      const modal = document.querySelector('#rateModal');
      return !!modal?.classList.contains('show') && modal.contains(document.activeElement);
    }, null, { timeout: 2000 });
    const rateDisclosure = (await page.locator('#rateModal .modal > p').textContent() || '').toLowerCase();
    if (!rateDisclosure.includes('blended reference rate') ||
        !rateDisclosure.includes('not an official cbn fixing') ||
        !rateDisclosure.includes('not a guaranteed bank')) {
      failures.push(`${viewport.name} workspace: exchange-rate disclosure is incomplete: ${rateDisclosure}`);
    }
    await page.keyboard.press('Escape');
    if (await page.locator('#rateModal').evaluate(el => el.classList.contains('show'))) {
      failures.push(`${viewport.name} workspace: Escape did not close the reference-rate dialog`);
    }
    if (!(await page.evaluate(() => document.activeElement === document.body))) {
      failures.push(`${viewport.name} workspace: closing the reference-rate dialog did not restore prior focus`);
    }
    const workspaceFallback = await page.evaluate(() => {
      const previous = {
        status: state.rateStatus,
        date: state.rateDate,
        rate: state.ngnRate,
        liveRate: state.liveFrankfurterRate
      };
      state.rateStatus = 'offline';
      state.rateDate = '';
      syncCurrencyLabels();
      const fallback = {
        title: document.querySelector('#fxSourceTitle')?.textContent || '',
        source: document.querySelector('#fxSourceMeta')?.textContent || '',
        refLabel: document.querySelector('#refFxLabel')?.textContent || '',
        nav: document.querySelector('#navRateText')?.textContent || '',
        aria: document.querySelector('#ratePillBtn')?.getAttribute('aria-label') || '',
        chip: document.querySelector('#applyLiveChip')?.textContent || ''
      };
      state.rateDate = '2026-12-01';
      syncCurrencyLabels();
      const cached = {
        title: document.querySelector('#fxSourceTitle')?.textContent || '',
        source: document.querySelector('#fxSourceMeta')?.textContent || '',
        refLabel: document.querySelector('#refFxLabel')?.textContent || ''
      };
      state.rateStatus = previous.status;
      state.rateDate = previous.date;
      state.ngnRate = previous.rate;
      state.liveFrankfurterRate = previous.liveRate;
      syncCurrencyLabels();
      return { fallback, cached };
    });
    if (!workspaceFallback.fallback.title.toLowerCase().includes('built-in fallback estimate') ||
        !workspaceFallback.fallback.source.toLowerCase().includes('not a current quote') ||
        !workspaceFallback.fallback.refLabel.toLowerCase().includes('fallback estimate') ||
        !workspaceFallback.fallback.nav.includes('≈') ||
        !workspaceFallback.fallback.aria.toLowerCase().includes('built-in fallback estimate') ||
        !workspaceFallback.fallback.chip.toLowerCase().includes('built-in fallback estimate')) {
      failures.push(`${viewport.name} workspace: undated offline value is not clearly labelled as a fallback estimate`);
    }
    if (!workspaceFallback.cached.title.toLowerCase().includes('cached frankfurter reference rate') ||
        !workspaceFallback.cached.source.includes('2026-12-01') ||
        !workspaceFallback.cached.refLabel.toLowerCase().includes('cached reference')) {
      failures.push(`${viewport.name} workspace: dated offline reference is not clearly labelled as cached`);
    }
    const workspacePreset = await page.evaluate(() => {
      loadOrbitPreset('Rare Game Cosmetic', 'In-Game Items', 35, 60, 10);
      calculateDeal();
      const readAmount = selector => Number((document.querySelector(selector)?.textContent || '').replace(/[^0-9.-]/g, ''));
      return {
        name: document.querySelector('#dealName')?.value,
        category: document.querySelector('#dealCategory')?.value,
        cost: Number(document.querySelector('#dealCost')?.value),
        sell: Number(document.querySelector('#dealSell')?.value),
        fee: Number(document.querySelector('#dealFee')?.value),
        shipping: Number(document.querySelector('#dealOther')?.value),
        profit: readAmount('#dealProfit'),
        margin: Number.parseFloat(document.querySelector('#dealMargin')?.textContent || 'NaN'),
        roi: Number.parseFloat(document.querySelector('#dealROI')?.textContent || 'NaN')
      };
    });
    if (workspacePreset.name !== 'Rare Game Cosmetic' || workspacePreset.category !== 'In-Game Items' ||
        workspacePreset.cost !== 35 || workspacePreset.sell !== 60 || workspacePreset.fee !== 10) {
      failures.push(`${viewport.name} workspace: In-Game Items preset did not populate the calculator correctly`);
    }
    if (workspacePreset.shipping !== 4 || workspacePreset.profit !== 15 ||
        workspacePreset.margin !== 25 || workspacePreset.roi !== 38.5) {
      failures.push(`${viewport.name} workspace: sample deal calculation is incorrect (profit=${workspacePreset.profit}, margin=${workspacePreset.margin}, ROI=${workspacePreset.roi})`);
    }
    await page.screenshot({ path: `artifacts/${viewport.name}-workspace.png`, fullPage: true });
    await page.close();
  }

  const reduced = await browser.newPage({
    viewport: { width: 1280, height: 900 },
    reducedMotion: 'reduce'
  });
  const reducedErrors = [];
  reduced.on('pageerror', error => reducedErrors.push(error.message));
  await reduced.goto(baseUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await reduced.waitForTimeout(300);
  const reducedState = await reduced.evaluate(() => {
    const heading = document.querySelector('.hero h1');
    const slider = document.querySelector('#baBox');
    slider?.focus();
    slider?.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true }));
    return {
      hiddenByReveal: heading ? Number(getComputedStyle(heading).opacity) < 0.99 : true,
      transitionDuration: heading ? getComputedStyle(heading).transitionDuration : null,
      sliderTransition: slider ? getComputedStyle(slider.querySelector('.ba-before')).transitionDuration : null,
      sliderValue: slider?.getAttribute('aria-valuenow') ?? null,
      sliderPosition: slider?.style.getPropertyValue('--split') ?? null
    };
  });
  if (reducedState.hiddenByReveal) failures.push('reduced motion: landing hero remains hidden');
  if (reducedState.sliderValue !== '94' || reducedState.sliderPosition !== '94.00%' || reducedState.sliderTransition !== '0s') {
    failures.push('reduced motion: comparison slider did not update instantly without animation');
  }
  if (reducedErrors.length) failures.push(...reducedErrors.map(message => `reduced-motion landing: uncaught page error: ${message}`));
  results.push({ label: 'reduced-motion landing', ...reducedState, pageErrors: reducedErrors });
  await reduced.screenshot({ path: 'artifacts/reduced-motion-landing.png', fullPage: true });
  await reduced.close();

  // Run the responsive browser suite locally for pull requests. After a main merge,
  // also test the public Vercel deployment and wait for content unique to this revision.
  const isMainPush = process.env.GITHUB_REF === 'refs/heads/main';
  // Vercel Preview Protection may require a deployment-specific bypass token.
  // Keep PR checks on the local production build; test the public domain after merge.
  const remoteUrl = isMainPush ? process.env.AKOSILE_LIVE_SITE_URL : '';
  const remoteKind = 'live';

  if (remoteUrl) {
    const base = remoteUrl.endsWith('/') ? remoteUrl : remoteUrl + '/';
    let ready = false;
    for (let attempt = 0; attempt < 18; attempt++) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);
      try {
        const stamp = Date.now();
        const [cssResponse, landingResponse, workspaceResponse] = await Promise.all([
          fetch(new URL(`luxury-refinement.css?qa=${stamp}`, base), { cache: 'no-store', signal: controller.signal }),
          fetch(new URL(`index.html?qa=${stamp}`, base), { cache: 'no-store', signal: controller.signal }),
          fetch(new URL(`workspace.html?qa=${stamp}`, base), { cache: 'no-store', signal: controller.signal })
        ]);
        const [stylesheet, landingHtml, workspaceHtml] = await Promise.all([
          cssResponse.ok ? cssResponse.text() : '',
          landingResponse.ok ? landingResponse.text() : '',
          workspaceResponse.ok ? workspaceResponse.text() : ''
        ]);
        const currentCss = stylesheet.includes('-webkit-background-clip: border-box');
        const currentLanding = landingHtml.includes('SAMPLE PROFIT') &&
          landingHtml.includes('Live Demo') &&
          landingHtml.includes('Example · 13.25% assumed fee');
        const currentWorkspace = workspaceHtml.includes('not an official CBN fixing') &&
          workspaceHtml.includes('Built-in fallback estimate');
        if (currentCss && currentLanding && currentWorkspace) {
          ready = true;
          break;
        }
      } catch {}
      finally {
        clearTimeout(timeout);
      }
      await new Promise(resolveWait => setTimeout(resolveWait, 10000));
    }
    if (!ready) throw new Error(`The Vercel ${remoteKind} deployment did not serve the current landing, workspace and stylesheet markers within 3 minutes.`);

    for (const viewport of viewports) {
      const page = await browser.newPage({ viewport });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(base, { waitUntil: 'domcontentloaded', timeout: 45000 });
      await checkPage(page, `${remoteKind} ${viewport.name} landing`, errors);
      await page.screenshot({ path: `artifacts/${remoteKind}-${viewport.name}-landing.png`, fullPage: true });

      errors.length = 0;
      await page.goto(new URL('workspace.html', base).toString(), { waitUntil: 'domcontentloaded', timeout: 45000 });
      await checkPage(page, `${remoteKind} ${viewport.name} workspace`, errors);
      await page.screenshot({ path: `artifacts/${remoteKind}-${viewport.name}-workspace.png`, fullPage: true });
      await page.close();
    }
  }
} finally {
  await browser.close();
  await new Promise(resolveClose => server.close(resolveClose));
}

await import('node:fs/promises').then(({ mkdir, writeFile }) => mkdir('artifacts', { recursive: true }).then(() =>
  writeFile('artifacts/browser-smoke-results.json', JSON.stringify({ results, failures }, null, 2))
));

console.log(JSON.stringify({ results, failures }, null, 2));
if (failures.length) process.exitCode = 1;
