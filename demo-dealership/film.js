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
  const marks = hero.querySelector(".marque-signatures");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)"),
    phone = matchMedia("(max-width:650px)");
  const count = stories.length;
  const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
  const menu = document.getElementById("mobile-nav");
  const cue = "cubic-bezier(.22,1,.36,1)";
  const sine = "cubic-bezier(.37,0,.63,1)";
  const hold = 10400, cross = 2150;
  const tracks = new Set();
  let active = -1, visible = false, autoplay;

  // The two Roma photographs have different focal lengths and framing.
  // Key the lamp and the light on the marble to the original glass, not the viewport.
  const roma = photos[0];
  const optics = document.createElement("div");
  optics.className = "optics";
  optics.setAttribute("aria-hidden", "true");
  optics.innerHTML = '<i class="lamp"></i><i class="lamp far"></i><i class="marble"></i><i class="shoulder"></i>';
  roma.append(optics);
  window.photoSurface?.register(roma.querySelector("img"), (fit, portrait) => {
    fit(optics);
    optics.classList.toggle("vertical", portrait);
  });
  // Reflections only. The causeway and the bridge piers stay rigid.
  const bay = window.photoSurface?.refract(photos[2].querySelector("img"), photos[2], portrait =>
    portrait ? {bounds: [0,.485,1,1], clip:"polygon(0 0,100% 18%,100% 100%,0 100%)"}
      : {bounds: [0,.46,1,1], clip:"polygon(0 0,31% 0,100% 40%,100% 100%,0 100%)",amount:1.4});
  let frame, before = 0, time = 0;
  function ripple(now) {
    if (before) time += Math.min(.1, (now-before)/1000);
    before = now;
    bay(time);
    frame = requestAnimationFrame(ripple);
  }
  function syncBay() {
    cancelAnimationFrame(frame);
    before = 0;
    if (bay && automatic() && stories[2].classList.contains("exposed"))
      frame = requestAnimationFrame(ripple);
  }

  function select(index) {
    if (active === index) return;
    active = index;
    stories.forEach((s, i) => {
      s.classList.toggle("current", i === index);
      s.classList.toggle("speaking", i === index);
      if (s.inert !== (i !== index)) s.inert = i !== index;
    });
  }
  const automatic = () => autoplay && visible && !document.hidden && !room.open &&
    menu.hidden && !document.body.classList.contains("paused");

  // Only two photographic exposures are ever live. The caption also serves
  // as the clock, so hiding the tab pauses a dissolve at the same frame.
  function animate(node, frames, timing, finish) {
    const animation = node.animate(frames, timing);
    tracks.add(animation);
    if (!automatic()) animation.pause();
    animation.onfinish = () => {
      tracks.delete(animation);
      finish?.();
    };
    return animation;
  }
  const cameras = new Map();
  function clear() {
    for (const animation of tracks) {
      animation.onfinish = null;
      animation.cancel();
    }
    tracks.clear();
    cameras.clear();
  }
  // A late image never interrupts the current camera. Check again on
  // the same pause-aware clock if only the opening car has decoded.
  function advance() {
    for (let n = 1; n < count; n++) {
      const i = (active+n) % count;
      const img = photos[i].querySelector("img");
      if (img.complete && img.naturalWidth) return expose(i);
    }
    animate(captions[active], [{opacity:1},{opacity:1}], {duration:hold}, advance);
  }
  function expose(index, opening = false) {
    const last = opening ? -1 : active;
    select(index);
    stories.forEach((story, n) => story.classList.toggle("exposed", n === index || n === last));
    const subject = photos[index];
    subject.style.zIndex = "1";
    if (last >= 0) photos[last].style.zIndex = "0";
    syncBay();
    const direction = index % 2 ? -1 : 1;
    const offset = direction * (phone.matches ? .45 : .96);
    const close = "translate3d(" + offset + "%,0,0) scale(" + (phone.matches ? 1.03 : 1.044) + ")";
    const path = [{transform:"none"}, {transform:close}];
    cameras.set(index, animate(subject, direction > 0 ? path : path.reverse(), {
      duration: hold + cross + 3000, delay: -2700, easing: sine,
      iterations: Infinity, direction:"alternate",
    }));
    if (!opening) {
      animate(subject, [{opacity:0},{opacity:1}], {duration:cross, easing:sine}, () => {
        stories[last].classList.remove("exposed");
        const retiring = cameras.get(last);
        retiring.cancel();
        tracks.delete(retiring);
        cameras.delete(last);
        syncBay();
      });
    }

    if (!opening) {
      animate(captions[last], [{opacity:1,visibility:"visible"},{opacity:0,visibility:"visible"}], {duration:720, easing:sine});
    }
    const text = captions[index];
    const delay = opening ? 0 : 740;
    text.querySelectorAll(".line-mask > span").forEach((line, n) => {
      animate(line, [{transform:"translateY(14px)", opacity:0}, {transform:"none", opacity:1}],
        {duration:1080, delay:delay + 90*n, fill:"backwards", easing:cue});
    });
    animate(text, [
      {opacity:0,offset:0,easing:cue},
      {opacity:1,offset:0.11},
      {opacity:1}
    ], {duration:hold-delay, delay, fill:"backwards"}, advance);

    marks.style.opacity = index === 0 ? "1" : "0";
    if (last === 0 || index === 0) {
      animate(marks, index === 0 ? [{opacity:0},{opacity:1}] : [{opacity:1},{opacity:0}],
        {duration:opening ? 920 : cross, easing:sine});
    }
  }
  function resetClock() {
    syncBay();
    const play = automatic();
    for (const animation of tracks) {
      if (animation.playState === "finished") continue;
      if (play) animation.play();
      else animation.pause();
    }
  }
  function layout() {
    hero.style.setProperty("--mast-h", mast.offsetHeight + "px");
    const previous = autoplay;
    autoplay = !reduced.matches;
    if (previous === autoplay) return;
    clear();
    const first = Math.max(0,active);
    hero.classList.toggle("film-track", autoplay);
    hero.classList.toggle("film-carousel", !autoplay);
    if (!autoplay) {
      stage.tabIndex = 0;
      stage.scrollTo({left: first * stage.clientWidth, behavior: "instant"});
      photos.forEach((p) => p.style.zIndex = "");
      stories.forEach((story, i) => story.classList.toggle("exposed", i === first));
      marks.style.opacity = first === 0 ? "1" : "0";
      select(first);
    } else {
      stage.removeAttribute("tabindex");
      stage.scrollLeft = 0;
      expose(first,true);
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
    // WebKit can deliver two keystrokes before the first scroll event.
    select(i);
    marks.style.opacity = i === 0 ? "1" : "0";
    stage.scrollTo({ left: i * stage.clientWidth, behavior: "instant" });
  });
  new ResizeObserver(() => requestAnimationFrame(layout)).observe(mast);
  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= 0.001;
    document.body.classList.toggle("film-onstage", visible);
    resetClock();
  // Discount the opaque navigation covering the last strip of the film.
  },{rootMargin:"-65px 0px 0px",threshold:.001}).observe(shell);
  new MutationObserver(resetClock).observe(menu,{attributes:true, attributeFilter:["hidden"]});
  reduced.addEventListener("change", () => {
    layout();
  });
  window.addEventListener("resize", layout);
  window.addEventListener("pageshow", resetClock);
  ["visibilitychange", "roomchange", "motionpreference"].forEach((e) =>
    document.addEventListener(e, resetClock),
  );
  layout();

})();
