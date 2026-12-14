// These paths follow the photographed step cuts, not the browser viewport.
// All positions are in native pixels relative to the cropped light study.
const cove = (() => {
  const { reduced } = edition;
  const studies = {
    wide: {
      box: [1672, 941, 760, 80, 740, 780],
      table: [276, 98, 526, 128, 448, 246, 248, 227],
      rim: "M141 221L193 84Q197 74 206 70L253 47Q260 44 272 45L565 80Q577 82 584 89L619 124",
      shoulder: "M166 272Q176 282 190 283L503 318Q528 319 541 311L580 288",
      glints: [
        [138, 227],
        [517, 345],
        [472, 637],
        [566, 86],
      ],
      pool: [429, 608, 97, 37, -0.34],
    },
    tall: {
      box: [941, 1672, 170, 200, 600, 600],
      table: [220, 79, 429, 103, 364, 205, 194, 187],
      rim: "M104 180L151 65Q153 58 160 55L202 33Q209 30 218 31L459 67Q468 69 475 77L501 104",
      shoulder: "M130 224Q134 232 145 233L400 266Q419 269 433 262L469 242",
      glints: [
        [106, 188],
        [422, 292],
        [371, 531],
        [464, 73],
      ],
      pool: [342, 511, 87, 28, -0.31],
    },
    ruby: {
      box: [1672, 941, 740, 190, 820, 600],
      table: [260, 163, 449, 104, 414, 268, 309, 301],
      rim: "M210 350L192 180Q192 170 198 161L231 116Q235 110 245 107L459 37Q468 34 477 41L514 70",
      shoulder: "M519 78L538 244Q540 252 533 266L504 310Q498 323 483 326L258 386",
      glints: [
        [636, 34],
        [248, 384],
        [461, 83],
        [538, 249],
      ],
      pool: [300, 464, 184, 41, -0.38],
    },
    diamond: {
      box: [1672, 941, 850, 110, 760, 690],
      table: [251, 172, 450, 112, 492, 265, 303, 323],
      rim: "M202 342L154 199Q151 188 157 177L183 134Q188 127 198 124L448 51Q471 44 485 52L531 74",
      shoulder: "M228 358L274 379Q286 383 299 379L557 299Q575 292 582 280L603 241",
      glints: [
        [189, 130],
        [574, 341],
        [475, 79],
        [259, 556],
      ],
      pool: [520, 588, 158, 45, -0.48],
    },
    bench: {
      box: [1536, 1024, 560, 202, 620, 520],
      table: [231, 103, 390, 141, 349, 228, 207, 194],
      rim: "M142 189L180 90Q183 83 191 80L213 71Q221 68 230 70L421 116L446 148",
      shoulder: "M425 117Q460 87 517 53L605 0",
      glints: [
        [425, 118],
        [467, 86],
        [374, 294],
        [314, 395],
      ],
      pool: [262, 453, 97, 23, 0.33],
    },
    setting: {
      box: [1122, 1402, 135, 333, 850, 698],
      table: [266, 102, 560, 102, 522, 265, 305, 265],
      rim: "M169 286V108Q169 89 180 82L225 40Q237 31 252 31H580Q605 31 616 41L660 82",
      shoulder: "M195 321L224 346Q234 355 250 355H586Q603 355 618 343L661 307Q670 298 670 280",
      glints: [
        [192, 73],
        [616, 365],
        [656, 308],
        [581, 51],
      ],
      band: "M164 463C227 516 327 539 408 540C504 542 589 523 652 466Q679 487 686 509C666 616 521 651 408 652C283 651 157 619 137 510Z",
    },
  };
  const portrait = matchMedia("(max-aspect-ratio: 1/1)");
  const { sin, cos } = Math;
  const palette = {
    emerald: ["#73f1b7", "#d8ffec", "#064e35"],
    ruby: ["#fe644c", "#ffdeca", "#670519"],
    diamond: ["#ecf6ff", "#fffaf3", "#74593b"],
  };

  function planes(study, clear) {
    const [x, y, u, v, r, s, a, b] = study.table;
    const point = (p, q) => [
      (1 - q) * (x + p * (u - x)) + q * (a + p * (r - a)),
      (1 - q) * (y + p * (v - y)) + q * (b + p * (s - b)),
    ];
    // Opposing steps are paired. A lit edge faces a dark return.
    const bands = clear
      ? [0, 0.13, 0.21, 0.33, 0.46, 0.54, 0.61, 0.75, 0.88, 1]
      : [0, 0.18, 0.46, 0.64, 0.83, 1];
    const cut = bands.slice(1).map((bottom, i) => {
      const top = bands[i];
      const taper = (k) => (clear ? 0.26 * (1 - Math.abs(2 * k - 1)) : 0);
      return new Path2D(
        "M" +
          [
            point(taper(top), top),
            point(1 - taper(top), top),
            point(1 - taper(bottom), bottom),
            point(taper(bottom), bottom),
          ].join("L") +
          "Z",
      );
    });
    return {
      cut,
      rim: new Path2D(study.rim),
      shoulder: new Path2D(study.shoulder),
      band: study.band && new Path2D(study.band),
    };
  }

  function lamp(ctx, study, paths, stone, white, t) {
    const [, , , , w, h] = study.box;
    ctx.clearRect(0, 0, w, h);
    const [base, fire, shade] = palette[stone];
    const metal = white ? "#fffdfa" : "#ffedba";
    const sweep = (0.5 + 0.47 * sin(t * 0.77 - 0.37) + 0.03 * sin(t * 1.7)) * w;
    const width = w * (white ? 0.143 : 0.104);
    const travel = ctx.createLinearGradient(sweep - width, 0, sweep + width, 0);
    travel.addColorStop(0, metal + "00");
    travel.addColorStop(0.5, metal);
    travel.addColorStop(1, metal + "00");
    ctx.strokeStyle = travel;
    ctx.lineCap = "round";
    for (const path of [paths.rim, paths.shoulder]) {
      ctx.globalAlpha = 0.21;
      ctx.lineWidth = white ? 12 : 8;
      ctx.stroke(path);
      ctx.globalAlpha = 0.92;
      ctx.lineWidth = 2.6;
      ctx.stroke(path);
    }
    // The inner face is concave. The narrow window reflection runs in
    // the opposite direction to the broad source on the outer shoulder.
    if (paths.band) {
      const centre = 406 - 137 * sin(t * 0.77 - 0.37);
      const beam = ctx.createLinearGradient(centre - 104, 555, centre + 82, 532);
      const tint = white ? "#fafcff" : "#fff5c9";
      const dark = white ? "#482d21" : "#603008";
      beam.addColorStop(0, dark + "00");
      beam.addColorStop(0.18, dark + "2e");
      beam.addColorStop(0.32, tint + "06");
      beam.addColorStop(0.57, tint + "74");
      beam.addColorStop(0.61, tint + "4e");
      beam.addColorStop(0.86, tint + "07");
      beam.addColorStop(1, tint + "00");
      ctx.fillStyle = beam;
      ctx.globalAlpha = 0.89;
      ctx.fill(paths.band);
      const drift = sin(t * 0.77 - 0.37);
      spill(711 + drift * 9, 236 + drift * 24, 92, 17, 1.23, metal, 0.24 + drift * 0.17);
    }
    const [x, y, u] = study.table;
    const clear = stone === "diamond";
    const origin = (0.5 + 0.6 * sin(t * 0.82)) * (u - x) + x;
    const reflected = ctx.createLinearGradient(origin - 97, y, origin + 138, y + 74);
    reflected.addColorStop(0, fire + "00");
    reflected.addColorStop(0.29, base + "60");
    reflected.addColorStop(0.45, fire);
    reflected.addColorStop(0.52, clear ? "#fff1c5" : fire);
    reflected.addColorStop(0.66, base + "4b");
    reflected.addColorStop(1, base + "00");
    paths.cut.forEach((p, i) => {
      const power = sin(t * (clear ? 1.15 : 0.84) + i * 1.84 + 0.25 * cos(t * 1.73));
      ctx.fillStyle = power > 0 ? base : shade;
      ctx.globalAlpha = Math.abs(power) ** 3 * (clear ? 0.21 : 0.134);
      ctx.fill(p);
      ctx.fillStyle = reflected;
      ctx.globalAlpha = (0.5 + 0.5 * power) ** 2 * (clear ? 0.68 : 0.37);
      ctx.fill(p);
    });
    function spill(x, y, rx, ry, angle, color, alpha) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.scale(rx, ry);
      const light = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      light.addColorStop(0, color);
      light.addColorStop(0.4, color + "77");
      light.addColorStop(1, color + "00");
      ctx.fillStyle = light;
      ctx.globalAlpha = alpha;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    }
    if (study.pool) {
      const [px, py, rx, ry, tilt] = study.pool;
      const caustic = (1 + sin(t * 1.09 - 0.35)) * 0.5;
      spill(
        px + rx * 0.32 * sin(t * 0.8),
        py,
        rx,
        ry,
        tilt,
        stone === "ruby" ? "#ff5a27" : metal,
        0.09 + 0.43 * caustic,
      );
      if (clear)
        for (let i = 0; i < 6; i++) {
          const phase = t * 0.83 + i * 4.7;
          const cx = px + (i - 3) * 34 + 13 * sin(phase);
          const cy = py + (3 - i) * 18 + 6 * cos(phase);
          const beam = (0.5 + 0.48 * sin(phase * 1.85)) ** 2;
          spill(cx, cy, 44, 5, -0.28, "#fffbed", beam);
          spill(cx, cy, 23, 3, -1.17, "#fff5cf", beam * 0.83);
        }
    }
    study.glints.forEach(([x, y], i) => {
      const intensity = (0.5 + 0.5 * cos((1.39 + i * 0.13) * t + i * 3.9)) ** 7;
      if (intensity < 0.003) return;
      spill(x, y, 28, 17, 0, metal, intensity * 0.49);
      spill(x, y, 42, 3.2, -0.31, metal, intensity * 0.94);
      spill(x, y, 4.5, 4.5, 0, "#ffffff", intensity);
    });
  }

  // Each exposure owns its clock. No active canvas behind the loupe.
  function light(frame, id, finish = () => id) {
    const panel = document.createElement("canvas");
    panel.className = "reflections";
    panel.setAttribute("aria-hidden", "true");
    const ctx = panel.getContext("2d");
    if (!ctx) return;
    frame.append(panel);
    let key,
      study,
      paths,
      last = 0,
      time = 0,
      raf = 0;
    function paint(now) {
      raf = requestAnimationFrame(paint);
      if (last && now - last < 33) return;
      if (last) time += Math.min(100, now - last) / 1000;
      last = now;
      const name = id === "cover" ? (portrait.matches ? "tall" : "wide") : id;
      const material = finish();
      const white = material.startsWith("platinum") || name === "diamond";
      const stone = material.split("-").pop();
      if (key !== name + material) {
        key = name + material;
        study = studies[name];
        const [sw, sh, x, y, w, h] = study.box;
        Object.assign(panel.style, {
          left: (100 * x) / sw + "%",
          top: (100 * y) / sh + "%",
          width: (100 * w) / sw + "%",
          height: (100 * h) / sh + "%",
        });
        panel.width = w;
        panel.height = h;
        paths = planes(study, stone === "diamond");
      }
      lamp(ctx, study, paths, stone in palette ? stone : "emerald", white, time);
    }
    return (on) => {
      if (on && !raf) raf = requestAnimationFrame(paint);
      if (!on && raf) {
        cancelAnimationFrame(raf);
        raf = last = 0;
      }
    };
  }

  function watch(frame, id, finish) {
    const run = light(frame, id, finish);
    if (!run) return;
    const live = frame.closest("[data-live]");
    const sync = () =>
      run(
        live.classList.contains("active") &&
          !document.hidden &&
          !reduced.matches &&
          !document.querySelector("dialog[open]"),
      );
    const observer = new MutationObserver(sync);
    observer.observe(live, { attributes: true, attributeFilter: ["class"] });
    for (const d of document.querySelectorAll("dialog"))
      observer.observe(d, { attributes: true, attributeFilter: ["open"] });
    reduced.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    sync();
  }
  watch(document.querySelector("#craft .still"), "bench");
  const setting = document.querySelector("#explore .still");
  const variant = () => setting.querySelector(".piece.chosen")?.id || "gold-emerald";
  watch(setting, "setting", variant);
  return { light };
})();
