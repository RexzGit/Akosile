/* TechText — framework-free port of the React Bits interaction for À𐌊Ọ𐌔Í𐌋Ẹ. */
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function mount(el) {
    if (el.dataset.techMounted) return;
    el.dataset.techMounted = 'true';
    const text = el.dataset.techText || el.textContent.trim() || 'Your workspace';
    const canvas = document.createElement('canvas');
    canvas.className = 'tech-text-canvas';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', text);
    canvas.setAttribute('aria-hidden', 'false');
    el.textContent = '';
    el.append(canvas);
    const ctx = canvas.getContext('2d');
    if (!ctx) { el.textContent = text; return; }
    const pointer = { x: -1000, y: -1000, inside: false };
    let glyphs = [], width = 1, height = 1, dpr = 1, raf = 0, last = 0, clock = 0, active = -1, frame = null;
    const accent = '#78e0b0';
    const font = () => getComputedStyle(el).font;
    function layout() {
      const r = el.getBoundingClientRect();
      width = Math.max(1, r.width); height = Math.max(1, r.height);
      dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
      canvas.style.width = width + 'px'; canvas.style.height = height + 'px';
      const f = font();
      ctx.font = f;
      const total = ctx.measureText(text).width;
      const scale = Math.min(1, (width * .94) / Math.max(1,total));
      const size = parseFloat(getComputedStyle(el).fontSize) * scale;
      const family = getComputedStyle(el).fontFamily;
      const weight = getComputedStyle(el).fontWeight;
      ctx.font = weight + ' ' + size + 'px ' + family;
      const m = ctx.measureText(text);
      const spacing = size * -.05;
      const chars = Array.from(text);
      const measured = chars.map(ch => ctx.measureText(ch).width + spacing);
      const totalWidth = measured.reduce((a,b)=>a+b,0) - spacing;
      let x = (width-totalWidth)/2;
      const baseline = (height - (m.actualBoundingBoxAscent+m.actualBoundingBoxDescent))/2 + m.actualBoundingBoxAscent;
      glyphs = chars.map((ch,i)=>{ const w=measured[i]-spacing; const g={ch,x,w,offset:0,velocity:0}; x+=measured[i]; return g; });
      frame = null;
    }
    function hit(x,y) {
      if (y < height*.12 || y > height*.9) return -1;
      return glyphs.findIndex(g => x >= g.x-3 && x <= g.x+g.w+3);
    }
    function draw(now) {
      raf = 0;
      const dt = Math.min(.04, last ? (now-last)/1000 : 1/60); last=now; clock+=dt;
      const f = getComputedStyle(el);
      const ink = f.color;
      const sweepX = width * (.5 - .5 * Math.cos(clock * .45));\n      const activeNow = pointer.inside ? hit(pointer.x,pointer.y) : (!reduce ? hit(sweepX,height*.52) : -1);
      if (activeNow !== active) active=activeNow;
      const fontString = ctx.font;
      ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,canvas.width,canvas.height);
      ctx.setTransform(dpr,0,0,dpr,0,0);
      ctx.font=fontString; ctx.textBaseline='alphabetic'; ctx.textAlign='left';
      const metrics=ctx.measureText(text);
      const size=parseFloat(f.fontSize);
      const baseline=(height-(metrics.actualBoundingBoxAscent+metrics.actualBoundingBoxDescent))/2+metrics.actualBoundingBoxAscent;
      glyphs.forEach((g,i)=>{
        if (!reduce && Math.abs(g.offset)>.1) {
          g.velocity += (-320*g.offset-34*g.velocity)*dt;
          g.offset += g.velocity*dt;
        } else if (reduce) { g.offset=0; g.velocity=0; }
        const x=g.x, y=baseline+g.offset;
        ctx.globalAlpha=1; ctx.fillStyle=ink;
        if(i!==active) ctx.fillText(g.ch,x,y);
        else {
          ctx.save(); ctx.globalCompositeOperation='source-over';
          ctx.fillText(g.ch,x,y);
          ctx.globalCompositeOperation='destination-out';
          ctx.fillText(g.ch,x,y);
          ctx.restore();
          ctx.save(); ctx.strokeStyle=ink; ctx.lineWidth=1.35; ctx.setLineDash([4,2]);
          ctx.strokeText(g.ch,x,y); ctx.restore();
        }
      });
      if(active>=0 && !reduce) {
        const g=glyphs[active], x1=g.x-7, x2=g.x+g.w+7, y1=baseline-size*.83-7+g.offset, y2=baseline+size*.18+7+g.offset;
        ctx.strokeStyle=accent; ctx.fillStyle=accent; ctx.lineWidth=1;
        ctx.strokeRect(x1,y1,x2-x1,y2-y1);
        [[x1,y1],[x2,y1],[x2,y2],[x1,y2]].forEach(([x,y])=>ctx.fillRect(x-2,y-2,4,4));
        ctx.font='10px ui-monospace,monospace'; ctx.fillText(g.ch+'  '+Math.round(g.w)+' px',x1,y1-8);
        for(let k=0;k<7;k++){ const t=clock*(.6+k*.04)+k*.73; const x=x1+((Math.sin(t)*.5+.5)*(x2-x1)); const y=y1+((Math.cos(t*1.3)*.5+.5)*(y2-y1)); ctx.globalAlpha=.45+.5*Math.sin(t*2)**2; ctx.fillRect(Math.round(x),Math.round(y),2,2); }
        ctx.globalAlpha=1;
      }
      if(!reduce && !pointer.inside) {
        const sweepX=width*(.5-.5*Math.cos(clock*.45));
        const i=hit(sweepX,height*.52);
        if(i>=0){ ctx.strokeStyle=accent; ctx.globalAlpha=.18; ctx.strokeText(glyphs[i].ch,glyphs[i].x,baseline); ctx.globalAlpha=1; }
      }
      const moving=glyphs.some(g=>Math.abs(g.offset)>.1||Math.abs(g.velocity)>.5);
      if((pointer.inside || moving || !reduce) && !document.hidden) raf=requestAnimationFrame(draw);
    }
    function wake(){ if(!raf && !document.hidden) raf=requestAnimationFrame(draw); }
    function locate(e){const r=canvas.getBoundingClientRect();pointer.x=e.clientX-r.left;pointer.y=e.clientY-r.top;}
    canvas.addEventListener('pointermove',e=>{locate(e);pointer.inside=true;wake();});
    canvas.addEventListener('pointerenter',e=>{locate(e);pointer.inside=true;wake();});
    canvas.addEventListener('pointerleave',()=>{pointer.inside=false;wake();});
    canvas.addEventListener('pointerdown',e=>{locate(e);const i=hit(pointer.x,pointer.y);if(i>=0&&!reduce){const kickBase=Math.max(500,parseFloat(getComputedStyle(el).fontSize)*7);glyphs[i].velocity-=kickBase;for(let d=1;d<glyphs.length;d++){const kick=Math.max(0,kickBase*Math.pow(.62,d));if(kick<20)break;[i-d,i+d].forEach(j=>{if(glyphs[j])glyphs[j].velocity-=kick;});}}wake();});
    const observer=new ResizeObserver(()=>{layout();wake();}); observer.observe(el);
    document.fonts?.ready.then(()=>{layout();wake();});
    document.addEventListener('visibilitychange',wake);
    layout(); wake();
  }
  document.querySelectorAll('[data-tech-text]').forEach(mount);
})();