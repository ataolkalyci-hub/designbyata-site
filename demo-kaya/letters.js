import { mosaic, titleFlights } from '../assets/js/image-letters.js';
const $ = (s) => document.querySelector(s);
export function letterFlight(lens, preference) {
  const canvas = $('#letters'),
    line = $('#line'),
    section = $('#architecture'),
    hero = $('.cinema');
  let paint,
    done = false,
    last = -1;
  const { fly, stop, clear } = titleFlights(preference);
  const cancelTitle = () => clear('room');
  function arrive(node) {
    cancelTitle();
    if (node.closest('.cinema') && scrollY > hero.clientHeight * 0.12) return;
    if (node.getBoundingClientRect().bottom <= 0 || node.getBoundingClientRect().top >= innerHeight)
      return;
    fly(node, lens, 'room');
  }
  const headings = new Map([
    [$('.matter h2'), 'stone'],
    [$('#tour-title'), 'tour'],
    [$('footer span'), 'signature'],
  ]);
  const seen = new Set();
  const entries = new IntersectionObserver(
    (changes) => {
      for (const { target, isIntersecting, boundingClientRect } of changes) {
        if (!isIntersecting) {
          if (boundingClientRect.top >= innerHeight) seen.delete(target);
          stop(target);
          continue;
        }
        if (seen.has(target)) continue;
        seen.add(target);
        const type = headings.get(target);
        const media =
          type === 'stone'
            ? $('figure img')
            : lens.parentElement.id === 'viewer'
              ? lens
              : $('#viewer .poster');
        fly(target, media, type);
      }
    },
    { rootMargin: '0px 0px -82px 0px' },
  );
  for (const el of headings.keys()) entries.observe(el);
  function release() {
    paint = null;
    canvas.hidden = true;
    canvas.width = canvas.height = 1;
    line.style.opacity = '';
    last = -1;
  }
  function reset() {
    clear();
    release();
    done = false;
  }
  function update() {
    const p = Math.min(
      1,
      Math.max(0, scrollY / (hero.clientHeight * 0.88 + section.offsetHeight * 0.13)),
    );
    if (p === 0) {
      if (paint) release();
      done = false;
      seen.clear();
      return;
    }
    if (preference.matches || p === 1 || done) {
      if (p === 1) done = true;
      if (paint) release();
      return;
    }
    cancelTitle();
    if (Math.abs(p - last) < 0.0003) return;
    if (!paint && lens.classList.contains('live')) paint = mosaic(canvas, line, lens, 'architecture');
    if (!paint) return;
    last = p;
    canvas.hidden = false;
    paint(p);
  }
  return { reset, update, arrive, cancelTitle };
}
