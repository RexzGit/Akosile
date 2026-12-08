/* Desktop pointer tilt + mobile device-orientation tilt for the ledger illustration. */
(() => {
  'use strict';
  const stage = document.getElementById('ledgerPicture');
  if (!stage || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const layers = [...stage.querySelectorAll('[data-depth]')];
  const mobile = matchMedia('(pointer: coarse), (max-width: 700px)');
  let raf = 0, aimX = 0, aimY = 0, x = 0, y = 0;
  let sensorActive = false, permissionRequested = false;
  let baseBeta = null, baseGamma = null;

  const clamp = n => Math.max(-1, Math.min(1, n));
  function paint() {
    raf = 0;
    x += (aimX - x) * .14;
    y += (aimY - y) * .14;
    stage.style.setProperty('--tilt-x', (y * -5.2).toFixed(2) + 'deg');
    stage.style.setProperty('--tilt-y', (x * 6.2).toFixed(2) + 'deg');
    stage.style.setProperty('--picture-x', ((x + 1) * 50).toFixed(1) + '%');
    stage.style.setProperty('--picture-y', ((y + 1) * 50).toFixed(1) + '%');
    layers.forEach(layer => {
      const d = Number(layer.dataset.depth || 1);
      layer.style.setProperty('--depth-x', (x * d * 4.2).toFixed(2) + 'px');
      layer.style.setProperty('--depth-y', (y * d * 3.5).toFixed(2) + 'px');
    });
    if (Math.abs(aimX - x) > .003 || Math.abs(aimY - y) > .003) raf = requestAnimationFrame(paint);
  }
  const wake = () => { if (!raf) raf = requestAnimationFrame(paint); };
  function reset() { aimX = 0; aimY = 0; wake(); }

  function pointerMove(e) {
    if (mobile.matches && sensorActive) return;
    if (e.pointerType === 'touch' && sensorActive) return;
    const r = stage.getBoundingClientRect();
    if (!r.width || !r.height) return;
    aimX = clamp(((e.clientX - r.left) / r.width) * 2 - 1);
    aimY = clamp(((e.clientY - r.top) / r.height) * 2 - 1);
    wake();
  }

  function orientation(e) {
    if (!mobile.matches || e.beta == null || e.gamma == null) return;
    if (baseBeta === null || baseGamma === null) {
      baseBeta = e.beta; baseGamma = e.gamma; sensorActive = true; reset(); return;
    }
    sensorActive = true;
    aimX = clamp((e.gamma - baseGamma) / 24);
    aimY = clamp((e.beta - baseBeta) / 24);
    wake();
  }

  async function requestOrientation() {
    if (!mobile.matches || permissionRequested) return;
    permissionRequested = true;
    try {
      const API = window.DeviceOrientationEvent;
      if (!API) return;
      // iOS requires the permission request to originate from a user gesture.
      if (typeof API.requestPermission === 'function') {
        const permission = await API.requestPermission();
        if (permission !== 'granted') return;
      }
      window.addEventListener('deviceorientation', orientation, true);
    } catch (_) {
      sensorActive = false; // Touch-position fallback remains active.
    }
  }

  function keyMove(e) {
    const step = .2;
    if (!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    if (e.key === 'ArrowLeft') aimX = clamp(aimX - step);
    if (e.key === 'ArrowRight') aimX = clamp(aimX + step);
    if (e.key === 'ArrowUp') aimY = clamp(aimY - step);
    if (e.key === 'ArrowDown') aimY = clamp(aimY + step);
    wake();
  }

  stage.addEventListener('pointermove', pointerMove, { passive: true });
  stage.addEventListener('pointerleave', () => { if (!mobile.matches) reset(); });
  stage.addEventListener('pointerdown', e => {
    if (mobile.matches) {
      requestOrientation();
      if (!sensorActive) pointerMove(e);
    }
  }, { passive: true });
  stage.addEventListener('blur', reset);
  stage.addEventListener('keydown', keyMove);

  // Android generally grants sensor events without a prompt; iOS starts on first tap.
  if (mobile.matches && window.DeviceOrientationEvent &&
      typeof window.DeviceOrientationEvent.requestPermission !== 'function') {
    window.addEventListener('deviceorientation', orientation, true);
  }
  const resetCalibration = () => {
    baseBeta = null; baseGamma = null; sensorActive = false; permissionRequested = false; reset();
  };
  if (mobile.addEventListener) mobile.addEventListener('change', resetCalibration);
  else if (mobile.addListener) mobile.addListener(resetCalibration);
})();
