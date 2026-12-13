// A single cylindrical view. The portal obscures its edges during the approach.
(() => {
  const host = document.getElementById("walkthrough");
  const find = (selector) => host.querySelector(selector);
  const suite = find(".suite"),
    look = find(".look"),
    track = find(".surround");
  const photo = track.firstElementChild,
    door = find(".portal");
  const modal = find("dialog"),
    expand = find(".expand"),
    guide = find(".room-guide");
  const stops = [...host.querySelectorAll("[data-angle]")];
  const reduced = window.studioMotion?.reduced ?? matchMedia("(prefers-reduced-motion: reduce)");
  let still = reduced.matches;
  const salon = Number(stops[1].dataset.angle);
  const loop = {
    duration: 16000,
    direction: "alternate",
    iterations: Infinity,
    easing: window.studioMotion?.wave ?? "ease-in-out",
  };
  const daylight = find(".room-light").animate(
    [{ transform: "translateX(-24%)" }, { transform: "translateX(24%)" }],
    loop,
  );
  const sway = track.animate([{ translate: "0 0" }, { translate: "-1.35% 0" }], loop);
  daylight.pause();
  sway.pause();
  function drift() {
    const playing = visible && !document.hidden && !still && !touch && flight === 1;
    for (const animation of [daylight, sway]) {
      if (playing) animation.play();
      else animation.pause();
    }
  }
  let angle = salon,
    zoom = 1,
    width = 1,
    flight = 0,
    turn,
    touch,
    speed = 0;
  let frame,
    last,
    steered = false,
    visible = false,
    ready = false,
    started = false;
  const wrap = (x) => x - Math.floor(x);
  const distance = (x) => wrap(x + 0.5) - 0.5;
  const ease = (x) => 0.5 - 0.5 * Math.cos(Math.PI * x);

  function paint() {
    // Keep the join outside the viewport when changing copies at half a turn.
    track.style.transform =
      "translate(-50%,-50%) scale(" + zoom + ") translateX(" + -wrap(angle - 0.5) * 100 + "%)";
    for (const stop of stops) {
      const active = String(Math.abs(distance(angle - Number(stop.dataset.angle))) < 0.085);
      if (stop.getAttribute("aria-pressed") !== active) stop.setAttribute("aria-pressed", active);
    }
  }
  function resize() {
    width = track.offsetWidth;
    paint();
  }
  function move(dt) {
    if (flight < 1) {
      flight = Math.min(1, flight + dt / 3900);
      const approach = ease(flight);
      // The near frame leaves first. The far wall continues to approach gently.
      door.style.transform = "scale(" + 1 / (1 - 0.81 * approach) + ")";
      door.hidden = approach > 0.73;
      zoom = 0.67 + 0.33 * (1 - (1 - approach) ** 2);
      if (!steered) angle = salon - 0.024 * (1 - approach);
    }
    if (turn) {
      turn.t = Math.min(1, turn.t + dt / turn.duration);
      angle = turn.start + ease(turn.t) * turn.delta;
      if (turn.t === 1) turn = null;
    } else if (speed && !touch) {
      angle += speed * dt;
      speed *= Math.exp(-dt / 225);
      if (Math.abs(speed) < 0.000002) speed = 0;
    }
    if (flight === 1 && daylight.playState === "paused" && !touch) drift();
    paint();
  }
  function tick(now) {
    frame = null;
    if (!visible || document.hidden || still) return;
    move(last ? Math.max(0, Math.min(60, now - last)) : 0);
    last = now;
    run();
  }
  function run() {
    if (!ready || !visible || document.hidden || frame || still) return;
    if (flight < 1 || turn || (speed && !touch)) {
      frame = requestAnimationFrame(tick);
    } else last = 0;
  }
  function finish() {
    flight = zoom = 1;
    door.hidden = true;
    turn = null;
    speed = 0;
    paint();
  }
  function go(target) {
    speed = 0;
    steered = true;
    if (still) {
      angle = target;
      paint();
    } else {
      const delta = distance(target - angle);
      turn = { t: 0, start: angle, delta, duration: Math.min(1500, 440 + 3000 * Math.abs(delta)) };
      run();
    }
  }
  stops.forEach((btn) => (btn.onclick = () => go(Number(btn.dataset.angle))));
  look.onkeydown = (e) => {
    const sign = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!sign && e.key !== "Home") return;
    e.preventDefault();
    go(sign ? (turn ? turn.start + turn.delta : angle) + sign / 12 : salon);
  };
  look.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    look.setPointerCapture(e.pointerId);
    touch = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp };
    speed = 0;
    drift();
  };
  look.onpointermove = (e) => {
    if (touch?.id !== e.pointerId) return;
    const dx = touch.x - e.clientX;
    if (!touch.moving) {
      if (Math.abs(dx) < 4 || Math.abs(dx) < Math.abs(touch.y - e.clientY)) return;
      steered = true;
      turn = null;
      touch.moving = true;
    }
    angle += dx / (width * zoom);
    const dt = Math.max(6, e.timeStamp - touch.t);
    speed = still ? 0 : Math.max(-0.0006, Math.min(0.0006, dx / width / dt));
    touch.x = e.clientX;
    touch.t = e.timeStamp;
    paint();
  };
  look.onlostpointercapture = (e) => {
    if (touch?.id !== e.pointerId) return;
    if (e.timeStamp - touch.t > 80) speed = 0;
    touch = null;
    drift();
    run();
  };
  function replay() {
    finish();
    if (still || !door.naturalWidth) return;
    look.animate([{ opacity: 0.18 }, { opacity: 1 }], {
      duration: 900,
      easing: "cubic-bezier(.22,1,.36,1)",
    });
    flight = 0;
    steered = false;
    drift();
    move(0);
    run();
  }
  find(".again").onclick = replay;
  expand.onclick = () => {
    if (modal.open) return modal.close();
    host.style.height = host.offsetHeight + "px";
    modal.append(suite);
    expand.setAttribute("aria-label", expand.dataset.close);
    modal.showModal();
    expand.focus({ preventScroll: true });
  };
  modal.onclose = () => {
    host.prepend(suite);
    host.style.height = "";
    expand.setAttribute("aria-label", expand.dataset.open);
    expand.focus({ preventScroll: true });
  };
  reduced.addEventListener("change", (event) => {
    still = event.matches;
    if (still) finish();
    drift();
  });
  document.addEventListener("visibilitychange", () => {
    last = 0;
    drift();
    run();
  });
  const observer = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      if (!started && entry.intersectionRatio >= 0.44) started = true;
      drift();
      if (started) run();
    },
    { threshold: [0, 0.44] },
  );
  // Decode both layers before showing the opening. The centre photograph
  // remains usable if scripting or the entrance image is unavailable.
  async function loadScene() {
    // A hidden, lazy <img> can wait indefinitely for a layout box. Fetch its source
    // explicitly as the room approaches, then reveal controls after both decodes.
    photo.loading = door.loading = "eager";
    await Promise.allSettled([photo.decode(), door.decode()]);
    if (!photo.naturalWidth) {
      photo.src = photo.dataset.fallback || "/assets/media/room-1920.webp";
      track.style.cssText = "inset:0;width:100%;height:100%;transform:none;aspect-ratio:auto";
      return;
    }
    const copy = photo.cloneNode();
    copy.alt = "";
    copy.setAttribute("aria-hidden", "true");
    for (const key of ["alt", "tr", "es"]) delete copy.dataset[key];
    copy.loading = "eager";
    track.append(copy);
    look.tabIndex = 0;
    expand.hidden = !modal.showModal;
    guide.hidden = false;
    find(".again").hidden = !door.naturalWidth;
    ready = true;
    resize();
    new ResizeObserver(resize).observe(track);
    if (door.naturalWidth && !still) move(0);
    else finish();
    observer.observe(suite);
  }
  const nearby = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      nearby.disconnect();
      loadScene();
    },
    { rootMargin: "1200px 0px" },
  );
  // Do not race the opening photograph for bandwidth. Follow an immediate
  // scroll or an anchor link straight to the room without waiting.
  const lead = document.querySelector(".hero .base img");
  function prepare() {
    lead?.removeEventListener("load", prepare);
    lead?.removeEventListener("error", prepare);
    window.removeEventListener("scroll", prepare);
    nearby.observe(suite);
  }
  if (!lead || lead.complete || location.hash || scrollY) prepare();
  else {
    lead.addEventListener("load", prepare);
    lead.addEventListener("error", prepare);
    window.addEventListener("scroll", prepare, { passive: true });
  }
})();
