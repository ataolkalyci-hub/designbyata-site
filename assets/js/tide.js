// The canvas covers only the band of water. Reflected highlights move independently of the camera.
(() => {
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  // Local masks follow the source crop. Leave the hull, moorings,
  // dock posts and stone surround out of the moving water.
  const masks = {
    shore: portrait => ({bounds:[0, portrait ? .518 : .765, 1, 1], amount:1.23}),
    garden: () => ({bounds:[0,.938,1,1], amount:.66}),
    deck: () => ({bounds:[.26,.6,1,1], clip:"polygon(29% 0,46% 0,100% 64%,100% 100%,0 100%)"}),
    terrace: () => ({bounds:[.22,.49,.91,.55], amount:.36}),
    wind: () => ({bounds:[0,.115,1,1], amount:.83,
      clip:"polygon(0 11%,44% 0,28% 44%,20% 78%,39% 79%,63% 68%,84% 45%,57% 0,100% 0,100% 100%,0 100%)"}),
    skyline: () => ({bounds:[.125,.56,1,1], clip:"polygon(0 0,100% 0,100% 94%,7% 26%,0 26%)"}),
    cape: () => ({bounds:[0,.53,1,1], clip:"polygon(0 0,40% 0,100% 24%,100% 100%,0 100%)"}),
    stilts: () => ({bounds:[0,.55,1,1], clip:"polygon(0 0,36% 0,36% 24%,100% 30%,100% 100%,0 100%)"}),
  };
  for (const layer of document.querySelectorAll("[data-surface]")) {
    const paint = window.photoSurface?.refract(layer.querySelector("img"), layer, masks[layer.dataset.surface]);
    if (!paint) continue;
    // Keep foam and glints over the refraction and labels in front of it.
    const water = layer.querySelector(".waterline");
    const img = layer.querySelector("img");
    (img.closest("picture") || img).after(water);
    observe(layer, paint);
  }
  function observe(layer, paint) {
    let last, frame, visible, t = 0;
    function draw(now) {
      if (last) t += Math.min(.1, (now-last)/1000);
      last = now;
      paint(t);
      frame = requestAnimationFrame(draw);
    }
    function sync() {
      cancelAnimationFrame(frame);
      last = 0;
      if (visible && !document.hidden && !calm.matches && !document.querySelector("dialog[open]"))
        frame = requestAnimationFrame(draw);
    }
    new IntersectionObserver(([e]) => {
      visible = e.intersectionRatio >= .001;
      sync();
    }, {threshold:.001}).observe(layer);
    const occluded = new MutationObserver(sync);
    for (const d of document.querySelectorAll("dialog"))
      occluded.observe(d, {attributes:true, attributeFilter:["open"]});
    document.addEventListener("visibilitychange", sync);
    calm.addEventListener("change", sync);
    window.addEventListener("pageshow", sync);
  }
  for (const surface of document.querySelectorAll("canvas[data-water]")) {
    const ctx = surface.getContext("2d");
    if (!ctx || !window.IntersectionObserver) continue;
    let last = -1, elapsed = 0;
    const points = [];
    const wake = surface.dataset.water === "wake";
    for (let i = 0; i < Math.min(350, surface.width * surface.height / 420); i++) {
      points.push({
        x: Math.random(),
        y: Math.random(),
        phase: Math.random() * Math.PI * 2,
        pace: Math.random() * 0.85 + 0.55,
        span: 2 + Math.random() * 14,
      });
    }
    // Two diverging ribbons of foam leaving the photographed stern. Each
    // eddy expands downstream, fading before its next pass under the hull.
    function spray() {
      ctx.fillStyle="#ebfffa";
      for (const p of points) {
        const port=p.x<.44;
        const u=(p.phase/6.2832+elapsed*(.12+.105*p.pace))%1;
        const front=elapsed*2.4-u*16;
        const width=6+28*u;
        const delta=width*(p.y*2-1)+Math.sin(front)*6+Math.sin(front*1.8)*4;
        const x=(port?258:307)-u*(port?297:256)+.68*delta;
        const y=(port?65:145)+u*(port?204:287)+delta;
        const length=p.span*(.28+.5*u);
        ctx.globalAlpha=.83*Math.sin(Math.PI*Math.pow(u,.68))*(.52+.48*Math.cos(front+p.phase));
        ctx.beginPath();
        ctx.ellipse(x,y,length,.65+p.x*1.7,port?-.52:-.93,0,Math.PI*2);
        ctx.fill();
      }
    }
    function draw(now) {
      if (now - last < (wake ? .031 : .042)) return;
      elapsed = last = now;
      const { width, height } = surface;
      ctx.clearRect(0, 0, width, height);
      if (wake) return spray();
      ctx.fillStyle = "#ffe6af";
      for (const p of points) {
        const phase = p.phase + elapsed * p.pace;
        const intensity = 0.5 + 0.5 * Math.cos(phase);
        if (intensity < 0.24) continue;
        const x = p.x * width + Math.sin(phase * 0.72) * 9;
        const y = p.y * height + Math.sin(phase) * 2.5;
        ctx.globalAlpha = intensity ** 3 * (0.05 + 0.13 * (1 - p.y));
        ctx.fillRect(x, y, p.span * (0.5 + p.y) * intensity, 0.7 + p.y);
      }
    }
    observe(surface, draw);
    calm.addEventListener("change", () => {
      if (calm.matches) ctx.clearRect(0, 0, surface.width, surface.height);
    });
  }
})();
