// The three photographs have the same camera. Work in the 1586 × 992 gate,
// including on phones, so each joint meets the next at the same point.
const W = 1586,
  H = 992;
const clamp = (t) => Math.max(0, Math.min(1, t));
const smooth = (t) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(t));
const polygon = (points) => new Path2D('M' + points.join(' ') + 'Z');
const rect = (x, y, w, h) => {
  const p = new Path2D();
  p.rect(x, y, w, h);
  return p;
};

export function construction([land, frame, home], width = W) {
  const film = document.createElement('canvas');
  film.width = width;
  film.height = Math.round((width * H) / W);
  const output = film.getContext('2d', { alpha: false });
  output.scale(film.width / W, film.height / H);
  let c = output;
  const layers = [];
  const add = (at, span, run) => layers.push({ at, span, run });

  function expose(image, mask, alpha = 1, dy = 0) {
    c.save();
    c.translate(0, dy);
    c.clip(mask);
    c.globalAlpha = alpha;
    c.drawImage(image, 0, 0, W, H);
    c.restore();
  }
  function fill(mask, color) {
    c.fillStyle = color;
    c.fill(mask);
  }
  function line(x, y, u, v, color, w = 1) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    c.strokeStyle = color;
    c.lineWidth = w;
    c.stroke();
  }
  // Moving formwork follows the local edge, never the edges of the viewport.
  function run(at, span, image, cut, start, end, lean = 0) {
    add(at, span, (f) => {
      c.save();
      if (f < 1) {
        const x = start + (end - start) * f;
        const side = end > start ? -W * 2 : W * 2;
        c.clip(polygon([x - lean, 0, x + lean, H, side, H, side, 0]));
      }
      expose(image, cut);
      c.restore();
    });
  }
  function set(at, span, cut, drop = 5) {
    add(at, span, (f) => expose(home, cut, smooth(f * 1.55), -drop * (1 - f)));
  }

  // The back edge of the foundation is just below the olive trees. The
  // excavation has one continuous lip. Its far wall comes into view first.
  const grade = polygon([
    111, 645, 315, 608, 512, 591, 900, 598, 1205, 610, 1455, 618, 1479, 676, 944, 675, 122, 649,
  ]);
  run(0, 12, frame, grade, 69, 1512, -92);
  const well = polygon([
    0, 659, 132, 642, 971, 663, 817, 833, 817, 856, 801, 876, 799, 900, 779, 919, 778, 944, 755, 992, 0,
    992,
  ]);
  add(7, 18, (f) => {
    const y = 610 + 410 * f;
    const edge = polygon([0, 612, 975, 645, 974, y + 32, 0, y]);
    c.save();
    c.clip(well);
    c.clip(edge);
    c.drawImage(frame, 0, 0, W, H);
    if (f < 1) line(0, y - 2, 974, y + 30, 'rgba(49,33,21,.55)', 5);
    c.restore();
  });
  // The terrace is poured to the right of the basin. The risers recede
  // towards the house, each with its own nosing.
  const terrace = polygon([
    955, 661, 1468, 657, 1476, 701, 1388, 751, 1468, 865, 1464, 895, 807, 859, 807, 833,
  ]);
  run(15, 12, frame, terrace, 580, 1570, -310);
  const risers = [
    [815, 855, 1468, 887, 1466, 931, 798, 903],
    [799, 900, 1466, 928, 1411, 974, 779, 949],
    [779, 945, 1414, 968, 1376, 992, 751, 992],
  ];
  risers.forEach((points, i) => run(23 + i * 1.65, 7, frame, polygon(points), 710, 1480));

  // The thin face of each cage catches the western sun. Concrete follows
  // the stirrups up to the soffit. Its temporary top face vanishes on contact.
  function pier(at, x, foot, w, head) {
    const height = foot - head;
    const cut = rect(x, head, w, height);
    const returnWidth = Math.min(w * 0.36, 12);
    add(at, 11.5, (f) => {
      const tip = foot - height * smooth(f * 1.35);
      const top = foot - height * smooth((f - 0.18) / 0.82);
      if (f < 1) {
        c.save();
        c.clip(rect(x - 1, tip, w + 2, top - tip + 2));
        for (const u of [x + 1, x + w * 0.31, x + w - returnWidth, x + w - 1]) {
          line(u, tip, u, top + 1, '#372a20', 1.85);
          line(u - 0.5, tip, u - 0.5, top + 1, '#d8ad7a', 0.56);
        }
        for (let y = foot - 3; y > tip; y -= 9) {
          if (y > top + 2) continue;
          line(x, y, x + w - returnWidth, y - 0.45, '#46352b', 1.4);
          line(x + w - returnWidth, y - 0.45, x + w, y + 1.5, '#917654', 1.35);
        }
        c.restore();
      }
      c.save();
      c.clip(rect(x, top, w, height));
      expose(frame, cut);
      c.restore();
      if (f < 1) {
        const depth = Math.min((top - head) * 0.08, 3.6, (foot - top) * 0.4);
        const d = x + w - returnWidth;
        fill(
          polygon([x, top, d, top, x + w, top + depth * 0.42, x + returnWidth, top + depth * 0.85]),
          '#ad8866',
        );
        line(x, top, d, top, '#f0ca93', 1.25);
        line(d, top, x + w, top + depth * 0.42, '#56402e', 1.4);
      }
    });
  }
  // Rear row, then the exposed edges facing the water.
  [
    [504, 593, 24, 457],
    [668, 598, 21, 457],
    [900, 601, 15, 455],
    [1060, 606, 15, 453],
    [1254, 612, 12, 451],
    [417, 601, 23, 453],
    [328, 613, 39, 449],
    [563, 621, 56, 444],
    [736, 624, 19, 445],
    [1007, 632, 18, 441],
    [1234, 640, 18, 441],
    [1427, 646, 22, 464],
  ].forEach((coords, i) => pier(6.8 + i * 0.9, ...coords));

  // Work out from the central support, casting the soffit before the edge beam.
  function cantilever(at, span, cut, left, support, right) {
    add(at, span, (f) => {
      const x = support - (support - left) * smooth(f * 1.41);
      const u = support + (right - support) * f;
      c.save();
      c.clip(rect(x, 0, u - x, H));
      expose(frame, cut);
      c.restore();
    });
  }
  const soffit = polygon([
    234, 441, 1316, 432, 1334, 449, 1074, 455, 841, 459, 506, 459, 330, 450, 234, 445,
  ]);
  const fascia = polygon([233, 426, 1326, 414, 1336, 437, 233, 445]);
  cantilever(24, 11, soffit, 231, 578, 1336);
  cantilever(25.6, 11, fascia, 231, 578, 1336);
  // Rejoin the slab to its last support behind the overhanging olive.
  const canopy = polygon([1299, 405, 1380, 370, 1480, 379, 1464, 498, 1417, 494, 1360, 465, 1296, 452]);
  add(34, 4, (f) => expose(frame, canopy, f));
  [
    [429, 425, 20, 316],
    [506, 425, 21, 331],
    [668, 423, 21, 318],
    [850, 421, 24, 314],
    [330, 426, 36, 294],
    [563, 425, 56, 268],
    [781, 422, 22, 274],
  ].forEach((coords, i) => pier(32 + i * 1.04, ...coords));
  const roof = polygon([288, 272, 791, 236, 916, 302, 916, 317, 858, 321, 516, 338, 288, 288]);
  cantilever(47, 10, roof, 287, 578, 917);

  // Leave the loose furniture out of the glass and stone passes. The
  // silhouettes share edges where the cushions overlap in perspective.
  const loungers = [
    [209, 599, 275, 588, 294, 575, 330, 575, 330, 610, 285, 614, 249, 625, 209, 623],
    [284, 602, 342, 592, 358, 577, 400, 578, 400, 604, 328, 629, 284, 627],
    [365, 608, 420, 596, 436, 580, 475, 581, 478, 615, 406, 632, 365, 629],
  ];
  const seating = [
    [1293, 649, 1331, 649, 1347, 616, 1372, 615, 1394, 653, 1394, 726, 1299, 721],
    [1033, 682, 1097, 683, 1106, 710, 1034, 710],
    [1101, 684, 1139, 674, 1146, 655, 1195, 657, 1210, 676, 1240, 683, 1241, 718, 1102, 711],
    [1004, 706, 1020, 701, 1338, 718, 1344, 798, 1004, 775],
  ];
  const furniture = new Path2D();
  furniture.addPath(
    polygon([
      209, 599, 275, 588, 294, 575, 330, 575, 330, 593, 342, 592, 358, 577, 400, 578, 400, 599, 420, 596,
      436, 580, 475, 581, 478, 615, 406, 632, 365, 629, 365, 620, 328, 629, 284, 627, 284, 615, 249, 625,
      209, 623,
    ]),
  );
  furniture.addPath(polygon(seating[0]));
  furniture.addPath(
    polygon([
      1004, 706, 1020, 701, 1034, 702, 1033, 682, 1097, 683, 1101, 689, 1101, 684, 1139, 674, 1146, 655,
      1195, 657, 1210, 676, 1240, 683, 1241, 712, 1338, 718, 1344, 798, 1004, 775,
    ]),
  );

  const bare = rect(0, 0, W, H);
  bare.addPath(furniture);

  // Read the coursing from the actual pier. Adjacent returns meet at the
  // corner after a short delay rather than turning the wall on all at once.
  function masonry(at, x, base, w, rows, delay) {
    let bottom = base;
    const face = rect(x, rows.at(-1), w, base - rows.at(-1));
    rows.forEach((top, i) => {
      const block = rect(x, top, w, bottom - top + 0.55);
      add(at + i * delay, 3.1, (f) => {
        c.save();
        if (base > 575) c.clip(bare, 'evenodd');
        c.translate(0, -4 * (1 - f));
        const alpha = smooth(f * 1.55);
        expose(home, block, alpha);
        c.globalAlpha = alpha * 0.38;
        fill(block, '#231e18');
        c.restore();
      });
      bottom = top;
    });
    // Grazing light arrives at the base first, after the stone has settled.
    add(73 + (base < 500 ? 4 : 0) + x / 228, 10, (f) => {
      c.save();
      if (base > 575) c.clip(bare, 'evenodd');
      expose(home, face, f);
      if (f < 1) {
        const glow = c.createLinearGradient(x, base, x, rows.at(-1));
        glow.addColorStop(0, 'rgba(255,186,96,.16)');
        glow.addColorStop(1, 'rgba(255,186,96,0)');
        c.globalAlpha = Math.sin(f * Math.PI);
        fill(face, glow);
      }
      c.restore();
    });
  }
  masonry(45, 328, 599, 24, [584, 568, 551, 536, 518, 502, 487, 473, 458, 446], 0.76);
  masonry(46, 550, 612, 61, [597, 578, 559, 542, 527, 512, 497, 478, 458, 445], 0.84);
  set(53, 7, rect(611, 446, 50, 161), 0);
  masonry(54, 330, 426, 30, [411, 394, 375, 357, 341, 323, 306, 292], 0.94);
  masonry(56, 550, 423, 52, [408, 391, 375, 356, 341, 326, 311, 292, 276, 260, 249], 0.91);
  masonry(57, 602, 423, 25, [398, 377, 355, 334, 314, 292, 274], 1.12);
  masonry(58, 787, 421, 95, [401, 382, 363, 345, 328, 312, 298, 278], 1.03);

  // Separate jambs, curtains and leaves. A very faint reflection crosses
  // the pane as it seats in its track, then the photograph carries the light.
  function glazing(at, x, end, top, base) {
    const width = end - x,
      height = base - top;
    const pane = rect(x, top, width + 0.5, height);
    const behindBeds = x < 480 && base > 575;
    add(at, 4, (f) => {
      c.save();
      if (behindBeds) c.clip(bare, 'evenodd');
      expose(home, rect(x, top, 5, height * f));
      c.restore();
    });
    add(at + 1.35, 6, (f) => {
      c.save();
      if (behindBeds) c.clip(bare, 'evenodd');
      c.clip(rect(x + 4, top, width - 3.5, height));
      c.globalAlpha = smooth(f * 1.24);
      const dx = behindBeds ? 0 : (1 - f) * Math.min(width * 0.38, 32);
      c.drawImage(home, -dx, 0, W, H);
      if (f < 1) {
        fill(pane, 'rgba(19,17,14,' + 0.41 * (1 - f) + ')');
        const spot = x - 55 + (width + 130) * f;
        const streak = c.createLinearGradient(spot - 42, top, spot + 6, top + 13);
        streak.addColorStop(0, 'rgba(255,245,216,0)');
        streak.addColorStop(0.55, 'rgba(255,245,216,.17)');
        streak.addColorStop(1, 'rgba(255,245,216,0)');
        fill(pane, streak);
      }
      c.restore();
    });
  }
  [
    [352, 403, 447, 605],
    [403, 469, 447, 607],
    [469, 551, 447, 611],
    [660, 694, 448, 612],
    [694, 741, 448, 614],
    [741, 901, 448, 622],
    [901, 961, 448, 624],
    [961, 1026, 447, 629],
    [1026, 1149, 446, 631],
    [1149, 1245, 445, 637],
  ].forEach((coords, i) => glazing(49 + i * 1.12, ...coords));
  [
    [484, 551, 290, 424],
    [626, 683, 281, 424],
    [683, 738, 279, 422],
    [738, 789, 277, 421],
  ].forEach((coords, i) => glazing(59 + i * 1.4, ...coords));

  // The vertical walnut fins are separate blades. Let each catch its thin
  // sunlit edge as it turns open around its left jamb.
  function fins(at, x, y, end, base, n) {
    const pitch = (end - x) / n;
    for (let i = 0; i < n; i++) {
      const u = x + pitch * i;
      add(at + (i * 9) / n, 4, (f) => {
        const w = (pitch + 0.5) * f;
        c.save();
        if (base > 615) c.clip(bare, 'evenodd');
        expose(home, rect(u, y, w, base - y));
        if (f < 1) line(u + w, y, u + w, base, 'rgba(249,182,100,.52)', 0.7);
        c.restore();
      });
    }
  }
  fins(58, 1244, 443, 1472, 645, 30);
  fins(62, 358, 285, 485, 424, 26);
  set(63, 8, polygon([275, 380, 789, 366, 789, 420, 275, 427]), 3);

  // The real folded metal edge is still unlit while fixed to the formwork.
  function trim(at, outline, from, to) {
    const edge = polygon(outline);
    add(at, 8, (f) => {
      c.save();
      c.clip(rect(from, 0, (to - from) * f, H));
      expose(home, edge);
      fill(edge, 'rgba(21,17,13,.49)');
      c.restore();
    });
    // The western edge warms up first. Use the actual LED strip in the
    // exposure so the light travels around its corner with the soffit.
    add(at + 12, 11, (f) => {
      const reach = from - 90 + (to - from + 180) * f;
      expose(home, edge);
      if (f === 1) return;
      const shade = c.createLinearGradient(reach - 88, 0, reach + 88, 0);
      shade.addColorStop(0, 'rgba(21,17,13,0)');
      shade.addColorStop(1, 'rgba(21,17,13,.49)');
      fill(edge, shade);
    });
  }
  trim(60, [231, 425, 1304, 411, 1330, 442, 1216, 451, 327, 451, 231, 445], 213, 1370);
  trim(
    64,
    [
      288, 271, 550, 254, 550, 249, 601, 247, 609, 251, 792, 237, 918, 302, 918, 319, 881, 321, 881, 310,
      789, 279, 626, 292, 627, 278, 550, 278, 550, 295, 328, 300, 288, 288,
    ],
    258,
    960,
  );

  const walk = polygon([
    122, 628, 331, 585, 544, 598, 1148, 623, 1476, 637, 1475, 703, 1433, 820, 1379, 871, 831, 828, 831, 817,
    963, 665, 688, 652, 122, 632,
  ]);
  // Carry the exposed stone immediately in front of the seats back under
  // them. Crop from the same perspective and the same pool of light.
  add(61, 10, (f) => {
    c.save();
    c.clip(furniture);
    c.globalAlpha = f;
    c.drawImage(home, 532, 615, 271, 27, 206, 574, 273, 60);
    for (let row = 0; row < 6; row++) {
      c.drawImage(home, 881 + row * 6, 798, 394, 25, 1002, 650 + row * 25, 394, 25);
    }
    c.drawImage(home, 1336, 571, 60, 40, 1336, 611, 60, 40);
    c.restore();
  });
  add(62, 10, (f) => {
    c.save();
    c.clip(bare, 'evenodd');
    expose(home, walk, f);
    c.restore();
  });
  loungers.forEach((outline, i) => set(64 + i * 1.2, 5, polygon(outline), 6));
  seating.forEach((outline, i) => set(65.5 + i * 1.28, 6, polygon(outline), 5));
  const stairs = [
    [831, 817, 1386, 858, 1371, 904, 819, 866],
    [818, 865, 1371, 899, 1357, 949, 800, 911],
    [798, 906, 1361, 946, 1320, 986, 778, 954],
    [777, 951, 1330, 984, 1330, 993, 747, 993],
  ];
  stairs.forEach((points, i) => set(73 + i * 1.74, 5.6, polygon(points), 5));

  // The six treads shorten towards the far bank. Close their joints in
  // depth order, leaving the pedestal visible below until the water rises.
  const joints = [
    [692, 653, 787, 657],
    [667, 665, 765, 672],
    [644, 678, 746, 685],
    [615, 692, 723, 700],
    [581, 710, 696, 717],
    [541, 727, 660, 738],
    [486, 755, 624, 766],
  ];
  for (let i = 0; i < joints.length - 1; i++) {
    const [x, y, u, v] = joints[i],
      [a, b, d, e] = joints[i + 1];
    set(73 + i * 1.45, 4.5, polygon([x, y - 1, u, v - 1, d, e + 7, a, b + 6]), 9);
  }

  // The waterline rises along the pool wall. In the photograph the footing
  // under the bridge is solid. It stays dry above the waterline throughout.
  const pool = polygon([
    0, 622, 128, 629, 694, 654, 787, 660, 963, 667, 830, 819, 829, 852, 742, 993, 0, 993,
  ]);
  const basin = rect(0, 0, W, H);
  basin.addPath(polygon([692, 654, 788, 659, 623, 773, 484, 760]));
  add(76, 18, (f) => {
    c.save();
    c.clip(pool);
    c.clip(basin, 'evenodd');
    const wave = new Path2D();
    const level = 613 + 389 * Math.pow(1 - f, 1.32);
    for (let x = 0; x <= 996; x += 6) {
      const y = level + x * 0.059 + 1.6 * Math.sin(x * 0.079 + f * 11) + Math.sin(x * 0.151 - f * 15);
      if (x === 0) wave.moveTo(x, y);
      else wave.lineTo(x, y);
    }
    wave.lineTo(1000, H + 4);
    wave.lineTo(0, H + 4);
    wave.closePath();
    c.save();
    c.clip(wave);
    c.drawImage(home, 0, 0, W, H);
    if (f < 1) {
      const shade = c.createLinearGradient(0, level, -1.65, level + 28);
      shade.addColorStop(0, 'rgba(12,25,23,.45)');
      shade.addColorStop(1, 'rgba(12,25,23,0)');
      fill(wave, shade);
    }
    c.restore();
    if (f < 1) {
      c.strokeStyle = 'rgba(222,228,202,.30)';
      c.lineWidth = 1.25;
      c.stroke(wave);
    }
    c.restore();
  });
  // As the lights settle, reconcile the distant olive grove and its shadows.
  add(84, 16, (f) => {
    c.globalAlpha = f;
    c.drawImage(home, 0, 0, W, H);
    c.globalAlpha = 1;
  });

  // Bake completed pieces in paint order. Only the moving joints are
  // projected each frame. A replay starts with bare land.
  layers.sort((a, b) => a.at - b.at);
  const cache = document.createElement('canvas');
  cache.width = film.width;
  cache.height = film.height;
  const base = cache.getContext('2d', { alpha: false });
  base.scale(cache.width / W, cache.height / H);
  let last = -1,
    settled = 0;
  return {
    film,
    layers: layers.length,
    paint(t) {
      const clock = clamp(t) * 100;
      if (last === clock) return film;
      if (last < 0 || clock < last) {
        settled = 0;
        base.drawImage(land, 0, 0, W, H);
      }
      last = clock;
      if (clock >= 100) {
        c.drawImage(home, 0, 0, W, H);
        return film;
      }
      c = base;
      while (settled < layers.length && layers[settled].at + layers[settled].span <= clock) {
        layers[settled++].run(1);
      }
      c = output;
      c.drawImage(cache, 0, 0, W, H);
      for (let i = settled; i < layers.length; i++) {
        const l = layers[i];
        if (l.at >= clock) break;
        l.run(smooth((clock - l.at) / l.span));
      }
      return film;
    },
  };
}
