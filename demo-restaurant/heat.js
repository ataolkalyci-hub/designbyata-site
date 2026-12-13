// Steam curls above the platter. The oven sits in its own square photograph.
// Both clocks follow the same in-view and dialog state as the photographs.
(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const {sin, cos, PI} = Math;
  const brush = document.createElement("canvas");
  brush.width = brush.height = 64;
  const b = brush.getContext("2d");
  if (!b) return;
  const mist = b.createRadialGradient(32,32,0,32,32,32);
  mist.addColorStop(0,"#fffae9");
  mist.addColorStop(.36,"#fffae985");
  mist.addColorStop(.72,"#fff9e71c");
  mist.addColorStop(1,"#fff9e700");
  b.fillStyle=mist;
  b.fillRect(0,0,64,64);

  function vapor(c,t) {
    // Successive points inherit the air movement at their time of release.
    for (const [x0,y0,phase,pace] of [[95,193,0,1.42],[158,177,3.3,1.18],[207,161,5.4,1.61]]) {
      for(let j=0;j<58;j++) {
        const u=j/58;
        const birth=t*pace-u*5+phase;
        const bend=sin(birth+u*1.3)+.52*sin(birth*2.1+u*1.4);
        const curl=sin(5.2*u+birth*.73);
        const x=x0+u*(18+27*bend)+curl*(4+13*u);
        const y=y0-u*141+cos(birth+u*6)*6*u;
        const radius=(7+u*23)*(1+.32*sin(birth*1.6));
        c.globalAlpha=sin(PI*Math.sqrt(u))*(.016+.058*(.5+.5*sin(birth*1.17)));
        c.drawImage(brush,x-radius,y-radius*.8,2*radius,radius*1.6);
      }
    }
  }
  function fire(c,t) {
    for(let i=0;i<8;i++) {
      const x=20+i*17, y=120-i*5, a=t*3.1+i*4.1;
      const heat=(sin(a)+sin(1.6*a)*.58+2)*.24;
      const height=17+heat*46;
      const gradient=c.createLinearGradient(x,y,x,y-height);
      gradient.addColorStop(0,"#fff6b2");
      gradient.addColorStop(.36,"#ffbc31");
      gradient.addColorStop(1,"#ff7d0c00");
      c.fillStyle=gradient;
      c.globalAlpha=.46+.38*heat;
      c.beginPath();
      c.moveTo(x-10,y);
      c.bezierCurveTo(x-9+10*sin(a),y-height*.54,x+8*cos(a),y-height*.6,x+15*sin(a*.46),y-height);
      c.quadraticCurveTo(x+12+5*cos(a),y-height*.35,x+10,y+5);
      c.fill();
    }
  }
  for(const [key,paint,w,h] of [["grove",vapor,320,208],["oven",fire,156,145]]) {
    const target=document.querySelector('[data-study="'+key+'"]');
    const canvas=document.createElement("canvas");
    canvas.setAttribute("aria-hidden","true");
    canvas.className="heat";
    canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext("2d");
    if (!ctx)continue;
    target.append(canvas);
    let frame=0, last=0, clock=1;
    function render(now) {
      frame=requestAnimationFrame(render);
      if(now-last<31)return;
      clock+=Math.min(75,now-last)/1000;
      last=now;
      ctx.clearRect(0,0,w,h);
      paint(ctx,clock);
    }
    function sync() {
      cancelAnimationFrame(frame);
      if(reduced.matches)ctx.clearRect(0,0,w,h);
      else if(target.classList.contains("in-view")&&!document.hidden) {
        last=performance.now();
        frame=requestAnimationFrame(render);
      }
    }
    new MutationObserver(sync).observe(target,{attributes:true,attributeFilter:["class"]});
    reduced.addEventListener("change",sync);
    document.addEventListener("visibilitychange",sync);
    sync();
  }
})();
