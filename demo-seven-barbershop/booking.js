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
        "Tus datos",
        "Revisa tu reserva",
      ],
      step: "Paso",
      of: "de",
      back: "Atrás",
      next: "Continuar",
      close: "Cerrar",
      confirm: "Confirmar reserva",
      sending: "Enviando…",
      menu: "Tipo de servicio",
      promo: "Promoción",
      prices:
        "Promoción de cortes a $25. Los demás precios son orientativos y se confirman con el salón.",
      any: "Sin preferencia",
      match:
        "El salón te asignará a alguien del equipo que atienda este servicio.",
      date: "Fecha",
      time: "Hora",
      zone: "Hora local de Miami. El salón confirmará la disponibilidad.",
      today: "Hoy",
      empty: "Ya no quedan horarios para hoy. Elige otro día.",
      name: "Nombre",
      phone: "Teléfono",
      note: "Nota (opcional)",
      details: "El salón usará tu teléfono para confirmar la cita contigo.",
      service: "Servicio",
      staff: "Profesional",
      price: "Precio",
      check:
        "Comprueba los detalles. Al enviar la solicitud, el salón deberá confirmar tu cita.",
      pickService: "Elige un servicio para continuar.",
      pickTime: "Elige una hora para continuar.",
      expired: "Ese horario ya pasó. Elige una nueva fecha u hora.",
      badName: "Escribe tu nombre.",
      badPhone: "Escribe un teléfono válido con código de área.",
      fail: "No pudimos confirmar el envío. Tus datos siguen aquí. Puedes volver a intentarlo o llamar al salón.",
      inactive:
        "El correo de reservas está pendiente de activación. Conservamos tus datos aquí. Llama al salón para reservar.",
      call: "Llamar al salón",
      sent: "Solicitud enviada",
      sentNote:
        "Recibimos tu solicitud. Espera la confirmación del salón antes de dar la cita por reservada.",
      ref: "Referencia",
      receipt: "Tu solicitud",
    },
    en: {
      titles: [
        "Choose a service",
        "Choose a professional",
        "Date and time",
        "Your details",
        "Review your booking",
      ],
      step: "Step",
      of: "of",
      back: "Back",
      next: "Continue",
      close: "Close",
      confirm: "Confirm booking",
      sending: "Sending…",
      menu: "Service category",
      promo: "Special",
      prices:
        "Haircuts are on special for $25. Other prices are estimates. The shop will confirm your total.",
      any: "No preference",
      match: "The shop will match you with a specialist for this service.",
      date: "Date",
      time: "Time",
      zone: "All times are local to Miami. The shop will confirm availability.",
      today: "Today",
      empty: "There are no more times today. Choose another day.",
      name: "Name",
      phone: "Phone number",
      note: "Note (optional)",
      details:
        "The shop will use your phone number to confirm your appointment.",
      service: "Service",
      staff: "Professional",
      price: "Price",
      check:
        "Check your details. After you send the request, the shop will need to confirm your appointment.",
      pickService: "Choose a service to continue.",
      pickTime: "Choose a time to continue.",
      expired: "That time has passed. Choose a new date or time.",
      badName: "Enter your name.",
      badPhone: "Enter a valid phone number with an area code.",
      fail: "We couldn’t confirm your request was sent. Your details are still here. Try again or call the shop.",
      inactive:
        "Online requests are awaiting email activation. Your details are still here. Call the shop to book.",
      call: "Call the shop",
      sent: "Request sent",
      sentNote:
        "Your request has been received. Please wait for the shop to confirm your appointment.",
      ref: "Reference",
      receipt: "Your request",
    },
  };
  const lang = () =>
    document.documentElement.lang.startsWith("en") ? "en" : "es";
  const t = () => copy[lang()];
  const site = () => SEVEN_COPY[lang()];
  const promoCuts = ["regular", "fade", "kids"];
  const menu = [...document.querySelectorAll(".prices dt")].map((dt) => ({
    key: dt.dataset.copy,
    group: dt.closest("#bar") ? "bar" : "beauty",
    list: dt.nextElementSibling.textContent.trim(),
    promo: promoCuts.includes(dt.dataset.copy),
  }));
  const fresh = () => ({
    group: "bar",
    service: "",
    staff: "",
    date: "",
    time: null,
    name: "",
    phone: "",
    note: "",
    reference: "",
  });
  let draft = fresh(),
    step = 0,
    busy = false,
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
      last = (sunday ? 960 : 1140) - 45;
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
            draft.service = item.key;
            draft.staff = "";
          },
        );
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
    hint(site()[draft.service]);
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
      draft.date = clock.key;
      draft.time = null;
    }
    hint(t().zone);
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
    )
      hint(t().empty);
    for (const slot of slots)
      radio(
        field,
        "time",
        slot,
        clockText(slot),
        draft.time === slot,
        () => {
          draft.time = slot;
        },
        draft.date === clock.key && slot <= clock.minutes,
      );
  }
  function details() {
    hint(t().details);
    for (const key of ["name", "phone", "note"]) {
      const label = el("label", t()[key], "ap-field");
      const input = el(key === "note" ? "textarea" : "input");
      input.id = "ap-" + key;
      input.name = key;
      input.value = draft[key];
      input.maxLength = key === "note" ? 800 : key === "phone" ? 32 : 100;
      if (key !== "note") {
        input.required = true;
        input.autocomplete = key === "name" ? "name" : "tel";
        input.type = key === "phone" ? "tel" : "text";
      }
      input.oninput = () => {
        draft[key] = input.value;
        input.removeAttribute("aria-invalid");
        error.replaceChildren();
      };
      label.append(input);
      panel.append(label);
    }
  }
  function summary() {
    hint(sent ? t().sentNote : t().check);
    const receipt = el("dl", undefined, "ap-receipt");
    const rows = [
      [t().service, site()[draft.service]],
      [t().staff, draft.staff || t().any],
      [t().date, dateText(draft.date)],
      [t().time, clockText(draft.time) + " · Miami"],
      [t().price, price() + (service().promo ? " · " + t().promo : "")],
      [t().name, draft.name],
      [t().phone, draft.phone],
    ];
    if (draft.note.trim())
      rows.push([t().note.replace(/\s*\(.*/, ""), draft.note]);
    if (sent) rows.unshift([t().ref, draft.reference]);
    rows.forEach(([key, value]) => {
      const row = el("div");
      row.append(el("dt", key), el("dd", value));
      receipt.append(row);
    });
    panel.append(receipt);
  }
  function render(focus = true) {
    title.textContent = sent ? t().sent : t().titles[step];
    dialog.querySelector("#ap-step").textContent = sent
      ? t().receipt
      : t().step + " " + (step + 1) + " " + t().of + " 5";
    dialog
      .querySelectorAll(".ap-progress i")
      .forEach((bar, i) => bar.classList.toggle("filled", i <= step));
    panel.replaceChildren();
    error.replaceChildren();
    [pickService, professionals, dateTime, details, summary][step]();
    back.hidden = !step || sent;
    back.textContent = t().back;
    next.textContent = sent ? t().close : step === 4 ? t().confirm : t().next;
    if (focus) {
      body.scrollTop = 0;
      title.focus({ preventScroll: true });
    }
    if (focus && !matchMedia("(prefers-reduced-motion: reduce)").matches)
      panel.animate(
        [
          { opacity: 0.45, transform: "translateY(4px)" },
          { opacity: 1, transform: "translateY(0)" },
        ],
        { duration: 145, easing: "ease-out" },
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
  function setBusy(value) {
    busy = value;
    back.disabled = value;
    next.disabled = value;
    close.disabled = value;
    panel.setAttribute("aria-busy", String(value));
    next.textContent = value ? t().sending : t().confirm;
  }
  function reference() {
    return (
      "SV-" +
      Array.from(crypto.getRandomValues(new Uint8Array(5)), (n) =>
        n.toString(16).padStart(2, "0"),
      )
        .join("")
        .toUpperCase()
    );
  }
  async function submit() {
    if (!validTime()) {
      step = 2;
      draft.time = null;
      render();
      warn(t().expired);
      return;
    }
    if (!draft.reference) draft.reference = reference();
    const date = draft.date,
      time = clockText(draft.time, "es"),
      label = SEVEN_COPY.es[draft.service];
    const payload = {
      _subject:
        "Nueva reserva — Seven Barbershop: " + label + " " + date + " " + time,
      _template: "table",
      Referencia: draft.reference,
      Servicio: label,
      Profesional: draft.staff || "Sin preferencia",
      Fecha: date,
      "Hora (Miami)": time,
      Precio: price() + (service().promo ? " (promoción)" : ""),
      Nombre: draft.name.trim(),
      Teléfono: draft.phone.trim(),
      Nota: draft.note.trim(),
      Idioma: lang(),
    };
    setBusy(true);
    error.replaceChildren();
    const controller = new AbortController(),
      timeout = setTimeout(() => controller.abort(), 18000);
    try {
      const res = await fetch(
        "https://formsubmit.co/ajax/hello@designbyata.com",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify(payload),
          signal: controller.signal,
        },
      );
      const data = await res.json(),
        message = [data?.message, data?.error].join(" ");
      if (/activat|confirm your email|verify your email/i.test(message))
        throw new Error("inactive");
      if (
        !res.ok ||
        data?.error ||
        !(data?.success === true || data?.success === "true")
      )
        throw new Error("failed");
      sent = true;
    } catch (err) {
      error.textContent = err.message === "inactive" ? t().inactive : t().fail;
      const call = el("a", t().call, "ap-error-call");
      call.href = "tel:+13052238478";
      error.append(call);
      error.scrollIntoView({ block: "nearest" });
    } finally {
      clearTimeout(timeout);
      setBusy(false);
      if (sent) render();
    }
  }
  next.onclick = () => {
    if (busy) return;
    if (sent) {
      dialog.close();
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
      if (!draft.name.trim()) {
        warn(t().badName, panel.querySelector("#ap-name"));
        return;
      }
      const digits = draft.phone.replace(/\D/g, "");
      if (
        !/^[+\d().\s-]+$/.test(draft.phone) ||
        digits.length < 10 ||
        digits.length > 15
      ) {
        warn(t().badPhone, panel.querySelector("#ap-phone"));
        return;
      }
    }
    if (step === 4) {
      submit();
      return;
    }
    step++;
    render();
  };
  back.onclick = () => {
    if (!busy && step > 0) {
      step--;
      render();
    }
  };
  close.onclick = () => dialog.close();
  dialog.oncancel = (e) => {
    if (busy) e.preventDefault();
  };
  dialog.onclose = () => {
    if (sent) {
      draft = fresh();
      step = 0;
      sent = false;
      panel.replaceChildren();
    }
    trigger?.focus({ preventScroll: true });
  };
  for (const button of document.querySelectorAll("[data-book]")) {
    button.hidden = false;
    button.onclick = () => {
      trigger = button;
      dialog.showModal();
      render();
    };
  }
})();
