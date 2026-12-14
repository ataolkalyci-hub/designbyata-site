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
    untouched = false;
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
  // Let the first intentional visit begin with the stone in the photograph.
  // Never overwrite someone's selection, including one supplied in a link.
  let untouched = !["metal", "stone", "size"].some((key) => params.has(key));
  details.addEventListener("input", () => {
    untouched = false;
  });
  $(".invitation .action").addEventListener("click", (e) => {
    if (!untouched || reduced.matches || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    untouched = false;
    const hero = $$(".campaign")
      .reverse()
      .find((layer) => Number(layer.style.opacity) > 0.5);
    if (!hero) return;
    const clear = hero.classList.contains("diamond");
    details.elements.stone.value = clear ? "diamond" : "ruby";
    details.elements.metal.value = clear ? "platinum" : "gold";
    display();
    syncURL();
  });
  async function display(transition = !reduced.matches) {
    const next = current();
    $("#sum").textContent = money();
    error.textContent = "";
    if (visible === next) {
      if (!transition && blend?.playState === "running") blend.finish();
      return;
    }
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
      img.classList.toggle("underlay", img === visible && transition);
      img.classList.toggle("chosen", img === next);
      img.setAttribute("aria-hidden", String(img !== next));
    }
    if (visible && transition && !reduced.matches) {
      const previous = visible;
      blend = next.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 740,
        easing: "cubic-bezier(.22,1,.36,1)",
      });
      blend.onfinish = () => previous.classList.remove("underlay");
    }
    visible = next;
    lettering();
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
    lettering();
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
    // Illustrative scale. Measurements come from the user's ruler.
    $(".diagram").style.transform = "scale(" + widths[sizes.indexOf(diameter.value)] / 21.5 + ")";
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
  // Recessed lettering follows the lower ellipse of the photographed inner band.
  // The little contact print, full ring, loupe and download share its curvature.
  const inscription = () => message.value.trim().normalize("NFC");
  const stamp = document.createElement("canvas");
  stamp.className = "lettering";
  stamp.width = 880;
  stamp.height = 244;
  stamp.setAttribute("aria-hidden", "true");
  $("#explore .still").append(stamp);
  const imprint = $(".imprint");
  const closeup = imprint.querySelector("canvas");
  const segmenter = typeof Intl.Segmenter === "function" ? new Intl.Segmenter() : null;
  function engrave(ctx, name, platinum) {
    if (!name) return;
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.font = "500 48px Garamond,serif";
    const letters = segmenter ? Array.from(segmenter.segment(name), (s) => s.segment) : Array.from(name);
    const widths = letters.map((ch) => ctx.measureText(ch).width + 2.4);
    const total = widths.reduce((a, b) => a + b, 0);
    const scale = Math.min(1, 353 / total);
    let x = -total * scale * 0.5;
    letters.forEach((ch, i) => {
      const w = widths[i] * scale;
      const offset = x + w / 2;
      ctx.save();
      ctx.translate(551 + offset, 941 - 0.00093 * offset ** 2);
      ctx.rotate(Math.atan(-0.00186 * offset));
      ctx.scale(scale, Math.sqrt(scale));
      ctx.fillStyle = platinum ? "#ffffffc9" : "#fff2bfcd";
      ctx.fillText(ch, 0, 1.6);
      ctx.fillStyle = platinum ? "#242025bc" : "#4b2109cb";
      ctx.fillText(ch, 0, 0);
      ctx.restore();
      x += w;
    });
    ctx.restore();
  }
  function printBand(canvas, from) {
    const ctx = canvas.getContext("2d");
    ctx.setTransform(2, 0, 0, 2, -662, -1718);
    ctx.clearRect(331, 859, 440, 122);
    engrave(ctx, inscription(), from.id.startsWith("platinum"));
  }
  function lettering() {
    const from = current();
    const text = inscription();
    stamp.hidden = !text;
    imprint.hidden = !text || !from.naturalWidth;
    if (!text) return;
    printBand(stamp, from);
    if (imprint.hidden) return;
    const ctx = closeup.getContext("2d");
    ctx.setTransform(2, 0, 0, 2, -526, -1652);
    ctx.drawImage(from, 0, 0, 1122, 1402);
    ctx.drawImage(stamp, 331, 859, 440, 122);
  }
  document.fonts.load("500 48px Garamond").then(lettering);
  for (const piece of pieces)
    piece.addEventListener("load", () => {
      if (piece === current()) lettering();
    });

  // Keep one mount inside the shared pinch/pan viewer. The negative below it
  // changes only after decoding. Its framing survives changes of metal and cut.
  const surface = $(".surface");
  const mount = document.createElement("div");
  mount.className = "mount";
  const negative = document.createElement("div");
  negative.className = "negative";
  const engraving = stamp.cloneNode(false);
  negative.append(engraving);
  mount.append(negative);
  const presets = $$(".focus-list button");
  const targets = {
    ring: [0.5, 0.5, 1],
    stone: [0.496, 0.372, 1.95],
    rim: [0.705, 0.464, 3],
    band: [0.491, 0.657, 2.55],
  };
  const inspect = artworkViewer(
    loupe,
    (offset) => preview(inspected + offset),
    () => pick("Reset zoom", "Sıfırla", "Restablecer"),
  );
  let inspected,
    view = "",
    variant,
    request = 0,
    flight,
    dissolve;
  const lamp = cove.light(negative, "setting", () => variant?.id || "gold-emerald");
  function lightBox() {
    lamp?.(loupe.open && !document.hidden && !reduced.matches);
  }
  function indicate(name) {
    view = name;
    loupe.dataset.view = name;
    for (const button of presets) button.setAttribute("aria-pressed", button.dataset.view === name);
  }
  function focusView(name, animate = true) {
    const [u, v, power] = targets[name];
    const fit = $(".aperture").clientWidth / negative.offsetWidth;
    const mag =
      name === "stone"
        ? Math.round(Math.min(power, 1.85 * fit) * 20) / 20
        : name === "band"
          ? Math.min(power, 2.8 * fit)
          : power;
    const before = getComputedStyle(mount).transform;
    flight?.cancel();
    inspect.detail(u, v, mag);
    indicate(name);
    if (animate) travel(before, 890);
  }
  function travel(before, duration) {
    if (reduced.matches || !before || before === "none") return;
    flight?.cancel();
    flight = mount.animate([{ transform: before }, { transform: mount.style.transform }], {
      duration,
      easing: "cubic-bezier(.22,1,.36,1)",
    });
  }
  for (const button of presets) button.onclick = () => focusView(button.dataset.view);
  // The shared viewer handles pinch, pan and button state. Animate only
  // discrete changes in zoom, keeping direct drag under the fingertip.
  function manual() {
    flight?.cancel();
    indicate($("#fit").textContent === "100%" ? "ring" : "");
  }
  function beforeZoom() {
    const from = getComputedStyle(mount).transform;
    const prior = mount.style.transform;
    requestAnimationFrame(() => {
      if (!loupe.open || prior === mount.style.transform) return;
      manual();
      travel(from, 420);
    });
  }
  surface.addEventListener("pointerdown", () => flight?.cancel());
  for (const event of ["pointerup", "pointercancel"]) surface.addEventListener(event, manual);
  for (const btn of $$(".controls button[id]")) btn.addEventListener("click", beforeZoom, true);
  loupe.addEventListener(
    "keydown",
    (e) => {
      if (["+", "=", "-", "0"].includes(e.key)) beforeZoom();
      else if (e.key.startsWith("Arrow") && $("#fit").textContent !== "100%") manual();
    },
    true,
  );
  new ResizeObserver(() => {
    if (loupe.open && view) focusView(view, false);
  }).observe(surface);
  document.addEventListener("visibilitychange", lightBox);
  reduced.addEventListener("change", () => {
    if (reduced.matches) {
      flight?.cancel();
      dissolve?.cancel();
    }
    lightBox();
  });
  loupe.addEventListener("close", () => {
    ++request;
    flight?.cancel();
    dissolve?.cancel();
    lightBox();
    $("#keep").disabled = false;
    loupe.removeAttribute("aria-busy");
  });
  // Browsing is reversible. Only the confirmation button applies a preview.
  async function preview(index, initial = "ring") {
    inspected = (index + pieces.length) % pieces.length;
    const from = pieces[inspected];
    const token = ++request;
    const image = new Image();
    image.alt = from.alt;
    image.draggable = false;
    image.src = from.src;
    loupe.setAttribute("aria-busy", "true");
    $("#keep").disabled = true;
    try {
      await image.decode();
    } catch {
      if (token !== request) return;
      if (from.naturalWidth) {
        image.src = from.currentSrc;
      } else {
        loupe.removeAttribute("aria-busy");
        if (loupe.open) {
          inspected = pieces.indexOf(variant);
          $("#keep").disabled = false;
          $("#variant").textContent = pick("Image unavailable", "Görsel yüklenemedi", "Imagen no disponible");
        } else notice();
        return;
      }
    }
    if (token !== request) return;
    dissolve?.cancel();
    const previous = negative.querySelector("img:last-of-type");
    for (const stale of negative.querySelectorAll("img[aria-hidden]")) stale.remove();
    const opened = loupe.open;
    variant = from;
    $("#variant").textContent = from.alt;
    loupe.dataset.stone = from.id.split("-")[1];
    loupe.removeAttribute("aria-busy");
    $("#keep").disabled = false;
    negative.insertBefore(image, engraving);
    engraving.hidden = !inscription();
    printBand(engraving, from);
    if (opened && !reduced.matches && previous) {
      previous.setAttribute("aria-hidden", "true");
      dissolve = image.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 570,
        easing: "cubic-bezier(.22,1,.36,1)",
      });
      dissolve.onfinish = dissolve.oncancel = () => previous.remove();
    } else previous?.remove();
    if (!opened) {
      inspect(mount, 1122 / 1402);
      for (const animation of mount.getAnimations()) animation.cancel();
      focusView(initial, false);
      lightBox();
    }
  }
  $("#explore").onclick = () => preview(pieces.indexOf(current()));
  imprint.onclick = () => preview(pieces.indexOf(current()), "band");
  $("#keep").onclick = async () => {
    const [metal, stone] = variant.id.split("-");
    details.elements.metal.value = metal;
    details.elements.stone.value = stone;
    // The loupe already shows this setting. Put it under the opaque
    // surface before closing so the previous stone cannot flash back.
    await display(false);
    syncURL();
    loupe.close();
  };
  function cardLines(image) {
    return [
      [pick("Setting", "Tasarım", "Diseño"), image.alt],
      [pick("Ring size", "Ölçü", "Talla"), size.value ? line(size.value) : size.options[0].text],
      [pick("Engraving", "Yazı", "Grabado"), inscription() || "—"],
      [pick("Sample price", "Örnek fiyat", "Precio ilustrativo"), money() + " USD"],
    ];
  }
  async function buildProof(source, info) {
    const imprintText = inscription();
    const image = new Image();
    image.src = source.src;
    await Promise.all([
      image.decode(),
      document.fonts.load("400 114px Garamond"),
      document.fonts.load("italic 400 56px Garamond"),
      document.fonts.load("500 48px Garamond"),
      document.fonts.load("400 36px Inter"),
    ]);
    const page = document.createElement("canvas");
    page.width = 1440;
    page.height = 1920;
    const c = page.getContext("2d");
    c.fillStyle = "#fcf8f0";
    c.fillRect(0, 0, page.width, page.height);
    const ink = "#351710",
      edge = "#ad8963";
    c.fillStyle = ink;
    c.strokeStyle = edge;
    c.lineWidth = 1.6;
    c.stroke(new Path2D("M100 42H1340L1398 100V1820L1340 1878H100L42 1820V100Z"));
    c.save();
    c.translate(82, 69);
    c.scale(1.48, 1.48);
    c.strokeStyle = ink;
    for (const path of $$("#stamp path")) c.stroke(new Path2D(path.getAttribute("d")));
    c.restore();
    c.font = "400 66px Garamond,serif";
    c.letterSpacing = "8px";
    c.fillText("MIRALBA", 224, 150);
    c.font = "400 27px Inter,sans-serif";
    c.textAlign = "right";
    c.letterSpacing = "6px";
    c.fillText("MIAMI", 1340, 141);
    c.letterSpacing = "0px";
    // Crop only the suede. Draw the same lettering at the same optical scale.
    c.save();
    c.beginPath();
    c.rect(100, 210, 1240, 890);
    c.clip();
    c.translate(100, 210);
    c.scale(1240 / 1080, 1240 / 1080);
    c.translate(-21, -291);
    c.drawImage(image, 0, 0, 1122, 1402);
    engrave(c, imprintText, source.id.startsWith("platinum"));
    c.restore();
    c.textAlign = "left";
    c.font = "400 114px Garamond,serif";
    c.fillText("Cove", 100, 1250);
    c.font = "400 44px Garamond,serif";
    c.fillText("№ 1", 355, 1206);
    c.textAlign = "right";
    c.font = "italic 400 56px Garamond,serif";
    c.fillText(info[0][1], 1340, 1245, 832);
    c.font = "400 36px Inter,sans-serif";
    info.slice(1).forEach(([label, text], i) => {
      const top = 1315 + i * 127;
      c.beginPath();
      c.moveTo(100, top);
      c.lineTo(1340, top);
      c.stroke();
      c.textAlign = "left";
      c.fillStyle = "#674938";
      c.fillText(label, 100, top + 77, 380);
      c.textAlign = "right";
      c.fillStyle = ink;
      c.fillText(text, 1340, top + 77, 812);
    });
    c.textAlign = "center";
    c.fillStyle = "#644839";
    c.font = "400 31px Inter,sans-serif";
    c.fillText(
      pick("Fictional jewelry concept", "Kurgusal mücevher tasarımı", "Concepto de joyería ficticio") +
        "     ·     DesignByAta",
      720,
      1790,
      1190,
    );
    return new Promise((resolve, reject) =>
      page.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("image encoding failed"))), "image/png"),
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
