// A single-screen sequence. The next section stays one scroll away.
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
  const videoIndex = stories.indexOf(video.closest(".story"));
  const reduced = matchMedia("(prefers-reduced-motion: reduce)"),
    phone = matchMedia("(max-width:650px)");
  const count = stories.length,
    hold = 0.72,
    dwell = 8500;
  const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
  let playhead = 0,
    lastPaint = -1,
    active = -1,
    visible = true,
    ready = false,
    autoplay,
    lastTime = 0,
    frame = 0,
    clipVisible = false,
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
    const clipExposed = index === videoIndex || (next === videoIndex && t > 0);
    if (clipExposed !== clipVisible) {
      clipVisible = clipExposed;
      syncVideo();
    }
  }
  const canRun = () =>
    ready && autoplay && visible && !document.hidden && !room.open;
  const automatic = () =>
    canRun() && !document.body.classList.contains("paused");
  function syncVideo() {
    const wants = automatic() && clipVisible;
    if (wants && !video.hasAttribute("src")) {
      prepareVideo();
      return;
    }
    if (wants !== videoRunning) {
      videoRunning = wants;
      if (wants)
        video.play().catch(() => {
          videoRunning = false;
          video.style.opacity = "0";
        });
      else video.pause();
    }
    const needsPoster =
      reduced.matches || video.readyState < 2 || !!video.error;
    video.style.opacity = needsPoster ? "0" : "1";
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
    if (automatic()) {
      playhead = (playhead + Math.min(80, dt) / dwell) % count;
      paint(playhead);
      schedule();
    }
  }
  function resetClock() {
    lastTime = 0;
    syncVideo();
    if (automatic()) schedule();
    else {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }
  function layout() {
    autoplay = !reduced.matches;
    hero.style.setProperty("--mast-h", mast.offsetHeight + "px");
    hero.classList.toggle("film-track", autoplay);
    hero.classList.toggle("film-carousel", !autoplay);
    if (!autoplay) {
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
      paint(playhead);
    }
    resetClock();
  }
  stage.addEventListener(
    "scroll",
    () => {
      if (autoplay) return;
      select(
        clamp(Math.round(stage.scrollLeft / stage.clientWidth), 0, count - 1),
      );
      marks.style.opacity = active === 0 ? "1" : "0";
    },
    { passive: true },
  );
  stage.addEventListener("keydown", (e) => {
    if (autoplay || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key))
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
  new ResizeObserver(() => requestAnimationFrame(layout)).observe(mast);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    document.body.classList.toggle("film-onstage", visible);
    resetClock();
  }).observe(shell);
  let loadingFilm = false;
  async function prepareVideo() {
    if (loadingFilm || navigator.connection?.saveData) return;
    loadingFilm = true;
    const src = matchMedia("(max-width:800px)").matches
      ? "images/collection-film-mobile.mp4"
      : video.dataset.src;
    video.style.opacity = "0";
    video.hidden = false;
    video.preload = "auto";
    // Keep this short clip local. WebKit can stall on a second HTTP range seek.
    try {
      const response = await fetch(src);
      if (!response.ok) throw new Error("Film unavailable");
      const clip = await response.blob();
      video.src = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(clip);
      });
    } catch {
      video.src = src;
    }
    loadingFilm = false;
    syncVideo();
  }
  reduced.addEventListener("change", () => {
    layout();
  });
  window.addEventListener("resize", layout);
  window.addEventListener("pageshow", layout);
  ["visibilitychange", "roomchange", "motionpreference"].forEach((e) =>
    document.addEventListener(e, resetClock),
  );
  video.addEventListener("loadeddata", syncVideo);
  video.addEventListener("error", syncVideo);
  layout();
  // Show text and the primary exposure immediately, including on slow networks.
  ready = true;
  resetClock();
})();
