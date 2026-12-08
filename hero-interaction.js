/* Pointer-responsive interaction for the ledger illustration. */
(() => {
  const stage = document.getElementById('ledgerPicture');
  if (!stage || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const layers = [...stage.querySelectorAll('[data-depth]')];
  let raf = 0, aimX = 0, aimY = 0, currentX = 0, currentY = 0;
  const clamp = (n) => Math.min(1, Math.max(-1, n));
  function paint() {
    raf = 0;
    currentX += (aimX - currentX) * .22;
    currentY += (aimY - currentY) * .22;
    stage.style.setProperty('--tilt-x', (currentY * -4.2).toFixed(2) + 'deg');
    stage.style.setProperty('--tilt-y', (currentX * 5.2).toFixed(2) + 'deg');
    stage.style.setProperty('--picture-x', ((currentX + 1) * 50).toFixed(1) + '%');
    stage.style.setProperty('--picture-y', ((currentY + 1) * 50).toFixed(1) + '%');
    layers.forEach(layer => {
      const d = Number(layer.dataset.depth || 1);
      layer.style.setProperty('--depth-x', (currentX * d * 3.4).toFixed(2) + 'px');
      layer.style.setProperty('--depth-y', (currentY * d * 2.8).toFixed(2) + 'px');
    });
    if (Math.abs(aimX-currentX)>.005 || Math.abs(aimY-currentY)>.005) raf=requestAnimationFrame(paint);
  }
  function move(e) {
    if (e.pointerType === 'touch') return;
    const r=stage.getBoundingClientRect();
    aimX=clamp(((e.clientX-r.left)/r.width)*2-1);
    aimY=clamp(((e.clientY-r.top)/r.height)*2-1);
    if(!raf) raf=requestAnimationFrame(paint);
  }
  function reset(){aimX=0;aimY=0;if(!raf)raf=requestAnimationFrame(paint);}
  function keyMove(e) {
    const d=.22, keys=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
    if(!keys.includes(e.key)) return;
    e.preventDefault();
    if(e.key==='ArrowLeft') aimX=clamp(aimX-d);
    if(e.key==='ArrowRight') aimX=clamp(aimX+d);
    if(e.key==='ArrowUp') aimY=clamp(aimY-d);
    if(e.key==='ArrowDown') aimY=clamp(aimY+d);
    if(!raf)raf=requestAnimationFrame(paint);
  }
  stage.addEventListener('pointermove',move,{passive:true});
  stage.addEventListener('pointerleave',reset);
  stage.addEventListener('blur',reset);
  stage.addEventListener('keydown',keyMove);
})();