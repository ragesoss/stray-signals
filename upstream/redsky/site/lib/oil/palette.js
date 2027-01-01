// Three broad bands, infinite-thickness Kubelka–Munk. Each row gives
// K/S followed by relative scattering per unit volume. Studio estimates.
export const pigments = {
  'flake white': [.009, .014, .029, 1.5],
  'ivory black': [68, 64, 59, .19],
  'vermilion': [.115, 13, 25, .88],
  'yellow ochre': [.088, .86, 11, .72],
  'rose madder': [2.4, 38, 11, .27],
  'cobalt blue': [33, 18, 4, .55],
  'Prussian blue': [68, 19, 8, .24],
  'viridian': [37, 5.6, 15, .59],
};
const inks = Object.values(pigments), count = inks.length;
export const validStock = (amounts) =>
  amounts.length === count && amounts.every((x) => x >= 0 && Number.isFinite(x));
const blank = () => new Float64Array(count);
const inverse = (q) => 1 / (1 + q + Math.sqrt(q * (q + 2)));
const cross = (a, b) => [a[1] * b[2] - b[1] * a[2], a[2] * b[0] - b[2] * a[0], a[0] * b[1] - b[0] * a[1]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// Tetrahedra in K/S space share the white-black axis. Use the sector
// containing the measured chroma. Project infeasible mixtures onto its face.
const sectors = [2, 3, 7, 6, 5, 4].map((a, i, order) => {
  const b = order[(i + 1) % order.length];
  const [u, v, w] = [1, a, b].map((j) => inks[j].map((k, c) => k - inks[0][c]));
  const det = dot(u, cross(v, w));
  return { a, b, rows: [cross(v, w), cross(w, u), cross(u, v)].map((r) => r.map((x) => x / det)) };
});
const ratios = Float64Array.from({ length: 256 }, (_, i) => {
  const R = Math.max(.008, (i / 255) ** 2.1);
  return (1 - R) ** 2 / (2 * R);
});
export function recipe(r, g, b, out = blank()) {
  const q = [ratios[r] - .009, ratios[g] - .014, ratios[b] - .029];
  out.fill(0);
  for (const { a, b, rows } of sectors) {
    const x = dot(rows[1], q), y = dot(rows[2], q);
    if (x < -1e-8 || y < -1e-8) continue;
    const z = Math.max(0, dot(rows[0], q));
    out[0] = Math.max(0, 1 - x - y - z) / inks[0][3];
    out[1] = z / inks[1][3];
    out[a] = Math.max(0, x) / inks[a][3];
    out[b] = Math.max(0, y) / inks[b][3];
    break;
  }
  let sum = 0;
  for (let j = 0; j < count; j++) sum += out[j];
  if (sum === 0) out[0] = 1;
  else for (let j = 0; j < count; j++) out[j] /= sum;
  return out;
}

export function reflectance(mass, k = 0, out = new Float64Array(3)) {
  let r = 0, g = 0, b = 0, s = 0;
  for (let j = 0; j < count; j++) {
    const p = inks[j], w = mass[k + j] * p[3];
    r += p[0] * w;
    g += p[1] * w;
    b += p[2] * w;
    s += w;
  }
  if (s > 0) {
    out[0] = inverse(r / s);
    out[1] = inverse(g / s);
    out[2] = inverse(b / s);
  } else out.fill(0);
  return out;
}

// Three-band two-flux solution over a diffuse backing. K and S are
// integrated through the layer. Clear oil changes thickness and handling
// but contributes neither absorption nor scattering in this approximation.
export const ground = [.205, .162, .122];
export function layer(mass, offset, backing, base, out, start = 0) {
  let s = 0, r = 0, g = 0, b = 0;
  for (let j = 0; j < count; j++) {
    const ink = inks[j], w = mass[offset + j] * ink[3] * 7;
    s += w;
    r += ink[0] * w;
    g += ink[1] * w;
    b += ink[2] * w;
  }
  for (let j = 0; j < 3; j++) {
    const k = j === 0 ? r : j === 1 ? g : b, bg = backing[base + j];
    if (!s) {
      out[start + j] = bg;
      continue;
    }
    const a = k + s, d = Math.sqrt(k * (k + 2 * s));
    const t = d < 1e-6 ? 1 : Math.tanh(d) / d;
    out[start + j] = (bg + (s - a * bg) * t) / (1 + (a - s * bg) * t);
  }
  return out;
}
