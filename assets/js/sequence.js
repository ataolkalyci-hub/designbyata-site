// The compositor owns every continuous transform except the flight and marine sprites.
// Each chapter keeps a local clock. No scroll offset is read by the motion system.
(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let noMotion = reduced.matches;
  const ease = "cubic-bezier(.22,1,.36,1)";
  const sine =
    "linear(" +
    Array.from({ length: 49 }, (_, i) => ((1 - Math.cos((Math.PI * i) / 48)) / 2).toFixed(6)).join(",") +
    ")";
  const easing = CSS.supports("animation-timing-function", sine) ? sine : ease;
  const groups = new Map();
  const hero = document.querySelector("section.hero");
  const canvas = document.querySelector(".flock");
  const fleet = [...document.querySelectorAll(".yacht")];
  let ctx;
  let strength = 1,
    target = 1,
    startStrength = 1,
    changed = 0;
  let raf,
    sceneTime = 0,
    last = 0,
    elapsed = 0,
    frames = 0,
    slow = 0,
    fast = 0;
  const disabled = () => document.hidden || noMotion;
  const canRun = (group) => !disabled() && !group.outside;

  function layer(group, el, period, pose) {
    if (!el) return;
    const animation = el.animate([pose(0), pose(1)], {
      duration: period * 500,
      direction: "alternate",
      iterations: Infinity,
      easing,
    });
    group.layers.push({ animation, pose });
  }
  function sync(group) {
    for (const { animation } of group.layers) {
      if (noMotion) animation.cancel();
      else if (!canRun(group) && animation.playState === "running") animation.pause();
      else if (canRun(group) && animation.playState !== "running") animation.play();
    }
  }
  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const group = groups.get(entry.target);
      group.outside = !entry.isIntersecting;
      sync(group);
    }
  });
  const glide =
    (x, y, lo = 1, hi = 1) =>
    (v) => ({
      transform: "translate3d(" + x * (v - 0.5) + "%," + y * (v - 0.5) + "%,0)",
      opacity: lo + (hi - lo) * v,
    });
  for (const section of document.querySelectorAll("main section,footer")) {
    const group = { layers: [], outside: false };
    groups.set(section, group);
    const find = (sel) => section.querySelector(sel);
    const loop = (sel, period, pose) => layer(group, find(sel), period, pose);
    if (section === hero) {
      // Start the scene on the first decoded frame. The poster and headline have priority.
      const poster = find(".base img");
      function mount() {
        section.classList.add("ready");
        ctx = canvas?.getContext("2d", { willReadFrequently: true });
        loop(".camera", 40, (v) => ({
          transform: "translate3d(" + v * 0.83 + "%,0,0) scale(" + (1 + 0.045 * v) + ")",
        }));
        loop(".sky-a", 106, glide(22, 3, 0.24, 0.66));
        loop(".sky-b", 142, glide(35, -3, 0.56, 0.18));
        loop(".veil", 120, (v) => ({ opacity: 0.03 + 0.35 * v }));
        loop(".glass", 30, glide(24, 0, 0.18, 0.91));
        loop(".tide", 14, glide(0.94, 3.2, 0.3, 0.9));
        loop(".wake", 19, glide(-1.38, 5.6, 0.73, 0.12));
        loop(".glints", 12, glide(0.74, -5, 0.18, 0.98));
        sync(group);
        if (canvas) {
          shipping(0);
          birds(0);
        }
      }
      // Do not upload all optical layers in the same composite as the large plate.
      poster
        .decode()
        .then(() => {
          requestAnimationFrame(() => requestAnimationFrame(mount));
        })
        .catch(() => {
          if (poster.naturalWidth) mount();
          else poster.addEventListener("load", mount, { once: true });
        });
    } else {
      const shade = document.createElement("i");
      shade.setAttribute("aria-hidden", "true");
      shade.className = "sunlight";
      section.append(shade);
      layer(group, shade, 24 + ((groups.size * 2) % 16), (v) => ({
        opacity: 0.08 + 0.82 * v,
        transform: "translate3d(" + (v - 0.5) * 48 + "px,0,0)",
      }));
      section.querySelectorAll("img").forEach((el, i) => {
        const amount = el.closest(".frame.sail") ? 0.018 : 0.038;
        layer(group, el, 28 + (((groups.size + i) * 3) % 13), (v) => ({
          transform: "scale(" + (1 + amount * v) + ") translate3d(" + v * 0.58 + "%,0,0)",
        }));
      });
    }
    sync(group);
    io.observe(section);
  }

  // A flock alternates between short wing strokes and gliding. Draw only its small
  // transparent tile. Moving the tile does not invalidate the full sky.
  const offsets = [
    [380, 80, 1],
    [329, 99, 0.89],
    [277, 117, 0.73],
    [307, 59, 0.78],
    [256, 54, 1],
    [199, 77, 0.74],
    [122, 95, 0.94],
    [66, 124, 0.78],
    [166, 44, 0.68],
  ];
  function birds(t) {
    const phase = (t + 2.35) % 34;
    if (phase > 13.4) {
      if (!canvas.hidden) canvas.hidden = true;
      return;
    }
    canvas.hidden = false;
    const x = 104 - (108 * phase) / 13.4;
    canvas.style.transform =
      "translate3d(calc(" +
      x +
      "vw - " +
      (phase / 13.4) * 100 +
      "%)," +
      Math.sin(phase * 0.54) * 12 * strength +
      "px,0)";
    ctx.clearRect(0, 0, 480, 180);
    ctx.fillStyle = "rgba(33,26,22,.86)";
    for (const [i, [px, py, size]] of offsets.entries()) {
      const beat = t * (8.6 + 0.36 * i) + 2 * i;
      const glide = 0.52 + 0.48 * Math.sin(t * 1.34 + i);
      const wing = 3 + Math.sin(beat) * 11 * glide;
      ctx.save();
      ctx.translate(
        px + Math.sin(t * 0.85 + i) * 10,
        py + Math.sin(t * 1.1 + i * 3) * 13 + 2 * Math.cos(beat) * glide,
      );
      ctx.scale(size, size);
      ctx.rotate(0.17 * Math.cos(i * 2 + t * 0.9));
      ctx.beginPath();
      ctx.moveTo(-6, 0);
      ctx.lineTo(-2, -1.9);
      ctx.quadraticCurveTo(-8, -6 - wing * 0.65, -16, -wing);
      ctx.quadraticCurveTo(-9, -9 - wing * 0.72, 0, -2);
      ctx.quadraticCurveTo(8, -9 - wing * 0.55, 16, -wing + 1);
      ctx.quadraticCurveTo(8, -5 - wing * 0.65, 2, 0);
      ctx.lineTo(5, 2.5);
      ctx.lineTo(-3, 1.3);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }
  const phone = matchMedia("(max-width:760px), (max-aspect-ratio:4/5) and (max-width:1050px)");
  function shipping(t) {
    fleet.forEach((el, i) => {
      const x = i ? 126 - (144 * ((t + 7) % 132)) / 88 : (phone.matches ? 21 : 49) + (138 * t) / 82;
      const pos = i ? x : ((x + 12) % 138) - 12;
      el.style.transform =
        "translate3d(calc(" +
        pos +
        "vw - 80%)," +
        0.8 * Math.sin(t * 1.4) * strength +
        "px,0) scaleX(" +
        (i ? -1 : 1) +
        ")";
    });
  }

  // Re-map the endpoints around the neutral pose over 1.2 seconds. Keep the
  // phase of each animation even if the device changes speed repeatedly.
  function tune(now) {
    if (strength === target) return;
    const t = Math.min((now - changed) / 1200, 1);
    strength =
      t === 1 ? target : startStrength + ((target - startStrength) * (1 - Math.cos(Math.PI * t))) / 2;
    for (const group of groups.values()) {
      if (group.outside && t !== 1) continue;
      for (const { animation, pose } of group.layers)
        animation.effect.setKeyframes([pose((1 - strength) / 2), pose((1 + strength) / 2)]);
    }
  }
  function tick(now) {
    const dt = last ? Math.min(now - last, 220) : 0;
    last = now;
    if (ctx && canRun(groups.get(hero))) {
      sceneTime += dt / 1000;
      shipping(sceneTime);
      birds(sceneTime);
    }
    if (dt > 0) {
      frames++;
      elapsed += dt;
    }
    if (elapsed >= 1200) {
      const fps = (frames * 1000) / elapsed;
      slow = fps < 48 ? slow + 1 : 0;
      fast = fps >= 54 ? fast + 1 : 0;
      const next = slow >= 2 ? 0.44 : fast >= 2 ? 1 : target;
      if (next !== target) {
        startStrength = strength;
        target = next;
        changed = now;
        document.documentElement.classList.toggle("quiet-motion", target < 1);
      }
      frames = elapsed = 0;
    }
    tune(now);
    raf = requestAnimationFrame(tick);
  }
  let suspended = [];
  function refresh() {
    cancelAnimationFrame(raf);
    last = frames = elapsed = slow = fast = 0;
    for (const group of groups.values()) sync(group);
    if (!disabled()) raf = requestAnimationFrame(tick);
    if (noMotion)
      document.getAnimations().forEach((a) => {
        if (a.effect.getTiming().iterations !== Infinity) a.finish();
      });
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      suspended = document
        .getAnimations()
        .filter((a) => a.playState === "running" && a.effect.getTiming().iterations !== Infinity);
      suspended.forEach((a) => a.pause());
    } else {
      suspended.forEach((a) => {
        if (a.playState === "paused" && a.effect.target?.isConnected) a.play();
      });
      suspended = [];
    }
    refresh();
  });
  reduced.addEventListener("change", (event) => {
    noMotion = event.matches;
    refresh();
  });
  if (!disabled()) {
    const lines = document.querySelectorAll("h1 > span,h1 > em,h1:not(:has(>span))");
    lines.forEach((line, i) =>
      line.animate(
        [
          { opacity: 0, transform: "translateY(14px)" },
          { opacity: 1, transform: "translateY(0)" },
        ],
        { duration: 1000, delay: i * 130, easing: ease, fill: "backwards" },
      ),
    );
  }
  refresh();
})();
