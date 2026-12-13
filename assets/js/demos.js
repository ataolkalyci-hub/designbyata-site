// Keep the portfolio language on a round trip to a standalone demo.
(() => {
  if (document.referrer) {
    const from = new URL(document.referrer);
    const locale = from.pathname.match(/^\/(tr|de|es|fr|pt)\/(?:projects\/)?$/);
    if (from.origin === location.origin && locale) {
      for (const link of document.querySelectorAll('a[href="/projects/#selected"]')) {
        link.pathname = "/" + locale[1] + "/projects/";
      }
    }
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
