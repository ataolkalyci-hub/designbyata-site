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
  const photo = document.querySelector(".shop-view, .hero-image, .hero > .hero-photo");
  if (!photo || !window.IntersectionObserver) return;
  let visible = false;
  const sync = () => photo.classList.toggle("in-view", visible && !document.hidden);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(photo);
  document.addEventListener("visibilitychange", sync);
})();
