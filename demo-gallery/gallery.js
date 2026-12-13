(() => {
  const find = (selector) => document.querySelector(selector);
  const all = (selector) => [...document.querySelectorAll(selector)];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const ease = "cubic-bezier(.22,1,.36,1)";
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
    find(".guide").href = "caliza-" + lang + ".pdf";
    const expand = find(".expand");
    expand.dataset.open = local("Full screen", "Pantalla completa");
    expand.dataset.close = local("Close", "Cerrar");
    expand.setAttribute("aria-label", expand.dataset.open);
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

  const hero = find(".hero");
  let inView = true;
  const sync = () => hero.classList.toggle("away", !inView || document.hidden);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    sync();
  }).observe(hero);
  document.addEventListener("visibilitychange", sync);
  const photographs = new IntersectionObserver((entries) => {
    for (const entry of entries) entry.target.classList.toggle("active", entry.isIntersecting);
  });
  all(".photograph").forEach((el) => photographs.observe(el));

  const works = [
    {
      title: "Umbral",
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
  const catalogue = find("#catalogue"),
    surface = find(".surface");
  const plates = all(".work .art");
  let current, art, scale, x, y, width, height, drag;
  function draw() {
    const bound = (value, length, available) => {
      const limit = Math.max(0, (scale * length - available) / 2);
      return Math.max(-limit, Math.min(limit, value));
    };
    x = bound(x, width, surface.clientWidth);
    y = bound(y, height, surface.clientHeight);
    art.style.transform = "translate(" + x + "px," + y + "px) scale(" + scale + ")";
  }
  function zoom(value, centerX = 0, centerY = 0) {
    const next = Math.max(1, Math.min(3, value));
    x = centerX + ((x - centerX) * next) / scale;
    y = centerY + ((y - centerY) * next) / scale;
    scale = next;
    surface.classList.toggle("zoomed", scale > 1);
    find("#fit").textContent = Math.round(scale * 100) + "%";
    find("#less").disabled = scale === 1;
    find("#more").disabled = scale === 3;
    draw();
  }
  function sizeArt() {
    if (!catalogue.open) return;
    const ratio = works[current].ratio;
    width = Math.min(surface.clientWidth * 0.92, surface.clientHeight * 0.88 * ratio);
    height = width / ratio;
    art.style.width = width + "px";
    draw();
  }
  new ResizeObserver(sizeArt).observe(surface);
  function inspect(index) {
    current = (index + works.length) % works.length;
    const work = works[current];
    find("#work-title").textContent = work.title;
    find("#edition").textContent = " · 2026";
    find("#medium").textContent = local(...work.medium);
    find("#size").textContent = work.size;
    find("#description").textContent = local(...work.description);
    art = plates[current].cloneNode(true);
    // Fetch the original only on inspection. The contact sheet uses smaller images.
    art.firstElementChild.removeAttribute("srcset");
    art.firstElementChild.loading = "eager";
    surface.replaceChildren(art);
    x = y = 0;
    scale = 1;
    drag = null;
    if (!catalogue.open) catalogue.showModal();
    catalogue.scrollTop = 0;
    sizeArt();
    zoom(1);
    if (!reduced.matches) art.animate({ opacity: [0.25, 1] }, { duration: 400, easing: ease });
  }
  all("[data-work]").forEach((button) => (button.onclick = () => inspect(Number(button.dataset.work))));
  find(".previous").onclick = () => inspect(current - 1);
  find(".next").onclick = () => inspect(current + 1);
  find("#more").onclick = () => zoom(scale + 0.5);
  find("#less").onclick = () => zoom(scale - 0.5);
  find("#fit").onclick = () => zoom(1);
  catalogue.onkeydown = (e) => {
    const dx = { ArrowLeft: -1, ArrowRight: 1 }[e.key] || 0;
    const dy = { ArrowUp: -1, ArrowDown: 1 }[e.key] || 0;
    if (e.key === "+" || e.key === "=") zoom(scale + 0.5);
    else if (e.key === "-") zoom(scale - 0.5);
    else if (e.key === "0") zoom(1);
    else if (scale > 1 && (dx || dy)) {
      x -= dx * 64;
      y -= dy * 64;
      draw();
    } else if (dx) inspect(current + dx);
    else return;
    e.preventDefault();
  };
  surface.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    surface.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, left: e.clientX, top: e.clientY, x, y };
  };
  surface.onpointermove = (e) => {
    if (drag?.id !== e.pointerId) return;
    const dx = e.clientX - drag.left,
      dy = e.clientY - drag.top;
    if (Math.hypot(dx, dy) > 5) drag.moved = true;
    if (scale === 1 || !drag.moved) return;
    surface.classList.add("panning");
    x = drag.x + dx;
    y = drag.y + dy;
    draw();
  };
  surface.onpointerup = (e) => {
    if (drag?.id !== e.pointerId) return;
    const dx = e.clientX - drag.left;
    if (!drag.moved) {
      const rect = surface.getBoundingClientRect();
      zoom(
        scale === 1 ? 2 : 1,
        e.clientX - rect.left - rect.width / 2,
        e.clientY - rect.top - rect.height / 2,
      );
    } else if (scale === 1 && Math.abs(dx) > Math.max(55, Math.abs(e.clientY - drag.top))) {
      inspect(current + Math.sign(-dx));
    }
  };
  surface.onlostpointercapture = () => {
    drag = null;
    surface.classList.remove("panning");
  };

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
  find("#plan").onclick = () => {
    const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/New_York" }).format(new Date());
    const dates = [];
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
    const remaining = dates.filter((option) => option.value > today);
    day.replaceChildren(...(remaining.length ? remaining : dates));
    hour.replaceChildren(
      ...Array.from(
        { length: 7 },
        (_, i) =>
          new Option(local(["11 am", "12 pm", "1 pm", "2 pm", "3 pm", "4 pm", "5 pm"][i], 11 + i + ":00")),
      ),
    );
    planner.showModal();
    editVisit();
  };
  form.onsubmit = (event) => {
    event.preventDefault();
    form.hidden = true;
    itinerary.hidden = false;
    const n = Number(find("#people").value);
    find("#itinerary [role]").textContent =
      day.selectedOptions[0].text +
      " · " +
      hour.value +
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
