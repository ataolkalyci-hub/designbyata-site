// Each picture owns its own phase. Scrolling only affects visibility and the reading rule.
(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let noMotion = reduced.matches;
  const desktop = matchMedia("(hover:hover) and (pointer:fine)");
  const ease = "cubic-bezier(.22,1,.36,1)";
  // Invert the time component of cubic-bezier(.22,1,.36,1).
  function curve(t) {
    if (t <= 0 || t >= 1) return Math.max(0, Math.min(t, 1));
    let a = 0,
      b = 1,
      x;
    for (let i = 0; i < 14; i++) {
      x = (a + b) / 2;
      if (3 * x * (1 - x) * (0.22 * (1 - x) + 0.36 * x) + x * x * x < t) a = x;
      else b = x;
    }
    return 1 - (1 - x) ** 3;
  }

  window.studioMotion = Object.freeze({ ease: curve });
  const sine =
    "linear(" +
    Array.from({ length: 49 }, (_, i) => ((1 - Math.cos((Math.PI * i) / 48)) / 2).toFixed(6)).join(",") +
    ")";
  const wave = CSS.supports("animation-timing-function", sine) ? sine : ease;
  const groups = new Map();
  const disabled = () => document.hidden || noMotion;
  const canRun = (g) => !disabled() && !g.outside;
  let strength = 1,
    target = 1,
    startStrength = 1,
    changed = 0;
  let raf = 0,
    last = 0,
    frames = 0,
    elapsed = 0,
    slow = 0,
    fast = 0;
  const hero = document.querySelector(".scene");
  const yacht = hero?.querySelector(".yacht");

  const decorative = (parent, name, tag = "i") => {
    const el = document.createElement(tag);
    el.setAttribute("aria-hidden", "true");
    el.className = name;
    parent.append(el);
    return el;
  };
  function layer(g, el, seconds, pose, phase = g.phase) {
    if (!el) return;
    const animation = el.animate([pose(0), pose(1)], {
      duration: seconds * 1000,
      direction: "alternate",
      iterations: Infinity,
      easing: wave,
      delay: -phase * seconds * 1000,
    });
    animation.pause();
    g.layers.push({ animation, pose });
  }
  function sync(g) {
    for (const { animation } of g.layers) {
      if (noMotion) animation.cancel();
      else if (canRun(g)) {
        if (animation.playState !== "running") animation.play();
      } else if (animation.playState === "running") animation.pause();
    }
  }
  const observer = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const g = groups.get(e.target);
      g.outside = !e.isIntersecting;
      if (!g.outside && !g.mounted) {
        g.mounted = true;
        g.mount(e.boundingClientRect);
      }
      sync(g);
    }
    run();
  });
  function group(node, mount) {
    const g = { node, layers: [], phase: 0.29 + ((groups.size * 0.31) % 1.4), time: 0, outside: true, mount };
    groups.set(node, g);
    observer.observe(node);
    return g;
  }
  const move =
    (x, y, lo = 1, hi = 1) =>
    (v) => ({
      transform: "translate3d(" + x * (v - 0.5) + "%," + y * (v - 0.5) + "%,0)",
      opacity: lo + (hi - lo) * v,
    });
  // Surface masks expressed in source coordinates, before the responsive crop.
  const surfaces = {
    shore: [0.779, 1, 0, 1, 0.625],
    sail: [0.911, 1, 0, 1, 0.67],
    bay: [0.69, 1, 0, 1, 0.88],
    terrace: [0.61, 1, 0, 0.54, 0.58],
    pool: [0.604, 1, 0.37, 1, 0.86],
    balcony: [0.56, 0.73, 0.1, 0.56, 0.3],
  };
  function water(g, el, key, major) {
    const [top, bottom, left, right, sun] = surfaces[key];
    const pane = decorative(el, "specular", "canvas");
    pane.width = major ? 850 : 390;
    pane.height = major ? 100 : 54;
    Object.assign(pane.style, {
      top: top * 100 + "%",
      left: left * 100 + "%",
      width: (right - left) * 100 + "%",
      height: (bottom - top) * 100 + "%",
    });
    const paint = pane.getContext("2d", { alpha: true, willReadFrequently: true });
    if (!paint) return;
    const W = pane.width,
      H = pane.height;
    const crests = Array.from({ length: major ? 245 : 90 }, (_, i) => {
      const x = (i % 2 ? Math.random() : (sun - left) / (right - left) + 0.17 * (Math.random() - 0.5)) * W;
      return {
        x,
        y: Math.random() * H,
        w: 1 + Math.random() * 5,
        a: Math.random() * 6,
        f: 1.4 + Math.random() * 2.9,
      };
    });
    let stamp = -1;
    g.glitter = (t) => {
      if (t - stamp < 1 / 25) return;
      stamp = t;
      paint.clearRect(0, 0, W, H);
      paint.fillStyle = key === "shore" ? "#ffe6ab" : "#fff7dc";
      for (const { x, y, w, a, f } of crests) {
        const glint = Math.max(0, Math.sin(f * t + a));
        if (!glint) continue;
        paint.globalAlpha = glint * glint * strength * (major ? 0.35 : 0.23);
        paint.fillRect(
          x + strength * 2.3 * Math.cos(t + a),
          y + Math.sin(f * 0.55 * t + a),
          w * glint,
          0.67 + (y / H) * 0.66,
        );
      }
    };
  }
  function picture(frame, i) {
    const img = frame.querySelector("img"),
      major = frame.classList.contains("base");
    const node = major ? hero : frame;
    const key = frame.dataset.shimmer;
    const amount = +frame.dataset.drift,
      depth = +frame.dataset.parallax;
    const card = frame.closest(".card");
    const range = card ? Math.min(0.05 / 1.2, amount) : amount;
    const g = group(node, (bounds) => {
      const mount = () => {
        if (!img.naturalWidth) return;
        const phase = major ? 0.31 : g.phase;
        const sweep = decorative(frame, "daylight");
        layer(g, sweep, 9 + ((i * 3) % 5), move(62, -3, 0.018, amount ? 0.079 : 0.029), phase);
        if (amount) {
          let world;
          if (major) world = hero.querySelector(".camera");
          else if (key) {
            // Keep canvas and masks locked to the same object-fit crop as their source.
            world = decorative(frame, "exposure", "span");
            world.removeAttribute("aria-hidden");
            world.append(img);
            const align = ({ width: w, height: h }) => {
              if (!w || !h) return;
              const aspect = img.naturalWidth / img.naturalHeight;
              const width = Math.max(w, h * aspect),
                height = width / aspect;
              const ox = key === "sail" ? (frame.matches(".still") ? 0.72 : 0.74) : 0.5;
              Object.assign(world.style, {
                width: width + "px",
                height: height + "px",
                left: (w - width) * ox + "px",
                top: (h - height) * (key === "terrace" ? 0.67 : 0.5) + "px",
              });
            };
            // Set the object-fit crop before the first mask paint, including on
            // slow connections where the image loads well after intersection.
            align(bounds);
            const crop = new ResizeObserver(([entry]) => align(entry.contentRect));
            crop.observe(frame);
          } else world = img;
          const plane = major ? frame : world;
          const sign = i % 2 ? -1 : 1;
          layer(
            g,
            world,
            22,
            (v) => ({
              transform:
                "translate3d(" +
                (major ? 1.26 : sign * 1.09) * v +
                "%," +
                v * 0.28 +
                "%,0) scale(" +
                (1 + range * v * (g.boost || 1)) +
                ")",
            }),
            phase,
          );
          if (card) {
            const layer = g.layers.at(-1);
            const hover = (to) => {
              if (!desktop.matches || noMotion) return;
              g.hover = { to, from: g.boost || 1, since: performance.now(), layer };
            };
            card.addEventListener("pointerenter", () => hover(1.2));
            card.addEventListener("pointerleave", () => hover(1));
          }
          if (key) {
            const far = decorative(plane, "horizon");
            far.style.backgroundImage = 'url("' + img.currentSrc + '")';
            layer(
              g,
              far,
              22,
              (v) => ({
                transform: "translate3d(" + -sign * depth * 100 * v + "%,0,0) scale(" + (1 + depth * v) + ")",
              }),
              phase,
            );
            if (["shore", "sail", "pool"].includes(key)) {
              const leaf = decorative(plane, "canopy");
              leaf.style.backgroundImage = far.style.backgroundImage;
              layer(g, leaf, 3.65 + (i % 2) * 0.47, (v) => ({
                transform: "skewX(" + (0.76 * v - 0.38) + "deg)",
              }));
            }
            water(g, plane, key, major);
            if (!major && ["sail", "bay", "terrace"].includes(key)) {
              const birdsTile = decorative(plane, "flock", "canvas");
              birdsTile.width = 480;
              birdsTile.height = 180;
              const draw = birdsTile.getContext("2d");
              const boat = decorative(plane, "yacht distant");
              g.detail = (t) => {
                if (draw) birds(t + 7 + i * 3, birdsTile, draw, true);
                const voyage = ((t + 29 + i * 6) % 82) / 82;
                if (key === "terrace")
                  boat.style.opacity = 0.58 * Math.min(1, Math.max(0, (0.58 - voyage) * 17));
                boat.style.transform =
                  "translate3d(" + (voyage * 1250 - 112) + "%," + Math.sin(t) * strength + "px,0)";
              };
            }
            if (!major) layer(g, decorative(plane, "cloud-drift"), 13, move(19, 0, 0.07, 0.38));
          } else {
            // Website captures stay crisp. Their desk shadow recedes behind the sheet.
            layer(
              g,
              decorative(frame, "paper-depth"),
              22,
              move(-depth * 100, depth * 100, 0.28, 0.65),
              phase,
            );
          }
        }
        if (major) {
          hero.closest(".hero").classList.add("ready");
          const find = (sel) => hero.querySelector(sel);
          const loop = (sel, s, p) => layer(g, find(sel), s, p, phase);
          loop(".sky-a", 17, move(22, 3, 0.23, 0.68));
          loop(".sky-b", 19, move(25, -3, 0.52, 0.21));
          loop(".veil", 12, (v) => ({ opacity: 0.04 + 0.28 * v }));
          loop(".glass", 14, move(24, 0, 0.1, 0.75));
          loop(".tide", 9, move(0.96, 3.2, 0.26, 0.86));
          loop(".wake", 11, move(-1.4, 5.6, 0.71, 0.13));
          loop(".glints", 8, move(0.76, -4.6, 0.22, 0.9));
          const tile = hero.querySelector(".flock"),
            draw = tile.getContext("2d", { willReadFrequently: true });
          g.detail = (t) => {
            if (draw) birds(t, tile, draw, false);
            shipping(t);
          };
          shipping(0);
        }
        sync(g);
        run();
      };
      const prepare = () => {
        if (major) requestAnimationFrame(() => requestAnimationFrame(mount));
        else mount();
      };
      if (img.complete) prepare();
      else img.addEventListener("load", prepare, { once: true });
    });
  }
  document.querySelectorAll("[data-drift]").forEach(picture);
  for (const node of document.querySelectorAll("main section:not(.hero):not(#tower),footer")) {
    const g = group(node, () => {
      layer(g, decorative(node, "sunlight"), 13, move(7, 0, 0.05, 0.5));
    });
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
  function birds(t, canvas, ctx, local) {
    const cycle = Math.floor((t + 1.1) / 36),
      phase = (t + 1.1) % 36;
    const duration = 3.6 + 0.3 * Math.sin(cycle * 1.73);
    if (phase > duration) {
      if (!canvas.hidden) canvas.hidden = true;
      return;
    }
    canvas.hidden = false;
    const x = 100 - (100 * phase) / duration;
    ctx.globalAlpha = Math.min(1, phase / 0.8, (duration - phase) / 0.8) * 0.9;
    canvas.style.transform =
      "translate3d(calc(" +
      x +
      (local ? "cqw - " : "vw - ") +
      (phase / duration) * 100 +
      "%)," +
      (Math.sin(cycle * 1.8) * 24 + Math.sin(phase * 0.54) * 12) * strength +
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
      ctx.scale(size * 0.78, size * 0.78);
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
  const phone = matchMedia("(max-width:760px),(max-aspect-ratio:4/5) and (max-width:1050px)");
  function shipping(t) {
    const x = (((phone.matches ? 27 : 62) + t * 1.56) % 132) - 12;
    yacht.style.transform =
      "translate3d(calc(" + x + "vw - 80%)," + 0.75 * Math.sin(t * 1.45) * strength + "px,0)";
  }
  function tune(now) {
    if (strength === target) return;
    const t = Math.min(1, (now - changed) / 1200);
    strength =
      t === 1 ? target : startStrength + ((target - startStrength) * (1 - Math.cos(Math.PI * t))) / 2;
    for (const g of groups.values()) {
      if (g.outside && t !== 1) continue;
      for (const { animation, pose } of g.layers)
        animation.effect.setKeyframes([pose((1 - strength) / 2), pose((1 + strength) / 2)]);
    }
  }
  function tick(now) {
    const dt = last ? (now - last) / 1000 : 0;
    last = now;
    for (const g of groups.values()) {
      if (!canRun(g)) continue;
      g.time += Math.min(dt, 0.18);
      if (g.hover) {
        const {
          to,
          from,
          since,
          layer: { animation, pose },
        } = g.hover;
        const t = Math.max(0, Math.min(1, (now - since) / 350));
        g.boost = from + ((to - from) * (1 - Math.cos(Math.PI * t))) / 2;
        animation.effect.setKeyframes([pose((1 - strength) / 2), pose((1 + strength) / 2)]);
        if (t === 1) g.hover = null;
      }
      g.glitter?.(g.time);
      g.detail?.(g.time);
    }
    if (dt > 0) {
      frames++;
      elapsed += dt;
    }
    if (elapsed >= 1) {
      const rate = frames / elapsed;
      slow = rate < 32 ? slow + elapsed : 0;
      fast = rate >= 50 ? fast + elapsed : 0;
      const next = slow >= 4 ? 0.5 : fast >= 4 ? 1 : target;
      if (next !== target) {
        target = next;
        startStrength = strength;
        changed = now;
        document.documentElement.classList.toggle("quiet-motion", target < 1);
      }
      frames = elapsed = 0;
    }
    tune(now);
    raf = requestAnimationFrame(tick);
  }
  function run() {
    if ([...groups.values()].some(canRun)) {
      if (!raf) raf = requestAnimationFrame(tick);
    } else {
      cancelAnimationFrame(raf);
      raf = last = slow = fast = frames = elapsed = 0;
    }
  }
  let suspended = [];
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
    groups.forEach(sync);
    run();
  });
  reduced.addEventListener("change", (e) => {
    noMotion = e.matches;
    if (noMotion)
      document.getAnimations().forEach((a) => {
        if (a.effect.getTiming().iterations !== Infinity) a.finish();
      });
    groups.forEach(sync);
    run();
  });
  // Only temporary, absolutely positioned line copies animate their tracking. The real
  // heading stays laid out, selectable and in the accessibility tree throughout.
  function measure(title) {
    const rect = title.getBoundingClientRect(),
      style = getComputedStyle(title);
    const leading = parseFloat(style.lineHeight);
    const walker = document.createTreeWalker(title, NodeFilter.SHOW_TEXT);
    const range = document.createRange(),
      rows = [];
    while (walker.nextNode()) {
      const node = walker.currentNode;
      for (const word of node.data.matchAll(/\S+/g)) {
        range.setStart(node, word.index);
        range.setEnd(node, word.index + word[0].length);
        const box = range.getBoundingClientRect();
        let row = rows.at(-1);
        if (!row || Math.abs(row.y - box.y) > leading * 0.45) {
          row = {
            y: box.y,
            text: "",
            left: box.left - rect.left,
            italic: node.parentElement.tagName === "EM",
          };
          rows.push(row);
        }
        row.text += (row.text ? " " : "") + word[0];
      }
    }
    return {
      rows,
      leading,
      color: style.color,
      spacing: parseFloat(style.letterSpacing) || 0,
      em: parseFloat(style.fontSize),
    };
  }
  const animate = (el, from, to, duration = 1000, delay = 0) =>
    el.animate([from, to], { duration, delay, fill: "backwards", easing: ease });
  function headline(title, metrics) {
    const { rows, leading, color, spacing, em } = metrics;
    if (!rows.length || rows.length !== Math.round(metrics.height / leading)) {
      animate(title, { opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" });
      return;
    }
    const ac = new AbortController(),
      masks = [];
    const clear = () => {
      masks.forEach((mask) => mask.remove());
      title.style.removeProperty("color");
      ac.abort();
    };
    window.addEventListener("resize", clear, { signal: ac.signal });
    reduced.addEventListener("change", clear, { signal: ac.signal });
    title.style.color = "transparent";
    rows.forEach(({ text, left, italic }, i) => {
      const mask = decorative(title, "line-mask", "span");
      masks.push(mask);
      Object.assign(mask.style, {
        top: i * leading + "px",
        height: leading + "px",
        left: left + "px",
        color,
      });
      const line = decorative(mask, "line-copy", "span");
      line.textContent = text;
      if (italic) line.style.fontStyle = "italic";
      // Add .02em to the existing kerning, then settle back to the house tracking.
      const a = animate(
        line,
        { transform: "translateY(14px)", opacity: 0, letterSpacing: spacing + em * 0.02 + "px" },
        { transform: "translateY(0)", opacity: 1, letterSpacing: spacing + "px" },
        1050,
        90 * i,
      );
      if (i === rows.length - 1) a.onfinish = a.oncancel = clear;
    });
  }
  const targets =
    "main h1,main h2,main h3,.kicker,.card .tag,main p:not([role]):not(.unsupported):not(#factCard p),.frame,.band,.photo,.facts dl,.formbox,footer .bottom,footer .legal";
  const entries = new IntersectionObserver(
    (batch) => {
      const ready = batch.filter((e) => e.intersectionRatio >= 0.18);
      const metrics = ready.map(({ target: el }) => {
        if (!noMotion && el.matches("h1,h2,h3")) {
          return { ...measure(el), height: el.getBoundingClientRect().height };
        }
      });
      ready.forEach(({ target: el }, i) => {
        entries.unobserve(el);
        el.classList.remove("waiting");
        if (noMotion) {
          animate(el, { opacity: 0.65 }, { opacity: 1 }, 350);
          return;
        }
        if (metrics[i]) headline(el, metrics[i]);
        else if (el.matches(".kicker,.tag"))
          animate(el, { opacity: 0, transform: "translateX(-18px)" }, { opacity: 1, transform: "none" }, 950);
        else if (el.matches(".frame,.band,.photo"))
          animate(
            el,
            { clipPath: "inset(8% 0 30%)", opacity: 0.18 },
            { clipPath: "inset(0% 0 0%)", opacity: 1 },
            1150,
          );
        else
          animate(el, { opacity: 0, transform: "translateY(24px)" }, { opacity: 1, transform: "none" }, 1000);
      });
    },
    { threshold: 0.18 },
  );
  const targetsList = [...document.querySelectorAll(targets)];
  if (!noMotion) targetsList.forEach((el) => el.classList.add("waiting"));
  // Avoid hiding content when a deep link, keyboard navigation or a tall element
  // prevents an 18 percent intersection.
  const reveal = () => {
    const sizes = targetsList.map((el) => el.getBoundingClientRect().height);
    targetsList.forEach((el, i) => {
      if (sizes[i] * 0.18 >= innerHeight) el.classList.remove("waiting");
      entries.observe(el);
    });
  };
  Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 450))]).then(reveal);
  document.addEventListener("focusin", (event) => {
    event.target.closest(".waiting")?.classList.remove("waiting");
  });
  document.querySelectorAll("details").forEach((el) =>
    el.addEventListener("toggle", () => {
      if (el.open)
        el.querySelectorAll("a").forEach((a, i) =>
          animate(
            a,
            noMotion ? { opacity: 0 } : { opacity: 0, transform: "translateY(12px)" },
            { opacity: 1, transform: "none" },
            350,
            noMotion ? 0 : i * 60,
          ),
        );
    }),
  );
  const reading = document.querySelector(".reading");
  let queued = false;
  function updateReading() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      const height = document.documentElement.scrollHeight - innerHeight;
      reading.style.transform = "scaleX(" + (height ? Math.max(0, Math.min(1, scrollY / height)) : 0) + ")";
    });
  }
  window.addEventListener("scroll", updateReading, { passive: true });
  new ResizeObserver(updateReading).observe(document.body);
})();
