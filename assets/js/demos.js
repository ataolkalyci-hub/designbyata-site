// Keep the portfolio language on a round trip to a standalone demo.
(() => {
  const query = new URL(location.href).searchParams;
  const from = document.referrer && new URL(document.referrer);
  const parent = from && from.origin === location.origin &&
    from.pathname.match(/^\/(?:(tr|de|es|fr|pt)\/)?(?:projects\/)?$/);
  const locale = parent ? parent[1] || "en" : query.get("studio") || query.get("lang");
  const work = parent ? from.searchParams.get("work") : query.get("work");
  for (const link of document.querySelectorAll('a[href="/projects/#selected"], a[data-edition]')) {
    const dest = new URL(link.href);
    if (link.hasAttribute("data-edition")) {
      if (locale && /^(en|tr|de|es|fr|pt)$/.test(locale)) dest.searchParams.set("studio", locale);
    } else if (/^(tr|de|es|fr|pt)$/.test(locale)) {
      dest.pathname = "/" + locale + "/projects/";
    }
    if (work && /^(property|art|leisure|retail|grooming)$/.test(work)) dest.searchParams.set("work", work);
    link.href = dest.href;
  }
  // A single visibility clock for the neighbourhood shops. Studio and other demos have their own scenes.
  const studies = document.querySelectorAll("[data-study]");
  if (!studies.length || !window.IntersectionObserver) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const visible = new Set();
  // Alternate photographs only load on first sight, and never in reduced motion.
  const prints = document.querySelector("#other-prints");
  function sync() {
    const allowed = !document.hidden && !reduced.matches && !document.querySelector("dialog[open]");
    if (prints?.isConnected && allowed && visible.has(prints.parentElement)) {
      const mount = prints.content.cloneNode(true);
      for (const image of mount.querySelectorAll("img")) {
        const ready = () => image.parentElement?.classList.toggle("ready", !!image.naturalWidth);
        image.addEventListener("load", ready);
        image.addEventListener("error", ready);
        ready();
      }
      prints.replaceWith(mount);
    }
    for (const study of studies) {
      study.classList.toggle("in-view", allowed && visible.has(study));
    }
  }
  const observer = new IntersectionObserver((changes) => {
    for (const entry of changes) {
      if (entry.intersectionRatio > 0) visible.add(entry.target);
      else visible.delete(entry.target);
    }
    sync();
  }, {threshold: .001});
  for (const study of studies) observer.observe(study);
  const dialogs = new MutationObserver(sync);
  for (const dialog of document.querySelectorAll("dialog")) {
    dialogs.observe(dialog, { attributes: true, attributeFilter: ["open"] });
  }
  document.addEventListener("visibilitychange", sync);
  window.addEventListener("pageshow", sync);
  reduced.addEventListener("change", sync);

  const arrival = new IntersectionObserver((changes) => {
    for (const {target, isIntersecting} of changes) {
      if (!isIntersecting) continue;
      arrival.unobserve(target);
      if (!reduced.matches) target.classList.add("section-arrival");
    }
  }, {threshold: .18});
  for (const title of document.querySelectorAll("main h1, main section h2")) arrival.observe(title);
})();
