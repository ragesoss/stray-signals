// Pigments, fibres and knots after Autobiography.kt by Igor Spasić.
// Evaluate the mineral once in its own coordinates. The live boundaries
// determine where each bit of it is deposited on the paper.
import { noise, hash } from './noise.js'
import { bins, tau } from './growth.js'
const { abs, sqrt, sin, floor, min, max, exp } = Math
export const side = 1024,
  unit = 1770 / side,
  tall = 1.105
export const cx = side / 2 - 17 / unit - 0.5,
  cy = side / 2 - (12 * tall) / unit - 0.5
const sat = (x) => min(1, max(0, x))
export function smooth(a, b, x) {
  const t = sat((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
function grain(x, y, s) {
  return noise(0.5 * (x / s + 231.3), 0.5 * (y / s - 124.6))
}
function turb(x, y, s) {
  x = 0.5 * (x / s + 231.3)
  y = 0.5 * (y / s - 124.6)
  return (
    0.62 * noise(x, y) +
    0.372 * noise((x *= 2.06), (y *= 2.06)) +
    0.2232 * noise((x *= 2.06), (y *= 2.06)) +
    0.13392 * noise(x * 2.06, y * 2.06)
  )
}
function stripe(p, w, f) {
  return smooth(w + f, w - f, abs(p - floor(p + 0.5)))
}
function mix(a, b, u) {
  return a + u * (b - a)
}
const ink = [6, 23, 39],
  indigo = [9, 52, 84],
  teal = [16, 115, 120],
  rust = [109, 34, 25],
  red = [208, 60, 30],
  orange = [235, 131, 63],
  paper = [246, 240, 222]
const base = [0.94, 0.54, 0.43, 0.42, 0.19, 0.17],
  depth = [0, 0, 0.22, 0.33, 0.33, 0.46],
  density = [0, 0.36, 0.36, 0.31, 0.35, 0.36]

// Draw the grain around the leaf before sampling any annual bands.
function knots(marks) {
  const grid = Array.from({ length: 1600 }, () => [])
  for (const m of marks) {
    if (!m.gold) continue
    m.range = (m.k === 1 ? 6 : 8.15) * (1 + 0.4 * m.size)
    const j = floor(m.x / 52) + 40 * floor(m.y / 52) + 820
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) grid[j + dx + 40 * dy].push(m)
  }
  return grid
}

function shade(out, offset, years, near, x, y, rnd) {
  const dust = grain(x, y, 0.65),
    fine = turb(x, y, 3.7),
    bleed = turb(x, y, 27),
    field = turb(x + 100, y, 106)
  for (const m of near) {
    const dx = x - m.x,
      dy = y - m.y
    const d2 = (dx * dx + dy * dy) / (m.range * m.range)
    if (d2 < 15) {
      const pull = (0.79 * smooth(3.8, 0.65, sqrt(d2))) / (1 + 0.213 * d2)
      x -= dx * pull
      y -= dy * pull
    }
  }
  const r = sqrt(x * x + y * y)
  const a = (Math.atan2(x, -y) / tau + 1) * bins
  const i = floor(a) & (bins - 1),
    j = (i + 1) & (bins - 1),
    f = a - floor(a)
  let rough = 0.31,
    lo = mix(years[0].edge[i], years[0].edge[j], f)
  for (let n = 1; n <= 5; n++) {
    const year = years[n],
      hi = mix(year.edge[i], year.edge[j], f)
    const weight = smooth(lo - 42, lo + 26, r) * smooth(hi + 26, hi - 42, r)
    if (weight) rough += 1.04 * (1 - exp(-0.844 * year.mid[i])) * weight
    lo = hi
  }
  const rr = r + rough * (0.51 * fine + 0.15 * dust + 2.47 * bleed + 4.5 * field + 0.16 * rnd)
  const edge = rr - lo
  if (edge > 0.9) return
  let left = 0,
    right,
    k = 0
  for (; k <= 5; k++) {
    const ring = years[k].edge
    right = mix(ring[i], ring[j], f)
    if (rr <= right || k === 5) break
    left = right
  }
  const year = years[k]
  const act = 1 - exp(-1.5 * (k ? year.mid[i] : 0.5))
  const fire = 1 - exp(-(k ? year.busy[i] : 0.5))
  const wide = k ? 1 - exp(-1.33 * year.wide[i]) : 0
  const u = (rr - left) / (right - left),
    inner = sin(Math.PI * u)
  const wave =
    (0.56 + 0.6 * act) * (0.089 * field + 0.014 * bleed + 0.08 * grain(x + k * 38, y, 180))
  const v = u + inner * wave,
    l = k + v
  const big = grain(x + 21, y - 5, 227),
    medium = grain(x + 122, y, 74)
  const w = 0.16 * bleed + 0.12 * field + 0.15 * big + 0.081 * medium + 0.025 * rnd + 0.09 * fine
  const deep = smooth(0.21, 0.96, v + 0.24 * big + 0.075 * field)
  const vol = 0.5 + 0.5 * noise(l * 4.16 + 3.5, field * 0.185 + 1.9)
  const ph =
    v * year.lines +
    inner * (0.52 * noise(l * 2.85, x / 372 + y / 486) + 0.36 * medium + 0.14 * bleed)
  const micro = noise(ph * 0.54, field * 0.26 + 1)
  let wash = base[k] + depth[k] * deep + density[k] * act
  wash += k ? w + 0.21 * (act - 0.6) + 0.09 * (fire - 0.5) - 0.105 : w * 0.4
  wash +=
    0.18 * (vol - 0.5) +
    0.073 * micro -
    0.42 * smooth(0.1, -0.01, v + bleed * 0.036) +
    0.3 * smooth(0.87, 1, v + bleed * 0.025)
  const wet = smooth(0.22, 0.88, wide + 0.38 * big + 0.19 * medium)
  const band = smooth(0.29, 0.01, abs(v - 0.28 + 0.09 * big + 0.02 * bleed))
  let tint = 0
  if (k === 2) tint = 0.5 * smooth(0.07, 0.32, 0.48 * band - 0.15 + 0.13 * big)
  if (k === 3) tint = wet * smooth(0.11, 0.52, 0.62 * band + 0.27 * big + 0.21 * medium)
  if (k === 4) tint = 0.72 * wet * smooth(0.3, 0.7, 0.27 * band - 0.34 * big + 0.23 * medium)
  if (k === 5)
    tint =
      0.97 * smooth(0.35, 0.96, wet) * smooth(0.23, 0.61, 0.56 * band + 0.29 * big + 0.11 * medium)
  const flow = grain(x, y, 8.1) + 0.27 * rnd + 0.37 * fine
  // Broaden the pen when many weeks meet inside a narrow winter.
  const feather = min(0.32, ((unit * year.lines) / (right - left)) * 0.55)
  const main = stripe(ph, 0.052 + 0.055 * micro + 0.08 * vol, 0.044 + feather)
  const thin = stripe(ph + 0.23, 0.029, 0.032 + feather * 0.44)
  const second = stripe(ph * 2.005 - 0.3, 0.036, 0.063 + feather)
  const strength = sat(0.69 - 0.21 * flow + 0.32 * micro)
  const dark = sat(0.18 * stripe(ph, 0.21, 0.16) + 0.14 * second + strength * main)
  const light = sat(thin * (0.58 + 0.49 * flow) + 0.1 * second) * (0.1 / (0.1 + feather))
  const outer = 0.84 * smooth(5.7, 0, right - rr + 1.5 * fine + 0.35 * rnd)
  const cut = 0.96 * smooth(5.8, 1.6, rr - left + 0.65 * fine + 0.38 * rnd)
  const tooth = 4 * rnd + 2.5 * fine + 1.6 * bleed + 1.8 * field + 2 * dust
  const patina = 6 * rnd + 8 * fine + 5 * bleed + 5 * dust
  const salt = 0.6 * smooth(0.81, 1.47, 0.52 * rnd + 0.89 * fine + 0.35 * dust + 0.4 * bleed)
  for (let c = 0; c < 3; c++) {
    const page = paper[c] + tooth
    const cold = k % 2 ? mix(indigo[c], ink[c], deep) : mix(teal[c], indigo[c], deep)
    const warm = mix(orange[c], red[c], sat(0.66 + 0.64 * field))
    const line = mix(ink[c], rust[c], k ? sat(1.45 * tint) : 1)
    const pigment = k ? mix(cold, warm, tint) : mix(red[c], orange[c], sat(1 - v + w))
    let shade = mix(page, pigment, sat(wash + 0.22 * tint))
    shade = mix(mix(shade, line, dark), page, light)
    shade = mix(mix(shade, line, outer), page, cut)
    if (!k) shade = mix(shade, mix(red[c], orange[c], sat(0.3 + w + 0.37 * bleed)), 0.77)
    shade = mix(shade + patina, page, salt)
    out[offset + c] = mix(shade, out[offset + c], smooth(-0.9, 0.9, edge))
  }
}
export function* mineral(c, { years, marks }) {
  const image = c.createImageData(side, side),
    out = image.data
  const grid = knots(marks),
    radius = new Float32Array(side * side),
    ray = new Uint16Array(side * side)
  for (let n = 0; n < radius.length; n++) {
    const i = n % side,
      j = floor(n / side),
      x = (i - cx) * unit,
      y = ((j - cy) * unit) / tall
    const dust = 3.5 * hash(i, j) + 2.3 * grain(x, y, 26)
    out[n * 4] = 233 + dust
    out[n * 4 + 1] = 231 + dust
    out[n * 4 + 2] = 223 + dust
    out[n * 4 + 3] = 255
    radius[n] = sqrt(x * x + y * y)
    ray[n] = Math.round((Math.atan2(x, -y) / tau + 1) * bins) & (bins - 1)
  }
  c.putImageData(image, 0, 0)
  yield
  // Each strip is final. The worker can show the cut being revealed.
  for (let j = 0; j < side; j++) {
    const y = ((j - cy) * unit) / tall
    for (let i = 0; i < side; i++) {
      const n = i + side * j
      if (radius[n] > years[5].edge[ray[n]] + 24) continue
      const x = (i - cx) * unit
      const near = grid[820 + floor(x / 52) + 40 * floor(y / 52)]
      shade(out, n * 4, years, near, x, y, hash(i + 700, j + 870))
    }
    if (j % 32 === 31) {
      c.putImageData(image, 0, 0, 0, j - 31, side, 32)
      yield
    }
  }
  return { image, radius, ray }
}
