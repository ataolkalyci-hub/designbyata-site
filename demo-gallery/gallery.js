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

  const watch = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) entry.target.classList.toggle("active", entry.intersectionRatio >= 0.001);
    },
    { threshold: 0.001 },
  );
  all(".opening,.photograph,.work,.note").forEach((el) => watch.observe(el));
  const present = () => document.documentElement.classList.toggle("away", document.hidden);
  document.addEventListener("visibilitychange", present);
  present();

  const arrive = new IntersectionObserver(
    (entries) => {
      for (const item of entries) {
        if (!item.isIntersecting) continue;
        arrive.unobserve(item.target);
        if (reduced.matches) continue;
        const entry = item.target.animate(
          [
            { opacity: 0.26, transform: "translateY(14px)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: 1080, easing: "cubic-bezier(.22,1,.36,1)" },
        );
        const finish = () => entry.finish();
        reduced.addEventListener("change", finish);
        entry.onfinish = () => reduced.removeEventListener("change", finish);
      }
    },
    { threshold: 0.12 },
  );
  all("#works h2,.note,.essay").forEach((el) => arrive.observe(el));

  const works = [
    {
      title: "Umbral",
      detail: [0.81, 0.24],
      crop: [0.67, 0.212],
      gesture: [0.68, 0.195],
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
      crop: [0.73, 0.732],
      gesture: [0.424, 0.565],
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
      crop: [0.6, 0.306],
      gesture: [0.326, 0.536],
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
  const stops = all("[data-angle]");
  const catalogue = find("#catalogue");
  const brush = find("#brush");
  const motion = window.calizaTransitions(catalogue, reduced);
  const look = find(".look"),
    panorama = find(".surround img");
  let current,
    chosen,
    origin,
    closing = false,
    intent = 0;
  const showArt = window.artworkViewer(
    catalogue,
    (delta) => inspect(chosen + delta),
    () => local("Reset zoom", "Restablecer zoom"),
  );
  function smallPlate(plate) {
    const art = plate.cloneNode(true);
    art.setAttribute("aria-hidden", "true");
    const img = art.firstElementChild;
    img.sizes = "80px";
    img.alt = "";
    delete img.dataset.alt;
    return art;
  }
  const next = find(".next");
  const miniatures = plates.map((plate, i) => {
    stops[i].prepend(smallPlate(plate));
    const button = document.createElement("button");
    button.className = "miniature";
    button.setAttribute("aria-label", works[i].title);
    button.append(smallPlate(plate));
    button.onclick = () => inspect(i);
    next.before(button);
    return button;
  });

  // The two strips are periodic. Use the copy nearest the current line of
  // sight, measuring the actual rendered photograph even while it is drifting.
  function position(i) {
    if (origin?.closest(".readings")) {
      const sample = all(".readings .sample")[i];
      return { box: sample.firstElementChild.getBoundingClientRect(), edge: sample.getBoundingClientRect() };
    }
    if (origin?.classList.contains("work")) return { box: plates[i].getBoundingClientRect() };
    if (origin !== look || !find(".portal").hidden) return;
    const wall = panorama.getBoundingClientRect(),
      view = look.getBoundingClientRect();
    if (!wall.width) return;
    const [l, r, t, b] = works[i].bounds;
    const turn = Math.round((view.left + view.width / 2 - wall.left) / wall.width - (l + r) / 2);
    return {
      box: new DOMRect(
        wall.left + (turn + l) * wall.width,
        wall.top + t * wall.height,
        (r - l) * wall.width,
        (b - t) * wall.height,
      ),
    };
  }

  function swatch(area, art, point) {
    area.style.setProperty("--crop-x", -100 * point[0] + "%");
    area.style.setProperty("--crop-y", -100 * point[1] + "%");
    area.replaceChildren(art);
  }
  all(".readings button").forEach((button, i) => {
    const sample = document.createElement("span");
    sample.className = "sample";
    sample.setAttribute("aria-hidden", "true");
    const art = smallPlate(plates[i]);
    art.firstElementChild.sizes = "480px";
    swatch(sample, art, works[i].gesture);
    button.prepend(sample);
    button.setAttribute("aria-haspopup", "dialog");
    button.onclick = () => inspect(i, button);
  });

  function artworkLabel(work, art) {
    find("#work-title").textContent = work.title;
    find("#medium").textContent = local(...work.medium);
    find("#size").textContent = work.size;
    find("#description").textContent = local(...work.description);
    const label = local(...work.detailName);
    find(".material").textContent = label;
    swatch(find("#brush .sample"), art.cloneNode(true), work.crop);
    detailState(false);
    miniatures.forEach((b, i) => b.setAttribute("aria-pressed", i === current));
  }
  function detailState(active) {
    brush.setAttribute("aria-pressed", active);
    const label = active
      ? local("Whole work", "Obra completa")
      : local("Enlarge detail", "Ampliar detalle") + " · " + local(...works[current].detailName);
    brush.setAttribute("aria-label", label);
  }

  // Present the decoded contact print immediately. Trade it for the larger
  // source in place, without disturbing a close look or a pinch in progress.
  async function inspect(index, source) {
    if (closing) return;
    find(".print-error")?.remove();
    const i = (index + works.length) % works.length;
    chosen = i;
    const first = !catalogue.open;
    if (!first && i === current) {
      ++intent;
      find("#fit").click();
      return;
    }
    const key = ++intent;
    const art = plates[i].cloneNode(true);
    const img = art.firstElementChild;
    const original = img.src;
    img.removeAttribute("srcset");
    img.removeAttribute("sizes");
    const plate = plates[i].firstElementChild;
    const preview = plate.srcset.split(" ")[0];
    img.src = plate.currentSrc || preview;
    img.loading = "eager";
    try {
      await img.decode();
    } catch {
      img.src = img.src === original ? preview : original;
      try {
        await img.decode();
      } catch {
        if (key === intent) {
          chosen = current;
          const note = document.createElement("p");
          note.className = "print-error";
          note.setAttribute("role", "status");
          note.textContent = local(
            "Couldn’t load the painting. Select it to try again.",
            "No se pudo cargar la obra. Selecciónala para volver a intentarlo.",
          );
          (catalogue.open ? catalogue : find("dialog.full[open]") || document.body).append(note);
          setTimeout(() => note.remove(), 4500);
        }
        return;
      }
    }
    if (key !== intent) return;
    motion.finish();
    const previous = first ? null : motion.snapshot();
    const direction = (i - current + works.length) % works.length === 1 ? 1 : -1;
    if (first) origin = source;
    const box = first && position(i);
    current = i;
    const work = works[i];
    artworkLabel(work, art);
    showArt(art, work.ratio);
    art.getAnimations().forEach((a) => a.cancel());
    if (first) {
      if (box?.edge) {
        art.style.transition = "none";
        showArt.detail(...work.gesture, 2.75);
      }
      motion.passage(box, false);
      art.style.transition = "";
    } else motion.sweep(previous, i, direction);
    // A canvas can also be picked at the edge of a free panorama. Bring it
    // to the centre behind the page so it is still there on the return.
    if (origin === look && i !== destination && (!first || stops[i].getAttribute("aria-pressed") !== "true"))
      stops[i].click();
    if (img.src !== original) {
      const high = img.cloneNode();
      high.src = original;
      high
        .decode()
        .then(() => {
          if (!catalogue.open || art !== find(".surface>.art")) return;
          img.replaceWith(high);
          find("#brush .sample .art").replaceChildren(high.cloneNode());
        })
        .catch(() => {}); // the smaller print stays usable offline
    }
  }
  function leave() {
    if (closing || !catalogue.open) return;
    ++intent;
    closing = true;
    motion.finish();
    motion.passage(position(current), true, () => {
      catalogue.close();
      closing = false;
    });
  }
  find("#catalogue .close").onclick = leave;
  catalogue.oncancel = (e) => {
    e.preventDefault();
    leave();
  };
  const manual = () => {
    if (!catalogue.open || closing) return;
    motion.finish();
    detailState(false);
  };
  catalogue.addEventListener(
    "pointerdown",
    (event) => {
      if (event.target.closest(".surface,.zoom")) manual();
    },
    true,
  );
  catalogue.addEventListener(
    "keydown",
    (event) => {
      if (["0", "-", "+", "="].includes(event.key) || event.key.startsWith("Arrow")) manual();
    },
    true,
  );
  find(".zoom").addEventListener("click", manual, true);
  brush.onclick = () => {
    if (closing) return;
    motion.finish();
    if (brush.getAttribute("aria-pressed") === "true") find("#fit").click();
    else {
      showArt.detail(...works[current].detail);
      detailState(true);
    }
  };
  all("[data-work]").forEach((button) => (button.onclick = () => inspect(Number(button.dataset.work), button)));

  // Record the visitor's destination, independently of the moving camera.
  // A drag, a keyboard turn or a replay hands control back to the free view.
  let destination;
  stops.forEach((stop, i) => stop.addEventListener("click", () => (destination = i)));
  const release = () => (destination = undefined);
  look.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !find(".room-guide").hidden) {
      e.preventDefault();
      find("#inspect").click();
    } else if (["Home", "ArrowLeft", "ArrowRight"].includes(e.key)) release();
  });
  look.addEventListener("pointerdown", release);
  find(".again").addEventListener("click", release);
  const angles = stops.map((button) => Number(button.dataset.angle));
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
    if (index >= 0) inspect(index, look);
  });
  find("#inspect").onclick = () => {
    const rect = look.getBoundingClientRect();
    const u = fraction(rect.left + rect.width / 2, panorama.getBoundingClientRect());
    const distances = angles.map((a) => Math.abs(u - a - Math.round(u - a)));
    inspect(destination ?? distances.indexOf(Math.min(...distances)), look);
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
    if (!archived && (day.value < time.date || (time.date === day.value && Number(hour.value) <= time.hour))) {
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
  find("#planner .close").onclick = () => planner.close();
  planner.onclick = (e) => {
    if (e.target === planner) planner.close();
  };
})();
