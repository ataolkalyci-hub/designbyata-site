// Each picture owns its own phase. Scrolling only affects visibility and the reading rule.
(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let noMotion = reduced.matches;
  const phone = matchMedia("(max-width:760px),(max-aspect-ratio:4/5) and (max-width:1050px)");
  const desktop = matchMedia("(hover:hover) and (pointer:fine)");
  const ease = "cubic-bezier(.22,1,.36,1)";
  const sine =
    "linear(" +
    Array.from({ length: 49 }, (_, i) => ((1 - Math.cos((Math.PI * i) / 48)) / 2).toFixed(6)).join(",") +
    ")";
  const wave = CSS.supports("animation-timing-function", sine) ? sine : ease;
  // A strip behind the opaque masthead is inside the viewport but invisible.
  // Exclude it from both the pictures and the tour, including at a deep link.
  function watchVisible(onChange, threshold) {
    const targets = new Set();
    const header = document.querySelector("header");
    let viewport, height;
    function update() {
      const next = header?.offsetHeight || 0;
      if (height === next) return;
      height = next;
      viewport?.disconnect();
      viewport = new IntersectionObserver(onChange, {
        threshold,
        rootMargin: "-" + height + "px 0px 0px",
      });
      for (const target of targets) viewport.observe(target);
    }
    update();
    if (header) new ResizeObserver(update).observe(header);
    return (target) => {
      targets.add(target);
      viewport.observe(target);
    };
  }
  window.studioMotion = Object.freeze({ reduced, wave, watchVisible, syncPreference });
  const groups = new Map();
  const disabled = () => document.hidden || noMotion;
  const menu = document.querySelector("header .menu");
  const inlet = menu?.querySelector(".inlet");
  const canRun = (g) => !disabled() && !g.outside && (menu?.open ? g.node === inlet : g.node !== inlet);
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
    const animation = el.animate([pose((1 - strength) / 2), pose((1 + strength) / 2)], {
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
    for (const { animation, once } of g.layers) {
      if (once && animation.playState === "finished") continue;
      if (noMotion) animation.cancel();
      else if (canRun(g)) {
        if (animation.playState !== "running") animation.play();
      } else if (animation.playState === "running") animation.pause();
    }
  }
  const watch = watchVisible((entries) => {
    for (const e of entries) {
      const g = groups.get(e.target);
      g.outside = e.intersectionRatio < 0.001;
      if (!g.outside && !g.mounted) {
        g.mounted = true;
        g.mount(e.boundingClientRect);
      }
      sync(g);
    }
    run();
  }, 0.001);
  function group(node, mount) {
    const g = { node, layers: [], phase: 0.29 + ((groups.size * 0.31) % 1.4), time: 0, outside: true, mount };
    groups.set(node, g);
    watch(node);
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
    terrace: [0.664, 1, 0, 0.594, 0.58],
    pool: [0.56, 1, 0.35, 1, 0.86],
  };
  // Exclude the fixed boats, pool coping and bridge from the refracted band.
  // These outlines are percentages of each local band, not of the viewport.
  const limits = {
    pool: "polygon(0 0,100% 43%,100% 100%,0 100%)",
    bay: "polygon(0 0,60% 0,60% 31%,67% 31%,67% 21%,100% 0,100% 100%,0 100%)",
    terrace: "polygon(0 0,31% 0,38% 39%,48% 39%,62% 9%,60% 0,100% 0,100% 100%,0 100%)",
  };
  function water(g, el, key, major) {
    const [top, bottom, left, right, sun] = surfaces[key];
    g.ripple = window.photoSurface?.refract(el.querySelector("img"), el, () => ({
      bounds: [left,top,right,bottom], clip: limits[key], amount: key === "sail" ? .72 : 1.06,
      sun: key === "shore" ? sun : null,
    }));
    if (key === "shore" && g.ripple) return;
    // Draw two sparse fields once. The shorter, brighter crests catch the sun
    // first. Raking light passes over the longer crests a little later.
    for (let pass = 0; pass < 2; pass++) {
      const pane = decorative(el, "specular", "canvas");
      const W = (pane.width = major ? 970 : 498);
      const H = (pane.height = major && key === "shore" ? 134 : 70);
      Object.assign(pane.style, {
        clipPath: limits[key] || "none",
        top: top * 100 + "%",
        left: left * 100 + "%",
        width: (right - left) * 100 + "%",
        height: (bottom - top) * 100 + "%",
      });
      const paint = pane.getContext("2d");
      if (!paint) return;
      const axis = (sun - left) / (right - left);
      for (let i = 0; i < (major ? 164 : 82); i++) {
        const y = Math.random();
        const focus = i % 3 && axis < 1;
        const x = focus ? axis + (Math.random() - 0.5) * (0.07 + y * 0.18) : Math.random();
        const width = (pass ? 3 : 1) + (2 + 4 * y) * Math.random();
        paint.strokeStyle = key === "shore" ? "#ffe5ab" : "#fff7dc";
        paint.globalAlpha = Math.min(1, y * 8, (1 - y) * 8) * (focus ? 0.73 : 0.48);
        paint.lineWidth = (major ? 0.7 : 0.48) + y * 0.8;
        paint.beginPath();
        paint.moveTo(x * W, y * H);
        paint.lineTo(x * W + 0.4 * width, y * H - 0.3);
        paint.lineTo(x * W + width, y * H);
        paint.stroke();
      }
      layer(g, pane, pass ? 3.77 : 2.68, pass ? move(-0.72, 1.1, 0.32, 0.04) : move(0.62, -2, 0.04, 0.48), g.phase + pass * 0.42);
    }
  }
  // A section of the ink drawing is exposed from the lobby up. Both
  // sides of the mask use the same clock and opposite translations.
  function traceFacade(g, paper) {
    if (!paper || noMotion) return;
    paper.decode().then(() => {
      if (noMotion || g.time > 1.5) return;
      const exposure = [
        [0, 95, 0], [.09, 88, .8], [.56, 0, .75], [.68, 0, .62], [1, -100, 0],
      ];
      for (const surface of [paper.parentElement, paper]) {
        const mask = surface !== paper;
        const animation = surface.animate(exposure.map(([offset, y, opacity]) => ({
          offset, transform: "translateY(" + (mask ? y : -y) + "%)", easing: wave,
          ...(mask && { opacity }),
        })), {duration: 4450});
        g.layers.push({ animation, once: true });
      }
      sync(g);
    }).catch(() => {}); // The photograph stands alone if the drawing is late.
  }
  function sail(g, boat, key, shift) {
    const heroBoat = boat === yacht;
    const duration = heroBoat ? 84600 : 82000;
    const start = heroBoat ? (phone.matches ? 27 : 62) / 132 : shift / 82;
    const passage = heroBoat
      ? ["calc(-12vw - 80%)", "calc(120vw - 80%)"]
      : ["-112%", "1138%"];
    const voyage = boat.animate({
      transform: passage.map((x) => "translate3d(" + x + ",0,0)"),
      // Disappear behind the balcony, exactly where the bay ends.
      ...(key === "terrace" && { opacity: [0.58, 0.58, 0, 0], offset: [0, 0.51, 0.58, 1] }),
    }, { duration, delay: -start * duration, iterations: Infinity });
    g.layers.push({ animation: voyage });
    layer(g, boat, 2.36, (v) => ({ translate: "0 " + (v * 1.52 - 0.76) + "px" }));
  }
  // The moving edge and the photograph travel in opposite directions.
  // The scene stays in register while a second print opens beside it.
  function detail(g, frame, index) {
    const tpl = frame.querySelector("template");
    if (!tpl || navigator.connection?.saveData) return;
    const image = document.importNode(tpl.content.firstElementChild, true);
    image.onload = async () => {
      image.onload = null;
      try {
        await image.decode();
      } catch {
        return; // A slow or missing detail never displaces the cover.
      }
      const left = frame.matches(".miralba,.astra,.aurelo,.fade,.seven");
      const cut = decorative(frame, left ? "cut left" : "cut", "span");
      const print = decorative(cut, "negative-print", "span");
      print.append(image);
      const beat = 19 + ((index * 3) % 6);
      const start = index % 2 ? 6.8 : 3.5;
      const reveal = (node, sign) => {
        const closed = "translateX(" + sign * 100 + "%)";
        const animation = node.animate([
          { transform: closed, offset: 0 },
          { transform: closed, offset: start / beat, easing: wave },
          { transform: "translateX(0)", offset: (start + 1.65) / beat },
          { transform: "translateX(0)", offset: (start + 7.2) / beat, easing: wave },
          { transform: closed, offset: (start + 8.85) / beat },
          { transform: closed, offset: 1 },
        ], { duration: beat * 1000, iterations: Infinity });
        g.layers.push({ animation });
      };
      reveal(cut, left ? -1 : 1);
      reveal(print, left ? 1 : -1);
      layer(g, image, 17.5, (v) => ({
        transform: "translate3d(" + -1.12 * v + "%,0,0) scale(" + (1 + .038 * v) + ")",
      }), .48);
      sync(g);
    };
  }
  // Masks follow the source photographs, independent of the card's crop.
  // Keep the stepping stones dry and the seawall still.
  const shorelines = {
    kaya: {
      bounds: [0,.64,.61,1], amount: 1.16,
      clip: "polygon(0 0,70% 8%,47% 39%,65% 39%,84% 10%,98% 11%,63% 100%,0 100%)",
    },
    astra: {
      bounds: [0,.53,1,1], amount: .98,
      clip: "polygon(0 0,36% 0,32% 19%,32% 35%,48% 44%,48% 49%,62% 53%,63% 57%,80% 62%,100% 66%,100% 100%,0 100%)",
    },
    nacar: {bounds:[0,.764,1,1]},
    nella: {bounds:[.59,.435,1,1], clip:"polygon(0 0,100% 0,100% 41%,7% 17%)"},
  };
  // Hairline's lift at true floor spacing. Two counter-moving bodies and
  // two top-anchored cables replace per-frame redrawing of the SVG paths.
  const elevation = document.querySelector(".elevation");
  if (elevation) {
    const lift = group(elevation, () => {
      const drive = (selector, pose) =>
        layer(lift, elevation.querySelector(selector), 9.5, (v) => ({
          transform: pose(15.76 - 40.53 * v),
        }), 0.27);
      drive(".sketch-cabin", (y) => "translateY(" + y + "px)");
      drive(".sketch-weight", (y) => "translateY(" + -y + "px)");
      drive(".cable-cabin", (y) => "scaleY(" + (1 + y / 70.47) + ")");
      drive(".cable-weight", (y) => "scaleY(" + (1 - y / 66.43) + ")");
    });
  }
  // The prints in the studio book share the clock, crop and performance
  // budget of the other photographs. Keep the refraction inside the glazing.
  function interior(g, frame, img) {
    const salon = frame.matches(".salon-strip");
    const entry = frame.matches(".entry");
    const surface = window.photoSurface;
    if (surface && (salon || entry || frame.matches(".room"))) {
      const panes = salon ? surface.lounge : entry ? [
        {bounds: [.489, .523, .54, .574], clip: "polygon(0 0,100% 0,100% 100%,46% 100%,46% 66%,0 16%)"},
        {bounds: [.547, .523, .613, .578]},
        {bounds: [.62, .523, .669, .58]},
      ] : [
        {bounds: [.535, .45, .57, .53]},
        {bounds: [.582, .45, .707, .537]},
        {bounds: [.72, .45, .803, .55]},
      ];
      const draws = panes.map(pane => surface.refract(img, frame, () => pane));
      g.ripple = (t, level) => draws.forEach(draw => draw(t, level));
    }
    layer(g, frame, salon ? 21 : 17, v => ({
      transform: salon ? "translateX(" + (-16 * v) + "%)" : "scale(" + (1 + .037 * v) + ")",
    }), .37);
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
        // Translate by the original distance after cropping the transparent edges.
        const dx = major ? 62 * (1.4 / 0.97) : 62;
        const dy = major ? -3 * (1.4 / 1.06) : -3;
        layer(g, sweep, 9 + ((i * 3) % 5), move(dx, dy, 0.018, amount ? 0.079 : 0.029), phase);
        if (!amount) {
          if (frame.closest("[data-bound]")) interior(g, frame, img);
          // The compact plan view pans one full-width contact print. Keep its
          // water on that moving plane, under the same mask as the 360° room.
          const print = frame.querySelector(".negative .print");
          if (print) {
            // The pointer looks through the same small arc as the camera.
            const axis = frame.closest("#sightlines").querySelector(".axis");
            layer(g, print, 15, move(1.15, .25), .44);
            layer(g, axis, 15, v => ({transform: "rotate(" + (0.5 - v) * 4.14 + "deg)"}), .44);
            const waves = window.photoSurface?.lounge?.map(patch =>
              window.photoSurface.refract(img, print, () => patch)
            );
            if (waves) g.ripple = (t, level) => waves.forEach(draw => draw(t, level));
          }
          layer(g, decorative(frame, "window-light"), 9.7, move(22, -3, 0.012, 0.068), 0.42);
        } else {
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
              const ox = key === "sail" ? 0.74 : 0.5;
              const oy = key === "terrace" ? .67 : frame.matches(".bay-print") ? .72 : .5;
              Object.assign(world.style, {
                width: width + "px",
                height: height + "px",
                left: (w - width) * ox + "px",
                top: (h - height) * oy + "px",
              });
            };
            // Set the object-fit crop before the first mask paint, including on
            // slow connections where the image loads well after intersection.
            align(bounds);
            const crop = new ResizeObserver(([entry]) => align(entry.contentRect));
            crop.observe(frame);
          } else if (card) {
            const water = shorelines[frame.dataset.shore];
            world = frame.querySelector(".front-print");
            if (water) g.ripple = window.photoSurface?.refract(img, world, () => water);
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
            detail(g, frame, i);
            const hover = (to) => {
              if (!desktop.matches || noMotion) return;
              g.hover = { to, from: g.boost || 1, since: performance.now(), layer };
            };
            card.addEventListener("pointerenter", () => hover(1.2));
            card.addEventListener("pointerleave", () => hover(1));
          }
          if (key) {
            const far = decorative(plane, "horizon");
            const skyWidth = !major ? 1 : key === "shore" ? 0.78 : 0.56;
            const shift = (-sign * depth * 100) / skyWidth;
            far.style.backgroundImage = 'url("' + img.currentSrc + '")';
            layer(
              g,
              far,
              22,
              (v) => ({
                transform: "translate3d(" + shift * v + "%,0,0) scale(" + (1 + depth * v) + ")",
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
              sail(g, boat, key, 29 + i * 6);
              if (draw) g.detail = (t) => birds(t + 7 + i * 3, birdsTile, draw, true);
            }
            if (!major) layer(g, decorative(plane, "cloud-drift"), 13, move(19, 0, 0.07, 0.38));
          }
        }
        if (major) {
          // Start the camera right away. Load the swell after the first
          // paint and fade in on decode.
          const surface = new Image();
          surface.onload = surface.onerror = () => {
            if (surface.naturalWidth)
              hero.style.setProperty("--water-texture", 'url("' + surface.src + '")');
            hero.closest(".hero").classList.add("ready");
          };
          surface.fetchPriority = "low";
          surface.src = "/assets/media/swell.webp";
          const find = (sel) => hero.querySelector(sel);
          const loop = (sel, s, p) => layer(g, find(sel), s, p, phase);
          loop(".sky-a", 17, move(22, 3, 0.23, 0.68));
          loop(".sky-b", 19, move(25, -3, 0.52, 0.21));
          loop(".veil", 12, (v) => ({ opacity: 0.04 + 0.28 * v }));
          traceFacade(g, find(".paper"));
          loop(".glass i", 12, move(key === "shore" ? 94 : 31, 0, 0.15, 0.72));
          loop(".tide", 8.6, move(1.4, 3.8, 0.07, key === "shore" ? 0.16 : 0.32));
          const tile = hero.querySelector(".flock"),
            draw = tile.getContext("2d", { willReadFrequently: true });
          if (draw) g.detail = (t) => birds(t + 27, tile, draw, false);
          sail(g, yacht, key);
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
  if (hero) {
    const cover = hero.querySelector(".base img");
    const extend = () => hero.style.setProperty("--sky", 'url("' + cover.currentSrc + '")');
    cover.addEventListener("load", extend);
    if (cover.complete) extend();
  }
  const proof = document.querySelector(".proof");
  if (proof) {
    group(proof, function () {
      const g = groups.get(proof);
      const [outside, inside] = proof.querySelectorAll("img");
      layer(g, outside, 14, v => ({ transform: "scale(" + (1 + v*.05) + ")" }), 0.4);
      layer(g, inside, 13, v => ({ transform: "scale(" + (1.05 - v*.05) + ")" }), 0.2);
      const dissolve = inside.animate([
        {opacity:0,offset:0}, {opacity:0,offset:.35,easing:wave},
        {opacity:1,offset:.48}, {opacity:1,offset:.82,easing:wave}, {opacity:0,offset:1},
      ], {duration:16800,iterations:Infinity});
      g.layers.push({animation:dissolve});
    });
  }
  // The door slides behind the wall, independently of the view through it.
  // Leave the doorway open on the static page and in reduced motion.
  for (const passage of document.querySelectorAll(".passage")) {
    passage.classList.add("tracked");
    const track = group(passage, () => {
      passage.classList.remove("tracked");
      const door = passage.querySelector(".pocket-door");
      if (!passage.classList.contains("arrived")) {
        const first = door.animate(
          [{transform:"translateX(13%)"}, {transform:"translateX(89%)"}],
          {duration:2350, easing:ease}
        );
        track.layers.push({animation:first, once:true});
      }
      layer(track, passage.querySelector(".floor-light"), 11.5, move(22, 0, .14, .68));
      sync(track);
    });
  }
  const coast = document.querySelector(".waterfront");
  if (coast) {
    const harbour = group(coast, () => {
      layer(harbour, coast.querySelector(".coastline"), 12, v => ({opacity:.56 + .24 * v}));
      const launch = coast.querySelector(".launch").animate({
        transform: ["translateX(0%)","translateX(1120%)"],
        opacity: [0,.93,.93,0], offset:[0,.12,.82,1],
      }, {duration:37000, delay:-4800, iterations:Infinity});
      harbour.layers.push({ animation: launch });
      sync(harbour);
    });
  }
  document.querySelectorAll("[data-drift]").forEach(picture);
  for (const node of document.querySelectorAll("main section:not(.hero):not(#walkthrough),footer")) {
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
  function tune(now) {
    if (strength === target) return;
    const t = Math.min(1, (now - changed) / 1200);
    strength =
      t === 1 ? target : startStrength + ((target - startStrength) * (1 - Math.cos(Math.PI * t))) / 2;
    for (const g of groups.values()) {
      if (g.outside && t !== 1) continue;
      for (const { animation, pose } of g.layers)
        if (pose) animation.effect.setKeyframes([pose((1 - strength) / 2), pose((1 + strength) / 2)]);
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
      g.ripple?.(g.time, strength);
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
  function syncPreference() {
    if (noMotion === reduced.matches) return;
    noMotion = reduced.matches;
    if (noMotion)
      document.getAnimations().forEach((a) => {
        if (a.effect.getTiming().iterations !== Infinity) a.finish();
      });
    groups.forEach(sync);
    run();
  }
  reduced.addEventListener("change", syncPreference);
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
            italic: getComputedStyle(node.parentElement).fontStyle === "italic",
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
  // A project's own photograph forms its title. The ordinary headline reveal
  // remains available if the photo or the optional module hasn't loaded.
  const photoTitles = document.querySelector(".collection, [data-imprint]") && import("./image-letters.js")
    .then(({ titleFlights }) => {
      const flights = titleFlights(reduced);
      document.querySelector(".filters")?.addEventListener("click", () => flights.clear());
      return flights;
    }).catch(() => null);
  async function photoHeadline(el, metrics) {
    const feature = el.closest(".feature");
    const imprint = el.dataset.imprint;
    const photo = imprint ? el.closest("section").querySelector(imprint + " img")
      : feature ? feature.querySelector(".sail img") : el.parentElement.querySelector(".frame img:not(.detail)");
    if (!photo) return headline(el, metrics);
    el.style.opacity = "0";
    const ready = await Promise.race([
      Promise.all([photoTitles, photo.decode()]).then(([renderer]) => renderer).catch(() => null),
      new Promise(resolve => setTimeout(resolve, 450)),
    ]);
    el.style.opacity = "";
    if (noMotion || el.parentElement.hidden) return;
    if (imprint && ready?.fly(el.querySelector("span"), photo, "bay")) {
      animate(el.querySelector("em"), { opacity: 0, transform: "translateY(14px)" },
        { opacity: 1, transform: "none" }, 1060, 510);
    } else if (imprint || !ready?.fly(el, photo, feature ? "facade" : "card")) headline(el, metrics);
  }
  const targets =
    "main h1,main h2:not(.sr),main h3,.kicker,.card .tag,main p:not([role]),.frame,.band,.photo,.draft,.study-view,.facts dl>div,.formbox";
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
        if (noMotion) return;
        // The turning sheet already introduces these prints. Keep the
        // image-to-letter flight, without a second fade beneath it.
        if (el.matches(".turning .card :not(h3)")) return;
        if (photoTitles && el.matches(".card h3,.feature h2,[data-imprint]")) photoHeadline(el, metrics[i]);
        else if (metrics[i]) headline(el, metrics[i]);
        else if (el.matches(".kicker,.tag"))
          animate(el, { opacity: 0, transform: "translateX(-18px)" }, { opacity: 1, transform: "none" }, 950);
        else if (el.matches(".facts dl>div")) {
          const order = [...el.parentElement.children].indexOf(el);
          animate(el, { opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }, 960, 68 * order);
        }
        else if (el.matches(".draft"))
          animate(el, { clipPath: "inset(0 100% 0 0)", opacity: .3 },
            { clipPath: "inset(0 0 0 0)", opacity: 1 }, 1200);
        else if (el.matches(".frame,.band,.photo,.study-view"))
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
  const targetsList = [...document.querySelectorAll(targets)].filter(el => !el.closest(".hero, [data-bound]"));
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
  // The menu replaces the page in the viewport. Sail only while the
  // drawing is visible, and hold the underlying photographs in place.
  if (inlet) {
    const bay = group(inlet, () => {
      const sail = inlet.querySelector(".sloop").animate(
        {transform:["translateX(-100%)", "translateX(630%)"], opacity:[0,1,1,0], offset:[0,.14,.85,1]},
        {duration:39000, delay:-11200, iterations:Infinity}
      );
      bay.layers.push({ animation: sail });
    });
    menu.addEventListener("toggle", () => {
      groups.forEach(sync);
      run();
    });
  }
  const reading = document.querySelector(".reading");
  const masthead = document.querySelector("header");
  let queued = false;
  function updateReading() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      const height = document.documentElement.scrollHeight - innerHeight;
      if (hero) {
        // Direct links to the interior can cross the entire cover in a
        // single frame. Keep the two sets of text from showing together.
        masthead.classList.toggle("past-cover", scrollY > innerHeight * .65);
        masthead.classList.toggle("on-paper", scrollY > 36);
      }
      reading.style.transform = "scaleX(" + (height ? Math.max(0, Math.min(1, scrollY / height)) : 0) + ")";
    });
  }
  window.addEventListener("scroll", updateReading, { passive: true });
  new ResizeObserver(updateReading).observe(document.body);
})();
