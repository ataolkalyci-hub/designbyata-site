// Shared controls for inspecting a work at native detail. The host owns its metadata.
window.artworkViewer = function (dialog, changeWork, resetLabel) {
  const find = (s) => dialog.querySelector(s);
  const surface = find(".surface");
  const fit = find("#fit"),
    less = find("#less"),
    more = find("#more");
  const points = new Map();
  let art, ratio, scale, x, y, width, height, gesture;
  function draw() {
    function clamp(value, length, available) {
      const limit = Math.max(0, (scale * length - available) / 2);
      return Math.max(-limit, Math.min(limit, value));
    }
    x = clamp(x, width, surface.clientWidth);
    y = clamp(y, height, surface.clientHeight);
    art.style.transform = `translate3d(${x}px,${y}px,0) scale(${scale})`;
  }
  function zoom(value, centerX = 0, centerY = 0) {
    const next = Math.max(1, Math.min(3, value));
    x = centerX + ((x - centerX) * next) / scale;
    y = centerY + ((y - centerY) * next) / scale;
    scale = next;
    surface.classList.toggle("zoomed", scale > 1);
    const text = Math.round(scale * 100) + "%";
    if (fit.textContent !== text) fit.textContent = text;
    fit.setAttribute("aria-label", text + " · " + resetLabel());
    less.disabled = scale === 1;
    more.disabled = scale === 3;
    draw();
  }
  function resize() {
    if (!dialog.open || !art) return;
    width = Math.min(surface.clientWidth * 0.92, surface.clientHeight * 0.88 * ratio);
    height = width / ratio;
    art.style.width = width + "px";
    draw();
  }
  new ResizeObserver(resize).observe(surface);
  find(".previous").onclick = () => changeWork(-1);
  find(".next").onclick = () => changeWork(1);
  more.onclick = () => zoom(scale + 0.5);
  less.onclick = () => zoom(scale - 0.5);
  fit.onclick = () => zoom(1);
  dialog.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const dx = { ArrowLeft: -1, ArrowRight: 1 }[e.key] || 0;
    const dy = { ArrowUp: -1, ArrowDown: 1 }[e.key] || 0;
    if (e.key === "+" || e.key === "=") zoom(scale + 0.5);
    else if (e.key === "-") zoom(scale - 0.5);
    else if (e.key === "0") zoom(1);
    else if (scale > 1 && (dx || dy)) {
      x -= dx * 64;
      y -= dy * 64;
      draw();
    } else if (dx) changeWork(dx);
    else return;
    e.preventDefault();
  });

  // Pinch around the actual point under both fingertips, even while panning.
  function distance() {
    const [a, b] = points.values();
    return Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY));
  }
  function center() {
    const [a, b] = points.values();
    const box = surface.getBoundingClientRect();
    return {
      x: (a.clientX + b.clientX - box.width) / 2 - box.left,
      y: (a.clientY + b.clientY - box.height) / 2 - box.top,
    };
  }
  surface.onpointerdown = (e) => {
    if (e.button || points.size >= 2) return;
    surface.setPointerCapture(e.pointerId);
    points.set(e.pointerId, e);
    if (points.size === 2) {
      gesture = { center: center(), distance: distance(), scale, x, y };
      surface.classList.add("panning");
    } else gesture = { left: e.clientX, top: e.clientY, x, y };
  };
  surface.onpointermove = (e) => {
    if (!points.has(e.pointerId)) return;
    points.set(e.pointerId, e);
    if (points.size === 2) {
      const at = center();
      const next = Math.min(3, Math.max(1, (gesture.scale * distance()) / gesture.distance));
      x = at.x + ((gesture.x - gesture.center.x) * next) / gesture.scale;
      y = at.y + ((gesture.y - gesture.center.y) * next) / gesture.scale;
      scale = next;
      zoom(next);
      return;
    }
    const dx = e.clientX - gesture.left,
      dy = e.clientY - gesture.top;
    if (Math.hypot(dx, dy) > 5) gesture.moved = true;
    if (scale === 1 || !gesture.moved) return;
    surface.classList.add("panning");
    x = gesture.x + dx;
    y = gesture.y + dy;
    draw();
  };
  function finish(e) {
    if (!points.delete(e.pointerId)) return;
    if (points.size) {
      const [last] = points.values();
      gesture = { left: last.clientX, top: last.clientY, x, y, moved: true, pinched: true };
      return;
    }
    surface.classList.remove("panning");
    if (e.type !== "pointerup" || gesture.pinched) return;
    const dx = e.clientX - gesture.left;
    if (!gesture.moved) {
      const r = surface.getBoundingClientRect();
      zoom(scale === 1 ? 2 : 1, e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2);
    } else if (scale === 1 && Math.abs(dx) > Math.max(55, Math.abs(e.clientY - gesture.top))) {
      changeWork(-Math.sign(dx));
    }
  }
  surface.onpointerup = surface.onpointercancel = surface.onlostpointercapture = finish;
  dialog.addEventListener("close", () => {
    points.clear();
    surface.classList.remove("panning");
  });
  function show(element, aspect) {
    art = element;
    ratio = aspect;
    points.clear();
    x = y = 0;
    scale = 1;
    surface.classList.remove("panning");
    surface.replaceChildren(art);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    resize();
    zoom(1);
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
      art.animate({ opacity: [0.3, 1] }, { duration: 400, easing: "cubic-bezier(.22,1,.36,1)" });
  }
  // Curatorial coordinates are relative to the artwork, independent of
  // zoom, device resolution and the dimensions of the surrounding mat.
  show.detail = (u, v, factor = 2.5) => {
    if (!dialog.open || !art) return;
    x = (0.5 - u) * width * scale;
    y = (0.5 - v) * height * scale;
    zoom(factor);
  };
  return show;
};
