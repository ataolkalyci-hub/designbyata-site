(() => {
  const nav = document.querySelector(".navlinks");
  const toggle = document.querySelector(".toggle");
  const narrow = matchMedia("(max-width: 740px)");
  function setMenu(open) {
    const collapsed = narrow.matches && !open;
    nav.classList.toggle("closed", collapsed);
    nav.inert = collapsed;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
    toggle
      .querySelector("use")
      .setAttribute("href", open ? "#i-cross" : "#i-menu");
  }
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

  const viewer = document.querySelector("dialog");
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
