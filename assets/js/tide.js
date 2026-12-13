// The canvas covers only the band of water. Reflected highlights move independently of the camera.
(() => {
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  for (const surface of document.querySelectorAll("canvas[data-water]")) {
    const ctx = surface.getContext("2d");
    if (!ctx || !window.IntersectionObserver) continue;
    let handle,
      last = 0,
      elapsed = 0,
      visible = false;
    const points = [];
    for (let i = 0; i < 350; i++) {
      points.push({
        x: Math.random(),
        y: Math.random(),
        phase: Math.random() * Math.PI * 2,
        pace: Math.random() * 0.85 + 0.55,
        span: 2 + Math.random() * 14,
      });
    }
    function draw(now) {
      if (!visible || document.hidden || calm.matches) return;
      handle = requestAnimationFrame(draw);
      if (now - last < 42) return;
      elapsed += Math.min(100, now - last) / 1000;
      last = now;
      const { width, height } = surface;
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = "#ffe6af";
      for (const p of points) {
        const phase = p.phase + elapsed * p.pace;
        const intensity = 0.5 + 0.5 * Math.cos(phase);
        if (intensity < 0.24) continue;
        const x = p.x * width + Math.sin(phase * 0.72) * 9;
        const y = p.y * height + Math.sin(phase) * 2.5;
        ctx.globalAlpha = intensity ** 3 * (0.09 + 0.18 * (1 - p.y));
        ctx.fillRect(x, y, p.span * (0.5 + p.y) * intensity, 0.7 + p.y);
      }
    }
    function sync() {
      cancelAnimationFrame(handle);
      if (calm.matches) {
        ctx.clearRect(0, 0, surface.width, surface.height);
        return;
      }
      if (visible && !document.hidden) {
        last = performance.now();
        handle = requestAnimationFrame(draw);
      }
    }
    new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      sync();
    }).observe(surface);
    document.addEventListener("visibilitychange", sync);
    calm.addEventListener("change", sync);
    window.addEventListener("pageshow", sync);
  }
})();
