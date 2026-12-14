(() => {
  'use strict';
  const $ = (s) => document.querySelector(s),
    all = (s) => Array.from(document.querySelectorAll(s));
  const html = document.documentElement,
    { base } = html.dataset;
  let current = html.dataset.current;
  let english = html.lang === 'en';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const ease = 'cubic-bezier(.22,1,.36,1)';
  const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
  const menu = $('#directory'),
    trigger = $('#menu');
  const plateCache = new Map();

  function readImage(name) {
    if (plateCache.has(name)) return plateCache.get(name);
    const image = new Image();
    image.src = base + 'media/' + name + '.webp';
    const ready = image
      .decode()
      .catch((error) => {
        if (!image.naturalWidth) {
          plateCache.delete(name);
          throw error;
        }
      })
      .then(() => image);
    plateCache.set(name, ready);
    return ready;
  }

  // Preserve the original studio catalogue and filter across all the separate documents.
  function catalogue() {
    const from = document.referrer && new URL(document.referrer);
    const direct =
      from &&
      from.origin === location.origin &&
      /^\/(?:tr\/|fr\/|pt\/|de\/|es\/)?(?:projects\/)?$/.test(from.pathname);
    const key = 'villa-astra.origin';
    const fallback = english ? '/projects/#selected' : '/tr/projects/#selected';
    if (direct) {
      const url = new URL(
        from.pathname.endsWith('projects/') ? from.pathname : from.pathname + 'projects/',
        location.origin,
      );
      const filter = from.searchParams.get('work');
      if (/^(property|leisure|art|retail|grooming)$/.test(filter)) url.searchParams.set('work', filter);
      const path = url.pathname + url.search + '#selected';
      try {
        sessionStorage.setItem(key, path);
      } catch {}
      return path;
    }
    if (from && from.origin === location.origin && from.pathname.includes('/demo-astra/')) {
      try {
        const path = sessionStorage.getItem(key);
        if (path && /^\/(?:tr\/|fr\/|pt\/|de\/|es\/)?projects\//.test(path)) return path;
      } catch {}
    }
    return fallback;
  }
  const portfolio = catalogue();
  all('.studio-back').forEach((a) => (a.href = portfolio));
  const language = $('.lang');
  const header = $('header');
  const tourRoot = $('#tour');
  const notice = $('#notice');
  const routes = new Map([[current, $('main').cloneNode(true)]]);
  for (const template of all('template[data-route]')) {
    routes.set(template.dataset.route, template.content.firstElementChild);
  }
  const hrefFor = (key) => base + (key === 'home' ? '' : key + '/');
  let main = $('main'),
    controller,
    serial = 0,
    departure,
    lastSwap = -Infinity,
    timeout;
  function message(en, tr) {
    notice.textContent = english ? en : tr;
    notice.hidden = false;
    clearTimeout(timeout);
    timeout = setTimeout(() => (notice.hidden = true), 4000);
  }
  function localize() {
    html.lang = english ? 'en' : 'tr';
    for (const [key, attr] of [
      ['en', 'textContent'],
      ['alt', 'alt'],
      ['label', 'aria-label'],
    ]) {
      for (const el of all('[data-' + key + ']')) {
        if (el.closest('.departing')) continue;
        if (!el.hasAttribute('data-original'))
          el.dataset.original = attr === 'aria-label' ? el.getAttribute(attr) : el[attr];
        const value = english ? el.dataset[key] : el.dataset.original;
        if (attr === 'aria-label') el.setAttribute(attr, value);
        else if (el[attr] !== value) el[attr] = value;
      }
    }
    for (const a of all('a[data-page]')) {
      if (a.closest('.departing')) continue;
      a.search = english ? '?lang=en' : '';
      if (a.dataset.page === current && !a.classList.contains('brand') && !a.closest('main'))
        a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    }
    language.textContent = english ? 'TR' : 'EN';
    language.lang = language.hreflang = english ? 'tr' : 'en';
    language.href = '?lang=' + language.lang + location.hash;
    language.setAttribute('aria-label', english ? 'Türkçe' : 'English');
    const file = main.querySelector('[data-brochure]');
    if (file) file.href = base + 'contact/villa-astra-' + html.lang + '.pdf';
    document.title =
      current === 'home'
        ? 'Villa Astra · Miami, Florida'
        : main.querySelector('h1').textContent + ' · Villa Astra Miami';
    $('meta[property="og:title"]').content = document.title;
    $('meta[property="og:image"]').content = main.querySelector('.scene .plate').src;
    $('meta[name="description"]').content = (
      main.querySelector('.prose p:not(.rubric)') || $('body>footer p')
    ).textContent;
  }
  all('.routes a').forEach((el, i) => el.style.setProperty('--i', i));
  trigger.onclick = () => {
    menu.showModal();
    trigger.setAttribute('aria-expanded', 'true');
    controller.sync();
  };
  $('#close').onclick = () => menu.close();
  menu.addEventListener('click', (event) => {
    if (event.target === menu && event.clientX < menu.getBoundingClientRect().left) menu.close();
  });
  menu.addEventListener('close', () => {
    trigger.setAttribute('aria-expanded', 'false');
    controller.sync();
  });

  const targets = {
    architecture: '60% 54%',
    interiors: '65% 53%',
    location: '69% 45%',
    contact: '39% 62%',
    home: '50% 52%',
  };
  function compact() {
    header.classList.toggle('compact', scrollY > Math.min(innerHeight * 0.58, 460));
  }
  function remember() {
    const rect = tourRoot.getBoundingClientRect();
    return {
      y: scrollY,
      tourTop: rect.top < innerHeight && rect.bottom > 0 ? rect.top : undefined,
      tour: tour?.pose(),
      place: main.querySelector('[data-place][aria-pressed=true]')?.dataset.place,
      sheet: main.querySelector('[data-sheet][aria-pressed=true]')?.dataset.sheet,
      stage: main.querySelector('[data-at][aria-pressed=true]')?.dataset.at,
    };
  }
  function save() {
    history.replaceState(remember(), '');
  }
  function restoreScroll(state) {
    // Translated chapters can change height above the shared tour.
    const top =
      state.tourTop == null ? state.y : scrollY + tourRoot.getBoundingClientRect().top - state.tourTop;
    scrollTo({ top, behavior: 'instant' });
  }
  function jump(hash, smooth = false) {
    const node = hash && document.getElementById(hash.slice(1));
    const behavior = smooth && !motion.matches ? 'smooth' : 'instant';
    if (node) {
      node.tabIndex = -1;
      node.focus({ preventScroll: true });
      node.scrollIntoView({ behavior, block: 'start' });
    } else scrollTo({ top: 0, behavior });
  }

  // Keep the actual previous frame (including the water and any unfinished construction)
  // over the decoded destination. Only its opacity falls, so the page never shows through.
  function dissolve(next, restore) {
    const top = scrollY;
    const old = main;
    const atHero = top < 50 && !restore?.y;
    const layer = old;
    layer.classList.add('departing');
    layer.querySelector('h1').removeAttribute('id');
    layer.inert = true;
    layer.setAttribute('aria-hidden', 'true');
    layer.style.top = -top + 'px';
    if (!motion.matches && top + innerHeight >= old.offsetHeight) {
      // The live viewer remains mounted. Include its last frame in the outgoing fade.
      layer.append(tour?.snapshot() || tourRoot.cloneNode(true), $('body>footer').cloneNode(true));
    }
    controller.destroy();
    old.before(next);
    main = next;
    if (!motion.matches) {
      next.classList.add('arriving');
      departure = layer;
      const windowNode = old.querySelector('.window');
      const shot = next.querySelector('.window');
      const anim = (node, frames, duration, delay = 0, easing = ease) =>
        node.animate(frames, { duration, delay, easing, fill: 'both' });
      if (atHero) {
        windowNode.style.transformOrigin = targets[current];
        anim(
          windowNode,
          [{ transform: 'none' }, { transform: 'scale(1.26)' }],
          960,
          0,
          'cubic-bezier(.37,0,.63,1)',
        );
        anim(old.querySelector('.heading'), [{ opacity: 1 }, { opacity: 0 }], 345);
        shot.style.transformOrigin = targets[current];
        anim(shot, [{ transform: 'scale(1)' }, { transform: 'scale(1.046)' }], 1350, 145);
      }
      const fade = anim(
        layer,
        [{ opacity: 1 }, { opacity: 0 }],
        atHero ? 660 : 490,
        atHero ? 145 : 0,
        'cubic-bezier(.37,0,.63,1)',
      );
      fade.onfinish = () => {
        layer.remove();
        if (departure === layer) departure = null;
      };
    } else old.remove();
    html.dataset.current = current;
    localize();
    controller = mount(main, restore);
    main.focus({ preventScroll: true });
    if (restore?.y != null) restoreScroll(restore);
    else jump(location.hash);
    compact();
    lastSwap = performance.now();
  }
  let pendingURL;
  async function go(url, restore = null) {
    if (!restore && pendingURL === url.href) return;
    pendingURL = null;
    const id = ++serial;
    header.classList.remove('waiting');
    const key = [...routes.keys()].find((k) => hrefFor(k) === url.pathname);
    if (!key) return;
    notice.hidden = true;
    if (menu.open) menu.close();
    const switchPage = key !== current;
    const switchLang = (url.searchParams.get('lang') === 'en') !== english;
    let next;
    if (switchPage) {
      pendingURL = url.href;
      next = document.importNode(routes.get(key), true);
      next.querySelector('.terrain')?.removeAttribute('src');
      const incoming = next.querySelector('.scene .plate');
      const wait = setTimeout(() => {
        if (id === serial) header.classList.add('waiting');
      }, 240);
      try {
        await incoming.decode();
      } catch {
        if (!incoming.naturalWidth) {
          if (id === serial) {
            if (restore)
              history.replaceState(remember(), '', hrefFor(current) + (english ? '?lang=en' : ''));
            message('Image unavailable. Please try again.', 'Görüntü yüklenemedi. Yeniden deneyin.');
          }
          return;
        }
      } finally {
        clearTimeout(wait);
        if (id === serial) {
          pendingURL = null;
          header.classList.remove('waiting');
        }
      }
      if (id !== serial) return;
    }
    // Only changing pages adds a step to Back. Language, hash and viewer
    // controls belong to the current page, even after several selections.
    const previous = remember();
    if (!restore && location.href !== url.href) {
      if (switchPage) {
        history.replaceState(previous, '');
        history.pushState({}, '', url);
      } else history.replaceState(previous, '', url);
    }
    if (restore || switchPage) {
      departure?.remove();
      departure = null;
    }
    english = url.searchParams.get('lang') === 'en';
    current = key;
    if (switchPage) dissolve(next, restore);
    else {
      if (switchLang) {
        localize();
        controller.book?.localizePages();
      }
      if (restore?.y != null) {
        controller.restore(restore);
        restoreScroll(restore);
      } else if (!switchLang) jump(url.hash, true);
      if (switchLang && !restore) {
        if (previous.tourTop != null) restoreScroll(previous);
        save();
      }
    }
    language.hash = url.hash;
  }

  // Keep the independent HTML URLs and native new-tab behavior.
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[data-page],a.lang,a[href^="#"]');
    if (
      !link ||
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    event.preventDefault();
    if (
      link.closest('.departing') ||
      (link.matches('.primary,.down') && performance.now() - lastSwap < 460)
    )
      return;
    go(new URL(link.href));
  });
  function warm(event) {
    const a = event.target.closest('a[data-shot]');
    if (a && !navigator.connection?.saveData && a.dataset.page !== current)
      readImage(a.dataset.shot).catch(() => {});
  }
  for (const type of ['pointerover', 'pointerdown', 'focusin'])
    document.addEventListener(type, warm, { passive: true });
  history.scrollRestoration = 'manual';
  window.addEventListener('scroll', compact, { passive: true });
  window.addEventListener('popstate', (e) => {
    const url = new URL(location.href);
    if (english) url.searchParams.set('lang', 'en');
    else url.searchParams.delete('lang');
    if (url.href !== location.href) history.replaceState(e.state, '', url);
    go(url, e.state || {});
  });
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) {
      if (menu.open) menu.close();
      controller.sync();
    }
  });
  document.addEventListener('visibilitychange', () => controller.sync());
  motion.addEventListener('change', () => {
    if (motion.matches) departure?.remove();
    controller.sync();
  });

  // Both selectors retain every choice. The last request wins even if images decode out of order.
  function controls(buttons, select) {
    buttons.forEach((button, i) => {
      button.onclick = () => select(i);
      button.onkeydown = (e) => {
        if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
        e.preventDefault();
        const n = buttons.length;
        const j =
          e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? n - 1
              : (i + (e.key === 'ArrowRight' ? 1 : -1) + n) % n;
        buttons[j].focus({ preventScroll: true });
        select(j);
      };
    });
  }
  function bayTour(page, signal) {
    const figure = page.querySelector('.panorama');
    if (!figure) return;
    const find = (s) => Array.from(page.querySelectorAll(s));
    const bearing = page.querySelector('.bearing');
    const buttons = find('[data-place]'),
      views = find('.vista'),
      details = find('.detail');
    let desired = 0,
      active = 0,
      serial = 0,
      start;

    // One water simulation for the visible panorama. Its photograph and canvas
    // share a single crop, so landmarks stay registered through a resize.
    let frame = 0,
      visible = false,
      elapsed = 0,
      previous = 0;
    const tides = new Map();
    function tick(now) {
      frame = 0;
      if (signal.aborted || !visible || document.hidden || menu.open || motion.matches) return;
      const view = views[active],
        img = view.querySelector('img');
      if (now - previous >= 33 && img.complete && img.naturalWidth) {
        if (previous) elapsed += Math.min(0.09, (now - previous) / 1000);
        previous = now;
        const source = img.currentSrc;
        if (tides.get(view)?.source !== source) {
          view.querySelectorAll('canvas').forEach((pane) => pane.remove());
          try {
            const draw = window.AstraClimate.tide(
              view.firstElementChild,
              buttons[active].dataset.place,
              img,
            );
            tides.set(view, { source, draw });
          } catch {
            tides.set(view, { source });
          }
        }
        tides.get(view).draw?.(elapsed);
      }
      frame = requestAnimationFrame(tick);
    }
    function resume() {
      previous = 0;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(tick);
    }
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      resume();
    });
    visibility.observe(figure);
    signal.addEventListener('abort', () => {
      visibility.disconnect();
      cancelAnimationFrame(frame);
    });
    for (const [node, type] of [
      [document, 'visibilitychange'],
      [motion, 'change'],
      [menu, 'close'],
    ])
      node.addEventListener(type, resume, { signal });
    async function select(index, instant = false) {
      desired = index;
      const request = ++serial;
      figure.removeAttribute('aria-busy');
      if (active === index) return;
      const view = views[index],
        img = view.querySelector('img');
      figure.setAttribute('aria-busy', 'true');
      img.loading = 'eager';
      try {
        await img.decode();
      } catch {
        if (!img.naturalWidth) {
          if (request === serial && !signal.aborted) {
            desired = active;
            figure.removeAttribute('aria-busy');
            message(
              'Image unavailable. Please try again.',
              'Görüntü yüklenemedi. Yeniden deneyin.',
            );
            img.src = img.src;
          }
          return;
        }
      }
      if (request !== serial || signal.aborted) return;
      figure.removeAttribute('aria-busy');
      // Keep all four photographs in register. The browser can reverse
      // their opacity transitions mid-flight without removing a layer.
      views.forEach((v, i) => {
        v.setAttribute('aria-hidden', i !== index);
        buttons[i].setAttribute('aria-pressed', i === index);
        details[i].setAttribute('aria-hidden', i !== index);
      });
      const point = buttons[index].style;
      bearing.style.transform = `translate(${point.getPropertyValue('--x')},${point.getPropertyValue('--y')})`;
      active = index;
      if (!instant) save();
      if (instant) {
        for (const layer of [...views, bearing])
          layer.getAnimations().forEach((animation) => animation.finish());
      } else if (!motion.matches) {
        details[index].getAnimations().forEach((animation) => animation.cancel());
        details[index].animate(
          [
            { opacity: 0, transform: 'translateY(8px)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 620, easing: ease },
        );
      }
    }
    controls(buttons, select);
    figure.ontouchstart = (e) => {
      start = e.touches.length === 1 ? e.touches[0] : null;
    };
    figure.ontouchend = (e) => {
      if (!start) return;
      const dx = e.changedTouches[0].clientX - start.clientX;
      const dy = e.changedTouches[0].clientY - start.clientY;
      if (Math.abs(dx) > Math.max(38, Math.abs(dy) * 1.45))
        select((desired + (dx < 0 ? 1 : -1) + views.length) % views.length);
      start = null;
    };
    const nearby = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        nearby.disconnect();
        if (!navigator.connection?.saveData)
          for (const img of find('.vista img')) img.loading = 'eager';
      },
      { rootMargin: '160px' },
    );
    nearby.observe(figure);
    signal.addEventListener('abort', () => nearby.disconnect());
    return (name) => {
      const i = buttons.findIndex((el) => el.dataset.place === name);
      if (i >= 0) select(i, true);
    };
  }

  // Each proof is a direct rendering of the corresponding brochure page.
  // Selecting a leaf changes both the preview and the PDF page it opens.
  function folio(page, signal) {
    const book = page.querySelector('.folio');
    if (!book) return;
    const buttons = [...book.querySelectorAll('[data-sheet]')];
    const preview = book.querySelector('.proof');
    let current = 0,
      language,
      request = 0;
    function localizePages() {
      const lang = html.lang;
      if (language === lang) return;
      language = lang;
      ++request;
      buttons.forEach((button, index) => {
        const image = new Image(1200, 750);
        image.alt = '';
        image.decoding = 'async';
        image.loading = 'lazy';
        image.src = base + 'contact/folio/' + lang + '-' + (index + 1) + '.webp';
        button.replaceChildren(image);
      });
      place(current, true);
    }
    function place(index, instant) {
      const old = preview.querySelector('img');
      const next = buttons[index].querySelector('img').cloneNode();
      const reverse = index < current;
      const animate = old && index !== current && !instant && !motion.matches;
      preview.href = page.querySelector('[data-brochure]').href + '#page=' + (index + 1);
      preview.setAttribute('aria-label', buttons[index].getAttribute('aria-label') + ' · PDF');
      preview.replaceChildren(next);
      if (animate) {
        const leaf = document.createElement('div');
        leaf.className = reverse ? 'turn reverse' : 'turn';
        leaf.setAttribute('aria-hidden', 'true');
        const turning = document.createElement('div');
        turning.className = 'turning';
        if (reverse) turning.append(old);
        leaf.append(reverse ? next.cloneNode() : old);
        turning.append(leaf);
        preview.append(turning);
        const finish = (event) => {
          if (event.animationName === 'leaf-out') turning.remove();
        };
        leaf.addEventListener('animationend', finish);
        leaf.addEventListener('animationcancel', finish);
      }
      current = index;
      buttons.forEach((button, i) => button.setAttribute('aria-pressed', i === index));
    }
    async function select(index, instant = false) {
      const id = ++request;
      if (index === current) return;
      const img = buttons[index].querySelector('img');
      img.loading = 'eager';
      try {
        await img.decode();
      } catch {
        if (!img.naturalWidth) {
          if (id === request && !signal.aborted)
            message(
              'Image unavailable. Please try again.',
              'Görüntü yüklenemedi. Yeniden deneyin.',
            );
          return;
        }
      }
      if (signal.aborted || id !== request) return;
      place(index, instant);
      if (!instant) save();
    }
    localizePages();
    book.hidden = false;
    controls(buttons, select);
    return {
      localizePages,
      restore(sheet) {
        const index = buttons.findIndex((b) => b.dataset.sheet === sheet);
        if (index >= 0) select(index, true);
      },
    };
  }

  // The same registered surfaces used by the opening camera, here cropped
  // to each photograph. Keep one clock for the visible spreads on this page.
  function chapters(page, signal) {
    const entries = new Map();
    let raf = 0,
      last = 0,
      elapsed = 0;
    function update(now) {
      raf = 0;
      if (signal.aborted || document.hidden || motion.matches || menu.open) return;
      const dt = last ? Math.min(90, now - last) : 0;
      last = now;
      elapsed += dt / 1000;
      let playing = false;
      for (const entry of entries.values()) {
        if (entry.visible) playing = true;
        if (!entry.visible || !entry.img.naturalWidth) continue;
        const { img, lens } = entry;
        if (entry.source !== img.currentSrc && img.complete) {
          lens.querySelector('.air')?.remove();
          entry.source = img.currentSrc;
          const air = document.createElement('div');
          air.className = 'air';
          lens.append(air);
          try {
            entry.tick = window.AstraClimate(air, entry.id, img);
          } catch {
            entry.tick = null;
            air.remove();
          }
        }
        entry.tick?.(elapsed, 18, false, false);
      }
      if (playing) raf = requestAnimationFrame(update);
    }
    function sync() {
      cancelAnimationFrame(raf);
      last = 0;
      if (
        !signal.aborted &&
        !motion.matches &&
        !menu.open &&
        !document.hidden &&
        [...entries.values()].some((e) => e.visible)
      )
        raf = requestAnimationFrame(update);
    }
    const size = new ResizeObserver((changes) => {
      for (const { target, contentRect } of changes) {
        const { lens, img } = entries.get(target);
        const ratio = Number(img.getAttribute('width')) / Number(img.getAttribute('height'));
        const width = Math.max(contentRect.width, contentRect.height * ratio);
        lens.style.width = width + 'px';
        lens.style.height = width / ratio + 'px';
      }
    });
    const visible = new IntersectionObserver((changes) => {
      for (const { target, isIntersecting } of changes)
        entries.get(target).visible = isIntersecting;
      sync();
    });
    for (const figure of page.querySelectorAll('figure[data-light]')) {
      const lens = figure.firstElementChild;
      const img = lens.querySelector('img');
      const id = { pool: 1, room: 2, loggia: 4, suite: 5 }[figure.dataset.light];
      entries.set(figure, { id, lens, img, visible: false });
      size.observe(figure);
      visible.observe(figure);
    }
    signal.addEventListener('abort', () => {
      cancelAnimationFrame(raf);
      size.disconnect();
      visible.disconnect();
      entries.clear();
    });
    return sync;
  }

  function mount(page, state) {
    const $ = (s) => page.querySelector(s),
      all = (s) => Array.from(page.querySelectorAll(s));
    const lifetime = new AbortController();
    const { signal } = lifetime;
    const poster = $('.scene .plate'),
      scene = $('.scene'),
      lens = $('.lens'),
      windowFrame = $('.window');
    const assembly = $('.building'),
      isHome = !!assembly;
    const refreshStories = page.querySelector('[data-light]') ? chapters(page, signal) : null;
    const variant = scene.dataset.scene;
    const camera = ['coast', 'pool', 'room', 'roof', 'loggia'].indexOf(variant);

    // A single ambient clock drives the registered water, fire and foreground.
    const W = 1672,
      H = 941;
    const focus = [
      [0.12, 0.16],
      [0.64, 0.54],
      [0.67, 0.55],
      [0.41, 0.54],
      [0.49, 0.5],
    ][camera];
    let width = 0,
      height = 0,
      x = 0,
      y = 0,
      portrait = false;
    let elapsed = 0,
      last = 0,
      raf = 0,
      slow = false,
      frames = 0,
      period = 0;
    let painter = null,
      climate = null,
      time = 0,
      ended = !html.classList.contains('assemble');
    let inView = true,
      refreshLayers;
    const tree = window.AstraSite;
    function measure() {
      width = windowFrame.clientWidth;
      height = windowFrame.clientHeight;
      portrait = width / height < 1;
      const ratio = camera === 4 ? 1.5 : W / H;
      const fitHeight = isHome && portrait ? 0.815 : 1;
      const w = Math.max(width, height * ratio * fitHeight),
        h = w / ratio;
      const fx = isHome ? clamp(0.1 + (1.66 - width / height) * 0.62, 0.07, 0.41) : focus[0];
      // In portrait leave a sliver of sky beside the first slab (x = 665).
      x =
        portrait && isHome
          ? Math.max((width - w) * 0.604, width * 0.07 - (665 / W) * w)
          : (width - w) * fx;
      y = (height - h) * (portrait && isHome ? 0 : focus[1]);

      scene.style.width = w + 'px';
      scene.style.height = h + 'px';
      scene.style.left = x + 'px';
      scene.style.top = y + 'px';
      scene.style.transform = 'none';

      if (!raf) paint(0);
    }
    function complete() {
      if (!isHome || signal.aborted) return;
      html.classList.remove('assemble');
      ended = true;
      assembly.hidden = true;
      painter = null;
    }
    function paint(dt) {
      const still = motion.matches;
      const phase = still ? 0 : (1 - Math.cos(elapsed * 0.25)) * 0.5;
      const gain = slow ? 0.64 : 1;
      let extra = 0,
        sweep = 0,
        exposure = ended ? 18 : 0;
      if (!ended && tree) {
        if (painter) time = Math.min(tree.duration, time + dt * 1000);
        const p = time / tree.duration;
        if (p >= 1 || still) complete();
        else {
          // Column groups advance at a constant rate before a gentler pool fill.
          const progress = p + 0.035 * Math.sin(Math.PI * p);
          exposure = progress * tree.end;
          painter?.(exposure);
          // The portrait camera follows the projecting terrace back to its
          // bearings, keeping the curved nose inside the narrow crop.
          const remaining = 0.5 + 0.5 * Math.cos(p * Math.PI);
          sweep = portrait ? Math.min(54, height * 0.057) * remaining : 0;
          extra = 0.022 * remaining;
        }
      }
      const zoom = still ? 1 : 1.016 + 0.031 * phase * gain + extra;
      const u = still ? 0 : sweep + Math.sin(elapsed * 0.235) * 0.006 * width * gain;
      const v = still ? 0 : Math.sin(elapsed * 0.19) * 0.005 * height * gain;
      lens.style.transform = 'translate3d(' + u + 'px,' + v + 'px,0) scale(' + zoom + ')';
      if (climate && !still) climate(elapsed, ended ? 18 : exposure, slow, portrait);
    }
    function animate(now) {
      raf = 0;
      if (signal.aborted || !inView || document.hidden || motion.matches || menu.open) return;
      const dt = last ? Math.min(0.14, (now - last) / 1000) : 0;
      last = now;
      elapsed += dt;
      period += dt;
      frames++;
      if (period >= 2) {
        if (frames / period < 32) slow = true;
        if (frames / period > 50) slow = false;
        period = frames = 0;
      }
      paint(dt);
      raf = requestAnimationFrame(animate);
    }
    function sync() {
      if (signal.aborted) return;
      scene.classList.toggle('sleeping', !inView || document.hidden || menu.open);
      refreshLayers?.();
      refreshStories?.();
      if (motion.matches) {
        complete();
        windowFrame.getAnimations().forEach((a) => a.cancel());
      }
      cancelAnimationFrame(raf);
      raf = last = 0;
      if (!motion.matches && !document.hidden && !menu.open && inView)
        raf = requestAnimationFrame(animate);
      else if (motion.matches) paint(0);
    }
    async function setup() {
      try {
        if (!ended && tree) {
          const [land, frame, coast] = await Promise.all(['land', 'frame', 'coast'].map(readImage));
          if (signal.aborted) return;
          if (!ended && html.classList.contains('assemble')) {
            clearTimeout(window.astraTimeout);
            painter = tree.painter(assembly, { land, frame, coast });
            painter(0);
            assembly.hidden = false;
          } else complete();
        } else await poster.decode();
      } catch {
        complete();
      }
      if (signal.aborted) return;
      if (camera <= 4 && poster.naturalWidth) {
        const air = document.createElement('div');
        air.className = 'air';
        scene.append(air);
        try {
          climate = window.AstraClimate(air, camera, poster);
        } catch {
          air.remove();
        }
      }
      sync();
    }

    // Foundation, columns, structure, screens and garden. A single playhead
    // drives the cutaway, the photographic assembly and its lens.
    function layers() {
      const panel = $('#structure');
      if (!panel) return;
      const mount = panel.querySelector('.study-lens'),
        canvas = mount.querySelector('canvas'),
        paper = panel.querySelector('.study'),
        study = window.AstraStudy?.(paper),
        buttons = all('[data-at]'),
        stops = buttons.map((b) => Number(b.dataset.at)),
        zooms = [1.42, 1.29, 1.018, 1.13, 1];
      let preparation, draw, water, move;
      let zoom = 1,
        position = tree.end,
        visible = false,
        frame = 0,
        last = 0,
        clock = 0,
        requested = 0;

      // Fit all the layers to the very same crop, even the small water patches.
      const fit = new ResizeObserver((entries) => {
        for (const {
          target,
          contentRect: { width, height },
        } of entries) {
          if (target === paper) {
            // Match the ink strokes to physical pixels, especially on small screens.
            paper.width = Math.min(1260, Math.round(width * devicePixelRatio));
            paper.height = Math.min(918, Math.round(height * devicePixelRatio));
            study?.(position);
            continue;
          }
          const w = Math.max(width, (height * W) / H);
          mount.style.width = w + 'px';
          mount.style.height = (w * H) / W + 'px';
        }
      });
      fit.observe(paper);
      fit.observe(mount.parentElement);
      function render(t) {
        mount.style.setProperty('--magnify', zoom);
        study?.(t);
        canvas.hidden = t >= tree.end;
        if (!canvas.hidden) draw(t);
      }
      function advance(now) {
        frame = 0;
        const dt = last ? Math.min(100, now - last) : 0;
        last = now;
        if (move) {
          move.elapsed += dt;
          const f = clamp(move.elapsed / move.duration);
          const k = 0.5 - 0.5 * Math.cos(f * Math.PI);
          position = move.from + (move.to - move.from) * k;
          zoom = move.fromZoom + (move.toZoom - move.fromZoom) * k;
          if (f === 1) {
            position = move.to;
            move = null;
          }
          render(position);
        }
        clock += dt / 1000;
        water?.(clock, position, slow, false);
        if (water || move) frame = requestAnimationFrame(advance);
      }
      refreshLayers = () => {
        cancelAnimationFrame(frame);
        last = 0;
        if (motion.matches && move) {
          position = move.to;
          zoom = move.toZoom;
          move = null;
          render(position);
        }
        if (
          !signal.aborted &&
          visible &&
          !motion.matches &&
          !document.hidden &&
          !menu.open &&
          (water || move)
        )
          frame = requestAnimationFrame(advance);
      };
      const ensure = () =>
        (preparation ??= (async () => {
          const [land, frame, coast] = await Promise.all(['land', 'frame', 'coast'].map(readImage));
          if (signal.aborted) return;
          draw = tree.painter(canvas, { land, frame, coast });
          if (window.AstraClimate) {
            const air = document.createElement('div');
            air.className = 'air';
            mount.append(air);
            try {
              water = window.AstraClimate(air, 0, coast);
            } catch {
              air.remove();
            }
          }
          refreshLayers();
        })().catch((err) => {
          preparation = null;
          throw err;
        }));
      const select = async (index, instant = false) => {
        const id = ++requested;
        try {
          await ensure();
        } catch {
          if (!signal.aborted && id === requested)
            message(
              'The layers could not load. Try again.',
              'Katmanlar yüklenemedi. Yeniden deneyin.',
            );
          return;
        }
        if (id !== requested || signal.aborted) return;
        buttons.forEach((btn, i) => btn.setAttribute('aria-pressed', index === i));
        all('.captions p').forEach((p, i) => (p.hidden = i !== index));
        if (!instant) save();
        const to = stops[index];
        if (instant || motion.matches || to === position) {
          move = null;
          zoom = zooms[index];
          position = to;
          render(to);
        } else {
          // Reversing direction starts at the last drawn exposure.
          move = {
            from: position,
            to,
            fromZoom: zoom,
            toZoom: zooms[index],
            elapsed: 0,
            duration: clamp(Math.abs(to - position) * 108, 680, 1560),
          };
        }
        refreshLayers();
      };
      controls(buttons, select);
      const watch = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible) ensure().catch(() => {});
        refreshLayers();
      });
      watch.observe(panel);
      signal.addEventListener('abort', () => {
        fit.disconnect();
        watch.disconnect();
        cancelAnimationFrame(frame);
      });
      return (stage) => {
        const i = buttons.findIndex((btn) => btn.dataset.at === stage);
        if (i >= 0) select(i, true);
      };
    }

    const sizing = new ResizeObserver(measure);
    sizing.observe(windowFrame);
    measure();
    // Once the last strip sits behind the opaque masthead, its water and
    // lighting no longer need to draw while the reader is in the next room.
    const visible = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (!inView && scrollY > windowFrame.clientHeight * 0.95) complete();
        sync();
      },
      { rootMargin: '-64px 0px 0px' },
    );
    visible.observe(windowFrame);
    const reveal = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const node = entry.target;
          node.classList.toggle('visible', entry.isIntersecting);
          if (!entry.isIntersecting || node.dataset.arrived) continue;
          node.dataset.arrived = '1';
          if (motion.matches) continue;
          const picture = node.matches('.photograph');
          node.animate(
            picture
              ? [
                  { clipPath: 'inset(0 0 14% 0)', opacity: 0.35 },
                  { clipPath: 'inset(0 0 0 0)', opacity: 1 },
                ]
              : [
                  { transform: 'translateY(16px)', opacity: 0 },
                  { transform: 'none', opacity: 1 },
                ],
            { duration: 1150, easing: ease },
          );
        }
      },
      { threshold: 0.12 },
    );
    all('.prose,.photograph,.studio>div,#structure').forEach((el) => reveal.observe(el));

    setup();
    const book = folio(page, signal),
      setStage = layers(),
      setPlace = bayTour(page, signal);
    function restore(saved) {
      if (saved?.place) setPlace?.(saved.place);
      if (saved?.sheet) book?.restore(saved.sheet);
      if (saved?.stage) setStage?.(saved.stage);
    }
    restore(state);
    return {
      sync,
      book,
      restore,
      destroy() {
        lifetime.abort();
        clearTimeout(window.astraTimeout);
        cancelAnimationFrame(raf);
        sizing.disconnect();
        visible.disconnect();
        reveal.disconnect();
        if (isHome && html.classList.contains('assemble')) {
          page.classList.add('assembling');
          html.classList.remove('assemble');
        }
      },
    };
  }
  localize();
  // One tour for all routes. Swapping <main> cannot destroy the WebGL context,
  // interrupt a pending panorama or replace the visitor's current camera.
  const lifetime = new AbortController();
  const tour = window.AstraTour?.(tourRoot, {
    signal: lifetime.signal,
    base,
    motion,
    menu,
    controls,
    save,
    message,
  });
  if (history.state?.tour) tour?.restore(history.state.tour);
  window.addEventListener('pagehide', (e) => {
    if (!e.persisted) lifetime.abort();
  });
  controller = mount(main, history.state);
  compact();
})();
