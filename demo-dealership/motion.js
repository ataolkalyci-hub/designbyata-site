(() => {
  const one = (s) => document.querySelector(s);
  const all = (s) => Array.from(document.querySelectorAll(s));
  const reduced = matchMedia("(prefers-reduced-motion:reduce)");
  const quiet = () => reduced.matches || document.body.classList.contains("paused");
  const cards = all("#showcase .car");
  const ease = "cubic-bezier(.22,1,.36,1)";
  const shutter = new IntersectionObserver((entries) => {
    for (const {target, intersectionRatio} of entries) {
      target.classList.toggle("lit", intersectionRatio >= .001);
    }
  }, {threshold:.001});

  // Droplights, car bodies and workshop surfaces have independent periods.
  all(".car-image,.service-pic,.service-thumb,.news-frame,.sell,.heritage,.brand-frame")
    .forEach((frame,i) => {
      frame.style.setProperty("--phase", -(3.2 + (i * 5.49) % 15) + "s");
      frame.style.setProperty("--period", 14 + (i*7 % 11) / 2 + "s");
      shutter.observe(frame);
    });

  const animations = new Set();
  function visibility() {
    const away = document.hidden || !!one("dialog[open]") || !one("#mobile-nav").hidden;
    document.documentElement.classList.toggle("dimmed", away);
    for (const animation of animations) {
      if (quiet()) animation.finish();
      else if (away) animation.pause();
      else animation.play();
    }
  }
  document.addEventListener("visibilitychange", visibility);
  document.addEventListener("motionpreference", visibility);
  document.addEventListener("roomchange", visibility);
  new MutationObserver(visibility).observe(one("#mobile-nav"),{attributes:true,attributeFilter:["hidden"]});
  visibility();

  const reveal = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      reveal.unobserve(target);
      if (quiet()) continue;
      const motion = target.animate(
        [{opacity:.16,transform:"translateY(16px)"},{opacity:1,transform:"none"}],
        {duration:1060,easing:ease,fill:"backwards"}
      );
      animations.add(motion);
      motion.onfinish = motion.oncancel = () => animations.delete(motion);
    }
    visibility();
  },{threshold:.18});
  all(".section-heading h2,.house h2,.sell h2,.services h2,.stats h2,.news h2,.reviews h2,.viewing h2,.heritage li,.event")
    .forEach(el => reveal.observe(el));
  const rail = one("#showcase"),
    count = one("#showcase-count"),
    buttons = all("[data-showcase]");
  // Load the rest of the rail as the visitor approaches it. Some browsers
  // defer lazy images several pages away inside a horizontal scroll area.
  const prepareRail = new IntersectionObserver(([entry], observer) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    for (const img of rail.querySelectorAll("img[loading=lazy]")) img.loading = "eager";
  }, { rootMargin:"240px 0px" });
  prepareRail.observe(rail);
  let drag,
    blockedClick = false;
  function stepWidth() {
    return cards[1].offsetLeft - cards[0].offsetLeft;
  }
  function index() {
    return Math.round(rail.scrollLeft / stepWidth()) || 0;
  }
  function update() {
    const number = n => String(n).padStart(2, "0");
    const start = index()+1;
    const end = Math.min(cards.length,start + Math.max(1,Math.round(rail.clientWidth/stepWidth()))-1);
    const page = number(start) + (end>start ? "–" + number(end) : "") + " / " + number(cards.length);
    if(count.textContent!==page) count.textContent=page;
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
    blockedClick = false;
    if (
      e.pointerType === "mouse" &&
      e.button === 0 &&
      !e.target.closest("a,button:not(.car-image)")
    ) {
      drag = { x: e.clientX, left: rail.scrollLeft };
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
  rail.addEventListener("click", (e) => {
    if (blockedClick && e.detail && e.target.closest(".car-image")) e.stopPropagation();
  }, true);
  rail.addEventListener("dragstart", (e) => e.preventDefault());
  update();
})();
