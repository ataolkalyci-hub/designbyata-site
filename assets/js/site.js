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
  const form = document.querySelector("form");
  const pack = !!form && new URLSearchParams(location.search).has("package");
  document.querySelectorAll(".locales a").forEach((link) => {
    if (pack) link.search = "?package";
    link.addEventListener("click", () => {
      link.hash = location.hash;
    });
  });
  if (!form) return;
  const copy = form.dataset,
    fields = form.elements,
    status = document.querySelector("[role=status]"),
    button = form.querySelector("button");
  form.noValidate = true;
  function interest() {
    const selected = fields.interest.selectedIndex === 3;
    fields.project.value = selected && pack ? "Aston Martin Residences Miami" : "";
    button.textContent = selected ? copy.package : initial;
  }
  const initial = button.textContent;
  if (pack) {
    fields.interest.selectedIndex = 3;
    document.querySelector(".guidance").textContent =
      "Aston Martin Residences Miami" +
      (document.documentElement.lang === "tr" ? " — " : " · ") +
      copy.notice;
    fields.source.value = location.pathname + "?package";
  }
  fields.interest.onchange = interest;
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
      interest();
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
