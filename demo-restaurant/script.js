// A table can put together a sample meal without starting an order or supplying contact details.
(() => {
  const menu = document.querySelector("#meal"),
    note = document.querySelector("#dinner-note");
  const dishes = [...document.querySelectorAll(".dish")].map((row) => {
    const name = row.querySelector("h4").textContent;
    const price = Number(row.querySelector("strong").textContent.slice(1));
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-label", name + " · $" + price);
    button.setAttribute("aria-pressed", "false");
    button.append(document.createElement("span"));
    button.firstChild.textContent = "+";
    row.append(button);
    // The whole row accepts a tap, while dish descriptions can still be selected.
    row.addEventListener("click", (event) => {
      if (!button.contains(event.target) && !window.getSelection()?.toString()) button.click();
    });
    button.onclick = () => {
      choose(button, button.getAttribute("aria-pressed") !== "true");
      render();
    };
    return { name, price, button };
  });
  function choose(button, selected) {
    button.setAttribute("aria-pressed", String(selected));
    button.firstChild.textContent = selected ? "−" : "+";
  }
  function render() {
    const picked = dishes.filter((d) => d.button.getAttribute("aria-pressed") === "true");
    const total = picked.reduce((sum, entry) => sum + entry.price, 0);
    menu.hidden = note.hidden = !picked.length;
    const list = picked.map((d) => d.name).join(", ");
    document.querySelector("#meal-total").textContent = note.textContent = picked.length
      ? list + " · $" + total + " before tax and tip"
      : "";
    if (!document.querySelector("#success").hidden) {
      document.querySelector("#demo-form").hidden = false;
      document.querySelector("#success").hidden = true;
    }
  }
  document.querySelector("#reset-meal").onclick = () => {
    dishes.forEach((d) => choose(d.button, false));
    render();
    dishes.at(-1).button.focus();
  };
})();
