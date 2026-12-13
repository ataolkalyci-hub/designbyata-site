(() => {
  // Historic demo pages manage their own navigation and do not opt into
  // cross-document transitions. A cancelled transition still navigates.
  window.addEventListener("pageswap", (event) => {
    const transition = event.viewTransition;
    if (!transition) return;
    transition.ready.catch(() => {});
    if (event.activation?.entry?.url && new URL(event.activation.entry.url).pathname.startsWith("/demo-"))
      transition.skipTransition();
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
          menu.querySelector("summary").focus();
        }
  });
  // A dropdown must not cover links as keyboard focus moves on.
  document.addEventListener("focusin", (e) => {
    for (const menu of menus) if (!menu.contains(e.target)) menu.open = false;
  });
  window.addEventListener("pageshow", () => {
    for (const menu of menus) menu.open = false;
  });
  window.addEventListener("resize", () => {
    for (const menu of menus) if (menu.open && !menu.getClientRects().length) menu.open = false;
  });
  const filters = document.querySelector(".filters");
  if (filters) {
    const cards = [...document.querySelectorAll(".card[data-category]")];
    const options = [...filters.querySelectorAll("[data-filter]")];
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const arrivals = new Map();
    function choose(button, remember = true) {
      if (button.getAttribute("aria-pressed") === "true") return;
      const key = button.dataset.filter;
      for (const entrance of arrivals.values()) entrance.cancel();
      arrivals.clear();
      for (const option of options) option.setAttribute("aria-pressed", option === button);
      let visible = 0;
      for (const card of cards) {
        card.hidden = key !== "all" && key !== card.dataset.category;
        if (card.hidden) continue;
        if (remember && !still.matches && !card.querySelector(".frame.waiting")) {
          arrivals.set(card, card.animate(
            [{ opacity: 0.25, translate: "0 12px" }, { opacity: 1, translate: "0 0" }],
            { duration: 950, delay: Math.min(visible, 3) * 60, fill: "backwards", easing: "cubic-bezier(.22,1,.36,1)" },
          ));
        }
        visible++;
      }
      document.querySelector("#found").textContent = visible + " / " + cards.length;
      if (!remember) return;
      const current = new URL(location.href);
      if (key === "all") current.searchParams.delete("work");
      else current.searchParams.set("work", key);
      current.hash = "selected";
      history.replaceState(history.state, "", current);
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
  const dossier = fields.interest.querySelector('[data-kind="dossier"]');
  if (pack) dossier.selected = true;
  function interest() {
    const selected = dossier.selected;
    fields.project.value = selected ? "Aston Martin Residences Miami" : "";
    guidance.textContent = selected ? fields.project.value + " — " + copy.notice : general;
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
  for (const el of required) el.oninput = () => validate(el);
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
    button.disabled = true;
    form.setAttribute("aria-busy", "true");
    status.textContent = "";
    status.className = "";
    button.textContent = copy.sending;
    const abort = new AbortController(),
      timer = setTimeout(() => abort.abort(), 12000);
    try {
      const res = await fetch(form.action, {
        method: "POST",
        body: data,
        headers: { Accept: "application/json" },
        signal: abort.signal,
      });
      const result = await res.json();
      if (!res.ok || String(result.success) !== "true") throw Error();
      form.hidden = true;
      status.textContent = copy.sent;
    } catch {
      status.className = "error";
      status.textContent = copy.failed;
    } finally {
      clearTimeout(timer);
      button.disabled = false;
      form.removeAttribute("aria-busy");
      interest();
      status.focus({ preventScroll: true });
      status.scrollIntoView({ block: "center" });
    }
  };
  const vp = window.visualViewport;
  if (vp) {
    const keyboard = () =>
      form.style.setProperty("--keyboard", Math.max(0, innerHeight - vp.height - vp.offsetTop) + "px");
    vp.addEventListener("resize", keyboard);
    vp.addEventListener("scroll", keyboard);
  }
})();
