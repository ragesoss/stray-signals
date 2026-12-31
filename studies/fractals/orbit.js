// Akshay Nair's art/fractal/p1, p3 and p4 (MIT, see LICENSE).
// The three shaders use the same orbit test and different charts and inks.
import { packed, mix } from '../../ink.js'

// n = 121 denotes the interior. All three palettes are constant from
// 120 through 540, so every exterior count in that range can share a byte.
export const inside = 121

export function orbit(x, y) {
  const yy = y * y
  // The two largest interiors are a cardioid and a disc. Avoid hundreds
  // of steps for points we can classify in closed form.
  const q = (x - 0.25) ** 2 + yy
  if (q * (q + x - 0.25) < 0.25 * yy || (x + 1) ** 2 + yy < 0.0625) return inside
  let a = x,
    b = y,
    lastX = a,
    lastY = b
  if (a * a + yy > 10000) return 0
  for (let n = 1; n <= 540; n++) {
    const u = a * a - b * b + x
    const v = 2 * a * b + y
    const dx = u - a,
      dy = v - b
    if (dx * dx + dy * dy > 10000) return Math.min(n, 120)
    if (u === lastX && v === lastY) return inside
    if ((n & 31) === 0) {
      lastX = a
      lastY = b
    }
    a = u
    b = v
  }
  return inside
}

// Save iteration numbers in the upper half of the parameter plane. The
// recurrence respects conjugation. Two miniature charts resolve the last
// thin line at the tip of the flame and the foot of the crown.
const scale = 960,
  width = 2560,
  height = 1152
function trace(width, height, left, scale) {
  const grid = new Uint8Array(width * height)
  for (let j = 0, k = 0; j < height; j++)
    for (let i = 0; i < width; i++) grid[k++] = orbit(left + (i + 0.5) / scale, (j + 0.5) / scale)
  return grid
}

let cache
export function parameters() {
  if (cache) return cache
  const levels = [trace(width, height, -2.05, scale)]
  // The colour of a box of four orbits depends on the *current* palette.
  // Give each mixed box a palette entry that can be rebuilt in one pass.
  // Uniform boxes simply keep the index. This pyramid filters the repeated
  // sets down to a fraction of a pixel near the pole in Scars.
  const boxes = []
  for (let w = width, h = height; h >= 32; w /= 2, h /= 2) {
    const input = levels.at(-1),
      output = new Uint32Array((w * h) / 4)
    for (let j = 0, k = 0; j < h; j += 2) {
      for (let i = 0; i < w; i += 2) {
        const n = i + w * j
        const a = input[n],
          b = input[n + 1],
          c = input[n + w],
          d = input[n + w + 1]
        if (a === b && a === c && a === d) output[k++] = a
        else {
          output[k++] = inside + 1 + boxes.length / 4
          boxes.push(a, b, c, d)
        }
      }
    }
    levels.push(output)
  }
  const tip = trace(256, 768, 0.25 - 128 / 5760, 5760)
  const neck = trace(256, 768, -0.75 - 128 / 5760, 5760)
  cache = {
    levels,
    tip,
    neck,
    boxes: new Uint32Array(boxes),
    colors: inside + 1 + boxes.length / 4,
  }
  return cache
}

function bilinear(table, ink, width, u, v) {
  const i = u | 0,
    j = v | 0,
    k = j * width + i
  const a = ink[table[k]],
    b = ink[table[k + 1]]
  const c = ink[table[k + width]],
    d = ink[table[k + width + 1]]
  if (a === b && a === c && a === d) return a
  const f = ((u - i) * 256) | 0
  return mix(mix(a, b, f), mix(c, d, f), ((v - j) * 256) | 0)
}

export function sample({ levels, tip, neck }, ink, x, y, footprint) {
  const u = (x + 2.05) * scale,
    v = Math.abs(y) * scale
  if (u < 32 || u >= width - 32 || v >= height - 32) return ink[orbit(x, y)]
  let span = footprint * scale
  if (span < 1 && v < 127 && (Math.abs(x - 0.25) < 0.022 || Math.abs(x + 0.75) < 0.022)) {
    const left = x < 0
    const dx = (x + (left ? 0.75 : -0.25)) * 5760
    const fine = bilinear(left ? neck : tip, ink, 256, dx + 127.5, Math.abs(6 * v - 0.5))
    const weight = Math.min(1, (127 - Math.max(Math.abs(dx), v)) / 60, 2 - 2 * span)
    return mix(
      bilinear(levels[0], ink, width, u - 0.5, Math.abs(v - 0.5)),
      fine,
      (weight * 256) | 0,
    )
  }
  let level = 0
  while (span > 1.6 && level < levels.length - 1) {
    level++
    span *= 0.5
  }
  const step = 1 << level
  const a = bilinear(levels[level], ink, width >> level, u / step - 0.5, Math.abs(v / step - 0.5))
  if (span <= 1.1 || level === levels.length - 1) return a
  const b = bilinear(
    levels[level + 1],
    ink,
    width >> (level + 1),
    u / (2 * step) - 0.5,
    Math.abs(v / (2 * step) - 0.5),
  )
  return mix(a, b, ((span - 1.1) * 512) | 0)
}

// The knots below are the shaders' smoothstep boundaries multiplied by
// 600. An abrupt change at 3.6 gives Candle flame its darker red ring.
const stops = [
  [
    [0, 'ff4d61'],
    [3.6, 'e04355'],
    [3.6, 'ff4d61'],
    [9.6, 'ffcc66'],
    [18, '4d8f99'],
    [48, '000000'],
    [60, '00b3b3'],
    [inside, '002424'],
  ],
  [
    [12, '141f30'],
    [24, 'dea64f'],
    [36, 'dea64f'],
    [48, '291f0a'],
    [120, 'dea64f'],
    [inside, '141f30'],
  ],
  [
    [12, 'e6ccb3'],
    [24, 'db4245'],
    [48, '000000'],
    [60, 'e63847'],
    [inside, '241f30'],
  ],
].map((row) => row.map(([n, hex]) => [n, packed('#' + hex)]))

function color(stops, n) {
  if (n === inside) return stops.at(-1)[1]
  for (let i = 1; i < stops.length - 1; i++) {
    const [b, high] = stops[i]
    if (n > b) continue
    const [a, low] = stops[i - 1]
    const x = Math.max(0, (n - a) / (b - a))
    return mix(low, high, Math.round(256 * x * x * (3 - 2 * x)))
  }
  return stops.at(-2)[1]
}

const inks = stops.map((row) => Uint32Array.from({ length: inside + 1 }, (_, n) => color(row, n)))
const lights = ['ffed95', 'fff5ab', 'ff926b'].map((hex) => packed('#' + hex))

export function palette({ id, from, progress, currents, accent }, reduced, table, boxes = []) {
  const weight = Math.round(progress * 256)
  const base = inks[(from || id) - 1],
    next = inks[id - 1]
  const light = mix(lights[(from || id) - 1], lights[id - 1], weight)
  const notes = currents.filter((p) => p.part === 3)
  const flame = id === 1 ? progress : from === 1 ? 1 - progress : 0
  for (let n = 0; n <= inside; n++) {
    let shine = reduced && n !== inside ? accent : 0
    // A short string traces the escape bands, travelling faster as the
    // bands close up. Two strings can meet in the same contour.
    if (n !== inside)
      for (const p of notes) {
        const at = 1.26 * (1 - flame) + (1.68 + 0.92 * flame) * p.age + 0.45 * p.pitch
        const distance = Math.log(1 + n / 3) - at
        const edge = n < 12 ? flame : 1
        shine += edge * p.power * Math.exp(-distance * distance * 22) * 0.56
      }
    table[n] = mix(mix(base[n], next[n], weight), light, Math.round(Math.min(0.65, shine) * 256))
  }
  for (let k = 0, i = inside + 1; k < boxes.length; k += 4) {
    const ab = mix(table[boxes[k]], table[boxes[k + 1]], 128)
    const cd = mix(table[boxes[k + 2]], table[boxes[k + 3]], 128)
    table[i++] = mix(ab, cd, 128)
  }
}
