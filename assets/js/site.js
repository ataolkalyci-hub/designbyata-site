(() => {
  // Navigation stays native. Name just the clicked photograph, never a
  // matching link elsewhere on the page (Kaya also appears in the header).
  let choice;
  document.addEventListener("click", event => {
    choice = event.target.closest("a.card, a.latest");
  });
  window.addEventListener("pageswap", event => {
    const transition = event.viewTransition;
    if (!transition) return;
    transition.ready.catch(() => {});
    const url = event.activation?.entry?.url;
    if (!url || !new URL(url).pathname.startsWith("/demo-")) return;
    const frame = choice?.href === url && choice.querySelector(".frame, .proof");
    const box = frame && frame.getBoundingClientRect();
    if (!box || box.top >= innerHeight || box.bottom <= 0 || !frame.querySelector("img").naturalWidth) {
      transition.skipTransition();
      return;
    }
    frame.style.viewTransitionName = "studio-print";
    const release = () => frame.style.removeProperty("view-transition-name");
    transition.finished.then(release, release);
  });
  // Match the two architectural openings only on the journey into the form.
  // A link in the header must not pull the far end of a long page into view.
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  function transfer(transition, plate) {
    if (!transition || !plate || still.matches) return;
    const box = plate.getBoundingClientRect();
    if (box.bottom <= 0 || box.top >= innerHeight) return;
    plate.style.viewTransitionName = "foyer";
    const note = plate.closest(".studio-letter")?.querySelector(".instructions");
    if (note) note.style.viewTransitionName = "letter-instructions";
    const release = () => {
      plate.style.removeProperty("view-transition-name");
      note?.style.removeProperty("view-transition-name");
    };
    transition.finished.then(release, release);
  }
  window.addEventListener("pageswap", (event) => {
    const link = document.querySelector(".reply-copy a");
    if (link && link.href === event.activation?.entry?.url)
      transfer(event.viewTransition, document.querySelector(".reply .passage"));
  });
  window.addEventListener("pagereveal", (event) => {
    // Rotating during a language change can invalidate the incoming snapshot.
    // The browser already displays the new document in this case.
    event.viewTransition?.ready.catch(error => {
      if (error.name === "AbortError") return;
      if (error.name === "InvalidStateError" && /viewport/i.test(error.message)) return;
      throw error;
    });
    const from = window.navigation?.activation?.from?.url;
    const previous = from && new URL(from).pathname;
    // Returning restores the visitor's filter and scroll position directly.
    if (previous?.startsWith("/demo-")) {
      event.viewTransition?.skipTransition();
      return;
    }
    const print = document.querySelector(".studio-letter .passage");
    if (!event.viewTransition || !print || still.matches) return;
    // A new page inherits the open door. A direct visit plays the entrance.
    print.classList.add("arrived");
    print.querySelector(".pocket-door").getAnimations().forEach(a => a.finish());
    // Language changes stay on the same form. The drawing is already in place.
    if (!previous?.endsWith("/enquiry/")) transfer(event.viewTransition, print);
  });

  const year = document.querySelector("[data-year]");
  if (year) year.textContent = new Date().getFullYear();
  const menus = [...document.querySelectorAll("header details")];
  for (const menu of menus)
    menu.ontoggle = () => {
      if (menu.open)
        menus.forEach((other) => {
          if (menu !== other) other.open = false;
        });
    };
  document.addEventListener("click", (e) =>
    menus.forEach((m) => {
      if (!m.contains(e.target)) m.open = false;
    }),
  );
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape")
      for (const menu of menus)
        if (menu.open) {
          menu.open = false;
          menu.querySelector("summary").focus({ preventScroll: true });
        }
  });
  // A dropdown must not cover links as keyboard focus moves on.
  document.addEventListener("focusin", (e) => {
    for (const menu of menus) if (!menu.contains(e.target)) menu.open = false;
  });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) for (const menu of menus) menu.open = false;
  });
  window.addEventListener("resize", () => {
    for (const menu of menus) if (menu.open && !menu.getClientRects().length) menu.open = false;
  });
  const filters = document.querySelector(".filters");
  if (filters) {
    const cards = [...document.querySelectorAll(".card[data-category]")];
    const options = [...filters.querySelectorAll("[data-filter]")];
    let turn;
    function choose(button, remember = true) {
      if (button.getAttribute("aria-pressed") === "true") return;
      const key = button.dataset.filter;
      const visible = cards.filter(card => key === "all" || key === card.dataset.category);
      const single = visible.length % 2 ? visible.at(-1) : null;
      for (const option of options) option.setAttribute("aria-pressed", option === button);
      document.querySelector("#found").textContent = visible.length + " / " + cards.length;
      function show() {
        // A later selection may have superseded this snapshot.
        if (button.getAttribute("aria-pressed") !== "true") return;
        for (const card of cards) {
          card.hidden = !visible.includes(card);
          card.classList.toggle("spread", card === single);
        }
      }
      if (!remember) return show();
      const current = new URL(location.href);
      if (key === "all") current.searchParams.delete("work");
      else current.searchParams.set("work", key);
      current.hash = "selected";
      try {
        history.replaceState(history.state, "", current);
      } catch (error) {
        // WebKit rate-limits URL changes. Keep the collection usable.
        if (error.name !== "SecurityError") throw error;
      }
      turn?.skipTransition();
      if (still.matches || !document.startViewTransition) return show();
      const page = document.documentElement;
      page.classList.add("turning", "lifting");
      const next = turn = document.startViewTransition(() => {
        if (turn !== next) return;
        page.classList.remove("lifting");
        show();
      });
      next.ready.catch(() => {});
      next.finished.then(() => {
        if (turn !== next) return;
        turn = null;
        page.classList.remove("turning", "lifting");
        // A media-query change event can be missed during a native snapshot.
        window.studioMotion?.syncPreference?.();
      });
    }
    const initial = new URL(location.href).searchParams.get("work");
    choose(options.find((option) => option.dataset.filter === initial) || options[0], false);
    for (const button of options) button.onclick = () => choose(button);
    filters.hidden = false;
  }
  const form = document.querySelector("form");
  const pack = !!form && new URLSearchParams(location.search).has("package");
  document.querySelectorAll(".locales a").forEach((link) => {
    link.addEventListener("click", () => {
      link.hash = location.hash;
      if (filters) link.search = location.search;
    });
  });
  if (!form) return;
  const copy = form.dataset,
    fields = form.elements,
    status = document.querySelector("[role=status]"),
    button = form.querySelector("button");
  form.noValidate = true;
  const initial = button.textContent;
  const guidance = document.querySelector(".guidance");
  const general = guidance.textContent;
  const envelope = document.getElementById("envelope");
  const dossier = fields.interest.querySelector('[data-kind="dossier"]');
  if (pack) dossier.selected = true;
  const prints = [...document.querySelectorAll(".studio-letter [data-subject]")];
  const ease = "cubic-bezier(.22,1,.36,1)";
  let current, version = 0;
  async function changePrint(kind) {
    const request = ++version;
    const next = prints.find(print => print.dataset.subject === kind);
    if (!next || next === current) return;
    // The select and the legal text update immediately. Keep the old print
    // underneath until the new photograph is actually decoded.
    const image = next.querySelector("img");
    image.loading = "eager";
    if (current) {
      try { await image.decode(); } catch { return; }
      if (request !== version) return;
    }
    const old = current;
    current = next;
    for (const print of prints) {
      print.getAnimations().forEach(a => a.cancel());
      print.hidden = print !== next;
      print.style.zIndex = "";
    }
    if (!old || still.matches || document.hidden) return;
    old.hidden = false;
    next.style.zIndex = "1";
    const turn = next.animate([{clipPath:"inset(0 100% 0 0)"}, {clipPath:"inset(0)"}],
      {duration:910, easing:ease});
    turn.onfinish = () => {
      if (current === next) old.hidden = true;
    };
  }
  function interest() {
    changePrint(fields.interest.selectedOptions[0].dataset.kind);
    const selected = dossier.selected;
    fields.project.value = selected ? "Aston Martin Residences Miami" : "";
    const notice = selected ? fields.project.value + " — " + copy.notice : general;
    if (guidance.textContent !== notice) {
      if (guidance.parentElement.classList.contains("instructions"))
        guidance.nextElementSibling.textContent = guidance.textContent;
      guidance.textContent = notice;
      if (!still.matches) guidance.animate([{opacity:.4}, {opacity:1}], {duration:360, easing:ease});
    }
    const current = new URL(location.href);
    if (selected) current.searchParams.set("package", "");
    else current.searchParams.delete("package");
    const query = current.search.replace(/([?&]package)=(?=&|$)/, "$1");
    fields.source.value = location.pathname + (selected ? "?package" : "");
    if (query !== location.search)
      history.replaceState(history.state, "", location.pathname + query + location.hash);
    document.querySelectorAll(".locales a").forEach((link) => (link.search = selected ? "?package" : ""));
    if (!button.disabled) button.textContent = selected ? copy.package : initial;
  }
  fields.interest.onchange = interest;
  // History restoration can update the select after the initial script runs.
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) interest();
  });
  interest();
  function validate(el) {
    const invalid = el.type === "checkbox" ? !el.checked : !el.value.trim();
    const error = invalid
      ? copy.required
      : el.type === "email" && (!el.validity.valid || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value))
        ? copy.invalid
        : "";
    el.setAttribute("aria-invalid", !!error);
    document.getElementById(el.getAttribute("aria-describedby")).textContent = error;
    return !error;
  }
  const required = [...form.querySelectorAll("[required]")];
  for (const el of required) {
    el.addEventListener("input", () => {
      if (el.hasAttribute("aria-invalid")) validate(el);
    });
  }
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (button.disabled || fields._honey.value || form.hidden) return;
    const invalid = required.filter((el) => !validate(el));
    if (invalid.length) {
      invalid[0].focus();
      invalid[0].scrollIntoView({ block: "center" });
      return;
    }
    const data = new FormData(form);
    const controls = form.querySelectorAll(".field :is(input, select, textarea)");
    for (const control of controls) control.disabled = true;
    button.disabled = true;
    form.setAttribute("aria-busy", "true");
    status.textContent = "";
    status.className = "";
    button.textContent = copy.sending;
    const abort = new AbortController(),
      timer = setTimeout(() => abort.abort(), 12000);
    let delivered = false;
    try {
      const res = await fetch(form.action, {
        method: "POST",
        body: data,
        headers: { Accept: "application/json" },
        signal: abort.signal,
      });
      const result = await res.json();
      delivered = res.ok && String(result.success) === "true";
    } catch {
      // A timeout or unreadable response keeps the entered details available.
    } finally {
      clearTimeout(timer);
      for (const control of controls) control.disabled = false;
      button.disabled = false;
      form.removeAttribute("aria-busy");
    }
    if (delivered) {
      form.hidden = true;
      status.className = "receipt";
      status.textContent = copy.sent;
      if (envelope) status.prepend(envelope.content.cloneNode(true));
      if (envelope && !still.matches) {
        status.querySelector(".note").animate(
          [{transform:"translateY(22px)"}, {transform:"none"}], {duration:1050, easing:ease});
      }
    } else {
      status.className = "error";
      const mail = document.querySelector(".study-desk .contact a").cloneNode(true);
      const [before, after] = copy.failed.split(mail.textContent);
      status.replaceChildren(before, mail, after);
    }
    interest();
    status.focus({ preventScroll: true });
    if (delivered) {
      // Keep the drawing and receipt together when the screen allows it.
      const section = form.closest(".enquiry");
      const bottom = status.getBoundingClientRect().bottom + document.querySelector("header").offsetHeight;
      const anchor = [section, section.querySelector(".passage")].find(el =>
        el && bottom - el.getBoundingClientRect().top <= innerHeight);
      (anchor || status).scrollIntoView({ block: "start", behavior: "instant" });
    } else status.scrollIntoView({ block: "nearest" });
  };
})();
