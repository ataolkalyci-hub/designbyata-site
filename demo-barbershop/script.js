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
})();
