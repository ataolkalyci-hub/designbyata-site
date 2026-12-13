// The standalone editions keep their own visual systems, language options and URLs.
window.edition = (() => {
  const all = (selector) => [...document.querySelectorAll(selector)];
  const languages = all("button[data-lang]");
  const initial = new URL(location.href).searchParams.get("lang");
  const supported = (id) => languages.some((btn) => btn.dataset.lang === id);
  let language = supported(initial) ? initial : "en";
  const pick = (en, tr, es) => ({ en, tr, es })[language] || en;
  const words = all("[data-tr]").map((el) => {
    const key = el.dataset.attr || (el.matches("img") ? "alt" : null);
    const text = key ? el.getAttribute(key) : el.textContent;
    return () => {
      const localized = pick(text, el.dataset.tr, el.dataset.es);
      if (key) el.setAttribute(key, localized);
      else el.textContent = localized;
    };
  });
  function apply() {
    document.documentElement.lang = language;
    for (const button of languages) button.setAttribute("aria-pressed", button.dataset.lang === language);
    for (const translate of words) translate();
    for (const link of all("a[data-edition]")) {
      const dest = new URL(link.href);
      if (language === "en") dest.searchParams.delete("lang");
      else dest.searchParams.set("lang", language);
      link.href = dest.href;
    }
    document.dispatchEvent(new Event("editionlanguage"));
  }
  for (const button of languages)
    button.onclick = () => {
      language = button.dataset.lang;
      const url = new URL(location.href);
      if (language === "en") url.searchParams.delete("lang");
      else url.searchParams.set("lang", language);
      history.replaceState(history.state, "", url);
      apply();
    };
  apply();

  // Only ambient image layers loop. A reader can always see all content without JS.
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  function sync() {
    document.documentElement.classList.toggle("inactive", document.hidden);
  }
  document.addEventListener("visibilitychange", sync);
  sync();
  if ("IntersectionObserver" in window) {
    const motions = new IntersectionObserver((entries) => {
      for (const item of entries) {
        item.target.classList.toggle("active", item.intersectionRatio >= 0.001);
      }
    }, {threshold: 0.001});
    for (const el of all("[data-live]")) motions.observe(el);
    const reveal = new IntersectionObserver(
      (entries) => {
        for (const item of entries) {
          if (!item.isIntersecting) continue;
          reveal.unobserve(item.target);
          if (reduced.matches) continue;
          const motion = item.target.animate(
            [
              { opacity: 0.1, transform: "translateY(14px)" },
              { opacity: 1, transform: "none" },
            ],
            { duration: 1050, easing: "cubic-bezier(.22,1,.36,1)" },
          );
          const stop = () => {
            if (reduced.matches) motion.cancel();
          };
          reduced.addEventListener("change", stop);
          motion.oncancel = motion.onfinish = () => reduced.removeEventListener("change", stop);
        }
      },
      { rootMargin: "0px 0px -7% 0px" },
    );
    for (const el of all("[data-reveal]")) reveal.observe(el);
  } else {
    for (const el of all("[data-live]")) el.classList.add("active");
  }
  for (const button of all("[data-close]")) button.onclick = () => button.closest("dialog").close();
  for (const dialog of all("dialog[data-dismiss]"))
    dialog.addEventListener("click", (e) => {
      if (e.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
        dialog.close();
    });
  // Warm alternate views only once their section approaches the viewport.
  function prepare(container, start) {
    if (!window.IntersectionObserver) return start();
    const watcher = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        watcher.disconnect();
        start();
      },
      { rootMargin: "640px 0px" },
    );
    watcher.observe(container);
  }
  return {
    prepare,
    pick,
    reduced,
    get lang() {
      return language;
    },
  };
})();
