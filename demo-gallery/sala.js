// Caliza's wall and catalogue share a single plane. The actual paintings
// remain untouched. A small alpha mask gives the moving edge its bristles.
window.calizaTransitions = (dialog, reduced) => {
  const surface = dialog.querySelector(".surface");
  const layout = dialog.querySelector(".catalog-layout");
  const close = dialog.querySelector(".close");
  const ease = "cubic-bezier(.22,1,.36,1)";
  const masks = new Map();
  const active = new Set();

  function mask(index, reverse) {
    const key = index * 2 + Number(reverse);
    if (masks.has(key)) return masks.get(key);
    const sheet = document.createElement("canvas");
    sheet.width = 640;
    sheet.height = 768;
    const pen = sheet.getContext("2d");
    if (!pen) return "none";
    if (reverse) {
      pen.translate(sheet.width, 0);
      pen.scale(-1, 1);
    }
    // A broken arc, a returning loop and the long crest of Marea.
    let seed = 127 + key;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let y = 0; y < sheet.height; y++) {
      const t = y / sheet.height;
      const sweep = [
        Math.sin(t * 5.8 + 1.2) + 0.14 * Math.sin(t * 18),
        1 - 6 * (t - 0.52) ** 2,
        Math.sin(t * 4.6 - 0.76),
      ][index];
      const end = 562 + 32 * sweep + 4 * Math.sin(t * 83) + 2 * Math.sin(t * 199);
      const hair = random() ** 3 * (index === 0 ? 31 : 20);
      pen.globalAlpha = 1;
      pen.fillRect(0, y, end - hair, 1);
      pen.globalAlpha = 0.4 + random() * 0.55;
      pen.fillRect(end - hair, y, hair + 5 + random() * 21, 1);
      pen.globalAlpha = random() * 0.6;
      pen.fillRect(end + 19, y, random() * 17, 1);
    }
    const url = 'url("' + sheet.toDataURL() + '")';
    masks.set(key, url);
    return url;
  }

  // Each gesture has a single cleanup, including when the visitor interrupts
  // it with a swipe, a zoom, Escape, a rotation or a motion preference change.
  function play(tracks, duration, cleanup) {
    if (reduced.matches) return cleanup?.();
    const animations = tracks.map(([node, frames]) => node.animate(frames, { duration, fill: "both" }));
    function end() {
      if (!active.delete(end)) return;
      for (const a of animations) a.cancel();
      cleanup?.();
    }
    active.add(end);
    animations[0].onfinish = end;
  }
  const finish = () => [...active].forEach((end) => end());
  reduced.addEventListener("change", finish);
  window.addEventListener("resize", finish);

  function passage(source, leaving, done) {
    if (reduced.matches) return done?.();
    const box = source?.box;
    const edge = source?.edge || box;
    if (
      !box?.width ||
      edge.right <= 0 ||
      edge.left >= innerWidth ||
      edge.top >= innerHeight ||
      edge.bottom <= 0
    ) {
      // A text link or a painting still outside the camera has no matching
      // spatial anchor. Cross-fade the new view without inventing a position.
      const fade = { opacity: leaving ? [1, 0] : [0, 1], easing: "cubic-bezier(.37,0,.63,1)" };
      return play(
        [
          [layout, fade],
          [close, fade],
        ],
        360,
        done,
      );
    }
    const art = surface.firstElementChild;
    const at = art.getBoundingClientRect();
    const paper = dialog.querySelector(".paper");
    const frame = document.createElement("div");
    frame.className = "frame";
    frame.setAttribute("aria-hidden", "true");
    const carrier = art.cloneNode(true);
    carrier.classList.add("passage");
    carrier.style.cssText = `left:${at.left}px;top:${at.top}px;width:${at.width}px`;
    frame.append(carrier);
    dialog.append(frame);
    paper.hidden = false;
    art.style.visibility = "hidden";
    // Hold the original hue between the receding gallery and the arriving
    // page. Only the unprinted paper is present behind the canvas mid-flight.
    const wash = leaving
      ? [{ opacity: 1 }, { opacity: 1, offset: 0.4, easing: "cubic-bezier(.37,0,.63,1)" }, { opacity: 0 }]
      : [{ opacity: 0, easing: "cubic-bezier(.37,0,.63,1)" }, { opacity: 1, offset: 0.47 }, { opacity: 1 }];
    const fade = leaving
      ? [{ opacity: 1, easing: ease }, { opacity: 0, offset: 0.49 }, { opacity: 0 }]
      : [{ opacity: 0 }, { opacity: 0, offset: 0.44, easing: ease }, { opacity: 1 }];
    const offset = `translate3d(${box.left - at.left}px,${box.top - at.top}px,0) scale(${box.width / at.width})`;
    const travel = (from, to) =>
      leaving
        ? [
            { ...to, opacity: 1, easing: "cubic-bezier(.35,0,.22,1)" },
            { ...from, opacity: 1, offset: 0.85 },
            { ...from, opacity: 0 },
          ]
        : [from, { ...from, offset: 0.05, easing: "cubic-bezier(.39,0,.17,1)" }, to];
    const tracks = [
      [paper, wash],
      [layout, fade],
      [close, fade],
      [carrier, travel({ transform: offset }, { transform: "none" })],
    ];
    // A detail is a window into the same photograph. Animate its aperture
    // and the painting together, including the return after a pinch or pan.
    if (source.edge || surface.classList.contains("zoomed")) {
      const inset = (r) => ({
        clipPath: r
          ? `inset(${r.top}px ${innerWidth - r.right}px ${innerHeight - r.bottom}px ${r.left}px)`
          : "inset(0px)",
      });
      tracks.push([frame, travel(inset(source.edge), inset(surface.getBoundingClientRect()))]);
    }
    play(tracks, leaving ? 560 : 800, () => {
      art.style.visibility = "";
      frame.remove();
      paper.hidden = true;
      done?.();
    });
  }
  function snapshot() {
    if (reduced.matches) return;
    const art = surface.firstElementChild;
    return { art, rect: art.getBoundingClientRect(), wall: surface.getBoundingClientRect() };
  }

  function sweep(previous, index, direction) {
    if (!previous || reduced.matches) return;
    const { art, rect, wall } = previous;
    const veil = document.createElement("div");
    const ground = document.createElement("div");
    veil.setAttribute("aria-hidden", "true");
    veil.className = direction > 0 ? "veil" : "veil reverse";
    ground.className = "ground";
    const edge = mask(index, direction < 0);
    veil.style.webkitMaskImage = edge;
    veil.style.maskImage = edge;
    art.style.cssText = `left:${rect.left - wall.left}px;top:${rect.top - wall.top}px;width:${rect.width}px`;
    ground.append(art);
    veil.append(ground);
    surface.append(veil);
    // Equal and opposite displacements keep the old photograph absolutely
    // still as the hand passes across it. Neither texture slides or stretches.
    const stroke = "cubic-bezier(.48,.07,.16,1)";
    const shift = (by) => [
      { transform: "none", easing: stroke },
      { transform: `translateX(${direction * by}%)` },
    ];
    const label = dialog.querySelector(".label");
    play(
      [
        [veil, shift(-100)],
        [ground, shift(130)],
        [
          label,
          [
            { opacity: 0.28, transform: "translateY(7px)", easing: ease },
            { opacity: 1, transform: "none" },
          ],
        ],
      ],
      810,
      () => veil.remove(),
    );
  }
  return { finish, passage, snapshot, sweep };
};
