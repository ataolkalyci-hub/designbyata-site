(() => {
  'use strict';
  const $ = (q) => document.querySelector(q),
    all = (q) => Array.from(document.querySelectorAll(q));
  const el = (tag, cls, parent) => {
    const e = document.createElement(tag);
    e.className = cls;
    parent.append(e);
    return e;
  };
  const body = $('main'),
    world = $('#world'),
    menu = $('#directory'),
    caption = $('#identity'),
    visiting = $('#visiting');
  const markers = $('#portals'),
    building = $('#building'),
    timeline = $('#progress'),
    dial = $('#hour'),
    audio = window.AstraAudio;
  const reduce = matchMedia('(prefers-reduced-motion:reduce)'),
    { steps, end, painter } = window.AstraSite;
  const { min, max, sin, cos, PI } = Math,
    clamp = (v, l = 0, r = 1) => max(l, min(v, r)),
    mix = (a, b, p) => a + (b - a) * p;
  const ease = (v) => {
    v = clamp(v);
    return v * v * (3 - 2 * v);
  };
  const W = 1672,
    H = 941,
    EN = new URLSearchParams(location.search).get('lang') === 'en';
  let english = EN;
  const tr = (a, b) => (english ? b : a);
  const labels = {
    location: ['Kaş, Türkiye', 'Kaş, Türkiye'],
    v0: ['Dış cephe', 'Exterior'],
    v1: ['Havuz', 'Pool'],
    v2: ['Salon', 'Living room'],
    v3: ['Çatı terası', 'Roof terrace'],
    fly: ['Binaya yaklaş', 'Fly closer'],
    exit: ['Tura dön', 'Back to tour'],
    back: ['Dış cepheye dön', 'Back outside'],
    menu: ['Menü', 'Menu'],
    map: ['Mekânlar', 'Explore'],
    process: ['Yapı katmanları', 'Building layers'],
    portfolio: ['DesignByAta projeleri', 'DesignByAta projects'],
    help: [
      'Etrafa bakmak için sürükle, yaklaşmak için çift dokun. Gün batımından geceye geçmek için saati kaydır.',
      'Drag to look around. Double-tap to move closer. Slide the clock from sunset to night.',
    ],
    credit: [
      'Villa Astra, DesignByAta’nın Kaş için geliştirdiği kurgusal bir mimari konsepttir.',
      'Villa Astra is a fictional architectural study for Kaş by DesignByAta.',
    ],
    sound: ['Ses kapalı', 'Sound off'],
    on: ['Ses açık', 'Sound on'],
    full: ['Tam ekran', 'Full screen'],
    small: ['Tam ekrandan çık', 'Exit full screen'],
    close: ['Kapat', 'Close'],
    progress: ['Yapım aşaması', 'Construction stage'],
    hour: ['Günün saati', 'Time of day'],
    day: ['Gün batımı', 'Sunset'],
    night: ['Gece', 'Night'],
    next1: ['Salona gir', 'Enter the living room'],
    next2: ['Terasa çık', 'Go to the terrace'],
    next3: ['Havuza in', 'Descend to the pool'],
    a0: [
      'Kaş kıyısında, kayalığın üzerinde kavisli terasları olan Villa Astra.',
      'Villa Astra’s rounded terraces above the rocky coast of Kaş.',
    ],
    a1: [
      'Suyun üzerinden salonun açık cam kapılarına bakış.',
      'Open glass doors to the living room across the pool.',
    ],
    a2: [
      'Şömineli salondan Akdeniz’e bakış.',
      'The fireplace and the Mediterranean seen from the sofa.',
    ],
    a3: [
      'Çamın altındaki terasta denize bakan ateş çanağı.',
      'The sea and fire bowl under the umbrella pine.',
    ],
  };
  const text = (k) => tr(...labels[k]);
  const chapters = [
    [
      'Temel',
      'Foundation',
      'Kayalığa oturan temel donatısı.',
      'Reinforcement anchors the foundation to the rock.',
    ],
    ['Zemin', 'Ground', 'Havuz kotunda kolonlar yükseliyor.', 'Columns rise beside the pool.'],
    [
      'Birinci kat',
      'Level one',
      'Kavisli döşeme denize uzanıyor.',
      'The curved slab reaches out to sea.',
    ],
    ['Çatı', 'Roof', 'Son kolonlar çatı plağını taşıyor.', 'The last columns carry the roof.'],
    [
      'Cephe',
      'Façade',
      'Cam paneller ve sedir kanatlar yerleşiyor.',
      'Glass panes and cedar fins take their places.',
    ],
    ['Peyzaj', 'Garden', 'Teraslar yeşeriyor, havuz doluyor.', 'Terraces turn green as the pool fills.'],
    ['Işık', 'Light', 'Gün batarken katlar aydınlanıyor.', 'Each floor lights up at dusk.'],
  ];
  const images = {},
    promises = {};
  function get(name, existing) {
    if (promises[name]) return promises[name];
    const im = (images[name] = existing || new Image(W, H));
    if (!existing) im.src = window.AstraMedia?.[name] ?? 'media/' + name + '.webp';
    promises[name] = (
      im.decode
        ? im.decode()
        : new Promise((resolve, reject) => {
            if (im.complete && im.naturalWidth) resolve();
            else {
              im.onload = resolve;
              im.onerror = reject;
            }
          })
    )
      .catch((err) => {
        if (!im.naturalWidth) {
          delete promises[name];
          throw err;
        }
      })
      .then(() => im);
    return promises[name];
  }
  // Projected positions of the navigable points in each room.
  const ports = [
    [
      [1, 810, 544],
      [2, 1196, 342],
      [3, 1013, 188],
    ],
    [
      [2, 1164, 488],
      [0, 378, 413],
    ],
    [
      [1, 1182, 563],
      [3, 752, 389],
    ],
    [
      [2, 879, 642],
      [0, 476, 422],
    ],
  ];
  const names = ['coast', 'pool', 'room', 'roof'],
    darkNames = ['dusk', 'poolNight', 'roomNight', 'roofNight'];
  const clips = [
    'M484 670 L547 620 L584 529 L984 567 L1126 559 L1140 536 L1228 564 L1350 522 L1475 475 L1672 329 V941 H1426 L1280 904 L1211 894 L1132 857 L951 834 L856 823 L751 764 L587 721 Z',
    'M0 0 H1672 V63 L1458 97 L610 260 L445 328 L398 348 L163 289 L0 227Z',
    'M0 761 C50 614 197 738 319 767 Q573 827 1238 793 L1261 698 Q1322 573 1672 588 V941 H0Z',
    'M0 0 H1672 V601 L1579 559 L1494 413 L1390 280 L1117 137 L989 204 L712 224 L405 307 L97 260 L0 207Z',
  ];
  const scenes = [];
  let width,
    height,
    vertical,
    elapsed = 0,
    last = 0,
    lastBuild = -1,
    scene = 0,
    flight = null,
    order = 0;
  let playing = false,
    inspecting = false,
    level = 0,
    sun = 0,
    requested = 0,
    manual = false;
  let drawBuild,
    stageLayer,
    buildingTime = 0,
    lookX = 0,
    lookY = 0,
    goalX = 0,
    goalY = 0,
    grab = null;
  let low = false,
    frames = 0,
    sample = 0,
    slow = 0,
    fast = 0,
    animation = 0,
    noticeTimer = 0,
    pageReady = false;
  const viewsPending = [];
  let lens = 1,
    targetLens = 1,
    accelerating = null;
  const resetAim = () => {
    lookX = lookY = goalX = goalY = 0;
    lens = targetLens = 1;
  };
  const pointers = new Map();
  let pinch = null,
    tap = null;
  function loadScene(i) {
    if (viewsPending[i]) return viewsPending[i];
    const node = i === 0 ? $('#coast') : el('div', 'plane', world);
    if (i) node.hidden = true;
    viewsPending[i] = Promise.all([
      get(names[i], !i ? node.querySelector('.day') : null),
      get(darkNames[i]),
    ])
      .then(([day, night]) => {
        if (i) {
          node.append(day);
          node.classList.add('ready');
        }

        night.style.opacity = '0';
        node.append(night);
        if (!i) {
          stageLayer = el('canvas', 'raising', node);
          stageLayer.hidden = true;
        }
        const details = el('div', 'details', node);
        let effects;
        try {
          effects = AstraClimate(details, i, day, night);
        } catch {
          details.replaceChildren();
          effects = () => {};
        }
        const front = el('div', 'near', node);
        front.style.clipPath = 'path("' + clips[i] + '")';
        const frontLight = day.cloneNode(),
          frontShade = night.cloneNode();
        frontLight.hidden = false;
        front.append(frontLight, frontShade);
        // The roof canopy and reflected light occupy the nearest plane.
        if (i === 3 || i === 1) node.append(details);
        const view = { i, node, day, night, front, frontShade, effects };
        scenes[i] = view;
        return view;
      })
      .catch((e) => {
        if (i) node.remove();
        viewsPending[i] = null;
        throw e;
      });
    return viewsPending[i];
  }
  function measure() {
    width = world.clientWidth || innerWidth;
    height = world.clientHeight || innerHeight;
    vertical = width / height < 1 || (width <= 820 && height > 640);
  }
  new ResizeObserver(() => {
    measure();
    if (!animation && pageReady) paint();
  }).observe(world);
  measure();
  function scope(i) {
    const x = vertical
      ? [0.544, 0.611, 0.678, 0.375][i]
      : [clamp((1.61 - width / height) * 0.58 + 0.075, 0.045, 0.4), 0.61, 0.59, 0.43][i];
    let scale = max(width / W, height / H) * 1.047;
    if (vertical)
      scale = max(
        (width / W) * 1.055,
        (height / H) * [0.747, 0.89, 0.865, clamp(0.758 + (height - 840) * 0.00048, 0.638, 0.78)][i],
      );
    return { scale, x };
  }
  // Fly on a curved path. Zoom is exponential in camera distance. The outgoing
  // and incoming views are registered at a shared visual landmark.
  function compose(i, travel, pass, incoming, reference = false) {
    const { scale: base, x } = scope(i);
    const sway = reduce.matches ? 0 : 1,
      drift = low ? 0.55 : 1;
    let advance = 1,
      axis = 0,
      rise = 0,
      roll = 0,
      lean = 0;
    let focusX = W * 0.5,
      focusY = H * 0.5;
    const idle = (1 - Math.cos(elapsed * 0.252 + i * 0.8)) * 0.5;
    const breath = 0.034 * idle * sway * drift;
    const currentPan = incoming ? 0 : lookX * (vertical ? 165 : 172);
    const currentLift = incoming ? 0 : lookY * 128;
    if (i === 0 && (playing || inspecting)) {
      const u = ease((buildingTime - 1) / 16);
      advance = 1 + (vertical ? 0.065 : 0.101) * (1 - u);
      focusX = vertical ? 1072 : 541;
      focusY = 483 - 185 * u;
      axis = vertical ? -(85 * (1 - u)) : 3 * sin(u * Math.PI);
    }
    if (travel) {
      const { source, to, bearing } = travel;
      const out = source !== 0 && to === 0;
      const origin = incoming ? to : source;
      const route = ports[origin].find((p) => p[0] === (incoming ? source : to));
      focusX = route?.[1] ?? (vertical ? 892 : 945);
      focusY = route?.[2] ?? (to === 3 ? 231 : 459);
      const p = incoming ? 1 - ease((pass - 0.29) / 0.71) : ease(pass / 0.8);
      const lift = sin(p * PI);
      advance = Math.exp(
        p * (incoming ? (out ? 0.98 : 0.23) : out ? -0.028 : source === 0 ? 1.3 : 0.79),
      );
      axis = lift * bearing * (incoming ? -86 : 85);
      rise = lift * (to === 3 ? -65 : 53);
      roll = lift * (incoming ? -0.65 : 0.89) * bearing;
      lean = bearing * lift * (incoming ? -15 : 24);
      if (out && incoming) {
        focusX = 1013;
        focusY = 478;
      }
    }
    const neutral = base * (1 + breath);
    let scale = neutral * advance;
    const pulseX = sin(elapsed * 0.222 + i) * 9 * sway * drift;
    const pulseY = sin(elapsed * 0.26 + i) * 6 * sway * drift;
    let px = (width - W * neutral) * x;
    if (vertical) px = width / 2 - W * neutral * x;
    let py = (height - H * neutral) * (i === 0 ? 0.18 : 0.5);
    if (vertical) py = 0;
    const rate = clamp(Math.abs(advance - 1) * 0.74);
    if (travel && !incoming) {
      px = mix(px, width * 0.5 - focusX * neutral, rate);
      py = mix(py, height * 0.5 - focusY * neutral, rate);
    }
    px += (neutral - scale) * focusX + (axis + pulseX) * base;
    py += (neutral - scale) * focusY + (rise + pulseY) * base;
    if (!travel) {
      px = width / 2 + (px - width / 2) * lens + currentPan * base;
      py = height / 2 + (py - height / 2) * lens + currentLift * base;
      scale *= lens;
    }
    const pad = Math.abs(roll) * 0.009 * height;
    px = clamp(px, width - W * scale + pad, -pad);
    py = clamp(py, min(0, (vertical ? height * 0.69 : height) - H * scale + (vertical ? 0 : pad)), -pad);
    let depth = lean + clamp(currentPan, -240, 240) * 0.045 + sin(elapsed * 0.28 + i) * 3.75 * sway;
    // Carry the actual take-off pose, including any drag, into the camera move.
    if (travel && !incoming && !reference) {
      const start = travel.takeoff,
        f = ease(pass / 0.52);
      const crop = (start.scale - neutral) * (1 - f);
      px += (start.px - start.baseX) * (1 - f);
      py += (start.py - start.baseY) * (1 - f);
      scale += crop;
      px = clamp(px, width - W * scale + pad, -pad);
      py = clamp(py, min(0, (vertical ? height * 0.69 : height) - H * scale), -pad);
      depth = mix(start.depth, depth, f);
    }
    return { px, py, scale, depth, roll };
  }
  function project(view, trans, pass, enter, alpha, showTime) {
    if (!view) return;
    const { node, i, night, front, frontShade, effects } = view;
    const { px, py, scale, depth, roll } = compose(i, trans, pass, enter);
    node.style.transform =
      'translate3d(' + px + 'px,' + py + 'px,0) scale(' + scale + ') rotate(' + roll + 'deg)';
    node.style.opacity = alpha;
    const isRising = i === 0 && (playing || inspecting);
    const light = isRising ? ease((buildingTime - 17.38) / 2.62) : showTime;
    if (i === 0 && stageLayer) {
      stageLayer.hidden = !isRising;
      if (
        isRising &&
        drawBuild &&
        (Math.abs(lastBuild - buildingTime) > (low ? 0.069 : 0.039) ||
          lastBuild < 0 ||
          (inspecting && lastBuild !== buildingTime))
      ) {
        drawBuild(buildingTime);
        lastBuild = buildingTime;
      }
    }
    night.style.opacity = light;
    frontShade.style.opacity = light;
    front.style.transform = 'translate3d(' + depth + 'px,' + depth * 0.22 + 'px,0) scale(1.011)';
    front.style.opacity = isRising ? 0 : clamp((1 - Math.abs(depth) * 0.024) * 0.87);
    effects(elapsed, light, isRising ? buildingTime : 20, low, vertical, !reduce.matches);
    if (!trans && !inspecting && markers.children.length) {
      const gap = vertical ? 46 : 55;
      const present = [];
      for (const spot of markers.children) {
        const [, x, y] = ports[i][Number(spot.dataset.id)];
        const a = px + x * scale,
          b = py + y * scale;
        const covered = vertical
          ? b > height * 0.575 && a < width * 0.9
          : a < width * (i === 3 ? 0.475 : 0.33) && b > height * (i === 0 ? 0.31 : 0.455);
        const outside =
          a < 30 ||
          a > width - 30 ||
          b < 85 ||
          b > height - 86 ||
          covered ||
          present.some(([l, t]) => Math.hypot(l - a, t - b) < gap);
        spot.hidden = outside;
        if (outside) continue;
        present.push([a, b]);
        // Stabilize the 52 px hit area, while the inner mark tracks the scene precisely.
        const xHit = Math.round(a), yHit = Math.round(b);
        spot.style.transform = `translate3d(${xHit - 26}px,${yHit - 26}px,0)`;
        spot.firstElementChild.style.transform = `translate3d(${a - xHit}px,${b - yHit}px,0)`;
      }
    }
  }
  function mark() {
    markers.replaceChildren();
    if (playing || inspecting || flight) return;
    ports[scene].forEach(([to], id) => {
      const spot = el('button', 'spot', markers);
      spot.dataset.id = id;
      spot.style.setProperty('--offset', -id * 1.18 + 's');
      spot.setAttribute('aria-label', text('v' + to));
      el('span', 'ring', spot);
      el('span', 'tip', spot).textContent = text('v' + to);
      spot.onclick = () => visit(to);
    });
  }
  function notify(message, ms = 2400) {
    clearTimeout(noticeTimer);
    $('.status').textContent = message;
    noticeTimer = setTimeout(() => ($('.status').textContent = ''), ms);
  }
  function label(k, value) {
    $('#' + k).setAttribute('aria-label', value);
    $('#' + k).title = value;
  }
  function translate() {
    document.documentElement.lang = english ? 'en' : 'tr';
    $('#language').firstChild.nodeValue = english ? 'EN' : 'TR';
    label('language', tr('Switch to English', 'Türkçeye geç'));
    for (const e of all('[data-t]')) e.textContent = text(e.dataset.t);
    for (const name of ['day', 'night', 'close', 'progress', 'hour']) label(name, text(name));
    label('menu', text('menu'));
    $('nav').setAttribute('aria-label', text('map'));
    $('#audio span:last-child').textContent = text(audio.on ? 'on' : 'sound');
    label('audio', text(audio.on ? 'on' : 'sound'));
    zoomLabel();
    world.setAttribute('aria-label', text('a' + scene));
    $('#visiting h2').textContent = text('v' + scene);
    if (scene) $('#further span').textContent = text('next' + scene);
    $('#chapters').replaceChildren();
    chapters.forEach(([trName, enName], i) => {
      const btn = el('button', '', $('#chapters'));
      const name = tr(trName, enName);
      btn.setAttribute('aria-label', name);
      el('span', 'long', btn).textContent = name;
      el('span', 'short', btn).textContent = tr(
        ['Temel', 'Zemin', '1. kat', 'Çatı', 'Cephe', 'Bahçe', 'Işık'],
        ['Base', 'Entry', 'Level 1', 'Roof', 'Glass', 'Garden', 'Light'],
      )[i];
      btn.onclick = () => seek(i === 6 ? end : steps[i + 1] - 0.055);
    });
    if (inspecting) phase();
    mark();
  }
  function phase() {
    const part = max(0, steps.filter((v) => buildingTime >= v).length - 1),
      data = chapters[part];
    const pct = buildingTime / end;
    const title = tr(data[0], data[1]);
    $('#step').textContent = '0' + (part + 1) + ' / 07';
    $('#phase').textContent = title;
    $('#detail').textContent = tr(data[2], data[3]);
    if (document.activeElement !== timeline) timeline.value = Math.round(pct * 1000);
    timeline.setAttribute('aria-valuetext', title);
    $('.run').style.setProperty('--value', pct);
    [...$('#chapters').children].forEach((e, i) =>
      i === part ? e.setAttribute('aria-current', 'step') : e.removeAttribute('aria-current'),
    );
  }
  function seek(seconds) {
    buildingTime = seconds;
    timeline.value = Math.round((seconds * 1000) / end);
    phase();
    paint();
  }
  function present(arrive = true) {
    body.dataset.view = scene;
    body.classList.toggle('works', inspecting);
    body.classList.remove('moving');
    caption.inert = visiting.inert = markers.inert = false;
    building.hidden = !inspecting;
    caption.hidden = !!scene || inspecting;
    visiting.hidden = !scene || inspecting;
    $('#dimmer').inert = inspecting;
    $('nav').inert = inspecting;
    all('nav button').forEach((e) =>
      +e.dataset.viewto === scene
        ? e.setAttribute('aria-current', 'page')
        : e.removeAttribute('aria-current'),
    );
    if (arrive) {
      const node = inspecting ? $('#buildCaption') : scene ? visiting : caption;
      node.classList.remove('appear');
      requestAnimationFrame(() => node.classList.add('appear'));
    }
    translate();
    paint();
  }
  function paint() {
    if (!scenes[scene]) return;
    if (flight) {
      const { source, to, p } = flight,
        fade = ease((p - 0.395) / 0.235);
      const dest = scenes[to];
      if (fade < 1) project(scenes[source], flight, p, false, 1, sun);
      if (fade > 0) project(dest, flight, p, true, fade, sun);
      else dest.node.style.opacity = 0;
    } else project(scenes[scene], null, 0, false, 1, sun);
  }
  function finishConstruction() {
    if (!playing) return;
    accelerating = null;
    playing = false;
    buildingTime = 17.34;
    if (stageLayer) stageLayer.hidden = true;
    mark();
  }
  function fastForward() {
    if (playing && !accelerating) accelerating = { start: buildingTime, at: elapsed };
  }
  function arrive() {
    if (!flight) return;
    scenes[flight.source].node.hidden = true;
    scene = flight.to;
    flight = null;
    resetAim();
    present();
    if (document.activeElement === document.body && lastKeyboard) {
      (scene ? $('#further') : $('#approach')).focus({ preventScroll: true });
    }
  }
  function interrupt() {
    if (!flight) return;
    if (flight.p >= 0.44) arrive();
    else {
      scenes[flight.to].node.hidden = true;
      flight = null;
      present(false);
    }
  }
  async function visit(i) {
    menu.close();
    if (!pageReady) {
      queued = i;
      return;
    }
    const token = ++order;
    const wait = setTimeout(() => {
      if (order === token) notify(tr('Mekân hazırlanıyor…', 'Preparing view…'));
    }, 410);
    try {
      await loadScene(i);
    } catch {
      if (token === order) {
        notify(tr('Mekân yüklenemedi. Yeniden dene.', 'View could not load. Try again.'));
      }
      return;
    } finally {
      clearTimeout(wait);
    }
    if (token !== order) return;
    notify('');
    interrupt();
    if (inspecting) {
      inspecting = false;
      present(false);
    }
    if (i === scene) {
      if (!i && drawBuild && !reduce.matches) {
        accelerating = null;
        buildingTime = 0;
        lastBuild = -1;
        playing = true;
        manual = false;
        sun = requested = 0;
        level = 0;
        updateClock();
        present(false);
      }
      goalX = goalY = 0;
      targetLens = 1;
      if (reduce.matches) resetAim();
      paint();
      return;
    }
    audio.travel(i);
    body.classList.add('moving');
    caption.inert = visiting.inert = markers.inert = true;
    const dest = scenes[i].node;
    dest.style.opacity = 0;
    dest.hidden = false;
    world.append(dest);
    const takeoff = compose(scene, null, 0, false);
    fastForward();
    flight = {
      source: scene,
      to: i,
      takeoff,
      bearing: i === 3 || (scene === 1 && i === 2) ? -1 : 1,
      p: 0,
      duration: scene === 0 ? 2.52 : 2.06,
    };
    const base = compose(scene, flight, 0, false, true);
    takeoff.baseX = base.px;
    takeoff.baseY = base.py;
    if (reduce.matches) arrive();
    else start();
  }
  function layers() {
    menu.close();
    if (!pageReady) {
      queued = -1;
      return;
    }
    if (!drawBuild) {
      notify(tr('Katmanlar yüklenemedi.', 'Layers could not load.'));
      return;
    }
    order++;
    interrupt();
    finishConstruction();
    if (scene) scenes[scene].node.hidden = true;
    scene = 0;
    scenes[0].node.hidden = false;
    inspecting = true;
    resetAim();
    lastBuild = -1;
    buildingTime = 10.21;
    present();
    if (lastKeyboard) $('#exit').focus({ preventScroll: true });
  }
  function exitLayers() {
    inspecting = false;
    buildingTime = 17.34;
    present();
    if (lastKeyboard) $('#approach').focus({ preventScroll: true });
  }
  function updateClock() {
    const units = Math.round(18 * 60 + 42 + sun * 144);
    const value =
      String(Math.floor(units / 60)).padStart(2, '0') + ':' + String(units % 60).padStart(2, '0');
    $('#dimmer').style.setProperty('--hour', sun * 100 + '%');
    if ($('output').textContent !== value) $('output').textContent = value;
    dial.value = Math.round(sun * 100);
    dial.setAttribute('aria-valuetext', value);
  }
  function hour(to, animate) {
    fastForward();
    manual = true;
    requested = to;
    if (!animate || reduce.matches) {
      sun = requested;
      updateClock();
      paint();
    }
    start();
  }
  function zoomLabel() {
    const open = !!document.fullscreenElement || body.classList.contains('edge');
    label('full', text(open ? 'small' : 'full'));
    $('#full use').setAttribute('href', open ? '#contract' : '#expand');
  }
  function tick(now) {
    animation = 0;
    if (document.hidden || menu.open || !pageReady) return;
    const dt = last ? min(0.105, (now - last) / 1000) : 0.016;
    last = now;
    if (!reduce.matches) elapsed += dt;
    sample += dt;
    frames++;
    if (sample >= 1) {
      slow = frames / sample < 32 ? slow + sample : 0;
      fast = frames / sample > 48 ? fast + sample : 0;
      if (slow >= 3) low = true;
      if (fast >= 5) low = false;
      frames = sample = 0;
    }
    if (playing) {
      if (accelerating) {
        const t = clamp((elapsed - accelerating.at) / 1.06);
        buildingTime = mix(accelerating.start, 17.34, 0.24 * t + 0.76 * ease(t));
      } else buildingTime += dt * (buildingTime < 1.9 ? 2.15 : 1.63);
      if (buildingTime >= 17.32) finishConstruction();
    } else if (!inspecting && !reduce.matches) {
      if (!manual) {
        level += dt;
        requested = ease((level - 14) / 10) * (1 - ease((level - 34) / 11));
        if (level >= 49) level = 0;
      }
      if (Math.abs(requested - sun) > 0.0001) {
        sun = mix(sun, requested, 1 - Math.exp(-dt * (manual ? 3.1 : 6)));
        if (Math.abs(requested - sun) < 0.001) sun = requested;
        updateClock();
      }
    }
    const k = reduce.matches ? 1 : 1 - Math.exp(-dt * 10);
    lookX = mix(lookX, goalX, k);
    lookY = mix(lookY, goalY, k);
    lens = mix(lens, targetLens, k);
    if (flight) {
      flight.p = min(1, flight.p + dt / flight.duration);
      if (flight.p === 1) arrive();
    }
    paint();
    audio.tick(elapsed, scene, playing ? buildingTime : null, flight ? sin(PI * flight.p) : 0);
    if (!reduce.matches) start();
  }
  function start() {
    if (!animation && !document.hidden && !menu.open && pageReady)
      animation = requestAnimationFrame(tick);
  }
  function stop() {
    cancelAnimationFrame(animation);
    last = animation = 0;
  }
  let queued = null,
    lastKeyboard = false;
  async function setup() {
    // Fit the first terrain image to frame zero before waiting for the other maps.
    playing = !reduce.matches;
    const opening = compose(0, null, 0, false);
    const coast = $('#coast');
    coast.classList.add('ready');
    coast.style.transform =
      'translate3d(' + opening.px + 'px,' + opening.py + 'px,0) scale(' + opening.scale + ')';
    const extras = Promise.all([get('land', $('#terrain')), get('frame')]).catch(() => null);
    try {
      await loadScene(0);
      if (await extras) drawBuild = painter(stageLayer, images);
    } catch {
      $('#coast .day').hidden = false;
      notify(
        tr(
          'Sahne yüklenemedi. Yeniden denemek için sayfayı yenile.',
          'Refresh the page to load the scene.',
        ),
        12000,
      );
      return;
    }
    playing = !!drawBuild && !reduce.matches;
    if (!playing) {
      buildingTime = 17.34;
    }
    pageReady = true;
    scenes[0].day.hidden = false;
    scenes[0].node.classList.add('ready');
    $('#terrain').hidden = true;
    updateClock();
    present();
    start();
    if (queued !== null) {
      if (queued === -1) layers();
      else visit(queued);
    }
    // Fetch nearby views at low priority. Defer their simulation until a flight.
    if (!navigator.connection?.saveData)
      setTimeout(() => {
        for (const i of [1, 2, 3]) for (const n of [names[i], darkNames[i]]) get(n).catch(() => {});
      }, 1700);
  }

  for (const btn of all('[data-viewto]')) btn.onclick = () => visit(Number(btn.dataset.viewto));
  $('#further').onclick = () => visit(scene === 3 ? 1 : scene + 1);
  $('#menu').onclick = () => {
    stop();
    menu.showModal();
  };
  $('#close').onclick = () => menu.close();
  menu.addEventListener('click', (e) => {
    if (e.target === menu) menu.close();
  });
  menu.addEventListener('close', () => {
    last = 0;
    start();
  });
  $('[data-build]').onclick = layers;
  $('#exit').onclick = exitLayers;
  timeline.oninput = () => seek((+timeline.value * end) / 1000);
  $('#day').onclick = () => hour(0, true);
  $('#night').onclick = () => hour(1, true);
  dial.oninput = () => hour(+dial.value / 100, false);
  for (let j = 0; j <= 30; j++) el('b', '', $('.ticks'));
  all('.waves i').forEach((e, i) => (e.style.animationDelay = -i * 0.32 + 's'));
  $('#audio').onclick = () => {
    try {
      audio.toggle();
      $('#audio').setAttribute('aria-pressed', audio.on);
      const value = text(audio.on ? 'on' : 'sound');
      $('#audio span:last-child').textContent = value;
      label('audio', value);
    } catch {
      notify(tr('Bu tarayıcıda ses kullanılamıyor.', 'Audio is unavailable on this browser.'));
    }
  };
  $('#full').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (document.documentElement.requestFullscreen)
        await document.documentElement.requestFullscreen();
      else throw new Error('compact');
    } catch {
      body.classList.toggle('edge');
    }
    zoomLabel();
  };
  document.addEventListener('fullscreenchange', zoomLabel);
  $('#language').onclick = () => {
    english = !english;
    translate();
    if (location.protocol === 'http:' || location.protocol === 'https:') {
      const u = new URL(location.href);
      u.searchParams.set('lang', english ? 'en' : 'tr');
      history.replaceState(null, '', u);
    }
    paint();
  };
  document.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    lastKeyboard = true;
    if (menu.open) return;
    if (e.key === 'Escape') {
      if (body.classList.contains('edge')) {
        body.classList.remove('edge');
        zoomLabel();
      } else if (inspecting) exitLayers();
      else if (flight || scene) visit(0);
      else if (playing) finishConstruction();
      return;
    }
    if (e.target.tagName === 'INPUT') return;
    if (e.key === '+' || e.key === '=') zoom(targetLens + 0.18);
    if (e.key === '-') zoom(targetLens - 0.18);
    if (e.key === '0') zoom(1);
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      const step = e.key === 'ArrowLeft' ? -1 : 1;
      if (inspecting) {
        const j = clamp(steps.filter((v) => buildingTime >= v).length - 1 + step, 0, 6);
        $('#chapters').children[j].click();
        $('#chapters').children[j].focus();
      } else visit(((flight?.to ?? scene) + step + 4) % 4);
    }
  });
  document.addEventListener('pointerdown', () => (lastKeyboard = false), { capture: true });
  // Pointer-centred lens. An anchor in world space stays beneath the fingers.
  const separation = () => {
    const [a, b] = pointers.values();
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  function zoom(value, x = width / 2, y = height / 2) {
    if (flight || !pageReady) return;
    const next = clamp(value, 1, 1.68);
    const factor = next / targetLens;
    const { scale } = scope(scene);
    goalX = clamp(
      goalX * factor + ((x - width / 2) * (1 - factor)) / ((vertical ? 165 : 172) * scale),
      -5,
      5,
    );
    goalY = clamp(goalY * factor + ((y - height / 2) * (1 - factor)) / (128 * scale), -3.5, 3.5);
    targetLens = next;
    if (next === 1) goalX = goalY = 0;
    if (reduce.matches) {
      lens = next;
      lookX = goalX;
      lookY = goalY;
      paint();
    }
  }
  world.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      const d = clamp(e.deltaY * (e.deltaMode === 1 ? 16 : 1), -150, 150);
      zoom(targetLens * Math.exp(-d * 0.0016), e.clientX, e.clientY);
    },
    { passive: false },
  );
  world.addEventListener('pointerdown', (e) => {
    if (flight || e.button !== 0) return;
    world.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      pinch = { start: Math.max(1, separation()), from: targetLens };
      grab = tap = null;
      body.classList.add('looking');
    } else if (pointers.size === 1) {
      grab = {
        x: e.clientX,
        y: e.clientY,
        fromX: lookX,
        fromY: lookY,
        start: performance.now(),
        moved: false,
      };
    }
  });
  world.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId) || flight) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pointers.size === 2) {
      const [a, b] = pointers.values();
      zoom((pinch.from * separation()) / pinch.start, (a.x + b.x) / 2, (a.y + b.y) / 2);
      return;
    }
    if (!grab) return;
    const x = e.clientX - grab.x,
      y = e.clientY - grab.y;
    if (Math.hypot(x, y) > 6) {
      body.classList.add('looking');
      grab.moved = true;
    }
    const { scale } = scope(scene),
      range = vertical ? 3.4 : 1.75;
    goalX = clamp(grab.fromX + x / (scale * (vertical ? 165 : 172)), -range * lens, range * lens);
    goalY = clamp(grab.fromY + y / (128 * scale), -2 * lens, 2 * lens);
    if (reduce.matches) {
      lookX = goalX;
      lookY = goalY;
      paint();
    }
  });
  function release(e) {
    if (!pointers.delete(e.pointerId)) return;
    const now = performance.now();
    if (!flight && grab && !grab.moved && now - grab.start < 350 && e.type === 'pointerup') {
      if (tap && now - tap.time < 320 && Math.hypot(tap.x - grab.x, tap.y - grab.y) < 36) {
        zoom(targetLens > 1.1 ? 1 : 1.53, grab.x, grab.y);
        tap = null;
      } else tap = { time: now, x: grab.x, y: grab.y };
    }
    pinch = grab = null;
    if (!pointers.size) {
      body.classList.remove('looking');
      paint();
    }
  }
  for (const event of ['pointerup', 'lostpointercapture', 'pointercancel'])
    world.addEventListener(event, release);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else start();
  });
  reduce.addEventListener('change', () => {
    if (reduce.matches) {
      stop();
      finishConstruction();
      arrive();
      sun = requested;
      updateClock();
      paint();
    } else start();
  });
  translate();
  setup();
})();
