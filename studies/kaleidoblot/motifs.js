// Canvas versions of the six GLSL motifs by Akshay Nair. See README.md and LICENSE.
import { packed, mix } from '../../ink.js'

const { abs, floor, sin, cos, exp, min, max, sqrt, PI, fround } = Math
const fract = (x) => x - floor(x)
const ease = (x) => x * x * (3 - 2 * x)
const clamp = (x) => min(1, max(0, x))
const smooth = (a, b, x) => ease(clamp((x - a) / (b - a)))
const dye = (a, b, value) => mix(a, b, Math.round(value * 256))
const colors = (s) => s.split(' ').map((hex) => packed('#' + hex))

// The folded cell is small enough to keep a regular lattice of moving ink.
// Sample that lattice at the reflected coordinates of each screen pixel.
export function sample(data, stride, i, u, v) {
  const a = mix(data[i], data[i + 1], u)
  const b = mix(data[i + stride], data[i + stride + 1], u)
  return mix(a, b, v)
}

// Five octaves of 2D value noise seed the creases in p1, p2 and p3.
const grainX = 12.9898,
  grainY = 78.233,
  amplitude = 43758.5453123
function grain(x, y) {
  return fract(sin(x * grainX + y * grainY) * amplitude)
}

// The GPU needs a dense table of the same double-precision hash. Use
// sin(a+b) to avoid millions of sine calls while mounting the drawing.
// Near a wrap, use the original expression to resolve the last digits.
export function grainRows(width) {
  const sx = new Float64Array(width),
    cx = new Float64Array(width)
  for (let x = 0; x < width; x++) {
    sx[x] = sin(x * grainX)
    cx[x] = cos(x * grainX)
  }
  return (data, y) => {
    for (let i = 0; i < data.length; y++) {
      const sy = sin(y * grainY),
        cy = cos(y * grainY)
      for (let x = 0; x < width; x++) {
        const v = fract((sx[x] * cy + cx[x] * sy) * amplitude)
        data[i++] = v < 0.00001 || v > 0.99999 ? grain(x, y) : v
      }
    }
  }
}

function fbm(x, y) {
  let sum = 0
  for (let i = 0; i < 5; i++, x *= 2, y *= 2) {
    const a = floor(x),
      b = floor(y),
      u = ease(x - a),
      v = ease(y - b)
    const bottom = grain(a, b) * (1 - u) + grain(a + 1, b) * u
    const top = grain(a, b + 1) * (1 - u) + grain(a + 1, b + 1) * u
    sum += (bottom * (1 - v) + top * v) / (2 << i)
  }
  return sum
}

// Keep a distinct palette for each motif. The original ink reappears
// exactly when the melody returns, even in the middle of a transition.
function palette(original, cold, hot, linear = false) {
  const source = colors(original),
    a = colors(cold),
    b = colors(hot)
  return (rule) => {
    if (!rule) return source
    const strength = linear ? rule.colour : 1 - (1 - rule.colour) ** 2
    return source.map((c, i) => dye(c, dye(a[i], b[i], rule.balance), strength))
  }
}

export const palettes = [
  null,
  palette(
    '21262b 1c2e33 0f4747 0e4040 4d263b 462336',
    '060c2b 10204a 38baac 175d86 f3cd96 a06f56',
    '210925 412057 f0704a bd315c f7c0b8 9a93c9',
  ),
  palette(
    'dbad66 c99633 c97038 145c94 148f61',
    'e4fdcf 70f0df 3aadc2 201149 784cb3',
    'ffe6b8 f3a35b d23942 351334 9e346d',
  ),
  palette(
    '000000 c99633 c97038 875991 61c9ab',
    '050919 95f2ce 2454ad b02366 ffc972',
    '200d26 ffafa3 f4464d 6644ba 6ee6f2',
    true,
  ),
  palette(
    '000000 6b269e 3805c7 265e8f faab0d fa590d bf2e00',
    '030c20 a5ff89 3fcf8f 2b91db f7f5c8 7ddaf5 156391',
    '10031c e7aaea bd6fea f633a2 ffe074 ff855a b22241',
  ),
  palette('ede6d1 b3b5b0 d6ab82', 'edffef 123863 058489', 'ffe7c2 501348 e23542'),
  palette('f5e6db e65978 120308', 'caf9ea 1693ac 061338', 'ffe4a7 d81e50 281333'),
]

// A periodic table for the artist's permutation polynomial in noise.glsl.
// Two copies leave space for y and z offsets. Time runs through the third axis.
const perm = Uint16Array.from({ length: 578 }, (_, i) => ((34 * i + 1) * i) % 289)
const shade = Float32Array.from(perm, (i) => (i % 41) / 41)
function noise(x, y, z) {
  const i = floor(x),
    j = floor(y),
    k = floor(z)
  const u = ease(x - i),
    v = ease(y - j),
    w = ease(z - k)
  const left = perm[(i + 289) % 289] + j
  const right = perm[(i + 290) % 289] + j
  const layer = ((k % 289) + 289) % 289
  const a = perm[(left + 289) % 289] + layer,
    b = perm[(right + 289) % 289] + layer
  const c = perm[(left + 290) % 289] + layer,
    d = perm[(right + 290) % 289] + layer
  const bottom =
    (shade[a] * (1 - w) + shade[a + 1] * w) * (1 - u) + (shade[b] * (1 - w) + shade[b + 1] * w) * u
  const top =
    (shade[c] * (1 - w) + shade[c + 1] * w) * (1 - u) + (shade[d] * (1 - w) + shade[d + 1] * w) * u
  return bottom * (1 - v) + top * v
}

function cloud(x, y, t, third = false) {
  const a = noise(x, y, t) / 2 + noise(x * 2 + 100, y * 2 + 100, t * 2 + 100) / 4
  return third ? a + noise(x * 4 + 300, y * 4 + 300, t * 4 + 300) / 8 : a
}

function crease(x, y, scale) {
  const warp = fbm(x / scale, y / scale)
  return fbm(x * warp, y * warp)
}

function stains({ id, size, stride, density }) {
  const dark = id === 1
  const a = new Float32Array(size),
    b = new Float32Array(size)
  const c = dark && new Float32Array(size)
  function prepare(i) {
    if (a[i]) return
    const x = fround((i % stride) / density),
      y = fround(floor(i / stride) / density)
    a[i] = dark ? crease(x * 60 + 100, y * 60 + 100, 5) : crease(x * 68, y * 68, 202)
    b[i] = dark
      ? crease(x * 40 + 11, y * 40 + 11, 5)
      : fbm((x * 40 + PI) / 100, (y * 40 + PI) / 100)
    if (dark) c[i] = crease(x * 20, y * 20, 5)
  }
  if (dark) {
    const inks = palettes[1]
    return (time, rule) => {
      const [ground, darkTeal, teal, deepTeal, wine, deepWine] = inks(rule)
      const t = time / 2.2,
        spread = 2.5 - abs((time % 20) - 10) / 4
      return (x, y, i) => {
        prepare(i)
        // Pull the pools into veins. The coarse cloud now cuts
        // islands in the finer stain, with a thin border of lighter ink.
        if (rule) {
          x += 0.09 * rule.spread * sin(17 * y + rule.phase + rule.curl * c[i])
          y += 0.06 * rule.weft * cos(27 * x + 3 * b[i])
        }
        const r = cloud(x * 20 + c[i], y * 20 + c[i], t, true)
        if (rule && abs(r - 0.39 - 0.07 * rule.lean) < 0.029 * rule.spread) return wine
        if (r < 0.3) return r < 0.25 ? deepWine : wine
        const g = cloud(x * 40 + 11 + b[i], y * 40 + 11 + b[i], t + 1.1, true)
        if (g < 0.34) return g < 0.24 ? deepTeal : teal
        const u = (x - 0.2) * 20,
          v = (y - 0.2) * 20
        if (sin(u * u) - sin(v * v) < cos(spread * u * v) * sin(v)) return darkTeal
        return cloud(x * 60 + 100 + a[i], y * 60 + 100 + a[i], t, true) < 0.3 ? darkTeal : ground
      }
    }
  }
  const inks = palettes[2]
  return (time, rule) => {
    const [sand, ochre, orange, blue, green] = inks(rule)
    const scale = 40 - 30 * (rule?.spread ?? 0)
    return (x, y, i) => {
      prepare(i)
      const cool = cloud(x * scale + PI + b[i], y * scale + PI + b[i], time / 2)
      const warm = cloud(x * 68 + a[i], y * 68 + a[i], time / 2)
      const ochres = dye(
        dye(orange, ochre, smooth(0.29, 0.35, warm)),
        sand,
        smooth(0.59, 0.65, warm),
      )
      const blues = dye(green, blue, smooth(0.23, 0.27, cool))
      // The cool layer opens into nested bands, exposing the flecks beneath.
      const band = rule
        ? 0.26 * rule.spread * sin(38 * cool + rule.phase + 12 * (x * rule.curl + y * rule.weft))
        : 0
      return dye(blues, ochres, smooth(0.38, 0.42, cool + band))
    }
  }
}

function tracery({ size, stride, density }) {
  const inks = palettes[3]
  const rough = new Float32Array(size)
  return (time, rule) => {
    const crossed = rule?.colour ?? 0
    const [ground, gold, copper, mauve, mint] = inks(rule)
    return (x, y, i) => {
      if (!rough[i]) {
        const a = fround((i % stride) / density),
          b = fround(floor(i / stride) / density)
        rough[i] = 1 / max(0.05, fbm(16 * a, 16 * b))
      }
      const t = time / 2
      let u = x * 16,
        v = y * 16
      if (rule) {
        u += rule.curl * sin(v + t * 0.35)
        v += rule.weft * sin(0.5 * u - t * 0.27)
      }
      const harmonic = rule?.harmonic ?? 3
      const r = 1 - smooth(0, 0.76, sqrt(x * x + y * y))
      const lace = abs(sin(u * u) - sin(v * v) - sin(t - 10 + u * v * rough[i]))
      let rays = abs(
        sin(u - 1.57) - cos(v - t) - sin(harmonic * (u - 1.57)) + cos(harmonic * v * rough[i]),
      )
      // Later the fine net cuts holes in the broad one at its crossings.
      rays += crossed * 1.6 * (1 - smooth(0, 0.46, lace))
      let color = dye(ground, mauve, r * (1 - smooth(-0.3, 1, lace)))
      color = dye(color, mint, r * (1 - smooth(-0.2, 0.4, lace)))
      color = dye(color, copper, 1 - smooth(-1.6, 2.4, rays))
      return dye(color, gold, 1 - smooth(-0.2, 0.4, rays))
    }
  }
}

// In p4 each pass through the 4 × 4 antialiaser moves the random stream
// on by another 160 ovals. Composite the exposures in the small cell.
const exposures = 16
export function lanternDots() {
  let seed = 1
  const rand = () => {
    seed = fround(seed + fround(11.19))
    return fract(fround(fround(fround(sin(seed)) * fround(43758.5453)) + seed))
  }
  return Array.from({ length: 160 * exposures }, (_, j) => {
    const i = j % 160
    const a = rand(),
      b = rand(),
      x = rand() * 0.5,
      y = rand() * 0.5
    const small = rand() * 0.03,
      large = rand() * 0.1
    const sx = rand(),
      sy = rand(),
      oval = i % 17 < 2
    return {
      a,
      b,
      x,
      y,
      r: i <= 20 ? large : small,
      sx: oval ? sx : 1,
      sy: oval ? sy : 1,
      color: i % 4,
    }
  })
}

function lanterns() {
  const inks = palettes[4]
  const dots = lanternDots()
  const size = 192,
    scale = 300,
    data = new Uint32Array(size * size)
  const layer = new Uint32Array(data.length)
  return (time, rule) => {
    const [black, violet, indigo, blue, gold, orange, red] = inks(rule)
    const edges = [gold, violet, orange, indigo],
      cores = [orange, indigo, red, blue]
    const rims = cores.map((core, i) =>
      Uint32Array.from({ length: 32 }, (_, j) => dye(core, edges[i], smooth(-6, 3, -j / 10))),
    )
    for (let pass = 0; pass < exposures; ++pass) {
      layer.fill(black)
      for (let n = 160 * pass; n < 160 * (pass + 1); ++n) {
        const dot = dots[n]
        let x = (dot.x + 0.2 * sin(dot.a * time * 0.3)) * scale
        let y = (dot.y + 0.2 * cos(dot.b * time * 0.3)) * scale
        if (rule) {
          // Draw the many exposures into four separate chains of lights.
          const a = 2 * PI * dot.a + rule.phase + time * 0.12
          const orbit = 23 + dot.color * 14 + 15 * rule.curl * cos(3 * a)
          const gather = 1 - (1 - rule.spread) ** 3
          x += gather * (75 + orbit * cos(a) - x)
          y += gather * (50 + 0.57 * orbit * sin(a * rule.harmonic + dot.color) - y)
        }
        const r = dot.r * scale * (1 - (rule?.spread ?? 0) * 0.66),
          dy = r / max(0.001, dot.sy)
        const y0 = max(0, floor(y - dy)),
          y1 = min(size, y + dy + 1)
        const rim = rims[dot.color]
        for (let j = y0; j < y1; j++) {
          const v = (j - y) * dot.sy
          if (v * v >= r * r) continue
          const dx = sqrt(r * r - v * v) / max(0.001, dot.sx)
          const x0 = max(0, Math.ceil(x - dx)),
            x1 = min(size, x + dx)
          for (let i = x0; i < x1; i++) {
            const u = (i - x) * dot.sx
            const d = r - sqrt(u * u + v * v)
            layer[j * size + i] = rim[min(31, (d * 10) | 0)]
          }
        }
      }
      const weight = Math.round(256 / (pass + 1))
      for (let i = 0; i < data.length; i++) data[i] = mix(data[i], layer[i], weight)
    }
    return (x, y) => {
      const u = min(size - 2, abs(x + 0.1) * scale),
        v = min(size - 2, abs(y + 0.1) * scale)
      return sample(
        data,
        size,
        floor(v) * size + floor(u),
        (256 * fract(u)) | 0,
        (256 * fract(v)) | 0,
      )
    }
  }
}

// Throughout the (7,3) cell, the long sides of each box extend past the
// mirrors. Only the distance to a horizontal edge enters the stroke.
function boxes() {
  const inks = palettes[5]
  return (time, rule) => {
    const [paper, grey, clay] = inks(rule)
    const offset = 0.08 * (sin(time / 4) - 1)
    return (x, y) => {
      // Braid the two families of box edges around a buckled spine.
      if (rule) {
        const phase = x * (19 + rule.harmonic * 5) + rule.phase
        const centre = y - 0.1 + rule.spread * 0.057 * sin(phase)
        const line = (abs(centre) - offset) * 50
        const bow = rule.spread * 1.8 * cos(phase + 13 * centre * rule.curl)
        const first = abs(line - bow - 2 * Math.round((line - bow) / 2))
        const second = abs(line + bow - 1 - 2 * Math.round((line + bow - 1) / 2))
        const edge = min(first, second)
        const amount =
          (1 - smooth(0.05, 0.15 + 0.16 * rule.spread, edge)) * (1 - smooth(9.2, 9.5, line))
        return dye(paper, first < second ? clay : grey, amount)
      }
      const line = (abs(y - 0.1) - offset) * 50,
        i = Math.round(line)
      return i > 9 ? paper : dye(i % 2 ? grey : clay, paper, smooth(0.05, 0.15, abs(line - i)))
    }
  }
}

// Escape under z ↦ cos(z) + tan(z) + c. With the artist's six colour
// cutoffs all iterations after 90 give paper. Store results in the plane
// of the rotated argument, so slow turns reveal stable, fine boundaries.
function fractal() {
  const inks = palettes[6]
  function escape(x, y) {
    const inverse = 1 / (3 * (x * x + y * y)),
      a = x * inverse,
      b = -y * inverse
    let u = 0,
      v = 0
    for (let i = 1; i <= 90; ++i) {
      const s = sin(u),
        c = cos(u),
        h = exp(v)
      const sh = (h - 1 / h) / 2,
        ch = (h + 1 / h) / 2
      const den = c * c + sh * sh
      const p = c * ch + (s * c) / den + a
      const q = -s * sh + (sh * ch) / den + b
      if ((p - u) ** 2 + (q - v) ** 2 > 2500) {
        if (i <= 6) return i === 4 ? 2 : 1
        return i <= 30 ? 3 : 2
      }
      u = p
      v = q
    }
    return 1
  }
  const scale = 800,
    stride = 2 * scale,
    cache = new Uint8Array(stride * scale)
  function point(i, j) {
    i = max(0, min(stride - 1, i))
    j = min(scale - 1, j)
    const k = i + stride * j
    return cache[k] || (cache[k] = escape(i / scale - 1.8, j / scale))
  }
  return (time, rule) => {
    // Cache escape classes, so the print can change ink without
    // repeating the complex iteration for each point of the boundary.
    const ink = [0, ...inks(rule)]
    const angle = 1.7 + 1.1 * sin(time * 0.125 - 0.96)
    const ca = cos(angle),
      sa = sin(angle)
    return (x, y) => {
      if (rule) {
        x += 0.08 * rule.spread * cos(17 * y + rule.phase) + 0.07 * rule.lean
        y += 0.08 * rule.curl * sin(x * 3 * rule.harmonic) - 0.06 * rule.lift
      }
      const u = (1 + (x + 0.4) * ca - y * sa) * scale
      const v = abs((x + 0.4) * sa + y * ca) * scale
      const i = floor(u),
        j = floor(v),
        f = (256 * fract(u)) | 0
      return mix(
        mix(ink[point(i, j)], ink[point(i + 1, j)], f),
        mix(ink[point(i, j + 1)], ink[point(i + 1, j + 1)], f),
        (256 * fract(v)) | 0,
      )
    }
  }
}

export const motifs = [null, stains, stains, tracery, lanterns, boxes, fractal]
