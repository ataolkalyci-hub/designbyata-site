// Every plate has one price and one selection, shared by the list and the gallery.
(() => {
  const menu = document.querySelector("#meal");
  const note = document.querySelector("#dinner-note");
  const tally = document.querySelector("#tally");
  const viewer = document.querySelector("#lightbox");
  const recipe = viewer.querySelector(".recipe");
  const mark = viewer.querySelector("#mark-dish");
  const destination = viewer.querySelector(".plate-notes a");
  const pencil = document.querySelector("#pencil");
  const dishes = [...document.querySelectorAll(".dish")].map((row) => {
    const name = row.querySelector("h4").textContent;
    const price = row.querySelector("strong");
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-label", name + " · " + price.textContent);
    button.setAttribute("aria-pressed", "false");
    button.append(price, pencil.content.cloneNode(true));
    row.append(button);
    // Keep the descriptions selectable, but accept a tap anywhere on the row.
    row.addEventListener("click", (event) => {
      if (!button.contains(event.target) && !window.getSelection()?.toString()) button.click();
    });
    button.onclick = () => {
      button.setAttribute("aria-pressed", String(!selected(button)));
      render();
    };
    return { id: row.id, name, price: Number(price.textContent.slice(1)), button,
      ingredients: row.querySelector("p").textContent };
  });

  function selected(button) {
    return button.getAttribute("aria-pressed") === "true";
  }

  function render() {
    const picked = dishes.filter((d) => selected(d.button));
    const total = picked.reduce((sum, entry) => sum + entry.price, 0);
    const count = picked.length;
    menu.hidden = note.hidden = tally.hidden = !count;
    tally.firstElementChild.textContent = count + (count === 1 ? " dish" : " dishes") + " · $" + total;
    const list = picked.map((d) => d.name).join(", ");
    document.querySelector("#meal-total").textContent = note.textContent = count
      ? list + " · $" + total + " before tax and tip"
      : "";
    if (!document.querySelector("#success").hidden) {
      document.querySelector("#demo-form").hidden = false;
      document.querySelector("#success").hidden = true;
    }
    if (viewer.open) refreshPlate();
  }
  document.querySelector("#reset-meal").onclick = () => {
    dishes.forEach((d) => d.button.setAttribute("aria-pressed", "false"));
    render();
    dishes.at(-1).button.focus();
  };

  // Positions on the printed table, in SVG units. Reuse each setting as the party changes.
  const party = document.querySelector("#preference");
  const seats = document.querySelectorAll(".seats use");
  function setPlaces() {
    const count = party.selectedIndex + 1;
    const x = count < 4 ? 0 : 28;
    const layout = [[-x,36,0],[x,-36,180],[72,0,-90],[x,36,0],[-x,-36,180],[-72,0,90]];
    if (count === 4) layout.splice(2,1);
    seats.forEach((seat, i) => {
      const [left,top,angle] = layout[i] || [0,0,0];
      seat.style.transform = 'translate(' + left + 'px,' + top + 'px) rotate(' + angle + 'deg)';
      seat.style.opacity = i < count ? 1 : 0;
    });
  }
  setPlaces();
  party.addEventListener("change", setPlaces);
  window.addEventListener("pageshow", setPlaces);

  // The shared booking script owns the native dialog, swipe, keys and photo order.
  const photos = [...document.querySelectorAll("[data-photo]")];
  const full = viewer.querySelector("#full-photo");
  const frame = viewer.querySelector(".plate-frame");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const ease = "cubic-bezier(.22,1,.36,1)";
  let current, opener, dish, flight;

  // Move the opaque print by itself, then bring in the paper beneath it.
  function travel(closing) {
    const same = current === opener;
    const start = frame.getBoundingClientRect();
    flight?.cancel();
    viewer.classList.add("travelling");
    viewer.classList.toggle("leaving", closing);
    if (same) opener.classList.add("lent");
    const end = pose(opener);
    const away = {transform: same ? end : "translateY(12px) scale(.975)", opacity: same ? 1 : 0};
    const rest = {transform: "none", opacity: 1};
    if (closing) {
      // Closing mid-flight continues from the current frame instead of jumping to the destination.
      const box = frame.getBoundingClientRect();
      rest.transform = offset(start,box);
    }
    flight = frame.animate(closing ? [rest,away] : [away,rest], {
      duration: closing ? 480 : 780, easing: ease, fill: "both",
    });
    flight.onfinish = (event) => {
      if (event.target !== flight) return;
      if (closing) viewer.close();
      else clearFlight();
    };
  }
  function clearFlight() {
    opener?.classList.remove("lent");
    viewer.classList.remove("travelling", "leaving");
    flight?.cancel();
    flight = null;
  }

  function refreshPlate() {
    if (!dish && document.activeElement === mark) {
      viewer.querySelector("#next").focus({preventScroll: true});
    }
    mark.hidden = !dish;
    if (dish) {
      mark.classList.toggle("picked", selected(dish.button));
      mark.textContent = selected(dish.button) ? "Remove dish" : "Add to menu";
      mark.setAttribute("aria-label", mark.textContent + " · " + dish.name);
    }
    destination.firstChild.textContent = menu.hidden ? "Dinner menu " : "Choose a table ";
    destination.href = menu.hidden ? "#menu" : "#booking";
  }
  mark.onclick = () => dish?.button.click();
  destination.addEventListener("click", () => viewer.close());

  function pose(photo) {
    const from = photo.getBoundingClientRect(), to = frame.getBoundingClientRect();
    if (from.bottom <= 0 || from.top >= innerHeight) return "translateY(12px) scale(.98)";
    return offset(from,to);
  }
  function offset(from,to) {
    const dx = from.left + from.width / 2 - to.left - to.width / 2;
    const dy = from.top + from.height / 2 - to.top - to.height / 2;
    return 'translate(' + dx + 'px,' + dy + 'px) scale(' + Math.min(from.width/to.width,from.height/to.height) + ')';
  }
  function show() {
    if (!viewer.open) {
      current = null;
      clearFlight();
      return;
    }
    const index = photos.findIndex((button) => {
      const source = button.querySelector("img");
      return (source.currentSrc || source.src) === full.src;
    });
    if (index < 0) return;
    const photo = photos[index];
    if (photo === current || viewer.classList.contains("leaving")) return;
    const previous = current;
    current = photo;
    dish = dishes.find((entry) => entry.id === photo.dataset.dish);
    const title = recipe.querySelector("h2");
    title.textContent = dish?.name || "The wood oven";
    if (dish) {
      const price = document.createElement("span");
      price.className = "plate-price";
      price.textContent = "$" + dish.price;
      price.append(pencil.content.cloneNode(true));
      title.append(price);
    }
    recipe.querySelector("p").textContent = dish?.ingredients || "Before the first table is set, the kitchen lights the wood oven.";
    refreshPlate();

    // Keep the outgoing print opaque until the incoming one is decoded.
    const print = document.createElement("span");
    print.className = "plate-print";
    print.dataset.scene = photo.dataset.study;
    print.setAttribute("aria-hidden", "true");
    const copy = new Image();
    copy.src = full.src;
    print.append(copy);
    const old = frame.querySelector(".plate-print");
    if (!previous || reduced.matches) {
      frame.querySelectorAll(".plate-print").forEach((node) => node.remove());
      frame.prepend(print);
      if (!previous) opener = photo;
      if (!reduced.matches) travel(false);
      return;
    }
    const forward = index === (photos.indexOf(previous) + 1) % photos.length;
    const side = forward ? 1 : -1;
    recipe.getAnimations().forEach((a) => a.cancel());
    recipe.animate([{opacity: .4, transform: 'translateX(' + side*12 + 'px)'}, {opacity: 1, transform: "none"}],
      {duration: 550, easing: ease});

    function serve() {
      if (photo !== current || viewer.classList.contains("leaving") || !old.isConnected) return;
      frame.querySelectorAll(".plate-print").forEach((node) => { if (node !== old) node.remove(); });
      frame.prepend(print);
      if (reduced.matches) return old.remove();
      print.animate([
        {opacity: 0, transform: 'translate(' + side*10 + '%, 2%) rotate(' + side*2 + 'deg) scale(1.05)'},
        {opacity: 1, transform: "none"}
      ], {duration: 790, easing: ease}).onfinish = () => old.remove();
      old.animate([{transform: "none"}, {transform: 'translateX(' + -side*6 + '%) scale(1.04)'}],
        {duration: 790, easing: ease});
    }
    if (copy.complete) serve();
    else copy.decode().then(serve, serve);
  }
  const observer = new MutationObserver(show);
  observer.observe(full, {attributes: true, attributeFilter: ["src"]});
  observer.observe(viewer, {attributes: true, attributeFilter: ["open"]});

  function leave(event) {
    if (reduced.matches) return;
    event.preventDefault();
    event.stopPropagation();
    if (!viewer.classList.contains("leaving")) travel(true);
  }
  reduced.addEventListener("change", () => {
    if (reduced.matches) {
      for (const motion of viewer.getAnimations({subtree:true})) {
        if (Number.isFinite(motion.effect.getComputedTiming().endTime)) motion.finish();
      }
    }
  });
  viewer.addEventListener("cancel", leave);
  viewer.addEventListener("click", (event) => {
    if (event.target.closest("[data-close]")) return leave(event);
    if (event.target !== viewer) return;
    const r = viewer.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) leave(event);
  }, true);
})();
