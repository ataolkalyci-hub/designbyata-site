// Villa Astra, calibrated to the three 1672 × 941 plates. Coordinates are relative
// to the left edge of the building site. The same clock is seekable on Architecture.
window.AstraSite = (() => {
  const duration = 4650,
    end = 17.2;
  const progress = (t, start, length) => {
    const x = Math.min(1, Math.max(0, (t - start) / length));
    return x * x * (3 - 2 * x);
  };
  // Each storey has its own projection. [left, right, bearing, springing]
  const piers = [
    [
      [269, 303, 498, 407],
      [367, 393, 496, 425],
      [509, 530, 494, 431],
      [564, 583, 494, 431],
      [667, 687, 493, 429],
      [776, 794, 494, 430],
      [943, 975, 490, 398],
      [239, 262, 497, 418],
      [354, 375, 497, 420],
      [473, 504, 501, 400],
      [702, 732, 502, 395],
      [854, 885, 502, 390],
    ],
    [
      [371, 393, 375, 334],
      [509, 529, 369, 342],
      [667, 686, 359, 339],
      [699, 718, 359, 338],
      [935, 952, 365, 319],
      [239, 263, 379, 321],
      [337, 364, 375, 291],
      [491, 520, 370, 274],
      [854, 885, 357, 260],
      [943, 965, 368, 272],
      [972, 993, 372, 276],
    ],
    [
      [386, 411, 240, 187],
      [522, 552, 232, 151],
      [869, 897, 222, 145],
      [954, 976, 238, 174],
      [984, 994, 249, 201],
    ],
  ];
  // The outer edge, the underside, and the beams behind the curved cantilever.
  const plates = [
    [
      'M100 413V394C120 375 379 376 538 366S842 353 870 356Q965 361 1004 375V399Q888 375 749 385C595 399 151 397 100 413Z',
      'M100 410Q147 398 460 393L780 378Q906 373 1004 397L1004 418Q725 449 224 425Q118 419 100 413Z',
      [
        [100, 412],
        [182, 403],
        [262, 401],
        [359, 399],
        [454, 396],
        [538, 395],
        [621, 391],
        [724, 387],
        [807, 383],
        [885, 384],
        [954, 389],
        [1004, 399],
      ],
    ],
    [
      'M101 305V283C126 246 349 241 514 232L807 216Q882 212 1002 251V281Q902 246 822 244L551 260Q120 271 101 305Z',
      'M101 305Q121 272 532 256L823 239Q898 241 1002 277V313Q775 352 421 353Q116 331 101 305Z',
      [
        [101, 304],
        [165, 284],
        [239, 276],
        [326, 270],
        [410, 266],
        [503, 263],
        [584, 258],
        [665, 253],
        [735, 249],
        [817, 244],
        [886, 248],
        [947, 261],
        [1002, 280],
      ],
    ],
    [
      'M287 189V163Q325 94 459 101Q721 122 927 109L972 145Q763 153 465 128Q327 117 287 189Z',
      'M287 189Q322 117 463 124Q775 148 955 131L997 224L913 232L821 215L531 235Q282 221 287 189Z',
      [
        [287, 189],
        [340, 146],
        [400, 130],
        [462, 127],
        [522, 132],
        [608, 138],
        [696, 141],
        [772, 142],
        [869, 141],
        [940, 144],
        [995, 175],
      ],
    ],
  ];
  const shell = plates.map(([face, under, points]) => ({
    face: new Path2D(face),
    under: new Path2D(under),
    points,
  }));
  // Continuous returns carry the temporary props all the way to their foot plates.
  const bays = [
    'M179 414L980 399L979 494L178 496Z',
    'M198 300L993 292V372Q903 346 678 360L198 379Z',
    'M350 187L675 159L954 158L996 244Q844 205 666 224L350 240Z',
  ].map((d) => new Path2D(d));
  const plinth = new Path2D(
    'M59 552V513C60 491 258 498 482 495L975 491V579H851L687 579Q411 599 164 575Q70 566 59 552Z',
  );
  const basin = new Path2D('M60 502Q91 490 199 491L868 502V540Q542 552 186 539Q63 533 60 524Z');
  const frames = [
    [236, 255, 286, 305, 351, 401, 451, 496, 544, 596, 635, 680, 720, 776, 816, 863, 922, 971],
    [235, 275, 322, 357, 403, 453, 497, 547, 598, 640, 683, 721, 768, 810, 847, 899, 944, 982],
    [381, 411, 453, 499, 552, 590, 629, 677, 730, 785, 846, 907, 971],
  ];
  // Profiles follow the glazing, not rectangular bands across the photograph.
  const rooms = [
    new Path2D('M249 417L531 395L838 381L981 394V496L856 499L249 489Z'),
    new Path2D('M235 327L362 297L840 235L988 251V393Q810 356 690 375L235 402Z'),
    new Path2D('M387 185L497 151L907 140L981 164V254L817 229L387 250Z'),
  ];
  const screens = [
    [[255, 416], [286, 414], 486, 4],
    [[597, 391], [720, 386], 493, 6.8],
    [[872, 389], [957, 395], 486, 5.8],
    [[597, 256], [720, 245], 337, 6.9],
    [[872, 243], [963, 263], 346, 6],
    [[553, 149], [719, 146], 197, 6.5],
  ];
  function painter(canvas, { land, frame, coast }) {
    canvas.width = 1672;
    canvas.height = 941;
    const c = canvas.getContext('2d', { alpha: false });
    c.translate(565, 25);
    function plate(image, a = 1) {
      if (a <= 0) return;
      c.globalAlpha = a;
      c.drawImage(image, -565, -25, 1672, 941);
      c.globalAlpha = 1;
    }
    function inside(outline, fn) {
      c.save();
      c.clip(outline);
      fn();
      c.restore();
    }
    function line(x, y, u, v, color, w = 1) {
      c.strokeStyle = color;
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(u, v);
      c.stroke();
    }
    function block(x, y, w, h, color) {
      c.fillStyle = color;
      c.fillRect(x, y, w, h);
    }
    // The two stirrups share a return in depth. Let the collar of the form
    // overtake the steel, so the head of a column never floats above it.
    function steel(x, y, w, h) {
      if (h < 2) return;
      const back = Math.min(4, w * 0.24);
      for (let j = 0; j < 4; j++) {
        const u = x + [0, back, w - back, w][j];
        const top = y - h + Math.sin(x + j * 3) * 1.3;
        line(u, y, u, top, j % 2 ? '#61493b' : '#322720', 1.25);
        line(u - 0.47, y, u - 0.47, top, '#e3b48a', 0.48);
      }
      // Tighten the ties near the beam.
      for (let v = y - 3; v > y - h + 4; v -= v - y + h > 20 ? 8 : 5) {
        line(x - 1, v, x + w - back, v, '#44332d', 1.2);
        line(x + w - back, v, x + w + 1, v - 1.8, '#2e221d', 1);
        line(x, v - 0.5, x + w - back, v - 0.5, '#e9b68c', 0.45);
        line(x + 2, v - 1, x + 2, v + 1, '#392c26');
      }
    }
    // Work from the rear bearing line out to the bowed lip of the basin.
    // Seated formwork and the reinforcement follow the same perspective.
    const bed = new Path2D('M60 525Q51 499 245 497L962 494L930 551Q565 555 186 541Q80 536 60 525Z');
    function footings(t) {
      const dug = progress(t, 0.04, 0.54);
      if (!dug) return;
      if (t >= 1.74) return inside(plinth, () => plate(frame));
      inside(bed, () => {
        const pit = c.createLinearGradient(0, 495, 0, 552);
        pit.addColorStop(0, '#403126');
        pit.addColorStop(0.36, '#7a5841');
        pit.addColorStop(1, '#bb9675');
        c.globalAlpha = dug * 0.84;
        block(54, 493, 922, 66, pit);
        const mesh = progress(t, 0.16, 0.63);
        c.globalAlpha = mesh;
        for (let x = 45; x < 960; x += 14) {
          const a = x + (671 - x) * 0.13;
          line(x, 553, a, 494, '#422f22', 1.45);
          line(x - 0.54, 553, a - 0.54, 494, '#deb280', 0.53);
        }
        for (let j = 0; j < 10; j++) {
          const y = 497 + j * (3.4 + j * 0.34);
          line(56, y, 957, y - 3, '#392f27', 1.2);
          line(56, y - 0.7, 957, y - 3.7, '#cca681', 0.38);
        }
      });
      const pour = progress(t, 0.53, 1.21);
      c.globalAlpha = 1 - progress(t, 0.87, 0.52);
      for (const j of [0, 1, 2, 4, 5, 6, 9, 10, 11]) {
        const [x, u, base] = piers[0][j];
        const pin = progress(t, 0.29 + Math.abs(x - 540) * 0.0005, 0.41);
        if (pin) steel(x + 4, base + 7, u - x - 8, 19 * pin);
      }
      c.globalAlpha = 1;
      if (!pour) return;
      inside(plinth, () => {
        // The back ledge emerges first. The far end is foreshortened.
        const depth = 496 + 114 * pour;
        const arc = new Path2D();
        arc.moveTo(49, 480);
        arc.lineTo(962, 480);
        arc.lineTo(962, depth + 3);
        arc.bezierCurveTo(674, depth + 1, 102, depth - 2, 49, depth - 23);
        arc.closePath();
        inside(arc, () => plate(frame));
        if (pour < 0.92) {
          c.strokeStyle = 'rgba(68,42,23,.5)';
          c.lineWidth = 2;
          c.stroke(arc);
        }
      });
    }
    function columns(now, floor) {
      for (const [x, u, y, top] of piers[floor]) {
        const lag = (0.43 * Math.abs(x - 525)) / 490 + (x % 13) * 0.009;
        const rods = progress(now, lag, 0.64),
          form = progress(now, lag + 0.27, 0.78);
        if (!rods) continue;
        const w = u - x,
          head = Math.round(y - (y - top) * form);
        const exposed =
          Math.max(0, (y - top + 11) * rods - (y - head)) * (1 - progress(now, 1.51, 0.63));
        const footing = c.createRadialGradient(x + w * 0.7, y, 0, x + w * 0.7, y, 38);
        footing.addColorStop(0, 'rgba(45,27,13,.6)');
        footing.addColorStop(1, 'rgba(48,29,11,0)');
        c.globalAlpha = rods;
        block(x - 4, y - 1, w + 8, 3, footing);
        c.globalAlpha = 1;
        steel(x + 3, head, w - 7, exposed);
        if (form <= 0) continue;
        c.drawImage(frame, x + 565, head + 25, w, y - head + 1, x, head, w, y - head + 1);
        if (form < 1) {
          const edge = Math.min(y - head, 15 * Math.sin(form * Math.PI));
          block(x, head, w, edge, '#a1724b');
          block(x + w * 0.68, head, w * 0.32, edge, '#60402d');
          block(x - 1, head, w + 2, 1.45, '#e4bf91');
          block(x - 1, head + edge, w + 2, 1.55, '#48362b');
          if (edge > 6) {
            line(x + 4, head, x + 4, head + edge, '#d4a476');
            line(u - 3, head, u - 3, head + edge, '#926b4d');
            block(x + 6, head + 3, 1.6, 1.6, '#433629');
          }
          line(x + 1, head + 1, x + 1, y, '#f5c9948a');
        }
      }
    }

    // Telescopic props are set up below the work face, then stripped as the
    // concrete sets. Move from the central bearings towards each free end.
    function shores(now, i, points) {
      if (now < 0.65 || now > 2.98) return;
      for (let j = 0; j < points.length - 1; j++) {
        const [x, y] = points[j],
          [u, v] = points[j + 1],
          mid = (x + u) / 2;
        const delay = 0.67 + (0.47 * Math.abs(mid - 567)) / 500;
        const height = progress(now, delay, 0.55);
        if (!height) continue;
        const opacity = height * (1 - progress(now, delay + 1.35, 0.42));
        if (!opacity) continue;
        c.globalAlpha = opacity;
        for (const k of [0.2, 0.78]) {
          const a = x + (u - x) * k;
          const base =
            i === 0
              ? 502
              : i === 1
                ? 387 - (a - 100) * 0.031 + Math.max(0, a - 862) * 0.13
                : 247 - (a - 290) * 0.049 + Math.max(0, a - 816) * 0.21;
          const cap = base - (base - y - (v - y) * k) * height;
          block(a - 4, base - 2, 8, 2, '#372f28');
          block(a - 1, cap, 2.8, base - cap, '#422f20');
          line(a - 0.8, base, a - 0.8, cap, '#cc915d');
          line(a, cap, a, cap + 24, '#85796c', 2);
          block(a - 2.4, cap + 23, 5, 4, '#8f5330');
          block(a - 4.5, cap, 9, 3, '#4c3626');
        }
        if (height > 0.87) {
          c.globalAlpha *= progress(height, 0.87, 0.13);
          if (j % 3 === 1) {
            const foot =
              i === 0 ? 499 : i === 1 ? 380 - (mid - 100) * 0.03 : 242 - (mid - 290) * 0.04;
            line(x + (u - x) * 0.2, foot - 3, u - (u - x) * 0.22, v + 6, '#563d2d', 1.4);
            line(x + (u - x) * 0.2, y + 6, u - (u - x) * 0.22, foot - 4, '#876248', 1.3);
          }
          line(x, y + 3, u, v + 3, '#533d28', 3);
          line(x, y + 1, u, v + 1, '#cfa479', 1.2);
        }
        c.globalAlpha = 1;
      }
    }
    // The deck is cast from the middle bearings towards both curved ends.
    // Keep a moving strip of formwork ahead of the exposed concrete.
    function span(now, i) {
      const { points, face, under } = shell[i];
      if (now < 1.14) return;
      const returns = progress(now, 1.83, 0.54);
      if (returns) inside(bays[i], () => plate(frame, returns));
      if (now >= 2.55) {
        inside(under, () => plate(frame));
        inside(face, () => plate(frame));
        return;
      }
      const bearing = i === 2 ? 554 : 518;
      const left = points[0][0],
        right = points.at(-1)[0];
      const halfSpan = (f) => [
        bearing - (bearing - left + 16) * f,
        bearing + (right - bearing + 16) * f,
      ];
      const [a, b] = halfSpan(progress(now, 1.16, 1.19));
      const [l, r] = halfSpan(progress(now, 1.29, 1.25));
      // The joints in the underside converge towards the back of the site.
      const panel = new Path2D();
      panel.moveTo(a, 75);
      panel.lineTo(b, 75);
      for (const x of [b, a]) {
        const y = points.find(([end]) => end >= x)?.[1] || points.at(-1)[1];
        const u = x + (565 - x) * 0.18;
        if (x === b) {
          panel.lineTo(x, y - 5);
          panel.lineTo(u, y + 134);
        } else {
          panel.lineTo(u, y + 134);
          panel.lineTo(x, y - 5);
        }
      }
      panel.closePath();
      inside(under, () => inside(panel, () => plate(frame)));
      inside(face, () => {
        const form = new Path2D();
        form.rect(a, 60, b - a, 391);
        inside(form, () => {
          plate(frame);
          // Shutter battens, with ties on the shaded return only.
          for (const [x, u] of [
            [a, l],
            [r, b],
          ]) {
            block(x, 60, u - x, 387, 'rgba(114,60,23,.56)');
            for (let j = Math.ceil(x / 8) * 8; j < u; j += 8) {
              line(j, 71, j, 431, '#422f20', 1.2);
              line(j + 1, 71, j + 1, 431, '#efc98d', 0.72);
            }
          }
        });
      });
    }
    function structure(t) {
      plate(land);
      footings(t);
      for (let i = 0; i < 3; i++) {
        const time = t - 1.72 - 2.7 * i;
        if (time <= 0) break;
        columns(time, i);
        shores(time, i, shell[i].points);
        span(time, i);
      }
      plate(frame, progress(t, 9.64, 0.56));
    }

    const planting = new Path2D();
    planting.rect(-565, -25, 1672, 941);
    planting.addPath(basin);
    // Gate each bay at the real mullions. The glazing is dark as it moves
    // into the track. Only the moving edge catches the setting sun.
    function glaze(time, i) {
      const row = frames[i];
      const age = time - 10.2 - i * 0.57;
      if (age <= 0) return;
      inside(rooms[i], () => {
        const done = new Path2D();
        for (let j = 0; j < row.length - 1; j++) {
          const x = row[j],
            u = row[j + 1];
          const f = progress(age, (1.23 * j) / (row.length - 2), 0.77);
          if (!f) break;
          if (f === 1) {
            done.rect(x - 0.5, 115, u - x + 1, 390);
            continue;
          }
          const moving = new Path2D();
          moving.rect(x - 0.5, 115, u - x + 1, 390);
          inside(moving, () => {
            const shift = (1 - f) * Math.min(12, (u - x) * 0.32);
            c.translate(-shift, 0);
            plate(coast, f);
            const shine = Math.sin(f * Math.PI);
            c.globalAlpha = shine;
            block(x, 112, u - x, 395, 'rgba(44,28,18,.21)');
            line(u - 2, 112, u - 2, 505, '#2b241e', 2.25);
            line(u - 0.5, 112, u - 0.5, 505, '#ffdda3', 0.94);
          });
        }
        inside(done, () => plate(coast));
      });
    }

    // A bank opens one fin at a time. The shadow of the next leaf recedes
    // over the one beside it. Keep the grain and the view behind each fin
    // registered to this bay instead of stretching a neighbouring window.
    function cedar(t, index) {
      const [[x, y], [u, roof], base, spacing] = screens[index];
      const age = t - 10.4 - [0, 0.53, 1.06, 1.1, 1.62, 1.58][index];
      if (age <= 0 || age >= 2.74) return;
      const count = Math.round((u - x) / spacing);
      const pitch = (u - x) / count;
      // Project a moving return over the photographed timber. At full
      // rotation the boundary is the original wood, down to the reveals.
      c.save();
      const visible = progress(age, 0.13, 0.53);
      for (let j = 0; j < count; j++) {
        const a = x + j * pitch;
        const head = y + ((roof - y) * j) / count;
        const turn = progress(age, 0.61 + (j / count) * 1.19, 0.84);
        if (turn === 1) continue;
        const cover = pitch * (1 - turn);
        const edge = a + cover;
        const tilt = Math.sin(turn * Math.PI);
        c.globalAlpha = visible * (0.35 + 0.58 * tilt);
        block(a, head, cover, base - head, '#28160d');
        if (tilt > 0) {
          c.globalAlpha = visible * tilt;
          block(edge - 1, head, 1, base - head, '#f0aa6a');
          block(edge, head, (pitch - cover) * 0.76, base - head, 'rgba(47,26,13,.57)');
        }
      }
      c.restore();
    }

    // The travertine lip and the sheltered ceiling follow different paths.
    // Run the light along their meeting line, never through the windows.
    function facing(t, i) {
      const { face, under, points } = shell[i];
      const age = t - 10.52 - 0.62 * i;
      const f = progress(age, 0, 1.72);
      if (!f) return;
      inside(under, () => plate(coast, progress(age, 0.12, 1.23)));
      const start = points[0][0],
        end = points.at(-1)[0];
      const front = start + (end - start + 120) * f;
      inside(face, () => {
        const trim = new Path2D();
        trim.rect(66, 52, front - 66, 370);
        inside(trim, () => plate(coast));
        if (f === 1) return;
        const light = c.createLinearGradient(front - 120, 0, front, 0);
        light.addColorStop(0, 'rgba(255,209,138,0)');
        light.addColorStop(0.75, 'rgba(255,209,138,.28)');
        light.addColorStop(1, 'rgba(255,237,201,.06)');
        block(front - 120, 60, 120, 378, light);
      });
    }

    // The pool fills against a fixed wall. The front lip gets wet before
    // the far edge disappears under the reflection of the living room.
    function fillPool(t) {
      const fill = progress(t, 15.13, 1.91);
      if (!fill) return;
      inside(basin, () => {
        const level = 554 - 68 * fill;
        const water = new Path2D();
        water.moveTo(53, level - 14);
        water.bezierCurveTo(96, level - 5, 308, level, 875, level + 5);
        water.lineTo(875, 562);
        water.lineTo(53, 562);
        water.closePath();
        inside(water, () => plate(coast));
        c.globalAlpha = Math.sin(fill * Math.PI);
        c.strokeStyle = '#fff1c1';
        c.lineWidth = 1.1;
        c.stroke(water);
        for (let j = 0; j < 31; j++) {
          const x = 79 + 25 * j + Math.sin(j * 5 + fill * 7) * 8;
          const y = level + (x - 480) * 0.018 + Math.sin(j * 3 + fill * 16) * 1.4 + 3;
          line(x, y, x + 7 + Math.sin(j) * 5, y + 0.32, '#fbe7c799', 0.8);
        }
      });
    }
    // Blend the two exposures only in the sky, with a sharp edge at the roof.
    // Keeping this small plate avoids a hard seam around the tree before it arrives.
    const sky = document.createElement('canvas');
    sky.width = 810;
    sky.height = 170;
    const skyCtx = sky.getContext('2d');
    skyCtx.drawImage(frame, -735, 0);
    const feather = skyCtx.createLinearGradient(0, 0, 810, 0);
    for (const [position, alpha] of [
      [0, 0],
      [0.24, 1],
      [0.86, 1],
      [1, 0],
    ])
      feather.addColorStop(position, 'rgba(0,0,0,' + alpha + ')');
    skyCtx.globalCompositeOperation = 'destination-in';
    skyCtx.fillStyle = feather;
    skyCtx.fillRect(0, 0, 810, 170);
    const skyline = new Path2D('M170 122V-25H980V106L891 111Q699 120 523 108Q383 91 329 122Z');
    // Three rails on the seaward edge. Set the glass against the real
    // curb one panel at a time, then let its top reflection fall away.
    const guards = [
      [
        [155, 347, 380],
        [212, 341, 374],
        [256, 334, 371],
        [302, 329, 368],
        [351, 325, 364],
        [401, 322, 360],
        [447, 319, 356],
        [498, 316, 354],
        [549, 313, 350],
        [598, 310, 347],
        [655, 307, 343],
      ],
      [
        [107, 259, 288],
        [135, 249, 272],
        [166, 239, 261],
        [200, 230, 254],
        [235, 222, 248],
        [273, 217, 244],
        [319, 213, 239],
        [363, 211, 239],
        [410, 209, 233],
        [458, 205, 230],
        [505, 203, 226],
        [553, 200, 221],
        [600, 196, 216],
      ],
    ];
    function railing(t, row, delay) {
      const time = t - delay;
      if (time <= 0 || time > 2.37) return;
      const installed = new Path2D(),
        edges = [];
      for (let j = row.length - 1; j > 0; j--) {
        const f = progress(time, (row.length - 1 - j) * 0.121, 0.92);
        if (!f) break;
        const [x, y, b] = row[j - 1],
          [u, z, v] = row[j];
        const a = b - (b - y) * f,
          d = v - (v - z) * f;
        installed.moveTo(x, a);
        installed.lineTo(u, d);
        installed.lineTo(u, v);
        installed.lineTo(x, b);
        installed.closePath();
        if (f < 1) edges.push([x, a, b, u, d, f]);
      }
      inside(installed, () => plate(coast));
      c.save();
      for (const [x, a, b, u, d, f] of edges) {
        c.globalAlpha = Math.sin(f * Math.PI);
        line(x, a, u, d, '#fff6c6', 1.18);
        line(x, a, x, b, '#fff5db', 0.67);
        line(x + 1, a, x + 1, b, '#745134', 0.67);
      }
      c.restore();
    }
    function finish(t) {
      plate(frame);
      c.save();
      c.clip(planting, 'evenodd');
      if (t < 14.72) {
        for (let i = 0; i < 3; i++) {
          facing(t, i);
          glaze(t, i);
        }
        // Take out the last props and fit the guard glass at the balconies.
        plate(coast, progress(t, 12.44, 1.74));
        for (let i = 0; i < screens.length; i++) cedar(t, i);
        railing(t, guards[0], 11.92);
        railing(t, guards[1], 12.32);
      } else plate(coast);
      c.restore();
      if (t < 16.45)
        inside(skyline, () => {
          c.globalAlpha = 1 - progress(t, 15.02, 1.43);
          c.drawImage(sky, 170, -25);
        });
      fillPool(t);
      plate(coast, progress(t, 16.63, 0.57));
    }
    return (t) => {
      if (t >= end) return plate(coast);
      if (t < 10.2) structure(t);
      else finish(t);
    };
  }
  return { duration, end, painter };
})();
