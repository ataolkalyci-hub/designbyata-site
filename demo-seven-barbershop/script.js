// Keep the native modal and its focus trap in place until the print has closed.
function closeSevenSheet(dialog) {
  if (dialog.classList.contains("leaving")) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    dialog.close();
    return;
  }
  const current = getComputedStyle(dialog);
  const frames = dialog.id === "appointment" ? [
    { opacity: current.opacity, transform: current.transform },
    { opacity: 0, transform: "translateY(14px)", offset: .72 },
    { opacity: 0, transform: "translateY(14px)" },
  ] : [
    { clipPath: current.clipPath === "none" ? "inset(0)" : current.clipPath, transform: current.transform },
    { clipPath: "inset(50% 0)", transform: "translateY(8px)" },
  ];
  dialog.classList.add("leaving");
  const close = dialog.animate(frames, { duration: 360, easing: "ease-in-out", fill: "both" });
  close.onfinish = () => {
    dialog.close();
    close.cancel();
    dialog.classList.remove("leaving");
  };
}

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

  for (const cover of document.querySelectorAll("[data-category]")) {
    cover.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      document.getElementById("t-" + cover.dataset.category).click();
    });
  }

  const polish = document.querySelector('[data-study="lacquer"] img');
  function setTexture() {
    document.querySelector(".hero h1").style.setProperty("--polish", 'url("' + polish.currentSrc + '")');
  }
  polish.addEventListener("load", setTexture);
  if (polish.complete && polish.naturalWidth) setTexture();

  const proof = document.querySelector(".proof");
  proof.querySelector(".proof-choices").hidden = false;
  function bindViews(toolbar, key, select) {
    const buttons = [...toolbar.querySelectorAll("button")];
    const set = (mode) => {
      select(mode);
      buttons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset[key] === mode)));
    };
    buttons.forEach((button, i) => {
      button.addEventListener("click", () => set(button.dataset[key]));
      button.addEventListener("keydown", (event) => {
        if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
        event.preventDefault();
        event.stopPropagation();
        const offset = event.key === "ArrowRight" ? 1 : -1;
        const next = buttons[(i + offset + buttons.length) % buttons.length];
        next.focus({ preventScroll: true });
        next.click();
      });
    });
    return set;
  }
  const chooseSide = bindViews(proof.querySelector(".proof-choices"), "side", (side) => {
    proof.dataset.focus = side;
  });

  for (const sheet of document.querySelectorAll("dialog")) {
    sheet.addEventListener("cancel", (event) => {
      event.preventDefault();
      closeSevenSheet(sheet);
    });
  }
  const viewer = document.getElementById("viewer");
  const image = document.getElementById("viewer-image");
  const photos = [...document.querySelectorAll(".photo")];
  let trigger;
  let current = 0;
  let request = 0;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");

  const mount = image.closest(".mount");
  const crop = image.closest(".crop");
  const compare = viewer.querySelector(".proof-choices");
  const detail = viewer.querySelector(".detail-choices");
  const setSide = bindViews(compare, "side", (side) => {
    chooseSide(side);
    crop.dataset.focus = side;
    compare.dataset.focus = side;
  });
  const setDetail = bindViews(detail, "view", (view) => {
    crop.dataset.focus = view;
    detail.dataset.focus = view;
  });
  const anchors = { part: "56% 35%", cut: "67% 44%", nail: "42% 64%" };

  // Start with the downloaded print. The large file replaces it at the same size.
  async function showPhoto(index) {
    if (viewer.classList.contains("leaving")) return;
    const id = ++request;
    const forward = index > current;
    current = (index + photos.length) % photos.length;
    const link = photos[current];
    const thumb = link.querySelector("img");
    const isPair = proof.contains(link);
    viewer.querySelector(".outgoing")?.remove();
    if (viewer.open && !reduced.matches) {
      const old = mount.cloneNode(true);
      old.querySelector("img").removeAttribute("id");
      old.setAttribute("aria-hidden", "true");
      old.classList.add("outgoing");
      mount.after(old);
      const frame = old.animate([
        { clipPath: "inset(0%)" },
        { clipPath: forward ? "inset(0 100% 0 0)" : "inset(0 0 0 100%)" },
      ], { duration: 730, easing: "cubic-bezier(.22,1,.36,1)" });
      frame.onfinish = () => old.remove();
    }

    compare.hidden = !isPair;
    detail.hidden = isPair;
    mount.style.setProperty("--ratio", thumb.getAttribute("width") / thumb.getAttribute("height"));
    crop.style.transformOrigin = isPair ? "50% 42%" : anchors[thumb.parentElement.dataset.study];
    if (isPair) setSide(proof.dataset.focus);
    else setDetail("full");
    // A change of plate has its own transition. Set the incoming crop immediately.
    crop.getAnimations().forEach((animation) => animation.finish());
    image.src = thumb.currentSrc || thumb.src;
    image.alt = thumb.alt;
    document.getElementById("viewer-title").textContent = link.dataset.title;
    const high = new Image();
    high.src = link.href;
    try {
      await high.decode();
      if (id === request && viewer.open) image.src = high.src;
    } catch {
      // The thumbnail remains usable on a failed download.
    }
  }
  function syncLightTable() {
    viewer.classList.toggle("lit", viewer.open && !document.hidden);
  }
  document.addEventListener("visibilitychange", syncLightTable);
  viewer.querySelector("form").addEventListener("submit", (event) => {
    event.preventDefault();
    closeSevenSheet(viewer);
  });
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
  mount.addEventListener(
    "touchstart",
    (event) => {
      start = event.touches.length === 1 ? event.touches[0] : null;
    },
    { passive: true },
  );
  mount.addEventListener(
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
      syncLightTable();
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
      closeSevenSheet(viewer);
  });
  viewer.addEventListener("close", () => {
    request++;
    syncLightTable();
    viewer.querySelector(".outgoing")?.remove();
    trigger?.focus({ preventScroll: true });
  });
})();
