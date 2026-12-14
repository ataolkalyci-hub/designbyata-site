// Work in the coordinate system of the original exposure. Never apply a
// displacement to the whole photograph or sample layout in the render loop.
(() => {
  function register(photo, onFit) {
    let width, height;
    const read = () => {
      if (!width || !height || !photo.naturalWidth) return;
      const ratio = photo.naturalWidth / photo.naturalHeight;
      const portrait = ratio < 1;
      const style = getComputedStyle(photo);
      const cover = style.objectFit === "cover";
      const w = cover ? Math.max(width, height * ratio) : width;
      const h = cover ? w / ratio : height;
      const [x, y] = style.objectPosition.split(" ").map(parseFloat);
      const fit = (layer, left = 0, top = 0, right = 1, bottom = 1) => {
        Object.assign(layer.style, {
          position: "absolute", inset: "auto", pointerEvents: "none",
          left: (width - w) * x / 100 + w * left + "px",
          top: (height - h) * y / 100 + h * top + "px",
          width: (right - left) * w + "px", height: (bottom - top) * h + "px",
        });
      };
      onFit(fit, portrait, w, h);
    };
    new ResizeObserver(([box]) => {
      width = box.contentRect.width;
      height = box.contentRect.height;
      read();
    }).observe(photo);
    photo.addEventListener("load", read);
  }

  // A single readback on load. A long swell and two crossing sets of
  // capillary waves refract the actual buildings, clouds and highlights.
  // Interpolate packed red/blue and green separately, without frame allocations.
  function mix(a, b, f) {
    const rb = 0xff00ff, g = 0xff00;
    return (((a & rb) * (256 - f) + (b & rb) * f) >>> 8 & rb)
      | (((a & g) * (256 - f) + (b & g) * f) >>> 8 & g) | 0xff000000;
  }
  // Only crests already catching the sun in the photograph can glint.
  // Sample contrast across each ridge once, widening the reflection in
  // the foreground. Attach the light to the displaced source coordinates.
  function sunlight(source, w, h, axis) {
    const ridge = new Uint8Array(w * h);
    for (let y = 1; y < h - 1; y++) {
      const radius = w * (.027 + .049 * y / h);
      const center = w * axis;
      const right = Math.min(w, center + radius);
      for (let x = Math.max(0, Math.ceil(center - radius)); x < right; x++) {
        const i = y * w + x;
        const red = source[i] & 255;
        const contrast = red - ((source[i-w] & 255) + (source[i+w] & 255)) / 2;
        if (red < 104 || contrast < 3) continue;
        const falloff = 1 - ((x - center) / radius) ** 2;
        ridge[i] = Math.min(116, contrast * 2.3) * falloff ** 2;
      }
    }
    return ridge;
  }
  function refract(photo, frame, region, mirror) {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return () => {};
    canvas.setAttribute("aria-hidden","true");
    canvas.className = "waterline";
    canvas.style.maskImage = "linear-gradient(transparent, #000 11%)";
    canvas.style.objectFit = "fill";
    frame.append(canvas);
    // A cylindrical panorama has a second, identical exposure after the
    // wrap. Both receive the very same pixels from one wave calculation.
    const replica = mirror && canvas.cloneNode();
    if (replica) mirror.append(replica);
    const twin = replica?.getContext("2d");
    let setup, source, buffer, pixels, ridges, previous = -1, w, h;
    register(photo, (fit, portrait, width, height) => {
      const { bounds, clip = "none", amount = 1, sun } = region(portrait);
      const [l,t,r,b] = bounds;
      fit(canvas, l, t, r, b);
      canvas.style.clipPath = clip;
      // Use the full pixel budget for the exceptionally wide sunset strip.
      const maxWidth = sun == null ? 1120 : 1380;
      const scale = Math.min(1, maxWidth / (width * (r-l)), Math.sqrt((mirror ? 99000 : 152000) / (width * height * (r-l) * (b-t))));
      w = Math.max(12, Math.round(width * (r-l) * scale));
      h = Math.max(10, Math.round(height * (b-t) * scale));
      setup = { l,t,r,b,amount,sun };
      source = null;
      canvas.style.visibility = "hidden";
      if (replica) replica.style.cssText = canvas.style.cssText;
    });
    function sample() {
      const { l,t,r,b } = setup;
      // With srcset, naturalWidth is density corrected. Let the browser
      // scale the whole decoded image into this clipped destination so
      // source rectangles never mix CSS pixels with intrinsic pixels.
      canvas.width = w;
      canvas.height = h;
      ctx.drawImage(photo, -l*w/(r-l), -t*h/(b-t), w/(r-l), h/(b-t));
      source = new Uint32Array(ctx.getImageData(0,0,w,h).data.buffer);
      if (setup.sun != null) ridges = sunlight(source, w, h, setup.sun);
      buffer = ctx.createImageData(w,h);
      pixels = new Uint32Array(buffer.data.buffer);
      canvas.style.visibility = "";
      if (twin) {
        replica.width = w;
        replica.height = h;
        replica.style.visibility = "";
      }
    }
    return (time, strength = 1) => {
      if (!setup || time - previous < .032 || !photo.naturalWidth) return;
      previous = time;
      if (!source) sample();
      const { sin, cos } = Math;
      const size = strength * setup.amount * Math.min(1.2, w / 690 + .24);
      const pitch = Math.min(.087, 35 / w);
      const row = Math.min(.59, 42 / h);
      for (let y = 0; y < h; y++) {
        const depth = y / h;
        const phase = row * y * (1.65 - depth * .62);
        const amp = size * (.22 + depth * .94);
        const roll = sin(phase - time * 1.85) + .5 * cos(phase * 2.25 + time * 2.5);
        let dx = 0, dy = 0;
        // Evaluate the wave field at every eighth column. Bilinear sampling
        // between crests avoids both stepping and horizontal scan lines.
        for (let x = 0; x < w; x += 8) {
          const p = pitch * (x + 8);
          const a = sin(p + phase * .86 - time * 2.2);
          const b = cos(p * .48 - phase * 1.73 - time * 1.58);
          const c = sin(p * .31 + phase * 2.87 + time * 3.1 + .8 * b);
          const stepX = (amp * (a * 1.54 + b + c * .64) - dx) / 8;
          const stepY = (amp * (roll + .7 * a - b * .62 + c * .41) - dy) / 8;
          const light = ridges && strength * Math.max(0, .32 + .41 * a - .28 * b);
          const end = Math.min(x + 8, w);
          for (let j = x; j < end; j++, dx += stepX, dy += stepY) {
            const sx = Math.max(0, Math.min(j + dx, w - 1.001));
            const sy = Math.max(0, Math.min(y + dy, h - 1.001));
            const i = (sy | 0) * w + (sx | 0);
            const f = (sx * 256) & 255;
            const fy = (sy * 256) & 255;
            let color = mix(mix(source[i], source[i+1], f), mix(source[i+w], source[i+w+1], f), fy);
            if (light) {
              const glow = (ridges[i] * (256 - fy) + ridges[i+w] * fy) * light >> 8;
              if (glow) color = mix(color, 0xffb9e6ff, glow);
            }
            pixels[y * w + j] = color;
          }
        }
      }
      ctx.putImageData(buffer,0,0);
      twin?.putImageData(buffer,0,0);
    };
  }
  // The visible water is split at the window mullions and cut around the
  // island, the balcony planters and the reflection under the sun. Bounds
  // are measured in the original 2172 × 724 panorama.
  const lounge = [
    {bounds:[1096/2172,365/724,1194/2172,404/724], amount:1.45},
    {bounds:[1204/2172,356/724,1334/2172,411/724], amount:1.04,
      clip:"polygon(0 18%,21% 18%,21% 99%,24% 99%,24% 18%,50% 18%,50% 0,59% 0,59% 47%,62% 44%,62% 0,100% 0,100% 32%,72% 34%,49% 60%,44% 100%,0 95%)"},
    {bounds:[1346/2172,356/724,1490/2172,422/724], amount:1.64, sun:104/144,
      clip:"polygon(0 4%,32% 4%,32% 0,100% 0,100% 83%,78% 83%,78% 48%,56% 39%,46% 60%,56% 100%,26% 100%,24% 39%,0 26%)"},
    {bounds:[1502/2172,357/724,1577/2172,389/724], amount:1.24},
  ];
  window.photoSurface = Object.freeze({ register, refract, lounge });
})();
