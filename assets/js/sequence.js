// The timeline runs on the document clock. Scrolling never sets a frame or a start time.
(() => {
  "use strict";
  const body = document.body;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const tr = document.documentElement.lang === "tr";
  const scenes = document.querySelector(".scenes");
  const tracks = new Map();
  const paused = () => body.classList.contains("paused");
  const disabled = () => document.hidden || reduce.matches || paused();
  let film,
    filmFrame,
    sampleId,
    compact = false;

  // Sample a half cosine once. Alternate direction to join both ends at
  // zero velocity. Only the compositor interpolates the two endpoints.
  const sine =
    "linear(" +
    Array.from({ length: 33 }, (_, i) => ((1 - Math.cos((i * Math.PI) / 32)) / 2).toFixed(5)).join(",") +
    ")";
  const easing = CSS.supports("animation-timing-function", sine) ? sine : "cubic-bezier(.22,1,.36,1)";
  const frames = (pose, anchor = 0) => [0, 1].map((t) => pose(compact ? anchor + (t - anchor) * 0.32 : t));
  const observer =
    "IntersectionObserver" in window &&
    new IntersectionObserver((entries) => {
      for (const e of entries) {
        const track = tracks.get(e.target);
        track.outside = !e.isIntersecting;
        sync(track);
      }
    });
  function sync(track) {
    const stop = disabled() || track.outside || track.inactive;
    const anim = track.animation;
    if (reduce.matches) anim.cancel();
    else if (stop && anim.playState === "running") anim.pause();
    else if (!stop && anim.playState !== "running") anim.play();
    if (track.node === filmFrame) {
      if (stop || compact) film.pause();
      else if (film.paused) film.play().catch(() => {}); // The animated poster remains on autoplay denial.
    }
  }
  function loop(node, seconds, pose) {
    if (tracks.has(node)) return;
    const animation = node.animate(frames(pose), {
      duration: seconds * 500,
      direction: "alternate",
      easing,
      iterations: Infinity,
    });
    const track = { node, pose, animation };
    tracks.set(node, track);
    sync(track);
    if (observer) observer.observe(node);
  }
  function drift(node, seconds, direction = 1, amount = 0.038) {
    loop(node, seconds, (t) => ({
      transform: `translate3d(${direction * t * 0.95}%,${-t * 0.55}%,0) scale(${1 + amount * t})`,
    }));
  }
  function layer(parent, kind) {
    const el = document.createElement("span");
    el.className = kind;
    el.setAttribute("aria-hidden", "true");
    parent.append(el);
    return el;
  }
  function light(parent, kind, seconds, direction, range) {
    const el = layer(parent, "daylight " + kind);
    loop(el, seconds, (t) => ({
      opacity: 0.13 + 0.68 * t,
      transform: `translate3d(${direction * (t - 0.5) * range}px,${(t - 0.5) * 12}px,0)`,
    }));
  }
  // Keep the existing phase when lowering amplitude, even mid-cycle.
  function soften() {
    compact = true;
    body.classList.add("quiet-motion");
    for (const { animation, pose } of tracks.values()) {
      const anchor = animation.effect.getComputedTiming().progress || 0;
      animation.effect.setKeyframes(frames(pose, anchor));
    }
    film?.pause();
  }
  function sample() {
    cancelAnimationFrame(sampleId);
    if (disabled() || compact) return;
    let previous = 0,
      elapsed = 0,
      count = 0,
      slow = 0;
    function frame(now) {
      const delta = now - previous;
      previous = now;
      if (delta > 0 && delta < 250) {
        elapsed += delta;
        count++;
      }
      if (elapsed >= 1200) {
        slow = (count * 1000) / elapsed < 48 ? slow + 1 : 0;
        count = elapsed = 0;
        if (slow >= 2) {
          soften();
          return;
        }
      }
      sampleId = requestAnimationFrame(frame);
    }
    sampleId = requestAnimationFrame(frame);
  }
  function setScene() {
    for (const img of scenes.querySelectorAll("img")) {
      drift(img, 28, 1, 0.04);
      const track = tracks.get(img);
      track.inactive = !img.classList.contains("active");
      sync(track);
    }
    const sunset = !!scenes.querySelector(".shot-hero.active");
    scenes.classList.toggle("sunset", sunset);
    const water = tracks.get(scenes.querySelector(".water"));
    if (water) {
      water.inactive = !sunset;
      sync(water);
    }
  }
  function mountFilm() {
    if (!document.querySelector(".film") || film || disabled() || compact || navigator.connection?.saveData)
      return;
    const still = scenes.querySelector("img");
    film = document.createElement("video");
    film.setAttribute("aria-hidden", "true");
    film.muted = film.defaultMuted = film.autoplay = film.loop = film.playsInline = true;
    film.preload = "metadata";
    film.poster = still.src;
    film.addEventListener("playing", () => {
      if (disabled() || compact || tracks.get(filmFrame).outside) {
        film.pause();
        return;
      }
      film.classList.add("playing");
    });
    film.addEventListener("error", () => film.classList.remove("playing"));
    film.src = new URL(
      matchMedia("(max-width: 760px) and (orientation: portrait)").matches
        ? "sail-mobile.mp4"
        : "sail-desktop.mp4",
      still.src,
    ).href;
    // Keep the decoded video surface independent of the camera transform.
    filmFrame = layer(scenes, "film-frame");
    filmFrame.append(film);
    drift(filmFrame, 28, 1, 0.04);
  }
  if (scenes) {
    setScene();
    scenes.addEventListener("scenechange", setScene);
    mountFilm();
    light(scenes, "glazing", 18, 1, 54);
    if (document.querySelector(".homeHero")) light(scenes, "water", 24, -1, 34);
  }
  document.querySelectorAll(".chapter,footer").forEach((section, i) => {
    const pictures = section.querySelectorAll(".photo img, .gallery img");
    pictures.forEach((img, j) => drift(img, 26 + (((i + j) * 3) % 14), (i + j) % 2 ? -1 : 1));
    // Keep a quiet play of light in type-only chapters and beside panoramic pictures.
    if (!pictures.length || section.matches(".intro,.walk,.residence,.amenity,.selected,.method,.split")) {
      const dark = section.matches("footer,.walk");
      light(section, dark ? "reflection" : "shade", 20 + ((i * 3) % 17), i % 2 ? 1 : -1, 56);
    }
  });

  // The native line boxes keep their original widths and semantic text.
  // Temporary visual copies account for font metrics and responsive wrapping.
  function introduce() {
    const titles = [...document.querySelectorAll("main h1,main h2,main h3")];
    const metrics = titles.map((title) => {
      const rect = title.getBoundingClientRect();
      const line = parseFloat(getComputedStyle(title).lineHeight);
      return {
        title,
        line,
        lines: rect.top < innerHeight && rect.bottom > 0 ? Math.round(rect.height / line) : 0,
      };
    });
    body.classList.remove("entering");
    if (disabled()) return;
    for (const { title, line, lines } of metrics) {
      if (!lines) continue;
      const source = document.createElement("span");
      source.append(...title.childNodes);
      title.append(source);
      source.style.opacity = 0;
      const masks = [];
      const finish = () => {
        masks.forEach((mask) => mask.remove());
        if (source.isConnected) source.replaceWith(...source.childNodes);
      };
      const ac = new AbortController();
      function clear() {
        finish();
        ac.abort();
      }
      window.addEventListener("resize", clear, { signal: ac.signal });
      reduce.addEventListener("change", clear, { signal: ac.signal });
      for (let j = 0; j < lines; j++) {
        const mask = layer(title, "line-mask");
        masks.push(mask);
        const copy = source.cloneNode(true);
        copy.style.opacity = "";
        copy.style.marginTop = -j * line + "px";
        mask.style.top = j * line + "px";
        mask.style.height = line + "px";
        mask.append(copy);
        const a = copy.animate(
          [
            { opacity: 0, transform: "translateY(14px)" },
            { opacity: 1, transform: "translateY(0)" },
          ],
          { duration: 950, delay: j * 110, easing: "cubic-bezier(.22,1,.36,1)", fill: "both" },
        );
        if (j === lines - 1) a.onfinish = clear;
      }
    }
  }
  // Read line geometry once after the first layout, then perform all writes.
  // Never replay the entrance if local fonts arrive late.
  if (!disabled()) {
    body.classList.add("entering");
    const fallback = setTimeout(() => body.classList.remove("entering"), 500);
    requestAnimationFrame(() =>
      document.fonts.ready.then(() => {
        if (!body.classList.contains("entering")) return;
        clearTimeout(fallback);
        introduce();
      }),
    );
  }
  const footer = document.querySelector(".footRow:last-child");
  const heroBar = document.querySelector(".film .lower");
  for (const parent of [footer, heroBar]) {
    if (!parent) continue;
    const control = document.createElement("button");
    control.className = "pause";
    parent.append(control);
  }
  const controls = document.querySelectorAll("button.pause");
  function refresh() {
    mountFilm();
    for (const track of tracks.values()) sync(track);
    for (const button of controls) {
      button.setAttribute(
        "aria-label",
        paused() ? (tr ? "Hareketi başlat" : "Play motion") : tr ? "Hareketi durdur" : "Pause motion",
      );
    }
    if (reduce.matches) film?.classList.remove("playing");
    sample();
  }
  controls.forEach(
    (button) =>
      (button.onclick = () => {
        body.classList.toggle("paused");
        refresh();
      }),
  );
  // Finite entrances and CSS transitions also retain their position across a tab switch.
  let suspended = [];
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      suspended = document
        .getAnimations()
        .filter(
          (animation) =>
            animation.playState === "running" && animation.effect.getTiming().iterations !== Infinity,
        );
      suspended.forEach((animation) => animation.pause());
    } else {
      for (const animation of suspended) {
        if (animation.playState === "paused" && animation.effect.target?.isConnected) animation.play();
      }
      suspended = [];
    }
    refresh();
  });
  reduce.addEventListener("change", refresh);
  refresh();
})();
