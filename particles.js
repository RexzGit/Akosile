/* Akosile background particles — vanilla JS adaptation of the React Bits Particles effect.
   Keeps the project framework-free while providing theme-aware glow, depth, twinkle,
   cursor parallax, constellation links and click bursts. */
(() => {
  const canvas = document.getElementById('particlesCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = window.matchMedia('(max-width: 640px)');
  const particles = [];
  const bursts = [];
  const pointer = { x: -1000, y: -1000, active: false };
  let width = 1, height = 1, dpr = 1, raf = 0, last = 0, visible = true;
  let accent = '147,51,234';
  let bright = '233,213,255';
  let paletteKey = '';

  const random = (min, max) => min + Math.random() * (max - min);
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

  function readTheme() {
    const root = getComputedStyle(document.documentElement);
    const nextAccent = root.getPropertyValue('--accent-rgb').trim() || '147,51,234';
    const nextBright = root.getPropertyValue('--accent-bright-rgb').trim() || '233,213,255';
    const key = nextAccent + '|' + nextBright;
    if (key !== paletteKey) {
      paletteKey = key;
      accent = nextAccent;
      bright = nextBright;
    }
  }

  function makeParticle() {
    return {
      x: Math.random(), y: Math.random(), z: random(0.25, 1),
      vx: random(-0.000035, 0.000035), vy: random(-0.000045, 0.000045),
      phase: random(0, Math.PI * 2), twinkle: random(0.7, 1.35),
      size: random(0.65, 1.8)
    };
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(1, window.innerWidth);
    height = Math.max(1, window.innerHeight);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = mobile.matches ? 92 : 150;
    while (particles.length < count) particles.push(makeParticle());
    while (particles.length > count) particles.pop();
    draw(0);
    wake();
  }

  function draw(time) {
    readTheme();
    ctx.clearRect(0, 0, width, height);
    const elapsed = time * 0.00018;
    const mx = pointer.active ? pointer.x : width * 0.5;
    const my = pointer.active ? pointer.y : height * 0.42;
    const points = [];

    for (const p of particles) {
      if (!reducedMotion.matches) {
        p.x += p.vx * (1.2 - p.z * 0.35);
        p.y += p.vy * (1.2 - p.z * 0.35);
        if (p.x < -0.02) p.x = 1.02;
        if (p.x > 1.02) p.x = -0.02;
        if (p.y < -0.02) p.y = 1.02;
        if (p.y > 1.02) p.y = -0.02;
      }
      const depth = 0.45 + p.z * 0.8;
      const parallax = pointer.active && !reducedMotion.matches ? (p.z - 0.45) * 13 : 0;
      const x = p.x * width + (width * 0.5 - mx) * parallax * 0.035;
      const y = p.y * height + (height * 0.5 - my) * parallax * 0.035;
      const pulse = reducedMotion.matches ? 1 : 0.68 + 0.32 * Math.sin(elapsed * p.twinkle * 7 + p.phase);
      const radius = p.size * depth * (mobile.matches ? 0.9 : 1.1);
      const alpha = (0.22 + p.z * 0.48) * pulse;
      points.push({ x, y, radius, alpha, z: p.z });
    }

    // Fine constellation links, limited to nearby particles.
    for (let i = 0; i < points.length; i++) {
      const a = points[i];
      for (let j = i + 1; j < points.length; j++) {
        const b = points[j];
        const dx = a.x - b.x, dy = a.y - b.y;
        const distance = Math.hypot(dx, dy);
        if (distance < 104) {
          const opacity = (1 - distance / 104) * Math.min(a.alpha, b.alpha) * 0.17;
          ctx.strokeStyle = 'rgba(' + accent + ',' + opacity.toFixed(3) + ')';
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }

    // Click ripples travel through the field.
    for (let i = bursts.length - 1; i >= 0; i--) {
      const burst = bursts[i];
      const progress = clamp((time - burst.started) / 1250, 0, 1);
      const radius = progress * Math.max(width, height) * 0.72;
      ctx.beginPath();
      ctx.arc(burst.x, burst.y, radius, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(' + bright + ',' + ((1 - progress) * 0.28).toFixed(3) + ')';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      if (progress >= 1) bursts.splice(i, 1);
    }

    // Soft points with a restrained accent halo.
    for (const p of points) {
      const glowRadius = p.radius * 5.2;
      const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, glowRadius);
      glow.addColorStop(0, 'rgba(' + bright + ',' + (p.alpha * 0.28).toFixed(3) + ')');
      glow.addColorStop(0.32, 'rgba(' + accent + ',' + (p.alpha * 0.12).toFixed(3) + ')');
      glow.addColorStop(1, 'rgba(' + accent + ',0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(p.x, p.y, glowRadius, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(' + bright + ',' + clamp(p.alpha + 0.12, 0, 0.88).toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function frame(now) {
    raf = 0;
    if (!visible || document.hidden) return;
    const dt = last ? Math.min(48, now - last) : 16;
    last = now;
    draw(now);
    if (!reducedMotion.matches) raf = requestAnimationFrame(frame);
  }

  function wake() {
    if (!raf && visible && !document.hidden && !reducedMotion.matches) {
      raf = requestAnimationFrame(frame);
    }
  }

  function onPointerMove(event) {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.active = true;
    wake();
  }

  function onPointerDown(event) {
    if (reducedMotion.matches || bursts.length >= 4) return;
    bursts.push({ x: event.clientX, y: event.clientY, started: performance.now() });
    wake();
  }

  function onVisibility() {
    visible = !document.hidden;
    last = 0;
    if (visible) {
      draw(performance.now());
      wake();
    } else if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  }

  const observer = new ResizeObserver(resize);
  observer.observe(document.documentElement);
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerdown', onPointerDown, { passive: true });
  window.addEventListener('blur', () => { pointer.active = false; });
  document.addEventListener('visibilitychange', onVisibility);
  if (reducedMotion.addEventListener) reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches && raf) { cancelAnimationFrame(raf); raf = 0; }
    draw(performance.now());
    wake();
  });
  resize();
})();
