// Metres, with mean sea level as the origin. Shared with the offline mesh exporter.
export const level = (floor) => 4 + 3.85 * floor;
export const bays = 56;
export function perimeter(floor, segment, offset = 0) {
  const t = floor / 66,
    u = (segment * Math.PI * 2) / bays;
  const arc = Math.sqrt(Math.max(0.035, 1 - Math.pow(t, 5)));
  const breadth = (32 + 5 * Math.sin(Math.PI * t)) * arc;
  const stern = 30 + 4.8 * Math.sin(Math.PI * t);
  const width = (18.5 + 3.9 * Math.sin(Math.PI * t)) * Math.sqrt(arc);
  const c = Math.cos(u),
    s = Math.sin(u);
  return [stern - breadth + c * (breadth + offset), level(floor), s * (width + offset) * (1 - 0.24 * c)];
}
