(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
  const curtain = document.querySelector(".curtain");
  function enter() {
    curtain.hidden = true;
    document.body.classList.add("arrived");
  }
  if (!reduced.matches && !location.hash) {
    curtain.hidden = false;
    curtain.addEventListener("click", enter, { once: true });
    curtain.addEventListener("animationend", (event) => {
      if (event.target === curtain) enter();
    });
    setTimeout(enter, 1150);
  } else enter();

  const slides = Array.from(document.querySelectorAll(".slide"));
  const pause = document.querySelector("#pause");
  const track = document.querySelector(".track i");
  let current = 0,
    progress,
    paused = reduced.matches,
    heroVisible = true;
  const period = 7200;
  function playback() {
    const stop = paused || reduced.matches || document.hidden || !heroVisible;
    document.body.classList.toggle("paused", paused || reduced.matches);
    pause.setAttribute("aria-pressed", String(paused));
    pause.setAttribute("aria-label", paused ? "Resume motion" : "Pause motion");
    pause.hidden = reduced.matches;
    if (!progress) {
      progress = track.animate(
        [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }],
        { duration: period, fill: "both" },
      );
      progress.onfinish = advance;
    }
    if (stop) progress.pause();
    else progress.play();
  }
  function advance() {
    progress?.cancel();
    progress = null;
    slides[current].classList.remove("active");
    slides[current].setAttribute("aria-hidden", "true");
    current = (current + 1) % slides.length;
    const next = slides[current];
    next.classList.add("active");
    next.setAttribute("aria-hidden", "false");
    document.querySelector(".slide-name").textContent = next.dataset.title;
    document.querySelector("#counter").textContent = String(
      current + 1,
    ).padStart(2, "0");
    document
      .querySelector(".slide-next")
      .setAttribute(
        "aria-label",
        String(current + 1).padStart(2, "0") + " — 03, next photograph",
      );
    playback();
  }
  document.querySelector(".slide-next").addEventListener("click", advance);
  pause.addEventListener("click", () => {
    paused = !paused;
    playback();
  });
  reduced.addEventListener("change", () => {
    paused = reduced.matches;
    if (reduced.matches) enter();
    playback();
  });
  document.addEventListener("visibilitychange", playback);
  new IntersectionObserver(([entry]) => {
    heroVisible = entry.isIntersecting;
    playback();
  }).observe(document.querySelector(".hero"));
  playback();

  const ease = "cubic-bezier(.2,.7,.2,1)";
  const reveals = new IntersectionObserver(
    (entries) => {
      let stagger = 0;
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        reveals.unobserve(target);
        if (reduced.matches) continue;
        const delay = Math.min(stagger++ * 45, 135);
        target.animate(
          [
            { opacity: 0, transform: "translateY(16px)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: 460, delay, easing: ease, fill: "backwards" },
        );
        const detail = target.querySelector(".feature-copy");
        if (detail)
          detail.animate(
            [
              {
                transform: target.matches(":nth-of-type(even)")
                  ? "translateX(-18px)"
                  : "translateX(18px)",
              },
              { transform: "none" },
            ],
            { duration: 520, easing: ease },
          );
      }
    },
    { threshold: 0.06 },
  );
  document.querySelectorAll(".reveal").forEach((el) => reveals.observe(el));
  const stats = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    stats.disconnect();
    if (reduced.matches) return;
    const items = Array.from(document.querySelectorAll("[data-stat]"));
    const start = performance.now();
    function count(now) {
      const n = reduced.matches ? 1 : Math.min(1, (now - start) / 850);
      for (const item of items) {
        const label = item.dataset.stat,
          value = parseFloat(label) * (1 - Math.pow(1 - n, 3));
        item.textContent =
          value.toFixed(label.includes(".") ? 1 : 0) +
          (label.endsWith("+") ? "+" : "");
      }
      if (n < 1) requestAnimationFrame(count);
    }
    requestAnimationFrame(count);
  });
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
    mast.classList.toggle("compact", scrollY > 42);
    if (reduced.matches) return;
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
        (Math.max(-1, Math.min(1, ratio)) * 3).toFixed(2) + "%",
      );
    }
  }
  function schedulePaint() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  window.addEventListener("scroll", schedulePaint, { passive: true });
  paint();
  for (const button of document.querySelectorAll(".magnetic")) {
    button.addEventListener("pointermove", (e) => {
      if (reduced.matches || !finePointer.matches) return;
      const box = button.getBoundingClientRect();
      button.style.transform =
        "translate(" +
        ((e.clientX - box.left) / box.width - 0.5) * 5 +
        "px," +
        ((e.clientY - box.top) / box.height - 0.5) * 4 +
        "px)";
    });
    button.addEventListener("pointerleave", () => {
      button.style.transform = "";
    });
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
        if (!reduced.matches)
          card.animate(
            [
              { opacity: 0.15, transform: "translateY(5px)" },
              { opacity: 1, transform: "none" },
            ],
            { duration: 240, easing: ease },
          );
      }
    });
    document.querySelector("#filter-status").textContent =
      shown + (shown === 1 ? " motorcar" : " motorcars") + " shown";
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
      if (!reduced.matches)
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
