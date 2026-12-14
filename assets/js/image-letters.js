// Project a region of the rendered view onto the actual typeset lines.
// All coordinates are CSS pixels relative to the viewport at capture time.
const clamp = (x) => Math.max(0, Math.min(1, x));
const ease = (x) => ((x = clamp(x)), x * x * (3 - 2 * x));
const makeCanvas = () => document.createElement('canvas');

function typography(node, rect) {
  const mask = makeCanvas();
  mask.width = Math.ceil(rect.width) + 12;
  mask.height = Math.ceil(rect.height) + 12;
  const pen = mask.getContext('2d', { willReadFrequently: true });
  const css = getComputedStyle(node);
  pen.font = css.fontWeight + ' ' + css.fontSize + ' ' + css.fontFamily;
  if ('letterSpacing' in pen) pen.letterSpacing = css.letterSpacing;
  pen.fillStyle = css.color;
  // Locate the actual browser line breaks, including balanced English headlines.
  const text = node.firstChild;
  const range = document.createRange();
  const lines = [];
  for (const word of text.data.matchAll(/\S+/gu)) {
    range.setStart(text, word.index);
    range.setEnd(text, word.index + word[0].length);
    const box = range.getBoundingClientRect();
    const previous = lines.at(-1);
    if (previous && Math.abs(previous.top - box.top) < 1) {
      previous.value += ' ' + word[0];
      previous.right = box.right;
    } else {
      lines.push({ value: word[0], left: box.left, right: box.right, top: box.top, height: box.height });
    }
  }
  for (const line of lines) {
    const m = pen.measureText(line.value);
    const size = parseFloat(css.fontSize);
    const ascent = m.fontBoundingBoxAscent ?? size * 0.96;
    const descent = m.fontBoundingBoxDescent ?? size * 0.31;
    const baseline = line.top - rect.top + (line.height + ascent - descent) / 2;
    pen.save();
    pen.translate(6 + line.left - rect.left, 6 + baseline);
    pen.scale((line.right - line.left) / Math.max(1, m.width), 1);
    pen.fillText(line.value, 0, 0);
    pen.restore();
  }
  const px = pen.getImageData(0, 0, mask.width, mask.height).data;
  const step = Math.max(3, Math.round(parseFloat(css.fontSize) * 0.039));
  const cells = [];
  for (let x = 0; x < mask.width; x += step)
    for (let y = 0; y < mask.height; y += step) {
      let ink = false;
      for (let i = y; !ink && i < Math.min(y + step, mask.height); i++)
        for (let j = x; j < Math.min(x + step, mask.width); j++)
          if (px[(i * mask.width + j) * 4 + 3] > 8) {
            ink = true;
            break;
          }
      if (ink) cells.push([x, y]);
    }
  return { mask, cells, step };
}

export function mosaic(canvas, node, photo, type) {
  const rect = node.getBoundingClientRect();
  const media = photo.getBoundingClientRect();
  if (!media.width || !media.height || !rect.height || !node.firstChild?.data) return;
  const { mask, cells, step } = typography(node, rect);
  if (!cells.length) return;
  const scroll = type === 'architecture';
  const side = type === 'stone' && media.right < rect.left;
  const facade = type === 'facade';
  // Only capture the strip of pixels used by this title.
  let w = Math.min(media.width * 0.83, Math.max(140, mask.width * 1.24));
  let h = Math.min(media.height * 0.24, Math.max(54, rect.height * 1.16));
  let left = Math.max(media.left, Math.min(rect.left - w * 0.05, media.right - w));
  let top = media.top + media.height * 0.46;
  if (scroll) {
    w = media.width * 0.77;
    h = media.height * 0.417;
    left = media.left + media.width * 0.114;
    top = media.top + media.height * 0.278;
  } else if (facade) {
    // Sample the actual stack of curved balconies in the sail panorama,
    // using the uncropped image box even on a narrow portrait display.
    w = media.width * 0.064;
    h = media.height * 0.46;
    left = media.left + media.width * 0.657;
    top = media.top + media.height * 0.324;
  } else if (side) {
    w = media.width * 0.52;
    h = Math.min(media.height * 0.46, h * 1.65);
    left = media.right - w;
    top = rect.top - h * 0.66;
  } else if (type === 'tour') {
    top = media.top;
  } else if (type === 'stone' || type === 'signature' || type === 'card') {
    if (type === 'card') {
      w = Math.min(w, 318);
      left = media.left + media.width * 0.06;
    }
    top = media.bottom - h;
  } else {
    top = Math.max(media.top, rect.top - h - Math.min(90, media.height * 0.09));
  }
  const src = makeCanvas();
  src.width = Math.ceil(w);
  src.height = Math.ceil(h);
  // Match the cover crop, including a second photograph if the reader
  // stopped at the image before scrolling its title into view.
  const strip = src.getContext('2d');
  function sample(image, box) {
    const sw = image.naturalWidth || image.width;
    const sh = image.naturalHeight || image.height;
    let sx = sw / box.width, sy = sh / box.height;
    let ox = 0, oy = 0;
    if (type === 'card') {
      const [x, y] = getComputedStyle(image).objectPosition.split(' ').map(parseFloat);
      sx = sy = Math.min(sx, sy);
      ox = (sw - box.width * sx) * x / 100;
      oy = (sh - box.height * sy) * y / 100;
    }
    strip.drawImage(image, ox + (left - box.left) * sx, oy + (top - box.top) * sy, w * sx, h * sy, 0, 0, w, h);
  }
  sample(photo, media);
  const cut = type === 'card' && photo.closest('.frame')?.querySelector('.cut');
  if (cut) {
    const edge = cut.getBoundingClientRect();
    if (edge.right > left && edge.left < left + w) {
      const detail = cut.querySelector('img');
      strip.rect(edge.left - left, 0, edge.width, h);
      strip.clip();
      sample(detail, detail.getBoundingClientRect());
    }
  }
  const x0 = Math.max(0, Math.floor(Math.min(left, rect.left) - w * 0.04 - 10));
  const y0 = Math.floor(Math.min(top, rect.top) - h * 0.15 - 10);
  const width =
    Math.min(
      document.documentElement.clientWidth,
      Math.ceil(Math.max(left + w, rect.right) + w * 0.04 + 10),
    ) - x0;
  const height = Math.ceil(Math.max(top + h, rect.bottom) + h * 0.15 + 10) - y0;
  const dpr = Math.min(devicePixelRatio, scroll ? 1.4 : 1.65);
  canvas.width = Math.ceil(width * dpr);
  canvas.height = Math.ceil(height * dpr);
  const parent = scroll ? canvas.parentElement.getBoundingClientRect() : null;
  Object.assign(canvas.style, {
    width: width + 'px',
    height: height + 'px',
    left: x0 + 'px',
    top: (scroll ? y0 - parent.top : y0 + scrollY) + 'px',
  });
  // Keep controls and the studio's language labels readable during the flight.
  const protectedText =
    type === 'tour'
      ? document.querySelectorAll('.rooms button')
      : type === 'signature'
        ? document.querySelectorAll('.actions .turn, .actions div')
        : type === 'card'
          ? node.parentElement.querySelectorAll('.tag')
          : [];
  const clearZones = Array.from(protectedText, (el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    return range.getBoundingClientRect();
  });
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, -x0 * dpr, -y0 * dpr);
  const rows = facade ? 34 : scroll
    ? w < 550
      ? 13
      : 15
    : Math.max(6, Math.min(14, Math.round(Math.sqrt((cells.length * h) / w))));
  const cols = Math.ceil(cells.length / rows);
  const sw = w / cols,
    sh = h / rows;
  const parts = cells.map(([x, y], i) => {
    const row = i % rows,
      col = Math.floor(i / rows);
    const X = left + col * sw,
      Y = top + row * sh;
    const delay = 0.051 * (1 - Math.cos((col / cols) * 6.28)) + 0.125 * (1 - row / rows);
    const bend = facade ? -h * (0.08 + 0.12 * row / rows)
      : side ? -0.28 * h : 0.107 * h * Math.sin((col / cols) * 6.28 + row * 0.35);
    return { x, y, X, Y, delay, bend, sway: w * 0.026 * Math.cos(row * 0.73) };
  });
  return (p) => {
    ctx.clearRect(x0, y0, width, height);
    const exit = ease((p - 0.83) / 0.15);
    node.style.opacity = exit;
    for (const { x, y, X, Y, delay, bend, sway } of parts) {
      const f = ease((p - delay) / 0.623);
      if (f < 0.005) continue;
      const lift = Math.sin(Math.PI * f);
      const cx = X + (rect.left - 6 + x - X) * f + lift * sway;
      const cy = Y + (rect.top - 6 + y - Y) * f + lift * bend;
      const ink = ease((f - 0.76) / 0.24);
      if (ink < 1) {
        ctx.globalAlpha =
          (1 - ink) * Math.min(1, f * 8) * (scroll ? 0.92 : type === 'tour' ? 0.42 : 0.69);
        ctx.drawImage(
          src,
          X - left,
          Y - top,
          sw,
          sh,
          cx,
          cy,
          step + (sw - step) * (1 - f),
          step + (sh - step) * (1 - f),
        );
      }
      if (ink > 0) {
        ctx.globalAlpha = ink * (1 - exit);
        ctx.drawImage(mask, x, y, step, step, Math.round(cx), Math.round(cy), step + 0.32, step + 0.32);
      }
    }
    for (const zone of clearZones)
      ctx.clearRect(zone.left - 6, zone.top - 4, zone.width + 12, zone.height + 8);
    ctx.globalAlpha = 1;
  };
}

export function titleFlights(preference) {
  const active = new Map();
  function stop(node) {
    const task = active.get(node);
    if (!task) return;
    cancelAnimationFrame(task.frame);
    task.canvas.remove();
    node.style.opacity = '';
    active.delete(node);
  }
  function clear(type) {
    for (const [node, task] of active) if (!type || task.canvas.dataset.source === type) stop(node);
  }
  function fly(node, photo, type) {
    stop(node);
    if (preference.matches || document.hidden || !node.textContent || !photo || photo.naturalWidth === 0)
      return;
    const overlay = makeCanvas();
    overlay.setAttribute('aria-hidden', 'true');
    overlay.className = 'letter-flight';
    overlay.dataset.source = type;
    document.body.append(overlay);
    const render = mosaic(overlay, node, photo, type);
    if (!render) {
      overlay.remove();
      return;
    }
    const task = { canvas: overlay };
    active.set(node, task);
    const start = performance.now();
    const duration = type === 'room' || type === 'facade' ? 1420 : type === 'card' ? 1180 : 1640;
    function tick(t) {
      const p = clamp((t - start) / duration);
      if (p >= 1 || document.hidden || preference.matches) {
        stop(node);
        return;
      }
      render(p);
      task.frame = requestAnimationFrame(tick);
    }
    tick(start);
    return true;
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clear();
  });
  window.addEventListener('resize', () => clear());
  return { fly, stop, clear };
}
