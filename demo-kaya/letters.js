// One scroll passage. The departing frame is cut along courses, then matched, from
// left to right, to the ink of the real heading. The HTML heading stays accessible.
const clamp = (x) => Math.max(0, Math.min(1, x));
const ease = (x) => ((x = clamp(x)), x * x * (3 - 2 * x));
export function letterFlight(lens, preference) {
  const canvas = document.querySelector('#letters'),
    ctx = canvas.getContext('2d');
  const line = document.querySelector('#line'),
    section = document.querySelector('#architecture');
  const hero = document.querySelector('.cinema');
  let parts = [],
    mask,
    src,
    w,
    h,
    H,
    last = -1,
    done = false;
  function reset() {
    last = -1;
    parts = [];
    mask = src = null;
    canvas.hidden = true;
    line.style.opacity = '';
    done = false;
  }
  function prepare() {
    const rect = line.getBoundingClientRect(),
      base = section.getBoundingClientRect();
    const css = getComputedStyle(line),
      fontSize = parseFloat(css.fontSize);
    w = section.clientWidth;
    h = H + section.offsetHeight;
    const y0 = H + rect.top - base.top;
    const dpr = Math.min(devicePixelRatio, 1.5);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    mask = document.createElement('canvas');
    mask.width = w;
    mask.height = Math.ceil(rect.height);
    const pen = mask.getContext('2d', { willReadFrequently: true });
    pen.font = css.fontWeight + ' ' + fontSize + 'px ' + css.fontFamily;
    if ('letterSpacing' in pen) pen.letterSpacing = css.letterSpacing;
    pen.textAlign = 'center';
    pen.textBaseline = 'alphabetic';
    pen.fillStyle = css.color;
    const metrics = pen.measureText(line.textContent);
    const ascent = metrics.fontBoundingBoxAscent || fontSize * 0.96;
    const descent = metrics.fontBoundingBoxDescent || fontSize * 0.31;
    pen.fillText(line.textContent, w * 0.5, (mask.height + ascent - descent) / 2);
    const pixels = pen.getImageData(0, 0, w, mask.height).data;
    src = document.createElement('canvas');
    src.width = w;
    src.height = H;
    src.getContext('2d').drawImage(lens, 0, 0, w, H);
    const step = Math.max(3, Math.round(fontSize * 0.039));
    const cells = [];
    for (let x = 0; x < w; x += step)
      for (let y = 0; y < mask.height; y += step) {
        let ink = false;
        for (let i = 0; i < step && !ink; i++)
          for (let j = 0; j < step; j++) {
            if (pixels[((y + i) * w + x + j) * 4 + 3] > 8) {
              ink = true;
              break;
            }
          }
        if (ink) cells.push([x, y]);
      }
    const rows = w < 650 ? 13 : 15;
    const cols = Math.ceil(cells.length / rows);
    const sw = (0.77 * w) / cols,
      sh = (0.417 * H) / rows;
    cells.forEach(([x, y], i) => {
      const r = i % rows,
        col = Math.floor(i / rows);
      const X = w * 0.114 + (col + 0.41 * (r % 2)) * sw,
        Y = H * 0.278 + r * sh;
      const delay = 0.051 * (1 - Math.cos((col / cols) * 6.28)) + 0.125 * (1 - r / rows);
      parts.push({ x, y, y0, X, Y, sw, sh, step, delay, r });
    });
  }
  function update() {
    H = hero.clientHeight;
    const p = clamp(scrollY / (H * 0.88 + section.offsetHeight * 0.13));
    if (p === 0) {
      if (done || parts.length) reset();
      return;
    }
    if (preference.matches || p === 1 || done) {
      if (p === 1) done = true;
      canvas.hidden = true;
      line.style.opacity = '';
      last = -1;
      return;
    }
    if (Math.abs(p - last) < 0.0003) return;
    if (!parts.length && lens.width) prepare();
    last = p;
    canvas.hidden = false;
    ctx.clearRect(0, 0, w, h);
    const exit = ease((p - 0.83) / 0.15);
    line.style.opacity = exit;
    for (const { x, y, y0, X, Y, sw, sh, step, delay, r } of parts) {
      const f = ease((p - delay) / 0.623),
        lift = Math.sin(Math.PI * f);
      if (f < 0.005) continue;
      const cx = X + (x - X) * f + lift * w * 0.021 * Math.cos(r * 0.73);
      const cy = Y + (y0 + y - Y) * f + lift * H * 0.045 * Math.sin((X / w) * 6.28 + r * 0.35);
      const rw = step + (sw - step) * (1 - f),
        rh = step + (sh - step) * (1 - f);
      const ink = ease((f - 0.76) / 0.24);
      if (ink < 1) {
        ctx.globalAlpha = (1 - ink) * Math.min(1, f * 8) * 0.92;
        ctx.drawImage(src, X, Y, sw, sh, cx, cy, rw, rh);
      }
      if (ink > 0) {
        ctx.globalAlpha = ink * (1 - exit);
        ctx.drawImage(mask, x, y, step, step, Math.round(cx), Math.round(cy), step + 0.32, step + 0.32);
      }
    }
    ctx.globalAlpha = 1;
  }
  return { update, reset };
}
