// booking.js handles native dialog focus, swiping, keyboard navigation and image selection.
(() => {
  const viewer = document.querySelector("#lightbox");
  const photo = viewer.querySelector("#full-photo");
  const lens = viewer.querySelector("#lens");
  const detail = lens.querySelector("img");
  const presets = [...viewer.querySelectorAll(".details button")];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const ease = "cubic-bezier(.22,1,.36,1)";
  const cuts = [
    ["Temple", .69, .26], ["Blend", .45, .28], ["Comb", .47, .49],
  ];
  const tools = [
    ["Brush", .46, .23], ["Shears", .525, .665], ["Comb", .26, .625],
  ];
  let points, previous, drag, tap;
  // Both transforms follow the same point in the uncropped square, even mid-flight.
  const radius = .21;
  const zoom = 1.65;
  const limit = (n) => Math.max(radius, Math.min(1 - radius, n));
  const translate = (x, y) => "translate(" + x * 100 + "%," + y * 100 + "%)";
  lens.style.width = radius * 200 + "%";
  detail.style.width = detail.style.height = zoom * 50 / radius + "%";
  function select(index) {
    presets.forEach((button, i) => button.setAttribute("aria-pressed", String(i === index)));
  }
  function place(x, y) {
    x = limit(x);
    y = limit(y);
    lens.style.transform = translate((x - radius) / (2 * radius), (y - radius) / (2 * radius));
    detail.style.transform = translate(radius / zoom - x, radius / zoom - y);
  }
  function inspect(x, y, index = -1) {
    const first = lens.hidden;
    lens.classList.toggle("glide", !first);
    place(x, y);
    lens.hidden = false;
    select(index);
    if (first && !reduced.matches) {
      lens.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 340, easing: ease });
    }
  }
  function reset() {
    drag = tap = null;
    lens.classList.remove("glide");
    lens.hidden = true;
    select(0);
  }
  presets.forEach((button, i) => button.addEventListener("click", () => {
    if (!i) return reset();
    const [, x, y] = points[i - 1];
    inspect(x, y, i);
  }));

  photo.addEventListener("pointerdown", (e) => {
    if (e.isPrimary && e.button === 0) tap = e;
  });
  photo.addEventListener("pointerup", (e) => {
    if (tap?.pointerId !== e.pointerId) return;
    const moved = Math.hypot(tap.clientX - e.clientX, tap.clientY - e.clientY);
    tap = null;
    if (moved > 9) return;
    const box = photo.getBoundingClientRect();
    inspect((e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height);
  });
  lens.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    const box = photo.getBoundingClientRect();
    const circle = lens.getBoundingClientRect();
    const x = (circle.left + circle.width / 2 - box.left) / box.width;
    const y = (circle.top + circle.height / 2 - box.top) / box.height;
    lens.classList.remove("glide");
    place(x, y);
    drag = { id: e.pointerId, x, y, left: e.clientX, top: e.clientY, size: box.width };
    lens.setPointerCapture(e.pointerId);
  });
  lens.addEventListener("pointermove", (e) => {
    if (drag?.id !== e.pointerId) return;
    if (drag.left === e.clientX && drag.top === e.clientY) return;
    select(-1);
    place(drag.x + (e.clientX - drag.left) / drag.size, drag.y + (e.clientY - drag.top) / drag.size);
  });
  lens.addEventListener("lostpointercapture", () => { drag = null; });

  // Keep the old print opaque until the next one has decoded.
  async function uncover(src) {
    const print = new Image();
    print.className = "blade";
    print.alt = "";
    print.src = src;
    photo.after(print);
    try {
      await Promise.all([print.decode(), photo.decode()]);
      if (!print.isConnected || reduced.matches) return;
      await print.animate([
        { clipPath: "polygon(0 0,112% 0,100% 100%,0 100%)" },
        { clipPath: "polygon(0 0,0% 0,-12% 100%,0 100%)" },
      ], { duration: 810, easing: ease }).finished;
    } catch {
      // Rapid navigation can interrupt decoding.
    } finally {
      print.remove();
    }
  }
  // Fly the opaque print from its actual crop. If the destination is out of
  // view, close the aperture here instead of pulling the page after it.
  const prints = [...document.querySelectorAll("[data-photo] img")];
  const openFrame = { transform: "translate(0px,0px) scale(1)", clipPath: "inset(0px)" };
  let entrance;
  function foldedFrame(returning = false) {
    const source = prints.find((img) => (img.currentSrc || img.src) === photo.src);
    const tile = source.parentElement.getBoundingClientRect();
    const image = source.getBoundingClientRect();
    const box = viewer.getBoundingClientRect();
    const square = photo.getBoundingClientRect();
    if (tile.top < -tile.height * .4 || tile.bottom > innerHeight + tile.height * .4) {
      return { transform: "translate(0px,10px) scale(.985)", clipPath: "inset(50% 0)" };
    }
    // The photograph travels, its mount stays on the wall.
    source.animate([{ opacity: 0 }, { opacity: 0, offset: .38 }, { opacity: 1 }], {
      duration: returning ? 480 : 650, direction: returning ? "reverse" : "normal",
    });
    const scale = image.width / square.width;
    const x = image.left - (square.left - box.left) * scale;
    const y = image.top - (image.width - image.height) / 2 - (square.top - box.top) * scale;
    const inset = [(tile.top - y) / scale, box.width - (tile.right - x) / scale,
      box.height - (tile.bottom - y) / scale, (tile.left - x) / scale];
    return {
      transform: "translate(" + (x - box.left) + "px," + (y - box.top) + "px) scale(" + scale + ")",
      clipPath: "inset(" + inset.join("px ") + "px)",
    };
  }

  const change = new MutationObserver(() => {
    reset();
    viewer.querySelector(".blade")?.remove();
    if (!viewer.open) {
      previous = null;
      return;
    }
    points = photo.src.endsWith("/tools.webp") ? tools : cuts;
    viewer.querySelector("#subject").textContent = points === tools ? "At the counter" : "Skin fade";
    points.forEach(([name], i) => { presets[i + 1].textContent = name; });
    detail.src = photo.src;
    if (!reduced.matches && !previous) {
      entrance = viewer.animate([foldedFrame(), openFrame], { duration: 650, easing: ease });
    } else if (!reduced.matches && previous !== photo.src) uncover(previous);
    previous = photo.src;
  });
  change.observe(photo, { attributes: true, attributeFilter: ["src"] });
  change.observe(viewer, { attributes: true, attributeFilter: ["open"] });

  async function leave(event) {
    if (reduced.matches) return;
    event.preventDefault();
    event.stopPropagation();
    if (viewer.classList.contains("leaving")) return;
    const current = getComputedStyle(viewer);
    const start = entrance?.playState === "running"
      ? { transform: current.transform, clipPath: current.clipPath }
      : openFrame;
    entrance?.cancel();
    viewer.classList.add("leaving");
    const motion = viewer.animate([start, foldedFrame(true)], {
      duration: 480, easing: "ease-in-out", fill: "both",
    });
    if (!lens.hidden) {
      lens.animate([{ clipPath: "circle(51%)" }, { clipPath: "circle(0%)" }], {
        duration: 300, easing: ease, fill: "forwards",
      }).onfinish = (event) => {
        lens.hidden = true;
        event.target.cancel();
      };
    }
    await motion.finished;
    viewer.close();
    motion.cancel();
    viewer.classList.remove("leaving");
  }
  viewer.addEventListener("cancel", leave);
  viewer.addEventListener("click", (event) => {
    if (event.target.closest("[data-close]")) return leave(event);
    if (event.target !== viewer) return;
    const box = viewer.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) leave(event);
  }, true);
})();
