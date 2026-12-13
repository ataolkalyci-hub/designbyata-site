(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const all = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let paused = false;
  const calm = () => paused || reduce.matches;
  const ease = "cubic-bezier(.22,1,.36,1)";
  const mast = $(".mast"),
    topLink = $("#to-top"),
    menu = $("#menu"),
    mobileNav = $("#mobile-nav");
  function closeMenu() {
    mobileNav.hidden = true;
    menu.setAttribute("aria-expanded", "false");
    menu.setAttribute("aria-label", "Open navigation");
  }
  menu.addEventListener("click", () => {
    if (!mobileNav.hidden) return closeMenu();
    mobileNav.hidden = false;
    menu.setAttribute("aria-expanded", "true");
    menu.setAttribute("aria-label", "Close navigation");
  });
  mobileNav.addEventListener("click", closeMenu);
  for (const event of ["focusin", "pointerdown"])
    document.addEventListener(event, (e) => {
      if (!mobileNav.hidden && !mast.contains(e.target)) closeMenu();
    });
  window.addEventListener("pageshow", closeMenu);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !mobileNav.hidden) {
      closeMenu();
      menu.focus();
    }
  });
  matchMedia("(min-width:1211px)").addEventListener("change", closeMenu);
  function trackScroll() {
    const y = Math.max(0, window.scrollY);
    mast.classList.toggle("compact", y > 48);
    if (topLink.hidden !== y <= 600) topLink.hidden = y <= 600;
  }
  document.addEventListener("scroll", trackScroll, {
    capture: true,
    passive: true,
  });
  topLink.addEventListener("click", (e) => {
    e.preventDefault();
    const options = { top: 0, behavior: calm() ? "instant" : "smooth" };
    window.scrollTo(options);
    $(".mast .wordmark").focus({ preventScroll: true });
  });
  trackScroll();

  const timeFormat = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  let clockTimer;
  function updateClock() {
    clearTimeout(clockTimer);
    const now = new Date(),
      p = Object.fromEntries(
        timeFormat.formatToParts(now).map((v) => [v.type, v.value]),
      );
    const date = new Date(Date.UTC(+p.year, +p.month - 1, +p.day)),
      day = date.getUTCDay(),
      hour = +p.hour;
    const open = day !== 0 && hour >= 10 && hour < (day === 6 ? 18 : 19);
    $("#clock-time").textContent =
      "Miami · " +
      (hour % 12 || 12) +
      ":" +
      p.minute +
      (hour < 12 ? " AM" : " PM") +
      " ET";
    $("#clock-state").textContent = open ? "Open now" : "By appointment";
    $("#clock-state").classList.toggle("open", open);
    if (!document.hidden)
      clockTimer = setTimeout(updateClock, 60000 - (now.getTime() % 60000));
  }
  updateClock();
  document.addEventListener("visibilitychange", updateClock);
  window.addEventListener("pageshow", updateClock);

  const pause = $("#motion-choice");
  let reviewsVisible = false;
  try {
    paused = localStorage.getItem("aurelo-calm") === "yes";
  } catch {}
  function syncMotion() {
    document.body.classList.toggle("paused", calm());
    pause.hidden = reduce.matches;
    pause.setAttribute("aria-pressed", String(paused));
    pause.textContent = paused ? "Resume animations" : "Pause animations";
    document.dispatchEvent(new Event("motionpreference"));
    scheduleReviews();
  }
  pause.onclick = () => {
    paused = !paused;
    try {
      localStorage.setItem("aurelo-calm", paused ? "yes" : "no");
    } catch {}
    syncMotion();
  };
  reduce.addEventListener("change", syncMotion);
  const track = $(".reviews-track"),
    reviews = all("figure", track),
    reviewDots = all("[data-review]");
  let hovering = false,
    holding = false,
    lastInteraction = 0,
    timer,
    pointerStart,
    reviewIndex = 0,
    scrollFrame = 0;
  // Extra cards fill the viewport past the final snap point. They are
  // presentation-only and map back to their original review and dot.
  for (const review of reviews) {
    const copy = review.cloneNode(true);
    copy.setAttribute("aria-hidden", "true");
    track.append(copy);
  }
  const visualCards = all("figure", track);
  function updateDots() {
    scrollFrame = 0;
    const origin = track.getBoundingClientRect().left;
    let closest = Infinity;
    visualCards.forEach((r, i) => {
      const d = Math.abs(r.getBoundingClientRect().left - origin);
      if (d < closest) {
        closest = d;
        reviewIndex = i % reviews.length;
      }
    });
    reviewDots.forEach((d, i) =>
      d.setAttribute("aria-pressed", String(i === reviewIndex)),
    );
  }
  function showReview(i) {
    const index = (i + reviews.length) % reviews.length;
    const target =
      i === reviews.length ? visualCards[reviews.length] : reviews[index];
    track.scrollBy({
      left:
        target.getBoundingClientRect().left -
        track.getBoundingClientRect().left,
      behavior: calm() ? "instant" : "smooth",
    });
  }
  track.addEventListener("scrollend", () => {
    const cycle =
      visualCards[reviews.length].offsetLeft - reviews[0].offsetLeft;
    if (cycle > 0 && track.scrollLeft >= cycle - 1)
      track.scrollBy({ left: -cycle, behavior: "instant" });
  });
  function scheduleReviews(delay = 10000) {
    clearTimeout(timer);
    if (
      !reviewsVisible ||
      calm() ||
      document.hidden ||
      hovering ||
      holding ||
      $("#room").open ||
      track.matches(":focus-visible") ||
      track.querySelector(":focus-visible")
    )
      return;
    timer = setTimeout(() => {
      showReview(reviewIndex + 1);
      scheduleReviews();
    }, delay);
  }
  function interact() {
    lastInteraction = performance.now();
    scheduleReviews(12000);
  }
  track.addEventListener(
    "scroll",
    () => {
      if (!scrollFrame) scrollFrame = requestAnimationFrame(updateDots);
    },
    { passive: true },
  );
  track.addEventListener(
    "wheel",
    (e) => {
      if (Math.abs(e.deltaX) > 1 || e.shiftKey) interact();
    },
    { passive: true },
  );
  track.addEventListener("pointerenter", (e) => {
    if (e.pointerType === "mouse") {
      hovering = true;
      clearTimeout(timer);
    }
  });
  track.addEventListener("pointerleave", (e) => {
    if (e.pointerType === "mouse") {
      hovering = false;
      interact();
    }
  });
  track.addEventListener("focusin", () => clearTimeout(timer));
  track.addEventListener("focusout", () =>
    requestAnimationFrame(() => scheduleReviews(3000)),
  );
  track.addEventListener("pointerdown", (e) => {
    holding = true;
    clearTimeout(timer);
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    pointerStart = { x: e.clientX, left: track.scrollLeft };
    track.setPointerCapture(e.pointerId);
  });
  track.addEventListener("pointermove", (e) => {
    if (!pointerStart) return;
    const dx = e.clientX - pointerStart.x;
    if (Math.abs(dx) > 4 || track.classList.contains("dragging")) {
      interact();
      track.classList.add("dragging");
      track.scrollLeft = pointerStart.left - dx;
    }
  });
  function endDrag() {
    if (track.classList.contains("dragging")) {
      updateDots();
      track.classList.remove("dragging");
      showReview(reviewIndex);
    }
    pointerStart = null;
    holding = false;
    interact();
  }
  track.addEventListener("pointerup", endDrag);
  track.addEventListener("lostpointercapture", endDrag);
  track.addEventListener("keydown", (e) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    interact();
    showReview(
      e.key === "Home"
        ? 0
        : e.key === "End"
          ? reviews.length - 1
          : reviewIndex + (e.key === "ArrowLeft" ? -1 : 1),
    );
  });
  track.addEventListener("pointercancel", endDrag);
  track.addEventListener(
    "touchend",
    () => {
      holding = false;
      interact();
    },
    { passive: true },
  );
  reviewDots.forEach(
    (b, i) =>
      (b.onclick = () => {
        interact();
        showReview(i);
      }),
  );
  new IntersectionObserver(
    ([entry]) => {
      reviewsVisible = entry.isIntersecting;
      scheduleReviews();
    },
    { threshold: 0.3 },
  ).observe(track);
  document.addEventListener("roomchange", () => scheduleReviews());
  document.addEventListener("visibilitychange", syncMotion);
  syncMotion();

  const inventory = all(".inventory-grid .car"),
    typeButtons = all("[data-filter]");
  const allowedIds = new Set(inventory.map((c) => c.dataset.id));
  let saved = new Set();
  try {
    const stored = JSON.parse(localStorage.getItem("aurelo-saved") || "[]");
    if (Array.isArray(stored))
      saved = new Set(stored.filter((k) => allowedIds.has(k)));
  } catch {}
  const mode = { type: "All", brand: "", saved: false };
  function showInventory() {
    let count = 0;
    for (const card of inventory) {
      const visible =
        (mode.type === "All" || card.dataset.type === mode.type) &&
        (!mode.brand || card.dataset.brand === mode.brand) &&
        (!mode.saved || saved.has(card.dataset.id));
      card.hidden = !visible;
      if (visible) count++;
    }
    $(".inventory-grid").classList.toggle("single", count === 1);
    typeButtons.forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.filter === mode.type)),
    );
    const context = [mode.brand, mode.saved ? "Saved" : ""]
      .filter(Boolean)
      .join(" · ");
    $("#count").textContent =
      (context ? context + " · " : "") +
      count +
      (count === 1 ? " vehicle" : " vehicles");
    $("#filter-clear").hidden = !context && mode.type === "All";
    $(".empty").hidden = count !== 0;
    $(".empty").textContent = mode.saved
      ? "No saved vehicles match this view."
      : "No vehicles match this selection in the nine-car collection.";
    all("[data-save]").forEach((b) => {
      const on = saved.has(b.dataset.save);
      b.setAttribute("aria-pressed", String(on));
      b.textContent = on ? "Saved" : "Save";
      const car = b.closest(".car");
      b.setAttribute(
        "aria-label",
        b.textContent + " · " + $("h3", car).textContent.trim(),
      );
    });
    $("[data-saved] span").textContent = saved.size;
    $("[data-saved]").toggleAttribute("data-empty", saved.size === 0);
    $("[data-saved]").setAttribute(
      "aria-label",
      "Saved vehicles, " + saved.size,
    );
  }
  const reset = () =>
    Object.assign(mode, { type: "All", brand: "", saved: false });
  $("#filter-clear").onclick = () => {
    reset();
    showInventory();
    typeButtons[0].focus();
  };
  let suggestedMessage = "";
  function suggestMessage(value) {
    const field = $("#enquiry").elements.Message;
    if (!field.value || field.value === suggestedMessage) {
      field.value = value;
      suggestedMessage = value;
    }
  }
  $("#enquiry").elements.Car.addEventListener("change", () => {
    suggestMessage("");
    updateHours();
  });
  let noticeTimer;
  function notify(t) {
    clearTimeout(noticeTimer);
    $("#notice").textContent = t;
    noticeTimer = setTimeout(() => ($("#notice").textContent = ""), 3500);
  }
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("a,button");
    if (!b || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (b.dataset.save) {
      const id = b.dataset.save;
      if (saved.has(id)) saved.delete(id);
      else saved.add(id);
      try {
        localStorage.setItem("aurelo-saved", JSON.stringify([...saved]));
      } catch {}
      showInventory();
      if (mode.saved && !saved.has(id))
        $("#filter-clear").focus({ preventScroll: true });
      notify(saved.has(id) ? "Vehicle saved" : "Vehicle removed from saved");
    } else if (b.dataset.share) {
      const url = new URL(location.href);
      url.hash = "stock-" + b.dataset.share;
      try {
        await navigator.clipboard.writeText(url.href);
        notify("Link copied");
      } catch {
        window.prompt("Copy this vehicle link", url.href);
      }
    } else if (b.dataset.filter) {
      mode.brand = "";
      if (b.dataset.filter === "All") reset();
      mode.type = b.dataset.filter;
      showInventory();
    } else if (
      b.dataset.marque ||
      b.hasAttribute("data-saved") ||
      b.getAttribute("href") === "#collection"
    ) {
      reset();
      mode.brand = b.dataset.marque || "";

      mode.saved = b.hasAttribute("data-saved");
      showInventory();
    } else if (b.dataset.request) {
      const f = $("#enquiry"),
        request = b.dataset.request;
      f.elements.Car.value =
        request === "valuation"
          ? "My vehicle — valuation"
          : request === "service"
            ? "Service appointment"
            : "General enquiry";
      if (request === "valuation")
        suggestMessage("I would like a valuation for my vehicle");
      if (request === "service")
        suggestMessage(
          b.dataset.topic
            ? "I would like to discuss " + b.dataset.topic + "."
            : "I would like to book a service appointment.",
        );
      if (request === "contact") suggestMessage("");
      f.querySelector(".form-status").textContent = "";
      updateHours();
    }
  });
  showInventory();
  const form = document.querySelector("#enquiry"),
    select = form.elements.Car,
    status = form.querySelector(".form-status");
  form.querySelector("button").disabled = false;
  function resetMessage() {
    status.textContent = "";
  }
  document.querySelectorAll("[data-car]").forEach((link) => {
    link.addEventListener("click", (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      select.value = link.dataset.car;
      updateHours();
      suggestMessage("");
      resetMessage();
    });
  });
  const dayKey = (d) => d.toISOString().slice(0, 10);
  function updateHours() {
    const date = form.elements.Date;
    const p = Object.fromEntries(
      timeFormat.formatToParts().map((part) => [part.type, part.value]),
    );
    const first = new Date(Date.UTC(+p.year, +p.month - 1, +p.day, 12));
    const service = select.value === "Service appointment";
    const weekday = first.getUTCDay();
    const minutes = +p.hour * 60 + +p.minute;
    // The date-only demo accepts Sundays by arrangement. The service desk keeps weekday hours.
    const closing = service ? 1050 : weekday === 6 ? 1080 : 1140;
    if (minutes >= closing) first.setUTCDate(first.getUTCDate() + 1);
    while (service && [0, 6].includes(first.getUTCDay()))
      first.setUTCDate(first.getUTCDate() + 1);
    date.min = dayKey(first);
    const chosen = new Date(date.value + "T12:00:00Z");
    const weekend = service && [0, 6].includes(chosen.getUTCDay());
    date.setCustomValidity(weekend ? "Choose a weekday for service." : "");
    $("#date-hint").textContent = service
      ? "Service is open weekdays only."
      : "Miami time. Sundays by appointment.";
  }
  updateHours();
  window.addEventListener("pageshow", updateHours);
  form.elements.Date.addEventListener("focus", updateHours);
  form.elements.Date.addEventListener("change", updateHours);
  form.addEventListener("input", (e) => {
    updateHours();
    resetMessage();
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    updateHours();
    if (!form.reportValidity()) return;
    const day = new Date(
      form.elements.Date.value + "T12:00:00",
    ).toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });
    status.textContent =
      select.value +
      " · " +
      day +
      ". Demo only. No booking was made or data sent.";
    status.tabIndex = -1;
    status.focus({ preventScroll: true });
    status.scrollIntoView({ block: "nearest" });
  });
})();
