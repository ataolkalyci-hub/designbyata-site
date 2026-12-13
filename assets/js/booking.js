(() => {
  // All booking state stays in this tab. No form data is stored or transmitted.
  const form = document.querySelector("#demo-form");
  const date = document.querySelector("#date");
  const time = document.querySelector("#time");
  const service = document.querySelector("#service");
  const preference = document.querySelector("#preference");
  const availability = document.querySelector("#availability");
  const another = document.querySelector("#next-date");
  const submit = form.querySelector("[type=submit]");
  const success = document.querySelector("#success");
  const isBarber = form.dataset.kind === "barber";
  const miamiClock = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });

  function clock() {
    const parts = Object.fromEntries(miamiClock.formatToParts().map((part) => [part.type, part.value]));
    return {
      day: parts.year + "-" + parts.month + "-" + parts.day,
      minutes: +parts.hour * 60 + +parts.minute,
    };
  }

  function hours(weekday) {
    if (weekday === 1) return null;
    if (!isBarber) return [17 * 60, [5, 6].includes(weekday) ? 22 * 60 + 30 : 21 * 60 + 30];
    if (weekday === 0) return [10 * 60, 15 * 60];
    return weekday === 6 ? [9 * 60, 18 * 60] : [10 * 60, 19 * 60];
  }

  function refresh() {
    const now = clock();
    date.min = now.day;
    const previous = time.value;
    time.replaceChildren(new Option("Choose a time", ""));
    const valid = date.value && date.value >= now.day && date.validity.valid;
    const range = valid && hours(new Date(date.value + "T12:00:00Z").getUTCDay());
    const duration = service ? Number(service.value) : 90;
    if (range) {
      for (let start = range[0]; start + duration <= range[1]; start += 30) {
        if (date.value === now.day && start <= now.minutes) continue;
        const hour = Math.floor(start / 60);
        const label =
          (hour % 12 || 12) + ":" + String(start % 60).padStart(2, "0") + (hour < 12 ? " am" : " pm");
        time.add(new Option(label, String(start)));
      }
    }
    if ([...time.options].some((option) => option.value === previous)) time.value = previous;
    const hasTimes = time.options.length > 1;
    time.disabled = !hasTimes;
    submit.disabled = !hasTimes;
    another.hidden = hasTimes || !date.value;
    availability.textContent = !date.value
      ? "Choose a date to see available times."
      : hasTimes
        ? ""
        : !valid
          ? "Choose today or a future date."
          : !range
            ? "Closed on Mondays. Please choose another date."
            : "No times left that day. Try another date.";
  }
  function firstAvailableDate(start = clock().day) {
    const candidate = new Date(start + "T12:00:00Z");
    if (!Number.isFinite(candidate.getTime())) return;
    // Work with calendar days in UTC to avoid daylight saving gaps.
    for (let offset = 0; offset < 8; offset++) {
      date.value = candidate.toISOString().slice(0, 10);
      refresh();
      if (!time.disabled) return;
      candidate.setUTCDate(candidate.getUTCDate() + 1);
    }
  }
  another.onclick = () => {
    firstAvailableDate(date.validity.valid && date.value >= clock().day ? date.value : clock().day);
    (time.disabled ? date : time).focus();
  };
  date.addEventListener("input", refresh);
  date.addEventListener("change", refresh);
  window.addEventListener("pageshow", refresh);
  if (service) service.addEventListener("change", refresh);
  firstAvailableDate();

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const selected = time.value;
    refresh();
    if (selected && !time.value) {
      availability.textContent = "That time has passed. Please choose a new time or date.";
      (time.disabled ? date : time).focus();
      return;
    }
    if (!form.reportValidity() || !time.value) return;
    const day = new Date(date.value + "T12:00:00Z").toLocaleDateString("en-US", {
      year: "numeric",
      weekday: "long",
      month: "long",
      day: "numeric",
      timeZone: "UTC",
    });
    const pieces = [day + " at " + time.selectedOptions[0].text + " (Miami time)"];
    if (service) pieces.push(service.selectedOptions[0].text);
    pieces.push(preference.value);
    const menu = form.querySelector("#dinner-note");
    if (menu?.textContent) pieces.push(menu.textContent);
    document.querySelector("#summary").textContent = pieces.join(" · ");
    form.hidden = true;
    success.hidden = false;
    success.focus();
  });
  document.querySelector("#restart").addEventListener("click", () => {
    success.hidden = true;
    form.hidden = false;
    refresh();
    date.focus();
  });

  const viewer = document.querySelector("#lightbox");
  const photos = [...document.querySelectorAll("[data-photo]")];
  const fullPhoto = document.querySelector("#full-photo");
  let currentPhoto = 0;
  function showPhoto(index) {
    currentPhoto = (index + photos.length) % photos.length;
    const source = photos[currentPhoto].querySelector("img");
    fullPhoto.src = source.currentSrc || source.src;
    fullPhoto.alt = source.alt;
    document.querySelector("#position").textContent = currentPhoto + 1 + " of " + photos.length;
  }
  photos.forEach((button, index) =>
    button.addEventListener("click", () => {
      showPhoto(index);
      viewer.showModal();
    }),
  );
  document.querySelector("#prev").addEventListener("click", () => showPhoto(currentPhoto - 1));
  document.querySelector("#next").addEventListener("click", () => showPhoto(currentPhoto + 1));
  viewer.addEventListener("keydown", (event) => {
    if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    showPhoto(currentPhoto + (event.key === "ArrowLeft" ? -1 : 1));
  });
  let touch;
  fullPhoto.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary) return;
    touch = { x: event.clientX, y: event.clientY, id: event.pointerId };
    fullPhoto.setPointerCapture(event.pointerId);
  });
  fullPhoto.addEventListener("pointerup", (event) => {
    if (touch?.id !== event.pointerId) return;
    const dx = event.clientX - touch.x;
    if (Math.abs(dx) > Math.max(42, Math.abs(event.clientY - touch.y)))
      showPhoto(currentPhoto - Math.sign(dx));
    touch = null;
  });
  fullPhoto.addEventListener("pointercancel", () => {
    touch = null;
  });
  viewer.addEventListener("click", (event) => {
    if (event.target !== viewer) return;
    const r = viewer.getBoundingClientRect();
    if (
      event.clientX < r.left ||
      event.clientX > r.right ||
      event.clientY < r.top ||
      event.clientY > r.bottom
    )
      viewer.close();
  });
  for (const close of document.querySelectorAll("[data-close]")) {
    close.addEventListener("click", () => close.closest("dialog").close());
  }

  // Native anchors preserve the destination and let the browser handle history.
  const compactHeader = matchMedia("(max-width: 960px)");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const navToggle = document.querySelector(".menu-toggle");
  const navigation = document.getElementById(navToggle.getAttribute("aria-controls"));
  let menuAnimation;

  function setMenu(open, animate = true) {
    if (menuAnimation) menuAnimation.cancel();
    navToggle.hidden = !compactHeader.matches;
    navToggle.setAttribute("aria-expanded", String(compactHeader.matches && open));
    navigation.inert = compactHeader.matches && !open;
    if (!compactHeader.matches || !animate || reduceMotion.matches) {
      navigation.hidden = navigation.inert;
      return;
    }
    navigation.hidden = false;
    const closed = { opacity: 0, transform: "translateY(-12px)", clipPath: "inset(0 0 22% 0)" };
    const shown = { opacity: 1, transform: "translateY(0)", clipPath: "inset(0)" };
    menuAnimation = navigation.animate(open ? [closed, shown] : [shown, closed], {
      duration: open ? 360 : 300,
      easing: "cubic-bezier(.22,1,.36,1)",
    });
    menuAnimation.onfinish = () => {
      navigation.hidden = navigation.inert;
    };
  }

  document.documentElement.classList.add("motion-ready");
  setMenu(false, false);
  compactHeader.addEventListener("change", () => setMenu(false, false));
  navToggle.addEventListener("click", () => setMenu(navToggle.getAttribute("aria-expanded") === "false"));
  document.addEventListener("pointerdown", (event) => {
    if (navToggle.getAttribute("aria-expanded") === "true" && !event.target.closest("header"))
      setMenu(false);
  });
  document.addEventListener("focusin", (event) => {
    if (navToggle.getAttribute("aria-expanded") === "true" && !event.target.closest("header"))
      setMenu(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && navToggle.getAttribute("aria-expanded") === "true") {
      setMenu(false);
      navToggle.focus({ preventScroll: true });
    }
  });

  document.addEventListener("click", (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (
      !link ||
      event.defaultPrevented ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    if (link.hash === "#booking" && success.hidden === false) {
      success.hidden = true;
      form.hidden = false;
      refresh();
    }
    if (navToggle.getAttribute("aria-expanded") === "true") setMenu(false);
  });
  window.addEventListener("pageshow", () => setMenu(false, false));

  // Animate only newly encountered section headings. Content is visible without observers or JS.
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        if (!reduceMotion.matches) target.classList.add("section-arrival");
      }
    });
    for (const heading of document.querySelectorAll("main section h2")) {
      if (heading.getBoundingClientRect().top >= innerHeight) observer.observe(heading);
    }
  }
  reduceMotion.addEventListener("change", () => {
    if (reduceMotion.matches) {
      setMenu(navToggle.getAttribute("aria-expanded") === "true", false);
    }
  });
})();
