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
  link.textContent = contact.whatsapp ? contact.action : contact.emailAction;
  if (contact.whatsapp) {
    const url = new URL(contact.whatsapp);
    if (/^wa\.me$/.test(url.hostname) && /^\/\d+$/.test(url.pathname)) {
      url.searchParams.set("text", contact.message);
    }
    link.href = url.href;
  } else {
    link.href = "mailto:" + contact.email + "?subject=" + encodeURIComponent(contact.emailSubject);
  }
}

const symbols = {
  call: '<path d="M7 4h3l1.4 4-2.2 1.8a14 14 0 0 0 5 5l1.8-2.2 4 1.4v3a2.8 2.8 0 0 1-3.1 2.8C10 19 5 14 4.2 7.1A2.8 2.8 0 0 1 7 4Z"/>',
  calendar: '<rect x="3.5" y="5.5" width="17" height="15" rx="2"/><path d="M7.5 3.5v4m9-4v4m-13 3h17M8 15h3"/>',
  pin: '<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.2"/>',
  mark: '<path d="m12 3 8 4v5c0 5-4.4 8-8 9.5C8.4 20 4 17 4 12V7Z"/><path d="m8.5 12 2.4 2.4 4.6-5"/>'
};
for (const service of CONTENT.services.items) {
  const card = makeElement("article");
  const icon = makeElement("div", "", "icon");
  icon.setAttribute("aria-hidden", "true");
  // Only the fixed, local icon paths are inserted as SVG.
  icon.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">' + symbols[service.icon] + '</svg>';
  card.append(icon, makeElement("p", service.category, "category"), makeElement("h3", service.title),
    makeElement("p", service.text), makeElement("p", service.result, "result"));
  document.querySelector("#services").append(card);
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
