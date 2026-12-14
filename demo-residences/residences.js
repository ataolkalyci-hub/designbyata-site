(() => {
  const { pick, reduced } = edition;
  const $ = (s) => document.querySelector(s);
  const all = (s) => [...document.querySelectorAll(s)];
  // The foreground palm uses the very same responsive crop as the coast.
  const palms = $(".coast img");
  function registerPalm() {
    if (palms.naturalWidth) $(".coast").style.setProperty("--palms", 'url("' + palms.currentSrc + '")');
  }
  palms.addEventListener("load", registerPalm);
  registerPalm();

  const homes = {
    "2A": { level: 2, plan: "a", price: 2850000 },
    "2B": { level: 2, plan: "b", price: 3450000 },
    "3A": { level: 3, plan: "a", price: 3025000 },
    "3B": { level: 3, plan: "b", price: 3675000 },
    "4A": { level: 4, plan: "a", price: 3250000 },
    "4B": { level: 4, plan: "b", price: 3950000 },
    PH: { level: 5, plan: "ph", price: 7600000 },
  };
  // All seven fictional units use these three illustrative layouts. Values in square feet.
  const layouts = {
    a: { rooms: 2, baths: 2, inside: 1820, outside: 344 },
    b: { rooms: 3, baths: 2.5, inside: 2230, outside: 398 },
    ph: { rooms: 4, baths: 4, inside: 3760, outside: 1120 },
  };
  const ids = Object.keys(homes);
  const urlHome = new URL(location.href).searchParams.get("home");
  let active = ids.includes(urlHome) ? urlHome : "3A";
  let metric = edition.lang === "tr";
  let fixedUnits = false;
  const menu = $("#menu"),
    toggle = $(".menu"),
    studio = $("#studio"),
    plan = $("#floor-plan"),
    comparison = $("#comparison");
  const select = $("#residence"),
    form = $("#viewing"),
    receipt = $(".receipt"),
    day = $("#day"),
    time = $("#hour"),
    type = $("#visit-type"),
    error = $("#time-error");
  const left = $("#left-home"),
    right = $("#right-home");
  const calendar = window.previewCalendar({
    day,
    time,
    days: 21,
    slots: (weekday) => (weekday === 0 ? [] : weekday === 6 ? [600, 720, 840] : [600, 690, 840, 960, 1050]),
  });
  const language = () => pick("en-US", "tr-TR", "es-US");
  const number = (n) => n.toLocaleString(language());
  const price = (n) =>
    n.toLocaleString(language(), {
      style: "currency",
      currency: "USD",
      currencyDisplay: "narrowSymbol",
      maximumFractionDigits: 0,
    });
  const area = (n) => number(metric ? Math.round(n * 0.09290304) : n) + (metric ? " m²" : " ft²");
  const level = (n) => pick("Level " + n, n + ". kat", "Planta " + n);
  const homeName = (id) =>
    id === "PH"
      ? pick("Penthouse", "Çatı katı", "Ático")
      : pick("Residence " + id, id + " dairesi", "Residencia " + id);
  function record(id) {
    const home = homes[id];
    return { ...home, ...layouts[home.plan] };
  }
  function describe(id) {
    const h = record(id);
    if (h.plan === "ph")
      return pick(
        "The full top floor, with a shaded terrace under the pergola.",
        "En üst katın tamamı ve ahşap pergolalı bir teras.",
        "La planta superior completa, con terraza bajo la pérgola.",
      );
    const view = {
      2: pick(
        "A terrace tucked among the palms, one floor above the pool.",
        "Havuzun bir kat üstünde, palmiyelerle çevrili bir teras.",
        "Una terraza entre palmeras, un piso por encima de la piscina.",
      ),
      3: pick(
        "A bay view just above the tree canopy.",
        "Ağaçların hemen üzerinden körfez manzarası.",
        "Vistas a la bahía justo sobre las copas de los árboles.",
      ),
      4: pick(
        "Open water on the horizon from the living room and terrace.",
        "Salondan ve terastan ufka uzanan açık deniz manzarası.",
        "El horizonte de la bahía desde la sala y la terraza.",
      ),
    };
    return view[h.level];
  }
  // One movable patch of light. The parent matches the source photograph,
  // independently of how much of the two wings can fit on a narrow display.
  const light = $(".sunroom");
  const study = $("#study");
  function lightHome(h) {
    const button = $('.floor [aria-pressed="true"]');
    const center = parseFloat(button.parentElement.style.getPropertyValue("--line"));
    light.style.setProperty("--level", (center / 12.9 - 0.5) * 100 + "%");
    light.style.setProperty("--east", h.plan === "b" ? "135.3%" : h.plan === "a" ? "18.2%" : "27%");
    light.style.setProperty("--span", h.plan === "ph" ? 2.02 : 1);
    study.style.setProperty("--offset", h.plan === "a" ? "12px" : "-12px");
    study.dataset.layout = h.plan;
  }

  function arrows(keys, elevation = false) {
    keys.forEach((button, i) => {
      button.onkeydown = (event) => {
        const { key } = event;
        if (!["Home", "End", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(key)) return;
        event.preventDefault();
        const step = key === "ArrowUp" || key === "ArrowLeft" ? -1 : 1;
        let next = keys[i + step];
        if (key === "Home") next = keys[0];
        else if (key === "End") next = keys.at(-1);
        else if (elevation) {
          // Stay in the same wing when moving between floors. PH spans both.
          if (key === "ArrowUp" || key === "ArrowDown") {
            const floors = all(".floor");
            const row = button.closest(".floor");
            const floor = floors[floors.indexOf(row) + step];
            next = floor?.children[[...row.children].indexOf(button)] || floor?.firstElementChild;
          } else if (next?.parentElement !== button.parentElement) return;
        }
        if (!next || next === button) return;
        next.focus();
        next.click();
      };
    });
  }

  function render() {
    const h = record(active);
    for (const b of all("[data-home]")) {
      const id = b.dataset.home;
      b.setAttribute("aria-pressed", String(id === active));
      b.setAttribute(
        "aria-label",
        id + " · " + level(homes[id].level) + " · " + (id === "PH" ? homeName(id) : price(homes[id].price)),
      );
    }
    for (const b of all("[data-scale]"))
      b.setAttribute("aria-pressed", String(metric === (b.dataset.scale === "m")));
    lightHome(h);
    $("#wing").textContent = level(h.level) + (active === "PH" ? " · PH" : "");
    $("#home-title").textContent = homeName(active);
    $("#aspect").textContent = describe(active);
    $("#rooms").textContent = h.rooms;
    $("#baths").textContent = number(h.baths);
    $("#inside").textContent = area(h.inside);
    $("#outside").textContent = area(h.outside);
    $("#price").textContent = price(h.price);
    if (studio.open) renderModal();
  }
  function setHome(id) {
    if (!ids.includes(id)) return;
    const changed = active !== id;
    active = id;
    select.value = id;
    const url = new URL(location.href);
    url.searchParams.set("home", id);
    history.replaceState(history.state, "", url);
    if (changed) {
      if (!receipt.hidden) edit(false);
      render();
      if (!reduced.matches) {
        const copy = $("#home-title");
        copy.getAnimations().forEach((a) => a.cancel());
        copy.animate(
          [
            { opacity: 0.36, transform: "translateY(6px)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: 520, easing: "cubic-bezier(.22,1,.36,1)" },
        );
      }
    }
  }
  for (const b of all("[data-scale]"))
    b.onclick = () => {
      fixedUnits = true;
      metric = b.dataset.scale === "m";
      render();
    };
  for (const b of all("[data-home]")) b.onclick = () => setHome(b.dataset.home);
  arrows(all("[data-home]"), true);
  $("#study").onclick = () => $("#plan").click();
  select.onchange = () => setHome(select.value);
  function list(field, selected, exclude) {
    field.replaceChildren(...ids.filter((id) => id !== exclude).map((id) => new Option(homeName(id), id)));
    field.value = selected;
  }
  // Each original plan uses the same (35,42) inset. The shapes follow the
  // partitions in the drawings, leaving bathrooms out of the bedroom key.
  const plates = {
    a: [
      544,
      534,
      [
        "M178 112H474V362H178Z",
        "M178 0H474V112H178Z",
        "M0 362H474V432Q474 444 462 444H12Q0 444 0 432Z",
        "M106 188H178V362H0V254H106Z",
        "M0 0H178V122H48V188H0Z",
      ],
    ],
    b: [
      650,
      548,
      [
        "M155 95H398V374H0V166H155Z",
        "M242 0H398V95H242Z",
        "M0 374H580V446Q580 458 568 458H12Q0 458 0 446Z",
        "M398 187H474V255H580V374H398Z",
        "M398 0H580V123H398Z",
        "M0 0H155V166H0Z",
      ],
    ],
    ph: [
      888,
      604,
      [
        "M192 112H626V402H192Z",
        "M192 0H626V112H192Z",
        "M0 402H818V502Q818 514 806 514H12Q0 514 0 502Z",
        "M109 200H192V402H0V274H109Z",
        "M626 200H711V274H818V402H626Z",
        "M0 0H192V200H109V132H0Z",
        "M626 0H818V132H711V200H626Z",
      ],
    ],
  };
  const paper = $(".paper"),
    outlines = $(".rooms"),
    key = $("#legend");
  const walk = $("#walk-room");
  let selectedRoom = 0;
  function markRoom(i) {
    selectedRoom = i;
    [...outlines.children].forEach((path, n) => path.classList.toggle("lit", n === i));
    all("#legend button").forEach((b, n) => b.setAttribute("aria-pressed", n === i));
    const name = key.children[i].textContent;
    // Only 4B has a panorama. Never relabel the sample tour
    // as another unit, or imply that there are scans of the extra bedrooms.
    walk.firstElementChild.textContent =
      i < 4
        ? pick("Model 4B", "Örnek 4B", "Piloto 4B") + " · " + name
        : pick("Tour model home 4B", "Örnek daire 4B’yi gezin", "Visitar piso piloto 4B");
  }
  function lightRooms(items, layout) {
    const [w, h, paths] = plates[layout];
    if (outlines.dataset.plan !== layout) {
      outlines.dataset.plan = layout;
      paper.style.setProperty("--ratio", w / h);
      outlines.setAttribute("viewBox", "-35 -42 " + w + " " + h);
      outlines.replaceChildren(
        ...paths.map((shape, i) => {
          const path = document.createElementNS(outlines.namespaceURI, "path");
          path.setAttribute("d", shape);
          path.setAttribute("pathLength", "1");
          path.onclick = () => markRoom(i);
          return path;
        }),
      );
      selectedRoom = 0;
    }
    if (key.children.length !== items.length) {
      key.replaceChildren(
        ...items.map((name, i) => {
          const item = document.createElement("li");
          const b = document.createElement("button");
          b.type = "button";
          b.onclick = () => markRoom(i);
          item.append(b);
          return item;
        }),
      );
      arrows(all("#legend button"));
    }
    items.forEach((name, i) => (key.children[i].firstChild.textContent = name));
    markRoom(selectedRoom);
  }

  // Keep the dialog in the top layer until the last edge of the plan
  // clears. WebKit does not yet support discrete overlay transitions.
  async function foldPlan(after) {
    if (!studio.open || studio.hasAttribute("data-fold")) return;
    studio.setAttribute("data-fold", "");
    const edge = studio.getAnimations().find((a) => a.transitionProperty === "clip-path");
    if (edge) await edge.finished.catch(() => {});
    studio.close();
    studio.removeAttribute("data-fold");
    after?.();
  }
  $("#studio .close").onclick = () => foldPlan();
  studio.addEventListener("cancel", (e) => {
    e.preventDefault();
    foldPlan();
  });
  studio.addEventListener("click", (e) => {
    if (e.target === studio) foldPlan();
  });

  // The shared 360 viewer loads near the viewport. Reuse its native room
  // controls so a plan entry keeps the existing zoom, touch and fallback paths.
  let waiting;
  walk.onclick = () => foldPlan(enterRoom);
  function enterRoom() {
    const target = ["lounge", "lounge", "loggia", "bedroom"][selectedRoom] || "lounge";
    const kitchen = selectedRoom === 1;
    const suite = $(".suite");
    $("#walkthrough").focus({ preventScroll: true });
    $("#walkthrough").scrollIntoView({ behavior: reduced.matches ? "instant" : "smooth", block: "center" });
    waiting?.();
    const observer = new MutationObserver(arrive);
    const timer = setTimeout(cancel, 12000);
    function cancel() {
      observer.disconnect();
      waiting = null;
      clearTimeout(timer);
      suite.removeEventListener("pointerdown", cancel);
      suite.removeEventListener("keydown", cancel);
    }
    let requested = false;
    function arrive() {
      const choice = suite.querySelector('[data-place="' + target + '"]');
      if (!choice) return;
      if (!requested) {
        requested = true;
        choice.click();
      }
      if (suite.dataset.scene !== target) return;
      cancel();
      if (kitchen) $(".room-guide [data-angle='0.84']").click();
    }
    waiting = cancel;
    suite.addEventListener("pointerdown", cancel);
    suite.addEventListener("keydown", cancel);
    observer.observe(suite, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["data-scene"],
    });
    arrive();
  }
  function planView() {
    const h = record(active);
    $("#modal-title").textContent = homeName(active);
    const drawing = $("#drawing");
    const src = "images/plan-" + h.plan + ".svg";
    if (drawing.getAttribute("src") !== src) drawing.src = src;
    drawing.loading = "eager";
    drawing.alt = homeName(active) + " · " + pick("Floor plan", "Kat planı", "Plano");
    const items = [
      pick("Living and dining", "Salon ve yemek alanı", "Sala y comedor"),
      pick("Kitchen", "Mutfak", "Cocina"),
      pick("Terrace", "Teras", "Terraza"),
      pick("Main bedroom", "Ebeveyn odası", "Dormitorio principal"),
    ];
    for (let i = 2; i <= h.rooms; i++)
      items.push(pick("Bedroom " + i, i + ". yatak odası", "Dormitorio " + i));
    lightRooms(items, h.plan);
    $("#plan-summary").textContent = [
      level(h.level),
      area(h.inside) + " + " + area(h.outside),
      price(h.price),
    ].join(" · ");
  }
  function compareView() {
    const a = left.value,
      b = right.value;
    $("#modal-title").textContent = pick("Compare homes", "Daireleri karşılaştır", "Compara viviendas");
    const [first, second] = all("#comparison thead th");
    first.textContent = a;
    second.textContent = b;
    const rows = [
      [pick("Level", "Kat", "Planta"), (h) => h.level],
      [pick("Bedrooms", "Yatak odası", "Dormitorios"), (h) => h.rooms],
      [pick("Bathrooms", "Banyo", "Baños"), (h) => number(h.baths)],
      [pick("Interior", "İç alan", "Interior"), (h) => area(h.inside)],
      [pick("Terrace", "Teras", "Terraza"), (h) => area(h.outside)],
      [pick("Sample price", "Örnek fiyat", "Precio ilustrativo"), (h) => price(h.price)],
    ];
    const body = $("#comparison tbody");
    body.replaceChildren();
    for (const [label, format] of rows) {
      const row = body.insertRow();
      const head = document.createElement("th");
      head.scope = "row";
      head.textContent = label;
      row.append(head);
      for (const id of [a, b]) row.insertCell().textContent = format(record(id));
    }
    const difference = document.createElement("strong");
    difference.textContent = price(Math.abs(record(a).price - record(b).price));
    $(".delta").replaceChildren(pick("Price difference", "Fiyat farkı", "Diferencia de precio"), difference);
    $(".choices").replaceChildren(
      ...[a, b].map((id) => {
        const btn = document.createElement("button");
        btn.type = "button";
        const img = new Image();
        img.alt = "";
        img.src = "images/plan-" + homes[id].plan + ".svg";
        const action = document.createElement("span");
        action.className = "under";
        action.textContent = pick("View " + id + " plan", id + " planını aç", "Ver plano " + id);
        btn.append(img, action);
        btn.onclick = () => {
          setHome(id);
          openModal(false);
        };
        return btn;
      }),
    );
  }
  for (const field of [left, right])
    field.onchange = () => {
      const other = field === left ? right : left;
      list(other, other.value, field.value);
      compareView();
    };
  function renderModal() {
    if (plan.hidden) compareView();
    else planView();
  }
  let fromCompare = false;
  function openModal(compare) {
    plan.hidden = compare;
    comparison.hidden = !compare;
    $("#select-home").hidden = compare;
    $("#back-pair").hidden = compare || !fromCompare;
    renderModal();
    if (!studio.open) studio.showModal();
    studio.scrollTop = 0;
    $("#studio .close").focus({ preventScroll: true });
  }
  $("#plan").onclick = () => {
    fromCompare = false;
    openModal(false);
  };
  $("#compare").onclick = () => {
    fromCompare = true;
    const proposed = active === "PH" ? "4B" : active[0] + (active[1] === "A" ? "B" : "A");
    list(left, active, proposed);
    list(right, proposed, active);
    openModal(true);
  };
  $("#back-pair").onclick = () => openModal(true);
  $("#select-home").onclick = () =>
    foldPlan(() => {
      edit(false);
      document.getElementById("visit").scrollIntoView({ block: "start" });
      select.focus({ preventScroll: true });
    });
  $("#print").onclick = () => window.print();
  toggle.onclick = () => {
    menu.showModal();
    toggle.setAttribute("aria-expanded", "true");
  };
  menu.onclose = () => toggle.setAttribute("aria-expanded", "false");
  for (const a of all("#menu a")) a.onclick = () => menu.close();
  matchMedia("(min-width: 901px)").addEventListener("change", (e) => {
    if (e.matches) menu.close();
  });
  const moments = all(".moment"),
    labels = all("[data-moment]"),
    stories = all(".storyline p");
  const gallery = $(".places");
  const photos = moments.map((pane) => pane.querySelector("img"));
  let hour = 0,
    intent = 0;
  function revealHour(to) {
    hour = to;
    labels.forEach((label, i) => {
      label.setAttribute("aria-pressed", to === i);
      moments[i].dataset.side = i > to ? "right" : "left";
      moments[i].setAttribute("aria-hidden", to !== i);
      stories[i].setAttribute("aria-hidden", to !== i);
    });
  }
  revealHour(0);
  edition.prepare(gallery, () => photos.forEach((img) => (img.loading = "eager")));

  async function changeHour(to) {
    const id = ++intent;
    gallery.removeAttribute("aria-busy");
    $(".hour-error").textContent = "";
    if (to === hour) return;
    const picture = photos[to];
    gallery.setAttribute("aria-busy", "true");
    picture.loading = "eager";
    try {
      await picture.decode();
    } catch {
      if (id !== intent) return;
      if (!picture.naturalWidth && picture.srcset) {
        const backup = picture.srcset
          .split(",")
          .map((s) => s.trim().split(" ")[0])
          .find((src) => !picture.currentSrc.endsWith(src));
        if (backup) {
          picture.removeAttribute("srcset");
          picture.src = backup;
          await picture.decode().catch(() => {});
        }
      }
    }
    if (id !== intent) return;
    gallery.removeAttribute("aria-busy");
    if (!picture.naturalWidth) {
      const fault = $(".hour-error");
      fault.textContent = pick(
        "Please try this view again.",
        "Bu görünümü yeniden deneyin.",
        "Vuelve a intentar abrir esta vista.",
      );
      picture.src = picture.src;
      return;
    }
    revealHour(to);
    if (!reduced.matches) {
      stories[to].getAnimations().forEach((a) => a.cancel());
      stories[to].animate(
        [
          { opacity: 0, transform: "translateY(8px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 760, easing: "cubic-bezier(.22,1,.36,1)" },
      );
    }
  }
  labels.forEach((label, i) => (label.onclick = () => changeHour(i)));
  arrows(labels);
  let origin;
  gallery.ontouchstart = (e) => (origin = e.touches.length === 1 ? e.touches[0] : null);
  gallery.ontouchcancel = () => (origin = null);
  gallery.ontouchend = (e) => {
    if (!origin) return;
    const x = e.changedTouches[0].clientX - origin.clientX,
      y = e.changedTouches[0].clientY - origin.clientY;
    origin = null;
    if (Math.abs(x) > Math.max(36, Math.abs(y) * 1.5)) changeHour((hour + (x < 0 ? 1 : 2)) % 3);
  };
  moments.forEach((moment, i) => (moment.onclick = () => changeHour(i)));

  // One sailing boat already in the terrace photograph. The small patch
  // stays behind the glass rail. The original sail and its wake drift between
  // the two islands while the rest of the bay keeps its independent ripples.
  function sail(picture, frame) {
    const pane = document.createElement("canvas");
    pane.width = 492;
    pane.height = 44;
    pane.setAttribute("aria-hidden", "true");
    const ctx = pane.getContext("2d");
    if (!ctx) return;
    frame.append(pane);
    const ox = 405,
      oy = 680;
    window.photoSurface.register(picture, (fit) =>
      fit(pane, ox / 1122, oy / 1402, (ox + 492) / 1122, (oy + 44) / 1402),
    );
    const hull = new Path2D("M-10 -4L-7 -5L-6 -10L-2 -26L1 -27L8 -5L10 -3L7 1L-5 1Z");
    return (t) => {
      if (!picture.complete || !picture.naturalWidth) return;
      ctx.clearRect(0, 0, 492, 44);
      // Borrow the adjoining unbroken water to close up the original berth.
      ctx.save();
      ctx.beginPath();
      ctx.rect(353, 0, 23, 37);
      ctx.clip();
      ctx.drawImage(picture, -ox + 27, -oy, 1122, 1402);
      ctx.restore();
      const x = 465 - ((100 + 4.4 * t) % 438),
        y = 27 + Math.sin(t * 1.54) * 0.52;
      ctx.save();
      ctx.globalAlpha = Math.min(1, (x - 27) / 30, (465 - x) / 30);
      ctx.translate(x, y);
      const trail = ctx.createLinearGradient(0, 0, 73, 0);
      trail.addColorStop(0, "#fff8dcbb");
      trail.addColorStop(1, "#fff8dc00");
      ctx.strokeStyle = trail;
      ctx.beginPath();
      ctx.moveTo(6, 0);
      ctx.quadraticCurveTo(37, Math.sin(t * 2), 73, 3);
      ctx.moveTo(6, 0);
      ctx.lineTo(72, -2);
      ctx.stroke();
      ctx.clip(hull);
      ctx.drawImage(picture, -770, -707, 1122, 1402);
      ctx.restore();
    };
  }
  function daylight() {
    if (!window.photoSurface) return;
    const masks = [
      [
        {
          bounds: [0.736, 0.448, 0.901, 0.513],
          amount: 0.46,
          clip: "polygon(0 0,100% 0,100% 100%,44% 100%,31% 61%,0 39%)",
        },
      ],
      [
        {
          bounds: [0.16, 0.49, 0.926, 0.548],
          amount: 0.55,
          clip: "polygon(0 10%,100% 10%,100% 100%,66% 100%,63% 70%,40% 62%,0 44%)",
        },
      ],
      [
        {
          bounds: [0.264, 0.597, 1, 1],
          amount: 1.82,
          sun: 0.232,
          clip: "polygon(30% 0,47% 1%,100% 67%,100% 100%,0 100%)",
        },
        {
          bounds: [0.752, 0.563, 0.897, 0.633],
          amount: 0.69,
          clip: "polygon(5% 0,99% 0,94% 100%,64% 100%,0 43%)",
        },
      ],
    ];
    const strokes = photos.map((picture, i) => {
      const frame = picture.parentElement;
      const paints = masks[i].map((mask) => window.photoSurface.refract(picture, frame, () => mask));
      if (i === 1) paints.push(sail(picture, frame));
      const sun = document.createElement("i");
      sun.className = "sunlight";
      frame.append(sun);
      window.photoSurface.register(picture, (fit) => fit(sun));
      return paints;
    });
    let visible = false,
      raf = 0,
      previous = 0,
      t = 0;
    function tick(now) {
      if (!previous || now - previous >= 32) {
        if (previous) t += Math.min(0.08, (now - previous) / 1000);
        previous = now;
        for (const paint of strokes[hour]) paint?.(t);
      }
      raf = requestAnimationFrame(tick);
    }
    function resume() {
      cancelAnimationFrame(raf);
      previous = 0;
      if (visible && !document.hidden && !reduced.matches && !$("dialog[open]"))
        raf = requestAnimationFrame(tick);
    }
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      resume();
    }).observe(gallery);
    const overlay = new MutationObserver(resume);
    for (const dialog of all("dialog"))
      overlay.observe(dialog, { attributes: true, attributeFilter: ["open"] });
    document.addEventListener("visibilitychange", resume);
    reduced.addEventListener("change", resume);
  }
  edition.prepare(gallery, daylight);
  let preview;
  function showSummary() {
    const details = [
      homeName(preview.home),
      type.selectedOptions[0].text,
      calendar.dateLabel(preview.date),
      calendar.hourLabel(preview.hour) + " · Miami",
    ];
    $(".summary").textContent = details.join("\n");
  }
  function edit(focus = true) {
    receipt.hidden = true;
    form.hidden = false;
    error.textContent = "";
    calendar.refresh();
    if (focus) select.focus();
  }
  $("#edit").onclick = () => edit();
  form.onchange = () => {
    error.textContent = "";
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    if (!calendar.valid()) {
      error.textContent = pick(
        "That time has passed. Choose another time.",
        "Bu saat geçti. Yeni bir saat seçin.",
        "Esa hora ya pasó. Elige otra hora.",
      );
      time.focus();
      return;
    }
    preview = { home: active, date: day.value, hour: Number(time.value) };
    form.hidden = true;
    receipt.hidden = false;
    showSummary();
    $(".receipt h3").focus({ preventScroll: true });
    receipt.scrollIntoView({ block: "nearest" });
  };
  function refresh() {
    if (!fixedUnits) metric = edition.lang === "tr";
    list(select, active);
    const expand = $(".expand");
    expand.dataset.open = pick("Full screen", "Tam ekran", "Pantalla completa");
    expand.dataset.close = pick("Close", "Kapat", "Cerrar");
    expand.setAttribute("aria-label", expand.dataset.open);
    if (!receipt.hidden) showSummary();
    error.textContent = "";
    render();
  }
  document.addEventListener("editionlanguage", refresh);
  refresh();
})();
