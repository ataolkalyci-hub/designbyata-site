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
        1260,
        451,
        1.85,
        'M0 496H580L551 560 476 656 505 683 555 705 553 721 686 764 802 782 829 827 1144 873 1264 942H0Z',
      ],
      [624, 510, 490, 61, 0.76, 'M631 527Q684 504 829 516L1111 536 1095 565Q642 564 631 541Z'],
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
      [913, 460, 632, 110, 0.68, 'M914 463H1405V552L1076 539 914 501ZM1453 464H1534V559L1453 554Z'],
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
        'M493 465L1403 455 1513 532 1432 613 1405 645 931 607 577 581 497 553 546 516Z',
      ],
      [592, 684, 96, 82, 1.8, 'M604 684H680V760H604Z', 'stove'],
      [0, 0, 1284, 347, 1.9, 'M0 0H1233L1279 277 685 337 495 303 332 319 124 237 0 213Z', 'hanging'],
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
    Object.assign(out.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
    node.append(out);
    return out;
  }
  function surface(node, base, night, def) {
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
    let source,
      level = -1;
    function sample(n) {
      read.globalAlpha = 1;
      read.drawImage(base, l, t, width, height, 0, 0, w, h);
      if (n > 0) {
        read.globalAlpha = n;
        read.drawImage(night, l, t, width, height, 0, 0, w, h);
      }
      source = new Uint32Array(read.getImageData(0, 0, w, h).data.buffer);
    }
    const chamber = kind === 'stove',
      branch = kind === 'crown' || kind === 'hanging',
      reflection = kind === 'reflected';
    return function draw(time, light, gain) {
      pane.style.opacity = String(gain);
      if (!gain) return;
      const exposure = night.naturalWidth ? Math.round(light * 32) / 32 : 0;
      if (exposure !== level) {
        level = exposure;
        sample(level);
      }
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
            if (branch) {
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
              dst[y * w + j] = mix(
                mix(source[i], source[i + 1], f),
                mix(source[i + w], source[i + w + 1], f),
                (ty * 256) & 255,
              );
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
  function sky(c, t, scene, night, portrait) {
    const a = (t + 3) % 31;
    if (a > 15 || night > 0.94) return;
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = '#2d2a29';
    c.globalAlpha = 0.84 * (1 - night) * min(1, a / 2, (15 - a) / 2);
    for (let i = 0; i < 5; i++) {
      const r = (a - i * 0.32) / 15;
      const x = scene === 0 ? (portrait ? 381 : 40) + r * 695 : r * 1566;
      const y = (scene === 0 ? 215 : 399) - r * 121 + sin(i * 3.75) * 24 + sin(a * 0.52 + i) * 9 + i * 4;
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
  // One independent scene graph for each location. Only the two sides of a flight
  // can draw at the same time. Offscreen views keep their buffers, with no simulation cost.
  return function climate(node, id, day, night) {
    const patches = regions[id].map((def) => surface(node, day, night, def));
    let allowSampling = true;
    const air = makeCanvas(node, 0, 0, W, H, 0.86),
      c = air.getContext('2d');
    c.scale(air.width / W, air.height / H);
    let previous = -1;
    return function tick(t, dark, build, low, portrait, motion) {
      if (!motion) {
        if (air.style.visibility !== 'hidden')
          for (const el of node.children) el.style.visibility = 'hidden';
        return;
      }
      if (air.style.visibility === 'hidden') for (const el of node.children) el.style.visibility = '';
      if (t - previous < (low ? 0.045 : 0.029)) return;
      previous = t;
      for (let p = 0; allowSampling && p < patches.length; p++) {
        let gain = 1;
        if (id === 0 && p > 0) gain = min(1, max(0, build - 16.1));
        const type = regions[id][p][5];
        if (low && (type === 'crown' || type === 'hanging' || type === 'reflected')) gain = 0;
        try {
          patches[p](t, dark, gain);
        } catch (error) {
          // Sandboxed file viewers can deny texture reads. Retain atmosphere and camera.
          if (error.name !== 'SecurityError') throw error;
          allowSampling = false;
          for (const pane of node.children) if (pane !== air) pane.hidden = true;
        }
      }
      c.clearRect(0, 0, W, H);
      if (id === 0 || id === 3) sky(c, t, id, dark, portrait);
      c.globalCompositeOperation = 'screen';
      if (id === 0) {
        sparkle(c, 280, 515, 392, 305, t, 160, 0.92);
        sparkle(c, 672, 805, 244, 106, t, 95, 0.86);
        if (build >= 16.9) {
          sparkle(c, 858, 519, 286, 14, t * 1.4, 90, 1.22);
          const g = (1 + sin(t * 0.8)) * 0.12;
          glow(c, 925 + 118 * cos(t * 0.24), 377, 125, 74, '#ffbf79', 0.08 + g * (1 - dark));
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
        // Shore break. Bursts run along the rock in the direction of the swell.
        for (const [x, y, a, h] of [
          [510, 671, 42, 13],
          [682, 759, 61, 9],
          [803, 810, 60, 19],
          [1025, 861, 104, 21],
          [1247, 905, 85, 40],
        ]) {
          const f = (t * 0.27 + x * 0.041) % 1,
            energy = sin(f * PI) ** 3;
          glow(c, x, y, a, h, '#f8ffff', 0.35 * energy);
          c.fillStyle = '#f0faff';
          for (let i = 0; i < 90; i++) {
            const k = f - noise(i) * 0.34;
            if (k < 0 || k > 0.64) continue;
            c.globalAlpha = energy * noise(i + 21) * 0.85;
            const distance = (noise(i + 68) - 0.5) * a;
            c.fillRect(
              x + distance - 19 * k,
              y + 0.18 * distance - h * k * (2.9 + 2 * noise(i + 58) - 7 * k),
              1.5,
              1.7,
            );
          }
        }
        glow(
          c,
          516 + 56 * sin(t * 0.29),
          278,
          440,
          300,
          '#ffd4ac',
          (0.085 + 0.05 * sin(t * 0.55)) * (1 - dark),
        );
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
        glow(c, 732, 487, 133, 92, '#ffe4ae', (0.21 + 0.1 * sin(t * 0.81)) * (1 - dark));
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
          glow(c, 1244, 404, 310, 187, '#ffc17b', (0.24 + 0.068 * sin(t * 0.77)) * (1 - dark));
          sparkle(c, 1240, 466, 151, 127, t, 138, 1.5);
          glow(c, 301, 679, 154, 37, '#ffa34b', 0.102 + 0.049 * sin(t * 7.4));
        } else {
          sparkle(c, 584, 466, 214, 108, t, 134, 1.18);
          glow(c, 550, 380, 310, 184, '#ffb176', (0.18 + 0.09 * cos(t * 0.64)) * (1 - dark));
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
              (0.05 + 0.038 * sin(t * 1.4 + i)) * (1 - dark),
            );
          }
      }
      c.globalAlpha = 1;
      c.globalCompositeOperation = 'source-over';
    };
  };
})();
