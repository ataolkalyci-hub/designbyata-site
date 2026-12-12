(() => {
  const film = document.querySelector(".film"),
    canvas = film.querySelector("canvas"),
    ctx = canvas.getContext("2d");
  const lines = film.querySelectorAll(".lines p"),
    poster = film.querySelector("img");
  const base = new URL("../media/rise/", document.currentScript.src);
  const ready = matchMedia(
    "(min-width: 1025px) and (min-height: 700px) and (pointer:fine) and (prefers-reduced-motion:no-preference)",
  );
  const slow = navigator.connection?.saveData || /2g/.test(navigator.connection?.effectiveType);
  const loader = document.querySelector(".loader"),
    meter = loader.querySelector("progress");
  let active = false,
    current = 0,
    direction = 1,
    painted = -1,
    requested = 0,
    loading = 0,
    first = true;
  const frames = new Map(),
    failed = new Set();
  function visible() {
    return active && !document.hidden && film.getBoundingClientRect().bottom > 0;
  }
  function paint() {
    requested = 0;
    if (!visible()) return;
    const rect = film.getBoundingClientRect(),
      p = Math.max(0, Math.min(1, -rect.top / (rect.height - innerHeight)));
    const n = Math.round(p * 119);
    if (current !== n) direction = n > current ? 1 : -1;
    current = n;
    const fade = Math.max(0, Math.min(1, (p - 0.38) * 4));
    lines[0].style.opacity = 1 - fade;
    lines[1].style.opacity = fade;
    let best = -1;
    for (const [i, im] of frames) {
      if (Math.abs(i - n) > 16) {
        frames.delete(i);
        continue;
      }
      if (im.complete && im.naturalWidth && (best < 0 || Math.abs(i - n) < Math.abs(best - n))) best = i;
    }
    if (best >= 0 && best !== painted) {
      ctx.drawImage(frames.get(best), 0, 0);
      painted = best;
      canvas.hidden = false;
    }
    fill();
  }
  function tick() {
    if (active && !requested) requested = requestAnimationFrame(paint);
  }
  function fill() {
    if (!visible()) return;
    for (const offset of [0, 1, 2, -1, 3, -2, 4, 5, -3, 6, 7, 8]) {
      if (loading >= 4) break;
      const i = current + offset * direction;
      if (i < 0 || i > 119 || frames.has(i) || failed.has(i)) continue;
      const img = new Image();
      frames.set(i, img);
      loading++;
      img.onload = img.onerror = () => {
        loading--;
        if (!img.naturalWidth) {
          failed.add(i);
          frames.delete(i);
          if (i === 0) stop();
        }
        if (i === 0) meter.value++;
        tick();
      };
      img.src = base + i + ".webp";
    }
  }
  function stop() {
    active = false;
    film.classList.remove("scrub");
    canvas.hidden = true;
    painted = -1;
    frames.clear();
    lines.forEach((l) => (l.style.opacity = ""));
    loader.hidden = true;
  }
  function setup() {
    if (!ready.matches || slow || !ctx || location.protocol === "file:" || failed.has(0)) {
      stop();
      return;
    }
    active = true;
    canvas.width = 1440;
    canvas.height = 810;
    film.classList.add("scrub");
    if (first && scrollY === 0 && !location.hash) {
      first = false;
      loader.hidden = false;
      if (poster.complete) meter.value++;
      else poster.addEventListener("load", () => meter.value++, { once: true });
      setTimeout(
        () => {
          loader.style.opacity = 0;
        },
        Math.min(1180, Math.max(900, meter.value * 500)),
      );
      setTimeout(() => {
        loader.hidden = true;
      }, 1750);
    }
    tick();
  }
  ready.addEventListener("change", setup);
  addEventListener("scroll", tick, { passive: true });
  addEventListener("resize", tick);
  document.addEventListener("visibilitychange", tick);
  setup();
})();
