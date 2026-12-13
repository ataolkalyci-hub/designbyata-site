(() => {
  const { pick, reduced } = edition;
  const $ = (s) => document.querySelector(s);
  const all = (s) => [...document.querySelectorAll(s)];
  const menu = $("#menu"),
    open = $(".open");
  const plot = $(".plot"),
    vessel = $(".vessel");
  // Match the foam to whichever image the browser chose, even after rotation.
  const air = $(".aerial img");
  function register() {
    air.parentElement.style.setProperty("--photo", 'url("' + air.currentSrc + '")');
  }
  if (air.naturalWidth) register();
  air.addEventListener("load", register);

  const controls = all("[data-route]");
  const sails = all("#current article");
  const route = $("#route"),
    day = $("#day"),
    hour = $("#hour"),
    form = $("#arrange");
  const guests = $("#guests"),
    minus = $("#minus-guest"),
    plus = $("#plus-guest"),
    picnic = $("#basket");
  const follow = $(".follow"),
    warn = $("#warning");
  const initial = new URL(location.href).searchParams.get("sail");
  const lookup = (code) => sails.find((item) => item.id === code);
  const local = () => pick("en-US", "tr-TR", "es-US");
  const cash = (amount) =>
    Number(amount).toLocaleString(local(), {
      style: "currency",
      currency: "USD",
      currencyDisplay: "narrowSymbol",
      maximumFractionDigits: 0,
    });
  const zone = "America/New_York";
  const miamiTime = new Intl.DateTimeFormat("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: zone,
    hourCycle: "h23",
  });
  let timer;
  function clock() {
    clearTimeout(timer);
    if (document.hidden) return;
    const now = miamiTime.format(new Date());
    $("#clock").textContent = now;
    $("#clock").dateTime = now;
    timer = setTimeout(clock, 60000 - (Date.now() % 60000) + 50);
  }
  clock();
  document.addEventListener("visibilitychange", clock);
  open.onclick = () => {
    menu.showModal();
    open.setAttribute("aria-expanded", "true");
  };
  menu.onclose = () => open.setAttribute("aria-expanded", "false");
  for (const link of all("#menu a")) link.onclick = () => menu.close();
  matchMedia("(min-width:901px)").addEventListener("change", (e) => {
    if (e.matches) menu.close();
  });

  // Approximate sunset in minutes on the local Miami clock. NOAA fractional-year
  // equation of time and solar declination. Dates and paths are illustrative.
  function sunset(iso) {
    const noon = new Date(iso + "T12:00:00Z");
    const year = noon.getUTCFullYear();
    const jan = Date.UTC(year, 0, 1, 12);
    const days = (Date.UTC(year + 1, 0, 1, 12) - jan) / 86400000;
    const offset = Number(miamiTime.format(noon).slice(0, 2)) - 12;
    const t = (2 * Math.PI * ((noon.getTime() - jan) / 86400000 + 0.5)) / days;
    const { cos, sin, tan, acos } = Math,
      rad = Math.PI / 180;
    const eq =
      229.18 *
      (0.000075 + 0.001868 * cos(t) - 0.032077 * sin(t) - 0.014615 * cos(2 * t) - 0.040849 * sin(2 * t));
    const dec =
      0.006918 -
      0.399912 * cos(t) +
      0.070257 * sin(t) -
      0.006758 * cos(2 * t) +
      0.000907 * sin(2 * t) -
      0.002697 * cos(3 * t) +
      0.00148 * sin(3 * t);
    const lat = 25.72 * rad;
    const h = acos(cos(90.833 * rad) / (cos(lat) * cos(dec)) - tan(lat) * tan(dec)) / rad;
    return Math.round(720 + 4 * (80.22 + h) - eq + 60 * offset);
  }
  route.value = lookup(initial) ? initial : "cape";
  const cal = previewCalendar({
    day,
    time: hour,
    days: 30,
    notice: 120,
    slots: (_, iso) => {
      if (route.value === "skyline") return [Math.round((sunset(iso) - 90) / 5) * 5];
      if (route.value === "stilts") return [540, 630];
      return [540, 780];
    },
  });

  // The sail leans into the current. For a change of course, blend its
  // position into the new chart instead of jumping across the water.
  let journey,
    onScreen = false;
  function sync() {
    if (!journey) return;
    if (reduced.matches || !onScreen || document.hidden || menu.open) journey.pause();
    else journey.play();
    if (reduced.matches) journey.currentTime = 7200;
  }
  function drawRoute(id) {
    plot.dataset.active = id;
    for (const a of vessel.getAnimations()) if (a.id === "alter-course") a.cancel();
    const before = journey && !reduced.matches && onScreen && getComputedStyle(vessel).transform;
    if (journey) journey.cancel();
    const selected = document.querySelector('[data-course="' + id + '"]');
    const length = selected.getTotalLength();
    const frames = Array.from({ length: 101 }, (_, i) => {
      const xy = selected.getPointAtLength((length * i) / 100);
      return { transform: "translate(" + xy.x + "px," + xy.y + "px)" };
    });
    journey = vessel.animate(frames, { duration: 34000, iterations: Infinity });
    journey.currentTime = 6300;
    sync();
    if (before) {
      // No explicit endpoint; the underlying course keeps advancing.
      const glide = vessel.animate([{ transform: before, offset: 0 }], {
        duration: 970, easing: "cubic-bezier(.22,1,.36,1)"
      });
      glide.id = "alter-course";
    }
  }
  if (window.IntersectionObserver) {
    new IntersectionObserver(([entry]) => {
      onScreen = entry.intersectionRatio >= 0.001;
      sync();
    }, { threshold: 0.001 }).observe(plot);
  } else onScreen = true;
  new MutationObserver(sync).observe(menu, { attributes: true, attributeFilter: ["open"] });
  document.addEventListener("visibilitychange", sync);
  reduced.addEventListener("change", sync);
  edition.prepare($("#current"), () => {
    for (const image of all("#current img")) image.loading = "eager";
  });
  function select(id, replace = true) {
    const active = lookup(id);
    if (!active) return;
    const changed = plot.dataset.active !== id;
    for (const btn of controls) btn.setAttribute("aria-pressed", btn.dataset.route === id);
    for (const item of sails) item.hidden = item !== active;
    if (!journey || changed) drawRoute(id);
    if (changed && !reduced.matches)
      active.animate([{ opacity: 0.4 }, { opacity: 1 }], {
        duration: 460,
        easing: "cubic-bezier(.22,1,.36,1)",
      });
    route.value = id;
    if (replace) {
      const dest = new URL(location.href);
      dest.searchParams.set("sail", id);
      history.replaceState(history.state, "", dest);
    }
    cal.refresh();
    edit(false);
    summarize();
  }
  for (const b of controls) b.onclick = () => select(b.dataset.route);
  route.onchange = () => select(route.value);
  function party(change) {
    guests.value = String(Math.min(6, Math.max(1, Number(guests.value) + change)));
    minus.disabled = guests.value === "1";
    plus.disabled = guests.value === "6";
    summarize();
  }
  minus.onclick = () => party(-1);
  plus.onclick = () => party(1);
  function summarize() {
    const item = lookup(route.value),
      n = Number(guests.value);
    const cost = Number(item.dataset.cost),
      duration = Number(item.dataset.hours);
    const start = Number(hour.value),
      finish = start + duration * 60;
    const word = n === 1 ? pick("guest", "kişi", "pasajero") : pick("guests", "kişi", "pasajeros");
    $("#dest").textContent = item.querySelector("h3").textContent;
    $("#on").textContent = cal.dateLabel(day.value);
    $("#range").textContent = cal.hourLabel(start) + " – " + cal.hourLabel(finish) + " · Miami";
    $("#boat").textContent = [duration + " " + pick("hours", "saat", "horas"), n + " " + word].join(" · ");
    $("#rate").textContent = cash(cost);
    $("#added").textContent = picnic.checked
      ? pick("Picnic for ", "Piknik · ", "Pícnic para ") + n + (edition.lang === "tr" ? " kişi" : "")
      : pick("No picnic", "Piknik yok", "Sin pícnic");
    const extra = picnic.checked ? 32 * n : 0;
    $("#extra").textContent = cash(extra);
    $("#total").textContent = cash(extra + cost);
    $("#local").textContent =
      item.id === "skyline"
        ? pick("Approximate sunset", "Yaklaşık gün batımı", "Puesta de sol aproximada") +
          " · " +
          cal.hourLabel(sunset(day.value))
        : pick(
            "Depart from and return to Coconut Grove, Miami.",
            "Hareket ve dönüş noktası Coconut Grove, Miami.",
            "Salida y regreso en Coconut Grove, Miami.",
          );
    warn.textContent = "";
  }
  form.addEventListener("change", summarize);
  function edit(focus = true) {
    form.hidden = false;
    follow.hidden = true;
    if (focus) {
      cal.refresh();
      summarize();
      route.focus({ preventScroll: true });
      form.scrollIntoView({ block: "start" });
    }
  }
  $("#revise").onclick = () => edit();
  $("#print").onclick = () => window.print();
  form.onsubmit = (e) => {
    e.preventDefault();
    const valid = cal.valid();
    summarize();
    if (!valid) {
      warn.textContent = pick(
        "This departure has passed. Choose a new one.",
        "Bu saati artık seçemezsiniz. Yeni bir saat seçin.",
        "Esa hora ya pasó. Elige otra salida.",
      );
      hour.focus();
      return;
    }
    form.hidden = true;
    follow.hidden = false;
    $("#dest").focus({ preventScroll: true });
    $(".receipt").scrollIntoView({ block: "center" });
  };
  function numbers() {
    for (const el of all("[data-amount]")) el.textContent = cash(el.dataset.amount);
  }
  document.addEventListener("editionlanguage", () => {
    numbers();
    summarize();
  });
  numbers();
  select(route.value, false);
})();
