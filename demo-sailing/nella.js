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

  // Work in chart units. Cache the shore-to-shore curves so drawing the
  // plan view and its two wakes never needs to measure the DOM per frame.
  const paths = all("[data-course]");
  const boat = $(".voyage");
  const streams = all(".foam path");
  const memo = new Map();
  const curve = "cubic-bezier(.22,1,.36,1)";
  function trace(path) {
    if (memo.has(path)) return memo.get(path);
    const length = path.getTotalLength();
    const n = Math.ceil(length / 3);
    const points = Array.from({ length: n }, (_, i) => path.getPointAtLength((i * length) / n));
    function sample(s) {
      const at = ((((s / length) % 1) + 1) % 1) * n;
      const j = Math.floor(at);
      const a = points[j % n],
        b = points[(j + 1) % n];
      return { x: a.x + (b.x - a.x) * (at - j), y: a.y + (b.y - a.y) * (at - j) };
    }
    const line = { length, sample };
    memo.set(path, line);
    return line;
  }
  let track,
    distance,
    last,
    frame,
    visible = false;
  function steer() {
    const point = track.sample(distance);
    const bow = track.sample(distance + 13),
      stern = track.sample(distance - 13);
    const angle = (Math.atan2(bow.y - stern.y, bow.x - stern.x) * 180) / Math.PI + 90;
    vessel.setAttribute("transform", "translate(" + point.x + " " + point.y + ") rotate(" + angle + ")");
    if (reduced.matches) return;
    // Drag the wake around the turn. The free ends diverge and disperse
    // while the first pair of crests stays close to the transom.
    const trails = ["", "", ""];
    const count = Math.min(13, Math.floor((distance - 10) / 6));
    for (let i = 0; i <= count; i++) {
      const s = distance - 17 - i * 6,
        p = track.sample(s),
        a = track.sample(s - 6),
        b = track.sample(s + 6);
      const dx = b.x - a.x,
        dy = b.y - a.y;
      const spread =
        (5 + i * 0.94 + Math.sin(i * 1.34 - distance * 0.1) * i * 0.12) / Math.max(1, Math.hypot(dx, dy));
      for (let k = 0; k < 3; k++) {
        const d = k === 0 ? 0 : k === 1 ? -spread : spread;
        if (k === 0 && i > 8) break;
        trails[k] += (i ? "L" : "M") + (p.x + dy * d).toFixed(1) + " " + (p.y - dx * d).toFixed(1);
      }
    }
    streams.forEach((el, k) => el.setAttribute("d", trails[k]));
  }
  function run(now) {
    if (!last || now - last >= 30) {
      if (last) distance += Math.min(now - last, 80) * 0.03;
      last = now;
      steer();
    }
    frame = requestAnimationFrame(run);
  }
  function sync() {
    cancelAnimationFrame(frame);
    last = 0;
    if (!track) return;
    if (reduced.matches) {
      distance = track.length * 0.23;
      steer();
    } else if (visible && !document.hidden && !$("dialog[open]")) frame = requestAnimationFrame(run);
  }
  // Hash navigation can queue both an exit and an entry in the same delivery.
  new IntersectionObserver(
    (entries) => {
      visible = entries.at(-1).intersectionRatio >= 0.001;
      sync();
    },
    { threshold: 0.001 },
  ).observe(plot);
  const cover = new MutationObserver(sync);
  for (const dialog of all("dialog")) cover.observe(dialog, { attributes: true, attributeFilter: ["open"] });
  document.addEventListener("visibilitychange", sync);
  reduced.addEventListener("change", sync);

  function drawRoute(id) {
    const first = !track;
    const next = $("#course-" + id);
    for (const path of paths) path.setAttribute("aria-current", path === next);
    $(".logbook .plotted").setAttribute("href", "#" + next.id);
    const moving = visible && !reduced.matches && !first;
    if (moving) {
      const previous = boat.cloneNode(true);
      previous.classList.replace("voyage", "leaving");
      previous.querySelector(".vessel").removeAttribute("class");
      boat.before(previous);
      const fade = previous.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, easing: curve });
      fade.oncancel = fade.onfinish = () => previous.remove();
    }
    plot.dataset.active = id;
    track = trace(next);
    distance = first ? track.length * 0.22 : 17;
    steer();
    sync();
    if (moving) {
      boat.getAnimations().forEach((anim) => anim.cancel());
      boat.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 780, easing: curve });
      next.animate([{ strokeDashoffset: 24 }, { strokeDashoffset: 0 }], { duration: 970, easing: curve });
    }
  }

  const photos = all("#current img");
  const gallery = $("#current");
  let intent = 0;
  edition.prepare(gallery, () => {
    for (const image of photos) {
      image.loading = "eager";
      image.decode().catch(() => {});
    }
  });
  reduced.addEventListener("change", () => {
    if (!reduced.matches) return;
    for (const el of all(".leaving,.voyage,[data-course],#current figure,#current h3,#current p"))
      el.getAnimations().forEach((a) => a.cancel());
    for (const item of sails) item.classList.remove("departing");
  });
  async function showView(active) {
    const token = ++intent;
    const picture = active.querySelector("img");
    const previous = $("#current [aria-hidden=false]");
    const fault = $(".retry");
    fault.textContent = "";
    gallery.removeAttribute("aria-busy");
    if (previous === active && !active.classList.contains("missing")) return;
    picture.loading = "eager";
    gallery.setAttribute("aria-busy", "true");
    await picture.decode().catch(() => {});
    if (token !== intent) return;
    if (!picture.naturalWidth && picture.srcset) {
      const other = picture.srcset
        .split(",")
        .map((s) => s.trim().split(" ")[0])
        .find((src) => !picture.currentSrc.endsWith(src));
      if (other) {
        picture.removeAttribute("srcset");
        picture.src = other;
        await picture.decode().catch(() => {});
      }
    }
    if (token !== intent) return;
    gallery.removeAttribute("aria-busy");
    active.classList.toggle("missing", !picture.naturalWidth);
    if (!picture.naturalWidth) {
      fault.textContent = pick(
        "Select the route again to reload the view.",
        "Manzarayı tekrar yüklemek için rotayı yeniden seçin.",
        "Elige la ruta otra vez para volver a cargar la vista.",
      );
      picture.src = picture.src;
    }
    const animate = !reduced.matches && previous && picture.naturalWidth;
    for (const item of sails) {
      item.setAttribute("aria-hidden", item !== active);
      item.inert = item !== active;
      item.classList.toggle("departing", !!animate && item === previous);
      for (const el of item.querySelectorAll("figure,h3,p")) el.getAnimations().forEach((m) => m.cancel());
    }
    if (animate) {
      const dissolve = active
        .querySelector("figure")
        .animate([{ opacity: 0 }, { opacity: 1 }], { duration: 970, easing: "cubic-bezier(.37,0,.63,1)" });
      dissolve.onfinish = () => previous.classList.remove("departing");
      for (const [i, el] of [...active.querySelectorAll("h3,p")].entries())
        el.animate(
          [
            { opacity: 0, transform: "translateY(10px)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: 830, delay: i * 65, easing: curve, fill: "backwards" },
        );
    }
  }
  function select(id, replace = true) {
    const active = lookup(id);
    if (!active) return;
    const changed = !track || plot.dataset.active !== id;
    for (const btn of controls) btn.setAttribute("aria-pressed", btn.dataset.route === id);
    if (changed) drawRoute(id);
    showView(active);
    route.value = id;
    if (replace) {
      const dest = new URL(location.href);
      dest.searchParams.set("sail", id);
      history.replaceState(history.state, "", dest);
    }
    if (!changed) return;
    cal.refresh();
    edit(false);
    summarize();
  }
  for (const b of controls) {
    b.onclick = () => select(b.dataset.route);
    b.onkeydown = (e) => {
      if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(e.key)) return;
      e.preventDefault();
      const group = controls.filter((el) => el.parentElement === b.parentElement);
      let n = group.indexOf(b) + (e.key === "ArrowRight" ? 1 : -1);
      if (e.key === "Home") n = 0;
      if (e.key === "End") n = group.length - 1;
      const next = group[(n + group.length) % group.length];
      next.focus({ preventScroll: true });
      next.click();
    };
  }
  let start;
  gallery.ontouchstart = (e) => (start = e.touches.length === 1 ? e.touches[0] : null);
  gallery.ontouchcancel = () => (start = null);
  gallery.ontouchend = (e) => {
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.clientX,
      dy = e.changedTouches[0].clientY - start.clientY;
    start = null;
    if (Math.abs(dx) > Math.max(40, Math.abs(dy) * 1.45)) {
      const index = sails.indexOf(lookup(route.value));
      select(sails[(index + (dx < 0 ? 1 : -1) + sails.length) % sails.length].id);
    }
  };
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
      $("#plan").scrollIntoView({ block: "start" });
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
