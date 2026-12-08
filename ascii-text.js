/* ASCIIText-inspired wordmark effect, adapted for Akosile's vanilla JS pages. */
(() => {
  const CHARSET = " .`^\",:;Il!i~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$";
  const PALETTE = ["#c084fc", "#a855f7", "#e9d5ff"];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  function mount(root) {
    const canvas = root.querySelector("canvas");
    const label = root.querySelector(".ascii-wordmark-label");
    if (!canvas || !label) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;
    const source = document.createElement("canvas");
    const sourceCtx = source.getContext("2d", { willReadFrequently: true });
    if (!sourceCtx) return;

    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const state = { width: 1, height: 1, dpr: 1, pointerX: .5, pointerY: .5, hover: 0, ripple: null, start: performance.now(), raf: 0, visible: true };
    let resizeObserver;
    let intersectionObserver;
    let alive = true;

    const resize = () => {
      const rect = root.getBoundingClientRect();
      state.dpr = Math.min(window.devicePixelRatio || 1, 2);
      state.width = Math.max(1, rect.width);
      state.height = Math.max(1, rect.height);
      canvas.width = Math.round(state.width * state.dpr);
      canvas.height = Math.round(state.height * state.dpr);
      source.width = Math.round(state.width * state.dpr);
      source.height = Math.round(state.height * state.dpr);
      draw(performance.now());
    };

    const draw = now => {
      if (!alive) return;
      const w = canvas.width, h = canvas.height, dpr = state.dpr;
      if (!w || !h) return;
      const t = reduceMotion ? 0 : (now - state.start) / 1000;
      const fontSize = Math.max(15, Math.min(21, state.height * .62)) * dpr;
      sourceCtx.clearRect(0, 0, w, h);
      sourceCtx.font = "800 " + fontSize + "px Manrope, Inter, sans-serif";
      sourceCtx.textAlign = "left";
      sourceCtx.textBaseline = "middle";
      sourceCtx.fillStyle = "#fff";
      sourceCtx.fillText("flipledger.", 1 * dpr, h * .52, w - 2 * dpr);
      const pixels = sourceCtx.getImageData(0, 0, w, h).data;
      ctx.clearRect(0, 0, w, h);
      const cellW = 3.5 * dpr, cellH = 5.2 * dpr;
      const cols = Math.ceil(w / cellW), rows = Math.ceil(h / cellH);
      const px = state.pointerX * w, py = state.pointerY * h;
      const rip = state.ripple;
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const x = Math.min(w - 1, Math.floor((col + .5) * cellW));
          const y = Math.min(h - 1, Math.floor((row + .5) * cellH));
          const alpha = pixels[(y * w + x) * 4 + 3] / 255;
          if (alpha < .08) continue;
          const dist = Math.hypot(x - px, y - py);
          const scramble = state.hover * Math.max(0, 1 - dist / (h * 1.7));
          const wave = reduceMotion ? 0 : Math.sin(t * 2.1 + col * .21) * .8;
          let glyphIndex = Math.floor(alpha * (CHARSET.length - 1));
          if (scramble > .22 && Math.sin(col * 17.13 + row * 9.7 + Math.floor(t * 17)) > 1 - scramble * .8) {
            glyphIndex = Math.floor(Math.abs(Math.sin(col * 12.31 + row * 4.77 + t * 8)) * CHARSET.length);
          }
          let colorIndex = clamp(Math.floor((col / Math.max(1, cols - 1)) * 2.99), 0, 2);
          if (state.hover && dist < h * 1.5) colorIndex = clamp(colorIndex + (dist < h * .45 ? 1 : 0), 0, 2);
          let color = PALETTE[colorIndex];
          let opacity = clamp(.5 + alpha * .6 + scramble * .22, 0, 1);
          if (rip) {
            const radius = (now - rip.time) / 3.2;
            const ringDist = Math.abs(Math.hypot(x - rip.x, y - rip.y) - radius);
            if (ringDist < 5 * dpr) { glyphIndex = (glyphIndex + row + col) % CHARSET.length; opacity = 1; }
            if (radius > Math.max(w, h) * 1.3) state.ripple = null;
          }
          ctx.font = "600 " + (cellH * .94) + "px 'IBM Plex Mono', ui-monospace, monospace";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillStyle = color;
          ctx.globalAlpha = opacity;
          ctx.fillText(CHARSET[glyphIndex], (col + .5) * cellW, (row + .5) * cellH + wave);
        }
      }
      ctx.globalAlpha = 1;
      if (!reduceMotion || state.hover || state.ripple) state.raf = requestAnimationFrame(draw);
      else state.raf = 0;
    };

    const wake = () => {
      if (!alive || !state.visible || state.raf) return;
      state.raf = requestAnimationFrame(draw);
    };
    const onMove = e => {
      const rect = root.getBoundingClientRect();
      state.pointerX = clamp((e.clientX - rect.left) / rect.width, 0, 1);
      state.pointerY = clamp((e.clientY - rect.top) / rect.height, 0, 1);
      state.hover = 1;
      wake();
    };
    const onLeave = () => { state.hover = 0; wake(); };
    const onDown = e => {
      const rect = root.getBoundingClientRect();
      state.ripple = { x: (e.clientX - rect.left) * state.dpr, y: (e.clientY - rect.top) * state.dpr, time: performance.now() };
      wake();
    };
    resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(root);
    intersectionObserver = new IntersectionObserver(entries => {
      state.visible = entries.some(entry => entry.isIntersecting);
      if (state.visible) wake();
      else { cancelAnimationFrame(state.raf); state.raf = 0; }
    });
    intersectionObserver.observe(root);
    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerleave", onLeave);
    root.addEventListener("pointerdown", onDown);
    resize();
    if (!reduceMotion) wake();
    return () => {
      alive = false;
      cancelAnimationFrame(state.raf);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
      root.removeEventListener("pointerdown", onDown);
    };
  }

  const start = () => document.querySelectorAll("[data-ascii-text]").forEach(mount);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
