(() => {
  const find = (s, root = document) => root.querySelector(s);
  const list = (s, root = document) => Array.from(root.querySelectorAll(s));
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const fine = matchMedia("(hover: hover) and (pointer: fine)");
  const quiet = () =>
    reduced.matches || document.body.classList.contains("paused");
  const room = find("#room"),
    content = find("#room-content"),
    selected = new Set();
  const vehicles = new Map(),
    bar = find(".compare-bar");
  const money = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });
  const details = {
    cull: ["Grille and lights", "Coach doors and side glass"],
    tec: ["Headlight and splitter", "Rear wheel and intake"],
    roma: ["Headlight and grille", "Front wheel and wing"],
    gt: ["Grille and headlight", "Front wheel and sill"],
    720: ["Headlight and intake", "Side glass and mirror"],
    may: ["Grille and headlamps", "Glass roof and windshield"],
    911: ["Headlights and front apron", "Rear wheel and intake"],
    rover: ["Grille and lights", "Side glass and roofline"],
    evo: ["Front wheel and wing", "Headlamps and bonnet"],
  };
  let enteringForm = false;
  let returnTo,
    modalCar,
    modalIndex = 0;
  function gallerySource(car, i, size = 1200) {
    return i === 0
      ? car.front.replace("1200.webp", size + ".webp")
      : "images/" +
          car.id +
          "-" +
          ["", "body", "detail"][i] +
          "-" +
          size +
          ".webp";
  }
  function setPhoto(el, car, i) {
    el.alt = car.name + " — " + car.views[i].toLowerCase() + " view";
    el.srcset =
      gallerySource(car, i, 720) + " 720w, " + gallerySource(car, i) + " 1200w";
    el.src = gallerySource(car, i);
  }
  function displayRoom(title, trigger) {
    returnTo = trigger;
    find("#room-title").textContent = title;
    find("#room-close").setAttribute(
      "aria-label",
      trigger.id === "compare-open" ? "Close compare" : "Close viewing room",
    );
    content.replaceChildren();
    room.showModal();
    room.scrollTop = 0;
    document.documentElement.classList.add("room-open");
    document.dispatchEvent(new Event("roomchange"));
  }
  room.addEventListener("close", () => {
    document.documentElement.classList.remove("room-open");
    document.dispatchEvent(new Event("roomchange"));
    if (enteringForm) {
      enteringForm = false;
      find("#enquiry [name=Date]").focus({ preventScroll: true });
    } else if (returnTo?.isConnected && returnTo.getClientRects().length)
      returnTo.focus({ preventScroll: true });
    else find("#collection [data-filter]").focus({ preventScroll: true });
    modalCar = null;
  });
  find("#room-close").onclick = () => room.close();
  room.addEventListener("click", (e) => {
    const r = room.getBoundingClientRect();
    if (
      e.target === room &&
      (e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom)
    )
      room.close();
  });
  let imageTicket = 0;
  function setRoomPhoto(i) {
    const target = find(".room-main");
    const plate = target.parentElement;
    const next = (i + 3) % 3;
    const ticket = ++imageTicket;
    if (!quiet() && target.naturalWidth && next !== modalIndex) {
      const last = target.cloneNode();
      last.className = "leaving";
      last.alt = "";
      last.removeAttribute("srcset");
      last.src = target.currentSrc;
      plate.querySelector(".leaving")?.remove();
      plate.append(last);
    }
    modalIndex = next;
    setPhoto(target, modalCar, modalIndex);
    const still = plate.querySelector(".leaving");
    if (still) {
      target.decode().then(() => {
        if (ticket !== imageTicket || !still.isConnected) return;
        if (quiet()) return still.remove();
        const fade = still.animate([{opacity:1}, {opacity:0}], {
          duration:760, easing:"cubic-bezier(.22,1,.36,1)"
        });
        fade.onfinish = fade.oncancel = () => still.remove();
      }, () => { if (ticket === imageTicket) still.remove(); });
    }
    list("[data-thumb]", room).forEach((b, n) =>
      b.setAttribute("aria-pressed", String(n === modalIndex)),
    );
  }
  room.addEventListener("keydown", (e) => {
    if (e.key === "Tab") {
      const controls = list(
        'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), [tabindex="0"]',
        room,
      );
      const first = controls[0],
        last = controls[controls.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
      return;
    }
    if (!modalCar || !e.target.closest(".room-gallery")) return;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      setRoomPhoto(modalIndex + (e.key === "ArrowLeft" ? -1 : 1));
    }
  });
  function openCar(car, i, trigger) {
    displayRoom(car.name, trigger);
    modalCar = car;
    content.innerHTML =
      '<div class="room-grid"><div class="room-gallery"><div class="room-plate"><img class="room-main" width="1200" height="800" sizes="(max-width:800px) 100vw, 62vw"></div><div class="thumbs"></div></div><div class="room-ledger"><h3>Vehicle record</h3><dl class="room-spec"></dl><h3>Acquisition price</h3><div class="room-prices"></div><button class="btn outline room-enquire">Preview a viewing</button></div><section class="finance"><h3>Payment estimate</h3><div class="finance-fields"><label>Down payment <output id="deposit"></output><input aria-label="Down payment percentage" id="down" type="range" min="10" max="50" value="20"></label><label>Term <select id="term"><option value="36">36 months</option><option value="48">48 months</option><option value="60" selected>60 months</option><option value="72">72 months</option></select></label></div><p class="estimate"><output id="monthly"></output> / month</p><p>Example at 6.9% APR including dealer and filing fees. Excludes taxes, title and registration. No financing offer.</p></section></div>';
    find(".room-gallery").style.setProperty("--vehicle-aspect", car.aspect);
    for (let n = 0; n < 3; n++) {
      const b = document.createElement("button");
      b.dataset.thumb = n;
      b.setAttribute("aria-label", "Show " + car.views[n] + " view");
      const image = new Image();
      image.src = gallerySource(car, n, 720);
      image.alt = "";
      b.append(image);
      b.onclick = () => setRoomPhoto(n);
      find(".thumbs", room).append(b);
    }
    setRoomPhoto(i);
    swipe(find(".room-main"), (n) => setRoomPhoto(modalIndex + n));
    const dl = find(".room-spec");
    for (const [label, value] of Object.entries(car.spec)) {
      const dt = document.createElement("dt"),
        dd = document.createElement("dd");
      dt.textContent = label;
      dd.textContent = value;
      dl.append(dt, dd);
    }
    const ledger = car.prices.cloneNode(true);
    list("[id]", ledger).forEach((el) => el.removeAttribute("id"));
    find(".room-prices").append(ledger);
    const down = find("#down"),
      term = find("#term");
    function estimate() {
      const fraction = Number(down.value) / 100,
        apr = 0.069 / 12,
        months = Number(term.value);
      find("#deposit").value =
        down.value + "% · " + money.format(car.total * fraction);
      find("#monthly").value = money.format(
        (car.total * (1 - fraction) * apr) / (1 - Math.pow(1 + apr, -months)),
      );
    }
    down.oninput = term.onchange = estimate;
    estimate();
    find(".room-enquire").onclick = () => {
      const link = find(".card-actions [data-car]", car.card);
      enteringForm = true;
      room.close();
      link.click();
    };
  }
  function swipe(el, change) {
    let start,
      suppressUntil = 0;
    el.addEventListener(
      "touchstart",
      (e) => {
        start = e.touches.length === 1 ? e.touches[0] : null;
      },
      { passive: true },
    );
    el.addEventListener(
      "touchend",
      (e) => {
        if (!start) return;
        const dx = e.changedTouches[0].clientX - start.clientX,
          dy = e.changedTouches[0].clientY - start.clientY;
        if (Math.abs(dx) > 35 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          change(dx < 0 ? 1 : -1);
          suppressUntil = performance.now() + 400;
        }
        start = null;
      },
      { passive: true },
    );
    el.addEventListener(
      "click",
      (e) => {
        if (performance.now() < suppressUntil) {
          e.preventDefault();
          e.stopImmediatePropagation();
        }
      },
      true,
    );
  }
  function selection() {
    bar.hidden = selected.size < 2;
    document.body.classList.toggle("has-compare", !bar.hidden);
    find("#selected-count").textContent = selected.size + " selected";
    for (const [id, car] of vehicles) {
      const b = find("[data-compare]", car.card);
      b.setAttribute("aria-pressed", String(selected.has(id)));
      b.textContent = selected.has(id) ? "Selected" : "Compare";
      b.setAttribute("aria-label", b.textContent + " · " + car.name);
      b.disabled = selected.size === 3 && !selected.has(id);
    }
  }
  function clear() {
    selected.clear();
    selection();
  }
  find("#clear-selection").onclick = clear;
  find("#compare-open").onclick = (e) => {
    displayRoom("Compare " + selected.size + " vehicles", e.currentTarget);
    const cars = [...selected].map((id) => vehicles.get(id));
    content.innerHTML =
      '<p class="compare-help">Swipe across to see each selected vehicle.</p><div class="compare-scroll" role="region" aria-label="Vehicle comparison table" tabindex="0"><table><caption>Selected inventory on Collins Avenue</caption><thead><tr><td></td></tr></thead><tbody></tbody></table></div><button class="btn outline clear-room">Clear all vehicles</button>';
    const tr = find("thead tr", room);
    for (const car of cars) {
      const th = document.createElement("th");
      th.scope = "col";
      const img = new Image();
      img.alt = "";
      img.src = gallerySource(car, 0, 720);
      th.append(img, car.name);
      tr.append(th);
    }
    for (const k of [
      "Price",
      "Total price",
      "Year",
      "Mileage",
      "Power",
      "0–60 mph",
      "Transmission",
    ]) {
      const row = find("tbody", room).insertRow(),
        th = document.createElement("th");
      th.scope = "row";
      th.textContent = k;
      row.append(th);
      for (const car of cars)
        row.insertCell().textContent =
          k === "Price"
            ? money.format(car.price)
            : k === "Total price"
              ? money.format(car.total)
              : car.spec[k];
    }
    find(".clear-room").onclick = () => {
      clear();
      room.close();
    };
  };
  // Read each static vehicle record when the collection approaches the viewport.
  // A deep link or an immediate keyboard/pointer action uses the same entry point.
  const inventory = find(".inventory-grid");
  const nearInventory = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) prepareInventory();
    },
    { rootMargin: "800px" },
  );
  function prepareInventory() {
    if (vehicles.size) return;
    nearInventory.disconnect();
    for (const event of ["pointerover", "focusin", "click"])
      inventory.removeEventListener(event, prepareInventory, true);
    for (const card of list(".inventory-grid .car")) {
      const id = card.dataset.id,
        photo = find(".photo-open", card),
        img = find("img", photo),
        prices = find(".prices", card);
      const [mileage, transmission] = list(".car-meta span", card).map((el) =>
        el.textContent.trim(),
      );
      const spec = {
        Year: find(".car-year", card).textContent.trim().slice(0, 4),
        Mileage: mileage,
        Transmission: transmission,
      };
      list(".spec dl>div", card).forEach(
        (row) =>
          (spec[find("dt", row).textContent] = find("dd", row).textContent),
      );
      const amounts = list("dd", prices).map((dd) =>
        Number(dd.textContent.replace(/[^0-9]/g, "")),
      );
      const car = {
        aspect: card.dataset.aspect,
        views: ["Front three-quarter", ...details[id]],
        id,
        card,
        prices,
        spec,
        front: img.getAttribute("src"),
        name: find("h3", card).textContent.trim(),
        price: amounts[0],
        total: amounts[3],
      };
      vehicles.set(id, car);
      for (const button of list(
        "[data-save],[data-share],[data-compare],[data-open],[data-car]",
        card,
      )) {
        let label = button.textContent.replace("↗", "").trim();
        button.setAttribute("aria-label", label + " · " + car.name);
      }
      const feeButton = find(".fee-switch", card);
      feeButton.onclick = () => {
        const expanded = feeButton.getAttribute("aria-expanded") !== "true";
        feeButton.setAttribute("aria-expanded", String(expanded));
        prices.classList.toggle("expanded", expanded);
      };
      const caption = document.createElement("small");
      caption.className = "gallery-caption";
      caption.hidden = true;
      photo.after(caption);
      let index = 0,
        timer,
        revision = 0;
      async function change(n) {
        const next = (n + 3) % 3,
          ticket = ++revision;
        if (index === next) return;
        const pre = new Image();
        pre.src = gallerySource(
          car,
          next,
          photo.clientWidth * devicePixelRatio <= 720 ? 720 : 1200,
        );
        try {
          await pre.decode();
        } catch {
          return;
        }
        if (ticket !== revision) return;
        const previous = img.cloneNode();
        previous.removeAttribute("srcset");
        previous.src = img.currentSrc;
        previous.alt = "";
        previous.className = "gallery-out";
        photo.append(previous);
        index = next;
        setPhoto(img, car, index);
        caption.textContent = car.views[index];
        caption.hidden = index === 0;
        if (!quiet()) {
          const fade = previous.animate([{ opacity: 1 }, { opacity: 0 }], {
            duration: 780,
            easing: "cubic-bezier(.22,1,.36,1)",
            fill: "forwards",
          });
          fade.onfinish = () => previous.remove();
        } else previous.remove();
        list(".gallery-line i", card).forEach((dot, n) =>
          dot.classList.toggle("on", n === index),
        );
      }
      card.onpointerenter = (e) => {
        if (e.pointerType === "mouse" && fine.matches && !quiet()) {
          clearInterval(timer);
          timer = setInterval(() => {
            if (!document.hidden && !room.open && !quiet() && photo.closest(".lit")) change(index + 1);
          }, 4800);
        }
      };
      card.onpointerleave = () => {
        clearInterval(timer);
        ++revision;
        if (fine.matches) change(0);
      };
      swipe(photo, (n) => change(index + n));
      photo.onclick = () => openCar(car, index, photo);
      find("[data-open]", card).onclick = (e) =>
        openCar(car, index, e.currentTarget);
      find("[data-compare]", card).onclick = () => {
        if (selected.has(id)) selected.delete(id);
        else if (selected.size < 3) selected.add(id);
        selection();
      };
    }
    selection();
  }
  nearInventory.observe(inventory);
  for (const event of ["pointerover", "focusin", "click"])
    inventory.addEventListener(event, prepareInventory, true);
  for (const button of list("#showcase .vehicle-record")) {
    button.onclick = () => {
      prepareInventory();
      openCar(vehicles.get(button.closest(".car").dataset.id), 0, button);
    };
  }
})();
