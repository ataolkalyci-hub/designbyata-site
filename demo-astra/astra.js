(() => {
  'use strict';
  const $ = (s) => document.querySelector(s),
    all = (s) => Array.from(document.querySelectorAll(s));
  const html = document.documentElement,
    { current, base } = html.dataset;
  const english = html.lang === 'en',
    lang = english ? 'en' : 'tr';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const ease = 'cubic-bezier(.22,1,.36,1)';
  const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
  const poster = $('.scene .plate'),
    scene = $('.scene'),
    lens = $('.lens'),
    windowFrame = $('.window');
  const assembly = $('.building'),
    intro = $('.terrain'),
    isHome = !!assembly;
  const variant = scene.dataset.scene;
  const camera = ['coast', 'pool', 'room', 'roof', 'loggia'].indexOf(variant);

  const menu = $('#directory'),
    trigger = $('#menu');
  const plateCache = new Map();

  function readImage(name) {
    if (plateCache.has(name)) return plateCache.get(name);
    const image = name === variant ? poster : name === 'land' && intro ? intro : new Image();
    if (!image.hasAttribute('src')) image.src = base + 'media/' + name + '.webp';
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
  if (english) {
    all('[data-en]').forEach((e) => (e.textContent = e.dataset.en));
    all('[data-alt]').forEach((e) => (e.alt = e.dataset.alt));
    all('[data-label]').forEach((e) => e.setAttribute('aria-label', e.dataset.label));
    language.textContent = 'TR';
    language.lang = language.hreflang = 'tr';
    language.href = '?lang=tr';
    language.setAttribute('aria-label', 'Türkçe');
    if (!isHome) document.title = $('h1').textContent + ' · Villa Astra Miami';
    if ($('[data-brochure]')) $('[data-brochure]').href = 'villa-astra-en.pdf';
    const description = $('.prose p:not(.rubric)') || $('footer p');
    $('meta[name="description"]').content = description.textContent;
  }
  for (const link of all('[data-page]')) {
    if (english) link.search = '?lang=en';
    const warm = () => {
      if (!navigator.connection?.saveData) readImage(link.dataset.shot).catch(() => {});
    };
    link.addEventListener('pointerenter', warm, { once: true });
    link.addEventListener('focus', warm, { once: true });
    link.addEventListener('touchstart', warm, { once: true, passive: true });
  }
  all('.routes a').forEach((el, i) => el.style.setProperty('--i', i));
  trigger.onclick = () => {
    menu.showModal();
    trigger.setAttribute('aria-expanded', 'true');
    sync();
  };
  $('#close').onclick = () => menu.close();
  menu.addEventListener('close', () => {
    trigger.setAttribute('aria-expanded', 'false');
    sync();
  });

  // A page-specific focal point keeps the camera on the next threshold.
  const targets = {
    architecture: '61% 56%',
    interiors: '67% 52%',
    location: '71% 43%',
    contact: '39% 62%',
    home: '50% 52%',
  };
  const nativeTransition =
    'onpageswap' in window && 'onpagereveal' in window && 'CSSViewTransitionRule' in window;
  let leaving = false;
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[data-page]');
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
    const next = link.dataset.page;
    if (menu.open) menu.close();
    if (current === next) {
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: motion.matches ? 'instant' : 'smooth' });
      return;
    }
    if (motion.matches) return;
    if (leaving) {
      event.preventDefault();
      return;
    }
    if (nativeTransition) {
      if (scrollY > 40) html.dataset.scrolled = 'true';
      return;
    }
    // Browsers without cross-document view transitions get a brief dolly and a matching arrival.
    event.preventDefault();
    leaving = true;
    const atHero = scrollY < 40;
    const focus = targets[next];
    const cameraNode = atHero ? windowFrame : document.querySelector('main');
    cameraNode.style.transformOrigin = focus;
    cameraNode.animate(
      [{ transform: 'scale(1)' }, { transform: atHero ? 'scale(1.36)' : 'scale(1.018)' }],
      { duration: 670, easing: 'cubic-bezier(.4,0,.5,1)', fill: 'forwards' },
    );
    const cover = document.createElement('div');
    cover.className = 'transfer';
    const pic = new Image();
    pic.src = base + 'media/' + link.dataset.shot + '.webp';
    pic.alt = '';
    pic.style.objectPosition = focus;
    cover.append(pic);
    document.body.append(cover);
    cover.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 420,
      delay: 180,
      fill: 'both',
      easing: ease,
    });
    pic.animate([{ transform: 'scale(1.16)' }, { transform: 'scale(1.04)' }], {
      duration: 870,
      fill: 'both',
      easing: ease,
    });
    setTimeout(() => location.assign(link.href), 570);
  });
  window.addEventListener('pageshow', (e) => {
    delete html.dataset.scrolled;
    if (!e.persisted) return;
    if (leaving) {
      for (const node of [windowFrame, $('main')]) node.getAnimations().forEach((a) => a.cancel());
      $('.transfer')?.remove();
      leaving = false;
    }
    if (menu.open) menu.close();
    sync();
  });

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
  let inView = true;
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
    x = (width - w) * (portrait && isHome ? 0.662 : fx);
    y = (height - h) * (portrait && isHome ? 0 : focus[1]);

    scene.style.width = w + 'px';
    scene.style.height = h + 'px';
    scene.style.left = x + 'px';
    scene.style.top = y + 'px';
    scene.style.transform = 'none';

    if (!raf) paint(0);
  }
  function complete() {
    if (!isHome) return;
    html.classList.remove('assemble');
    ended = true;
    assembly.hidden = true;
    painter = null;
  }
  function paint(dt) {
    const still = motion.matches;
    const phase = still ? 0 : (1 - Math.cos(elapsed * 0.25)) * 0.5;
    const gain = slow ? 0.64 : 1;
    let extra = 0;
    if (!ended && painter) {
      time = Math.min(tree.duration, time + dt * 1000);
      const p = time / tree.duration;
      if (p >= 1 || still) complete();
      else {
        // Column groups advance at a constant rate before a gentler pool fill.
        const progress = p + 0.035 * Math.sin(Math.PI * p);
        painter(progress * tree.end);
        extra = 0.047 * (1 - p) ** 2;
      }
    }
    const zoom = still ? 1 : 1.016 + 0.031 * phase * gain + extra;
    const u = still ? 0 : Math.sin(elapsed * 0.235) * 0.006 * width * gain;
    const v = still ? 0 : Math.sin(elapsed * 0.19) * 0.005 * height * gain;
    lens.style.transform = 'translate3d(' + u + 'px,' + v + 'px,0) scale(' + zoom + ')';
    if (climate && !still)
      climate(elapsed, ended ? 18 : (time / tree.duration) * tree.end, slow, portrait);
  }
  function animate(now) {
    raf = 0;
    if (!inView || document.hidden || motion.matches || menu.open) return;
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
    if (motion.matches) complete();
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
    if (camera < 4 && poster.naturalWidth) {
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

  // On Architecture, inspect exact structural layers without replaying the introduction.
  function layers() {
    const panel = $('#structure');
    if (!panel) return;
    const canvas = panel.querySelector('canvas'),
      buttons = all('[data-at]');
    let draw,
      position = tree.end,
      target = position,
      requested = 0;
    const ensure = async () => {
      if (draw) return;
      const [land, frame, coast] = await Promise.all(['land', 'frame', 'coast'].map(readImage));
      draw = tree.painter(canvas, { land, frame, coast });
    };
    const select = async (index) => {
      const id = ++requested;
      try {
        await ensure();
      } catch {
        $('.captions').textContent = english
          ? 'The layers could not load. Try again.'
          : 'Katmanlar yüklenemedi. Yeniden deneyin.';
        return;
      }
      if (id !== requested) return;
      buttons.forEach((btn, i) => btn.setAttribute('aria-pressed', index === i));
      all('.captions p').forEach((p, i) => (p.hidden = i !== index));
      target = +buttons[index].dataset.at;
      const start = position,
        from = performance.now();
      const length = clamp(Math.abs(target - start) * 100, 600, 1320);
      function step(now) {
        if (id !== requested) return;
        const p = motion.matches ? 1 : clamp((now - from) / length);
        position = start + (target - start) * (0.5 - 0.5 * Math.cos(p * Math.PI));
        draw(position);
        canvas.hidden = position >= tree.end;
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    };
    buttons.forEach((button, i) => {
      button.onclick = () => select(i);
      button.onkeydown = (e) => {
        if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
        e.preventDefault();
        const n = buttons.length,
          j =
            e.key === 'Home'
              ? 0
              : e.key === 'End'
                ? n - 1
                : (i + (e.key === 'ArrowRight' ? 1 : -1) + n) % n;
        buttons[j].focus();
        select(j);
      };
    });
    const load = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          load.disconnect();
          ensure().catch(() => {});
        }
      },
      { rootMargin: '300px' },
    );
    load.observe(panel);
  }

  new ResizeObserver(measure).observe(windowFrame);
  measure();
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    if (!inView && scrollY > windowFrame.clientHeight * 0.95) complete();
    sync();
  }).observe(windowFrame);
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
  document.addEventListener('visibilitychange', sync);
  motion.addEventListener('change', sync);
  setup();
  layers();
})();
