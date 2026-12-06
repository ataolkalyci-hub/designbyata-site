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
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !mobileNav.hidden) {
      closeMenu();
      menu.focus();
    }
  });
  matchMedia("(min-width:1211px)").addEventListener("change", closeMenu);
  function trackScroll() {
    const y = Math.max(window.scrollY, document.body.scrollTop);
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
    document.body.scrollTo(options);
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
  function scheduleReviews(delay = 5000) {
    clearTimeout(timer);
    if (
      !reviewsVisible ||
      calm() ||
      document.hidden ||
      hovering ||
      holding ||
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
    scheduleReviews(3000);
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
  const mode = { type: "All", brand: "", stock: "All", saved: false };
  function showInventory() {
    let count = 0;
    for (const card of inventory) {
      const visible =
        (mode.type === "All" || card.dataset.type === mode.type) &&
        (!mode.brand || card.dataset.brand === mode.brand) &&
        (!mode.saved || saved.has(card.dataset.id)) &&
        ["All", "Pre-owned"].includes(mode.stock);
      card.hidden = !visible;
      if (visible) count++;
    }
    $(".inventory-grid").classList.toggle("single", count === 1);
    typeButtons.forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.filter === mode.type)),
    );
    const context = [
      mode.brand,
      mode.saved ? "Saved" : "",
      mode.stock === "All" ? "" : mode.stock,
    ]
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
    });
    $("[data-saved] span").textContent = saved.size;
    $("[data-saved]").toggleAttribute("data-empty", saved.size === 0);
    $("[data-saved]").setAttribute(
      "aria-label",
      "Saved vehicles, " + saved.size,
    );
  }
  const reset = () =>
    Object.assign(mode, { type: "All", brand: "", stock: "All", saved: false });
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
  $("#enquiry").elements.Car.addEventListener("change", () =>
    suggestMessage(""),
  );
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
      mode.type = b.dataset.filter;
      showInventory();
    } else if (
      b.dataset.marque ||
      b.dataset.stock ||
      b.hasAttribute("data-saved") ||
      b.getAttribute("href") === "#collection"
    ) {
      reset();
      mode.brand = b.dataset.marque || "";
      mode.stock = b.dataset.stock || "All";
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
    }
  });
  showInventory();
  const form = document.querySelector("#enquiry"),
    select = form.elements.Car,
    status = form.querySelector(".form-status"),
    send = form.querySelector("button");
  let sending = false;
  function resetMessage() {
    if (!sending) status.textContent = "";
  }
  document.querySelectorAll("[data-car]").forEach((link) => {
    link.addEventListener("click", (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      select.value = link.dataset.car;
      suggestMessage("");
      resetMessage();
    });
  });
  const setDateMin = () => {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/New_York",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts();
    const values = Object.fromEntries(parts.map((p) => [p.type, p.value]));
    form.elements.Date.min =
      values.year + "-" + values.month + "-" + values.day;
  };
  setDateMin();
  form.elements.Date.addEventListener("focus", setDateMin);
  form.addEventListener("input", (e) => {
    e.target.setCustomValidity?.("");
    resetMessage();
  });
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (sending) return;
    setDateMin();
    const phone = form.elements.Phone,
      name = form.elements.Name,
      digits = phone.value.replace(/\D/g, "");
    name.setCustomValidity(name.value.trim() ? "" : "Enter your name.");
    phone.setCustomValidity(
      /^[+\d\s().-]+$/.test(phone.value) &&
        digits.length >= 7 &&
        digits.length <= 15
        ? ""
        : "Enter a phone number with your area or country code.",
    );
    if (!form.reportValidity() || form.elements._honey.value) return;
    const payload = Object.fromEntries(new FormData(form));
    payload._subject = "New enquiry — Aurelo Motors: " + payload.Car;
    sending = true;
    send.disabled = true;
    form.setAttribute("aria-busy", "true");
    status.textContent = "Sending your enquiry…";
    const controller = new AbortController(),
      timeout = setTimeout(() => controller.abort(), 18000);
    try {
      const res = await fetch(
        "https://formsubmit.co/ajax/hello@designbyata.com",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify(payload),
          signal: controller.signal,
        },
      );
      const result = await res.json();
      if (
        /activat|verify your email|confirm your email/i.test(
          [result?.message, result?.error].join(" "),
        )
      )
        throw new Error("activation");
      if (
        !res.ok ||
        result?.error ||
        !(result?.success === true || result?.success === "true")
      )
        throw new Error("unconfirmed");
      status.textContent =
        "Enquiry received for the " +
        payload.Car +
        ". We’ll contact you to confirm your viewing.";
      form.reset();
      if (!calm())
        status.animate(
          [
            { opacity: 0, transform: "translateY(6px)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: 240, easing: ease },
        );
    } catch (err) {
      status.textContent =
        err.message === "activation"
          ? "Online enquiries are awaiting email activation. Your details are still here. "
          : "We couldn’t confirm delivery. Your details are still here if you’d like to try again. ";
      const email = document.createElement("a");
      const body = ["Car", "Date", "Name", "Phone", "Email", "Message"]
        .map((key) => key + ": " + payload[key])
        .join("\n");
      email.href =
        "mailto:hello@designbyata.com?subject=" +
        encodeURIComponent(payload._subject) +
        "&body=" +
        encodeURIComponent(body);
      email.textContent = "Send this enquiry by email.";
      status.append(email);
    } finally {
      clearTimeout(timeout);
      sending = false;
      send.disabled = false;
      form.removeAttribute("aria-busy");
    }
  });
})();
