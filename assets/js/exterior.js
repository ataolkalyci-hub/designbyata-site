// No graphics engine or texture requests during ordinary page load.
(() => {
  const root = document.querySelector("#tower");
  const stage = root.querySelector(".viewport");
  function unavailable() {
    stage.dataset.state = "fallback";
    root
      .querySelectorAll(".presets,.hour,.pins,.model,#factCard,.placeholder")
      .forEach((el) => (el.hidden = true));
    root.querySelector(".model-cover").hidden = false;
    root.querySelector(".unsupported").hidden = false;
  }
  const near = new IntersectionObserver(
    async (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      near.disconnect();
      try {
        if (!window.WebGL2RenderingContext) return unavailable();
        const { start } = await import("./tower.js");
        await start(root, unavailable);
      } catch (e) {
        console.warn("Exterior study", e);
        unavailable();
      }
    },
    { rootMargin: "600px 0px" },
  );
  near.observe(stage);
})();
