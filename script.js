const menu = document.querySelector("#language");
const form = document.querySelector("#inquiry");
const send = form.querySelector("button");
const statusLine = form.querySelector(".form-status");
const inputs = [...form.querySelectorAll("input:not([type=hidden]), textarea")];
const storageKey = "designbyata-language";
let language = "en";
let formState = "";
const issues = new Map();

function element(tag, text, className) {
  const item = document.createElement(tag);
  if (text) item.textContent = text;
  if (className) item.className = className;
  return item;
}

function icon(name) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("class", "icon");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  svg.setAttribute("viewBox", "0 0 24 24");
  const use = document.createElementNS(ns, "use");
  use.setAttribute("href", "#i-" + name);
  svg.append(use);
  return svg;
}

function renderNavigation(copy) {
  const nav = document.querySelector("#nav");
  nav.setAttribute("aria-label", copy.navigation);
  const links = copy.nav.map((text, index) => {
    const link = element("a", text);
    link.href = CONTENT.navTargets[index];
    return link;
  });
  const contact = element("a", copy.form.contact, "button compact");
  contact.href = "#iletisim";
  contact.append(icon("right"));
  nav.replaceChildren(...links, contact);
}

function renderProjects(copy) {
  const projects = CONTENT.projects.map((project, index) => {
    const details = copy.demos.items[index];
    const card = element("a", "", "project");
    card.href = project.href;
    const frame = element("div", "", "preview");
    const image = element("img");
    image.alt = "";
    image.loading = "lazy";
    image.decoding = "async";
    image.width = 960;
    image.height = 570;
    image.sizes = "(max-width: 700px) 85vw, 42vw";
    const base = "./images/" + project.preview + "-";
    image.srcset = base + "608.webp 608w, " + base + "960.webp 960w";
    image.src = base + "608.webp";
    frame.append(image);
    card.append(frame, element("p", details.type, "type"), element("h3", project.name),
      element("p", details.description, "blurb"), element("span", copy.demos.open, "project-action"));
    card.lastElementChild.append(icon("out"));
    return card;
  });
  document.querySelector("#projects").replaceChildren(...projects);
}

function renderSections(copy) {
  document.querySelector("#services").replaceChildren(...copy.services.items.map(service => {
    const item = element("article");
    item.append(element("h3", service.title), element("p", service.text));
    return item;
  }));
  document.querySelector("#steps").replaceChildren(...copy.process.steps.map(step => {
    const item = element("li");
    item.append(element("h3", step.title), element("p", step.body));
    return item;
  }));
  const questions = document.querySelector("#questions");
  const expanded = [...questions.children].map(details => details.open);
  questions.replaceChildren(...copy.faq.questions.map(([question, answer], index) => {
    const details = element("details");
    details.open = Boolean(expanded[index]);
    const summary = element("summary", question);
    summary.append(icon("chevron"));
    details.append(summary, element("p", answer));
    return details;
  }));
}

function renderFormState() {
  const labels = CONTENT.languages[language].form;
  const pending = formState === "sending";
  send.disabled = pending;
  for (const input of inputs) {
    input.readOnly = pending;
    if (!input.required) continue;
    const issue = issues.get(input.name);
    input.setAttribute("aria-invalid", String(Boolean(issue)));
    document.getElementById("error-" + input.name).textContent = issue ? labels[issue] : "";
  }
  send.textContent = pending ? labels.sending : labels.send;
  statusLine.textContent = formState ? labels[formState] : "";
}

function setLanguage(code) {
  language = Object.hasOwn(CONTENT.languages, code) ? code : "en";
  const copy = CONTENT.languages[language];
  menu.value = language;
  document.documentElement.lang = copy.tag;
  document.title = copy.title;
  document.querySelector('meta[name="description"]').content = copy.description;
  document.querySelector('meta[property="og:title"]').content = copy.title;
  document.querySelector('meta[property="og:description"]').content = copy.description;
  for (const node of document.querySelectorAll("[data-copy]")) {
    node.textContent = node.dataset.copy.split(".").reduce((obj, key) => obj[key], copy);
  }
  const floater = document.querySelector(".wa-float");
  floater.setAttribute("aria-label", copy.form.whatsapp);
  floater.title = copy.form.whatsapp;
  renderNavigation(copy);
  renderProjects(copy);
  renderSections(copy);
  renderFormState();
}

document.querySelector(".hero-project-name").textContent = CONTENT.projects[1].name;
document.querySelector(".hero-project").href = CONTENT.projects[1].href;
for (const node of document.querySelectorAll("[data-shared]")) node.textContent = CONTENT[node.dataset.shared];
for (const link of document.querySelectorAll("[data-wa]")) link.href = CONTENT.whatsapp;
for (const [code, locale] of Object.entries(CONTENT.languages)) {
  const option = new Option(locale.autonym, code);
  option.lang = locale.tag;
  menu.add(option);
}
try { language = localStorage.getItem(storageKey) || "en"; } catch { /* Storage is optional. */ }
setLanguage(language);
menu.addEventListener("change", () => {
  setLanguage(menu.value);
  try { localStorage.setItem(storageKey, language); } catch { /* Retain the choice for this visit. */ }
});

function checkField(input) {
  let issue;
  if (input.required && !input.value.trim()) issue = "required";
  else if (input.validity.typeMismatch) issue = "invalidEmail";
  if (issue) issues.set(input.name, issue);
  else issues.delete(input.name);
}

// Native validation and the form action remain available without JavaScript.
form.noValidate = true;
form.addEventListener("input", event => {
  if (issues.has(event.target.name)) checkField(event.target);
  if (formState !== "sending") formState = "";
  renderFormState();
});
form.addEventListener("submit", async event => {
  event.preventDefault();
  if (formState === "sending") return;
  inputs.forEach(checkField);
  if (issues.size) {
    formState = "";
    renderFormState();
    inputs.find(input => issues.has(input.name)).focus();
    return;
  }
  const payload = Object.fromEntries(new FormData(form));
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  formState = "sending";
  renderFormState();
  try {
    const response = await fetch("https://formsubmit.co/ajax/" + CONTENT.email, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify(payload),
      signal: controller.signal
    });
    const result = await response.json();
    if (response.ok && (result?.success === true || result?.success === "true")) {
      form.reset();
      formState = "success";
    } else {
      // FormSubmit can return HTTP 200 for an unactivated form. Keep the draft for retry.
      formState = "error";
    }
  } catch {
    formState = "error";
  } finally {
    clearTimeout(timeout);
    renderFormState();
  }
});

// Keep native fragment URLs, focus and history while controlling the duration of an in-page trip.
const compactHeader = matchMedia("(max-width: 960px)");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
const navToggle = document.querySelector(".menu-toggle");
const navigation = document.getElementById(navToggle.getAttribute("aria-controls"));
let menuAnimation;
let scrollFrame;

function setMenu(open, animate = true) {
  if (menuAnimation) menuAnimation.cancel();
  navToggle.hidden = !compactHeader.matches;
  navToggle.setAttribute("aria-expanded", String(compactHeader.matches && open));
  navigation.inert = compactHeader.matches && !open;
  if (!compactHeader.matches || !animate || reduceMotion.matches) {
    navigation.hidden = navigation.inert;
    return;
  }
  navigation.hidden = false;
  const closed = { opacity: 0, transform: "translateY(-12px)", clipPath: "inset(0 0 22% 0)" };
  const shown = { opacity: 1, transform: "translateY(0)", clipPath: "inset(0)" };
  menuAnimation = navigation.animate(open ? [closed, shown] : [shown, closed], {
    duration: open ? 180 : 135, easing: "cubic-bezier(.2,.75,.2,1)"
  });
  menuAnimation.onfinish = () => { navigation.hidden = navigation.inert; };
}

document.documentElement.classList.add("motion-ready");
setMenu(false, false);
compactHeader.addEventListener("change", () => setMenu(false, false));
navToggle.addEventListener("click", () => setMenu(navToggle.getAttribute("aria-expanded") === "false"));
document.addEventListener("pointerdown", event => {
  if (navToggle.getAttribute("aria-expanded") === "true" && !event.target.closest("header")) setMenu(false);
});
document.addEventListener("focusin", event => {
  if (navToggle.getAttribute("aria-expanded") === "true" && !event.target.closest("header")) setMenu(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && navToggle.getAttribute("aria-expanded") === "true") {
    setMenu(false);
    navToggle.focus({ preventScroll: true });
  }
});

function stopSlide() { cancelAnimationFrame(scrollFrame); }
for (const event of ["wheel", "touchstart", "pointerdown", "popstate", "pagehide"]) {
  window.addEventListener(event, stopSlide, { passive: true });
}
window.addEventListener("keydown", event => {
  if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(event.key)) stopSlide();
});

function slideTo(target) {
  stopSlide();
  const from = window.scrollY;
  const inset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  const max = document.scrollingElement.scrollHeight - document.documentElement.clientHeight;
  const to = Math.max(0, Math.min(max, target.getBoundingClientRect().top + from - inset));
  const travel = to - from;
  if (reduceMotion.matches || Math.abs(travel) < 2) {
    window.scrollTo(0, to);
    return;
  }
  const duration = Math.min(340, 190 + Math.abs(travel) * .06);
  const start = performance.now();
  function step(now) {
    const t = reduceMotion.matches ? 1 : Math.min(1, Math.max(0, (now - start) / duration));
    window.scrollTo(0, from + travel * (1 - (1 - t) ** 3));
    if (t < 1) scrollFrame = requestAnimationFrame(step);
  }
  scrollFrame = requestAnimationFrame(step);
}

document.addEventListener("click", event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
  const target = document.getElementById(link.hash.slice(1));
  if (!target) return;
  event.preventDefault();
  if (navToggle.getAttribute("aria-expanded") === "true") setMenu(false);
  if (location.hash !== link.hash) history.pushState(null, "", link.hash);
  if (!target.hasAttribute("tabindex")) target.tabIndex = -1;
  target.focus({ preventScroll: true });
  slideTo(target);
});

// Animate only newly encountered section headings. Content is visible without observers or JS.
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      if (!reduceMotion.matches) target.classList.add("section-arrival");
    }
  });
  for (const heading of document.querySelectorAll("main section h2")) {
    if (heading.getBoundingClientRect().top >= innerHeight) observer.observe(heading);
  }
}
reduceMotion.addEventListener("change", () => {
  if (reduceMotion.matches) {
    setMenu(navToggle.getAttribute("aria-expanded") === "true", false);
  }
});
