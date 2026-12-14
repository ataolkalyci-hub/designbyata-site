// Canvas coordinates follow the photograph, even when the plate is enlarged or re-cropped.
(() => {
  if (!CSS.supports("width", "1cqw")) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const viewer = document.querySelector("#lightbox");
  const frame = viewer.querySelector(".plate-frame");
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
  b.fillStyle = mist;
  b.fillRect(0,0,64,64);

  function vapor(c,t) {
    // Drift depends on the air movement when each wisp left the hot fish.
    for (const [x0,y0,phase,pace] of [[119,134,0,1.42],[150,126,3.3,1.18],[187,117,5.4,1.61]]) {
      for (let j=0;j<52;j++) {
        const u=j/52;
        const birth=t*pace-u*5+phase;
        const bend=sin(birth+u*1.3)+.52*sin(birth*2.1+u*1.4);
        const curl=sin(5.2*u+birth*.73);
        const x=x0+u*(10+18*bend)+curl*(3+8*u);
        const y=y0-u*104+cos(birth+u*6)*5*u;
        const radius=(4+u*14)*(1+.28*sin(birth*1.6));
        c.globalAlpha=sin(PI*Math.sqrt(u))*(.027+.086*(.5+.5*sin(birth*1.17)));
        c.drawImage(brush,x-radius,y-radius*.8,2*radius,radius*1.6);
      }
    }
    // The rim and stem of the glass catch the sun at different times.
    glints(c,t,[[272,44,5],[281,78,7],[263,108,3]]);
  }

  function fire(c,t,image) {
    // Only resample the original flame above the sloping log in oven.webp (621 × 621).
    // The hands, stone arch and wood stay stationary.
    for (let x=462; x<621; x+=2) {
      const base = 196 + (x-462)*.214;
      const strength = Math.min(1,(x-462)/55);
      const air = sin(t*4.9-x*.048)+.54*cos(t*7+x*.11)+.26*sin(t*10.1-x*.15);
      const lift = strength*(9*air+4);
      c.drawImage(image, x, 87, 2, base-87, x-405, -1-lift, 2, base-87+lift);
    }
    c.globalCompositeOperation = "lighter";
    for (const [x,y,w] of [[48,193,22],[82,178,19],[143,193,30],[185,181,21]]) {
      c.globalAlpha = .14 + .08*sin(3.4*t+x) + .04*sin(7.2*t+y);
      c.drawImage(brush,x-w,y-w,w*2,w*2);
    }
    c.globalCompositeOperation = "source-over";
    c.globalAlpha = 1;
  }

  function glints(c,t,points) {
    for (const [x,y,r] of points) {
      const light = .5 + .5*cos(t*1.45 + x*.19 + sin(y+t*.71));
      c.globalAlpha = .67*light**4;
      c.drawImage(brush,x-r+light,y-r,r*2,r*2);
      c.globalAlpha *= .24;
      c.drawImage(brush,x-3*r,y-3*r,r*6,r*6);
    }
  }

  // Highlights in the olive oil, on the citrus, and in the candle glass.
  const highlights = {
    olive: [[117,177,6],[126,161,4],[142,148,6],[203,184,4],[173,251,5],[233,239,6]],
    pistachio: [[104,242,6],[126,256,4],[151,259,4],[164,155,6],[236,231,5],[204,91,5]],
    table: [[317,261,17],[317,258,5],[267,241,5],[83,206,8],[88,203,4]],
  };
  const scenes = new Map();
  function mount(target) {
    const image = target.querySelector("img");
    const key = target.dataset.study || target.dataset.scene;
    const negative = document.createElement("span");
    negative.className = "exposure";
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden","true");
    const firebox = key === "oven";
    canvas.width = firebox ? 216 : key === "grove" ? 320 : 375;
    canvas.height = firebox ? 230 : key === "grove" ? 213 : 375;
    if (firebox) canvas.className = "fire";
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    target.classList.add("shot");
    image.replaceWith(negative);
    negative.append(image,canvas);
    const paint = key === "grove" ? vapor : firebox ? fire : (c,t) => glints(c,t,highlights[key]);
    scenes.set(target,{paint,ctx,image,time:1});
  }
  let tick, last = 0;
  let active = [];
  function draw(now) {
    tick = requestAnimationFrame(draw);
    const dt = now-last;
    if (dt < 31) return;
    last = now;
    for (const scene of active) {
      const {ctx,image} = scene;
      if (!image.naturalWidth) continue;
      scene.time += Math.min(dt,75)/1000;
      ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
      scene.paint(ctx,scene.time,image);
    }
  }
  function sync() {
    const live = !reduced.matches && !document.hidden;
    for (const plate of frame.querySelectorAll(".plate-print")) {
      if (!scenes.has(plate)) mount(plate);
      plate.classList.toggle("in-view",live && viewer.open);
    }
    active = [];
    for (const [target,scene] of scenes) {
      if (!target.isConnected) scenes.delete(target);
      else if (live && target.classList.contains("in-view")) active.push(scene);
    }
    cancelAnimationFrame(tick);
    if (active.length) tick = requestAnimationFrame(draw);
  }
  const observer = new MutationObserver(sync);
  for (const target of document.querySelectorAll("[data-study]")) {
    mount(target);
    observer.observe(target,{attributes:true,attributeFilter:["class"]});
  }
  observer.observe(frame,{childList:true});
  observer.observe(viewer,{attributes:true,attributeFilter:["open"]});
  reduced.addEventListener("change",sync);
  document.addEventListener("visibilitychange",sync);
  sync();
})();
