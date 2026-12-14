// Parallel projection of the villa from the bay. The heights are drawing
// coordinates, not dimensions. One clock serves the model and photograph.
window.AstraStudy = (canvas) => {
  const c = canvas.getContext('2d');
  const ink = '#37352d',
    pencil = '#827e70',
    trace = '#b2ab99',
    paper = '#faf8f1',
    bronze = '#906127';
  let minimum;
  const at = (x, depth, z) => [104 + x - depth * 0.56, 251 - x * 0.163 - depth * 0.32 - z];
  function mark(points, weight = 0.8, color = ink, fill) {
    c.beginPath();
    c.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) c.lineTo(...points[i]);
    if (fill) {
      c.closePath();
      c.fillStyle = fill;
      c.fill();
    }
    c.strokeStyle = color;
    c.lineWidth = Math.max(weight, minimum);
    c.stroke();
  }
  const line = (p, q, ...style) => mark([p, q], ...style);
  const shift = ([x, y], h) => [x, y - h];
  function fade(t, start, length = 1) {
    const p = Math.max(0, Math.min((t - start) / length, 1));
    return p * p * (3 - 2 * p);
  }

  // The curved nose, the slight reverse curve along the front and the
  // turn back towards the palms are shared by all three slab edges.
  function footprint(z, inset = 0, apron = 0) {
    const p = (x, d) => at(inset + (1 - inset / 287) * x, d - apron, z);
    const arc = [];
    function bend(a, b, e, f) {
      for (let j = 0; j < 14; j++) {
        const t = j / 14,
          u = 1 - t;
        const evaluate = (i) =>
          a[i] * u ** 3 + 3 * b[i] * u * u * t + 3 * e[i] * u * t * t + f[i] * t ** 3;
        arc.push(p(evaluate(0), evaluate(1)));
      }
    }
    bend([6, 102], [-8, 66], [1, 14], [43, 10]);
    bend([43, 10], [109, 5], [171, 25], [229, 8]);
    bend([229, 8], [250, 2], [269, 5], [283, 22]);
    return { rim: arc, outline: arc.concat([p(283, 22), p(283, 114), p(14, 114)]) };
  }

  function slab(z, depth, inset, apron, accent) {
    const { rim, outline } = footprint(z, inset, apron);
    const front = outline.slice(0, rim.length + 1);
    mark(front.concat(front.map((p) => shift(p, -depth)).reverse()), 1.04, ink, '#ece7da');
    for (let i = 1; i < front.length; i += 2) line(front[i], shift(front[i], -depth), 0.55, trace);
    mark(outline, 0.94, ink, paper);
    mark(front, 1.36, accent ? bronze : ink);
    return front;
  }

  function post(x, d, z, h) {
    const a = at(x, d, z),
      b = at(x + 5, d, z),
      e = at(x, d + 6, z);
    mark([a, e, shift(e, h), shift(a, h)], 0.75, ink, '#6a665b');
    mark([a, b, shift(b, h), shift(a, h)], 0.95, ink, paper);
  }
  function wall(x, d, z, width, h, back) {
    const a = at(x, d, z),
      b = at(x + width, d, z);
    const e = at(x, d + back, z);
    mark([a, e, shift(e, h), shift(a, h)], 0.8, ink, '#e3dfd4');
    for (let k = 6; k < back; k += 6) {
      const p = at(x, d + k, z);
      line(p, shift(p, h), 0.76, pencil);
    }
    mark([a, b, shift(b, h), shift(a, h)], 0.9, ink, '#e9e5d9');
    // Window reveals, a band of shade under each overhang.
    mark([a, b, shift(b, h * 0.7), shift(a, h * 0.7)], 0.58, trace, '#f5f2e8');
    for (let k = 0; k < width; k += 13) {
      const p = at(x + k, d, z);
      line(p, shift(p, h), 1, ink);
      line(shift(p, h * 0.18), shift([p[0] + 7, p[1]], h * 0.7), 0.72, trace);
    }
    for (let k = width - 55; k < width - 20; k += 2.9) {
      const p = at(x + k, d, z);
      line(p, shift(p, h), 1.57, bronze);
    }
    line(shift(a, h - 2), shift(b, h - 2), 2.3, pencil);
    line(a, b, 1.5, ink);
  }

  // Radial branches, short strokes of foliage and a break between crowns.
  function pine(x, d, z, size) {
    const [u, v] = at(x, d, z);
    const p = (a, b) => [u + a * size, v - b * size];
    mark([p(-2, 0), p(-3, 17), p(-14, 31), p(-2, 21), p(5, 42), p(0, 18), p(2, 0)], 0.82, ink, ink);
    for (const [cx, cy, r] of [
      [-21, 30, 12],
      [-12, 36, 16],
      [7, 42, 16],
      [20, 37, 14],
      [28, 31, 8],
    ]) {
      line(p(-2, 16), p(cx, cy), 0.94, ink);
      for (let i = 0; i < 46; i++) {
        const a = i * 2.4,
          length = r * Math.sqrt(i / 46);
        const X = cx + length * Math.cos(a),
          Y = cy + length * 0.51 * Math.sin(a);
        mark(
          [p(X - 2, Y), p(X, Y + 1 + Math.sin(i)), p(X + 1.56, Y)],
          0.64 * size + 0.34,
          i % 4 ? ink : pencil,
        );
      }
    }
  }

  // Planters follow the edge of the slab. Vary the length and direction
  // of each stroke deterministically so the foliage can be rewound.
  function planting(rim, from, to, seed) {
    const run = rim.slice(from, to);
    const lip = run.map((p) => shift(p, 4));
    mark([...run, ...lip.slice().reverse()], 0.8, pencil, '#d3ccba');
    for (let i = 1; i < run.length; i++) {
      const [x, y] = lip[i - 1],
        [u, v] = lip[i];
      const n = Math.ceil(Math.hypot(u - x, v - y));
      for (let j = 0; j < n; j++) {
        const a = x + ((u - x) * j) / n,
          b = y + ((v - y) * j) / n;
        const k = a * 0.9 + seed;
        const h = 6 + 3 * Math.sin(k * 0.31) + 2 * Math.sin(k * 4.8);
        const drop = Math.max(0, 9 * Math.sin(0.4 * k) + 6 * Math.cos(k * 0.19));
        mark(
          [
            [a - 2, b + drop],
            [a, b - h * 0.3],
            [a + 4 * Math.cos(k * 11), b - h],
          ],
          1.01,
          j % 3 ? ink : pencil,
        );
      }
    }
  }

  return (t) => {
    if (!canvas.width || !canvas.height) return;
    minimum = 184 / canvas.width;
    c.setTransform(canvas.width / 420, 0, 0, canvas.height / 306, 0, 0);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.clearRect(0, 0, 420, 306);
    const planted = fade(t, 15.05, 1.94);
    // Setting-out lines run a little beyond the edge of the paper model.
    for (const level of [0, 43, 86, 129]) {
      line(at(-40, 0, level), at(300, 0, level), 0.51, trace);
      line(at(-9, 138, level), at(7, -37, level), 0.46, trace);
    }
    for (const [x, d] of [
      [6, 102],
      [43, 10],
      [283, 22],
      [283, 114],
    ]) {
      const [a, b] = at(x, d, 0);
      c.setLineDash([4, 3]);
      line([a, b + 16], [a, b - 159], 0.67, trace);
      c.setLineDash([]);
    }
    for (let i = 0; i < 19; i++) {
      const depth = 4 - i * 4;
      const start = -59 + 11 * Math.sin(7 * i);
      line(at(start, depth, -17), at(27 + 18 * Math.sin(i), depth, -17), 0.52, pencil);
      if (i > 11)
        line(at(41 + 3 * i, depth, -17), at(271 + 23 * Math.cos(i), depth, -17), 0.45, trace);
    }
    // The concrete basin and the planked jetty sit below the apartment.
    slab(0, 16, 0, 25, true);
    for (let i = 0; i < 11; i++)
      line(at(71, -28 - i, -9), at(236, -28 - i, -9), i % 10 ? 0.51 : 1, i % 10 ? pencil : ink);
    for (const x of [71, 121, 181, 232]) post(x, -38, -18, 14);
    const pool = [at(39, -11, 0), at(210, -11, 0), at(213, 12, 0), at(40, 10, 0)];
    mark(pool, 0.78, ink, paper);
    c.globalAlpha = planted;
    mark(pool, 0.78, ink, '#c5d2cb');
    c.globalAlpha = 1;
    for (let i = 0; i < 6; i++) line(at(41, i * 3 - 9, 0), at(208, i * 3 - 9, 0), 0.55, trace);
    line(pool[0], pool[1], 1.7, bronze);
    for (let i = 0; i < 3; i++) {
      const z = i * 43,
        age = t - 1.72 - 2.7 * i;
      const built = fade(age, 1.16, 1.43);
      const inset = i === 2 ? 63 : 0;
      const cols = fade(age, 0, 1.3) * 38;
      const skin = fade(t, 10.23 + i * 0.57, 1.87);
      if (cols > 0.5) {
        for (const d of [94, 34])
          for (const x of [42, 98, 158, 214, 262]) if (x > inset) post(x, d, z, cols);
        if (skin > 0) {
          c.globalAlpha = skin;
          wall(43 + inset, 29, z, 224 - inset, 38 * skin, 68);
          c.globalAlpha = 1;
        }
      }
      if (built < 1) {
        const model = footprint(z + 43, inset);
        c.setLineDash([2, 2.8]);
        c.globalAlpha = 1 - built;
        mark(model.outline.concat([model.outline[0]]), 0.79, pencil);
        c.globalAlpha = 1;
        c.setLineDash([]);
      }
      if (built > 0) {
        // Cast from the bearings towards the cantilever tips.
        c.save();
        c.beginPath();
        c.rect(223 - 210 * built, 0, 420 * built, 306);
        c.clip();
        const rim = slab(z + 38 + 5 * built, 5 * built, inset, 0, false);
        if (skin < 1) {
          c.globalAlpha = 1 - skin;
          mark(rim, 1.15, bronze);
        }
        c.restore();
        if (skin > 0) {
          const h = 8 * skin;
          mark(
            rim.map((p) => shift(p, h)),
            0.79,
            pencil,
          );
          for (let j = 0; j < rim.length; j += 3) line(rim[j], shift(rim[j], h), 0.64, pencil);
        }
        if (planted > 0) {
          c.globalAlpha = planted;
          if (i === 2) {
            const bed = [
              at(124, 37, z + 43),
              at(187, 37, z + 43),
              at(187, 73, z + 43),
              at(124, 73, z + 43),
            ];
            mark(bed, 0.8, pencil, '#e2dfd1');
            pine(153, 53, z + 43, 1.13);
          }
          planting(rim, 6 + i * 2, 12 + i * 3, i);
          planting(rim, 26 - i * 2, 32 + i * 3, i + 1);
          c.globalAlpha = 1;
        }
      }
    }
  };
};
