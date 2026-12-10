/* À𐌊Ọ𐌔Í𐌋Ẹ — lightweight editorial reveal motion.
   IntersectionObserver + transform/opacity only; no animation framework required. */
(() => {
  'use strict';

  const page = document.body;
  if (!page?.classList.contains('landing-page')) return;

  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const targets = [
    '.hero .badge-pill',
    '.hero h1',
    '.hero p',
    '.hero .hero-user',
    '.hero .heroactions',
    '.hero .micro',
    '.hero-stage',
    '.marquee-shell',
    '.orbit-banner',
    '.sectionhead',
    '.bento-grid > .spotlight-card',
    'footer'
  ];

  const elements = [...new Set(targets.flatMap(selector => [...page.querySelectorAll(selector)]))];
  if (!elements.length || reduceMotion || !('IntersectionObserver' in window)) return;

  document.documentElement.classList.add('lux-reveal-ready');
  elements.forEach((element, index) => {
    element.classList.add('lux-reveal');
    element.style.setProperty('--lux-reveal-delay', Math.min(index % 7, 6) * 55 + 'ms');
  });

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    });
  }, {
    root: null,
    rootMargin: '0px 0px -7% 0px',
    threshold: 0.08
  });

  elements.forEach(element => observer.observe(element));

  // Never leave content hidden if the browser backgrounds the page before the
  // observer gets its first delivery (for example, on a restored tab).
  window.addEventListener('pageshow', () => {
    if (document.visibilityState === 'visible') {
      requestAnimationFrame(() => {
        elements.forEach(element => {
          if (element.getBoundingClientRect().top < window.innerHeight * 0.94) {
            element.classList.add('is-visible');
            observer.unobserve(element);
          }
        });
      });
    }
  }, { passive: true });
})();
