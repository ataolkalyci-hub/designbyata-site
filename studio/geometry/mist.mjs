import { writeFileSync } from "node:fs";
let s = 11836;
const rnd = () => (s = Math.imul(s, 16807) >>> 0) / 4294967296;
let n = 512,
  map = new Float32Array(n * n),
  buf = Buffer.alloc(n * n * 3);
for (let f = 4; f <= 512; f *= 2) {
  const grid = Float32Array.from({ length: f * f }, rnd);
  const at = (x, y) => grid[(x % f) + (y % f) * f],
    mix = (a, b, x) => a + (b - a) * x * x * (3 - 2 * x);
  for (let y = 0, k = 0; y < n; y++)
    for (let x = 0; x < n; x++, k++) {
      const a = (x * f) / n,
        b = (y * f) / n,
        i = a | 0,
        j = b | 0;
      map[k] +=
        (mix(mix(at(i, j), at(i + 1, j), a - i), mix(at(i, j + 1), at(i + 1, j + 1), a - i), b - j) - 0.5) *
        Math.pow(4 / f, 0.62);
    }
}
for (let i = 0; i < map.length; i++)
  for (let j = 0; j < 3; j++) buf[3 * i + j] = Math.min(255, Math.max(0, 128 + map[i] * 146));
writeFileSync("mist.rgb", buf);
