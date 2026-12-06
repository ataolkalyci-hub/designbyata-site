(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
  const curtain = document.querySelector(".curtain");
  let visited = false;
  try {
    visited = sessionStorage.getItem("aurelo-intro") === "seen";
    sessionStorage.setItem("aurelo-intro", "seen");
  } catch {}
  function enter() {
    curtain.hidden = true;
    document.body.classList.add("arrived");
  }
  if (!visited && !reduced.matches && !location.hash) {
    curtain.hidden = false;
    curtain.addEventListener("click", enter, { once: true });
    setTimeout(enter, 875);
  } else enter();

  const miami = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const weeklyPicks = [
    [
      "Ferrari Roma",
      "Roma",
      "In the Ferrari Roma, the passenger sits behind the front axle, with the V8 set well back under the hood.",
    ],
    [
      "Rolls-Royce Cullinan",
      "Cullinan",
      "Viewed side-on, the Cullinan’s rear door handles meet the front pair at the center pillar.",
    ],
    [
      "Lamborghini Huracán Tecnica",
      "Tecnica",
      "From behind the Huracán Tecnica, look just below the fixed wing for the two hexagonal exhaust tips.",
    ],
  ];
  const clockTime = document.querySelector("#miami-time");
  const clockState = document.querySelector("#showroom-state");
  const weeklyLink = document.querySelector("#weekly-link");
  let lastMonday;
  let clockTimer;
  function refreshShowroom() {
    clearTimeout(clockTimer);
    const now = new Date();
    const parts = Object.fromEntries(
      miami.formatToParts(now).map((p) => [p.type, p.value]),
    );
    // Work with Miami's calendar date. UTC arithmetic keeps every week seven days across DST.
    const date = new Date(Date.UTC(+parts.year, +parts.month - 1, +parts.day));
    const weekday = date.getUTCDay();
    const hour = Number(parts.hour);
    const open = weekday !== 0 && hour >= 10 && hour < 19;
    clockTime.textContent =
      (hour % 12 || 12) +
      ":" +
      parts.minute +
      (hour < 12 ? " AM" : " PM") +
      " ET";
    clockTime.dateTime = now.toISOString();
    clockState.textContent = open ? "Showroom open now" : "By appointment";
    clockState.classList.toggle("open", open);

    date.setUTCDate(date.getUTCDate() - ((weekday + 6) % 7));
    const monday = date.getTime();
    if (lastMonday !== monday) {
      const index =
        Math.floor((monday - Date.UTC(1970, 0, 5)) / 604800000) %
        weeklyPicks.length;
      const [model, shortName, note] = weeklyPicks[index];
      const weekOf = date.toLocaleDateString("en-US", {
        timeZone: "UTC",
        month: "short",
        day: "numeric",
      });
      document.querySelector("#weekly-date").textContent =
        "Week of " + weekOf + " · Miami Beach";
      document.querySelector("#weekly-note").textContent = note;
      weeklyLink.dataset.car = model;
      weeklyLink.firstChild.textContent =
        "Enquire about the " + shortName + " ";
      lastMonday = monday;
    }
    if (!document.hidden)
      clockTimer = setTimeout(refreshShowroom, 60000 - (now.getTime() % 60000));
  }
  refreshShowroom();
  document.addEventListener("visibilitychange", refreshShowroom);
  window.addEventListener("pageshow", refreshShowroom);

  const slides = [...document.querySelectorAll(".slide")];
  const pause = document.querySelector("#pause"),
    bar = document.querySelector(".track i");
  const names = document.querySelector(".slide-name");
  names.replaceChildren(
    ...slides.map((slide, index) => {
      const label = document.createElement("span");
      label.textContent = slide.dataset.title;
      label.classList.toggle("active", index === 0);
      label.setAttribute("aria-hidden", String(index !== 0));
      return label;
    }),
  );
  let current = 0,
    paused = false,
    visible = true,
    revision = 0,
    progress,
    zoom;
  const duration = 7000;
  const calm = () => paused || reduced.matches;
  function sync() {
    const stopped = calm() || document.hidden || !visible;
    document.body.classList.toggle("paused", calm());
    pause.hidden = reduced.matches;
    pause.setAttribute("aria-pressed", String(paused));
    pause.setAttribute("aria-label", paused ? "Resume motion" : "Pause motion");
    for (const animation of [progress, zoom]) {
      if (!animation) continue;
      if (stopped) animation.pause();
      else animation.play();
    }
  }
  function startSlide() {
    progress?.cancel();
    const img = slides[current].querySelector("img");
    img.getAnimations().forEach((a) => a.cancel());
    zoom = img.animate(
      [
        { transform: "translate(0,0) scale(1)" },
        { transform: "translate(-.65%,.28%) scale(1.08)" },
      ],
      { duration, fill: "both", easing: "linear" },
    );
    progress = bar.animate(
      [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }],
      { duration, fill: "both" },
    );
    progress.onfinish = advance;
    sync();
  }
  async function advance() {
    const ticket = ++revision,
      next = (current + 1) % slides.length;
    const img = slides[next].querySelector("img");
    try {
      await img.decode();
    } catch {
      return;
    }
    if (ticket !== revision) return;
    zoom?.pause();
    for (const index of [current, next]) {
      const active = index === next;
      slides[index].classList.toggle("active", active);
      slides[index].setAttribute("aria-hidden", String(!active));
      names.children[index].classList.toggle("active", active);
      names.children[index].setAttribute("aria-hidden", String(!active));
    }
    current = next;
    const number = String(current + 1).padStart(2, "0");
    document.querySelector("#counter").textContent = number;
    document
      .querySelector(".slide-next")
      .setAttribute("aria-label", number + " — 03, next photograph");
    startSlide();
  }
  document.querySelector(".slide-next").addEventListener("click", advance);
  pause.addEventListener("click", () => {
    paused = !paused;
    sync();
    schedulePaint();
  });
  reduced.addEventListener("change", () => {
    if (reduced.matches) enter();
    sync();
    schedulePaint();
  });
  document.addEventListener("visibilitychange", sync);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(document.querySelector(".hero"));
  startSlide();

  document.documentElement.classList.add("motion-ready");
  const ease = "cubic-bezier(.2,.7,.2,1)";
  const reveals = new IntersectionObserver(
    (entries) => {
      let i = 0;
      for (const entry of entries)
        if (entry.isIntersecting) {
          const el = entry.target;
          el.style.setProperty("--stagger", Math.min(i++ * 65, 195) + "ms");
          el.classList.add("seen");
          reveals.unobserve(el);
        }
    },
    { threshold: 0.09, rootMargin: "0px 0px -3% 0px" },
  );
  document.querySelectorAll(".reveal").forEach((el) => reveals.observe(el));
  const numbers = [...document.querySelectorAll("[data-stat]")];
  const writeStats = (fraction) =>
    numbers.forEach((el) => {
      const original = el.dataset.stat;
      el.textContent =
        (parseFloat(original) * fraction).toFixed(
          original.includes(".") ? 1 : 0,
        ) + (original.endsWith("+") ? "+" : "");
    });
  if (!calm()) writeStats(0);
  const stats = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      stats.disconnect();
      const start = performance.now() + (curtain.hidden ? 0 : 875);
      function count(now) {
        const ratio = calm()
          ? 1
          : Math.max(0, Math.min(1, (now - start) / 1250));
        writeStats(1 - (1 - ratio) ** 2);
        if (ratio < 1) requestAnimationFrame(count);
      }
      requestAnimationFrame(count);
    },
    { threshold: 0.45 },
  );
  stats.observe(document.querySelector(".stats"));
  const mast = document.querySelector("#mast"),
    inView = new Set();
  const photos = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) inView.add(e.target);
      else inView.delete(e.target);
    }
    schedulePaint();
  });
  document
    .querySelectorAll(".feature-photo")
    .forEach((el) => photos.observe(el));
  let frame = 0;
  function paint() {
    frame = 0;
    mast.classList.toggle(
      "compact",
      (scrollY || document.querySelector(".page-flow").scrollTop) > 42,
    );
    if (calm()) return;
    const positions = Array.from(inView, (el) => [
      el,
      el.getBoundingClientRect(),
    ]);
    for (const [el, rect] of positions) {
      const ratio =
        (innerHeight / 2 - rect.top - rect.height / 2) /
        (innerHeight / 2 + rect.height / 2);
      el.style.setProperty(
        "--pan",
        (Math.max(-1, Math.min(1, ratio)) * 3.4).toFixed(2) + "%",
      );
    }
  }
  function schedulePaint() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  window.addEventListener("scroll", schedulePaint, {
    passive: true,
    capture: true,
  });
  paint();
  for (const photo of document.querySelectorAll(".car-photo")) {
    photo.addEventListener("pointermove", (event) => {
      if (calm() || !finePointer.matches) return;
      const rect = photo.getBoundingClientRect();
      const position = (event.clientX - rect.left) / rect.width;
      photo.style.setProperty("--focal-x", 35 + position * 30 + "%");
    });
    photo.addEventListener("pointerleave", () =>
      photo.style.removeProperty("--focal-x"),
    );
  }
  const filters = document.querySelector(".filters"),
    cards = [...document.querySelectorAll(".car")];
  filters.hidden = false;
  filters.addEventListener("click", (e) => {
    const active = e.target.closest("[data-filter]");
    if (!active || active.getAttribute("aria-pressed") === "true") return;
    const filter = active.dataset.filter;
    filters
      .querySelectorAll("button")
      .forEach((btn) =>
        btn.setAttribute("aria-pressed", String(btn === active)),
      );
    let shown = 0;
    cards.forEach((card) => {
      card.hidden = filter !== "All" && card.dataset.type !== filter;
      if (!card.hidden) {
        shown++;
        if (!calm())
          card.animate(
            [
              { opacity: 0.12, transform: "scale(.977)" },
              { opacity: 1, transform: "none" },
            ],
            { duration: 240, easing: ease },
          );
      }
    });
    document.querySelector("#filter-status").textContent =
      shown + (shown === 1 ? " vehicle" : " vehicles");
    document.querySelector(".cars").classList.toggle("single", shown === 1);
    for (const card of cards) {
      card.querySelector("img").sizes =
        shown === 1
          ? "(max-width: 740px) 92vw, 58vw"
          : "(max-width: 600px) 92vw, (max-width: 980px) 44vw, 34vw";
    }
  });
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
