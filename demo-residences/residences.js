(() => {
  const { pick, reduced } = edition;
  const $ = (s) => document.querySelector(s);
  const all = (s) => [...document.querySelectorAll(s)];
  // The foreground palm uses the very same responsive crop as the coast.
  const palms = $(".coast img");
  function registerPalm() {
    if (palms.naturalWidth)
      $(".coast").style.setProperty("--palms", 'url("' + palms.currentSrc + '")');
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
      if (!reduced.matches)
        $("#sheet").animate([{ opacity: 0.54 }, { opacity: 1 }], {
          duration: 370,
          easing: "cubic-bezier(.22,1,.36,1)",
        });
    }
  }
  for (const b of all("[data-scale]"))
    b.onclick = () => {
      fixedUnits = true;
      metric = b.dataset.scale === "m";
      render();
    };
  for (const b of all("[data-home]")) b.onclick = () => setHome(b.dataset.home);
  select.onchange = () => setHome(select.value);
  function list(field, selected, exclude) {
    field.replaceChildren(...ids.filter((id) => id !== exclude).map((id) => new Option(homeName(id), id)));
    field.value = selected;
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
    $("#legend").replaceChildren(
      ...items.map((word) => {
        const li = document.createElement("li");
        li.textContent = word;
        return li;
      }),
    );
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
    $(".delta").textContent =
      pick("Price difference", "Fiyat farkı", "Diferencia de precio") +
      "  ·  " +
      price(Math.abs(record(a).price - record(b).price));
    $(".choices").replaceChildren(
      ...[a, b].map((id) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "under";
        btn.textContent = pick("View " + id + " plan", id + " planını aç", "Ver plano " + id);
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
  $("#select-home").onclick = () => {
    studio.close();
    edit(false);
    document.getElementById("visit").scrollIntoView({ block: "start" });
    select.focus({ preventScroll: true });
  };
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
  edition.prepare($(".places"), () => {
    for (const img of all(".moment img")) img.loading = "eager";
  });
  let hourRequest = 0;
  for (const button of labels)
    button.onclick = () => {
      const idx = Number(button.dataset.moment);
      if (!moments[idx].hidden) return;
      const before = moments.find(el => !el.hidden).querySelector("img");
      const incoming = moments[idx].querySelector("img");
      const request = ++hourRequest;
      const previous = $(".previous-hour");
      // An interrupted blend must never discard the last decoded photograph.
      for (const blend of previous?.getAnimations() || []) {
        blend.onfinish = null;
        blend.cancel();
      }
      if (!previous && !reduced.matches && before.naturalWidth) {
        const layer = new Image();
        layer.src = before.currentSrc;
        layer.alt = "";
        layer.className = "previous-hour";
        layer.style.transform = getComputedStyle(before.closest(".float-photo") || before).transform;
        $(".places").append(layer);
        layer.setAttribute("aria-hidden","true");
      }
      labels.forEach((el, n) => {
        el.setAttribute("aria-pressed", String(idx === n));
        moments[n].hidden = stories[n].hidden = idx !== n;
      });
      // Leave the current frame in place until the incoming hour decodes.
      const still = $(".previous-hour");
      if (still) {
        const arrive = () => {
          if (request !== hourRequest || !still.isConnected || moments[idx].hidden) return;
          if (reduced.matches) return still.remove();
          const fade = still.animate([{ opacity: 1 }, { opacity: 0 }], {
            duration: 1050, easing: "cubic-bezier(.22,1,.36,1)",
          });
          fade.onfinish = () => still.remove();
        };
        incoming.decode().catch(() => {
          if (request !== hourRequest || incoming.naturalWidth || !incoming.srcset) return;
          const backup = incoming.srcset.split(",").map(item => item.trim().split(" ")[0])
            .find(src => !incoming.currentSrc.endsWith(src));
          if (!backup) return;
          incoming.removeAttribute("srcset");
          incoming.src = backup;
          return incoming.decode();
        }).then(arrive, arrive);
      }
      if (!reduced.matches)
        stories[idx].animate([{ opacity: 0.15, transform:"translateY(8px)" }, { opacity: 1, transform:"none" }], {
          duration: 600, easing: "cubic-bezier(.22,1,.36,1)",
        });
    };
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
