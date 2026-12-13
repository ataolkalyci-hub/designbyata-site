import { writeFileSync } from "node:fs";
let seed = 19421;
const rnd = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296;
// Periodic directional spectra, differentiated to obtain two independent normal fields.
for (const [name, amp] of [
  ["tide", 1],
  ["wind", 0.54],
]) {
  const n = 512,
    h = new Float32Array(n * n),
    buf = Buffer.alloc(n * n * 3);
  for (let j = 0; j < 94; j++) {
    const freq = 3 * Math.pow(32, j / 94),
      u = Math.round(freq * (rnd() - 0.5) * 1.2),
      v = Math.round(freq * (0.7 + rnd() * 0.3)),
      phase = rnd() * 6.283;
    for (let y = 0, k = 0; y < n; y++)
      for (let x = 0; x < n; x++, k++)
        h[k] += (Math.cos(phase + (2 * Math.PI * (u * x + v * y)) / n) * amp) / Math.pow(freq, 1.23);
  }
  for (let y = 0, k = 0; y < n; y++)
    for (let x = 0; x < n; x++, k++) {
      const a = (h[y * n + ((x + 1) % n)] - h[k]) * 8,
        b = (h[((y + 1) % n) * n + x] - h[k]) * 8,
        f = 127 / Math.hypot(a, b, 1);
      buf[3 * k] = 128 + a * f;
      buf[3 * k + 1] = 128 + b * f;
      buf[3 * k + 2] = 128 + f;
    }
  writeFileSync(name + ".rgb", buf);
}
// Atlas channels store glass shading, room illumination and vertical mullion reveal.
const n = 1024,
  buf = Buffer.alloc(n * n * 3);
for (let i = 0; i < 16; i++)
  for (let j = 0; j < 16; j++) {
    let light = rnd(),
      curtain = rnd() ** 3 * 0.9,
      floor = rnd() * 0.45,
      reflect = rnd();
    for (let v = 0; v < 64; v++)
      for (let u = 0; u < 64; u++) {
        let x = u / 64,
          y = v / 64,
          k = ((j * 64 + v) * n + i * 64 + u) * 3,
          edge = u < 2 || v < 3 || v > 61;
        let blind = x < curtain || x > 1 - curtain * 0.2,
          lamp = Math.exp(-((u - 36) ** 2 + (v - 15) ** 2) / 55);
        let couch = y > 0.75 + floor * 0.33 && x > 0.35,
          ceil = y < 0.23 + 0.03 * x;
        let w = blind ? 0.65 + 0.28 * Math.sin(u * 1.8) : couch ? 0.18 : ceil ? 0.45 : 1;
        buf[k] = edge ? 26 : Math.min(255, Math.round(45 + reflect * 55 + w * 86 + lamp * 80));
        buf[k + 1] = edge
          ? 0
          : Math.min(
              255,
              Math.round((light > 0.64 ? 140 + 90 * light : light * 50) * w + lamp * light * 180),
            );
        buf[k + 2] = edge ? 25 : Math.round(255 * Math.min(1, (x + 0.02) * 7, (1 - y) * 5, y * 4));
      }
  }
writeFileSync("curtain.rgb", buf);
