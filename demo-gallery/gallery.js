(() => {
  const find = (selector) => document.querySelector(selector);
  const all = (selector) => [...document.querySelectorAll(selector)];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const menu = find("#menu"),
    nav = find("#navigation");
  const url = new URL(location.href);
  let spanish = false;
  const local = (en, es) => (spanish ? es : en);

  const translations = ["es", "label", "alt"].flatMap((key) =>
    all("[data-" + key + "]").map((node) => {
      const attribute = { label: "aria-label", alt: "alt" }[key];
      const english = attribute ? node.getAttribute(attribute) : node.textContent;
      return () => {
        const value = local(english, node.dataset[key]);
        if (attribute) node.setAttribute(attribute, value);
        else node.textContent = value;
      };
    }),
  );
  function language(es) {
    spanish = es;
    const lang = local("en", "es");
    document.documentElement.lang = lang;
    document.title =
      "Caliza Gallery Miami — " + local("The Shape of Heat by ", "La forma del calor de ") + "Lucía Serrat";
    translations.forEach((update) => update());
    all("[data-language]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.language === lang));
    const expand = find(".expand");
    expand.dataset.open = local("Full screen", "Pantalla completa");
    expand.dataset.close = local("Close", "Cerrar");
    expand.setAttribute("aria-label", expand.dataset.open);
    find(".guide").setAttribute("href", "caliza-" + lang + ".pdf");
  }
  language(url.searchParams.get("lang") === "es");
  all("[data-language]").forEach(
    (b) =>
      (b.onclick = () => {
        language(b.dataset.language === "es");
        if (spanish) url.searchParams.set("lang", "es");
        else url.searchParams.delete("lang");
        url.hash = location.hash;
        history.replaceState(history.state, "", url);
      }),
  );

  function setMenu(open) {
    menu.setAttribute("aria-expanded", open);
    nav.classList.toggle("open", open);
  }
  menu.onclick = () => setMenu(!nav.classList.contains("open"));
  document.addEventListener("click", (e) => {
    if (!menu.contains(e.target)) setMenu(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav.classList.contains("open")) {
      setMenu(false);
      menu.focus();
    }
    if (e.key === "Tab" && !e.shiftKey && e.target === menu && nav.classList.contains("open")) {
      e.preventDefault();
      nav.firstElementChild.focus();
    }
  });
  find("header").addEventListener("focusout", (e) => {
    if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setMenu(false);
  });
  window.addEventListener("resize", () => {
    if (!menu.offsetWidth) setMenu(false);
  });

  const sections = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const hash = "#" + entry.target.id;
        for (const link of all("nav a")) {
          if (link.hash === hash) link.setAttribute("aria-current", "location");
          else link.removeAttribute("aria-current");
        }
      }
    },
    { rootMargin: "-31% 0px -64%" },
  );
  all("main section").forEach((section) => sections.observe(section));

  const watch = new IntersectionObserver((entries) => {
    for (const entry of entries)
      entry.target.classList.toggle("active", entry.intersectionRatio >= 0.001);
  }, { threshold: 0.001 });
  all(".opening,.photograph,.work").forEach((el) => watch.observe(el));
  const present = () => document.documentElement.classList.toggle("away", document.hidden);
  document.addEventListener("visibilitychange", present);
  present();

  const arrive = new IntersectionObserver((entries) => {
    for (const item of entries) {
      if (!item.isIntersecting) continue;
      arrive.unobserve(item.target);
      if (reduced.matches) continue;
      const entry = item.target.animate([{opacity: .26, transform:"translateY(14px)"}, {opacity:1, transform:"none"}],
        { duration: 1080, easing:"cubic-bezier(.22,1,.36,1)" });
      const finish = () => entry.finish();
      reduced.addEventListener("change",finish);
      entry.onfinish = () => reduced.removeEventListener("change",finish);
    }
  }, {threshold:.12});
  all("#works h2,.note,.essay").forEach(el=>arrive.observe(el));

  const works = [
    {
      title: "Umbral",
      detail: [0.81, 0.29],
      detailName: ["Dry brush", "Pincel seco"],
      size: "200 × 143 cm",
      ratio: 5 / 7,
      bounds: [0.177, 0.278, 0.269, 0.694],
      medium: ["Charcoal and acrylic on raw linen", "Carbón y acrílico sobre lino crudo"],
      description: [
        "Look at the frayed ends of the upper arc. As the brush runs dry, each bristle leaves a separate line on the linen.",
        "Mira los extremos del arco superior. A medida que se seca la brocha, cada cerda deja su propia línea sobre el lino.",
      ],
    },
    {
      title: "Mediodía",
      detail: [0.81, 0.79],
      detailName: ["Raw linen", "Lino crudo"],
      size: "200 × 400 cm",
      ratio: 2,
      bounds: [0.358, 0.641, 0.263, 0.694],
      medium: ["Oil and pigment on linen", "Óleo y pigmento sobre lino"],
      description: [
        "At the lower right, Serrat leaves a wedge of bare linen. Its colour changes with the light coming through the tall windows.",
        "En la esquina inferior derecha Serrat deja una cuña de lino al descubierto. Su color cambia con la luz que entra por los ventanales.",
      ],
    },
    {
      title: "Marea",
      detail: [0.75, 0.29],
      detailName: ["Indigo", "Índigo"],
      size: "200 × 143 cm",
      ratio: 5 / 7,
      bounds: [0.708, 0.807, 0.269, 0.694],
      medium: ["Oil on linen", "Óleo sobre lino"],
      description: [
        "A pale stroke picks up wet indigo on its way across the canvas. Follow the thin blue threads that run through its crest.",
        "Un trazo claro recoge el índigo húmedo al cruzar la tela. Sigue los finos hilos azules que recorren la cresta de la curva.",
      ],
    },
  ];
  const plates = all(".work .art");
  let current;
  const showArt = window.artworkViewer(
    find("#catalogue"),
    (delta) => inspect(current + delta),
    () => local("Reset zoom", "Restablecer zoom"),
  );
  function inspect(index) {
    current = (index + works.length) % works.length;
    const work = works[current];
    find("#work-title").textContent = work.title;
    find("#edition").textContent = " · 2026";
    find("#medium").textContent = local(...work.medium);
    find("#size").textContent = work.size;
    find("#description").textContent = local(...work.description);
    const label = local(...work.detailName);
    find("#brush span").textContent = label;
    find("#brush").setAttribute("aria-label",local("Enlarge detail","Ampliar detalle") + " · " + label);
    const art = plates[current].cloneNode(true);
    // Fetch the original only on inspection. The contact sheet uses smaller images.
    art.firstElementChild.removeAttribute("srcset");
    art.firstElementChild.loading = "eager";
    showArt(art, work.ratio);
  }
  find("#brush").onclick = () => showArt.detail(...works[current].detail);
  all("[data-work]").forEach((button) => (button.onclick = () => inspect(Number(button.dataset.work))));

  // Resolve the artwork against either copy of the wrapping panorama, even mid-turn.
  const look = find(".look"),
    panorama = find(".surround img");
  const angles = all("[data-angle]").map((button) => Number(button.dataset.angle));
  function fraction(clientX, rect) {
    const value = (clientX - rect.left) / rect.width;
    return value - Math.floor(value);
  }
  function hit(e) {
    if (!find(".portal").hidden || !look.hasAttribute("tabindex")) return -1;
    const rect = panorama.getBoundingClientRect();
    const u = fraction(e.clientX, rect),
      v = (e.clientY - rect.top) / rect.height;
    return works.findIndex(
      ({ bounds: [left, right, top, bottom] }) => u >= left && u <= right && v >= top && v <= bottom,
    );
  }
  let tap;
  look.addEventListener("pointerdown", (e) => {
    if (e.isPrimary && !e.button) tap = e;
  });
  look.addEventListener("pointermove", (e) => {
    if (!e.isPrimary) return;
    if (tap && Math.hypot(e.clientX - tap.clientX, e.clientY - tap.clientY) > 5) tap = null;
    if (!e.buttons && e.pointerType === "mouse") look.classList.toggle("is-art", hit(e) >= 0);
  });
  look.addEventListener("pointercancel", () => {
    tap = null;
  });
  look.addEventListener("pointerup", (e) => {
    if (e.pointerId !== tap?.pointerId) return;
    tap = null;
    const index = hit(e);
    if (index >= 0) inspect(index);
  });
  find("#inspect").onclick = () => {
    const rect = look.getBoundingClientRect();
    const u = fraction(rect.left + rect.width / 2, panorama.getBoundingClientRect());
    const distances = angles.map((a) => Math.abs(u - a - Math.round(u - a)));
    inspect(distances.indexOf(Math.min(...distances)));
  };

  // Sample visits stay entirely in this tab. Only include open days in the show.
  const planner = find("#planner"),
    form = find("#planner form"),
    itinerary = find("#itinerary");
  const day = find("#day"),
    hour = find("#hour");
  function editVisit() {
    form.hidden = false;
    itinerary.hidden = true;
    day.focus();
  }
  const galleryClock = new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
    timeZone: "America/New_York",
  });
  const clock = () => {
    const p = Object.fromEntries(galleryClock.formatToParts().map((part) => [part.type, part.value]));
    return { date: p.year + "-" + p.month + "-" + p.day, hour: Number(p.hour) };
  };
  const note = find("#planner-note");
  // The exhibition is finite. Once closed, label the planner as an archive.
  let archived = false;
  function populateHours() {
    const time = clock();
    const hours = [];
    for (let h = 11; h <= 17; h++) {
      if (!archived && day.value === time.date && h <= time.hour) continue;
      const label = (h > 12 ? h - 12 : h) + (h >= 12 ? " pm" : " am");
      hours.push(new Option(local(label, h + ":00"), String(h)));
    }
    hour.replaceChildren(...hours);
  }
  day.addEventListener("change", populateHours);
  function populateCalendar() {
    const time = clock(),
      dates = [];
    const label = new Intl.DateTimeFormat(local("en-US", "es-US"), {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    });
    for (let d = Date.UTC(2026, 11, 3); d <= Date.UTC(2027, 1, 20); d += 86400000) {
      const date = new Date(d),
        iso = date.toISOString().slice(0, 10);
      if (date.getUTCDay() < 2 || ["2026-12-25", "2027-01-01"].includes(iso)) continue;
      dates.push(new Option(label.format(date), iso));
    }
    const remaining = dates.filter((o) => o.value > time.date || (o.value === time.date && time.hour < 17));
    archived = !remaining.length;
    note.textContent = archived
      ? local(
          "This exhibition has closed. The original dates are shown for reference.",
          "Esta exposición ha terminado. Las fechas originales se muestran como referencia.",
        )
      : "";
    day.replaceChildren(...(archived ? dates : remaining));
    populateHours();
  }
  find("#plan").onclick = () => {
    populateCalendar();
    planner.showModal();
    editVisit();
  };
  form.onsubmit = (event) => {
    event.preventDefault();
    const time = clock();
    if (
      !archived &&
      (day.value < time.date || (time.date === day.value && Number(hour.value) <= time.hour))
    ) {
      populateCalendar();
      if (!archived)
        note.textContent = local(
          "That time has passed. Choose a new time.",
          "Esa hora ya pasó. Elige una nueva hora.",
        );
      day.focus();
      return;
    }
    form.hidden = true;
    itinerary.hidden = false;
    const n = Number(find("#people").value);
    find("#itinerary [role]").textContent =
      day.selectedOptions[0].text +
      " · " +
      hour.selectedOptions[0].text +
      "\n" +
      n +
      local(n === 1 ? " guest" : " guests", n === 1 ? " visitante" : " visitantes") +
      " · Little River, Miami";
    find("#itinerary button").focus();
  };
  find("#itinerary button").onclick = editVisit;
  all("dialog .close").forEach((b) => (b.onclick = () => b.closest("dialog").close()));
  planner.onclick = (e) => {
    if (e.target === planner) planner.close();
  };
})();
