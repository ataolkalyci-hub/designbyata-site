// Registration coordinates for the three exposures, all in the facade's 1586 x 992 film gate.
// Each of the hundred layers has its own starting time and local coordinate frame.
const clamp = (t) => Math.max(0, Math.min(1, t));
const smooth = (t) => ((t = clamp(t)), t * t * (3 - 2 * t));
const W = 1586,
  H = 992;
export function construction([land, frame, home], width = W) {
  const film = document.createElement('canvas');
  film.width = width;
  film.height = Math.round((width * H) / W);
  let c = film.getContext('2d', { alpha: false });
  c.scale(film.width / W, film.height / H);
  const layers = [];
  const add = (at, span, run) => layers.push({ at, span, run });
  const path = (pts) => new Path2D('M' + pts.join(' ') + 'Z');
  function expose(image, mask, alpha = 1) {
    c.save();
    c.clip(mask);
    c.globalAlpha = alpha;
    c.drawImage(image, 0, 0, W, H);
    c.restore();
  }
  function panel(a, d, im, points, mode = 'rise') {
    const mask = path(points),
      xs = points.filter((_, i) => !(i % 2)),
      ys = points.filter((_, i) => i % 2);
    const x = Math.min(...xs),
      y = Math.min(...ys),
      w = Math.max(...xs) - x,
      h = Math.max(...ys) - y;
    add(a, d, (f) => {
      c.save();
      c.clip(mask);
      if (f < 1) {
        c.beginPath();
        if (mode === 'rise') c.rect(x - 1, y + h * (1 - f), w + 2, h + 2);
        if (mode === 'slide') c.rect(x - 1, y - 1, (w + 2) * f, h + 2);
        if (mode === 'drop') c.rect(x - 1, y - 1, w + 2, (h + 2) * f);
        if (mode === 'fade') c.globalAlpha = f;
        if (mode !== 'fade') c.clip();
      }
      c.drawImage(im, 0, 0, W, H);
      c.restore();
    });
  }
  function pier(a, x, y, w, h) {
    const mask = path([x, y, x + w, y, x + w, y - h, x, y - h]);
    add(a, 11, (t) => {
      const f = smooth((t - 0.1) / 0.9),
        steel = Math.min(1, t * 1.45),
        top = y - h * f;
      if (t < 1) {
        c.lineWidth = 1.55;
        c.strokeStyle = '#4b382a';
        c.beginPath();
        for (let j = 0; j < 4; j++) {
          const u = x + 1 + ((w - 2) * j) / 3;
          c.moveTo(u, y);
          c.lineTo(u, y - h * steel);
        }
        for (let j = y - 5; j > y - h * steel; j -= 9) {
          c.moveTo(x, j);
          c.lineTo(x + w, j + 1);
        }
        c.stroke();
      }
      c.save();
      c.beginPath();
      c.rect(x - 1, top, w + 2, h + 1);
      c.clip();
      expose(frame, mask);
      c.restore();
      if (t < 1) {
        c.fillStyle = '#77573c';
        c.fillRect(x - 1, top - 1, w + 2, 2);
        c.fillStyle = '#e5b889';
        c.fillRect(x, top - 2, w, 1.4);
      }
    });
  }
  // 1–12. Soil cuts and stepped footings advance in perspective.
  for (let i = 0; i < 12; i++) {
    let a = 139 + 112 * i,
      b = a + 116;
    panel(
      i * 0.59,
      7,
      frame,
      [a, 588 + i * 1.44, b, 588 + (i + 1) * 1.44, b - 31, 666, a - 34, 666],
      'drop',
    );
  }
  // 13–24. Rear piers first, then the front elevation.
  [
    [503, 596, 27, 149],
    [668, 598, 21, 151],
    [896, 602, 19, 152],
    [1059, 607, 18, 159],
    [1248, 614, 20, 165],
    [415, 603, 26, 156],
    [328, 614, 40, 167],
    [562, 621, 57, 179],
    [735, 625, 23, 181],
    [1006, 634, 22, 192],
    [1231, 642, 23, 197],
    [1426, 646, 24, 184],
  ].forEach((v, i) => pier(9 + i * 0.84, ...v));
  // 25–38. Joists and slab. Thin edge strips are separately paced.
  for (let i = 0; i < 12; i++) {
    const x = 232 + i * 96,
      z = x + 97,
      top = 426 - i * 0.97;
    panel(25 + i * 0.64, 6, frame, [x, top, z, top - 1, z, 464, x, 464], 'slide');
  }
  panel(34, 5, frame, [232, 426, 1314, 414, 1348, 445, 232, 447], 'slide');
  panel(36, 4, frame, [324, 456, 1257, 456, 1257, 612, 324, 593], 'fade');
  // 39–45. Second storey.
  [
    [427, 425, 24, 131],
    [506, 425, 22, 119],
    [666, 422, 24, 115],
    [847, 420, 27, 120],
    [329, 426, 39, 139],
    [562, 426, 57, 159],
    [780, 420, 24, 153],
  ].forEach((v, i) => pier(34 + i * 0.91, ...v));
  // 46–55. Overhang.
  const roof = path([288, 271, 791, 236, 918, 303, 915, 318, 525, 338, 288, 289]);
  for (let i = 0; i < 10; i++) {
    const x = 288 + i * 63;
    add(46 + i * 0.66, 6, (f) => {
      c.save();
      c.beginPath();
      c.rect(x - 1, 222, f * 65, 128);
      c.clip();
      expose(frame, roof);
      c.restore();
    });
  }
  // 56–65. Pool shell, terrace and individual step reveals.
  const deck = [0, 658, 130, 641, 370, 615, 1140, 624, 1467, 647, 1432, 817, 1465, 993, 0, 993];
  for (let i = 0; i < 10; i++) {
    add(22 + i * 1.31, 11, (f) => {
      c.save();
      c.beginPath();
      c.rect(i * 159 - 1, 609, 163, f * 389);
      c.clip();
      expose(frame, path(deck));
      c.restore();
    });
  }
  // 66–75. Stone infill, glazing and interior.
  for (let i = 0; i < 10; i++) {
    let x = 327 + i * 114;
    panel(
      54 + i * 0.99,
      10,
      home,
      [x, 446, x + 116, 446, x + 116, 641, x, 640],
      i % 3 === 0 ? 'rise' : 'slide',
    );
  }
  // 76–83. Upper suite, shutters and balcony.
  for (let i = 0; i < 8; i++) {
    let x = 328 + i * 69.5;
    panel(
      63 + i * 0.96,
      10,
      home,
      [x, 285 - i * 0.6, x + 71, 285 - i * 0.6, x + 71, 426, x, 427],
      'rise',
    );
  }
  // 84–90. Fascias, stone flue, glazing, stair and terrace seating.
  panel(
    70,
    7,
    home,
    [288, 272, 792, 237, 918, 302, 918, 319, 844, 323, 616, 302, 330, 304, 288, 292],
    'slide',
  );
  panel(68, 11, home, [547, 616, 548, 246, 608, 245, 630, 301, 630, 615]);
  panel(72, 8, home, [275, 378, 803, 368, 803, 425, 275, 426], 'slide');
  panel(71, 9, home, [230, 425, 1321, 411, 1334, 458, 232, 452], 'slide');
  panel(74, 9, home, [120, 615, 320, 568, 477, 570, 1011, 612, 1009, 668, 545, 665, 135, 642], 'fade');
  panel(76, 10, home, [969, 611, 1464, 609, 1391, 998, 740, 998], 'rise');
  panel(77, 10, home, [5, 647, 203, 616, 981, 650, 906, 701, 0, 668], 'slide');
  // 91–99. Water and bridge. Follow the coping instead of sweeping across the garden.
  const basin = path([0, 625, 975, 656, 792, 993, 0, 993]);
  for (let i = 0; i < 9; i++) {
    add(80 + i * 0.91, 10, (f) => {
      c.save();
      c.beginPath();
      c.rect(i * 109 - 1, 609, 112, 393);
      c.clip();
      c.beginPath();
      c.rect(0, 994 - f * 380, 992, 388);
      c.clip();
      expose(home, basin);
      c.restore();
    });
  }
  // 100. Reconcile the photographic edges as the garden and sconces light up.
  add(86, 14, (f) => {
    c.globalAlpha = f;
    c.drawImage(home, 0, 0, W, H);
    c.globalAlpha = 1;
  });
  // Retain the settled courses so each tick draws only the moving spans.
  const cache = document.createElement('canvas');
  cache.width = film.width;
  cache.height = film.height;
  const base = cache.getContext('2d', { alpha: false }),
    output = c;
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
        if (l.at < clock) l.run(smooth((clock - l.at) / l.span));
      }
      return film;
    },
  };
}
