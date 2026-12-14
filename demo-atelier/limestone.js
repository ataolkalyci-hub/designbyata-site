// Coordinates belong to the photographed stone, before the camera crops the image.
// The back and front rims are two different landing heights, with a slight tilt.
(() => {
  const { reduced } = edition;
  const portrait = matchMedia("(max-aspect-ratio:1/1)");
  const profiles = {
    wide: [1672, 941, 1143, 137, 455, 232, 0.109, 790],
    tall: [941, 1672, 476, 244, 373, 191, 0.107, 783],
    detail: [1122, 1402, 561, 362, 506, 316, 0, 1015],
  };
  // Shadow, mid-tone and sunlit chips sampled from the two limestone surfaces.
  const sand = ["#955f39", "#b67c4b", "#dcad82", "#f1cba9", "#ffdfbe", "#fff1d3"];
  const reflected = { ruby: "#ffd1ae", emerald: "#fff0be", diamond: "#fffdf3" };
  const ash = ["#8f7052", "#a5866c", "#b2947d", "#d7b8a2", "#f9cdb4", "#fff4e6"];
  const rand = (a, b) => a + Math.random() * (b - a);
  const min = Math.min,
    { sin } = Math;
  // Keep the original emerald underneath. Only show another stone once its
  // photograph is decoded. The editorial sequence never changes the order form.
  // In the ruby shot motes fall with the oblique sunbeam. On the platinum
  // plate, finer grains skim across the shallow ridges in the pale sand.
  function veil(plate, warm) {
    const dust = document.createElement("canvas");
    dust.width = 820;
    dust.height = 704;
    dust.className = "specks";
    const ctx = dust.getContext("2d");
    if (!ctx) return () => {};
    plate.append(dust);
    const specks = Array.from({ length: warm ? 116 : 89 }, () => ({
      phase: Math.random(),
      pace: rand(0.15, 0.34),
      x: Math.random(),
      z: Math.random(),
      radius: rand(0.55, 2.05),
      glow: Math.random(),
    }));
    let last = -1;
    return (t) => {
      if (t - last < 0.032) return;
      last = t;
      ctx.clearRect(0, 0, 820, 704);
      for (const s of specks) {
        const u = (s.phase + t * s.pace) % 1;
        const wind = sin(s.x * 30 + t * 1.53) * 12;
        const x = warm ? 290 + 575 * s.x - u * 233 + wind : 720 - 612 * u + wind * 0.56;
        const y = warm ? (122 + 365 * s.z) * u + u * u * 112 : 423 + s.x * 178 + u * 99 - 27 * sin(u * Math.PI);
        if (warm && x < 510 && y > 244 - (x - 220) * 0.32) continue;
        if (!warm && y < 659 - Math.abs(x - 305) * 0.41) continue;
        const r = s.radius * (warm ? 1 : 0.78);
        ctx.globalAlpha = sin(u * Math.PI) * (0.39 + s.glow * 0.46);
        ctx.fillStyle = s.glow > 0.33 ? (warm ? "#fff2bf" : "#fffdf2") : warm ? "#b46840" : "#ad8971";
        ctx.beginPath();
        ctx.ellipse(x, y, r * (warm ? 0.88 : 1.3), r, 0.61, 0, 6.284);
        ctx.fill();
      }
    };
  }
  // A short focus pull, with an out-of-focus print made once per source.
  // The camera crosses the two exposures only while the bezels are soft.
  function focusPlate(frame) {
    const image = frame.querySelector("img");
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return () => {};
    const print = document.createElement("canvas");
    const pen = print.getContext("2d");
    if (!pen) return () => {};
    let source;
    canvas.className = "defocus";
    canvas.setAttribute("aria-hidden", "true");
    frame.append(canvas);
    return (value) => {
      if (source !== image.currentSrc && image.naturalWidth) {
        source = image.currentSrc;
        const tall = image.naturalHeight > image.naturalWidth;
        print.width = tall ? 24 : 42;
        print.height = tall ? 42 : 24;
        pen.imageSmoothingQuality = "high";
        pen.drawImage(image, 0, 0, print.width, print.height);
        canvas.width = print.width * 8;
        canvas.height = print.height * 8;
        // A small circle of confusion, sampled on the original colour field.
        for (let i = 0; i < 28; i++) {
          const phi = 2.4 * i,
            radius = 15 * Math.sqrt((i + 1) / 28);
          ctx.globalAlpha = 1 / (i + 1);
          ctx.drawImage(
            print,
            Math.cos(phi) * radius - 16,
            Math.sin(phi) * radius - 16,
            canvas.width + 32,
            canvas.height + 32,
          );
        }
      }
      const alpha = String(+value.toFixed(3));
      if (canvas.style.opacity !== alpha) canvas.style.opacity = alpha;
    };
  }
  async function prepareLook(name, file) {
    const layer = document.createElement("div");
    layer.className = "campaign " + name;
    layer.setAttribute("aria-hidden", "true");
    const plate = document.createElement("div");
    plate.className = "gem-photo float-photo";
    const image = new Image(1672, 941);
    image.alt = "";
    image.fetchPriority = "low";
    image.src = "images/" + file + ".webp";
    await image.decode();
    plate.append(image);
    layer.append(plate);
    const scatter = veil(plate, name === "ruby");
    return { layer, scatter, light: cove.light(plate, name), focus: focusPlate(plate) };
  }
  const fade = (t) => (1 - Math.cos(Math.PI * Math.max(0, min(1, t)))) / 2;
  function mount(frame, close) {
    const canvas = document.createElement("canvas");
    canvas.className = "mineral";
    canvas.setAttribute("aria-hidden", "true");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const grains = [];
    const lighting = close ? null : cove.light(frame, "cover");
    let plate,
      left,
      width,
      height,
      previous = 0,
      clock = 0,
      lastDust = -1,
      due = 0;
    let preparing = false,
      ruby,
      diamond,
      sequenceStart = 0,
      focus,
      lastBlur = -1;
    async function prepare() {
      preparing = true;
      try {
        await frame.querySelector("img").decode();
        const views = await Promise.all([
          prepareLook("ruby", "sun-ruby"),
          prepareLook("diamond", "tide-diamond"),
        ]);
        [ruby, diamond] = views;
        focus = focusPlate(frame);
        frame.parentElement.append(ruby.layer, diamond.layer);
        sequenceStart = clock;
      } catch {
        /* Keep the emerald and its motion if a photograph is missing. */
      }
    }
    let visible = false,
      raf = 0,
      stone = "emerald",
      silver = false;
    function size() {
      plate = profiles[close ? "detail" : portrait.matches ? "tall" : "wide"];
      const [w, h, cx, , span] = plate;
      width = min(w, span * 2.08);
      left = cx - width / 2;
      height = plate[7] + 90;
      Object.assign(canvas.style, {
        left: (100 * left) / w + "%",
        top: "0",
        width: (100 * width) / w + "%",
        height: (100 * height) / h + "%",
      });
      const scale = min(1.14, (frame.offsetWidth / w) * min(2, devicePixelRatio));
      canvas.width = Math.ceil(width * scale);
      canvas.height = Math.ceil(height * scale);
      ctx.setTransform(scale, 0, 0, scale, -left * scale, 0);
      grains.length = due = 0;
      // Pre-roll so the very first exposed frame already has dust in flight.
      for (let t = -5; t < 0; t += 0.04) step(0.04, t);
      if (!canvas.isConnected) frame.append(canvas);
    }
    function release(t) {
      const [, , cx, y, span, depth, slope, ground] = plate;
      const line = sin(t * 0.61 + 1.1) * 0.29 + sin(t * 1.43) * 0.095;
      const plume = Math.random() < 0.61;
      const spread = plume ? (Math.random() + Math.random() + Math.random() - 1.5) * 0.15 : rand(-0.85, 0.85);
      const x = cx + (plume ? line + spread : spread) * span;
      const z = Math.random();
      const u = (x - cx) / span;
      const rim = Math.abs(u) < 0.48;
      const edge = !rim && Math.abs(u) < 0.71;
      const land = rim
        ? y + slope * (x - cx) + depth * (0.08 + 0.89 * z)
        : edge
          ? y + depth * (0.26 + (Math.abs(u) - 0.48) * 4.3 + z * 0.64)
          : ground + rand(-62, 24) - (close ? 0 : 0.32 * (x - cx));
      const airy = !plume && Math.random() < 0.3;
      const speed = airy ? rand(50, 90) : rand(110, 192);
      const life = (land + 8) / speed;
      const side = u > 0 ? 1 : -1;
      const flick = edge ? side * rand(18, 65) : rand(-31, 40);
      const radius = airy ? rand(3.1, 6.3) : rand(0.88, 2.15) * (close ? 1.24 : portrait.matches ? 1.39 : 1.08);
      const tint = Math.floor(rand(0, 6));
      grains.push({
        x,
        land,
        radius,
        tint,
        life,
        age: 0,
        airy,
        edge,
        rim,
        drift: rand(-55, 46),
        lift: rand(2, 14),
        slide: flick,
        settle: rand(0.68, 1.85),
        phase: rand(0, 6.28),
      });
    }
    function step(dt, t) {
      // Short, loose spills separated by quieter, suspended grains.
      const strength = Math.max(0, sin(0.93 * t + 1.17) * 0.74 + sin(t * 1.61 + 0.3) * 0.34);
      due += dt * (close ? 3 + 11 * strength : 22 + 54 * strength);
      while (due >= 1) {
        release(t);
        due--;
      }
      for (let i = grains.length - 1; i >= 0; i--) {
        const p = grains[i];
        p.age += dt;
        if (p.age > p.life + p.settle) grains.splice(i, 1);
      }
    }
    function draw(p) {
      const a = p.age / p.life,
        after = p.age - p.life;
      const s = sin(clock * 1.3 + p.phase);
      let x = p.x,
        y = p.land;
      if (after < 0) {
        const wind = stone === "ruby" ? 118 * (1 - a) : stone === "diamond" ? 42 * sin(a * 3.14 + p.phase) : 0;
        x += (1 - a) * (p.drift + s * 18 + wind) + sin(a * 6.28) * 6;
        y = (p.land + 8) * a * (0.48 + 0.52 * a) - 8;
      } else {
        // One low arc on impact. A grain on the curved shoulder slips outwards.
        const hop = min(1, after / 0.36);
        x += p.slide * (hop * 0.46 + min(1, after) * 0.54);
        y += (p.edge ? after * after * 68 : after * 6) - 4 * p.lift * hop * (1 - hop);
      }
      if (y < 0 || x < left || x > left + width) return;
      const r = p.radius * (stone === "diamond" ? 0.74 : 1),
        onStone = p.rim && after >= 0;
      const alpha = min(1, (p.settle - after) * 1.65) * min(1, y / 30) * (p.airy ? 0.17 : 0.84 + 0.13 * s);
      const palette = silver ? ash : sand;
      if (after >= 0 && !p.airy) {
        ctx.globalAlpha = alpha * 0.42;
        ctx.fillStyle = "#4d2a14";
        ctx.fillRect(x - r * 0.36, p.land + after * 6 + r * 0.37, r * 1.7, r * 0.85);
      }
      ctx.fillStyle = palette[p.tint];
      ctx.globalAlpha = alpha;
      if (p.airy) {
        ctx.globalAlpha = alpha * 0.44;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, 6.284);
        ctx.fill();
        ctx.globalAlpha = alpha * 0.64;
        ctx.beginPath();
        ctx.arc(x, y, r * 0.58, 0, 6.284);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(x - r, y + r * 0.25);
        ctx.lineTo(x - r * 0.35, y - r);
        ctx.lineTo(x + r, y - r * 0.23);
        ctx.lineTo(x + r * 0.55, y + r);
        ctx.lineTo(x - r * 0.59, y + r * 0.67);
        ctx.fill();
        ctx.globalAlpha = alpha * 0.87;
        ctx.fillStyle = onStone ? reflected[stone] : "#fff2d6";
        ctx.fillRect(x - r * 0.74, y - r * 0.7, r * 1.05, r * 0.69);
      }
    }
    function paint(view, opacity) {
      if (view.opacity !== opacity) {
        view.opacity = opacity;
        view.layer.style.opacity = String(+opacity.toFixed(4));
      }
      view.light?.(opacity > 0.015);
      if (opacity > 0.015) view.scatter(clock);
    }
    function tick(now) {
      raf = requestAnimationFrame(tick);
      // The exposure clock follows elapsed time even if a device cannot
      // draw every grain. A background tab resets previous on resume.
      const dt = previous ? min(0.25, (now - previous) / 1000) : 0;
      previous = now;
      clock += dt;
      if (!close && !preparing && !navigator.connection?.saveData && clock > 1.2) prepare();
      if (ruby) {
        // Only trade photographs near the middle of a focus pull.
        // Dust stays sharp in front of the moving optical plane.
        const t = (clock - sequenceStart) % 31;
        const opening = fade((t - 6.55) / 1.85);
        const centre = fade((t - 16.6) / 1.85);
        const returnToCover = fade((t - 27.3) / 1.85);
        const crossing = opening + centre + returnToCover;
        const reverse = Math.abs(2 * (crossing % 1) - 1);
        const blur = fade((1 - reverse) * 1.38);
        if (blur !== lastBlur) {
          focus(blur);
          ruby.focus(blur);
          diamond.focus(blur);
          lastBlur = blur;
        }
        const red = fade((opening - 0.28) / 0.44) * (1 - fade((centre - 0.81) / 0.18));
        const white = fade((centre - 0.28) / 0.44) * (1 - fade((returnToCover - 0.28) / 0.44));
        paint(ruby, red);
        paint(diamond, white);
        lighting?.(red < 1 && white < 1);
        if (red === 1 || white === 1) return;
      }
      if (clock - lastDust < 0.032) return;
      step(min(0.085, clock - lastDust), clock);
      lastDust = clock;
      ctx.clearRect(left, 0, width + 2, height + 2);
      for (const p of grains) draw(p);
    }
    function sync() {
      const live = visible && !document.hidden && !reduced.matches && !document.querySelector("dialog[open]");
      canvas.hidden = reduced.matches;
      if (!live) {
        ruby?.light?.(false);
        diamond?.light?.(false);
      }
      lighting?.(live);
      if (live && !raf) {
        if (!plate) size();
        raf = requestAnimationFrame(tick);
      }
      if (!live && raf) {
        cancelAnimationFrame(raf);
        previous = raf = 0;
      }
    }
    if (close) {
      const sample = () => {
        const name = frame.querySelector(".chosen")?.id;
        if (!name) return;
        stone = name.split("-")[1];
        silver = name.startsWith("platinum");
      };
      new MutationObserver(sample).observe(frame, {
        subtree: true,
        attributes: true,
        attributeFilter: ["class"],
      });
      sample();
    }
    new IntersectionObserver(
      (entries) => {
        visible = entries.at(-1).intersectionRatio >= 0.001;
        sync();
      },
      { threshold: 0.001 },
    ).observe(frame.parentElement);
    new ResizeObserver(() => {
      if (plate) size();
    }).observe(frame);
    document.addEventListener("visibilitychange", sync);
    reduced.addEventListener("change", sync);
    for (const d of document.querySelectorAll("dialog"))
      new MutationObserver(sync).observe(d, { attributes: true, attributeFilter: ["open"] });
  }
  mount(document.querySelector("#home .still"), false);
  mount(document.querySelector("#explore .still"), true);
})();
