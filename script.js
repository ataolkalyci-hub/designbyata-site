const copy = key => key.split(".").reduce((item, part) => item[part], CONTENT);
for (const element of document.querySelectorAll("[data-copy]")) {
  element.textContent = copy(element.dataset.copy);
}
document.title = CONTENT.title;
document.querySelector('meta[name="description"]').content = CONTENT.description;
document.querySelector('meta[property="og:title"]').content = CONTENT.title;
document.querySelector('meta[property="og:description"]').content = CONTENT.description;

function makeElement(tag, text, className) {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (className) el.className = className;
  return el;
}

const nav = document.querySelector("#nav");
nav.setAttribute("aria-label", CONTENT.navigation);
for (const item of CONTENT.nav) {
  const link = makeElement("a", item.text);
  link.href = item.href;
  nav.append(link);
}

const contact = CONTENT.contact;
for (const link of document.querySelectorAll("[data-contact]")) {
  link.textContent = link.hasAttribute("data-address") ? contact.email : contact.emailAction;
  link.href = "mailto:" + contact.email + "?subject=" + encodeURIComponent(contact.emailSubject);
}

for (const project of CONTENT.demos.items) {
  const card = makeElement("a", "", "project");
  card.href = project.href;
  const frame = makeElement("div", "", "preview");
  const image = makeElement("img");
  image.alt = "";
  image.width = 960;
  image.height = 570;
  image.src = "./images/" + project.preview + "-608.webp";
  image.srcset = [608, 960].map(width => "./images/" + project.preview + "-" + width + ".webp " + width + "w").join(", ");
  image.sizes = "(max-width: 700px) 85vw, 42vw";
  frame.append(image);
  const heading = makeElement("h3", project.name);
  const action = makeElement("span", CONTENT.demos.open, "project-action");
  card.append(frame, makeElement("p", project.type, "type"), heading, makeElement("p", project.description, "blurb"), action);
  document.querySelector("#projects").append(card);
}
for (const service of CONTENT.services.items) {
  const item = makeElement("article");
  item.append(makeElement("h3", service.title), makeElement("p", service.text));
  document.querySelector("#services").append(item);
}
for (const step of CONTENT.process.steps) {
  const li = makeElement("li");
  li.append(makeElement("h3", step.title), makeElement("p", step.body));
  document.querySelector("#steps").append(li);
}
for (const [question, answer] of CONTENT.faq.questions) {
  const details = makeElement("details");
  details.append(makeElement("summary", question), makeElement("p", answer));
  document.querySelector("#questions").append(details);
}
