// Both playback modes paint the same six decoded exposures. Only the source of
// the playhead changes: elapsed time at rest, native scroll distance in motion.
(() => {
  const hero = document.querySelector(".hero"),
    shell = hero.querySelector(".film-shell");
  const stage = hero.querySelector(".story-stage"),
    mast = document.querySelector(".mast"),
    room = document.querySelector("#room");
  const stories = [...stage.querySelectorAll(".story")];
  const photos = stories.map((s) => s.querySelector(".hero-photo"));
  const captions = stories.map((s) => s.querySelector(".story-text"));
  const marks = hero.querySelector(".marque-signatures"),
    video = hero.querySelector("video");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)"),
    phone = matchMedia("(max-width:650px)");
  const count = stories.length,
    hold = 0.72,
    dwell = 6000,
    idleDelay = 3000;
  const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
  const root = () =>
    phone.matches ? document.body : document.scrollingElement;
  let playhead = 0,
    lastPaint = -1,
    active = -1,
    visible = true,
    ready = false,
    pin;
  let origin = 0,
    travel = 1,
    previousScroll = 0,
    anchorScroll = 0,
    anchorPhase = 0;
  let target = 0,
    mode = "idle",
    lastInput = 0,
    lastTime = 0,
    frame = 0,
    wake = 0,
    firstVisible = true,
    videoRunning = false;

  function select(index) {
    if (active === index) return;
    active = index;
    stories.forEach((s, i) => {
      s.classList.toggle("current", i === index);
      s.classList.toggle("speaking", i === index);
      if (s.inert !== (i !== index)) s.inert = i !== index;
    });
  }
  function paint(x) {
    if (x === lastPaint) return;
    lastPaint = x;
    const index = Math.floor(x) % count,
      local = x % 1,
      next = (index + 1) % count;
    const t = clamp((local - hold) / (1 - hold)),
      blend = t * t * (3 - 2 * t);
    const speaking = t < 0.5 ? index : next;
    select(speaking);
    const amplitude = phone.matches ? 0.56 : 1,
      breath = Math.sin(Math.PI * clamp(local / hold));
    stories.forEach((s, i) => {
      const arriving = i === next && t > 0;
      const exposed = i === index || arriving;
      if (s.classList.contains("exposed") !== exposed)
        s.classList.toggle("exposed", exposed);
      if (!exposed) {
        if (photos[i].style.opacity) photos[i].style.removeProperty("opacity");
        return;
      }
      const media = photos[i],
        zoom = arriving
          ? (1 - blend) * 0.043
          : t > 0
            ? blend * 0.028
            : breath * 0.016;
      media.style.zIndex = arriving ? "1" : "0";
      // Source-over compositing automatically attenuates the outgoing exposure.
      media.style.opacity = arriving ? blend.toFixed(5) : "1";
      const pan =
        (i % 2 ? -1 : 1) *
        (arriving ? 1 - blend : t > 0 ? blend : breath) *
        0.39 *
        amplitude;
      media.style.transform =
        "translate3d(" +
        pan.toFixed(4) +
        "%,0,0) scale(" +
        (1 + zoom * amplitude).toFixed(5) +
        ")";
      if (i === speaking) {
        const c = captions[i],
          enter = arriving ? clamp((t - 0.49) / 0.44) : 1;
        c.style.opacity = (
          arriving ? clamp(enter * 2.5) : 1 - clamp((t - 0.2) / 0.3)
        ).toFixed(4);
        c.style.setProperty(
          "--line-one",
          ((1 - enter) ** 2 * 103).toFixed(3) + "%",
        );
        c.style.setProperty(
          "--line-two",
          ((1 - clamp((enter - 0.1) / 0.9)) ** 2 * 103).toFixed(3) + "%",
        );
      }
    });
    marks.style.opacity = (
      index === 0 ? 1 - blend : next === 0 ? blend : 0
    ).toFixed(4);
    const firstExposed = index === 0 || (next === 0 && t > 0);
    if (firstExposed !== firstVisible) {
      firstVisible = firstExposed;
      syncVideo();
    }
  }
  const canRun = () =>
    ready && pin && visible && !document.hidden && !room.open;
  const automatic = () =>
    canRun() && !document.body.classList.contains("paused");
  function syncVideo() {
    const wants = automatic() && firstVisible;
    if (wants !== videoRunning) {
      videoRunning = wants;
      if (wants) video.play().catch(() => {});
      else video.pause();
    }
    const needsPoster = reduced.matches || video.readyState < 2;
    if (video.hidden !== needsPoster) video.hidden = needsPoster;
  }
  function schedule() {
    if (!frame && canRun()) frame = requestAnimationFrame(tick);
  }
  function tick(now) {
    frame = 0;
    if (!canRun()) {
      lastTime = 0;
      return;
    }
    const dt = lastTime ? Math.max(0, now - lastTime) : 0;
    lastTime = now;
    if (mode === "scrub") {
      if (now - lastInput >= 100 || Math.abs(target - playhead) < 0.0001)
        playhead = target;
      else
        playhead =
          target -
          clamp(target - playhead, -0.06, 0.06) *
            Math.exp(-Math.max(8, dt) / 15);
      paint(playhead);
      if (playhead !== target) schedule();
    } else if (automatic()) {
      playhead = (playhead + dt / dwell) % count;
      paint(playhead);
      schedule();
    }
  }
  function resume() {
    clearTimeout(wake);
    wake = 0;
    // Keep the final private-viewing frame attached to the next section during unpin.
    if (!pin || previousScroll >= 1 || !canRun()) return;
    mode = "idle";
    lastTime = 0;
    schedule();
  }
  function fraction() {
    return clamp((root().scrollTop - origin) / travel);
  }
  function onScroll() {
    if (!pin) return;
    const raw = fraction();
    if (Math.abs(raw - previousScroll) < 0.000001) return;
    if (mode !== "scrub") {
      // Anchor at the *displayed* frame, even if the visitor has watched two idle loops.
      anchorScroll = previousScroll;
      anchorPhase = playhead;
      mode = "scrub";
    }
    previousScroll = raw;
    lastInput = performance.now();
    const last = count - 1 + hold;
    if (raw >= anchorScroll) {
      target =
        anchorPhase +
        ((last - anchorPhase) * (raw - anchorScroll)) /
          Math.max(0.000001, 1 - anchorScroll);
    } else target = (anchorPhase * raw) / Math.max(0.000001, anchorScroll);
    clearTimeout(wake);
    if (raw < 1) wake = setTimeout(resume, idleDelay);
    lastTime = 0;
    schedule();
  }
  function resetClock() {
    lastTime = 0;
    syncVideo();
    if (canRun()) {
      if (
        mode === "scrub" &&
        previousScroll < 1 &&
        performance.now() - lastInput >= idleDelay
      )
        resume();
      else schedule();
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }
  function layout() {
    const scroller = root(),
      old = hero.getBoundingClientRect(),
      was = pin;
    pin = !reduced.matches;
    hero.style.setProperty("--mast-h", mast.offsetHeight + "px");
    hero.classList.toggle("film-track", pin);
    hero.classList.toggle("film-carousel", !pin);
    origin =
      hero.getBoundingClientRect().top + scroller.scrollTop - mast.offsetHeight;
    travel = Math.max(1, hero.offsetHeight - shell.offsetHeight);
    if (was !== undefined && pin !== was) {
      const y =
        old.bottom <= mast.offsetHeight
          ? scroller.scrollTop +
            hero.getBoundingClientRect().bottom -
            old.bottom
          : origin +
            (pin ? (Math.max(0, active) * travel) / (count - 1 + hold) : 0);
      scroller.scrollTo({ top: y, behavior: "instant" });
    }
    if (was !== pin) {
      previousScroll = fraction();
      anchorScroll = previousScroll;
      anchorPhase = playhead;
    }
    if (!pin) {
      clearTimeout(wake);
      stage.tabIndex = 0;
      stage.scrollTo({
        left: Math.max(0, active) * stage.clientWidth,
        behavior: "instant",
      });
      photos.forEach((p) => {
        p.style.transform = "";
        p.style.opacity = "";
        p.style.zIndex = "";
      });
      captions.forEach((c) => {
        c.style.opacity = "";
        c.style.removeProperty("--line-one");
        c.style.removeProperty("--line-two");
      });
      marks.style.opacity = active <= 0 ? "1" : "0";
      select(Math.max(0, active));
      lastPaint = -1;
    } else {
      stage.removeAttribute("tabindex");
      stage.scrollLeft = 0;
      if (was === undefined || was === false)
        playhead = previousScroll * (count - 1 + hold);
      if (was !== pin) target = playhead;
      paint(playhead);
      onScroll();
    }
    resetClock();
  }
  stage.addEventListener(
    "scroll",
    () => {
      if (pin) return;
      select(
        clamp(Math.round(stage.scrollLeft / stage.clientWidth), 0, count - 1),
      );
      marks.style.opacity = active === 0 ? "1" : "0";
    },
    { passive: true },
  );
  stage.addEventListener("keydown", (e) => {
    if (pin || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key))
      return;
    e.preventDefault();
    const i =
      e.key === "Home"
        ? 0
        : e.key === "End"
          ? count - 1
          : clamp(active + (e.key === "ArrowRight" ? 1 : -1), 0, count - 1);
    stage.scrollTo({ left: i * stage.clientWidth, behavior: "instant" });
  });
  document.addEventListener(
    "scroll",
    (e) => {
      if (
        e.target === document ||
        e.target === document.body ||
        e.target === document.documentElement
      )
        onScroll();
    },
    { capture: true, passive: true },
  );
  new ResizeObserver(layout).observe(mast);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    document.body.classList.toggle("film-onstage", visible);
    resetClock();
  }).observe(shell);
  function prepareVideo() {
    if (reduced.matches || video.hasAttribute("src")) return Promise.resolve();
    video.preload = "auto";
    video.src = matchMedia("(max-width:800px)").matches
      ? "images/collection-film-mobile.mp4"
      : video.dataset.src;
    return new Promise((resolve) => {
      const done = () => {
        video.removeEventListener("loadeddata", done);
        video.removeEventListener("error", done);
        clearTimeout(timeout);
        resolve();
      };
      // Some mobile data-saving policies suppress loadeddata. Its decoded still is the fallback.
      const timeout = setTimeout(done, 2800);
      video.addEventListener("loadeddata", done);
      video.addEventListener("error", done);
      if (video.readyState >= 2) done();
    });
  }
  reduced.addEventListener("change", () => {
    prepareVideo();
    layout();
  });
  window.addEventListener("resize", layout);
  window.addEventListener("pageshow", layout);
  ["visibilitychange", "roomchange", "motionpreference"].forEach((e) =>
    document.addEventListener(e, resetClock),
  );
  video.addEventListener("loadeddata", syncVideo);
  layout();
  const images = [...hero.querySelectorAll("img")];
  Promise.allSettled([
    ...images.map((img) => img.decode()),
    prepareVideo(),
  ]).then(() => {
    ready = true;
    hero.classList.add("film-ready");
    resetClock();
  });
})();
