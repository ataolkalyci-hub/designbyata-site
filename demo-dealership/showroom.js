(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const all = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let paused = false;
  const calm = () => paused || reduce.matches;
  const ease = "cubic-bezier(.2,.7,.2,1)";
  const intro = $(".intro");
  try {
    if (
      !sessionStorage.getItem("aurelo-collins-intro") &&
      !location.hash &&
      !reduce.matches
    ) {
      intro.hidden = false;
      setTimeout(() => (intro.hidden = true), 820);
    }
    sessionStorage.setItem("aurelo-collins-intro", "seen");
  } catch {}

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
    topLink.hidden = y <= 600;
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
  const picks = [
    [
      "Ferrari Roma",
      "Roma",
      "The Roma’s rear glass slopes over two small seats behind the front pair.",
    ],
    [
      "Rolls-Royce Cullinan",
      "Cullinan",
      "The Cullinan’s rear-hinged doors put the handles together at the center pillar.",
    ],
    [
      "Lamborghini Huracán Tecnica",
      "Tecnica",
      "Look below the Tecnica’s fixed wing for the two hexagonal exhaust tips.",
    ],
  ];
  let clockTimer, lastWeek;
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
    date.setUTCDate(date.getUTCDate() - ((day + 6) % 7));
    const week = Math.floor(
      (date.getTime() - Date.UTC(1970, 0, 5)) / 604800000,
    );
    if (week !== lastWeek) {
      const [model, name, note] = picks[week % 3];
      $(".weekly .label").textContent =
        "Week of " +
        date.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          timeZone: "UTC",
        });
      $("#weekly-note").textContent = note;
      $("#weekly-link").dataset.car = model;
      $("#weekly-link").firstChild.textContent =
        "Enquire about the " + name + " ";
      lastWeek = week;
    }
    if (!document.hidden)
      clockTimer = setTimeout(updateClock, 60000 - (now.getTime() % 60000));
  }
  updateClock();
  document.addEventListener("visibilitychange", updateClock);
  window.addEventListener("pageshow", updateClock);

  const stories = all(".story"),
    storyDots = all("[data-slide]"),
    pause = $("#pause");
  let current = 0,
    sequence = 0,
    progress,
    zoom,
    fades = [],
    heroVisible = true,
    reviewsVisible = false;
  const duration = 7000;
  function syncMotion() {
    document.body.classList.toggle("paused", calm());
    pause.setAttribute("aria-pressed", String(paused));
    pause.hidden = reduce.matches;
    pause.setAttribute("aria-label", paused ? "Resume motion" : "Pause motion");
    $("path", pause).setAttribute(
      "d",
      paused ? "m8 4 12 8-12 8Z" : "M8 5v14m8-14v14",
    );
    for (const a of [progress, zoom, ...fades]) {
      if (!a || a.playState === "finished") continue;
      if (calm() || document.hidden || !heroVisible || $("#room").open)
        a.pause();
      else a.play();
    }
    const film = $("#collection-film");
    const playFilm =
      current === 0 &&
      heroVisible &&
      !document.hidden &&
      !calm() &&
      !$("#room").open;
    if (playFilm) {
      if (!film.hasAttribute("src")) film.src = film.dataset.src;
      film.play().catch(() => {});
    } else film.pause();
    film.hidden = !playFilm || film.readyState < 2;
    scheduleReviews();
  }
  $("#collection-film").addEventListener("loadeddata", syncMotion);
  document.addEventListener("roomchange", syncMotion);
  function slideClock() {
    progress?.cancel();
    zoom?.cancel();
    zoom = $("img", stories[current]).animate(
      [{ transform: "scale(1)" }, { transform: "scale(1.024)" }],
      { duration, fill: "both" },
    );
    progress = $("i", storyDots[current]).animate(
      [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }],
      { duration, fill: "both" },
    );
    progress.onfinish = () => {
      if (!calm()) go(current + 1);
    };
    syncMotion();
  }
  async function go(index) {
    const next = (index + stories.length) % stories.length,
      ticket = ++sequence;
    if (next === current) return;
    const img = $("img", stories[next]);
    img.loading = "eager";
    // A responsive source can change during decode (for example on rotation).
    // Wait for the selected resource before exposing the next story.
    if (!img.complete) {
      await new Promise((resolve) => {
        const done = () => {
          img.removeEventListener("load", done);
          img.removeEventListener("error", done);
          resolve();
        };
        img.addEventListener("load", done);
        img.addEventListener("error", done);
        if (img.complete) done();
      });
    }
    if (!img.naturalWidth) {
      if (ticket === sequence) slideClock();
      return;
    }
    try {
      await img.decode();
    } catch {
      if (!img.naturalWidth) {
        if (ticket === sequence) slideClock();
        return;
      }
    }
    if (ticket !== sequence) return;
    const previous = stories[current],
      incoming = stories[next];
    for (const a of fades) a.cancel();
    fades = [];
    stories.forEach((s) => s.classList.remove("outgoing"));
    previous.classList.replace("current", "outgoing");
    previous.inert = true;
    incoming.classList.add("current");
    incoming.inert = false;
    storyDots[current].setAttribute("aria-pressed", "false");
    storyDots[next].setAttribute("aria-pressed", "true");
    current = next;
    if (!calm()) {
      // Both text and photograph belong to the same layer. A brief dip between
      // subjects makes two different silhouettes impossible to superimpose.
      const timing = { duration: 560, easing: ease, fill: "both" };
      fades = [
        previous.animate(
          [{ opacity: 1 }, { opacity: 0, offset: 0.48 }, { opacity: 0 }],
          timing,
        ),
        incoming.animate(
          [{ opacity: 0 }, { opacity: 0, offset: 0.48 }, { opacity: 1 }],
          timing,
        ),
      ];
      fades[1].onfinish = () => {
        previous.classList.remove("outgoing");
        for (const a of fades) a.cancel();
        fades = [];
      };
    } else previous.classList.remove("outgoing");
    slideClock();
  }
  storyDots.forEach((b, i) => b.addEventListener("click", () => go(i)));
  $("#prev").onclick = () => go(current - 1);
  $("#next").onclick = () => go(current + 1);
  pause.onclick = () => {
    paused = !paused;
    syncMotion();
  };
  reduce.addEventListener("change", () => {
    if (reduce.matches) {
      for (const a of fades) a.finish();
    }
    syncMotion();
  });
  new IntersectionObserver(([entry]) => {
    heroVisible = entry.isIntersecting;
    syncMotion();
  }).observe($(".hero"));

  const track = $(".reviews-track"),
    reviews = all("figure", track),
    reviewDots = all("[data-review]");
  let manual = false,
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
  function stopReviews() {
    manual = true;
    clearTimeout(timer);
  }
  function scheduleReviews() {
    clearTimeout(timer);
    if (
      !manual &&
      reviewsVisible &&
      !calm() &&
      !document.hidden &&
      !track.matches(":hover,:focus-within")
    ) {
      timer = setTimeout(() => {
        showReview(reviewIndex + 1);
        scheduleReviews();
      }, 6000);
    }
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
      if (Math.abs(e.deltaX) > 1 || e.shiftKey) stopReviews();
    },
    { passive: true },
  );
  track.addEventListener("touchmove", stopReviews, { passive: true });
  track.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    pointerStart = { x: e.clientX, left: track.scrollLeft };
    track.setPointerCapture(e.pointerId);
  });
  track.addEventListener("pointermove", (e) => {
    if (!pointerStart) return;
    const dx = e.clientX - pointerStart.x;
    if (Math.abs(dx) > 4 || track.classList.contains("dragging")) {
      stopReviews();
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
  }
  track.addEventListener("pointerup", endDrag);
  track.addEventListener("lostpointercapture", endDrag);
  track.addEventListener("keydown", (e) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    stopReviews();
    showReview(
      e.key === "Home"
        ? 0
        : e.key === "End"
          ? reviews.length - 1
          : reviewIndex + (e.key === "ArrowLeft" ? -1 : 1),
    );
  });
  ["mouseenter", "mouseleave", "focusin", "focusout"].forEach((ev) =>
    track.addEventListener(ev, () => requestAnimationFrame(scheduleReviews)),
  );
  reviewDots.forEach(
    (b, i) =>
      (b.onclick = () => {
        stopReviews();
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
  slideClock();

  const reveals = all(
    ".section-heading,.car,.house .wrap,.weekly,.sell .wrap,.services>div,.news>*,.stats .wrap,.review-head,.reviews-track,.viewing>*,.filters,.heritage",
  );
  const observer = new IntersectionObserver(
    (entries) => {
      let i = 0;
      for (const entry of entries)
        if (entry.isIntersecting) {
          const el = entry.target;
          el.style.setProperty("--delay", Math.min(i++ * 50, 150) + "ms");
          el.classList.add("seen");
          observer.unobserve(el);
        }
    },
    { threshold: 0.035 },
  );
  reveals.forEach((el) => {
    el.classList.add("reveal");
    observer.observe(el);
  });
  document.body.classList.add("motion-ready");
  const stats = all("[data-stat]");
  const statsObserver = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      statsObserver.disconnect();
      const start = performance.now();
      function tick(t) {
        const p = calm() ? 1 : Math.min(1, (t - start) / 950);
        for (const el of stats) {
          const val = el.dataset.stat,
            end = parseFloat(val),
            from = val === "2008" ? 2000 : 0;
          el.textContent =
            (from + (end - from) * (1 - (1 - p) ** 2)).toFixed(
              val.includes(".") ? 1 : 0,
            ) + (val.endsWith("+") ? "+" : "");
        }
        if (p < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    },
    { threshold: 0.3 },
  );
  statsObserver.observe($(".stats"));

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
