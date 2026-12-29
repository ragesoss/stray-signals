// After Igor Spasić's Aestus.kt, lagoon palette (upstream/gart/LICENSE).
import { packed, mix } from './ink.js'
import { beatClock } from './timing.js'

const { sin, cos, sqrt, PI, exp, tanh, max, min, floor, abs } = Math
const width = 1656,
  height = 1024,
  step = 281.6,
  peak = 172
const dx = 4,
  columns = width / dx + 1
const tau = 2 * PI
const clamp = (x) => min(1, max(x, 0))
const bell = (x) => exp(-x * x)
const wrap = (x, period) => x - period * floor(x / period)
const lerp = (a, b, t) => a + (b - a) * t

function random(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}

// Smooth each sequence of hills and valleys by corner cutting, as in
// the print. Close it off the page to give the current room to run.
function profile(i) {
  const rnd = random(638 + 181 * (i + 2))
  const count = 13
  const length = 4800 + (i % 4) * 227
  let knots = []
  for (let j = -1; j <= count; j++) {
    const x = (j * length) / count
    knots.push(
      [x, -66 - 148 * rnd()],
      [x + ((0.28 + 0.42 * rnd()) * length) / count, 65 + 151 * rnd()],
    )
  }
  for (let j = 0; j < 4; j++) {
    const [x, y] = knots[j]
    knots[count * 2 + j] = [x + length, y]
  }
  for (let j = 0; j < 6; j++) {
    const next = []
    for (let k = 1; k < knots.length; k++) {
      const [a, b] = knots[k - 1],
        [x, y] = knots[k]
      for (const t of [0.25, 0.75]) next.push([lerp(a, x, t), lerp(b, y, t)])
    }
    knots = next
  }
  const samples = new Float32Array(length + 1)
  let k = 1
  for (let x = 0; x <= length; x++) {
    while (knots[k][0] < x) k++
    const [a, b] = knots[k - 1],
      [u, v] = knots[k]
    samples[x] = lerp(b, v, (x - a) / (u - a))
  }
  return (x) => {
    const u = wrap(x, length)
    const j = floor(u)
    return lerp(samples[j], samples[j + 1], u - j)
  }
}

const duration = { bass: 3.35, melody: 2.4, chord: 3.4, pluck: 1.4, drum: 1.3 }

function event(p, id) {
  const phase = Number.isFinite(p.pitch) ? wrap(p.pitch / 1200, 1) : wrap(0.41 + id * 0.382, 1)
  return {
    name: p.name,
    start: p.t,
    power: clamp(p.amount),
    phase,
    x: width * (0.12 + 0.72 * phase),
    row: 1 + ((id + floor(4 * phase)) % 3),
    high: p.source === 'hat' || p.source === 'ohat',
    seed: 137 * id + floor(phase * 300),
  }
}

// A crest with a trough behind it. Compute displacements at the audible
// time. Each ridge carries the wake a little later than its neighbour.
function wake(edge, x, spread, amount) {
  const a = max(0, floor((x - 3 * spread) / dx)),
    b = min(columns, (x + 3 * spread) / dx)
  for (let j = a; j < b; j++) {
    const u = (j * dx - x) / spread
    edge[j] -= amount * (1 - 2 * u * u) * bell(u)
  }
}

function disturb(offset, row, hit, age, strength) {
  const distance = abs(row - hit.row)
  if (hit.name === 'bass') {
    const t = age - 0.13 * distance
    if (t < 0) return
    wake(
      offset,
      hit.x * 0.72 + 340 * t,
      172 + 32 * t,
      170 * strength * (1 - exp(-15 * t)) * exp(-0.67 * distance),
    )
  } else if (distance === 0) {
    if (hit.name === 'melody') {
      wake(offset, hit.x + age * 110, 75 + age * 42, 76 * strength * (1 - exp(-25 * age)))
    } else if (hit.name === 'drum') {
      const radius = age * (hit.high ? 490 : 370)
      for (const sign of [-1, 1]) {
        wake(
          offset,
          hit.x + sign * radius,
          hit.high ? 34 : 60,
          (hit.high ? 26 : 51) * strength * (1 - exp(-55 * age)),
        )
      }
    }
  }
}

export function sea(reduced = false) {
  const layers = Array.from({ length: 8 }, (_, i) => profile(i - 2))
  let clock, history, serial, last
  return ({ t, pulses, values, reset }) => {
    if (!clock || reset || t < last) {
      clock = beatClock()
      history = []
      serial = {}
    }
    last = t
    const beat = reduced
      ? 0
      : clock(
          t,
          pulses.filter((p) => p.name === 'clock'),
        )
    for (const p of pulses) {
      if (!Object.hasOwn(duration, p.name) || p.t > t || !(p.amount > 0)) continue
      const id = serial[p.name] || 0
      serial[p.name] = id + 1
      history.push(event(p, id))
    }
    history = history.filter((h) => t - h.start < duration[h.name])
    const swell = reduced ? 1 : max(0, min(1.5, values?.swell ?? 1))
    const bands = layers.map(() => ({
      edge: new Float32Array(columns),
      spray: [],
      light: 0,
    }))
    let tide = 0,
      tilt = 0
    for (const hit of history) {
      const age = t - hit.start,
        life = age / duration[hit.name]
      const strength = hit.power * (1 - life) ** 1.4
      const band = bands[hit.row + 2]
      if (reduced) {
        band.light += strength
      } else if (hit.name === 'chord') {
        const push = hit.power * sin(PI * life)
        tilt += push * sin(tau * hit.phase)
        tide += push * cos(tau * hit.phase)
      } else {
        for (let i = 0; i < bands.length; i++) disturb(bands[i].edge, i - 2, hit, age, strength)
        if (hit.name === 'pluck' || hit.name === 'melody' || hit.name === 'drum') {
          band.spray.push({ ...hit, age, life })
        }
      }
    }
    const lift = 79 * tanh(tide),
      slope = 140 * tanh(tilt)
    for (let i = 0; i < bands.length; i++) {
      const { edge } = bands[i]
      const row = i - 2
      const travel = beat * (31 + 7 * i) + i * 137
      for (let j = 0; j < columns; j++) {
        const x = j * dx,
          u = x / width
        const arc = (-127 * u * (0.7 - u)) / 0.1225
        const carrier = layers[i](x - travel + 58 * sin(0.006 * x + i + 0.26 * beat))
        const cross = 21 * sin(0.013 * x + i * 3 + 0.43 * beat)
        const shift = 125 * tanh(((carrier + cross) * swell + edge[j]) / 125)
        edge[j] = row * step + arc + shift - lift + slope * (u - 0.5)
      }
    }
    return { beat, bands }
  }
}

const water = '#0f3550',
  coral = '#e97c6a'
const ink = [
  water,
  '#175968',
  '#1f7a86',
  '#499a95',
  '#6db7a5',
  '#8fd0b4',
  '#b9dbb5',
  '#dce3b7',
  '#f2e6b8',
  '#f4d5a9',
  '#f5c49a',
  '#f5b490',
  '#f2a183',
]

// A repeatable cloud of points in water coordinates. One point per
// 150 square units as in the print. The current carries them by depth.
function stipple() {
  const rnd = random(638)
  const dots = []
  // Reject crowded sites across the join too, so the sheet wraps cleanly.
  const cells = Array.from({ length: 138 * 30 }, () => [])
  const cell = (x, y) => cells[wrap(x, 138) + wrap(y, 30) * 138]
  let count = 0
  outer: for (let i = 0; i < 40000 && count < 4000; i++) {
    const x = rnd() * width,
      depth = rnd() * 360
    const u = floor(x / 12),
      v = floor(depth / 12)
    for (let a = u - 1; a <= u + 1; a++)
      for (let b = v - 1; b <= v + 1; b++) {
        for (const other of cell(a, b)) {
          const du = abs(x - other.x),
            dv = abs(depth - other.depth)
          if (min(du, width - du) ** 2 + min(dv, 360 - dv) ** 2 < 9.6 ** 2) continue outer
        }
      }
    cell(u, v).push({ x, depth })
    count++
    const d = depth + 15 * (rnd() - 0.5)
    const share = clamp(d < peak ? (d - 36) / (peak - 36) : (360 - d) / (360 - peak))
    const shade = clamp((depth - 36 + 62 * (rnd() - 0.5)) / 324)
    if (share > 0)
      dots.push(
        x,
        depth,
        (6.5 + 2.8 * share ** 3) * sqrt(share),
        Math.round(12 * (0.05 + 0.91 * shade ** 1.3)),
      )
  }
  return new Float32Array(dots)
}

function at(edge, x) {
  const j = min(columns - 2, floor(x / dx))
  return lerp(edge[j], edge[j + 1], x / dx - j)
}

const dark = packed(water),
  ground = packed(coral)
const colours = ink.map(packed)
const foam = ['#8fd0b4', '#f5c49a', '#fff4cb'].map(packed)

function fillBand(pixels, edge, next) {
  for (let x = 0; x < width; x++) {
    const top = at(edge, x)
    const start = max(0, floor(top))
    const bottom = next ? min(height, Math.ceil(at(next, x))) : height
    const change = min(bottom, max(start, floor(top + peak)))
    if (top > 0 && top < height) {
      const i = start * width + x
      pixels[i] = mix(dark, pixels[i], floor(256 * (top - start)))
    }
    for (let y = start + (top > 0); y < change; y++) pixels[y * width + x] = dark
    for (let y = change; y < bottom; y++) pixels[y * width + x] = ground
  }
}

// Cache the opaque centres and antialiased rims of the printed dots at
// quarter-pixel offsets. The small set of clipped dots use the same brush.
function brushes() {
  return Array.from({ length: 20 * 16 }, (_, i) => {
    const x = (i % 4) * 0.25,
      y = (floor(i / 4) % 4) * 0.25,
      r = (floor(i / 16) + 1) / 2
    const centre = [],
      rim = []
    for (let b = -10; b <= 11; b++)
      for (let a = -10; a <= 11; a++) {
        const k = clamp(r + 0.5 - sqrt((x - a) ** 2 + (y - b) ** 2))
        const offset = a + b * width
        if (k === 1) centre.push(offset)
        else if (k > 0) rim.push(offset, floor(256 * k))
      }
    return { centre: new Int16Array(centre), rim: new Int16Array(rim) }
  })
}

function dab(pixels, brush, x, y, r, colour) {
  if (x < 11 || y < 11 || x >= width - 12 || y >= height - 12) return speck(pixels, x, y, r, colour)
  const u = floor(x * 4 + 0.5),
    v = floor(y * 4 + 0.5)
  const origin = (u >> 2) + (v >> 2) * width
  const { centre, rim } = brush[max(0, floor(r * 2 - 0.5)) * 16 + (v % 4) * 4 + (u % 4)]
  for (let j = 0; j < centre.length; j++) pixels[origin + centre[j]] = colour
  for (let j = 0; j < rim.length; j += 2) {
    const index = origin + rim[j]
    pixels[index] = mix(pixels[index], colour, rim[j + 1])
  }
}

function speck(pixels, x, y, r, colour) {
  const x0 = max(0, Math.ceil(x - r - 0.5)),
    x1 = min(width - 1, x + r + 0.5)
  const y0 = max(0, Math.ceil(y - r - 0.5)),
    y1 = min(height - 1, y + r + 0.5)
  const outer = (r + 0.5) ** 2,
    inner = max(0, r - 0.5) ** 2
  for (let b = y0; b <= y1; b++) {
    const row = b * width
    const dy = (b - y) ** 2
    for (let a = x0; a <= x1; a++) {
      const d = dy + (a - x) ** 2
      if (d < inner) pixels[row + a] = colour
      else if (d < outer)
        pixels[row + a] = mix(pixels[row + a], colour, floor(256 * (r + 0.5 - sqrt(d))))
    }
  }
}

// A melody breaks into a plume. Plucked notes skip across a crest.
// The drum leaves two thin lines of bubbles moving in opposite directions.
function scatter(pixels, edge, { name, x, age, power, high, seed, life }) {
  const rnd = random(seed)
  const skip = name === 'pluck',
    drum = name === 'drum'
  const count = skip ? 35 : drum ? 54 : 124
  for (let colour = 0; colour < 3; colour++) {
    for (let i = colour; i < count; i += 3) {
      const a = rnd(),
        b = rnd(),
        size = rnd(),
        drift = rnd() - 0.5
      const u = life * (1 + 0.55 * size) - 0.17 * b
      if (u <= 0 || u >= 1) continue
      let px, lift
      if (skip) {
        px = x + 370 * age - 88 * a
        lift = 65 * abs(sin(tau * 1.5 * u)) * (1 - u) + 22 * drift
      } else if (drum) {
        px = x + (i % 2 ? 1 : -1) * age * (high ? 490 : 370) + drift * 86
        lift = (high ? 26 : 13) * a * sin(PI * u) - 20 * b
      } else {
        px = x + 135 * age + (80 + 300 * u) * drift
        lift = (36 + 130 * a) * 4 * u * (1 - u) - 34 * b
      }
      if (px < 0 || px > width) continue
      const py = at(edge, px) + 1 - lift * sqrt(power)
      const radius = (2 + 6.5 * size) * sqrt(power) * min(1, u * 14) * (1 - u * u)
      if (radius > 0.4) speck(pixels, px, py, radius, foam[colour])
    }
  }
}

export function lagoon(c, reduced = false) {
  const advance = sea(reduced)
  const dots = stipple(),
    brush = brushes()
  const image = c.createImageData(width, height)
  const pixels = new Uint32Array(image.data.buffer)
  return (picture) => {
    const { beat, bands } = advance(picture)
    pixels.fill(ground)
    for (const [i, band] of bands.entries()) {
      const { edge, light, spray } = band
      if (min(...edge) > height + 175 || max(...edge) < -370) continue
      fillBand(pixels, edge, bands[i + 1]?.edge)
      const current = beat * (17 + i * 3),
        shear = 52 * sin(beat * 0.39 + i)
      const next = bands[i + 1]?.edge
      const tint = Math.round(2 * tanh(light))
      for (let k = 0; k < dots.length; k += 4) {
        const depth = dots[k + 1]
        const x = wrap(dots[k] + 487 * i + current + (1 - depth / 540) * shear, width)
        const y = at(edge, x) + depth
        if (y < -10 || y > height + 10 || (next && y > at(next, x) + 25)) continue
        const colour = colours[min(colours.length - 1, dots[k + 3] + tint)]
        dab(pixels, brush, x, y, dots[k + 2], colour)
      }
      for (const hit of spray) scatter(pixels, edge, hit)
    }
    c.putImageData(image, 0, 0)
  }
}
