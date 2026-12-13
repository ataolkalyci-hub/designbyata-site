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
  const basin = new Path2D('M60 499Q95 484 268 489L871 503V548Q478 552 170 538Q72 532 60 524Z');
  const frames = [
    [236, 255, 286, 305, 351, 401, 451, 496, 544, 596, 635, 680, 720, 776, 816, 863, 922, 971],
    [149, 201, 244, 286, 322, 357, 403, 453, 497, 547, 598, 640, 683, 721, 768, 810, 847, 899, 963],
    [381, 411, 453, 499, 552, 590, 629, 677, 730, 785, 846, 907, 971],
  ];
  // Profiles follow the glazing, not rectangular bands across the photograph.
  const rooms = [
    new Path2D('M212 414L514 390L838 374L998 393V504L856 507L210 500Z'),
    new Path2D('M192 335L306 319L363 293L857 228L991 265V375L828 350L402 376L182 388Z'),
    new Path2D('M350 196L491 150L900 138L987 158V246L810 209L350 247Z'),
  ];
  const screens = [
    [[255, 416], [286, 414], 486, 4],
    [[597, 390], [720, 384], 496, 6.8],
    [[872, 389], [957, 395], 486, 5.8],
    [[597, 256], [720, 243], 353, 6.9],
    [[872, 243], [963, 263], 346, 6],
    [[552, 148], [722, 144], 210, 6.5],
  ];
  const gardens = [
    'M95 384Q108 374 138 367L156 326L213 329L233 326L292 309L320 321L325 368Z',
    'M93 285L103 250L135 222L204 168L273 176L311 216L369 221L382 232Q148 249 93 285Z',
    'M110 484L132 423L238 425L240 484Z',
  ].map((path) => new Path2D(path));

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
    // Ribbed steel projections remain above the concrete until the form closes.
    function steel(x, y, w, h) {
      if (h < 1) return;
      const n = w > 15 ? 4 : 3;
      for (let j = 0; j < n; j++) {
        const u = x + (j * w) / (n - 1),
          top = y - h + Math.sin(x + j * 3) * 1.8;
        line(u, y, u, top, '#392d23', 1.45);
        line(u - 0.48, y, u - 0.48, top, '#c4966d', 0.55);
      }
      for (let v = y - 4; v > y - h + 3; v -= 7) {
        line(x - 1, v, x + w + 1, v - 0.7, '#564538', 1.3);
        line(x + w, v - 0.7, x + w + 2, v - 2, '#352b22');
      }
    }
    function footings(t) {
      const bed = progress(t, 0.17, 0.73);
      if (!bed) return;
      inside(plinth, () => {
        const excavation = c.createLinearGradient(0, 494, 0, 583);
        excavation.addColorStop(0, '#554737');
        excavation.addColorStop(0.42, '#a28467');
        excavation.addColorStop(1, '#c19e7b');
        c.globalAlpha = bed * 0.83;
        const bedLine = new Path2D(
          'M57 513Q63 494 411 497L939 495L923 546Q258 555 115 537Q66 532 57 513Z',
        );
        c.save();
        c.clip(bedLine);
        block(58, 490, 929, 96, excavation);
        c.globalAlpha = bed * 0.78;
        for (let n = 0; n < 48; n++) {
          const x = 64 + n * 19;
          line(x, 582, x + (555 - x) * 0.21, 498, '#36271b', 1.5);
          line(x, 581, x + (555 - x) * 0.21, 498, '#f1bf83', 0.58);
        }
        for (let n = 0; n < 15; n++) line(57, 505 + n * 5, 960, 499 + n * 6, '#493a2b');
        c.restore();
        c.globalAlpha = 1;
        c.lineWidth = 2.5;
        c.strokeStyle = 'rgba(81,52,31,' + bed + ')';
        c.stroke(bedLine);
        for (let i = 0; i < 16; i++) {
          const cast = progress(t, 0.45 + Math.abs(i - 7) * 0.054, 0.93);
          if (!cast) continue;
          const x = 52 + i * 60;
          const section = new Path2D();
          section.rect(x, 584 - 98 * cast, 61, 110);
          inside(section, () => plate(frame));
        }
      });
      const a = progress(t, 0.2, 0.58) * (1 - progress(t, 0.8, 0.62));
      if (a > 0)
        for (let i = 0; i < 12; i++) {
          c.globalAlpha = a;
          steel(143 + i * 59, 531 + Math.sin(i * 0.22) * 10, 12, 29 * a);
        }
      c.globalAlpha = 1;
    }
    function columns(now, floor) {
      for (const [x, u, y, top] of piers[floor]) {
        const lag = (0.47 * Math.abs(x - 525)) / 490 + (x % 13) * 0.013;
        const rods = progress(now, lag, 0.64),
          form = progress(now, lag + 0.3, 0.65);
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
          block(x, head, w, 2, '#d4aa7d');
          block(x - 1, head + 3, w + 2, 1.3, '#79533e');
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
          const base = i === 0 ? 502 : i === 1 ? 389 - (a - 100) * 0.031 : 244 - (a - 290) * 0.033;
          const cap = base - (base - y - (v - y) * k) * height;
          block(a - 4, base - 2, 8, 2, '#372f28');
          block(a - 1, cap, 2.8, base - cap, '#422f20');
          line(a - 0.8, base, a - 0.8, cap, '#cc915d');
          line(a, cap, a, cap + 24, '#85796c', 2);
          block(a - 2.4, cap + 23, 5, 4, '#8f5330');
          block(a - 4.5, cap, 9, 3, '#4c3626');
        }
        if (height > 0.9) {
          line(x, y + 3, u, v + 3, '#533d28', 3);
          line(x, y + 1, u, v + 1, '#cfa479', 1.2);
        }
        c.globalAlpha = 1;
      }
    }
    function span(now, i) {
      const { points, face, under } = shell[i];
      if (now < 1.15) return;
      const returns = progress(now, 1.84, 0.52);
      if (returns) inside(bays[i], () => plate(frame, returns));
      if (now >= 2.62) {
        inside(under, () => plate(frame));
        inside(face, () => plate(frame));
        return;
      }
      for (let j = 0; j < points.length - 1; j++) {
        const [x, y] = points[j],
          [u, v] = points[j + 1];
        const mid = (x + u) / 2;
        const delay = 1.19 + (0.77 * Math.abs(mid - 565)) / 510 + 0.04 * Math.sin(j * 4);
        const deck = progress(now, delay, 0.41),
          edge = progress(now, delay + 0.18, 0.44);
        if (!deck) continue;
        const a = (565 - x) * 0.148,
          b = (565 - u) * 0.148;
        // Bevels radiate back to a shared vanishing point under the soffit.
        const panel = new Path2D();
        panel.moveTo(x - 1, y - 6);
        panel.lineTo(u + 1, v - 6);
        panel.lineTo(u + b + 1, v + 120);
        panel.lineTo(x + a - 1, y + 120);
        panel.closePath();
        inside(under, () => inside(panel, () => plate(frame, deck)));
        if (edge) {
          const mold = new Path2D();
          mold.rect(x - 1, 75, u - x + 2, 375);
          inside(face, () =>
            inside(mold, () => {
              plate(frame, edge);
            }),
          );
        }
      }
    }
    function structure(t) {
      plate(land);
      if (t < 2.1) footings(t);
      else inside(plinth, () => plate(frame));
      for (let i = 0; i < 3; i++) {
        const time = t - 1.72 - 2.7 * i;
        if (time <= 0) break;
        columns(time, i);
        shores(time, i, shell[i].points);
        span(time, i);
      }
      plate(frame, progress(t, 9.64, 0.56));
    }

    // Mask out the cedar screens and the planting until after the glazing.
    const openings = new Path2D();
    openings.rect(-565, -25, 1672, 941);
    for (const [[x, y], [u, z], base] of screens) {
      openings.moveTo(x, y);
      openings.lineTo(u, z);
      openings.lineTo(u, base);
      openings.lineTo(x, base);
      openings.closePath();
    }
    const planting = new Path2D();
    planting.rect(-565, -25, 1672, 941);
    for (const bed of gardens) planting.addPath(bed);
    planting.addPath(basin);
    function glaze(t, i) {
      const time = t - 10.1 - i * 0.58;
      if (time <= 0) return;
      const row = frames[i];
      inside(rooms[i], () => {
        if (time > 2.39) return plate(coast);
        let sealed = row[0];
        for (let j = 0; j < row.length - 1; j++) {
          const x = row[j],
            u = row[j + 1];
          const f = progress(time, 0.083 * j, 0.8);
          if (!f) break;
          if (f === 1) {
            sealed = u;
            continue;
          }
          // The unit slides into its track. A reflection travels along the moving stile.
          const travel = (1 - f) * Math.min(12, u - x);
          const unit = new Path2D();
          unit.rect(x - 1, 126, u - x + 2, 380);
          inside(unit, () => {
            c.translate(-Math.round(travel), 0);
            plate(coast, f);
            if (f < 1) {
              c.globalAlpha = Math.sin(f * Math.PI) * 0.5;
              line(u, 120, u, 500, '#fff4d4', 1.6);
              c.globalAlpha = 1;
            }
          });
        }
        if (sealed > row[0]) {
          const glazing = new Path2D();
          glazing.rect(row[0], 126, sealed - row[0], 380);
          inside(glazing, () => plate(coast));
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
    function finish(t) {
      plate(frame);
      c.save();
      c.clip(planting, 'evenodd');
      if (t >= 14.21) {
        // All glass and cedar now meet their final coordinates.
        plate(coast);
      } else {
        c.save();
        c.clip(openings, 'evenodd');
        for (let i = 0; i < 3; i++) {
          glaze(t, i);
          const amount = progress(t, 11.52 + i * 0.59, 1.09);
          if (amount) {
            inside(shell[i].face, () => plate(coast, amount));
            inside(shell[i].under, () => plate(coast, amount));
          }
        }
        // The balustrades, remaining stone joints and glass returns meet the finished edges.
        plate(coast, progress(t, 12.72, 1.44));
        c.restore();
        const fitted = new Path2D();
        screens.forEach(([[x, y], [u, z], base, step], index) => {
          const glazed = progress(t, 10.64 + index * 0.34, 0.74);
          if (glazed) {
            const height = base - Math.min(y, z);
            c.globalAlpha = glazed;
            const source = [286, 534, 829, 517, 809, 504][index];
            const back = new Path2D();
            back.moveTo(x, y);
            back.lineTo(u, z);
            back.lineTo(u, base);
            back.lineTo(x, base);
            back.closePath();
            inside(back, () => {
              c.drawImage(
                coast,
                565 + source,
                25 + Math.min(y, z),
                index === 0 ? 16 : 41,
                height,
                x,
                Math.min(y, z),
                u - x,
                height,
              );
            });
            c.globalAlpha = 1;
          }
          const time = t - 11.64 - index * 0.175;
          if (time <= 0) return;
          for (let offset = 0; offset < u - x; offset += step) {
            const f = progress(time, offset * 0.008, 0.69);
            if (!f) continue;
            const head = y + ((z - y) * offset) / (u - x) - 1;
            fitted.rect(
              x + offset - 0.6,
              head,
              Math.min(step, u - x - offset) + 1.2,
              (base - head + 1) * f,
            );
            if (f < 1) {
              const bottom = head + (base - head) * f;
              line(x + offset, head, x + offset, bottom, '#d49e6477', 1);
            }
          }
        });
        inside(fitted, () => plate(coast));
      }
      c.restore();
      for (const [i, bed] of gardens.entries()) {
        const f = progress(t, 13.37 + i * 0.34, 0.94);
        if (f)
          inside(bed, () => {
            plate(coast, f);
          });
      }
      if (t < 16.1)
        inside(skyline, () => {
          c.globalAlpha = 1 - progress(t, 15.04, 1.06);
          c.drawImage(sky, 170, -25);
        });
      // The waterline rises inside the curved glass. Do not move the stone surround.
      inside(basin, () => {
        const water = progress(t, 15.27, 1.7);
        if (!water) return;
        const lineY = 550 - 68 * water;
        const fill = new Path2D();
        fill.moveTo(55, lineY - 10);
        fill.quadraticCurveTo(320, lineY + 3, 880, lineY);
        fill.lineTo(880, 562);
        fill.lineTo(55, 562);
        fill.closePath();
        inside(fill, () => plate(coast));
        c.strokeStyle = '#ffdda9aa';
        c.lineWidth = 1;
        c.stroke(fill);
      });
      plate(coast, progress(t, 16.58, 0.62));
    }
    return (t) => {
      if (t >= end) return plate(coast);
      if (t <= 10.15) structure(t);
      else finish(t);
    };
  }
  return { duration, end, painter };
})();
