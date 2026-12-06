// Renders the site from content.js — do not edit unless you want layout changes.
document.querySelectorAll('[data-content]').forEach(el => {
  const key = el.getAttribute('data-content');
  if (CONTENT[key]) el.textContent = CONTENT[key];
});
document.getElementById('services-grid').innerHTML = CONTENT.services.map(s =>
  `<article class="card"><h3>${s.title}</h3><p>${s.text}</p></article>`).join('');
document.getElementById('works-grid').innerHTML = CONTENT.works.map((w, i) =>
  `<article class="card" data-work="${i}" style="background:linear-gradient(150deg,hsl(${w.hue},45%,20%),#141414 70%)"><span class="cat">${w.category}</span><h3>${w.title}</h3></article>`).join('');
const emailBtn = document.getElementById('email-btn');
emailBtn.href = 'mailto:' + CONTENT.email; emailBtn.textContent = CONTENT.email;
document.getElementById('ig-btn').href = CONTENT.instagram;
const lb = document.getElementById('lightbox');
document.querySelectorAll('[data-work]').forEach(card => card.addEventListener('click', () => {
  const w = CONTENT.works[+card.getAttribute('data-work')];
  document.getElementById('lightbox-title').textContent = w.title;
  document.getElementById('lightbox-cat').textContent = w.category;
  lb.hidden = false;
}));
lb.addEventListener('click', e => { if (e.target === lb || e.target.classList.contains('lightbox-close')) lb.hidden = true; });
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); }), { threshold: .12 });
document.querySelectorAll('.reveal').forEach(el => io.observe(el));
