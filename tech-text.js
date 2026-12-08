/* TechText — robust framework-free adaptation for the À𐌊Ọ𐌔Í𐌋Ẹ workspace. */
(() => {
  'use strict';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const ACCENT = '#BCA7FF';

  function mount(el) {
    if (!el || el.dataset.techMounted === 'true') return;
    const label = el.dataset.techText || el.textContent.trim() || 'Your workspace';
    const canvas = document.createElement('canvas');
    canvas.className = 'tech-text-canvas';
    canvas.setAttribute('aria-hidden', 'true');

    let ctx;
    try { ctx = canvas.getContext('2d', { alpha: true }); } catch (_) { ctx = null; }
    if (!ctx) return; // Keep the original heading text if canvas is unavailable.

    el.dataset.techMounted = 'true';
    el.setAttribute('aria-label', label);
    el.textContent = '';
    el.append(canvas);

    const pointer = { x: -1000, y: -1000, inside: false };
    let glyphs = [], width = 0, height = 0, dpr = 1, raf = 0, last = 0, clock = 0, active = -1;
    let baseline = 0, fontSize = 48, fontString = '';
    const fontCycle = [
      "'Moqarin', sans-serif", "'BlockBlueprint', monospace", "'Transcity', sans-serif",
      "'Runiga', serif", "'Mileast', serif", "'Qilka', sans-serif",
      "'Graen Metal', serif", "'Dystopian Canticle', serif", "'Readex Pro', sans-serif",
      "'Satoshi', sans-serif", "'General Sans', sans-serif", "'Cabinet Grotesk', sans-serif",
      "'Plus Jakarta Sans', sans-serif", "'DM Sans', sans-serif", "'Manrope', sans-serif",
      "'Space Grotesk', sans-serif", "'Outfit', sans-serif", "'Sora', sans-serif",
      "'Urbanist', sans-serif", "'Nunito Sans', sans-serif", "'IBM Plex Sans', sans-serif",
      "'Source Sans 3', sans-serif", "'Playfair Display', Georgia, serif"
    ];
    let fontIndex = 0, fontCycleElapsed = 0;

    function layout(nextFamily) {
      const rect = el.getBoundingClientRect();
      if (rect.width < 4 || rect.height < 4) return false;
      width = rect.width;
      height = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      canvas.style.width = width + 'px';
      canvas.style.height = height + 'px';

      const style = getComputedStyle(el);
      const family = nextFamily || style.fontFamily || 'Inter, sans-serif';
      const weight = style.fontWeight || '600';
      const requestedSize = parseFloat(style.fontSize) || 48;
      ctx.font = weight + ' ' + requestedSize + 'px ' + family;
      const fullWidth = ctx.measureText(label).width;
      const scale = Math.min(1, (width * .94) / Math.max(1, fullWidth));
      fontSize = requestedSize * scale;
      fontString = weight + ' ' + fontSize + 'px ' + family;
      ctx.font = fontString;

      const chars = Array.from(label);
      const spacing = fontSize * -.045;
      const widths = chars.map(ch => ctx.measureText(ch).width);
      const totalWidth = widths.reduce((sum, value) => sum + value, 0) + spacing * Math.max(0, chars.length - 1);
      let x = Math.max(0, (width - totalWidth) / 2);
      glyphs = chars.map((ch, i) => {
        const glyph = { ch, x, w: widths[i], offset: 0, velocity: 0 };
        x += widths[i] + spacing;
        return glyph;
      });
      const metrics = ctx.measureText(label);
      baseline = (height - (metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent)) / 2 + metrics.actualBoundingBoxAscent;
      active = -1;
      return true;
    }

    function hit(x, y) {
      if (y < height * .08 || y > height * .94) return -1;
      return glyphs.findIndex(g => x >= g.x - 3 && x <= g.x + g.w + 3);
    }

    function draw(now) {
      raf = 0;
      if (!width || !height || document.hidden) return;
      const dt = Math.min(.04, last ? (now - last) / 1000 : 1 / 60);
      last = now;
      clock += dt;
      if (!reducedMotion.matches) {
        fontCycleElapsed += dt;
        if (fontCycleElapsed >= 2.65) {
          fontCycleElapsed = 0;
          fontIndex = (fontIndex + 1) % fontCycle.length;
          const family = fontCycle[fontIndex];
          document.fonts?.load?.('600 32px ' + family).catch(() => {});
          layout(family);
        }
      }
      const sweepX = width * (.5 - .5 * Math.cos(clock * .55));
      active = pointer.inside ? hit(pointer.x, pointer.y) : (!reducedMotion.matches ? hit(sweepX, height * .52) : -1);

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = fontString;
      ctx.textBaseline = 'alphabetic';
      ctx.textAlign = 'left';

      glyphs.forEach((g, i) => {
        if (!reducedMotion.matches) {
          g.velocity += (-320 * g.offset - 34 * g.velocity) * dt;
          g.offset += g.velocity * dt;
        } else {
          g.offset = 0;
          g.velocity = 0;
        }
        const y = baseline + g.offset;
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#BCA7FF';
        if (i !== active) {
          ctx.fillText(g.ch, g.x, y);
        } else {
          ctx.save();
          ctx.globalCompositeOperation = 'destination-out';
          ctx.fillText(g.ch, g.x, y);
          ctx.restore();
          ctx.save();
          ctx.strokeStyle = ACCENT;
          ctx.lineWidth = 1.4;
          ctx.setLineDash([4, 2]);
          ctx.strokeText(g.ch, g.x, y);
          ctx.restore();
        }
      });

      if (active >= 0 && !reducedMotion.matches) {
        const g = glyphs[active];
        const x1 = g.x - 7, x2 = g.x + g.w + 7;
        const y1 = baseline - fontSize * .82 - 7 + g.offset;
        const y2 = baseline + fontSize * .18 + 7 + g.offset;
        ctx.strokeStyle = ACCENT;
        ctx.fillStyle = ACCENT;
        ctx.lineWidth = 1;
        ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);
        [[x1, y1], [x2, y1], [x2, y2], [x1, y2]].forEach(([x, y]) => ctx.fillRect(x - 2, y - 2, 4, 4));
        ctx.font = '10px ui-monospace, monospace';
        ctx.fillText(g.ch + '  ' + Math.round(g.w) + ' px', x1, y1 - 8);
        for (let k = 0; k < 6; k++) {
          const t = clock * (.6 + k * .04) + k * .73;
          const x = x1 + (Math.sin(t) * .5 + .5) * (x2 - x1);
          const y = y1 + (Math.cos(t * 1.3) * .5 + .5) * (y2 - y1);
          ctx.globalAlpha = .45 + .5 * Math.sin(t * 2) ** 2;
          ctx.fillRect(Math.round(x), Math.round(y), 2, 2);
        }
        ctx.globalAlpha = 1;
      }

      const moving = glyphs.some(g => Math.abs(g.offset) > .1 || Math.abs(g.velocity) > .5);
      if (!reducedMotion.matches || pointer.inside || moving) raf = requestAnimationFrame(draw);
    }

    function wake() {
      if (!raf && width && height && !document.hidden) raf = requestAnimationFrame(draw);
    }
    function locate(event) {
      const rect = canvas.getBoundingClientRect();
      pointer.x = event.clientX - rect.left;
      pointer.y = event.clientY - rect.top;
    }
    canvas.addEventListener('pointermove', event => { locate(event); pointer.inside = true; wake(); });
    canvas.addEventListener('pointerenter', event => { locate(event); pointer.inside = true; wake(); });
    canvas.addEventListener('pointerleave', () => { pointer.inside = false; wake(); });
    canvas.addEventListener('pointerdown', event => {
      locate(event);
      const index = hit(pointer.x, pointer.y);
      if (index >= 0 && !reducedMotion.matches) {
        const kick = Math.max(500, fontSize * 7);
        glyphs[index].velocity -= kick;
        for (let distance = 1; distance < glyphs.length; distance++) {
          const amount = kick * Math.pow(.62, distance);
          if (amount < 20) break;
          [index - distance, index + distance].forEach(i => {
            if (glyphs[i]) glyphs[i].velocity -= amount;
          });
        }
      }
      wake();
    });

    const resizeObserver = new ResizeObserver(() => { if (layout(fontCycle[fontIndex])) wake(); });
    resizeObserver.observe(el);
    window.addEventListener('resize', () => { if (layout(fontCycle[fontIndex])) wake(); }, { passive: true });
    document.fonts?.ready.then(() => { if (layout(fontCycle[fontIndex])) wake(); });
    document.fonts?.addEventListener?.('loadingdone', () => { if (layout(fontCycle[fontIndex])) wake(); });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) { last = 0; if (layout(fontCycle[fontIndex])) wake(); }
    });
    if (reducedMotion.addEventListener) {
      reducedMotion.addEventListener('change', () => { last = 0; if (layout(fontCycle[fontIndex])) wake(); });
    }
    if (layout(fontCycle[fontIndex])) wake();
  }

  function initialize() {
    document.querySelectorAll('[data-tech-text]').forEach(mount);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialize, { once: true });
  } else {
    initialize();
  }
})();
