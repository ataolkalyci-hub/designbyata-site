(() => {
  const { pick } = edition;
  const find = (s) => document.querySelector(s);
  const menu = find("#chapters");
  const opener = find("[data-chapters]");
  opener.onclick = () => {
    opener.setAttribute("aria-expanded", "true");
    menu.showModal();
  };
  menu.addEventListener("close", () => opener.setAttribute("aria-expanded", "false"));
  for (const link of menu.querySelectorAll('a[href^="#"]')) {
    link.onclick = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      menu.close();
    };
  }
  const plates = [...document.querySelectorAll("[data-plate]")];
  let current = 0;
  const dialog = find("#detail");
  const show = window.artworkViewer(
    dialog,
    (step) => open(current + step),
    () => pick("Reset zoom", "Ölçeği sıfırla"),
  );
  function open(index) {
    current = (index + plates.length) % plates.length;
    const plate = plates[current];
    const img = document.createElement("img");
    const source = plate.querySelector("img");
    img.src = source.dataset.full || source.getAttribute("src");
    img.alt = source.alt;
    img.draggable = false;
    img.className = "art";
    find("#detail-title").textContent = plate.querySelector("[data-title]").textContent;
    find("#detail-plate").textContent =
      String(current + 1).padStart(2, "0") + " / " + String(plates.length).padStart(2, "0");
    show(img, Number(source.getAttribute("width")) / Number(source.getAttribute("height")));
  }
  for (const button of document.querySelectorAll("button[data-inspect]")) {
    button.onclick = () => open(Number(button.dataset.inspect));
  }

  // The score downloads only on a deliberate first press.
  const sound = find("#sound"),
    audio = find("audio");
  let enabled = false;
  function update() {
    sound.setAttribute("aria-pressed", String(enabled));
    sound.querySelector("span").textContent = enabled
      ? pick("Sound on", "Ses açık")
      : pick("Sound off", "Ses kapalı");
    sound.setAttribute("aria-label", sound.querySelector("span").textContent);
  }
  async function sync() {
    if (enabled && !document.hidden) {
      if (!audio.hasAttribute("src")) audio.src = audio.dataset.src;
      try {
        await audio.play();
      } catch (e) {
        if (!document.hidden && e.name !== "AbortError") {
          enabled = false;
          find("#sound-note").textContent = pick("The score could not play.", "Müzik çalınamadı.");
        }
      }
    } else audio.pause();
    update();
  }
  sound.onclick = () => {
    enabled = !enabled;
    find("#sound-note").textContent = "";
    update();
    sync();
  };
  document.addEventListener("editionlanguage", update);
  document.addEventListener("visibilitychange", sync);
  window.addEventListener("pagehide", () => audio.pause());
  window.addEventListener("pageshow", sync);
  update();
})();
