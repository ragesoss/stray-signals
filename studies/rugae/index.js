// Rugae, after Igor Spasić. See upstream/ for Rugae.kt and the BSD notice.
import { contours, bed, tissue, strike } from './growth.js'

const { floor, max, min, round, sin, cos, sqrt, tanh } = Math

// Palettes.cool85 expanded over 241 snapshots, twice around the gradient.
const inks = [
  [0, 160, 176],
  [106, 74, 60],
  [204, 51, 63],
  [235, 104, 65],
  [237, 201, 81],
]
function pigment(i) {
  const j = (2 * i) % 241
  const k = min(3, floor(j / 60))
  const steps = k === 3 ? 61 : 60
  const n = j - 60 * k
  const t = n === steps - 1 ? 1 : n / steps
  const rgb = inks[k].map((v, c) => round(v + t * (inks[k + 1][c] - v)))
  return rgb
}

export function colour(i) {
  return `rgb(${pigment(i).join(',')})`
}

function trace(c, { x, y }) {
  c.beginPath()
  c.moveTo(x[0], y[0])
  for (let i = 1; i < x.length; i++) c.lineTo(x[i], y[i])
  c.closePath()
}

function* print(c, iterations = 640) {
  c.lineJoin = 'bevel'
  c.fillStyle = '#33332d'
  c.fillRect(0, 0, 1200, 1200)
  // Keep the early marks at their original ages. As the ring reaches
  // capacity, fit the remaining colours into fewer, wider pen strokes.
  const last = Math.ceil((iterations - 1) / 5)
  let s = 0,
    edge,
    image
  const layers = []
  // The noisier early history stays on paper. After the final split
  // follow eight contours at the same material indices all the way up.
  const ages = new Set(
    [96, 101, 106, 111, 116, 120, 124, 128].map(
      (age) => 96 + round(((age - 96) * (last - 96)) / 32),
    ),
  )
  for (const ring of contours(iterations)) {
    if (s === 96) image = c.getImageData(0, 0, 1200, 1200)
    trace(c, ring)
    const late = max(0, (s - 90) / (last - 90))
    c.strokeStyle = colour(s <= 90 ? s : 90 + round(late * 150))
    c.globalAlpha = floor(150 + (105 * s) / last) / 255
    c.lineWidth = 1.2 + (0.6 * s) / last + (late * (240 - last)) / 88
    c.stroke()
    if (ages.has(s) || s === last) {
      const rgb = pigment(90 + round(late * 150))
      layers.push({
        x: ring.x.slice(),
        y: ring.y.slice(),
        height: (s - 96) / (last - 96),
        width: s === last ? 5.5 : 6.6,
        rgb,
      })
    }
    if (s === last) edge = ring
    else yield
    s++
  }
  layers.push({ ...layers.at(-1), rgb: [255, 250, 240], width: 2 })
  original = { path: pathOf(edge), layers, bed: bed(layers[0], edge), image }
}

// Sample the living edge by distance. A crowded bend and a long straight
// run take the same time to traverse per pixel, even around the join.
const step = 10
export function pathOf({ x, y }) {
  const path = []
  let distance = 0
  for (let i = 0; i < x.length; i++) {
    const j = (i + 1) % x.length
    const dx = x[j] - x[i],
      dy = y[j] - y[i]
    const length = sqrt(dx * dx + dy * dy)
    while (distance < length) {
      path.push({ x: x[i] + (dx * distance) / length, y: y[i] + (dy * distance) / length })
      distance += step
    }
    distance -= length
  }
  for (let i = 0; i < path.length; i++) {
    const a = path.at(i - 2)
    const b = path[(i + 2) % path.length]
    path[i].nx = (b.y - a.y) / (4 * step)
    path[i].ny = (a.x - b.x) / (4 * step)
  }
  return path
}

// One spoke per pitch class. Each octave moves another 54 pixels out.
function origin(path, pitch) {
  const note = round(pitch / 100)
  const angle = (((note % 12) - 3) * Math.PI) / 6
  const r = 310 + 54 * max(-4, min(4, floor(note / 12)))
  const x = 600 + r * cos(angle),
    y = 600 + r * sin(angle)
  let hit = 0,
    best = Infinity
  for (let i = 0; i < path.length; i++) {
    const d = (path[i].x - x) ** 2 + (path[i].y - y) ** 2
    if (d < best) {
      best = d
      hit = i
    }
  }
  return hit
}

const voices = {
  bass: { start: 9, speed: 540, span: 420, release: 1.48, warmth: 1 },
  melody: { start: 0, speed: -740, span: 305, release: 1.12, warmth: -1 },
  chord: { start: 5, speed: -390, span: 530, release: 1.56, warmth: -0.25 },
  pluck: { start: 2, speed: 1080, span: 215, release: 0.77, warmth: 0.55 },
  drum: { start: 7, speed: -1310, span: 360, release: 0.56, warmth: 0.9 },
}
function ease(t) {
  t = min(1, max(0, t))
  return t * t * (3 - 2 * t)
}

// An impulse sends two fronts around the ring. Each deforms the older
// folds around it too. Accumulate in a ten-pixel lattice before sampling
// the pen strokes, so close passes of the ring can push against each other.
const side = 1200 / step + 1
const grid = () => new Float32Array(side * side)
function spread(field, point, motion, energy, warmth) {
  const x = point.x / step,
    y = point.y / step
  for (let j = max(0, floor(y) - 5); j <= min(side - 1, y + 6); j++) {
    for (let i = max(0, floor(x) - 5); i <= min(side - 1, x + 6); i++) {
      const falloff = 1 - ((x - i) ** 2 + (y - j) ** 2) / 36
      if (falloff <= 0) continue
      const f = 0.2 * falloff ** 2
      const k = j * side + i
      field.x[k] += f * motion * point.nx
      field.y[k] += f * motion * point.ny
      field.light[k] += f * energy
      field.tint[k] += f * energy * warmth
    }
  }
}

function excite(path, field, note, now, reduced) {
  const { voice, at, start, hold, gain } = note
  const age = now - start
  const power =
    gain * ease(age / (reduced ? 0.22 : 0.055)) * (1 - ease((age - hold) / voice.release))
  if (!power) return
  const centre = reduced ? 0 : (age * voice.speed) / step
  const width = voice.span / step
  for (const direction of [1, -1]) {
    const head = at + direction * centre
    const amplitude = power * (direction === 1 ? 1 : 0.57)
    for (let i = floor(head - width) + 1; i < head + width; i++) {
      const point = path[((i % path.length) + path.length) % path.length]
      const u = (i - head) / width
      const strength = amplitude * (1 - u * u) ** 2
      const bend = reduced ? 0 : strength * cos(8 * u)
      spread(field, point, bend, strength, voice.warmth)
    }
  }
}

// A single pitched chord event is a root. Simultaneous tones share the
// wheel. Take the short route to the next colour, even through the seam.
const turn = (a) => Math.atan2(sin(a), cos(a))
function hueAt(wash, now) {
  if (!wash) return 0
  const age = now - wash.start
  const phase = wash.x ** 2 + wash.y ** 2 < 1e-12 ? wash.low : Math.atan2(wash.y, wash.x)
  const target = turn(phase + (Math.PI * 5) / 12) * wash.gain
  const to = ease(age / 0.32)
  const release = ease((age - max(0.5, wash.hold)) / 0.95)
  if (release === 1) return 0
  return (target + turn(wash.from - target) * (1 - to)) * (1 - release)
}

function chord(wash, pitch, gain, start, hold) {
  const phase = ((((round(pitch / 100) % 12) + 12) % 12) * Math.PI) / 6
  if (wash?.start !== start) {
    // A short accent on a sustained root can extend the chord, never cut it off.
    if (wash?.single === phase && start < wash.start + wash.hold) {
      hold = max(hold, wash.start + wash.hold - start)
      gain = max(gain, wash.gain)
    }
    wash = {
      start,
      from: hueAt(wash, start),
      single: phase,
      low: phase,
      x: 0,
      y: 0,
      gain: 0,
      hold: 0,
    }
  }
  if (phase !== wash.single) wash.single = null
  wash.low = min(wash.low, phase)
  wash.x += gain * cos(phase)
  wash.y += gain * sin(phase)
  wash.gain = max(gain, wash.gain)
  wash.hold = max(hold, wash.hold)
  return wash
}

// The contours reuse ink colours. Index the print once, then rotate
// each distinct ink about the grey axis, preserving the white edge.
export function palette(data) {
  const pixels = new Uint32Array(data.buffer, data.byteOffset, data.length / 4)
  const colours = new Map()
  const index = new Uint32Array(pixels.length)
  for (let i = 0; i < pixels.length; i++) {
    let id = colours.get(pixels[i])
    if (id === undefined) {
      id = colours.size
      colours.set(pixels[i], id)
    }
    index[i] = id
  }
  const base = new Uint8ClampedArray(Uint32Array.from(colours.keys()).buffer)
  const rotated = new Uint8ClampedArray(base)
  const lookup = new Uint32Array(rotated.buffer)
  const image = new Uint8ClampedArray(data.length)
  const frame = new Uint32Array(image.buffer)
  let previous
  return (angle) => {
    if (!angle) return data
    if (angle === previous) return image
    previous = angle
    const a = cos(angle),
      b = sin(angle) / sqrt(3)
    for (let i = 0; i < base.length; i += 4) {
      const r = base[i],
        g = base[i + 1],
        v = base[i + 2]
      const neutral = ((r + g + v) / 3) * (1 - a)
      rotated[i] = neutral + r * a + (v - g) * b
      rotated[i + 1] = neutral + g * a + (r - v) * b
      rotated[i + 2] = neutral + v * a + (g - r) * b
    }
    for (let i = 0; i < pixels.length; i++) frame[i] = lookup[index[i]]
    return image
  }
}

export function motion(path, reduced = false, bed) {
  const field = { x: grid(), y: grid(), light: grid(), tint: grid() }
  let last, anchor, position, speed, serial, beats, notes, wash
  return ({ t, reset, resetAt, pulses = [], values }) => {
    const rate = 0.5 + 0.5 * max(0, min(1.5, values?.drift ?? 1))
    if (last == null || reset || t < last) {
      anchor = resetAt ?? t
      position = beats = 0
      speed = rate
      serial = {}
      notes = []
      wash = undefined
    }
    const now = position + (t - anchor) * speed
    for (const p of pulses) {
      if (p.t > t) continue
      if (p.name === 'clock') {
        beats += p.beats ?? 1
        continue
      }
      if (!(p.amount > 0) || !Object.hasOwn(voices, p.name)) continue
      const voice = voices[p.name]
      let pitch = p.pitch
      if (!Number.isFinite(pitch)) {
        const count = serial[p.name] ?? 0
        pitch = 100 * ((voice.start + floor(beats) + count * 5) % 12)
        serial[p.name] = count + 1
      }
      const start = position + ((p.t ?? t) - anchor) * speed
      const hold = min(8, max(0, p.duration ?? 0)) * speed
      if (voice === voices.chord)
        wash = chord(wash, pitch, p.amount * (reduced ? 0.4 : 1), start, hold)
      const deep = bed && !reduced && voice === voices.bass
      const end = start + hold + voice.release + (deep ? 0.157 : 0)
      if (now < end) {
        const at = origin(path, pitch)
        const wake = deep ? strike(bed, path[at], pitch, p.amount) : null
        notes.push({ voice, at, gain: p.amount, start, hold, wake, end })
      }
    }
    if (rate !== speed) {
      anchor = t
      position = now
      speed = rate
    }
    last = t
    notes = notes.filter((n) => now < n.end)
    if (!notes.length) return
    for (const a of Object.values(field)) a.fill(0)
    const bass = []
    for (const note of notes) {
      const age = now - note.start
      if (note.wake && age < 1.63) bass.push({ wake: note.wake, age })
      if (!note.wake || age > 0.157)
        excite(path, field, note, note.wake ? now - 0.157 : now, reduced)
    }
    for (let i = 0; i < field.light.length; i++) {
      if (!field.light[i]) continue
      field.x[i] = 20 * tanh(field.x[i])
      field.y[i] = 20 * tanh(field.y[i])
      field.tint[i] = (reduced ? 14 : 50) * tanh(field.tint[i])
      field.light[i] = (reduced ? 24 : 66) * tanh(field.light[i])
    }
    return { ...field, bass, hue: hueAt(wash, now) }
  }
}

// The final folds are drawn afresh, from the oldest contour up. These
// pens use fractional edge coverage and pack two channels at a time.
function blend(dst, i, rgb, a) {
  const old = dst[i]
  const rb = old & 0xff00ff,
    g = old & 0xff00
  dst[i] =
    0xff000000 |
    ((rb + (Math.imul((rgb & 0xff00ff) - rb, a) >> 8)) & 0xff00ff) |
    ((g + ((((rgb & 0xff00) - g) * a) >> 8)) & 0xff00)
}

function stroke(dst, x, y, tx, ty, ink, width) {
  const dx = tx - x,
    dy = ty - y
  const steep = Math.abs(dx) < Math.abs(dy)
  const lo = steep ? min(y, ty) : min(x, tx)
  const hi = steep ? max(y, ty) : max(x, tx)
  if (hi <= lo) return
  const slope = steep ? dx / dy : dy / dx
  const origin = steep ? x - slope * y : y - slope * x
  const r = 0.5 * width * sqrt(1 + slope * slope)
  const inc = steep ? 1 : 1200
  const end = min(1199, floor(hi))
  for (let i = max(0, floor(lo)); i <= end; i++) {
    const mid = origin + slope * (i + 0.5)
    const a = max(0, mid - r),
      b = min(1200, mid + r)
    if (a >= b) continue
    let j = floor(a),
      at = steep ? i * 1200 + j : i + j * 1200
    blend(dst, at, ink, ((min(b - j, 1) - (a - j)) * 256) | 0)
    while (++j + 1 <= b) dst[(at += inc)] = ink
    if (j < b) blend(dst, at + inc, ink, ((b - j) * 256) | 0)
  }
}

function pens(layers) {
  const values = new Uint8ClampedArray(layers.length * 4)
  for (const [i, layer] of layers.entries()) {
    values.set(layer.rgb, i * 4)
    values[i * 4 + 3] = 255
  }
  return palette(values)
}

function liveInk(layers, bed) {
  const solve = tissue(bed)
  const colours = pens(layers)
  return (dst, { hue = 0, bass = [], light, tint, x, y }) => {
    const inks = colours(hue)
    let top
    for (let l = 0; l < layers.length; l++) {
      const layer = layers[l]
      const z = layer.height
      if (z !== 1 || !top) top = solve(bass, z)
      const r = inks[4 * l],
        g = inks[4 * l + 1],
        b = inks[4 * l + 2]
      const n = layer.x.length
      let px, py
      const stride = z < 0.99 ? 2 : 1
      for (let i = n; i >= 0; i -= stride) {
        const k = i === n ? 0 : i
        let vx = layer.x[k] + top.x[k],
          vy = layer.y[k] + top.y[k]
        const food = min(1, max(-1, top.food[k]))
        let glow = food * (z > 0.97 ? 23 : 70),
          warm = food * 17
        if (light) {
          const gx = min(side - 1.001, max(0, vx / step)),
            gy = min(side - 1.001, max(0, vy / step))
          const a = floor(gx) + floor(gy) * side
          const t = gx - floor(gx),
            u = gy - floor(gy)
          const scale = 0.35 + z * 0.65
          vx += scale * sample(x, a, t, u)
          vy += scale * sample(y, a, t, u)
          glow += sample(light, a, t, u)
          warm += sample(tint, a, t, u)
        }
        const ink =
          0xff000000 |
          min(255, max(0, r + glow + warm)) |
          (min(255, max(0, g + glow)) << 8) |
          (min(255, max(0, b + glow - warm)) << 16)
        if (i < n) stroke(dst, px, py, vx, vy, ink, layer.width * (1 + 0.46 * food))
        px = vx
        py = vy
      }
    }
  }
}
function sample(a, i, t, u) {
  return (
    (1 - t) * (a[i] + u * (a[i + side] - a[i])) + t * (a[i + 1] + u * (a[i + side + 1] - a[i + 1]))
  )
}

let original
function paint(c, reduced) {
  let play, frame, dye, folds, pixels
  let resting = false
  function draw(time) {
    if (!play) {
      if (!original) {
        const steps = draw.opening ?? print(c)
        while (!steps.next().done) {}
      }
      play = motion(original.path, reduced, original.bed)
      frame = c.createImageData(1200, 1200)
      pixels = new Uint32Array(frame.data.buffer)
      dye = palette(original.image.data)
      folds = liveInk(original.layers, original.bed)
    }
    const field = play(time)
    if (resting && !field) return
    resting = !field
    frame.data.set(dye(field?.hue))
    folds(pixels, field ?? {})
    c.putImageData(frame, 0, 0)
  }
  if (!original && !reduced) draw.opening = print(c)
  return draw
}

export const studies = [
  {
    name: 'Rugae',
    artist: 'Igor Spasić',
    href: 'https://github.com/igr/gart/blob/main/arts/cell/rugae.png',
    source:
      'https://github.com/igr/gart/blob/5ce5e32c4b71554bc7caf7dec7965dd1b4e0d7b5/arts/cell/src/rugae/Rugae.kt',
    code: '251 lines of Kotlin',
    license: 'BSD-2-Clause',
    date: '2026-06-15',
    description:
      'A ring of fifty points grows crowded. Neighbours pull together, other points push apart and the ring folds back on itself. The older curves show through in teal and ember. One white line traces the newest fold.',
    response:
      'Bass pushes up from the older folds. Watch a crest rise through the ink and split in two along the white edge. Low, loud notes reach the far side. Chords turn the palette. Plucks race along the surface.',
    width: 1200,
    height: 1200,
    paint,
  },
]
