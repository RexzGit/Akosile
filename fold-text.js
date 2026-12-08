/* FoldText — dependency-free DOM adaptation of React Bits FoldText.
   Uses the GSAP global already loaded by workspace.html. */
(function () {
  'use strict';

  const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const makeHeading = heading => {
    if (heading.dataset.foldTextReady === 'true') return;
    const text = heading.textContent.trim();
    if (!text) return;

    heading.dataset.foldTextReady = 'true';
    heading.setAttribute('aria-label', text);
    heading.textContent = '';

    const sr = document.createElement('span');
    sr.className = 'fold-text-sr-only';
    sr.textContent = text;

    const visual = document.createElement('span');
    visual.className = 'fold-text-visual';
    visual.setAttribute('aria-hidden', 'true');

    const pieces = [];
    Array.from(text).forEach((char, index) => {
      if (/\s/.test(char)) {
        const space = document.createElement('span');
        space.className = 'fold-text-space';
        space.textContent = char === ' ' ? '\u00a0' : char;
        visual.appendChild(space);
        return;
      }
      const segment = document.createElement('span');
      segment.className = 'fold-text-segment';
      const piece = document.createElement('span');
      piece.className = 'fold-text-piece';
      piece.textContent = char;
      piece.dataset.foldIndex = String(index);
      segment.appendChild(piece);
      visual.appendChild(segment);
      pieces.push(piece);
    });

    heading.append(sr, visual);
    heading._foldTextPieces = pieces;
  };

  function reveal(scope) {
    const headings = [
      ...document.querySelectorAll('.sectionhead h2'),
      ...(scope ? [...scope.querySelectorAll('.viewhead h2')] : [...document.querySelectorAll('.view.active .viewhead h2')])
    ];
    const unique = [...new Set(headings)];
    unique.forEach(makeHeading);

    unique.forEach(heading => {
      if (!heading._foldTextPieces?.length) return;
      const pieces = heading._foldTextPieces;
      if (reduceMotion() || !window.gsap) {
        pieces.forEach(piece => {
          piece.style.opacity = '1';
          piece.style.transform = 'none';
        });
        return;
      }

      window.gsap.killTweensOf(pieces);
      window.gsap.set(pieces, {
        transformOrigin: '50% 0%',
        transformPerspective: 700,
        rotationX: -92,
        opacity: 0,
        transformStyle: 'preserve-3d',
        backfaceVisibility: 'hidden'
      });
      window.gsap.to(pieces, {
        rotationX: 0,
        opacity: 1,
        duration: 0.65,
        ease: 'power3.out',
        stagger: { each: 0.028, from: 'start' },
        clearProps: 'transform,transformOrigin,transformPerspective,transformStyle,backfaceVisibility'
      });
    });
  }

  window.foldTextReveal = reveal;
  const init = () => reveal(document.querySelector('.view.active'));
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
