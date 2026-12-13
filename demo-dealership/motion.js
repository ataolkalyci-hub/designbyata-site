(() => {
  const one = (s) => document.querySelector(s);
  const all = (s) => Array.from(document.querySelectorAll(s));
  const mobile = matchMedia("(max-width:650px)");
  const reduced = matchMedia("(prefers-reduced-motion:reduce)");
  const feature = one("#featured"),
    house = one(".house"),
    sell = one("#sell"),
    services = one("#services"),
    heritage = one(".heritage"),
    stats = one(".stats"),
    news = one("#news"),
    reviews = one("#reviews"),
    form = one("#viewing");
  const cards = all("#showcase .car"),
    serviceCards = all(".service"),
    years = all(".heritage li"),
    figures = all("[data-stat]"),
    newsItems = all(".event"),
    records = new Map();
  const media = all(".car-image,.service-thumb,.news-frame,.service-pic");
  const clip = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
  const fmt = (n) => Number(n.toFixed(4));
  const state = new WeakMap();
  function prop(el, key, value) {
    let values = state.get(el);
    if (!values) {
      values = new Map();
      state.set(el, values);
    }
    const next = fmt(value);
    if (values.get(key) === next) return;
    values.set(key, next);
    el.style.setProperty(key, String(next));
  }
  const quiet = () =>
    reduced.matches || document.body.classList.contains("paused");
  const top = () => window.scrollY;
  let active = false;
  let position = 0,
    target = position,
    height = 0,
    frame = 0,
    last = 0,
    measureFrame = 0;
  function measure() {
    measureFrame = 0;
    const y = top();
    height = window.innerHeight;
    for (const el of [
      feature,
      house,
      sell,
      services,
      heritage,
      stats,
      news,
      reviews,
      form,
      ...media,
    ]) {
      const box = el.getBoundingClientRect();
      records.set(el, { top: box.top + y, height: box.height });
    }
    schedule();
  }
  function invalidate() {
    if (active && !measureFrame) measureFrame = requestAnimationFrame(measure);
  }
  const ro = new ResizeObserver(invalidate);
  [
    one("main"),
    one(".inventory-grid"),
    one(".mast"),
    one(".service-grid"),
    document.body,
  ].forEach((el) => ro.observe(el));
  const entry = (el, start = 0.98, end = 0.23) =>
    clip(
      (position + height * start - records.get(el).top) /
        (height * (start - end)),
    );
  function render(staticMode) {
    const phone = mobile.matches,
      amplitude = phone ? 0.6 : 1;
    const advance = (el, start, end) =>
      staticMode ? 1 : entry(el, start, end);

    const f = advance(feature, 0.97, 0.16);
    cards.forEach((el, i) => {
      const remain = 1 - clip((f - i * 0.045) / 0.74);
      prop(el, "--arc-y", remain * remain * 54 * amplitude);
      prop(el, "--arc-r", remain * (i % 2 ? 2 : -2) * amplitude);
    });
    const b = advance(house, 1, -0.4);
    prop(house, "--rail-x", staticMode ? 0 : (1 - b) * 28 * amplitude);
    const sale = records.get(sell),
      pass = staticMode
        ? 0.5
        : clip((position + height - sale.top) / (height + sale.height));
    prop(sell, "--parallax", (pass - 0.5) * sale.height * 0.15 * amplitude);
    const wipe = advance(sell, 0.94, 0.23);
    prop(sell, "--wipe-a", 100 * (1 - clip(wipe * 1.21)));
    prop(sell, "--wipe-b", 100 * (1 - clip((wipe - 0.13) * 1.25)));
    const sv = advance(services, 0.95, 0.27);
    prop(services, "--aperture", (1 - sv) * 14 * amplitude);
    const gridStart = records.get(services).top + oneGridOffset,
      pitch = servicePitch;
    serviceCards.forEach((el, i) => {
      const overlap =
        phone || staticMode || i >= 2
          ? 0
          : clip((position + stickyTop - gridStart - pitch + 90) / 90);
      prop(el, "--stack-scale", 1 - 0.03 * overlap);
      prop(el, "--stack-alpha", 1 - 0.16 * overlap);
      prop(
        el,
        "--mobile-in",
        phone && !staticMode ? 12 * (1 - clip((sv - i * 0.08) * 1.5)) : 0,
      );
    });
    const t = advance(heritage, 0.88, 0.32);
    prop(heritage, "--line", t);
    years.forEach((li, i) => {
      const at = clip(t * 4 - i);
      prop(li, "--year-y", (1 - at) * 24 * amplitude);
      prop(li, "--year-alpha", 0.28 + at * 0.72);
    });
    const c = advance(stats, 0.9, 0.36);
    figures.forEach((el) => {
      const label = el.dataset.stat,
        n = parseFloat(label),
        start = label === "2008" ? 2000 : 0;
      const value =
        (start + (n - start) * c).toFixed(label.includes(".") ? 1 : 0) +
        (label.endsWith("+") ? "+" : "");
      if (el.textContent !== value) el.textContent = value;
    });
    const n = advance(news, 0.95, 0.23);
    prop(news, "--news-scale", 1 + (1 - n) * 0.12 * amplitude);
    newsItems.forEach((el, i) =>
      prop(el, "--news-x", (1 - clip((n - i * 0.075) * 1.4)) * 42 * amplitude),
    );
    const r = advance(reviews, 0.96, 0.24);
    prop(reviews, "--review-rise", (1 - clip(r * 1.35)) * 103);
    prop(reviews, "--review-second", (1 - clip((r - 0.1) * 1.4)) * 103);
    prop(reviews, "--track-x", (1 - r) * 22 * amplitude);
    const v = advance(form, 0.94, 0.4);
    prop(form, "--form-y", (1 - v) * 40 * amplitude);
    prop(form, "--shadow", v * (staticMode ? 0 : 0.65));
    for (const el of media) {
      const p = advance(el, 0.99, 0.46);
      prop(el, "--develop", 1 + (1 - p) * 0.08 * amplitude);
    }
  }
  let stickyTop = 90,
    oneGridOffset = 0,
    servicePitch = 240;
  const grid = one(".service-grid");
  function geometry() {
    const g = grid.getBoundingClientRect();
    oneGridOffset = g.top - services.getBoundingClientRect().top;
    servicePitch =
      serviceCards[0].offsetHeight +
      parseFloat(getComputedStyle(grid).rowGap || 0);
    stickyTop = one(".mast").offsetHeight + 14;
  }
  function draw(now) {
    frame = 0;
    if (!records.size) return;
    const dt = last ? Math.min(50, now - last) : 16.7;
    last = now;
    const difference = target - position,
      rest = quiet();
    // Keep a fast fling within a fraction of a viewport; no spring or overshoot.
    position = rest
      ? target
      : target -
        clip(difference, -height * 0.13, height * 0.13) * Math.exp(-dt / 38);
    if (Math.abs(target - position) < 0.13) position = target;
    if (position + height >= records.get(feature).top - 80 || rest)
      render(rest);
    if (position !== target) frame = requestAnimationFrame(draw);
    else last = 0;
  }
  function schedule() {
    if (!active) return;
    target = top();
    if (!frame) frame = requestAnimationFrame(draw);
  }
  document.addEventListener(
    "scroll",
    (e) => {
      if (
        [document, document.body, document.documentElement].includes(e.target)
      )
        schedule();
    },
    { capture: true, passive: true },
  );
  document.addEventListener("motionpreference", schedule);
  reduced.addEventListener("change", schedule);
  new ResizeObserver(() => {
    if (!active) return;
    geometry();
    invalidate();
  }).observe(grid);
  window.addEventListener("resize", () => {
    if (!active) return;
    geometry();
    invalidate();
  });
  document.fonts.ready.then(invalidate);
  // Only the film needs animation work while it fills the viewport.
  const approach = new IntersectionObserver(
    (entries) => {
      if (active || !entries.some((entry) => entry.isIntersecting)) return;
      active = true;
      approach.disconnect();
      position = top();
      geometry();
      measure();
    },
    { rootMargin: "900px" },
  );
  for (const section of [
    feature,
    house,
    sell,
    services,
    stats,
    news,
    reviews,
    form,
    one("footer"),
  ])
    approach.observe(section);
  const rail = one("#showcase"),
    count = one("#showcase-count"),
    buttons = all("[data-showcase]");
  let drag,
    blockedClick = false;
  function stepWidth() {
    return cards[1].offsetLeft - cards[0].offsetLeft;
  }
  function index() {
    return Math.round(rail.scrollLeft / stepWidth()) || 0;
  }
  function update() {
    count.textContent = String(index() + 1).padStart(2, "0") + " / 06";
    buttons[0].disabled = rail.scrollLeft < 2;
    buttons[1].disabled =
      rail.scrollLeft >= rail.scrollWidth - rail.clientWidth - 2;
  }
  function slide(i) {
    rail.scrollTo({
      left: i * stepWidth(),
      behavior: quiet() ? "instant" : "smooth",
    });
  }
  buttons.forEach(
    (b) => (b.onclick = () => slide(index() + Number(b.dataset.showcase))),
  );
  rail.addEventListener("scroll", update, { passive: true });
  new ResizeObserver(() => requestAnimationFrame(update)).observe(rail);
  // Scroll snap can leave the first link on the next card partly clipped.
  rail.addEventListener("focusin", ({ target }) => {
    const card = target.closest(".car");
    if (!card || !target.matches(":focus-visible")) return;
    const left = card.offsetLeft - rail.scrollLeft;
    if (left < -1 || left + card.offsetWidth > rail.clientWidth + 1) {
      rail.scrollTo({ left: card.offsetLeft, behavior: "instant" });
    }
  });
  rail.onkeydown = (e) => {
    if (e.target !== rail) return;
    if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) {
      e.preventDefault();
      slide(
        e.key === "Home"
          ? 0
          : e.key === "End"
            ? 5
            : index() + (e.key === "ArrowLeft" ? -1 : 1),
      );
    }
  };
  // Let WebKit finish the first layout before offering multiple snap targets.
  // Keyboard navigation already uses the measured card positions.
  const enableSnap = () => rail.classList.add("browsing");
  rail.addEventListener("wheel", enableSnap, { once: true, passive: true });
  rail.addEventListener("pointerdown", (e) => {
    enableSnap();
    if (
      e.pointerType === "mouse" &&
      e.button === 0 &&
      !e.target.closest("a,button")
    ) {
      drag = { x: e.clientX, left: rail.scrollLeft };
      blockedClick = false;
    }
  });
  rail.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) > 5) {
      blockedClick = true;
      rail.classList.add("dragging");
      rail.setPointerCapture(e.pointerId);
      rail.scrollLeft = drag.left - dx;
    }
  });
  function end() {
    if (!drag) return;
    drag = null;
    rail.classList.remove("dragging");
    if (blockedClick) slide(index());
  }
  window.addEventListener("pointerup", end);
  rail.addEventListener("pointercancel", end);
  rail.addEventListener("lostpointercapture", end);
  rail.addEventListener("dragstart", (e) => e.preventDefault());
  update();
})();
