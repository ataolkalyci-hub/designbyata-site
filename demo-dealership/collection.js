(() => {
  const find = (s, root = document) => root.querySelector(s);
  const list = (s, root = document) => Array.from(root.querySelectorAll(s));
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const fine = matchMedia("(hover: hover) and (pointer: fine)");
  const quiet = () => reduced.matches || document.body.classList.contains("paused");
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
      : "images/" + car.id + "-" + ["", "body", "detail"][i] + "-" + size + ".webp";
  }
  function displayRoom(title, trigger) {
    origin = null;
    modalCar = null;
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
    if (room.open) return;
    closing = false;
    origin?.classList.remove("in-room");
    visiblePlate.disconnect();
    for (const animation of room.getAnimations({ subtree: true })) animation.cancel();
    content.replaceChildren();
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
  find("#room-close").onclick = dismiss;
  room.addEventListener("click", (e) => {
    const r = room.getBoundingClientRect();
    if (
      e.target === room &&
      (e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom)
    )
      dismiss();
  });
  // Each pair of prints is a crop of this car's original frame. Positions
  // are measured from its top left, in percent of the original width/height.
  const prints = {
    cull: [[13, 48, 36, 38], [50, 33, 35, 35]],
    tec: [[4.5, 47, 43.5, 43], [56, 22, 38, 60]],
    roma: [[58, 53, 37, 34], [24, 44, 34, 46]],
    gt: [[57, 45, 40, 37], [27, 43, 30, 52]],
    720: [[5, 41, 38, 35], [44, 19, 35, 36]],
    may: [[18, 43, 67, 53], [23, 8, 73, 52]],
    911: [[57, 39, 40, 42], [3.5, 37, 31.5, 48]],
    rover: [[57, 44, 33, 38], [15, 23, 40, 34]],
    evo: [[14, 27, 34, 55], [53, 29, 42, 38]],
  };
  // The emblem, hub or mirror is seldom at the centre of its print.
  const targets = {
    cull: [[22, 66], [67, 48]],
    tec: [[35, 60], [77, 65]],
    roma: [[80, 67], [46, 69]],
    gt: [[65, 60], [48, 74]],
    720: [[27, 57], [60, 35]],
    may: [[39, 75], [47, 34]],
    911: [[67, 50], [10, 58]],
    rover: [[77, 54], [40, 35]],
    evo: [[33, 57], [72, 50]],
  };
  const ease = "cubic-bezier(.22,1,.36,1)";
  const glide = "cubic-bezier(.37,0,.63,1)";
  const overview = [0, 0, 1];
  function framing(car, index) {
    if (!index) return overview;
    const [x, y, w, h] = prints[car.id][index - 1];
    const zoom = Math.min(100 / Math.min(w, h), 110 / Math.max(w, h));
    const center = (position) =>
      Math.min(0, Math.max(100 - 100 * zoom, 50 - position * zoom));
    return [center(x + w / 2), center(y + h / 2), zoom];
  }
  function pose([x, y, z]) {
    return `translate(${x}%, ${y}%) scale(${z})`;
  }
  // Use one plane, even when the second print hasn't arrived. Only the
  // sampled patch gains resolution when the larger source decodes.
  function mountPhoto(frame, base) {
    const lens = document.createElement("span");
    lens.className = "lens";
    frame.append(lens);
    lens.append(base);
    const light = document.createElement("span");
    light.className = "coachlight";
    light.setAttribute("aria-hidden", "true");
    lens.append(light);
    const reflect = () => (light.style.maskImage = `url("${base.currentSrc}")`);
    if (base.naturalWidth) reflect();
    base.onload = reflect;
    return lens;
  }
  function resolveDetail(lens, car, index) {
    if (!index || lens.querySelector('[data-print="' + index + '"]')) return;
    const patch = new Image();
    const [x, y, w, h] = prints[car.id][index - 1];
    patch.alt = "";
    patch.dataset.print = index;
    patch.style.cssText = `left:${x}%;top:${y}%;width:${w}%;height:${h}%`;
    patch.src = gallerySource(car, index, lens.closest("#room") ? 1200 : 720);
    patch.onerror = () => patch.remove();
    patch.onload = () => {
      if (lens.isConnected && !quiet())
        patch.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: 350,
          easing: ease,
        });
    };
    lens.insertBefore(patch, lens.lastChild);
  }
  function focusPhoto(lens, car, index, delay = 0, immediate = false) {
    resolveDetail(lens, car, index);
    const from = Number(lens.dataset.view || 0);
    const dest = framing(car, index);
    if (from === index && !immediate) return;
    const frames = [];
    if (lens.flight) {
      frames.push(getComputedStyle(lens).transform);
      lens.flight.cancel();
    } else {
      const src = framing(car, from);
      frames.push(pose(src));
      if (from && index) {
        // Ease the lens back from the paintwork while crossing the body.
        for (let i = 1; i < 16; i++) {
          const p = i / 16;
          const retreat = 1 - 0.32 * Math.sin(Math.PI * p) ** 2;
          frames.push(
            pose(
              src.map((a, k) => {
                const full = overview[k];
                return full + (a * (1 - p) + dest[k] * p - full) * retreat;
              }),
            ),
          );
        }
      }
    }
    lens.dataset.view = index;
    lens.style.transform = pose(dest);
    if (quiet() || immediate) return;
    frames.push(pose(dest));
    const move = lens.animate(
      { transform: frames },
      { duration: from && index ? 1120 : 930, delay, easing: glide, fill: "backwards" },
    );
    lens.flight = move;
    move.onfinish = move.oncancel = () => {
      if (lens.flight === move) lens.flight = null;
    };
  }

  // Match the stock negative to the viewing room. Nothing underneath the
  // dialog needs to move. Long scrolled records close in place.
  let origin,
    closing = false;
  const inFrame = (el) => {
    const r = el?.getBoundingClientRect();
    return r && r.width && r.bottom > 60 && r.top < innerHeight - 50;
  };
  function transitionRoom(leaving = false) {
    const plate = find(".room-plate", room);
    const transfer = plate && inFrame(origin) && inFrame(plate);
    const duration = leaving ? 410 : transfer ? 680 : 380;
    const fade = (el, delay = 0, ms = duration - delay) => {
      const opacity = leaving ? [getComputedStyle(el).opacity, 0] : [0, 1];
      return el.animate(
        { opacity },
        { duration: ms, easing: leaving ? glide : ease, delay, fill: "both" },
      );
    };
    // Fade the two sets of type on opposite sides of the exposure.
    const wash = fade(
      find(".room-wash"),
      leaving ? 160 : 0,
      leaving ? duration - 160 : 290,
    );
    if (!transfer) {
      origin?.classList.remove("in-room");
      fade(find(".room-shell"), leaving ? 0 : 170, 230);
    } else {
      const a = origin.getBoundingClientRect();
      const b =
        leaving && plate.arrival?.playState === "running"
          ? plate.destination
          : plate.getBoundingClientRect();
      const offset = `translate(${a.x - b.x}px,${a.y - b.y}px) scale(${a.width / b.width},${a.height / b.height})`;
      origin.classList.add("in-room");
      if (!leaving) {
        plate.destination = b;
        plate.arrival = plate.animate(
          { transform: [offset, "none"] },
          { duration, easing: ease },
        );
      } else {
        focusPhoto(
          find(".lens", plate),
          modalCar,
          Number(origin.querySelector(".lens").dataset.view || 0),
        );
        const flight = find(".lens", plate).flight;
        if (flight) {
          flight.effect.updateTiming({ delay: 0, duration: duration - 30 });
        }
        plate.animate(
          { transform: [getComputedStyle(plate).transform, offset] },
          { duration, easing: glide, fill: "forwards" },
        );
      }
      list(
        ".room-head, .thumbs, .room-ledger, .finance, .room-plate button",
        room,
      ).forEach((el) => fade(el, leaving ? 0 : 210, leaving ? 175 : 470));
    }
    if (leaving) {
      wash.finished.then(
        () => {
          origin?.classList.remove("in-room");
          room.close();
        },
        () => {},
      );
    }
  }
  function dismiss() {
    if (closing || !room.open) return;
    if (quiet()) return room.close();
    closing = true;
    transitionRoom(true);
  }
  room.oncancel = (e) => {
    e.preventDefault();
    dismiss();
  };
  const visiblePlate = new IntersectionObserver((entries) => {
    for (const entry of entries)
      entry.target.classList.toggle("lit", entry.isIntersecting);
  });
  function syncLight() {
    room.classList.toggle("away", document.hidden);
    if (quiet()) {
      for (const el of list(".lens", document)) el.flight?.finish();
      if (closing) room.close();
    }
  }
  document.addEventListener("visibilitychange", syncLight);
  document.addEventListener("motionpreference", syncLight);
  function setRoomPhoto(i, delay = 0, immediate = false) {
    if (!modalCar || closing) return;
    modalIndex = (i + 3) % 3;
    const gallery = find(".room-gallery", room);
    focusPhoto(find(".lens", gallery), modalCar, modalIndex, delay, immediate);
    gallery.style.setProperty("--view", modalIndex);
    list("[data-thumb]", gallery).forEach((b, n) =>
      b.setAttribute("aria-pressed", String(n === modalIndex)),
    );
    for (const marker of list("[data-focus]", gallery)) {
      marker.hidden = !!modalIndex;
      if (!modalIndex && !quiet() && find(".lens", gallery).flight) {
        marker.animate(
          { opacity: [0, 1] },
          { duration: 310, delay: 635, fill: "backwards", easing: ease },
        );
      }
    }
    const zoom = find(".reset-view", gallery);
    zoom.hidden = !modalIndex;
    zoom.setAttribute("aria-label", modalCar.views[modalIndex] + " · Show full car");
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
    if (!modalCar || e.target.closest("select,input")) return;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      setRoomPhoto(modalIndex + (e.key === "ArrowLeft" ? -1 : 1));
      find('[data-thumb][aria-pressed="true"]', room).focus();
    }
  });
  function openCar(car, i, trigger) {
    displayRoom(car.name, trigger);
    modalCar = car;
    content.innerHTML = `<div class="room-grid">
        <div class="room-gallery">
          <div class="room-plate"></div>
          <div class="thumbs" role="group" aria-label="Photographs"></div>
        </div>
        <div class="room-ledger">
          <h3>Vehicle record</h3>
          <dl class="room-spec"></dl>
          <h3>Acquisition price</h3>
          <div class="room-prices"></div>
          <button class="btn outline room-enquire">Preview a viewing</button>
        </div>
        <section class="finance">
          <h3>Payment estimate</h3>
          <div class="finance-fields">
            <label>Down payment <output id="deposit"></output>
              <input aria-label="Down payment percentage" id="down" type="range" min="10" max="50" value="20">
            </label>
            <label>Term
              <select id="term">
                <option value="36">36 months</option>
                <option value="48">48 months</option>
                <option value="60" selected>60 months</option>
                <option value="72">72 months</option>
              </select>
            </label>
          </div>
          <p class="estimate"><output id="monthly"></output> / month</p>
          <p>Example at 6.9% APR including dealer and filing fees. Excludes taxes, title and registration. No financing offer.</p>
        </section>
      </div>`;
    const gallery = find(".room-gallery");
    gallery.style.setProperty("--vehicle-aspect", car.aspect);
    const plate = find(".room-plate", gallery);
    const base = new Image();
    base.className = "room-main";
    base.alt = find(".photo-open img", car.card).alt;
    const ready = find(".photo-open img", car.card).currentSrc;
    base.src = ready || gallerySource(car, 0, 720);
    if (!base.src.endsWith("1200.webp")) {
      const full = new Image();
      full.onload = () => {
        if (base.isConnected) base.src = full.src;
      };
      full.src = gallerySource(car, 0);
    }
    const lens = mountPhoto(plate, base);
    visiblePlate.observe(plate);
    for (let n = 0; n < 3; n++) {
      const b = document.createElement("button");
      b.dataset.thumb = n;
      const image = new Image();
      image.src = gallerySource(car, n, 720);
      image.alt = "";
      b.append(image, n ? car.views[n] : "Full car");
      b.onclick = () => setRoomPhoto(n);
      find(".thumbs", gallery).append(b);
      if (n) {
        const [x, y] = targets[car.id][n - 1];
        const marker = document.createElement("button");
        marker.dataset.focus = n;
        marker.style.left = x + "%";
        marker.style.top = y + "%";
        marker.setAttribute("aria-label", "Inspect " + car.views[n].toLowerCase());
        marker.onclick = () => {
          setRoomPhoto(n);
          b.focus({ preventScroll: true });
        };
        plate.append(marker);
      }
    }
    const reset = document.createElement("button");
    reset.className = "reset-view";
    reset.onclick = () => {
      setRoomPhoto(0);
      find("[data-thumb]", room).focus({ preventScroll: true });
    };
    plate.append(reset);
    swipe(plate, (n) => setRoomPhoto(modalIndex + n));
    origin = trigger.closest(".inventory-grid .car")?.querySelector(".photo-open");
    const match = !quiet() && inFrame(origin);
    if (match)
      focusPhoto(lens, car, Number(find(".lens", origin).dataset.view || 0), 0, true);
    setRoomPhoto(i, match ? 240 : 0, !match);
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
      find("#deposit").value = down.value + "% · " + money.format(car.total * fraction);
      find("#monthly").value = money.format(
        (car.total * (1 - fraction) * apr) / (1 - Math.pow(1 + apr, -months)),
      );
    }
    down.oninput = term.onchange = estimate;
    estimate();
    if (!quiet()) transitionRoom();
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
      "touchcancel",
      () => {
        start = null;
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
      '<div class="compare-scroll" role="region" aria-label="Vehicle comparison table" tabindex="0"><table><caption>Selected inventory on Collins Avenue</caption><thead><tr><td></td></tr></thead><tbody></tbody></table></div><button class="btn outline clear-room">Clear all vehicles</button>';
    if (!quiet()) transitionRoom();
    const tr = find("thead tr", room);
    tr.closest("table").style.setProperty("--cars", cars.length);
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
      "Engine",
      "Drivetrain",
      "Top speed",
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
      dismiss();
    };
  };
  const inventory = find(".inventory-grid");
  // While browsing, return to the filters without discarding the current selection.
  const dock = find(".call-dock");
  new IntersectionObserver(
    ([entry]) => {
      dock.href = entry.isIntersecting ? "#stock-filters" : "#collection";
      dock.textContent = entry.isIntersecting
        ? "Filter inventory"
        : "Explore the collection";
    },
    { rootMargin: "-75px 0px -75px" },
  ).observe(inventory);
  // Prepare the register as it approaches, or immediately on direct interaction.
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
        (row) => (spec[find("dt", row).textContent] = find("dd", row).textContent),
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
        const label = button.textContent.trim();
        button.setAttribute("aria-label", label + " · " + car.name);
      }
      const feeButton = find(".fee-switch", card);
      feeButton.onclick = () => {
        const expanded = feeButton.getAttribute("aria-expanded") !== "true";
        feeButton.setAttribute("aria-expanded", String(expanded));
        prices.classList.toggle("expanded", expanded);
      };
      const lens = mountPhoto(photo, img);
      const strip = find(".prints", card);
      for (let n = 1; n <= 2; n++) {
        const b = document.createElement("button");
        b.dataset.detail = n;
        b.setAttribute("aria-label", car.name + " · " + car.views[n]);
        b.setAttribute("aria-haspopup", "dialog");
        const image = new Image();
        image.alt = "";
        image.loading = "lazy";
        image.src = gallerySource(car, n, 720);
        b.append(image);
        strip.append(b);
        b.onclick = () => openCar(car, n, b);
      }
      let index = 0,
        timer;
      function change(n) {
        index = (n + 3) % 3;
        focusPhoto(lens, car, index);
        photo.setAttribute("aria-label", "View " + car.name + " · " + car.views[index]);
      }
      photo.onpointerenter = (e) => {
        if (e.pointerType !== "mouse" || !fine.matches || quiet()) return;
        clearInterval(timer);
        timer = setInterval(() => {
          if (!document.hidden && !room.open && !quiet() && photo.closest(".lit"))
            change(index + 1);
        }, 4800);
      };
      photo.onpointerleave = () => {
        clearInterval(timer);
        if (fine.matches && !room.open) change(0);
      };
      swipe(photo, (n) => change(index + n));
      photo.setAttribute("aria-haspopup", "dialog");
      photo.onclick = () => openCar(car, index, photo);
      find("[data-open]", card).onclick = (e) => openCar(car, index, e.currentTarget);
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
  for (const button of list("#showcase .vehicle-record, #showcase .car-image")) {
    button.onclick = () => {
      prepareInventory();
      const car = vehicles.get(button.closest(".car").dataset.id);
      openCar(car, Number(button.dataset.view || 0), button);
    };
  }
})();
