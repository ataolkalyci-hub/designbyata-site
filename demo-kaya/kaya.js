import { construction } from './site.js?v=3';
import { optics } from './lens.js?v=4';
import { crossing, clamp, mix, ease, wrap } from './passage.js?v=4';
import { letterFlight } from './letters.js?v=2';

const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)];
const lens = $('#lens'),
  hero = $('#screen'),
  material = $('#material'),
  drawing = $('#section-drawing'),
  tour = $('#viewer'),
  menu = $('#directory'),
  title = $('#room'),
  viewerTitle = document.createElement('span'),
  jet = $('#jet');
viewerTitle.id = 'viewer-room';
viewerTitle.setAttribute('aria-hidden', 'true');
tour.prepend(viewerTitle);
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const rooms = [
  ['front', 'Dış cephe', 'Exterior', 0.499, 0.495, 1.0],
  ['pool', 'Havuz', 'Pool', 0.502, 0.494, 0.96],
  ['lounge', 'Salon', 'Living room', 0.478, 0.542, 0.986],
  ['kitchen', 'Mutfak', 'Kitchen', 0.506, 0.53, 0.982],
  ['suite', 'Yatak odası', 'Bedroom', 0.476, 0.531, 0.963],
  ['bath', 'Banyo', 'Bath', 0.474, 0.542, 0.94],
  ['terrace', 'Teras', 'Terrace', 0.486, 0.547, 0.966],
];
// Optical centres of doorways, stair openings, pool crossing and views across the water.
const gates = [
  { 1: [0.503, 0.518], 2: [0.511, 0.537], 3: [0.699, 0.54], 4: [0.445, 0.345], 6: [0.735, 0.687] },
  { 0: [0.502, 0.507], 2: [0.516, 0.49], 3: [0.637, 0.497], 4: [0.466, 0.345], 6: [0.825, 0.551] },
  { 1: [0.066, 0.549], 3: [0.834, 0.517], 4: [0.31, 0.343], 6: [0.915, 0.533] },
  { 2: [0.19, 0.496], 6: [0.802, 0.56] },
  { 2: [0.04, 0.476], 5: [0.26, 0.474], 6: [0.888, 0.542] },
  { 4: [0.79, 0.532], 6: [0.518, 0.494] },
  { 0: [0.936, 0.466], 1: [0.745, 0.617], 2: [0.992, 0.491], 3: [0.026, 0.506], 4: [0.951, 0.357] },
];
// Each room has its own short move: step over the water, pass along the
// shelving and table, lift towards the stair, then follow the light outside.
// Seconds, final bearing, height, focal length, height of the intermediate arc.
const survey = [
  [1.68, 0.501, 0.501, 1.048, -0.004],
  [4.48, 0.511, 0.51, 1.115, -0.018],
  [6.1, 0.655, 0.525, 1.035, 0.009],
  [6.35, 0.281, 0.531, 0.954, -0.024],
  [5.65, 0.329, 0.52, 1.054, -0.006],
  [4.9, 0.517, 0.514, 1.119, 0.012],
  [6.35, 0.672, 0.552, 1.012, -0.031],
];
const assets = new Map();
function load(key) {
  if (!assets.has(key)) {
    const img = new Image();
    img.src = new URL('./images/' + key + '.webp', import.meta.url);
    const ready = img
      .decode()
      .then(() => img)
      .catch((error) => {
        assets.delete(key);
        throw error;
      });
    assets.set(key, ready);
  }
  return assets.get(key);
}
let english = document.documentElement.lang === 'en',
  current = 0,
  requested = null,
  started = false;
const phrase = (tr, en) => (english ? en : tr);
const names = (i) => rooms[i][english ? 2 : 1];
function errorMessage(e) {
  console.warn('Kaya Evi', e);
  const el = $('#notice');
  el.textContent = phrase(
    'Görünüm yüklenemedi. Lütfen tekrar seçin.',
    'This view could not load. Please select it again.',
  );
  el.hidden = false;
  setTimeout(() => (el.hidden = true), 4000);
}
const homePose = (i) => [...rooms[i].slice(3), i];
for (let i = 0; i < rooms.length; i++) {
  const b = document.createElement('button');
  b.dataset.room = i;
  b.style.setProperty('--n', i);
  const label = document.createElement('span');
  label.textContent = names(i);
  b.append(label);
  if (i) $('.rooms').append(b.cloneNode(true));
  const image = new Image(96, 60);
  image.loading = 'lazy';
  image.alt = '';
  image.src = 'images/' + rooms[i][0] + '-mini.webp';
  b.prepend(image);
  $('.destinations').append(b);
}
function highlight(id) {
  for (const b of all('button[data-room]')) {
    const selected = String(Number(b.dataset.room) === id);
    if (b.getAttribute('aria-pressed') !== selected) b.setAttribute('aria-pressed', selected);
  }
}
function announce(id = current, through = false) {
  $('.caption').classList.toggle('crossing', through);
  viewerTitle.classList.toggle('crossing', through);
  document.querySelector('.departing')?.classList.remove('departing');
  highlight(requested ?? id);
  lens.dataset.scene = rooms[id][0];
  const display = id ? names(id) : '';
  viewerTitle.textContent = display;
  title.textContent = display;
  $('.caption').classList.toggle('at-room', id !== 0);
  lens.setAttribute(
    'aria-label',
    'Kaya Evi, ' +
      (display || names(0)) +
      ' — ' +
      phrase(
        'Bakmak için sürükleyin veya yön tuşlarını kullanın',
        'Drag or use the arrow keys to look around',
      ),
  );
}
function language() {
  document.documentElement.lang = english ? 'en' : 'tr';
  for (const [key, attr] of [
    ['en', 'textContent'],
    ['alt', 'alt'],
    ['label', 'aria-label'],
  ]) {
    for (const el of all('[data-' + key + ']')) {
      if (el.dataset.original === undefined)
        el.dataset.original = attr === 'aria-label' ? el.getAttribute(attr) : el[attr];
      const v = english ? el.dataset[key] : el.dataset.original;
      if (attr === 'aria-label') el.setAttribute(attr, v);
      else el[attr] = v;
    }
  }
  for (const b of all('button[data-room]'))
    b.querySelector('span').textContent = names(Number(b.dataset.room));
  const link = $('.lang');
  link.textContent = phrase('EN', 'TR');
  link.lang = phrase('en', 'tr');
  link.href = '?lang=' + link.lang + location.hash;
  for (const a of all('.catalog')) a.href = phrase('/tr/projects/#selected', '/projects/#selected');
  announce(travel?.exposed ? travel.to : current, travel?.exposed && travel.through);
}
$('.lang').onclick = (e) => {
  e.preventDefault();
  english = !english;
  history.replaceState(null, '', '?lang=' + (english ? 'en' : 'tr') + location.hash);
  language();
  letters.reset();
};
$('#sections').onclick = () => {
  letters.cancelTitle();
  menu.showModal();
  $('#sections').setAttribute('aria-expanded', 'true');
  sync();
};
$('#close').onclick = () => menu.close();
menu.onclick = (e) => {
  if (e.target === menu && e.clientX < menu.getBoundingClientRect().left) menu.close();
};
menu.addEventListener('close', () => {
  $('#sections').setAttribute('aria-expanded', 'false');
  sync();
});
const letters = letterFlight(lens, motion);
let camera = homePose(0),
  goal = camera.slice(),
  image = null,
  clock = 0,
  age = 0,
  film = null,
  stage = 0;
let active = hero,
  travel = null,
  manual = false,
  loading = false,
  route = [];
let live = false,
  waiting = false,
  frame = 0,
  last = 0,
  rate = 1,
  slow = 0,
  draw;
language();
let W = 0,
  H = 0;
function dimensions() {
  const w = active.clientWidth,
    h = active.clientHeight;
  const density = Math.min(devicePixelRatio, 1.85, 1840 / Math.max(w, h)) * rate;
  W = Math.round(w * density);
  H = Math.round(h * density);
  if (W && H && (lens.width !== W || lens.height !== H)) {
    lens.width = W;
    lens.height = H;
  }
}
const sizeWatcher = new ResizeObserver(() => {
  dimensions();
  paint();
});
sizeWatcher.observe(hero);
sizeWatcher.observe(tour);
let heroVisible = true,
  tourVisible = false,
  materialVisible = false;
function place(target) {
  if (active === target) return;
  active = target;
  target.append(lens);
  age = 0;
  letters.cancelTitle();
  dimensions();
  if (target === tour) {
    // The circuit's exterior is a flat construction plate, never a viewer stop.
    if (travel?.to === 0 && requested === null) stopDriving();
    if (started && stage < 1) {
      stage = 1;
      film = null;
      camera = homePose(0);
      goal = camera.slice();
    }
    manual = true;
    if (current === 0 && !travel) select(requested ?? 2);
  }
  paint();
}
function sync() {
  const visible = !document.hidden && !menu.open;
  material.classList.toggle('awake', visible && materialVisible);
  const awake = started && visible && (heroVisible || tourVisible);
  if (awake && !live) {
    live = true;
    last = 0;
    request();
  } else if (!awake) {
    live = false;
    cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
  }
}
const observer = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (e.target === material) materialVisible = e.isIntersecting;
    else if (e.target === tour) tourVisible = e.isIntersecting;
    else heroVisible = e.isIntersecting;
  }
  if (tourVisible) place(tour);
  else if (heroVisible) place(hero);
  sync();
});
observer.observe(hero);
observer.observe(tour);
observer.observe(material);
document.addEventListener('visibilitychange', sync);
window.addEventListener('pageshow', sync);
lens.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  waiting = true;
});
lens.addEventListener('webglcontextrestored', () => {
  draw = optics(lens);
  waiting = false;
  request();
});
function request() {
  if (live && !frame) frame = requestAnimationFrame(tick);
}
function goTo(el) {
  const target = $(el);
  target.scrollIntoView({ behavior: motion.matches ? 'instant' : 'smooth', block: 'start' });
  history.replaceState(null, '', location.pathname + location.search + (el === '#kaya' ? '' : el));
}
for (const a of all('a[href^="#"]'))
  a.onclick = (e) => {
    e.preventDefault();
    if (menu.open) menu.close();
    goTo(a.hash);
  };
for (const b of all('button[data-room]'))
  b.onclick = () => {
    if (menu.open) menu.close();
    let i = Number(b.dataset.room);
    if (!i || (!tourVisible && (!heroVisible || scrollY > innerHeight * 0.24))) goTo('#kaya');
    else if (tourVisible) goTo('#tour');
    select(i);
  };
let seq = 0;
function select(i) {
  manual = true;
  requested = i;
  highlight(i);
  if (!started) return;
  if (stage < 1 && !motion.matches) {
    request();
    return;
  }
  if (travel) {
    // A new tap replaces the queued route. Finish the current physical
    // threshold first, without advertising an intermediate room.
    travel.through = travel.to !== i;
    return;
  }
  // A pending decode may finish later, but only the latest destination can take the lens.
  if (loading) {
    seq++;
    loading = false;
  }
  route = itinerary(current, i);
  next();
}
function itinerary(from, to) {
  if (from === to || motion.matches || gates[from][to]) return [to];
  // A route to the upper suite passes the open stair. The spa has its own doorway.
  if (to === 5) return [...itinerary(from, 4), 5];
  if (from === 5) return [4, ...itinerary(4, to)];
  if (to === 0) return [...itinerary(from, 1), 0];
  if (from === 3 && to === 4) return [2, 4];
  if (from === 4 && to === 3) return [2, 3];
  return [2, to];
}
async function next() {
  if (loading || travel || !started || stage < 1) return;
  if (requested !== null && route.at(-1) !== requested) route = itinerary(current, requested);
  if (!route.length) return;
  const to = route.shift(),
    id = ++seq;
  loading = true;
  try {
    const dest = await load(rooms[to][0]);
    if (id !== seq) return;
    const target = homePose(to);
    if (motion.matches) {
      image = dest;
      current = to;
      camera = target;
      goal = camera.slice();
      requested = null;
      route = [];
      age = 0;
      announce();
      paint();
      return;
    }
    const local = current === to;
    const gate = local ? target : gates[current][to] || [0.5, 0.52];
    const delta = current ? wrap(gate[0] - camera[0]) : gate[0] - camera[0];
    // On the climb from dinner, take in the stair without revisiting
    // the centre of the lounge or introducing a second living-room title.
    const through = route.length > 0;
    if (through && to === 2 && route[0] === 4) target.splice(0, 3, 0.343, 0.458, 1.09);
    const duration = local ? 1.14 : (manual ? 2.08 : 3.46) + Math.abs(delta) * 2.1;
    travel = {
      dest,
      from: camera.slice(),
      target,
      to,
      local,
      delta,
      gate,
      elapsed: 0,
      through,
      duration: through ? duration * (manual ? 0.8 : 0.89) : duration,
    };
  } catch (e) {
    if (id === seq) {
      errorMessage(e);
      manual = true;
      requested = null;
      announce();
      route = [];
    }
  } finally {
    if (id === seq) {
      loading = false;
      request();
      if (!travel && route.length) next();
    }
  }
}
function paths() {
  return crossing(travel, W / H);
}
function renderPlane(t) {
  if (active !== hero || motion.matches || current !== 0 || travel) {
    jet.style.opacity = 0;
    return;
  }
  const s = ((t + 2) % 34) / 13;
  jet.style.opacity = String(0.72 * clamp(s * 8) * clamp((1 - s) * 6) * clamp((9.4 - t) * 1.8));
  jet.style.transform =
    'translate(' +
    (s * 1.25 - 0.35) * hero.clientWidth +
    'px,' +
    -0.115 * s * hero.clientHeight +
    'px) rotate(-6deg)';
}
function paint() {
  if (!image || !draw || waiting || !W || !H) return;
  const stillFront = motion.matches && active === hero && current === 0;
  if (stillFront !== lens.classList.contains('still-front'))
    lens.classList.toggle('still-front', stillFront);
  if (stillFront) {
    const [x, y, zoom] = camera;
    const shift = zoom === 1 ? 'none' : `scale(${zoom}) translate(${(0.5 - x) * 100}%, ${(0.5 - y) * 100}%)`;
    hero.style.setProperty('--still-view', shift);
    return;
  }
  const [a, b, m, opening, pier] = travel ? paths() : [camera, camera, 0];
  const first = stage < 1 && film ? film.paint(stage) : image;
  if (stage < 1 || lens.dataset.phase !== '100')
    lens.dataset.phase = Math.min(100, Math.floor(stage * 100));
  draw(
    { image: first, pose: a },
    { image: travel?.dest || first, pose: b },
    m,
    clock,
    Number(started && !motion.matches),
    stage,
    opening,
    pier,
  );
  renderPlane(clock);
}
// Use the same gate for the first paint, the first timed frame and replays.
function buildPose(t) {
  return [0.491 + t * 0.008, 0.5 - 0.005 * t, 1 + 0.046 * (1 - t), 0];
}
function tick(now) {
  frame = 0;
  if (!live) return;
  const raw = last ? (now - last) / 1000 : 0;
  const dt = Math.min(raw, 0.24);
  last = now;
  if (raw > 0.038) slow += dt;
  else slow = Math.max(0, slow - dt * 2);
  if (slow > 3.8 && rate > 0.77 && devicePixelRatio * rate > 1.16) {
    rate *= 0.84;
    dimensions();
    slow = 0;
  }
  clock += dt;
  let arrival;
  if (stage < 1) {
    stage = motion.matches ? 1 : Math.min(1, stage + dt / (requested !== null ? 1.18 : 7.8));
    camera = buildPose(stage);
    if (stage === 1) {
      film = null;
      goal = camera.slice();
      age = 0;
      if (requested !== null) {
        route = itinerary(current, requested);
        next();
      }
    }
  } else if (travel) {
    travel.elapsed += dt;
    if (!travel.local && !travel.leaving && travel.elapsed >= travel.duration * 0.43) {
      travel.leaving = true;
      (active === hero ? (current ? title : $('h1')) : viewerTitle).classList.add('departing');
    }
    if (!travel.exposed && travel.elapsed >= travel.duration * 0.605) {
      travel.exposed = true;
      announce(travel.to, travel.through);
      if (!travel.local && !travel.through)
        arrival = active === hero ? (travel.to ? title : $('h1')) : viewerTitle;
    }
    if (travel.elapsed >= travel.duration) {
      image = travel.dest;
      current = travel.to;
      camera = travel.target;
      goal = camera.slice();
      age = 0;
      travel = null;
      if (requested !== null && current === requested) {
        route = [];
        requested = null;
      } else if (requested !== null && route.at(-1) !== requested) route = itinerary(current, requested);
      announce(current, route.length > 0);
      if (route.length) next();
    }
  } else {
    if (active === hero && !motion.matches && !touch.size && !loading && !route.length) {
      // Inspecting a room suspends the upper tour. On release, continue from that
      // precise camera pose. The lower viewer stays under the visitor's control.
      age += dt;
      const onward = (current + 1) % rooms.length;
      const [hold, lon, lat, zoom, lift] = survey[current];
      if (age >= 1 && age - dt < 1) {
        load(rooms[itinerary(current, onward)[0]][0]).catch(() => {});
      }
      if (!manual) {
        const pass = 0.5 - 0.5 * Math.cos(Math.PI * clamp(age / hold));
        const base = homePose(current);
        goal[0] = mix(base[0], lon, pass);
        goal[1] = mix(base[1], lat, pass) - lift * Math.sin(Math.PI * pass);
        goal[2] = mix(base[2], zoom, pass);
      }
      if (age > (manual ? 7 : hold)) {
        manual = false;
        age = 0;
        route = itinerary(current, onward);
        next();
      }
    }
    const f = motion.matches ? 1 : 1 - Math.exp(-dt * 9);
    for (let j = 0; j < 3; j++) camera[j] = mix(camera[j], goal[j], f);
  }
  paint();
  if (arrival) letters.arrive(arrival);
  if (!motion.matches || travel || stage < 1) request();
}
function stopDriving() {
  manual = true;
  requested = null;
  route = [];
  seq++;
  loading = false;
  if (travel) {
    letters.cancelTitle();
    const [a, b, m] = paths();
    camera = m < 0.5 ? a : b;
    if (m >= 0.5) {
      current = travel.to;
      image = travel.dest;
    }
    travel = null;
    announce();
  } else if (started) announce();
  goal = camera.slice();
}
motion.addEventListener('change', () => {
  if (motion.matches) {
    if (!started) return;
    stopDriving();
    stage = 1;
    camera = homePose(current);
    goal = camera.slice();
    film = null;
  }
  last = 0;
  letters.reset();
  paint();
  request();
});
async function begin(replay = false) {
  const id = ++seq;
  loading = false;
  travel = null;
  route = [];
  try {
    // Project the plot as soon as it decodes. On slower connections the
    // other two plates can arrive later without reframing the landscape.
    if (!draw) draw = optics(lens);
    const opening = motion.matches
      ? null
      : load('land').then((plot) => {
          if (id === seq && !replay && !motion.matches && active === hero) {
            image = plot;
            camera = buildPose(0);
            dimensions();
            paint();
          }
          return plot;
        });
    const plates = await Promise.all([opening, opening && load('shell'), load('front')]);
    if (id !== seq) return;
    const quiet = motion.matches || !opening;
    film = quiet ? null : construction(plates, innerWidth <= 550 ? 1080 : 1586);
    image = plates[2];
    stage = quiet ? 1 : 0;
    current = 0;
    manual = quiet;
    clock = age = 0;
    camera = buildPose(stage);
    goal = camera.slice();
    if (replay) requested = null;
    started = true;
    dimensions();
    announce();
    paint();
    lens.classList.add('live');
    if (active === hero && !quiet && !requested) letters.arrive($('h1'));
    sync();
    last = 0;
    request();
    load('pool').catch(() => {});
    if (active === tour) {
      stage = 1;
      film = null;
      select(requested ?? 2);
    } else if (requested !== null) select(requested);
  } catch (e) {
    errorMessage(e);
  }
}
$('.flight').onclick = () => {
  goTo('#kaya');
  const once = new IntersectionObserver(
    ([entry]) => {
      if (entry.isIntersecting && entry.intersectionRatio > 0.85) {
        once.disconnect();
        place(hero);
        letters.reset();
        begin(true);
      }
    },
    { threshold: 0.85 },
  );
  once.observe(hero);
};
const touch = new Map();
let pinch = 0;
const gap = () => {
  const [a, b] = [...touch.values()];
  return Math.hypot(a.x - b.x, a.y - b.y);
};
lens.onpointerdown = (e) => {
  if (!started || e.button !== 0 || stage < 1) return;
  lens.setPointerCapture(e.pointerId);
  touch.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (touch.size === 2) pinch = gap();
};
function steer(dx, dy, dz = 0) {
  if (!started || stage < 1) return;
  age = 0;
  // Before the jamb enters the shot a drag takes over the current pose.
  // Inside the doorway, steer the incoming camera so the foreground never
  // disappears mid-gesture. Do not force a switch to either still.
  const crossingNow = travel && !travel.local && travel.elapsed > travel.duration * 0.28;
  if (crossingNow) {
    manual = true;
    requested = null;
    route = [];
    travel.through = false;
    highlight(travel.to);
  } else if (!manual || travel || requested !== null || loading) stopDriving();
  const pose = crossingNow ? travel.target : goal;
  if (!pose[3]) {
    pose[2] = clamp(pose[2] + dz, 1, 1.95);
    const d = 0.5 - 0.5 / pose[2];
    pose[0] = clamp(pose[0] + dx, 0.5 - d, 0.5 + d);
    pose[1] = clamp(pose[1] + dy, 0.5 - d, 0.5 + d);
  } else {
    pose[0] += dx;
    pose[1] = clamp(pose[1] + dy, 0.281, 0.718);
    pose[2] = clamp(pose[2] + dz, 0.83, 1.85);
  }
  if (motion.matches) {
    camera = goal.slice();
    paint();
  }
  request();
}
lens.onpointermove = (e) => {
  const p = touch.get(e.pointerId);
  if (!p || stage < 1) return;
  const dx = p.x - e.clientX,
    dy = p.y - e.clientY;
  touch.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (touch.size === 2) {
    const d = gap();
    steer(0, 0, (d - pinch) * 0.006);
    pinch = d;
  } else if (dx || dy)
    steer((0.33 * dx) / active.clientWidth / goal[2], (0.41 * dy) / active.clientHeight / goal[2]);
};
lens.onlostpointercapture = lens.onpointercancel = lens.onpointerup = (e) => touch.delete(e.pointerId);
function zoom(i) {
  if (!i) select(requested ?? travel?.to ?? (current || 1));
  else steer(0, 0, 0.19 * i);
}
for (const b of all('[data-magnify]')) b.onclick = () => zoom(Number(b.dataset.magnify));
lens.onkeydown = (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const step = {
    ArrowLeft: [-0.041, 0],
    ArrowRight: [0.041, 0],
    ArrowUp: [0, -0.034],
    ArrowDown: [0, 0.034],
  };
  if (step[e.key]) steer(...step[e.key]);
  else if (['+', '=', '-', 'Home', '0'].includes(e.key))
    zoom(e.key === '-' ? -1 : ['0', 'Home'].includes(e.key) ? 0 : 1);
  else return;
  e.preventDefault();
};
if (!motion.matches) drawing.classList.add('wait');
new IntersectionObserver(
  ([entry], o) => {
    if (entry.intersectionRatio >= 0.18) {
      drawing.classList.remove('wait');
      o.disconnect();
    }
  },
  { threshold: 0.18 },
).observe(drawing);
let checkFrame = 0;
function scroll() {
  checkFrame = 0;
  const height = hero.clientHeight;
  $('header').classList.toggle('compact', scrollY > height - 75);
  $('.caption').style.opacity = 1 - ease((scrollY / height - 0.08) / 0.25);
  letters.update();
}
addEventListener(
  'scroll',
  () => {
    if (!checkFrame) checkFrame = requestAnimationFrame(scroll);
  },
  { passive: true },
);
addEventListener('resize', () => {
  letters.reset();
  scroll();
});
document.fonts.ready.then(() => {
  letters.reset();
  scroll();
});
scroll();
begin();
