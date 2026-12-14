// Service durations are not prices. Use the actual menu option, then recompute the day's last slot.
(() => {
  const service = document.getElementById("service");
  const barber = document.getElementById("preference");
  for (const link of document.querySelectorAll(".service-choice, .person-choice")) {
    const person = link.classList.contains("person-choice");
    const title = link.closest("article").querySelector("h3").textContent.replace("↗", "").trim();
    const field = person ? barber : service;
    const option = [...field.options].find((o) => o.text.split(" · ")[0] === title);
    if (!option) continue;
    link.setAttribute("aria-label", "Choose " + option.text);
    link.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      field.selectedIndex = option.index;
      field.dispatchEvent(new Event("change", { bubbles: true }));
    });
  }

  // Keep the printed ticket and the live end time tied to the validated Miami slots.
  const byId = (id) => document.getElementById(id);
  const chair = document.querySelector(".barber-chair");
  const date = byId("date");
  const time = byId("time");
  const form = byId("demo-form");
  function clock(minutes) {
    const hour = Math.floor(minutes / 60) % 12 || 12;
    const minute = String(minutes % 60).padStart(2, "0");
    return hour + ":" + minute + (minutes < 720 ? " am" : " pm");
  }

  function updateTicket() {
    const [cut, fee] = service.selectedOptions[0].text.split(" · ");
    chair.dataset.recline = service.selectedOptions[0].dataset.recline || "upright";
    const duration = service.value + " min";
    const start = Number(time.value);
    const range = time.value ? clock(start) + " – " + clock(start + Number(service.value)) : "";
    byId("duration").textContent = range ? range + " · " + duration : duration + " · " + fee;
    if (!form.hidden || !range) return;
    byId("times").textContent = range;
    byId("day").textContent = new Date(date.value + "T12:00:00Z").toLocaleDateString("en-US", {
      dateStyle: "full", timeZone: "UTC",
    });
    byId("cut").textContent = cut;
    byId("fee").textContent = fee;
    byId("artist").textContent = barber.value;
    byId("length").textContent = duration;
  }
  date.addEventListener("input", updateTicket);
  form.addEventListener("change", updateTicket);
  form.addEventListener("submit", updateTicket);
  byId("next-date").addEventListener("click", updateTicket);
  byId("restart").addEventListener("click", updateTicket);
  window.addEventListener("pageshow", updateTicket);
  updateTicket();

  const room = document.querySelector(".room img");
  function gild() {
    document.querySelector(".hero h1").style.setProperty("--sign", 'url("' + room.currentSrc + '")');
  }
  room.addEventListener("load", gild);
  if (room.complete && room.naturalWidth) gild();

  const scissors = document.querySelector(".engraving");
  const blades = scissors.querySelectorAll(".half");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  function snip() {
    if (!scissors.classList.contains("in-view") || reduced.matches || blades[0].getAnimations().length) return;
    blades.forEach((blade, index) => {
      const sign = index ? 1 : -1;
      const open = "rotate(" + sign * 12 + "deg)";
      blade.animate([
        { transform: open },
        { transform: "rotate(" + sign + "deg)", offset: .42 },
        { transform: open },
      ], { duration: 890, easing: "ease-in-out" });
    });
  }
  // demos.js already watches viewport, dialog, tab visibility and motion preference.
  new MutationObserver(() => {
    if (scissors.classList.contains("in-view")) snip();
    else blades.forEach((blade) => blade.getAnimations().forEach((motion) => motion.cancel()));
  }).observe(scissors, { attributes: true, attributeFilter: ["class"] });
  for (const choice of document.querySelectorAll(".service-choice")) {
    choice.addEventListener("pointerenter", snip);
    choice.addEventListener("focus", snip);
  }
})();
