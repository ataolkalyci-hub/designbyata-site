// Distances and framing in the photographs, in fractions of one panorama.
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const ease = (t) => ((t = clamp(t)), t * t * t * (10 + t * (-15 + 6 * t)));
export const mix = (a, b, t) => a + (b - a) * t;
export const wrap = (t) => t - Math.floor(t + 0.5);

// Jambs, lintel and sill measured on the outgoing photograph. The other
// camera starts on the same subject, then settles into the new room.
// Optional last two coordinates follow the right-hand lintel and sill.
const openings = {
  12: [
    [0.456, 0.417, 0.58, 0.569],
    [0.462, 0.557, 0.632],
  ], // hearth behind the glass
  45: [
    [0.224, 0.33, 0.296, 0.613, 0.347, 0.589],
    [0.461, 0.617, 0.702],
  ], // limestone bath
  54: [
    [0.756, 0.357, 0.823, 0.654],
    [0.694, 0.544, 0.798],
  ],
  56: [
    [0.424, 0.262, 0.578, 0.622],
    [0.527, 0.478, 1.816],
  ], // sun between the slats
};

const landings = {
  '01': [0.5, 0.499, 0.84],
  10: [0.506, 0.526, 1.56],
  '02': [0.46, 0.532, 0.765],
  23: [0.289, 0.546, 0.864],
  32: [0.452, 0.528, 0.852],
  24: [0.352, 0.36, 1.009],
  42: [0.309, 0.382, 1.09],
  60: [0.214, 0.479, 2.55],
};

export function lensSpan(ratio, id) {
  const f = clamp((ratio - 0.58) / 0.92);
  const span = 0.794 + 0.536 * f * f * (3 - 2 * f) + (id === 1 ? 0.121 : 0);
  // Crop around the optical centre on tall displays. Both axes must
  // share one focal length, even at the widest point in the crossing.
  return Math.min(span, ratio * 1.55);
}

// Invert the spherical lens at the edges of the opening. The near frame
// grows independently of the distant view. Keep the same optical centre
// if the visitor turns the phone while crossing a doorway.
function doorway(trip, p, x, y, landing, aspect, box) {
  const { from, gate } = trip;
  const [l, t, r, b, tr = t, br = b] = box;
  const horizontal = lensSpan(aspect, from[3]);
  const vertical = horizontal / aspect;
  const across = (v) => Math.tan(Math.PI * v) / horizontal;
  const down = (v) => Math.tan(Math.PI * v) / (2 * vertical);
  const edge = Math.min(across(gate[0] - l), across(r - gate[0]), down(gate[1] - t), down(b - gate[1]));
  const end = Math.max(3.25, 0.56 / edge);
  const focus = 0.5 - 0.5 * Math.cos(Math.PI * clamp((p - 0.133) / 0.71));
  const z = from[2] * Math.pow(end / from[2], focus);
  const outgoing = [x, y, z, from[3]];
  const blend = ease((p - 0.313) / 0.158);
  if (!blend) return [outgoing, landing, 0];
  const bounds = [
    0.5 + across(wrap(l - x)) * z,
    0.5 + down(t - y) * z,
    0.5 + across(wrap(r - x)) * z,
    0.5 + down(b - y) * z,
    0.5 + down(tr - y) * z,
    0.5 + down(br - y) * z,
  ];
  return [outgoing, landing, blend, bounds];
}

export function crossing(trip, aspect) {
  const { from, target, gate, local, delta, to, duration, elapsed } = trip;
  const p = clamp(elapsed / duration);
  const id = from[3];
  if (local) {
    const f = ease(p);
    return [[from[0] + delta * f, mix(from[1], target[1], f), mix(from[2], target[2], f), to], target, 0];
  }

  const pair = String(id) + to;
  const opening = openings[pair];
  const front = pair === '01',
    back = pair === '60',
    table = pair === '23';
  const bearing = ease(p / (opening ? 0.445 : table ? 0.818 : 0.645));
  const bend = pair === '24' ? 0.047 : front ? -0.017 : 0.012;
  const x = from[0] + delta * bearing;
  const y = mix(from[1], gate[1], bearing) - Math.sin(bearing * Math.PI) * bend;
  const side = Math.sign(delta) || 1;
  const start = opening?.[1] ||
    landings[pair] || [target[0] - 0.049 * side, target[1] + 0.009, to ? 0.78 : 1.64];
  const enter = table ? 0.087 : back || pair === '56' ? 0.455 : 0.35;
  const brake = ease((p - enter) / (1 - enter));
  const landing = [
    mix(start[0], target[0], brake),
    mix(start[1], target[1], brake),
    1 / mix(1 / start[2], 1 / target[2], brake),
    to,
  ];

  if (opening) return doorway(trip, p, x, y, landing, aspect, opening[0]);

  if (table) {
    // Track past the limestone return. The dining room is visible to
    // its right before the near edge passes the padded arm of the sofa.
    const centre = 0.5 - (p - 0.513) * 2.83;
    const radius = Math.min(0.143, 0.118 / aspect);
    const outgoing = [x, y, mix(from[2], 1.28, ease(p / 0.75)), id];
    if (centre - radius >= 1) return [outgoing, landing, 0];
    if (centre + radius <= 0) return [outgoing, landing, 1];
    return [outgoing, landing, 1, [centre, -1, 2, 2], [centre - radius, centre + radius]];
  }

  // Match the beam above the pool, the fireplace on the return from
  // dinner, the oak soffit over the stairs and the olive at the terrace.
  let end = id === 0 ? 2.42 : 1.91;
  if (front) end = mix(1.87, 1.64, clamp((aspect - 0.58) / 0.92));
  if (back) end = 1.965;
  if (pair === '24') end = 2.46;
  const focus = ease((p - 0.05) / 0.705);
  const z = 1 / mix(1 / from[2], 1 / end, focus);
  return [[x, y, z, id], landing, ease((p - 0.475) / 0.118)];
}
