// A sliding sheet of tracing paper, a service index and three facing prints.
(() => {
  const { reduced, watchVisible } = window.studioMotion;
  const ease = "cubic-bezier(.22,1,.36,1)";
  const board = document.querySelector(".registration");
  if (board) {
    const range = board.querySelector("input");
    const paper = board.querySelector(".vellum");
    const rule = board.querySelector(".ruler");
    const needle = board.querySelector(".needle");
    const stops = [...board.querySelectorAll("[data-stop]")];
    const rest = range.valueAsNumber;
    let sweep, touched = false;
    function set(value) {
      range.value = value;
      board.style.setProperty("--reveal", value + "%");
      range.setAttribute("aria-valuetext", stops[0].textContent + " " + (100 - value) +
        "% · " + stops[1].textContent + " " + value + "%");
      for (const button of stops) button.setAttribute("aria-pressed", String(+button.dataset.stop === value));
    }
    function interrupt() {
      touched = true;
      if (!sweep) return;
      const { from, to, edge, grip, sheet } = sweep;
      const progress = edge.effect.getComputedTiming().progress ?? 1;
      set(Math.round(from + (to - from) * progress));
      edge.cancel();
      grip.cancel();
      sheet.cancel();
      sweep = null;
    }
    function slide(from, to, intro = false) {
      set(to);
      if (reduced.matches || from === to || document.hidden) return;
      const timing = { duration: intro ? 2650 : 1100, easing: intro ? window.studioMotion.wave : ease };
      // Centre the grip on the seam, keeping both arrows in view at the edges.
      const track = [from, to].map(v => ({ transform: 'translateX(' + v + '%)' }));
      const edge = needle.animate(track, timing);
      const grip = rule.animate([from, to].map(v => ({
        transform: 'translateX(clamp(0%, ' + v + '% - 24px, 100% - 48px))'
      })), timing);
      const sheet = paper.animate([from, to].map(v => ({ clipPath: 'inset(0 0 0 ' + v + '%)' })), timing);
      sweep = { from, to, sheet, edge, grip };
      edge.onfinish = () => { if (sweep?.edge === edge) sweep = null; };
    }
    set(reduced.matches ? rest : 31);
    range.hidden = rule.hidden = needle.hidden = board.querySelector(".proof-controls").hidden = false;
    range.addEventListener("pointerdown", interrupt);
    range.addEventListener("keydown", interrupt);
    range.addEventListener("input", () => {
      const value = range.valueAsNumber;
      interrupt();
      set(value);
    });
    for (const button of stops) {
      button.addEventListener("click", () => {
        interrupt();
        const to = Number(button.dataset.stop);
        slide(range.valueAsNumber, to === range.valueAsNumber ? rest : to);
      });
    }
    const observe = watchVisible(([entry]) => {
      if (entry.isIntersecting && !touched) {
        touched = true;
        slide(range.valueAsNumber, rest, true);
      }
    }, 0);
    observe(board);
  }

  const book = document.querySelector(".book");
  if (book) {
    const leaves = [...book.querySelectorAll(".leaf")];
    const list = document.createElement("div");
    list.className = "subjects";
    list.setAttribute("role", "tablist");
    list.setAttribute("aria-orientation", "vertical");
    list.setAttribute("aria-labelledby", "index-heading");
    book.prepend(list);
    let current, turning, version = 0;
    const tabs = leaves.map((leaf, i) => {
      const button = document.createElement("button");
      const title = leaf.querySelector("h3");
      button.id = "read-" + leaf.id;
      button.type = "button";
      button.textContent = title.textContent;
      button.setAttribute("role", "tab");
      button.setAttribute("aria-controls", leaf.id);
      leaf.setAttribute("role", "tabpanel");
      leaf.setAttribute("aria-labelledby", button.id);
      leaf.querySelector(".leaf-copy").tabIndex = 0;
      title.hidden = leaf.hidden = true;
      list.append(button);
      button.addEventListener("click", () => select(i));
      button.addEventListener("keydown", (event) => {
        const last = leaves.length - 1;
        const index = { ArrowUp: i ? i - 1 : last, ArrowDown: i === last ? 0 : i + 1, Home: 0, End: last }[event.key];
        if (index == null) return;
        event.preventDefault();
        tabs[index].focus();
        select(index);
      });
      return button;
    });
    function finishTurn() {
      if (!turning) return;
      turning.page.hidden = true;
      turning.page.classList.remove("turning");
      turning.animation.cancel();
      turning = null;
    }
    async function select(index, animate = true) {
      const request = ++version;
      const next = leaves[index];
      if (next === current) return;
      if (current && animate) {
        const photo = next.querySelector("img");
        photo.loading = "eager";
        try { await photo.decode(); } catch { /* Keep the text and links accessible. */ }
        if (request !== version) return;
      }
      finishTurn();
      const previous = current;
      current = next;
      tabs.forEach((tab, i) => {
        tab.tabIndex = i === index ? 0 : -1;
        tab.setAttribute("aria-selected", String(i === index));
      });
      next.hidden = next.inert = false;
      if (!previous) return;
      if (animate && (location.hash === "#services" || leaves.some(page => "#" + page.id === location.hash)))
        history.replaceState(history.state, "", "#" + next.id);
      if (reduced.matches || !animate) {
        previous.hidden = true;
        return;
      }
      previous.inert = true;
      previous.classList.add("turning");
      const end = index > leaves.indexOf(previous) ? "inset(0 100% 0 0)" : "inset(0 0 0 100%)";
      const animation = previous.querySelector(".proof-view").animate(
        [{clipPath:"inset(0)"}, {clipPath:end}], { duration: 910, easing: ease, fill:"forwards" });
      turning = { page: previous, animation };
      animation.onfinish = () => { if (turning?.animation === animation) finishTurn(); };
      next.querySelector(".leaf-copy").animate(
        [{opacity:.4, transform:"translateY(10px)"}, {opacity:1, transform:"none"}], {duration:740, easing:ease});
    }
    function openPage() {
      const index = leaves.findIndex(leaf => "#" + leaf.id === location.hash);
      if (index >= 0) {
        select(index, false);
        document.getElementById("services").scrollIntoView({behavior:"instant"});
      } else if (!current) select(0, false);
    }
    book.classList.add("bound");
    openPage();
    window.addEventListener("hashchange", openPage);
    // WebKit can restore the old, unbound article position after the index
    // has opened. Correct only a missed initial link, never a history return.
    const opening = location.hash;
    if (opening === "#" + current.id && performance.getEntriesByType("navigation")[0]?.type === "navigate") {
      let moved = false;
      const onMove = () => { moved = true; };
      for (const type of ["touchstart", "wheel", "keydown"]) window.addEventListener(type, onMove, {passive:true});
      window.addEventListener("pageshow", () => requestAnimationFrame(() => {
        for (const type of ["touchstart", "wheel", "keydown"]) window.removeEventListener(type, onMove);
        if (moved || location.hash !== opening) return;
        const rect = list.querySelector("[aria-selected=true]").getBoundingClientRect();
        if (rect.bottom < 0 || rect.top >= innerHeight)
          document.getElementById("services").scrollIntoView({behavior:"instant"});
      }), {once:true});
    }
  }

  const prints = document.querySelector(".interiors");
  if (prints) {
    const key = document.querySelector(".print-key");
    const choices = document.createElement("div");
    key.append(choices);
    const frames = [...prints.querySelectorAll("figure")];
    function show(index) {
      frames.forEach((frame, i) => {
        const x = i <= index ? i + " * var(--small)" : (i - 1) + " * var(--small) + var(--large)";
        frame.style.setProperty("--x", "calc(" + x + ")");
        frame.style.setProperty("--width", i === index ? "var(--large)" : "var(--small)");
      });
    }
    frames.forEach((frame, i) => {
      // Slide the photographic paper independently of its moving crop.
      const carrier = document.createElement("span");
      carrier.className = "carrier";
      carrier.append(frame.querySelector(".photo"));
      const caption = frame.querySelector("figcaption");
      const radio = document.createElement("input");
      radio.type = "radio";
      radio.className = "sr";
      radio.id = "print-" + i;
      radio.name = "study";
      radio.checked = !i;
      const label = document.createElement("label");
      label.htmlFor = radio.id;
      label.textContent = caption.textContent;
      const cover = document.createElement("label");
      cover.htmlFor = radio.id;
      cover.setAttribute("aria-hidden", "true");
      frame.replaceChildren(carrier, cover);
      choices.append(radio, label);
      radio.addEventListener("change", () => {
        show(i);
      });
    });
    prints.classList.add("mounted");
    show(0);
    const open = () => prints.classList.add("unfold");
    const observe = watchVisible(([entry]) => {
      if (entry.isIntersecting && entry.intersectionRatio >= .16) open();
    }, .16);
    observe(prints);
    choices.addEventListener("focusin", open);
  }
})();
