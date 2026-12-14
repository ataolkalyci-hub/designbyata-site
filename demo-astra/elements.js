// Photographic material maps are registered to these projected surfaces in camera space.
// Each water patch has its own horizon, wave length and wind direction.
window.AstraClimate = (() => {
  const W = 1672,
    H = 941,
    { sin, cos, min, max, PI } = Math;
  const regions = [
    [
      [
        0,
        490,
        W,
        451,
        1.85,
        'M0 499H613L595 529 545 542 531 581V655Q537 678 798 686V709L1036 727V744L1074 738 1309 749V759L1345 761 1584 773 1624 786 1672 760V941H0Z',
      ],
      [
        624,
        510,
        810,
        65,
        0.96,
        'M631 527Q684 504 829 516L1427 532 1427 555Q1200 582 699 559Q630 554 631 541Z',
      ],
      [903, 0, 380, 127, 1.18, 'M908 0H1275V102L1113 92 1098 109 1012 102 913 94Z', 'crown'],
    ],
    [
      [0, 636, W, 305, 3.2, 'M0 643Q355 658 766 678L1672 732V941H0Z'],
      [0, 570, 193, 88, 1, 'M0 577H192L107 637H0Z'],
      [120, 0, 1490, 251, 2.9, 'M129 0H1592L671 156 462 250 225 244 136 78Z', 'reflected'],
      [
        0,
        299,
        393,
        244,
        0.86,
        'M0 324L115 355 234 365 390 412 374 508 324 520 216 540 95 509 0 529Z',
        'crown',
      ],
    ],
    [
      [
        626,
        528,
        915,
        90,
        1.34,
        'M642 544L839 534 1090 542 1398 555V611L635 571ZM1456 562L1532 566V573H1456Z M865 527H879V602H865ZM902 531H914V603H902Z',
      ],
      [913, 460, 632, 110, 0.68, 'M914 474H1405V552L1076 539 914 504ZM1453 474H1534V559L1453 554Z'],
      [55, 524, 229, 99, 1.75, 'M59 537H279V578L58 620Z', 'stove'],
      [590, 214, 283, 145, 0.94, 'M600 266L851 220 864 350 686 320 596 346Z', 'crown'],
    ],
    [
      [
        406,
        454,
        1115,
        208,
        1.08,
        'M420 470H1490L1513 532 1432 613 1405 639 931 607 577 581 417 568Z',
      ],
      [592, 684, 96, 82, 1.8, 'M604 684H680V760H604Z', 'stove'],
      [
        0,
        0,
        1284,
        347,
        1.9,
        'M0 0H1233L1279 277 685 337 495 303 332 319 124 237 0 213Z',
        'hanging',
      ],
    ],
    // Cedar gallery and upper room. Coordinates use a normalized frame
    // so the same stencil works for a 760w image or its full resolution source.
    [
      [
        806,
        350,
        309,
        184,
        1.92,
        'M810 406L922 377L990 356L1097 401V437L1009 426L1079 482L946 431L909 503L887 436L815 475Z',
        'crown',
      ],
      [
        1300,
        485,
        372,
        183,
        1.6,
        'M1340 504H1431V568L1355 560Z M1440 497H1643V649L1580 649L1532 615L1452 594Z',
      ],
      [295, 576, 1086, 365, 4.1, 'M301 934L776 584L883 602L1042 644L1196 725L1371 929Z', 'shade'],
    ],
    [
      [838, 404, 523, 90, 1.75, 'M907 410H1354L1333 486Q1142 465 1008 463L978 436Z'],
      [
        819,
        190,
        262,
        193,
        2.36,
        'M836 221L952 201L1043 190L1066 265L982 228L984 303L921 259L893 361L858 336L869 271L840 309Z',
        'crown',
      ],
      [
        1274,
        1,
        398,
        709,
        9.4,
        'M1445 3H1672V704L1521 688L1420 685L1294 656Q1392 452 1445 3Z',
        'linen',
      ],
      [0, 175, 570, 210, 2.3, 'M0 196L543 176L560 376H0Z', 'shade'],
    ],
  ];
  const mix = (a, b, f) =>
    ((((a & 0xff00ff) * (256 - f) + (b & 0xff00ff) * f) >>> 8) & 0xff00ff) |
    ((((a & 0xff00) * (256 - f) + (b & 0xff00) * f) >>> 8) & 0xff00) |
    0xff000000;
  function makeCanvas(node, x = 0, y = 0, w = W, h = H, scale = 1) {
    const out = document.createElement('canvas');
    out.width = Math.round(w * scale);
    out.height = Math.round(h * scale);
    Object.assign(out.style, {
      left: (100 * x) / W + '%',
      top: (100 * y) / H + '%',
      width: (100 * w) / W + '%',
      height: (100 * h) / H + '%',
    });
    node.append(out);
    return out;
  }
  function surface(node, base, def) {
    const [l, t, width, height, amplitude, contour, kind] = def;
    const scale = min(1, Math.sqrt((kind ? 168000 : 206000) / (width * height)));
    const pane = makeCanvas(node, l, t, width, height, scale);
    const { width: w, height: h } = pane,
      ctx = pane.getContext('2d');
    const sampler = document.createElement('canvas');
    sampler.width = w;
    sampler.height = h;
    const read = sampler.getContext('2d', { willReadFrequently: true });
    const visible = ctx.createImageData(w, h),
      dst = new Uint32Array(visible.data.buffer);
    const stencil = new Path2D(contour);
    read.save();
    read.scale(w / width, h / height);
    read.translate(-l, -t);
    read.fill(stencil, 'evenodd');
    read.restore();
    const mask = new Uint32Array(read.getImageData(0, 0, w, h).data.buffer);
    const rows = [];
    for (let y = 0; y < h; y++) {
      const spans = [];
      let a = -1;
      for (let x = 0; x <= w; x++) {
        const on = x < w && mask[y * w + x];
        if (on && a < 0) a = x;
        if (!on && a >= 0) {
          spans.push([a, x]);
          a = -1;
        }
      }
      rows.push(spans);
    }
    // The smaller bay photographs use responsive source sets. Sample the full
    // intrinsic image independently of its density-corrected display width.
    read.drawImage(base, (-l * w) / width, (-t * h) / height, (W * w) / width, (H * h) / height);
    const source = new Uint32Array(read.getImageData(0, 0, w, h).data.buffer);
    const chamber = kind === 'stove',
      branch = kind === 'crown' || kind === 'hanging',
      reflection = kind === 'reflected',
      cloth = kind === 'linen',
      shadow = kind === 'shade',
      moored = kind === 'moored',
      swash = kind === 'swash';
    return function draw(time, gain) {
      pane.style.opacity = String(gain);
      if (!gain) return;
      const power = amplitude * scale;
      for (let y = 0; y < h; y++) {
        if (!rows[y].length) continue;
        const depth = y / h,
          py = depth * (height / 9 + 6) * (1.84 - depth * 0.85);
        const size = power * (0.22 + depth * 1.24);
        const tide = sin(py * 0.91 - time * 1.82) + 0.58 * cos(py * 1.97 + time * 2.35);
        const flow = chamber ? time * 9 : time * 1.9;
        for (const [start, end] of rows[y]) {
          let dx = 0,
            dy = 0;
          for (let x = start; x < end; x += 9) {
            const u = (x + 9) / (27 * scale),
              m = sin(u + py * 0.71 - flow),
              n = cos(u * 0.53 - py * 1.31 - time * 1.41);
            const k = sin(u * 0.47 + py * 2.91 + flow * 1.6 + 0.77 * n);
            let sx = size * (1.18 * m + n + k * 0.4),
              sy = size * (tide + m * 0.64 - n * 0.66 + k * 0.38);
            if (cloth) {
              // Keep the hem and the outer contour still. The folds move
              // inside the cloth without pulling the rail behind it.
              const free = min(
                1,
                depth * 1.7,
                max(0, (0.92 - depth) * 9),
                (x - start) / 38,
                (end - x) / 44,
              );
              const gust =
                sin(time * 0.89 - depth * 2.1) + 0.4 * sin(time * 1.55 + depth * 3.5 - u * 0.24);
              sx = power * free * (gust + 0.22 * cos(u * 0.9 - depth * 4 + time * 0.84));
              sy = power * free * (0.16 + 0.16 * gust);
            } else if (shadow) {
              const edge = min(1, depth * 8, (1 - depth) * 10, (x - start) / 28, (end - x) / 28);
              const sun = sin(time * 0.47 + depth * 0.6) + 0.25 * sin(time * 1.06 + u * 0.16);
              sx = power * edge * sun;
              sy = -0.39 * sx;
            } else if (moored) {
              // The mast follows a small roll about the waterline. Blend back
              // into the fixed horizon at the sides of this patch.
              const roll = sin(time * 1.04) * 0.0038 + 0.0018 * cos(time * 1.6);
              const edge = min(1, (x - start) / 16, (end - x) / 16, (1 - depth) * 18);
              sx = edge * (h * 0.92 - y) * roll;
              sy = edge * ((x - w * 0.5) * roll + scale * 1.54 * sin(time * 1.38));
            } else if (swash) {
              const front = sin(tide * 0.22 + time * 1.03 - depth * 5 + u * 0.11);
              const edge = min(1, (x - start) / 12, (end - x) / 12, (1 - depth) * 11, depth * 10);
              sx = power * edge * (front + 0.21 * m);
              sy = power * edge * (-0.58 * front + 0.16 * n);
            } else if (branch) {
              // The tips move with the wind. The trunk and frame remain registered.
              const anchor = kind === 'crown' ? 1 - depth : depth;
              const wind =
                sin(time * 0.84 + 0.84 * u * 0.12) + 0.42 * sin(time * 1.82 - u * 0.67 + py * 0.11);
              const taper = min(1, (x - start) / 14, (end - x) / 14);
              sx = power * anchor * taper * (wind + 0.38 * m);
              sy = power * anchor * taper * (0.34 * wind + 0.3 * n);
            } else if (reflection) {
              // A second, slower ripple field for the caustics cast onto the soffit.
              sx = power * (1 - depth) * (0.97 * m + 0.44 * n + 0.35 * k);
              sy = power * (1 - depth) * (0.62 * n + 0.44 * m);
            } else if (chamber) {
              sx = power * (1 - depth) * 3.2 * sin(u * 5 + time * 7 + depth * 8 + 2 * m);
              sy = power * (1 - depth) * 7 * cos(u * 8 + flow + 1.7 * m);
            }
            const ix = (sx - dx) / 9,
              iy = (sy - dy) / 9,
              limit = min(x + 9, end);
            for (let j = x; j < limit; j++, dx += ix, dy += iy) {
              const tx = min(w - 1.01, max(0, j + dx)),
                ty = min(h - 1.01, max(0, y + dy));
              const i = (ty | 0) * w + (tx | 0),
                f = (tx * 256) & 255;
              const color = mix(
                mix(source[i], source[i + 1], f),
                mix(source[i + w], source[i + w + 1], f),
                (ty * 256) & 255,
              );
              if (cloth) {
                const weight = min(
                  1,
                  (j - start) / 13,
                  (end - j) / 13,
                  depth * 11,
                  max(0, (0.925 - depth) * 13),
                );
                dst[y * w + j] = (color & 0xffffff) | ((255 * weight) << 24);
              } else dst[y * w + j] = color;
            }
          }
        }
      }
      ctx.putImageData(visible, 0, 0);
    };
  }

  function glow(c, x, y, rx, ry, color, a) {
    c.save();
    c.translate(x, y);
    c.scale(rx, ry);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(255,180,74,0)');
    c.globalAlpha = max(0, min(1, a));
    c.fillStyle = g;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }
  function flame(c, x, y, t, n) {
    const f = sin(t * 7.42 + n * 4) + sin(t * 4.86 + n * 5.3) * 0.4;
    const h = 12 + 6 * f,
      w = 2.1 + sin(t * 8 + n) * 0.82;
    c.globalAlpha = 0.5 + 0.18 * f;
    c.beginPath();
    c.moveTo(x - w, y);
    c.bezierCurveTo(x - 4, y - h * 0.48, x + 4, y - h * 0.48, x + f * 4, y - h);
    c.bezierCurveTo(x + f * 6, y - h * 0.62, x + 1 + w * 2, y - h * 0.4, x + w, y);
    c.fillStyle = n % 3 ? '#ffa135' : '#ffdd82';
    c.fill();
  }
  function gull(c, x, y, t, s, seed) {
    const flap = Math.sin(t * 6.4 + seed) * max(0.06, cos(t * 1.07 + seed));
    const bank = sin(t * 0.96 + seed) * 0.16;
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    c.rotate(bank);
    c.beginPath();
    c.moveTo(-4, 0);
    c.lineTo(3, -0.7);
    c.lineTo(5, 0.1);
    c.lineTo(-4, 1);
    c.fill();
    for (let k = 0; k < 2; k++) {
      const d = k ? 1 : -1;
      c.beginPath();
      c.moveTo(1, 0);
      c.quadraticCurveTo(d * 4, -5 + flap * 3, d * 12, flap * 8 - 2);
      c.quadraticCurveTo(d * 5, -3.8 + flap * 3, -2, 0.8);
      c.fill();
    }
    c.restore();
  }
  function sky(c, t, scene, portrait) {
    const a = (t + 3) % 31;
    if (a > 15) return;
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = '#2d2a29';
    c.globalAlpha = 0.84 * min(1, a / 2, (15 - a) / 2);
    for (let i = 0; i < 5; i++) {
      const r = (a - i * 0.32) / 15;
      const x = scene === 0 ? (portrait ? 381 : 40) + r * 695 : r * 1566;
      const y =
        (scene === 0 ? 215 : 399) - r * 121 + sin(i * 3.75) * 24 + sin(a * 0.52 + i) * 9 + i * 4;
      if (scene === 0 && x > 816) continue;
      gull(c, x, y, t, 0.49 + 0.09 * cos(i * 7.3) + r * 0.15, i * 7.74);
    }
    c.globalAlpha = 1;
  }
  const noise = (index) => {
    const v = sin(index * 93.765 + 1.333) * 34563.22;
    return v - Math.floor(v);
  };
  function sparkle(c, x, y, w, h, t, n, power) {
    c.fillStyle = '#fff7dd';
    for (let i = 0; i < n; i++) {
      const phase = sin(t * (1.7 + noise(i) * 1.35) + i * 2.48);
      if (phase < 0.62) continue;
      const d = noise(i + 57),
        a = x + (noise(i + 51) - 0.5) * w + 4 * sin(t + i);
      c.globalAlpha = (phase - 0.62) * power;
      c.fillRect(a, y + d * h + 1.6 * sin(t * 1.6 + i), 1 + d * 4.2, 1.22);
    }
    c.globalAlpha = 1;
  }
  // Material patches share one clock and keep the photograph as their source.
  function climate(node, id, base) {
    const patches = regions[id].map((def) => surface(node, base, def));
    const air = makeCanvas(node, 0, 0, W, H, 0.86),
      c = air.getContext('2d');
    c.scale(air.width / W, air.height / H);
    let previous = -1;
    return function tick(t, build, low, portrait) {
      if (t - previous < (low ? 0.045 : 0.029)) return;
      previous = t;
      for (let p = 0; p < patches.length; p++) {
        let gain = 1;
        if (id === 0 && p > 0) gain = min(1, max(0, build - 16.1));
        const type = regions[id][p][5];
        if (low && (type === 'crown' || type === 'hanging' || type === 'reflected')) gain = 0;
        if (type === 'shade') gain *= 0.64;
        patches[p](t, gain);
      }
      c.clearRect(0, 0, W, H);
      if (id === 0 || id === 3) sky(c, t, id, portrait);
      c.globalCompositeOperation = 'screen';
      if (id === 0) {
        sparkle(c, 280, 515, 392, 305, t, 160, 0.92);
        sparkle(c, 672, 805, 244, 106, t, 95, 0.86);
        if (build >= 16.9) {
          sparkle(c, 858, 519, 286, 14, t * 1.4, 90, 1.22);
          const g = (1 + sin(t * 0.8)) * 0.12;
          glow(c, 925 + 118 * cos(t * 0.24), 377, 125, 74, '#ffbf79', 0.08 + g);
          for (let i = 0; i < 8; i++)
            glow(
              c,
              860 + 83 * i,
              485 - 156 * (i % 3),
              65,
              56,
              '#ffae4d',
              0.055 + 0.033 * cos(t * 0.76 + i),
            );
        }
        sparkle(c, 1094, 780, 1050, 150, t, 186, 1.09);
        for (const [x, y] of [
          [618, 672],
          [700, 689],
          [821, 718],
          [1056, 744],
          [1320, 760],
          [1607, 790],
        ]) {
          const wave = sin(t * 1.27 + x) * 0.5 + 0.5;
          glow(c, x + sin(t + x) * 5, y + 42, 14 + 5 * wave, 89, '#ffac46', 0.11 + 0.08 * wave);
        }
        glow(c, 516 + 56 * sin(t * 0.29), 278, 440, 300, '#ffd4ac', 0.085 + 0.05 * sin(t * 0.55));
      } else if (id === 1) {
        sparkle(c, 690, 693, 374, 216, t, 282, 1.45);
        sparkle(c, 154, 666, 307, 164, t, 117, 1.17);
        for (let i = 0; i < 24; i++) {
          const phase = i * 0.58;
          glow(
            c,
            320 + i * 40 + 65 * sin(phase + t * 0.73),
            125 + 62 * cos(i + t * 0.86),
            112,
            9 + 11 * (1 + cos(phase + t * 1.3)),
            '#ffbb54',
            0.055 + 0.05 * sin(i * 3.7 + t * 1.28),
          );
        }
        glow(c, 732, 487, 133, 92, '#ffe4ae', 0.21 + 0.1 * sin(t * 0.81));
      } else if (id === 4) {
        // Light spilling between the slats, softened by the palm outside.
        const sun = sin(t * 0.58);
        glow(c, 1484, 530, 267, 156, '#ffebba', 0.15 + 0.065 * sun);
        for (let j = 0; j < 18; j++) {
          const x = 26 + j * 54 - 0.92 * j * j;
          const y = 312 + 132 * cos(j * 0.37 + t * 0.52) + 76 * cos(j * 1.31);
          glow(c, x, y, 25 - j * 0.94, 109, '#ffd392', 0.105 + 0.073 * sin(t * 1.21 + j * 0.41));
        }
        c.save();
        c.translate(768, 804);
        c.rotate(-0.3);
        for (let j = -2; j <= 2; j++)
          glow(
            c,
            j * 19,
            j * 36 + 2.4 * sun,
            348,
            15,
            '#ffdba3',
            0.07 + 0.05 * cos(t * 0.72 + j * 0.71),
          );
        c.restore();
      } else if (id === 5) {
        const breath = sin(t * 0.87 - 0.6);
        glow(c, 1387, 302, 206, 176, '#ffda86', 0.19 + 0.103 * breath);
        glow(c, 1461 + breath * 12, 560, 44, 270, '#fff8cb', 0.09 + 0.07 * breath);
        glow(c, 495, 486, 67, 56, '#ffd387', 0.085 + 0.028 * cos(t * 0.94));
        sparkle(c, 1294, 410, 63, 67, t, 74, 0.98);
        // Fold highlights cast by linen on the stone strip beside the rug.
        for (let j = 0; j < 4; j++)
          glow(
            c,
            1387 + j * 39 + 7 * breath,
            805,
            11,
            161,
            '#fbcc83',
            0.095 + 0.061 * cos(t * 0.92 + j),
          );
      } else {
        const room = id === 2,
          x = room ? 177 : 638,
          y = room ? 601 : 748;
        glow(
          c,
          x,
          y,
          room ? 221 : 119,
          107,
          '#ff7c13',
          0.22 + sin(t * 8) * 0.032 + sin(t * 15.5) * 0.017,
        );
        const n = room ? 27 : 10;
        for (let i = 0; i < n; i++) {
          const dx = (i - n / 2) * (room ? 6.15 : 2.65);
          flame(c, x + dx, y + (room ? -dx * 0.18 : 0), t, i);
        }
        for (let i = 0; i < 13; i++) {
          const p = (t * 0.48 + noise(i + 56)) % 1;
          c.globalAlpha = sin(PI * p) ** 3 * 0.86;
          c.fillStyle = '#ffbd52';
          c.fillRect(
            x + sin(t * 2.4 + i) * 7 + (noise(i) - 0.5) * (room ? 144 : 22),
            y - 97 * p,
            1.5,
            2.1,
          );
        }
        if (room) {
          glow(c, 1244, 404, 310, 187, '#ffc17b', 0.24 + 0.068 * sin(t * 0.77));
          sparkle(c, 1240, 466, 151, 127, t, 138, 1.5);
          glow(c, 301, 679, 154, 37, '#ffa34b', 0.102 + 0.049 * sin(t * 7.4));
        } else {
          sparkle(c, 584, 466, 214, 108, t, 134, 1.18);
          glow(c, 550, 380, 310, 184, '#ffb176', 0.18 + 0.09 * cos(t * 0.64));
        }
        // A moving pool of dappled light through the canopy.
        if (id === 3)
          for (let i = 0; i < 29; i++) {
            glow(
              c,
              799 + noise(i) * 768 + 18 * sin(t * 0.86 + i),
              710 + noise(i + 94) * 187 + 13 * cos(t + i),
              58,
              16,
              '#ffcb94',
              0.05 + 0.038 * sin(t * 1.4 + i),
            );
          }
      }
      c.globalAlpha = 1;
      c.globalCompositeOperation = 'source-over';
    };
  }

  // These shorelines exclude the pier, sailboat hull, rocks and foreground trees.
  const shorelines = {
    bay: [
      1.58,
      'M0 357L459 348L780 304H1469L1183 476L1063 555L1136 620L946 707L940 729L1118 815L1237 941H0Z M626 501L735 490L696 533L628 536Z',
    ],
    pier: [
      2.1,
      'M0 553L556 677L930 941H0Z M1252 287H1672V941H1096L1109 764L844 650Q1200 533 1252 287Z',
    ],
    cape: [2.68, 'M0 660H107L84 683L500 702L806 732L1672 763V941H0Z'],
    grove: [2.18, 'M166 638L823 623L934 584H993L1010 639H1045L1040 588L1672 540V941H236L190 750Z'],
  };
  // The boat's wake, advancing surf, wind in the palms and a moored
  // sailboat have independent motion, tied to the four bay exposures.
  const shoreDetail = {
    bay: [14, 349, 648, 224, 2.5, 'M15 354Q221 560 648 508L632 550Q227 588 24 462Z', 'swash'],
    pier: [
      914,
      262,
      383,
      331,
      4.9,
      'M920 566Q1148 511 1086 431Q1062 333 1239 265L1283 279Q1085 360 1151 452Q1211 539 938 589Z',
      'swash',
    ],
    cape: [
      561,
      300,
      356,
      206,
      3.8,
      'M580 429L677 342L731 337L745 388L783 319L863 312L904 373L869 412L793 387L769 463L630 481Z',
      'crown',
    ],
    grove: [178, 0, 833, 711, 1, 'M199 0H904L938 414L987 511L929 677L253 696L205 555Z', 'moored'],
  };
  climate.tide = (node, id, img) => {
    const [power, contour] = shorelines[id];
    const draw = surface(node, img, [0, 0, W, H, power, contour]);
    const detail = surface(node, img, shoreDetail[id]);
    return (time) => {
      draw(time, 0.54);
      detail(time, id === 'grove' ? 1 : 0.79);
    };
  };
  return climate;
})();
