// Astra · the construction clock is in seconds. All the geometry uses the same
// calibrated 1672 × 941 camera. Seeking redraws the actual parts at that instant.
window.AstraSite = (() => {
  const W = 1672,
    H = 941,
    clamp = (x) => Math.max(0, Math.min(1, x));
  const s = (x) => {
    x = clamp(x);
    return x * x * (3 - 2 * x);
  };
  const at = (t, start, span) => s((t - start) / span);
  const steps = [0, 2.45, 5.05, 7.65, 10.25, 14.45, 17.35],
    end = 20;
  // [back left, front right, base, soffit] in depth order, including rear piers.
  const piers = [
    [
      [758, 777, 535, 455],
      [874, 897, 535, 453],
      [968, 994, 532, 448],
      [998, 1019, 532, 450],
      [1129, 1146, 531, 454],
      [1148, 1177, 533, 442],
      [1233, 1257, 534, 444],
      [1279, 1343, 533, 435],
      [1412, 1518, 532, 426],
      [825, 857, 539, 431],
      [1051, 1086, 544, 422],
      [1365, 1402, 544, 413],
    ],
    [
      [755, 775, 421, 355],
      [873, 894, 414, 360],
      [970, 995, 405, 335],
      [1006, 1026, 405, 373],
      [1150, 1177, 401, 329],
      [1313, 1348, 394, 320],
      [1523, 1548, 396, 293],
      [824, 854, 415, 310],
      [1049, 1084, 401, 287],
      [1363, 1398, 396, 275],
    ],
    [
      [1004, 1024, 271, 240],
      [1150, 1172, 266, 217],
      [1293, 1337, 255, 191],
      [1520, 1544, 275, 199],
      [962, 987, 272, 198],
      [1052, 1082, 265, 171],
      [1364, 1396, 258, 163],
    ],
  ];
  // Real slab silhouettes. Front fascia, soffit and upper deck are cast separately.
  const slabs = [
    [
      'M624 539 Q677 532 832 533 L1474 519 1460 559 Q1020 578 660 561 Q620 552 624 539Z',
      'M624 539 Q642 572 1390 558 L1530 518 1496 573 1360 605 Q956 618 702 602 Q634 595 624 581 Z',
      622,
      1520,
      551,
      571,
    ],
    [
      'M649 449 C742 419 993 428 1270 414 Q1450 409 1553 426 L1550 465 858 464 Q680 464 649 449Z',
      'M649 451 L649 426 C748 396 998 404 1308 389 Q1474 381 1552 405 L1552 432 C1420 397 1082 433 906 431 Q713 433 649 451Z',
      649,
      1550,
      442,
      402,
    ],
    [
      'M660 334 Q754 280 1050 282 L1498 256 1595 301 1555 389 Q891 394 668 344Z',
      'M660 337 L660 311 C682 270 931 271 1190 256 Q1454 228 1598 286 L1598 313 C1398 256 1215 285 957 293 Q692 303 660 337Z',
      660,
      1597,
      323,
      267,
    ],
    [
      'M828 217 L916 144 1432 137 1625 223 1615 288 Q1318 234 1043 259 Q829 247 828 217Z',
      'M828 218 L828 194 Q874 121 1025 126 L1392 134 Q1477 124 1512 176 L1477 183 Q1442 151 1282 167 Q893 124 828 218Z',
      827,
      1514,
      196,
      149,
    ],
  ].map(([a, b, ...bounds]) => [new Path2D(a), new Path2D(b), ...bounds]);
  const intervals = [
    'M624 539 L623 522 L646 519 V451 L791 432 L1344 391 L1554 419 L1554 551 1400 560 1256 559 1227 606 1143 609 1103 615 Q620 615 624 575Z',
    'M648 450 L648 350 672 352 659 335 Q825 307 1003 286 L1350 260 1594 300 1597 402 1543 436 Q1470 405 1179 425 L842 443Z',
    'M659 336 L659 283 710 254 912 239 829 224 828 175 924 119 1035 116 1183 119 1233 73 1341 58 1349 133 1471 115 1540 186 1614 215 1616 296 1568 307 Q1461 271 1311 281 Q668 288 659 336Z',
  ].map((v) => new Path2D(v));
  const decks = [
    new Path2D('M625 523 Q765 502 1117 534 L1112 568 Q675 570 625 544Z'),
    new Path2D('M665 443 V409 Q786 387 1014 378 L1360 357 1529 373 V405 L1270 427 Q800 429 665 443Z'),
    new Path2D('M665 335 V281 Q770 259 1043 249 L1497 219 1550 267 Q799 318 665 335Z'),
    new Path2D('M845 215 Q849 128 1007 117 L1473 119 1486 159 Q877 150 845 215Z'),
  ];
  const tree = new Path2D('M912 126 V8 H1464 V128 L1387 133 1175 129Z');
  const golden = '#ffe5ae';
  function painter(canvas, assets) {
    canvas.width = W;
    canvas.height = H;
    const c = canvas.getContext('2d'),
      { frame, land, coast, dusk } = assets;
    const photo = (img, a = 1) => {
      if (a <= 0) return;
      c.globalAlpha = clamp(a);
      c.drawImage(img, 0, 0, W, H);
      c.globalAlpha = 1;
    };
    function mask(path, fn) {
      c.save();
      c.clip(path);
      fn();
      c.restore();
    }
    function rect(x, y, w, h, fn) {
      if (w <= 0 || h <= 0) return;
      c.save();
      c.beginPath();
      c.rect(x, y, w, h);
      c.clip();
      fn();
      c.restore();
    }
    function line(x, y, u, v, color, width = 1, a = 1) {
      if (a <= 0) return;
      c.globalAlpha = clamp(a);
      c.strokeStyle = color;
      c.lineWidth = width;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(u, v);
      c.stroke();
      c.globalAlpha = 1;
    }
    function face(points, tint) {
      c.fillStyle = tint;
      c.beginPath();
      c.moveTo(...points[0]);
      for (let i = 1; i < points.length; i++) c.lineTo(...points[i]);
      c.closePath();
      c.fill();
    }
    // A rectangular prism with receding side and cap, lit from the sea.
    function pier(x, y, w, h, d) {
      const u = x + w,
        v = y - h,
        dx = 0.44 * d,
        dy = -0.22 * d;
      face(
        [
          [x, y],
          [u, y],
          [u, v],
          [x, v],
        ],
        '#ad7850',
      );
      face(
        [
          [u, y],
          [u + dx, y + dy],
          [u + dx, v + dy],
          [u, v],
        ],
        '#69402b',
      );
      face(
        [
          [x, v],
          [u, v],
          [u + dx, v + dy],
          [x + dx, v + dy],
        ],
        '#f1c7a0',
      );
      line(x, y, x, v, golden, 1, 0.84);
    }
    function survey(t) {
      const rise = at(t, 0.14, 0.8),
        a = rise * (1 - at(t, 1.32, 0.78));
      if (!a) return;
      for (let l = 0; l <= 13; l++) {
        const x = 627 + 62 * l;
        line(x, 564, x + 130 * rise, 564 - 41 * rise, '#fff0ca', 1.2, a * 0.76);
        line(x - 6, 564, x + 6, 564, golden, 1.4, a);
        line(x, 556, x, 572, golden, 1.4, a);
      }
      for (let l = 0; l < 6; l++)
        line(636 + 24 * l, 563 - l * 7, 636 + 24 * l + 820 * rise, 572 - l * 11, golden, 1.2, a * 0.72);
      line(629, 594, 638 + 769 * rise, 606, golden, 1, a);
      for (let l = 0; l < 8; l++) {
        const p = at(t, 0.48 + l * 0.075, 0.45) * (1 - at(t, 1.42 + l * 0.05, 0.39));
        if (p) pier(735 + l * 91, 558, 54, p * 25, 36);
      }
    }
    function cage(x, w, y, h, head, alpha) {
      if (h < 1 || alpha <= 0) return;
      const a = alpha;
      w = Math.min(25, w);
      // Four longitudinal bars tied together with bent links.
      for (let k = 0; k < 4; k++) {
        const u = x + (w * k) / 3;
        line(u, y, u, y - h, '#493728', 1.7, a);
        line(u - 0.6, y, u - 0.6, y - h, golden, 0.65, a * 0.65);
      }
      for (let v = y - 6; v > y - h + 3; v -= 8) {
        line(x, v, x + w, v - 1, '#584332', 1.4, a);
        line(x, v - 1, x + w, v - 2, golden, 0.6, a * 0.55);
      }
      line(x - 3, y - h, x + w + 3, y - h - 1, golden, 1, a * head);
    }
    function posts(t, level) {
      const group = piers[level],
        start = 2.17 + level * 2.6;
      group.forEach(([x, u, y, top], i) => {
        let width = u - x;
        const offset = i * 0.074 + Math.sin(i * 2.4) * 0.034;
        const bar = at(t, start + offset, 0.59),
          cast = at(t, start + 0.26 + offset, 0.63);
        if (!bar) return;
        const h = (y - top) * cast;
        if (width < 40) cage(x + 3, width - 6, y, (y - top + 15) * bar, 1, 1 - at(t, start + 1.65, 0.5));
        if (h <= 0) return;
        if (cast < 1) {
          line(x - 2, y, x + width * 1.9, y - 1, '#34220f', 4, 0.48 * cast);
          pier(x + 1, y, Math.min(width - 3, 21), h, 10);
        }
        rect(x, y - h, width, h + 0.5, () => photo(frame));
        if (cast < 1) line(x, y - h, u, y - h - 1, golden, 1.7, 0.95);
      });
    }
    function pour(t, i) {
      const [body, edge, x, u, y, z] = slabs[i];
      const f = at(t, i === 0 ? 1.12 : 3.58 + (i - 1) * 2.6, 1.12);
      if (!f) return;
      const front = (u - x) * f;
      const pos = i === 0 ? x + front : u - front;
      const x0 = i === 0 ? x - 2 : pos;
      const r = y + ((z - y) * (pos - x)) / (u - x);
      // Perspective formwork rails lead the concrete, then its thicker face follows.
      if (f < 1) {
        const a = Math.min(1, (1 - f) * 7, f * 12);
        line(i ? u : x, i ? z : y, pos, r, golden, 1.5, 0.83 * a);
        for (let k = 0; k < 8; k++) {
          const off = 9 * k * (i ? 1 : -1);
          line(pos + off, r + 14, pos + off + 18, r - 19, golden, 0.9, a * 0.85);
        }
      }
      rect(x0, 50, front + 4, 600, () => mask(body, () => photo(frame)));
      const cast = at(f, 0.08, 0.92);
      mask(edge, () => {
        const dx = (u - x + 4) * cast;
        rect(i ? u - dx : x - 2, 60, dx, 620, () => photo(frame));
        if (cast < 1) {
          c.fillStyle = '#ffdc97a8';
          c.fillRect(i ? u - dx : x + dx, 87, 2, 526);
        }
      });
    }
    function services(t, i) {
      const time = t - (3.64 + i * 2.6);
      if (time < 0) return;
      const y = [540, 395, 267][i],
        z = [425, 288, 161][i];
      // Temporary shoring, receding steel trusses and their ties.
      for (let j = 0; j < 14; j++) {
        const x = (i === 2 ? 954 : 740) + j * (i === 2 ? 42 : 56);
        const h = (y - z) * at(time, j * 0.04, 0.48);
        if (h <= 0) continue;
        const a = (1 - at(time, 0.78, 0.45)) * at(time, j * 0.04, 0.16);
        line(x, y, x, y - h, '#644321', 2.7, a);
        line(x - 1, y, x - 1, y - h, '#f7bf77', 0.9, a);
        if (j > 0) line(x - 56, y, x, y - h, '#685442', 1, 0.72 * a);
      }
      const p = at(time, 0.55, 0.76);
      mask(intervals[i], () => {
        if (p > 0) rect(605, 48, 1035 * p, 612, () => photo(frame));
      });
      if (i === 2) mask(tree, () => photo(land));
    }
    function fitout(t, i) {
      const time = t - (10.27 + i * 0.66);
      if (time < 0) return;
      // Once closed the bays share a single opaque draw.
      if (time >= 1.98) return mask(intervals[i], () => photo(coast));
      // Each glass bay and its bronze stile are installed separately.
      const base = [548, 425, 315][i],
        top = [402, 272, 128][i],
        start = [614, 639, 643][i];
      mask(intervals[i], () => {
        for (let k = 0; k < 22; k++) {
          const x = start + k * 46;
          const r = at(time, 0.052 * k, 0.56);
          if (!r) continue;
          const yy = base + 42 - (base + 65 - top) * r;
          rect(x - 0.4, yy, 47, 611 - yy, () => {
            photo(coast);
            if (r < 1) {
              c.fillStyle = '#fff2ce38';
              c.fillRect(x, yy, 46, (base - yy) * 0.76);
              line(x, yy, x, base + 18, '#ffe4aa', 1.5, 1 - r);
              line(x, yy, x + 46, yy - 2, golden, 1.4, 1 - r);
            }
          });
        }
        if (time > 1.4) photo(coast, at(time, 1.4, 0.58));
      });
    }
    function fins(t) {
      const runs = [
        [816, 86, 438, 517, 6],
        [1136, 114, 429, 520, 9],
        [1296, 84, 421, 510, 8],
        [1171, 77, 288, 370, 7],
        [1119, 42, 175, 253, 6],
      ];
      for (let n = 0; n < runs.length; n++) {
        const [x, w, y, v, step] = runs[n];
        const a = at(t, 10.26 + n * 0.23, 0.24);
        if (!a) continue;
        if (t >= 13.5 + n * 0.17 + w * 0.0053) {
          rect(x, y, Math.ceil(w / step) * step, v - y, () => photo(coast));
          continue;
        }
        c.fillStyle = 'rgba(41,29,18,' + 0.81 * a + ')';
        c.fillRect(x, y, w, v - y);
        for (let l = 0; l < w; l += step) {
          const start = 12.71 + n * 0.17 + l * 0.0053,
            arrive = at(t, start, 0.5);
          if (arrive <= 0) continue;
          const h = (v - y) * arrive;
          rect(x + l - 0.5, v - h, step + 1, h, () => photo(coast));
          line(x + l, v - h, x + l, v, '#ffce8c', 1.2, 0.66 * (1 - at(t, start + 0.33, 0.46)));
        }
      }
    }
    function landscape(t) {
      // Plantings, pool glazing and pool fill occupy distinct contours.
      const parts = [
        [665, 222, 185, 92],
        [680, 341, 131, 72],
        [1178, 131, 265, 164],
        [1216, 301, 327, 152],
        [1362, 394, 241, 161],
        [873, 4, 446, 140],
      ];
      for (let i = 0; i < parts.length; i++) {
        let [x, y, w, h] = parts[i];
        let f = at(t, 14.34 + i * 0.19, 0.9);
        if (!f) continue;
        const opening = new Path2D();
        opening.ellipse(
          x + w * 0.5,
          y + h * (1 - f * 0.5),
          w * 0.76 * f,
          h * 0.78 * f,
          0,
          0,
          Math.PI * 2,
        );
        rect(x, y, w, h, () => mask(opening, () => photo(coast, f)));
      }
      // The water line climbs behind the glass.
      mask(decks[0], () => {
        const fill = at(t, 15.45, 1.45);
        photo(frame, 1 - fill);
        rect(615, 573 - fill * 74, 530, 90, () => photo(coast));
      });
      photo(coast, at(t, 15.98, 1.18));
      if (t > 17.25) {
        const dark = at(t, 17.38, 2.62);
        photo(dusk, dark);
        for (let i = 1; i < 4; i++) {
          const light = at(t, 17.39 + (i - 1) * 0.46, 0.87);
          if (light)
            mask(decks[i], () => rect(602, 43, 952 * light, 580, () => photo(dusk, light * (1 - dark))));
        }
      }
    }
    // Reuse the registered shell while installing glass, louvers and landscaping.
    // The cache is independent of time, including when seeking backwards.
    let shell;
    function structure(t) {
      photo(land);
      survey(t);
      pour(t, 0);
      for (let i = 0; i < 3; i++) {
        posts(t, i);
        pour(t, i + 1);
        services(t, i);
      }
    }
    return function draw(t) {
      if (t < 10.25) return structure(t);
      if (!shell) {
        structure(10.25);
        shell = document.createElement('canvas');
        shell.width = W;
        shell.height = H;
        shell.getContext('2d').drawImage(canvas, 0, 0);
      } else {
        photo(shell);
      }
      for (let i = 0; i < 3; i++) fitout(t, i);
      fins(t);
      // Warm limestone caps replace the grey slab edges independently of the bays.
      for (let i = 1; i < 4; i++) {
        const a = at(t, 13.16 + (i - 1) * 0.34, 0.86);
        if (a) mask(decks[i], () => rect(620, 70, 972 * a, 500, () => photo(coast)));
      }
      landscape(t);
    };
  }
  return { steps, end, painter };
})();
