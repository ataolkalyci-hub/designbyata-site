// A story occupies one sixth of the pinned distance. Its last 40% is
// the dissolve into the next story. A single position describes both directions.
(() => {
  const hero = document.querySelector(".hero");
  const shell = hero.querySelector(".film-shell");
  const stage = hero.querySelector(".story-stage");
  const mast = document.querySelector(".mast");
  const video = hero.querySelector("video");
  const stories = [...hero.querySelectorAll(".story")];
  const photos = stories.map((s) => s.querySelector(".hero-photo"));
  const captions = stories.map((s) => s.querySelector(".story-text"));
  const markers = [...hero.querySelectorAll("[data-slide]")];
  const previous = hero.querySelector("#prev"),
    next = hero.querySelector("#next");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const phone = matchMedia("(max-width:650px)");
  const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
  const cutAt = 0.6,
    count = stories.length;
  const scrollRoot = () =>
    phone.matches ? document.body : document.scrollingElement;
  let begin = 0,
    travel = 1,
    target = 0,
    position = 0,
    active = -1;
  let frame = 0,
    priorTime = 0,
    lastInput = 0,
    inView = true,
    inFirst = true;
  let lastMode,
    videoWanted = false,
    pinned = false;

  function syncVideo() {
    const wanted =
      inView &&
      inFirst &&
      !reduce.matches &&
      !document.hidden &&
      !document.body.classList.contains("paused") &&
      !document.querySelector("#room").open;
    if (wanted !== videoWanted) {
      videoWanted = wanted;
      if (wanted) {
        if (!video.hasAttribute("src"))
          video.src = matchMedia("(max-width:800px)").matches
            ? "images/collection-film-mobile.mp4"
            : video.dataset.src;
        video.play().catch(() => {});
      } else video.pause();
    }
    // Leave the last decoded frame in place on pause. Reduced motion gets the still.
    if (!wanted && !video.paused) video.pause();
    video.hidden = reduce.matches || video.readyState < 2;
  }
  function select(i) {
    if (active === i) return;
    active = i;
    stories.forEach((s, j) => {
      const chosen = i === j;
      s.classList.toggle("speaking", chosen);
      s.classList.toggle("current", chosen);
      s.inert = !chosen;
      markers[j].setAttribute("aria-pressed", String(chosen));
    });
    previous.disabled = i === 0;
    next.disabled = i === count - 1;
  }
  function render(x) {
    const i = Math.min(count - 1, Math.floor(x)),
      local = clamp(x - i);
    const t = i === count - 1 ? 0 : clamp((local - cutAt) / (1 - cutAt));
    const blend = t * t * (3 - 2 * t),
      incoming = i + 1,
      index = t >= 0.5 ? incoming : i;
    select(index);
    const small = phone.matches ? 0.6 : 1;
    const phase = clamp(local / (i === count - 1 ? 1 : cutAt));
    const drift = Math.sin(Math.PI * phase);
    stories.forEach((s, j) => {
      const arriving = j === incoming && t > 0;
      const visible = j === i || arriving;
      if (s.classList.contains("exposed") !== visible)
        s.classList.toggle("exposed", visible);
      // The underline changes owners at the same half-dissolve as the caption.
      const handoff = (1 - cutAt) / 2;
      const markerStart = j === 0 ? 0 : j - handoff;
      const markerEnd = j === count - 1 ? count : j + 1 - handoff;
      const filled = clamp((x - markerStart) / (markerEnd - markerStart));
      const bar = markers[j].firstElementChild,
        barValue = "scaleX(" + filled.toFixed(4) + ")";
      if (bar.style.transform !== barValue) bar.style.transform = barValue;
      if (!visible) return;
      const photo = photos[j];
      // Source-over compositing attenuates the opaque base by exactly 1 - blend.
      // Animating both layer opacities would introduce a black dip at the midpoint.
      photo.style.zIndex = arriving ? "1" : "0";
      photo.style.opacity = arriving ? blend.toFixed(5) : "1";
      const zoom = arriving
        ? (1 - blend) * 0.06
        : t > 0
          ? blend * 0.04
          : drift * 0.014;
      const pan = arriving
        ? (1 - blend) * 0.35
        : t > 0
          ? blend * 0.4
          : drift * 0.48;
      photo.style.transform =
        "translateX(" +
        ((j % 2 ? -1 : 1) * pan * small).toFixed(4) +
        "%) scale(" +
        (1 + zoom * small).toFixed(5) +
        ")";
      if (j === index) {
        const text = captions[j],
          enter = arriving ? clamp((t - 0.5) / 0.45) : 1;
        text.style.opacity = (
          arriving ? clamp(enter * 3) : 1 - clamp((t - 0.18) / 0.32)
        ).toFixed(4);
        text.style.setProperty(
          "--line-one",
          ((1 - enter) ** 2 * 102).toFixed(3) + "%",
        );
        const second = clamp((enter - 0.12) / 0.88);
        text.style.setProperty(
          "--line-two",
          ((1 - second) ** 2 * 102).toFixed(3) + "%",
        );
      }
    });
    if (inFirst !== (i === 0)) {
      inFirst = i === 0;
      syncVideo();
    }
  }
  function draw(now) {
    frame = 0;
    const dt = priorTime ? Math.min(80, now - priorTime) : 16.7;
    const distance = target - position;
    // Cap following distance during a fling and settle within 96ms after release.
    position =
      now - lastInput >= 96 || Math.abs(distance) < 0.0003
        ? target
        : target - clamp(distance, -0.05, 0.05) * Math.exp(-dt / 17);
    render(position);
    priorTime = now;
    if (position !== target) frame = requestAnimationFrame(draw);
    else priorTime = 0;
  }
  function track() {
    if (!pinned) return;
    const fraction = clamp((scrollRoot().scrollTop - begin) / travel) * count;
    if (fraction === target) return;
    target = fraction;
    lastInput = performance.now();
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function go(i) {
    i = clamp(i, 0, count - 1);
    if (!pinned) {
      stage.scrollTo({ left: stage.clientWidth * i, behavior: "instant" });
      select(i);
    } else {
      // Aim just inside the story so subpixel scroll rounding cannot select its predecessor.
      const offset = i === 0 ? 0 : ((i + 0.001) * travel) / count;
      scrollRoot().scrollTo({ top: begin + offset, behavior: "smooth" });
    }
  }
  function layout() {
    const old = active,
      root = scrollRoot(),
      wasPinned = pinned;
    const modeChanged = lastMode !== undefined && lastMode !== reduce.matches;
    const before = hero.getBoundingClientRect();
    const oldScreen = before.bottom <= mast.offsetHeight ? "below" : "film";
    pinned = !reduce.matches;
    hero.style.setProperty("--mast-h", mast.offsetHeight + "px");
    hero.classList.toggle("film-track", pinned);
    hero.classList.toggle("film-carousel", !pinned);
    begin =
      hero.getBoundingClientRect().top + root.scrollTop - mast.offsetHeight;
    travel = Math.max(1, hero.offsetHeight - shell.offsetHeight);
    if (modeChanged) {
      const y =
        oldScreen === "below"
          ? root.scrollTop + hero.getBoundingClientRect().bottom - before.bottom
          : begin + (pinned ? (Math.max(0, old) * travel) / count : 0);
      root.scrollTo({ top: y, behavior: "instant" });
    }
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    priorTime = 0;
    if (pinned) {
      stage.scrollLeft = 0;
      position = target = clamp((root.scrollTop - begin) / travel) * count;
      render(position);
    } else {
      if (lastMode !== reduce.matches) {
        photos.forEach((p) => {
          p.style.removeProperty("transform");
          p.style.removeProperty("opacity");
          p.style.removeProperty("z-index");
        });
        captions.forEach((c) => {
          c.style.removeProperty("opacity");
          c.style.removeProperty("--line-one");
          c.style.removeProperty("--line-two");
        });
        markers.forEach((m) =>
          m.firstElementChild.style.removeProperty("transform"),
        );
      }
      go(wasPinned ? Math.max(0, old) : clamp(active, 0, count - 1));
    }
    lastMode = reduce.matches;
    syncVideo();
  }
  markers.forEach((m, i) => (m.onclick = () => go(i)));
  previous.onclick = () => go(active - 1);
  next.onclick = () => go(active + 1);
  stage.addEventListener(
    "scroll",
    () => {
      if (!pinned)
        select(
          clamp(Math.round(stage.scrollLeft / stage.clientWidth), 0, count - 1),
        );
    },
    { passive: true },
  );
  document.addEventListener(
    "scroll",
    (e) => {
      if (
        e.target === document ||
        e.target === document.body ||
        e.target === document.documentElement
      )
        track();
    },
    { capture: true, passive: true },
  );
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    document.body.classList.toggle("film-onstage", inView);
    syncVideo();
  }).observe(shell);
  new ResizeObserver(layout).observe(mast);
  reduce.addEventListener("change", layout);
  phone.addEventListener("change", layout);
  window.addEventListener("resize", layout);
  window.addEventListener("pageshow", layout);
  document.addEventListener("visibilitychange", syncVideo);
  document.addEventListener("motionpreference", syncVideo);
  document.addEventListener("roomchange", syncVideo);
  video.addEventListener("loadeddata", syncVideo);
  layout();
})();
