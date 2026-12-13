(() => {
  const { pick, reduced } = edition;
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const details = $("#details"),
    message = $("#engrave"),
    size = $("#size");
  const sizing = $("#sizing"),
    diameter = $("#diameter");
  const card = $("#card"),
    save = $("#save"),
    error = $("#error");
  const loupe = $("#loupe"),
    pieces = $$(".piece");
  const selected = (name) => details.elements[name].value;
  const current = () => pieces.find((el) => el.id === selected("metal") + "-" + selected("stone"));
  const costs = { emerald: 14800, ruby: 16800, diamond: 21400 };
  const money = () =>
    (costs[selected("stone")] + (selected("metal") === "gold" ? 0 : 1800)).toLocaleString(
      pick("en-US", "tr-TR", "es-US"),
      { currency: "USD", style: "currency", currencyDisplay: "narrowSymbol", maximumFractionDigits: 0 },
    );
  const params = new URL(location.href).searchParams;
  for (const key of ["metal", "stone"]) {
    const option = $$("input[name=" + key + "]").find((x) => x.value === params.get(key));
    if (option) option.checked = true;
  }
  // Only public design options belong in this URL. The private engraving never leaves the page.
  function syncURL() {
    const url = new URL(location.href);
    for (const key of ["metal", "stone", "size"]) {
      if (selected(key)) url.searchParams.set(key, selected(key));
      else url.searchParams.delete(key);
    }
    history.replaceState(history.state, "", url);
  }
  function notice() {
    error.textContent = pick(
      "Couldn’t load the full image. Check your connection and try again.",
      "Tam boyutlu görsel yüklenemedi. Bağlantınızı kontrol edip yeniden deneyin.",
      "No fue posible cargar la imagen completa. Revisa la conexión y vuelve a intentarlo.",
    );
  }
  let visible, blend;
  async function display() {
    const next = current();
    $("#sum").textContent = money();
    error.textContent = "";
    if (visible === next) return;
    if (visible) {
      next.loading = "eager";
      try {
        await next.decode();
      } catch {
        if (next === current()) notice();
        return;
      }
      if (next !== current()) return;
    }
    blend?.cancel();
    for (const img of pieces) {
      // Keep a single, fully opaque plate beneath the incoming cut.
      // Its colour must never leak through the light box as grey.
      img.classList.toggle("underlay", img === visible && !reduced.matches);
      img.classList.toggle("chosen", img === next);
      img.setAttribute("aria-hidden", String(img !== next));
    }
    if (visible && !reduced.matches) {
      const previous = visible;
      blend = next.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 740, easing: "cubic-bezier(.22,1,.36,1)"
      });
      blend.onfinish = () => previous.classList.remove("underlay");
    }
    visible = next;
  }
  reduced.addEventListener("change", () => {
    if (reduced.matches && blend?.playState === "running") blend.finish();
  });
  edition.prepare($(".display"), () => {
    for (const img of pieces) img.loading = "eager";
  });
  details.onchange = (e) => {
    if (e.target === message) return;
    syncURL();
    display();
  };
  message.oninput = () => {
    $("#count").textContent = message.value.length + " / 16";
  };
  // Approximate internal diameters in millimetres for US sizes 4 to 12, in half steps.
  const widths = [
    14.9, 15.3, 15.7, 16.1, 16.5, 16.9, 17.3, 17.7, 18.2, 18.6, 19, 19.4, 19.8, 20.2, 20.6, 21.1, 21.5,
  ];
  const sizes = widths.map((_, n) => String(4 + n / 2));
  const decimal = (x) => Number(x).toLocaleString(pick("en-US", "tr-TR", "es-US"));
  const sizeLabel = (n) => pick("US ", "ABD ", "EE. UU. ") + decimal(n);
  const line = (n) => sizeLabel(n) + "  ·  " + decimal(widths[sizes.indexOf(n)]) + " mm";
  function populate(requested) {
    const first = size.options[0];
    size.replaceChildren(first, ...sizes.map((n) => new Option(line(n), n)));
    diameter.replaceChildren(...widths.map((d, i) => new Option(decimal(d) + " mm", sizes[i])));
    if (sizes.includes(requested)) size.value = requested;
  }
  function showSize() {
    $("#measured").textContent =
      pick("Closest size", "En yakın ölçü", "Talla más cercana") + "  ·  " + sizeLabel(diameter.value);
  }
  function guide() {
    diameter.value = size.value || "7";
    showSize();
    sizing.showModal();
    sizing.scrollTop = 0;
  }
  $("#guide").onclick = $("#top-guide").onclick = guide;
  diameter.onchange = showSize;
  $("#apply").onclick = () => {
    size.value = diameter.value;
    sizing.close();
    syncURL();
    size.focus({ preventScroll: true });
    size.scrollIntoView({ block: "center" });
  };
  // Inspect every combination with a mouse, keys or two fingers. Apply only on confirmation.
  let inspected;
  const inspect = artworkViewer(
    loupe,
    (offset) => preview(inspected + offset),
    () => pick("Reset zoom", "Sıfırla", "Restablecer"),
  );
  function preview(index) {
    inspected = (index + pieces.length) % pieces.length;
    const from = pieces[inspected];
    const image = new Image();
    image.src = from.src;
    image.alt = from.alt;
    image.draggable = false;
    $("#variant").textContent = from.alt;
    inspect(image, 1122 / 1402);
  }
  $("#explore").onclick = () => preview(pieces.indexOf(current()));
  $("#keep").onclick = () => {
    const [metal, stone] = pieces[inspected].id.split("-");
    details.elements.metal.value = metal;
    details.elements.stone.value = stone;
    loupe.close();
    display();
    syncURL();
  };
  // A local, downloadable design sheet. No account, tracking or remote form endpoint.
  const inscription = () => message.value.trim().normalize("NFC");
  function cardLines(image) {
    return [
      [pick("Setting", "Tasarım", "Diseño"), image.alt],
      [pick("Ring size", "Ölçü", "Talla"), size.value ? line(size.value) : size.options[0].text],
      [pick("Engraving", "Yazı", "Grabado"), inscription() || "—"],
      [pick("Sample price", "Örnek fiyat", "Precio ilustrativo"), money() + " USD"],
    ];
  }
  async function buildProof(source, info) {
    const image = new Image();
    image.src = source.src;
    await Promise.all([
      image.decode(),
      document.fonts.load("400 84px Garamond"),
      document.fonts.load("400 36px Inter"),
    ]);
    const page = document.createElement("canvas");
    page.width = 1440;
    page.height = 1920;
    const c = page.getContext("2d");
    c.fillStyle = "#fdf8f0";
    c.fillRect(0, 0, page.width, page.height);
    c.fillStyle = "#3a1b13";
    c.textAlign = "center";
    c.font = "400 84px Garamond,serif";
    c.fillText("MIRALBA", 720, 146);
    // Show the complete ring, with the empty suede cropped only at the edges of the square.
    c.drawImage(image, 0, 140, 1122, 1122, 294, 210, 852, 852);
    c.font = "400 91px Garamond,serif";
    c.fillText("Cove  № 1", 720, 1202);
    c.font = "400 36px Inter,sans-serif";
    c.strokeStyle = "#c4aea1";
    info.forEach(([label, text], i) => {
      const top = 1270 + i * 111;
      c.beginPath();
      c.moveTo(104, top);
      c.lineTo(1336, top);
      c.stroke();
      c.textAlign = "left";
      c.fillStyle = "#604639";
      c.fillText(label, 104, top + 68, 380);
      c.textAlign = "right";
      c.fillStyle = "#30140d";
      c.fillText(text, 1336, top + 68, 805);
    });
    c.textAlign = "center";
    c.fillStyle = "#62483a";
    c.font = "400 28px Inter,sans-serif";
    c.fillText(
      pick("Fictional jewelry concept", "Kurgusal mücevher tasarımı", "Concepto de joyería ficticio") +
        "     ·     DesignByAta     ·     Miami",
      720,
      1820,
      1150,
    );
    return new Promise((resolve, reject) =>
      page.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("image encoding failed"))),
        "image/png",
      ),
    );
  }
  let proofURL;
  card.addEventListener("close", () => {
    if (proofURL) URL.revokeObjectURL(proofURL);
    $("#proof").removeAttribute("src");
    save.removeAttribute("href");
    proofURL = null;
  });
  $("#edit").onclick = () => card.close();
  details.onsubmit = async (e) => {
    e.preventDefault();
    const submit = details.querySelector(".action");
    if (submit.disabled) return;
    const image = current(),
      info = cardLines(image);
    const token = JSON.stringify(info);
    submit.disabled = true;
    error.textContent = "";
    try {
      const blob = await buildProof(image, info);
      if (token !== JSON.stringify(cardLines(current()))) return;
      proofURL = URL.createObjectURL(blob);
      save.href = $("#proof").src = proofURL;
      $("#choices").textContent = "Miralba · Cove № 1 · " + info.map((row) => row.join(" ")).join(". ");
      card.showModal();
      card.scrollTop = 0;
    } catch {
      notice();
    } finally {
      submit.disabled = false;
    }
  };
  populate(params.get("size"));
  display();
  document.addEventListener("editionlanguage", () => {
    populate(size.value);
    display();
  });
})();
