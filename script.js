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
    details.append(element("summary", question), element("p", answer));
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
      headers: { "Accept": "application/json", "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal
    });
    const result = await response.json();
    if (!response.ok || ![true, "true"].includes(result.success)) throw new Error("Unconfirmed submission");
    form.reset();
    formState = "success";
  } catch {
    formState = "error";
  } finally {
    clearTimeout(timeout);
    renderFormState();
  }
});

// The compact header is a disclosure. With JavaScript unavailable the links stay visible.
const navToggle = document.querySelector(".menu-toggle");
const navigation = document.getElementById(navToggle.getAttribute("aria-controls"));
const compactHeader = window.matchMedia("(max-width: 960px)");
function showNavigation(open) {
  navToggle.hidden = !compactHeader.matches;
  navToggle.setAttribute("aria-expanded", String(compactHeader.matches && open));
  navigation.hidden = compactHeader.matches && !open;
}
showNavigation(false);
compactHeader.addEventListener("change", () => showNavigation(false));
navToggle.addEventListener("click", () => showNavigation(navigation.hidden));
navigation.addEventListener("click", event => {
  const link = event.target.closest('a[href^="#"]');
  if (!compactHeader.matches || !link) return;
  showNavigation(false);
  const target = document.getElementById(link.hash.slice(1));
  if (target) {
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
  }
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && compactHeader.matches && !navigation.hidden) {
    showNavigation(false);
    navToggle.focus();
  }
});
