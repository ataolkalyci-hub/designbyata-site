// The shop's menu supplies the service names and list prices in both languages.
(() => {
  const dialog = document.querySelector("#appointment");
  if (!dialog.showModal) return;
  const panel = dialog.querySelector("#ap-panel");
  const title = dialog.querySelector("h2");
  const body = dialog.querySelector(".ap-body");
  const back = dialog.querySelector("#ap-back");
  const next = dialog.querySelector("#ap-next");
  const close = dialog.querySelector("#ap-close");
  const error = dialog.querySelector("#ap-error");
  const copy = {
    es: {
      titles: [
        "Elige tu servicio",
        "¿Con quién te atiendes?",
        "Fecha y hora",
        "Revisa tu reserva",
      ],
      step: "Demo · Paso",
      of: "de",
      back: "Atrás",
      next: "Continuar",
      close: "Cerrar",
      confirm: "Ver ejemplo",
      menu: "Tipo de servicio",
      promo: "Promoción",
      prices:
        "Promoción de cortes a $25. Los demás precios son orientativos y se confirman con el salón.",
      any: "Sin preferencia",
      match:
        "El salón te asignará a alguien del equipo que atienda este servicio.",
      date: "Fecha",
      time: "Hora",
      duration: "Duración estimada de",
      zone: "Horarios de ejemplo en hora local de Miami.",
      today: "Hoy",
      empty: "Ya no quedan horarios para hoy. Elige otro día.",
      service: "Servicio",
      staff: "Profesional",
      price: "Precio",
      check: "Esta demostración no envía datos ni reserva una cita.",
      pickService: "Elige un servicio para continuar.",
      pickTime: "Elige una hora para continuar.",
      expired: "Ese horario ya pasó. Elige una nueva fecha u hora.",
      sent: "Ejemplo de cita",
      sentNote:
        "No se ha reservado ninguna cita. Para pedir una, llama al salón.",
      receipt: "Demo",
    },
    en: {
      titles: [
        "Choose a service",
        "Choose a professional",
        "Date and time",
        "Review your booking",
      ],
      step: "Demo · Step",
      of: "of",
      back: "Back",
      next: "Continue",
      close: "Close",
      confirm: "Preview booking",
      menu: "Service category",
      promo: "Special",
      prices:
        "Haircuts are on special for $25. Other prices are estimates. The shop will confirm your total.",
      any: "No preference",
      match: "The shop will match you with a specialist for this service.",
      date: "Date",
      time: "Time",
      duration: "Estimated duration of",
      zone: "Sample times, shown in Miami local time.",
      today: "Today",
      empty: "There are no more times today. Choose another day.",
      service: "Service",
      staff: "Professional",
      price: "Price",
      check: "This is a preview only. Nothing will be sent to the shop.",
      pickService: "Choose a service to continue.",
      pickTime: "Choose a time to continue.",
      expired: "That time has passed. Choose a new date or time.",
      sent: "Sample booking",
      sentNote: "No appointment was made. Call the shop for a real booking.",
      receipt: "Demo",
    },
  };
  const lang = () =>
    document.documentElement.lang.startsWith("en") ? "en" : "es";
  const t = () => copy[lang()];
  const site = () => SEVEN_COPY[lang()];
  const promoCuts = ["regular", "fade", "kids"];
  // Illustrative durations for this demo, in minutes. Real times are confirmed by phone.
  const durations = {
    regular: 30,
    fade: 45,
    beard: 30,
    design: 15,
    kids: 30,
    manicure: 45,
    pedicure: 60,
    acrylic: 90,
    gel: 90,
    brows: 30,
    classic: 90,
    hybrid: 105,
    volume: 120,
    keratin: 150,
    color: 120,
    facial: 60,
    wax: 30,
  };
  const menu = [...document.querySelectorAll(".prices dt")].map((dt) => ({
    key: dt.dataset.copy,
    duration: durations[dt.dataset.copy],
    group: dt.closest("#bar") ? "bar" : "beauty",
    list: dt.nextElementSibling.textContent.trim(),
    promo: promoCuts.includes(dt.dataset.copy),
  }));
  const fresh = () => ({
    group: document.getElementById("bar").hidden ? "beauty" : "bar",
    service: "",
    staff: "",
    date: "",
    time: null,
  });
  let draft = fresh(),
    step = 0,
    sent = false,
    trigger;
  const service = () => menu.find((item) => item.key === draft.service);
  const price = () => (service().promo ? "$25" : service().list);
  const miamiClock = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  function now() {
    const p = Object.fromEntries(
      miamiClock
        .formatToParts(new Date())
        .map(({ type, value }) => [type, value]),
    );
    return {
      key: p.year + "-" + p.month + "-" + p.day,
      minutes: Number(p.hour) * 60 + Number(p.minute),
    };
  }
  const noon = (key) => new Date(key + "T12:00:00Z");
  function days(today) {
    const date = noon(today);
    return Array.from({ length: 14 }, () => {
      const value = date.toISOString().slice(0, 10);
      date.setUTCDate(date.getUTCDate() + 1);
      return value;
    });
  }
  function schedule(key) {
    const sunday = noon(key).getUTCDay() === 0;
    const first = sunday ? 600 : 570,
      last = (sunday ? 960 : 1140) - service().duration;
    return Array.from(
      { length: (last - first) / 15 + 1 },
      (_, i) => first + i * 15,
    );
  }
  function validTime() {
    const clock = now();
    return (
      days(clock.key).includes(draft.date) &&
      schedule(draft.date).includes(draft.time) &&
      (draft.date !== clock.key || draft.time > clock.minutes)
    );
  }
  const dateText = (key) =>
    new Intl.DateTimeFormat(lang() + "-US", {
      weekday: "long",
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    }).format(noon(key));
  function clockText(minutes, language = lang()) {
    const hour = Math.floor(minutes / 60),
      mm = String(minutes % 60).padStart(2, "0");
    return language === "es"
      ? hour + ":" + mm
      : (hour % 12 || 12) + ":" + mm + (hour < 12 ? " AM" : " PM");
  }
  function el(tag, text, cls) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }
  function hint(text) {
    panel.append(el("p", text, "ap-hint"));
  }
  function group(label, cls) {
    const field = el("fieldset", undefined, "ap-options " + cls);
    field.append(
      el("legend", label, cls === "ap-times" ? "ap-label" : "ap-sr"),
    );
    panel.append(field);
    return field;
  }
  function radio(field, name, value, label, checked, change, disabled = false) {
    const wrap = el("label", undefined, "ap-option");
    const input = el("input");
    input.type = "radio";
    input.name = name;
    input.value = String(value);
    input.checked = checked;
    input.disabled = disabled;
    input.addEventListener("change", () => {
      error.replaceChildren();
      change();
    });
    wrap.append(input, el("span", label));
    field.append(wrap);
    return wrap;
  }
  function pickService() {
    const categories = el("div", undefined, "ap-categories");
    categories.setAttribute("role", "group");
    categories.setAttribute("aria-label", t().menu);
    panel.append(categories);
    for (const [key, label] of [
      ["bar", site().haircuts],
      ["beauty", site().beauty],
    ]) {
      const btn = el("button", label);
      btn.type = "button";
      btn.dataset.group = key;
      btn.setAttribute("aria-pressed", String(draft.group === key));
      btn.onclick = () => {
        if (draft.group === key) return;
        draft.group = key;
        draft.service = "";
        draft.staff = "";
        render(false);
        panel.querySelector('[data-group="' + key + '"]').focus();
      };
      categories.append(btn);
    }
    const field = group(t().service, "ap-services");
    menu
      .filter((item) => item.group === draft.group)
      .forEach((item) => {
        const option = radio(
          field,
          "service",
          item.key,
          site()[item.key],
          item.key === draft.service,
          () => {
            draft.date = "";
            draft.time = null;
            draft.service = item.key;
            draft.staff = "";
          },
        );
        option
          .querySelector("span")
          .append(el("small", " ≈ " + item.duration + " min", "ap-duration"));
        const cost = el("span", undefined, "ap-cost");
        if (item.promo) {
          cost.append(el("small", t().promo));
          if (item.list !== "$25") cost.append(el("s", item.list));
        }
        cost.append(el("b", item.promo ? "$25" : item.list));
        option.append(cost);
      });
    hint(t().prices);
  }
  function professionals() {
    const names =
      service().group === "bar"
        ? ["Richard", "Rainer", "Carlos"]
        : ["manicure", "pedicure", "acrylic", "gel", "brows"].includes(
              draft.service,
            )
          ? ["Heymis"]
          : [];
    hint([site()[draft.service], price(), service().promo ? t().promo : "",
      "≈ " + service().duration + " min"].filter(Boolean).join(" · "));
    const field = group(t().staff, "ap-staff");
    for (const name of ["", ...names])
      radio(field, "staff", name, name || t().any, draft.staff === name, () => {
        draft.staff = name;
      });
    if (!names.length) hint(t().match);
  }
  function dateTime() {
    const clock = now(),
      range = days(clock.key);
    if (!range.includes(draft.date)) {
      draft.date = schedule(clock.key).some((slot) => slot > clock.minutes)
        ? clock.key
        : range[1];
      draft.time = null;
    }
    hint(t().zone + " " + t().duration + " " + service().duration + " min.");
    const label = el("label", t().date, "ap-field");
    const select = el("select");
    select.id = "ap-date";
    for (const date of range) {
      const option = el(
        "option",
        (date === clock.key ? t().today + " · " : "") + dateText(date),
      );
      option.value = date;
      option.selected = date === draft.date;
      select.append(option);
    }
    label.append(select);
    panel.append(label);
    select.onchange = () => {
      draft.date = select.value;
      draft.time = null;
      render(false);
      panel.querySelector("select").focus();
    };
    const field = group(t().time, "ap-times");
    const slots = schedule(draft.date);
    if (
      draft.date === clock.key &&
      slots.every((slot) => slot <= clock.minutes)
    ) {
      field.remove();
      hint(t().empty);
      return;
    }
    for (const slot of slots) {
      if (draft.date === clock.key && slot <= clock.minutes) continue;
      radio(field, "time", slot, clockText(slot), draft.time === slot, () => {
        draft.time = slot;
      });
    }
  }
  function summary() {
    hint(sent ? t().sentNote : t().check);
    const receipt = el("dl", undefined, "ap-receipt");
    const rows = [
      [t().service, site()[draft.service]],
      [t().staff, draft.staff || t().any],
      [t().date, dateText(draft.date)],
      [
        t().time,
        clockText(draft.time) +
          " – " +
          clockText(draft.time + service().duration) +
          " · Miami",
      ],
      [t().price, price() + (service().promo ? " · " + t().promo : "")],
    ];
    rows.forEach(([key, value]) => {
      const row = el("div");
      row.append(el("dt", key), el("dd", value));
      receipt.append(row);
    });
    panel.append(receipt);
  }
  function render(focus = true, opening = false) {
    title.textContent = sent ? t().sent : t().titles[step];
    dialog.querySelector("#ap-step").textContent = sent
      ? t().receipt
      : t().step + " " + (step + 1) + " " + t().of + " 4";
    dialog
      .querySelectorAll(".ap-progress i")
      .forEach((bar, i) => bar.classList.toggle("filled", i <= step));
    panel.replaceChildren();
    error.replaceChildren();
    [pickService, professionals, dateTime, summary][step]();
    back.hidden = !step || sent;
    back.textContent = t().back;
    next.textContent = sent ? t().close : step === 3 ? t().confirm : t().next;
    if (focus) {
      body.scrollTop = 0;
      title.focus({ preventScroll: true });
    }
    if (focus && !opening && !matchMedia("(prefers-reduced-motion: reduce)").matches)
      panel.animate(
        [
          { opacity: .5, transform: "translateY(10px)" },
          { opacity: 1, transform: "translateY(0)" },
        ],
        { duration: 520, easing: "cubic-bezier(.22,1,.36,1)" },
      );
  }
  function warn(message, input) {
    error.textContent = message;
    if (input) {
      input.setAttribute("aria-invalid", "true");
      input.setAttribute("aria-describedby", "ap-error");
      input.focus();
    }
    error.scrollIntoView({ block: "nearest" });
  }
  next.onclick = () => {
    if (sent) {
      closeSevenSheet(dialog);
      return;
    }
    if (step === 0 && !service()) {
      warn(t().pickService);
      return;
    }
    if (step === 2 && !validTime()) {
      const picked = draft.time !== null;
      draft.time = null;
      render(false);
      warn(picked ? t().expired : t().pickTime);
      return;
    }
    if (step === 3) {
      if (!validTime()) {
        step = 2;
        draft.time = null;
        render();
        warn(t().expired);
        return;
      }
      sent = true;
      render();
      return;
    }
    step++;
    render();
  };
  back.onclick = () => {
    if (step > 0) {
      step--;
      render();
    }
  };
  close.onclick = () => closeSevenSheet(dialog);
  dialog.onclose = () => {
    if (sent) {
      draft = fresh();
      step = 0;
      sent = false;
      panel.replaceChildren();
    }
    trigger?.focus({ preventScroll: true });
  };
  document.querySelector(".tabs").addEventListener("click", syncChoice);
  document.querySelector(".tabs").addEventListener("keydown", syncChoice);
  function syncChoice() {
    if (fresh().group === draft.group) return;
    draft = fresh();
    step = 0;
  }
  function openBooking(button) {
    trigger = button;
    dialog.showModal();
    render(true, true);
  }
  for (const button of document.querySelectorAll("[data-book]")) {
    button.hidden = false;
    button.onclick = () => {
      if (!draft.service) draft = fresh();
      openBooking(button);
    };
  }

  // Choosing from the public price list is the same first step as choosing in the sheet.
  const template = document.querySelector("[data-book] svg");
  document.querySelectorAll(".prices dt").forEach((label, i) => {
    const item = menu[i];
    const button = el("button");
    button.type = "button";
    button.dataset.service = item.key;
    button.setAttribute("aria-haspopup", "dialog");
    const action = el("span", site().book, "ap-sr");
    action.dataset.copy = "book";
    const name = el("span", site()[item.key], "ap-sr");
    name.dataset.copy = item.key;
    button.append(action, name, el("small", "≈ " + item.duration + " min"),
      el("span", item.list, "cost"), template.cloneNode(true));
    label.nextElementSibling.replaceChildren(button);
    button.onclick = () => {
      if (draft.service !== item.key) draft = { ...fresh(), service: item.key, group: item.group };
      step = 1;
      openBooking(button);
    };
  });
})();
