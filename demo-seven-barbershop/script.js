(() => {
  const storageKey = "seven-barbershop-language";
  let language = "es";
  try {
    if (localStorage.getItem(storageKey) === "en") language = "en";
  } catch {
    /* Language switching also works without storage. */
  }
  const requested = new URL(location.href).searchParams.get("lang");
  if (requested === "en" || requested === "es") language = requested;
  const nav = document.querySelector(".navlinks");
  const toggle = document.querySelector(".toggle");
  const narrow = matchMedia("(max-width: 900px)");
  function setMenu(open) {
    const collapsed = narrow.matches && !open;
    nav.classList.toggle("closed", collapsed);
    nav.inert = collapsed;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute(
      "aria-label",
      open ? SEVEN_COPY[language].menuClose : SEVEN_COPY[language].menuOpen,
    );
    toggle
      .querySelector("use")
      .setAttribute("href", open ? "#i-cross" : "#i-menu");
  }
  const switcher = document.querySelector(".languages");
  function setLanguage(code) {
    language = code === "en" ? "en" : "es";
    const copy = SEVEN_COPY[language];
    document.documentElement.lang = language + "-US";
    document.querySelector('meta[property="og:locale"]').content =
      language + "_US";
    for (const el of document.querySelectorAll("[data-copy]")) {
      el.textContent = copy[el.dataset.copy];
    }
    for (const attr of [
      "aria-label",
      "title",
      "alt",
      "content",
      "data-title",
    ]) {
      const binding = "data-copy-" + attr;
      for (const el of document.querySelectorAll("[" + binding + "]")) {
        el.setAttribute(attr, copy[el.getAttribute(binding)]);
      }
    }
    for (const button of switcher.querySelectorAll("button")) {
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.lang === language),
      );
    }
    setMenu(false);
  }
  setLanguage(language);
  switcher.hidden = false;
  switcher.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-lang]");
    if (!button) return;
    setLanguage(button.dataset.lang);
    const current = new URL(location.href);
    current.searchParams.set("lang", language);
    history.replaceState(history.state, "", current);
    try {
      localStorage.setItem(storageKey, language);
    } catch {
      /* Current visit only. */
    }
  });
  toggle.hidden = false;
  document.body.classList.add("enhanced");
  setMenu(false);
  toggle.addEventListener("click", () =>
    setMenu(toggle.getAttribute("aria-expanded") !== "true"),
  );
  narrow.addEventListener("change", () => setMenu(false));
  document.addEventListener("click", (event) => {
    if (event.target.closest(".navlinks a") || !event.target.closest(".mast"))
      setMenu(false);
  });
  document.addEventListener("keydown", (event) => {
    if (
      event.key === "Escape" &&
      toggle.getAttribute("aria-expanded") === "true"
    ) {
      setMenu(false);
      toggle.focus();
    }
  });

  document.addEventListener("focusin", (event) => {
    if (
      !event.target.closest(".mast") &&
      toggle.getAttribute("aria-expanded") === "true"
    )
      setMenu(false);
  });
  const tablist = document.querySelector(".tabs");
  const tabs = [...tablist.querySelectorAll("button")];
  function selectTab(selected) {
    tabs.forEach((tab) => {
      const active = tab === selected;
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
      document.getElementById(tab.getAttribute("aria-controls")).hidden =
        !active;
    });
  }
  tablist.setAttribute("role", "tablist");
  tabs.forEach((tab, index) => {
    const panel = document.getElementById(tab.getAttribute("aria-controls"));
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", tab.id);
    panel.tabIndex = 0;
    panel.querySelector("h3").hidden = true;
    tab.setAttribute("role", "tab");
    tab.addEventListener("click", () => selectTab(tab));
    tab.addEventListener("keydown", (event) => {
      const indices = {
        ArrowLeft: (index + tabs.length - 1) % tabs.length,
        ArrowRight: (index + 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1,
      };
      if (!Object.hasOwn(indices, event.key)) return;
      event.preventDefault();
      const next = tabs[indices[event.key]];
      selectTab(next);
      next.focus();
    });
  });
  selectTab(tabs[0]);
  tablist.hidden = false;

  const viewer = document.querySelector(
    'dialog[aria-labelledby="viewer-title"]',
  );
  const image = document.getElementById("viewer-image");
  const photos = [...document.querySelectorAll(".photo")];
  let trigger;
  let current = 0;
  function showPhoto(index) {
    current = (index + photos.length) % photos.length;
    const link = photos[current];
    image.src = link.href;
    image.alt = link.querySelector("img").alt;
    document.getElementById("viewer-title").textContent = link.dataset.title;
  }
  viewer
    .querySelector(".prev")
    .addEventListener("click", () => showPhoto(current - 1));
  viewer
    .querySelector(".next")
    .addEventListener("click", () => showPhoto(current + 1));
  viewer.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    showPhoto(current + (event.key === "ArrowLeft" ? -1 : 1));
  });
  let start;
  image.addEventListener(
    "touchstart",
    (event) => {
      start = event.touches.length === 1 ? event.touches[0] : null;
    },
    { passive: true },
  );
  image.addEventListener(
    "touchend",
    (event) => {
      if (!start || event.touches.length) return;
      const end = event.changedTouches[0];
      const x = end.clientX - start.clientX;
      const y = end.clientY - start.clientY;
      if (Math.abs(x) > Math.max(48, Math.abs(y) * 1.6))
        showPhoto(current + (x < 0 ? 1 : -1));
      start = null;
    },
    { passive: true },
  );
  photos.forEach((link, index) => {
    link.addEventListener("click", (event) => {
      if (
        !viewer.showModal ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      event.preventDefault();
      trigger = link;
      showPhoto(index);
      viewer.showModal();
    });
  });
  viewer.addEventListener("click", (event) => {
    if (event.target !== viewer) return;
    const box = viewer.getBoundingClientRect();
    if (
      event.clientX < box.left ||
      event.clientX > box.right ||
      event.clientY < box.top ||
      event.clientY > box.bottom
    )
      viewer.close();
  });
  viewer.addEventListener("close", () =>
    trigger?.focus({ preventScroll: true }),
  );
})();
