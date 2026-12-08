/* GlitchText-inspired wordmark animation, adapted for Akosile's vanilla JS pages. */
(() => {
  const stops=[[20,50],[10,60],[15,55],[25,35],[30,40],[40,20],[10,60],[15,55],[25,35],[30,40],[20,50]];
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  const band=u=>{const x=clamp(u,0,1)*(stops.length-1),i=Math.min(stops.length-2,Math.floor(x)),f=x-i;return [stops[i][0]+(stops[i+1][0]-stops[i][0])*f,stops[i][1]+(stops[i+1][1]-stops[i][1])*f];};
  const mount=root=>{
    const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false;
    let raf=0,last=0,clock=0,visible=true,event=null,alive=true;
    const write=(k,v)=>root.style.setProperty(k,v);
    const reset=()=>[['--glitch-a-top','0%'],['--glitch-a-bottom','100%'],['--glitch-b-top','0%'],['--glitch-b-bottom','100%'],['--glitch-a-x','0px'],['--glitch-b-x','0px'],['--glitch-a-y','0px'],['--glitch-b-y','0px'],['--glitch-skew','0deg'],['--glitch-a-shadow','none'],['--glitch-b-shadow','none'],['--glitch-alpha','1']].forEach(([k,v])=>write(k,v));
    const makeEvent=now=>({until:now+90+Math.random()*160,a:Math.random()*75,b:Math.random()*82,ax:(Math.random()-.5)*2,bx:(Math.random()-.5)*2,skew:(Math.random()-.5)*1.2});
    const frame=now=>{
      raf=0;if(!alive||!visible)return;
      if(reduce){reset();return;}
      const dt=last?Math.min(.1,(now-last)/1000):0;last=now;clock+=dt;
      if(!event&&Math.random()<.09)event=makeEvent(now);
      if(event&&now>event.until)event=null;
      const p=clock/3%2,q=clock/2.1%2;
      let a=band(p<1?p:2-p),b=band(q<1?q:2-q),ax=4,bx=-4,ay=0,by=0,sk=0;
      if(event){a=[event.a,Math.max(0,100-event.a-14)];b=[event.b,Math.max(0,100-event.b-9)];ax=event.ax*7;bx=event.bx*7;ay=(Math.random()-.5)*1.2;by=(Math.random()-.5)*1.2;sk=event.skew;}
      write('--glitch-a-top',a[0].toFixed(1)+'%');write('--glitch-a-bottom',a[1].toFixed(1)+'%');
      write('--glitch-b-top',b[0].toFixed(1)+'%');write('--glitch-b-bottom',b[1].toFixed(1)+'%');
      write('--glitch-a-x',ax.toFixed(2)+'px');write('--glitch-b-x',bx.toFixed(2)+'px');
      write('--glitch-a-y',ay.toFixed(2)+'px');write('--glitch-b-y',by.toFixed(2)+'px');
      write('--glitch-skew',sk.toFixed(2)+'deg');
      write('--glitch-a-shadow',(-ax/2).toFixed(2)+'px 0 #ff4d8d');write('--glitch-b-shadow',(-bx/2).toFixed(2)+'px 0 #39d9ff');
      write('--glitch-alpha',Math.random()<.012?'.72':'1');
      raf=requestAnimationFrame(frame);
    };
    const wake=()=>{if(!raf&&alive&&visible&&!reduce){last=0;raf=requestAnimationFrame(frame);}};
    const observer=typeof IntersectionObserver!=='undefined'?new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting);if(visible)wake();else{cancelAnimationFrame(raf);raf=0;}}):null;
    observer?.observe(root);wake();
    return()=>{alive=false;cancelAnimationFrame(raf);observer?.disconnect();reset();};
  };
  const start=()=>document.querySelectorAll('[data-glitch-wordmark]').forEach(mount);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
