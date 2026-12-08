/* ParticleText — lightweight vanilla-JS adaptation for the static À𐌊Ọ𐌔Í𐌋Ẹ site.
   Keeps the React Bits interaction model without introducing a React runtime. */
(() => {
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  const ease=t=>1-Math.pow(1-t,3);
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  function mount(root){
    if(root.dataset.particleReady)return;
    root.dataset.particleReady='1';
    const canvas=document.createElement('canvas');
    canvas.className='particle-text__canvas';
    canvas.setAttribute('aria-hidden','true');
    root.prepend(canvas);
    const ctx=canvas.getContext('2d');
    if(!ctx)return;
    const opts={
      color:root.dataset.color||'currentColor',
      highlight:root.dataset.highlight||'#8b9a7d',
      intro:root.dataset.intro||'gather',
      trigger:root.dataset.trigger||'hover',
      size:Number(root.dataset.particleSize)||2,
      density:Number(root.dataset.density)||4,
      scatter:Number(root.dataset.scatter)||115,
      duration:Number(root.dataset.duration)||1450,
      stagger:Number(root.dataset.stagger)||300,
      repel:Number(root.dataset.repel)||34,
      radius:Number(root.dataset.radius)||115,
      drift:Number(root.dataset.drift)||.35,
      burst:root.dataset.burst!=='false'
    };
    let particles=[],w=0,h=0,dpr=1,raf=0,visible=true,formed=false,started=0;
    let pointer={x:-1000,y:-1000,active:false},last=0,bursting=false;
    const lines=(root.dataset.text||root.querySelector('.particle-text__sr')?.textContent||root.textContent).split('\\n');
    const sample=async()=>{
      const rect=root.getBoundingClientRect();w=Math.floor(rect.width);h=Math.floor(rect.height);
      if(!w||!h)return;
      dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.floor(w*dpr);canvas.height=Math.floor(h*dpr);
      canvas.style.width='100%';canvas.style.height='100%';
      const cs=getComputedStyle(root),fontFamily=cs.fontFamily||'sans-serif';
      const fontSize=parseFloat(cs.fontSize)||48,fontWeight=cs.fontWeight||800,lineHeight=parseFloat(cs.lineHeight)||fontSize*1.05;
      try{await document.fonts.ready;}catch{}
      const off=document.createElement('canvas'),o=off.getContext('2d',{willReadFrequently:true});
      o.font=`${fontWeight} ${fontSize}px ${fontFamily}`;
      const widths=lines.map(t=>o.measureText(t).width),maxWidth=Math.max(1,...widths);
      const scale=Math.min(1,(w*.94)/maxWidth,(h*.9)/(lineHeight*lines.length));
      const fs=fontSize*scale,lh=lineHeight*scale;
      o.font=`${fontWeight} ${fs}px ${fontFamily}`;
      const measured=lines.map(t=>o.measureText(t));
      const pad=Math.max(8,fs*.08),textW=Math.max(1,...measured.map(m=>m.width)),textH=lh*lines.length;
      off.width=Math.ceil(textW+pad*2);off.height=Math.ceil(textH+pad*2);
      o.font=`${fontWeight} ${fs}px ${fontFamily}`;o.textAlign='center';o.textBaseline='middle';o.fillStyle='#fff';
      lines.forEach((t,i)=>o.fillText(t,off.width/2,pad+lh*(i+.5)));
      const data=o.getImageData(0,0,off.width,off.height).data,step=Math.max(2,opts.density);
      const targets=[];
      for(let y=0;y<off.height;y+=step)for(let x=0;x<off.width;x+=step){
        if(data[(y*off.width+x)*4+3]>55)targets.push({x:w/2-off.width/2+x,y:h/2-off.height/2+y});
      }
      const stride=Math.max(1,Math.ceil(targets.length/3600));
      particles=targets.filter((_,i)=>i%stride===0).map((p,i)=>{
        const seed=((i*9301+49297)%233280)/233280,angle=seed*Math.PI*2,dist=opts.scatter*(.25+seed*.85);
        return {...p,targetX:p.x,targetY:p.y,startX:p.x+Math.cos(angle)*dist,startY:p.y+Math.sin(angle)*dist,x:p.x+Math.cos(angle)*dist,y:p.y+Math.sin(angle)*dist,vx:0,vy:0,seed,delay:seed*opts.stagger};
      });
      formed=reduced.matches;started=performance.now();wake();
    };
    function wake(){if(!raf&&visible)raf=requestAnimationFrame(frame);}
    function frame(now){
      raf=0;if(!visible)return;
      const dt=Math.min(.04,(now-(last||now))/1000);last=now;
      const elapsed=now-started;let active=false;
      ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);ctx.setTransform(dpr,0,0,dpr,0,0);
      const base=getComputedStyle(root).color||'#171a1f';
      const highlight=opts.highlight;
      for(const p of particles){
        let tx=p.targetX,ty=p.targetY;
        if(!formed&&!reduced.matches){
          const t=clamp((elapsed-p.delay)/opts.duration,0,1),e=ease(t);
          tx=p.startX+(p.targetX-p.startX)*e;
          ty=p.startY+(p.targetY-p.startY)*e;
          if(t<1)active=true;
        }
        if(pointer.active&&!reduced.matches){
          const dx=p.x-pointer.x,dy=p.y-pointer.y,d=Math.hypot(dx,dy);
          if(d>0&&d<opts.radius){const f=Math.pow(1-d/opts.radius,2)*opts.repel;tx+=dx/d*f;ty+=dy/d*f;active=true;}
        }
        if(bursting){p.vx+=(-18*(p.x-p.targetX)-7.5*p.vx)*dt;p.vy+=(-18*(p.y-p.targetY)-7.5*p.vy)*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(Math.abs(p.x-p.targetX)+Math.abs(p.y-p.targetY)>.5)active=true;else{p.x=p.targetX;p.y=p.targetY;p.vx=p.vy=0;}}
        const follow=reduced.matches?1:1-Math.pow(.78,dt*60);
        p.x+=(tx-p.x)*follow;p.y+=(ty-p.y)*follow;
        if(formed&&opts.drift>0&&!reduced.matches){p.x+=Math.sin(now*.0008+p.seed*8)*opts.drift*.04;p.y+=Math.cos(now*.0007+p.seed*9)*opts.drift*.04;active=true;}
        const distance=Math.hypot(p.x-p.targetX,p.y-p.targetY),hot=clamp(distance/48,0,1);
        ctx.globalAlpha=.52+hot*.48;ctx.fillStyle=hot>.08?highlight:base;
        const size=opts.size*(.75+p.seed*.45);ctx.fillRect(p.x-size/2,p.y-size/2,size,size);
      }
      ctx.globalAlpha=1;
      if(!formed&&elapsed>opts.duration+opts.stagger){formed=true;}
      if(bursting&&!active)bursting=false;
      if(active||(!formed&&elapsed<opts.duration+opts.stagger)|| (formed&&opts.drift>0&&!reduced.matches))wake();
    }
    function position(e){const r=canvas.getBoundingClientRect();pointer.x=e.clientX-r.left;pointer.y=e.clientY-r.top;}
    canvas.addEventListener('pointerenter',e=>{position(e);pointer.active=true;if(opts.trigger==='hover')replay();wake();});
    canvas.addEventListener('pointermove',e=>{position(e);pointer.active=true;wake();});
    canvas.addEventListener('pointerleave',()=>{pointer.active=false;wake();});
    canvas.addEventListener('pointerdown',e=>{
      if(!opts.burst||reduced.matches)return;position(e);
      for(const p of particles){const dx=p.x-pointer.x,dy=p.y-pointer.y,d=Math.hypot(dx,dy),r=170;if(d<r&&d>0){const f=(1-d/r)*opts.scatter*2;p.vx+=dx/d*f;p.vy+=dy/d*f;}}
      bursting=true;wake();
    });
    canvas.addEventListener('click',()=>{if(opts.trigger==='click')replay();});
    function replay(){formed=false;started=performance.now();particles.forEach(p=>{p.x=p.startX;p.y=p.startY;p.vx=p.vy=0;});wake();}
    const ro=new ResizeObserver(()=>sample());ro.observe(root);
    const io=new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible)wake();else if(raf){cancelAnimationFrame(raf);raf=0;}});io.observe(root);
    reduced.addEventListener?.('change',e=>{if(e.matches){formed=true;wake();}else replay();});
    document.fonts?.ready.then(()=>sample());
    sample();
  }
  const init=()=>document.querySelectorAll('.particle-text').forEach(mount);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
