// Horizontal cylindrical photographs, with one entrance per visit. The second
// copy is decorative. A full turn changes the origin, never the photograph.
(() => {
  const host = document.getElementById("walkthrough");
  const find = (selector) => host.querySelector(selector);
  const suite = find(".suite"), look = find(".look"), modal = find("dialog");
  const door = find(".portal"), expand = find(".expand"), again = find(".again");
  const guide = find(".room-guide"), stops = [...guide.querySelectorAll("[data-angle]")];
  let track=find(".surround");
  const photo = track.firstElementChild;
  const catalogue = document.querySelector("#catalogue");
  const reduced = window.studioMotion?.reduced ?? matchMedia("(prefers-reduced-motion: reduce)");
  const wrap = (x) => x - Math.floor(x);
  const distance = (x) => wrap(x + 0.5) - 0.5;
  const ease = (x) => 0.5 - 0.5 * Math.cos(Math.PI * x);
  const curve = "cubic-bezier(.22,1,.36,1)";
  const salon = Number(stops[1].dataset.angle);
  const tower = host.dataset.tour === "tower";
  const entranceAngle = (progress) => salon - .052 * (1 - ease(progress ** 1.18));
  let dolly = 1, pitch = 0, returning = null, fromCover = false;
  let halfView, halfOpening, offset;
  const wave = window.studioMotion?.wave ?? "cubic-bezier(.37,0,.63,1)";
  let still = reduced.matches, index=0, intent=0;
  let angle = salon, zoom = 1, width = 1, lift=0, flight = 0, turn, lens, touch, speed = 0;
  let frame, last, steered = false, visible = false, ready = false, started = false;
  let places, sway, dissolve, previous;
  let streams = [], elapsed = 0, wetFrame = 0, wetLast = 0;


  const quiet = (duration) => ({duration,direction:"alternate",iterations:Infinity,easing:wave});
  const daylight = find(".room-light").animate(
    [{ transform: "translateX(-30%)" }, { transform: "translateX(30%)" }], quiet(11800),
  );
  daylight.pause();
  // The spout is at (1045, 331) on the 2116 × 724 spa photograph. Only
  // small area receives spray above the pool’s moving reflections.
  function spill(detail) {
    const tile = document.createElement("canvas");
    tile.width = 212;
    tile.height = 178;
    detail.append(tile);
    const ctx = tile.getContext("2d");
    if (!ctx) return null;
    const jets = [-41, -32, -27, -22, -11, -6, 0, 7, 12, 18, 26, 32, 38];
    const mist = Array.from({ length: 34 }, (_, i) => ({
      x: 23 * Math.sin(i * 16.33),
      speed: 0.86 + (i % 8) / 9,
      dx: 34 * Math.cos(i * 2.37),
      rise: 8 + (i % 7) * 1.3,
    }));
    function draw(time) {
      ctx.clearRect(0, 0, 212, 178);
      ctx.lineCap = "round";
      ctx.strokeStyle = ctx.fillStyle = "#fff6d8";
      for (const [i, x] of jets.entries()) {
        for (let j = 0; j < 4; j++) {
          const age = wrap(time * (1.18 + 0.14 * Math.sin(38 * i)) + j / 4 + 1.78 * i);
          const y = 8 + age * (38 + 89 * age);
          const start = 106 + x * (1 - 0.29 * age) + 1.8 * Math.sin(age * 9 + i + time);
          ctx.globalAlpha = 0.42 * Math.sin(age * Math.PI);
          ctx.lineWidth = 0.9 + (i % 3) * 0.5;
          ctx.beginPath();
          ctx.moveTo(start, y);
          ctx.lineTo(start - x * 0.023, y + 3 + age * 10);
          ctx.stroke();
        }
      }
      for (const [i, drop] of mist.entries()) {
        const a = wrap(time * drop.speed + i * 0.271);
        ctx.globalAlpha = 0.56 * (1 - a);
        ctx.fillRect(106 + drop.x + a * drop.dx, 135 - drop.rise * 4 * a * (1 - a) + i % 7, 1.4, 1.6);
      }
      for (let i = 0; i < 4; i++) {
        const a = wrap(time * 0.38 + i / 4);
        ctx.globalAlpha = 0.32 * Math.sin(a * Math.PI) ** 2;
        ctx.lineWidth = 1.5 - 0.6 * a;
        ctx.beginPath();
        ctx.ellipse(106, 140, 20 + 84 * a, 5 + 14 * a, 0, 0.2, 2.92);
        ctx.stroke();
      }
    }
    return draw;
  }

  function ripple(now) {
    wetFrame = requestAnimationFrame(ripple);
    if(now - wetLast < 32) return;
    elapsed += Math.min(now - wetLast, 75) / 1000;
    wetLast = now;
    for(const draw of streams) draw(elapsed);
  }
  function drift() {
    const exposed = visible && !document.hidden && !still && !catalogue?.open;
    const playing = exposed && !touch && flight === 1 && !returning;
    // The bay stays alive through the threshold and while looking around.
    const lit = tower && !index ? exposed && started : playing;
    suite.classList.toggle("awake",lit);
    if (lit && streams.length) {
      if (!wetFrame) {
        wetLast = performance.now();
        wetFrame = requestAnimationFrame(ripple);
      }
    } else {
      cancelAnimationFrame(wetFrame);
      wetFrame = 0;
    }
    for (const animation of [daylight,sway]) {
      if(!animation)continue;
      if (playing) animation.play();
      else animation.pause();
    }
    if (dissolve) {
      if(visible&&!document.hidden)dissolve.play();
      else dissolve.pause();
    }
  }
  function breathe() {
    sway?.cancel();
    const sea = track.classList.contains("offshore");
    const arc = places ? (sea ? 0.96 : 1.68) : 1.35;
    sway=track.animate([{translate:"0 0"},{translate:"-"+arc+"% "+(sea?"-0.45%":"0")}],quiet(13500+index*1277));
    sway.pause();
    drift();
  }
  function paint() {
    track.style.transform = "translate(-50%,-50%) scale(" + zoom * dolly + ") translate(" +
      -wrap(angle-.5)*100 + "%," + (lift + pitch) + "%)";
    if(index===0){
      for(const stop of stops){
        const active=String(Math.abs(distance(angle-Number(stop.dataset.angle)))<.085);
        if(stop.getAttribute("aria-pressed")!==active)stop.setAttribute("aria-pressed",active);
      }
    }
  }
  function resize() {
    width=track.offsetWidth || 1;
    if (tower && door) {
      // Frame once per resize. The portrait shot passes one full-size
      // jamb. In landscape retain enough overscan for the lateral step.
      const w = suite.clientWidth, h = suite.clientHeight;
      const span = Math.max(w * 1.075, h * 1.82);
      halfView = w / 2;
      halfOpening = span * .2226;
      offset = w < h ? halfOpening - .14 * w : .032 * w;
      door.style.width = span + "px";
    }
    paint();
  }
  function reveal() {
    if(!guide.hidden)return;
    guide.hidden=false;
    if(places)places.tray.hidden=false;
    suite.classList.add("entered");
  }
  // The near jamb passes the lens before the view settles on the bay.
  // The shot is independent of the user's zoom, so taking the controls
  // halfway through a move doesn't jump to the final photograph.
  function approachBay(dt) {
    let back = 0;
    if (returning) {
      returning.t = Math.min(1, returning.t + dt / returning.duration);
      back = 1 - ease(returning.t);
      flight = returning.from * back;
      zoom = 1 + (returning.zoom - 1) * back;
      lift = returning.lift * back;
      if (!back) returning = null;
    } else {
      flight = Math.min(1, flight + dt / (steered ? 1650 : 4460));
    }
    const progress = ease(flight);
    const remaining = 1 - progress;
    // Project the doorway and the far room from different depths. Keep
    // the ceiling and floor beyond the two edges of the widening aperture.
    dolly = 1 - .31 * remaining ** 2.55;
    pitch = -2.1 * remaining ** 2 - 3.4 * progress ** 2;
    const near = 1 / (1 - .855 * progress);
    const lateral = offset * remaining ** 2;
    // The aperture is 63.63% of a 106%-high sheet. Reveal the controls
    // as soon as both the lintel and the closer upright leave the frame.
    door.hidden = near * .6363 * 1.06 > 1.01 && near * halfOpening > halfView + lateral + 2;
    if (!door.hidden)
      door.style.transform = "translateX(" + lateral + "px) scale(" + near + ")";
    if (!steered) {
      angle = entranceAngle(flight);
      if (returning) angle += back * returning.offset;
    }
    if (door.hidden) reveal();
    if (flight === 1 && !returning) { fromCover = false; drift(); }
  }
  function takeControl() {
    if (returning) {
      returning = null;
      drift();
    }
    steered = true;
  }
  function move(dt) {
    if (tower && (flight < 1 || returning)) approachBay(dt);
    else if(flight<1){
      flight=Math.min(1,flight+dt/3900);
      const approach=ease(flight);
      door.style.transform="scale("+1/(1-.81*approach)+")";
      door.hidden=approach>.73;
      zoom=.67+.33*(1-(1-approach)**2);
      if(!steered)angle=salon-.024*(1-approach);
      if(door.hidden)reveal();
      if(flight===1)drift();
    }
    if(turn){
      turn.t=Math.min(1,turn.t+dt/turn.duration);
      angle=turn.start+ease(turn.t)*turn.delta;
      if(turn.t===1)turn=null;
    } else if(speed&&!touch){
      angle+=speed*dt;
      speed*=Math.exp(-dt/225);
      if(Math.abs(speed)<.000002)speed=0;
    }
    if(lens){
      lens.t=Math.min(1,lens.t+dt/560);
      zoom=lens.from+(lens.to-lens.from)*ease(lens.t);
      lift=lens.top*(1-ease(lens.t));
      if(lens.t===1)lens=null;
    }
    paint();
  }
  function tick(now) {
    frame=null;
    if(!visible||document.hidden||still)return;
    // A timed entrance or turn follows elapsed visible time. Only
    // pointer inertia needs a bounded integration step on a slow device.
    const dt = last ? Math.max(0, now - last) : 0;
    move(flight < 1 || returning || turn || lens ? dt : Math.min(dt,60));
    last=now;
    run();
  }
  function run() {
    if(!ready || !started || !visible || document.hidden || frame || still)return;
    if(flight<1||returning||turn||lens||(speed&&!touch)) {
      // Count from the input, including the wait for the first paint.
      if (!last) last = performance.now();
      frame=requestAnimationFrame(tick);
    } else last=0;
  }
  function finish(){
    fromCover = false;
    flight=zoom=dolly=1;
    pitch=tower && !index ? -3.4 : 0;
    returning=null;
    if(door)door.hidden=true;
    turn=lens=null;
    speed=lift=0;
    places?.magnify.setAttribute("aria-pressed","false");
    reveal();
    paint();
  }
  function go(target) {
    speed=0;
    takeControl();
    if(still){angle=target;paint();}
    else {
      const delta=distance(target-angle);
      turn={t:0,start:angle,delta,duration:Math.min(1450,440+3000*Math.abs(delta))};
      run();
    }
  }
  function rotate(sign) {
    go((turn?turn.start+turn.delta:angle)+sign/12);
  }
  function magnify() {
    if (tower) takeControl();
    else if(flight<1)finish();
    const to=(lens?.to??zoom)>1?1:1.32;
    places.magnify.setAttribute("aria-pressed",String(to>1));
    if(still){zoom=to;lift=0;paint();return;}
    lens={t:0,from:zoom,to,top:lift};
    run();
  }
  stops.forEach((btn)=>(btn.onclick=()=>go(Number(btn.dataset.angle))));
  look.onkeydown=(e)=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    const sign={ArrowLeft:-1,ArrowRight:1}[e.key];
    if(sign)rotate(sign);
    else if(e.key==="Home"){
      if(index!==0)visit(0);
      else go(salon);
    }
    else if(places&&["Enter","+","-","="].includes(e.key)){
      if(e.key==="Enter"||(e.key==="-")===(zoom>1))magnify();
    }
    else if(zoom>1&&(e.key==="ArrowUp"||e.key==="ArrowDown")){
      lift=Math.max(-10,Math.min(10,lift+(e.key==="ArrowUp"?3:-3)));
      paint();
    } else return;
    e.preventDefault();
  };
  look.onpointerdown=(e)=>{
    if(!ready||!e.isPrimary||e.button!==0)return;
    look.setPointerCapture(e.pointerId);
    touch={id:e.pointerId,x:e.clientX,y:e.clientY,t:e.timeStamp};
    speed=0;
    drift();
  };
  look.onpointermove=(e)=>{
    if(touch?.id!==e.pointerId)return;
    const dx=touch.x-e.clientX,dy=touch.y-e.clientY;
    if(!touch.moving){
      if(Math.max(Math.abs(dx),Math.abs(dy))<4||(zoom<=1&&Math.abs(dx)<Math.abs(dy)))return;
      takeControl();
      touch.moving=true;
      turn=null;
      if(!tower && flight<1)finish();
    }
    const change=dx/(width*zoom*dolly);
    angle+=change;
    if(zoom>1&&!lens)lift=Math.max(-10,Math.min(10,lift-dy/width*220));
    const dt=Math.max(7,e.timeStamp-touch.t);
    speed=still?0:Math.max(-.00054,Math.min(.00054,change/dt));
    touch.x=e.clientX;touch.y=e.clientY;touch.t=e.timeStamp;
    paint();
  };
  look.onlostpointercapture=(e)=>{
    if(touch?.id!==e.pointerId)return;
    if(e.timeStamp-touch.t>80)speed=0;
    touch=null;
    drift();run();
  };

  function replay(){
    if (tower && !still && door?.naturalWidth) {
      if (returning || flight < .08) return;
      // Retrace the current view to the entrance without a blackout.
      returning = {
        from: flight, zoom, lift, offset: distance(angle - entranceAngle(flight)),
        t: 0, duration: 700 + 760 * flight,
      };
      turn = lens = null;
      speed = 0;
      steered = false;
      places?.magnify.setAttribute("aria-pressed", "false");
      drift();
      run();
      return;
    }
    finish();
    if(still||!door?.naturalWidth)return;
    look.animate([{opacity:.35},{opacity:1}],{duration:900,easing:curve});
    flight=0;steered=false;
    drift();move(0);run();
  }
  if(again)again.onclick=()=>{
    if(index)visit(0,true);
    else { intent++; places?.pending(null); replay(); }
  };

  // Keep a fully decoded, usable image underneath until the new one is ready.
  function clearFade() {
    dissolve?.cancel();
    previous?.remove();
    dissolve=previous=null;
  }
  // Cut around the wheel, handrails, pool edges and jetty so they never
  // sway with their own reflections.
  const water = {
    spa: {bounds:[.244,.613,.744,.825], amount:.67,
      clip:"polygon(20% 0,80% 0,100% 100%,0 100%)"},
    pool: {bounds:[.147,.61,.784,.962], amount:.91,
      clip:"polygon(0 0,48% 20%,100% 15%,93% 57%,72% 88%,52% 97%,33% 93%,14% 75%,0 38%)"},
    garden: {bounds:[.416,.52,.56,.595],amount:.38,
      clip:"polygon(0 0,100% 0,100% 83%,69% 80%,69% 39%,29% 39%,29% 86%,0 70%)"},
    loggia: {bounds:[.39,.475,.724,.541],amount:.42},
    // Separate port and starboard exposures preserve the thin lifelines.
    // Their local bounds also keep the central deck out of the pixel budget.
    helm: [
      {bounds:[.006,.436,.104,.9], amount:.7, clip:"polygon(0 0,100% 0,100% 96%,0 99%)"},
      {bounds:[.897,.436,.994,.9], amount:.7, clip:"polygon(0 0,100% 0,100% 99%,0 96%)"},
      {bounds:[.114,.433,.393,.626], amount:.61,
        clip:"polygon(0 0,100% 0,90% 50%,73% 29%,47% 80%,43% 87%,25% 10%,23% 10%,23% 85%,0 69%)"},
      {bounds:[.612,.433,.888,.626], amount:.61,
        clip:"polygon(0 0,100% 0,100% 70%,65% 96%,29% 32%,10% 35%)"},
    ],
    bow: [
      {bounds:[.113,.45,.45,.795],amount:.74,
        clip:"polygon(0 0,100% 0,100% 14%,76% 49%,56% 80%,47% 94%,38% 94%,23% 76%,10% 50%,0 35%)"},
      {bounds:[.539,.45,.887,.795],amount:.74,
        clip:"polygon(0 0,100% 0,100% 35%,90% 50%,70% 84%,62% 95%,51% 95%,32% 65%,23% 52%,0 14%)"},
    ],
  };
  // Cut the launch from the original exposure. The 240 × 26 strip sits
  // behind three panes of glass, at x=1050, y=373 on the unrolled room.
  function crossing(details) {
    const strip = document.createElement("canvas");
    strip.width = 240;
    strip.height = 26;
    strip.className = "passage";
    const twin = strip.cloneNode();
    const ctx = strip.getContext("2d"), repeat = twin.getContext("2d");
    if (!ctx || !repeat) return;
    details[0].append(strip);
    details[1].append(twin);

    // Fill only the old hull and wake from the water above and below.
    // Keeping the samples in the same column preserves the glass joints.
    const sea = strip.cloneNode();
    const clean = sea.getContext("2d");
    if (!clean) return;
    clean.drawImage(photo, 1050,373,240,26, 0,0,240,26);
    const patch = clean.getImageData(0,0,240,26);
    const px = patch.data;
    const native = px.slice();
    for (let x = 0; x < 240; x++) {
      const hull = x > 67 && x < 101;
      const line = Math.round(15 - .046 * (x - 85));
      const top = hull ? 4 : line - 4, bottom = hull ? 21 : line + 4;
      const first = (top * 240 + x) * 4, last = (bottom * 240 + x) * 4;
      for (let y = 0; y < 26; y++) {
        const i = (y * 240 + x) * 4;
        if (x < 68 || y <= top || y >= bottom) {
          px[i + 3] = 0;
          continue;
        }
        const v = (y - top) / (bottom - top);
        for (let c = 0; c < 3; c++) {
          const mid = native[first+c] * (1-v) + native[last+c] * v;
          // Preserve the fine surface texture inside the vacated hull.
          px[i+c] = hull && (y < 6 || y > 16)
            ? .45 * mid + .55 * native[i + 36*4 + c] : mid;
        }
      }
    }
    clean.putImageData(patch,0,0);
    const cut = new Path2D("M-15 -4L-6 -5L-1 -9L3 -8L6 -5L10 -5L15 0L5 3L-11 3Z");
    const glass = new Path2D();
    glass.rect(4,0,34,26);
    glass.rect(46,0,98,26);
    glass.rect(154,0,86,26);
    ctx.clip(glass);
    return time => {
      const travel = (time * 4.8 + 184) % 372 - 184;
      const x = 85 - travel, y = 15 + .046 * travel + .28 * Math.sin(time * 1.6);
      ctx.clearRect(0,0,240,26);
      ctx.drawImage(sea,0,0);
      ctx.save();
      ctx.translate(x,y);
      const wake = ctx.createLinearGradient(9,0,168,0);
      wake.addColorStop(0,"rgba(255,250,224,.88)");
      wake.addColorStop(.44,"rgba(244,246,224,.45)");
      wake.addColorStop(1,"rgba(238,249,238,0)");
      ctx.strokeStyle = wake;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(8,0);
      for (let n = 14; n <= 168; n += 4)
        ctx.lineTo(n,(10-n)*.046 + .38*Math.sin(n*.33 - time*1.7));
      ctx.stroke();
      ctx.clip(cut);
      ctx.drawImage(photo,1120,379,30,12,-15,-9,30,12);
      ctx.restore();
      repeat.clearRect(0,0,240,26);
      repeat.drawImage(strip,0,0);
    };
  }

  function dress(strip,img,scene) {
    const copy=img.cloneNode();
    copy.alt="";
    copy.setAttribute("aria-hidden","true");
    for(const key of ["alt","tr","es"])delete copy.dataset[key];
    copy.loading="eager";
    strip.append(copy);
    streams = [];
    if(!scene)return;
    strip.dataset.photo=scene.id;
    if(scene.id==="helm"||scene.id==="bow"){
      strip.style.aspectRatio=img.naturalWidth+"/"+img.naturalHeight;
      strip.classList.add("offshore");
    }
    // Overlays are tied to the plate, so a reflection stays on its window
    // regardless of heading. Mirror them on the second copy at the wrap.
    for(let i=0;i<2;i++){
      const detail=document.createElement("i");
      detail.className="local-light";
      detail.setAttribute("aria-hidden","true");
      strip.append(detail);
    }
    const details = strip.querySelectorAll(".local-light");
    const patches = tower && scene.id === "lounge" ? window.photoSurface?.lounge : water[scene.id];
    if (patches) {
      for (const patch of [patches].flat()) {
        const draw = window.photoSurface?.refract(copy, details[0], () => patch, details[1]);
        if (draw) streams.push(draw);
      }
    }
    if (tower && scene.id === "lounge") {
      for (const detail of details) {
        const reflection = document.createElement("span");
        reflection.className = "walnut";
        detail.append(reflection);
      }
      const launch = crossing(details);
      if (launch) streams.push(launch);
    }
    if (scene.id === "spa") {
      for (const detail of details) {
        const draw = spill(detail);
        if (draw) streams.push(draw);
      }
    }
  }
  const sizeObserver=new ResizeObserver(resize);
  async function visit(to, entrance=false, heading) {
    const key=++intent;
    const room=places.scenes[to];
    if(to===index){
      places.pending(null);
      go(heading ?? room.angle);
      return;
    }
    const img=to?new Image():photo;
    if(to){img.alt="";img.decoding="async";img.src=room.src;}
    places.pending(to);
    try {await img.decode();}
    catch {if(key===intent)places.fault();return;}
    if(key!==intent)return;
    clearFade();
    sizeObserver.unobserve(track);
    previous=track;
    previous.setAttribute("aria-hidden","true");
    track=document.createElement("div");
    track.className="surround";
    track.append(img);
    dress(track,img,room);
    previous.after(track);
    index=to;angle=heading ?? room.angle;
    finish();
    resize();
    sizeObserver.observe(track);
    places.update(index);
    if(still)clearFade();
    else {
      dissolve=track.animate([{opacity:0},{opacity:1}],{duration:1050,easing:curve});
      dissolve.onfinish=clearFade;
    }
    breathe();
    if(entrance)replay();
  }
  expand.onclick=()=>{
    if(modal.open)return modal.close();
    host.style.height=host.offsetHeight+"px";
    modal.append(suite);
    expand.setAttribute("aria-label",expand.dataset.close);
    modal.showModal();
    expand.focus({preventScroll:true});
  };
  modal.onclose=()=>{
    host.prepend(suite);
    host.style.height="";
    expand.setAttribute("aria-label",expand.dataset.open);
    expand.focus({preventScroll:true});
  };
  reduced.addEventListener("change",(event)=>{
    still=event.matches;
    if(ready&&still){last=0;finish();clearFade();sway.currentTime=daylight.currentTime=0;}
    drift();run();
  });
  document.addEventListener("visibilitychange",()=>{last=0;drift();run();});
  if (catalogue) new MutationObserver(drift).observe(catalogue, {
    attributes: true, attributeFilter: ["open"]
  });
  const watchVisible = window.studioMotion?.watchVisible ?? ((onChange, threshold) => {
    const observer = new IntersectionObserver(onChange, {threshold});
    return (target) => observer.observe(target);
  });
  const watch=watchVisible(([entry])=>{
    // Adjacent sections intersect with zero pixels at the viewport edge.
    visible=entry.intersectionRatio>=.001;
    if(!started && (entry.intersectionRatio>=.44||entry.intersectionRect.height>=innerHeight*.44))started=true;
    if(!visible)last=0;
    drift();run();
  },[.001,.2,.44]);
  // Keep the flat photograph in place until the original panorama decodes.
  // In particular, never stretch the 16:9 fallback into a portrait viewport.
  function offerRetry() {
    const cover = new Image();
    cover.alt = "";
    cover.src = photo.dataset.fallback || "/assets/media/room-1920.webp";
    cover.style.objectFit = "cover";
    photo.replaceWith(cover);
    track.style.cssText = "inset:0;width:100%;height:100%;transform:none;aspect-ratio:auto";
    look.setAttribute("aria-hidden","true");
    const retry = document.createElement("button");
    retry.type = "button";
    retry.className = "retry-panorama";
    const label = () => {
      const lang = document.documentElement.lang;
      const text = {tr:"Turu yeniden yükle",es:"Volver a cargar",de:"Erneut laden",fr:"Réessayer",pt:"Tentar novamente"};
      retry.textContent = "360° · " + (text[lang] || "Reload tour");
    };
    label();
    const locale = new MutationObserver(label);
    locale.observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
    suite.append(retry);
    const source = new URL(photo.src);
    let attempts = 0;
    async function restore() {
      if (retry.disabled) return;
      const focused = retry === document.activeElement;
      retry.disabled = true;
      // WebKit can retain a failed URL on this element after reconnecting.
      source.searchParams.set("retry",String(++attempts));
      photo.src = source.href;
      try { await photo.decode(); }
      catch { retry.disabled = false; return; }
      window.removeEventListener("online",restore);
      locale.disconnect();
      retry.remove();
      cover.replaceWith(photo);
      track.style.cssText = "";
      look.removeAttribute("aria-hidden");
      await loadScene();
      if (focused && ready) look.focus({preventScroll:true});
    }
    retry.onclick = restore;
    window.addEventListener("online",restore);
  }
  async function loadScene(){
    photo.loading="eager";
    if(door)door.loading="eager";
    await Promise.allSettled([photo.decode(),door?.decode()]);
    if(!photo.naturalWidth)return offerRetry();
    if(host.dataset.tour&&window.createPlaces){
      places=window.createPlaces(host,visit,magnify,rotate);
      look.ondblclick=magnify;
    }
    dress(track,photo,places?.scenes[0]);
    look.tabIndex=0;
    expand.hidden=!modal.showModal;
    if(again)again.hidden=!door?.naturalWidth;
    ready=true;
    // A plan selection also works after a visit to another room. Supersede
    // in-flight decodes and apply the chosen heading before the dissolve.
    const resume = document.querySelector("#sightlines .to-tour");
    if (tower && resume && places) {
      resume.hidden = false;
      resume.onclick = () => {
        const target = Number(document.querySelector('input[name="bearing"]:checked').value);
        if (flight < 1 || returning) finish();
        visit(0, false, target);
        look.focus({preventScroll:true});
        host.scrollIntoView({behavior:still ? "instant" : "smooth"});
      };
    }
    resize();sizeObserver.observe(track);
    if (tower) sizeObserver.observe(suite);
    if(door?.naturalWidth&&!still)move(0);
    else finish();
    breathe();
    watch(suite);
  }
  // At the current camera position, find the sunlit window in the
  // 2116 × 743 coast photograph. Keep the link native until the room loads.
  const entry = document.querySelector(".hero.home .enter-view");
  // Hand over the entire shot, including the last metres inside the
  // doorway. An ordinary scroll into the tour still gets its own entrance.
  function handOver() {
    if (!fromCover) return;
    finish();
    drift();
  }
  if (entry) for (const type of ["wheel","pointerdown","keydown","popstate"])
    window.addEventListener(type, handOver, { passive:true, capture:true });
  if (entry) window.addEventListener("popstate", () => {
    if (location.hash === entry.hash) {
      if (ready && document.activeElement === entry) look.focus({preventScroll:true});
    } else if ((!location.hash || location.hash === "#start") && host.contains(document.activeElement)) {
      entry.focus({preventScroll:true});
    }
  });
  entry?.addEventListener("click", event => {
    if (!ready || event.defaultPrevented || event.button || event.altKey || event.metaKey ||
        event.ctrlKey || event.shiftKey) return;
    if (index) visit(0);
    const home = entry.closest(".home");
    const coast = home.querySelector(".scene");
    const bounds = coast.getBoundingClientRect();
    const plate = home.querySelector(".base").getBoundingClientRect();
    const x = plate.left + plate.width * (1662 / 2116);
    const y = plate.top + plate.height * (323 / 743);
    const page = document.documentElement;
    if (!door?.naturalWidth || x < 0 || x > innerWidth || y < document.querySelector("header").offsetHeight ||
        y > innerHeight || page.classList.contains("to-salon")) return;

    event.preventDefault();
    // One history step. Setting location.hash here would make WebKit scroll
    // a second time and take keyboard focus back from the panorama.
    if (location.hash !== entry.hash) history.pushState(null, "", entry.hash);
    const start = scrollY;
    page.classList.add("to-salon");
    host.scrollIntoView({behavior:"instant"});
    look.focus({preventScroll:true});
    if (reduced.matches) {
      page.classList.remove("to-salon");
      return;
    }
    fromCover = flight < 1 && !index;
    home.style.setProperty("--bay-offset", scrollY - start + "px");
    const room = host.getBoundingClientRect();
    const dx = x - (room.left + room.width / 2);
    const dy = y - (room.top + room.height / 2);
    // The jamb grows vertically first. Both planes share the same clock
    // until the room fills the screen and its own camera carries on.
    const timing = { duration: 1100, easing: wave };
    const origin = `${x - bounds.left}px ${y - bounds.top}px`;
    const approach = coast.animate([
      { transformOrigin: origin, transform: "scale(1)", opacity: 1 },
      { transformOrigin: origin, transform: "scale(1.19)", opacity: .62 },
    ], timing);
    const opening = host.animate([
      { transform: `translate(${dx}px,${dy}px) scale(.55)`, clipPath: "inset(50% 50%)" },
      { transform: `translate(${dx * .62}px,${dy * .62}px) scale(.8)`, clipPath: "inset(16% 33%)" },
      { transform: "none", clipPath: "inset(0% 0%)" },
    ], timing);
    const controller = new AbortController();
    const stop = () => opening.cancel();
    const options = { signal:controller.signal, passive:true, capture:true };
    for (const type of ["pointerdown","wheel","keydown","resize","pagehide","popstate"])
      window.addEventListener(type, stop, options);
    reduced.addEventListener("change", stop, options);
    const release = () => {
      controller.abort();
      approach.cancel();
      page.classList.remove("to-salon");
      home.style.removeProperty("--bay-offset");
    };
    opening.finished.then(release,release);
  });

  const nearby=new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting)return;
    nearby.disconnect();
    loadScene();
  },{rootMargin:"640px 0px"});
  const lead=document.querySelector(".hero .base img");
  function prepare(){
    lead?.removeEventListener("load",prepare);
    lead?.removeEventListener("error",prepare);
    window.removeEventListener("scroll",prepare);
    nearby.observe(suite);
  }
  if(!lead||lead.complete||location.hash||scrollY)prepare();
  else{
    lead.addEventListener("load",prepare);
    lead.addEventListener("error",prepare);
    window.addEventListener("scroll",prepare,{passive:true});
  }
})();
