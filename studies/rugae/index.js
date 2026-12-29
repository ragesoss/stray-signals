// Rugae, after Igor Spasić. See upstream/ for Rugae.kt and the BSD notice.
import { contours } from './growth.js'

const { floor, max, min, round, sin, cos, sqrt, tanh } = Math

// Palettes.cool85 expanded over 241 snapshots, twice around the gradient.
const inks = [
  [0, 160, 176],
  [106, 74, 60],
  [204, 51, 63],
  [235, 104, 65],
  [237, 201, 81],
]
export function colour(i) {
  const j = (2 * i) % 241
  const k = min(3, floor(j / 60))
  const steps = k === 3 ? 61 : 60
  const n = j - 60 * k
  const t = n === steps - 1 ? 1 : n / steps
  const rgb = inks[k].map((v, c) => round(v + t * (inks[k + 1][c] - v)))
  return `rgb(${rgb.join(',')})`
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
    edge
  for (const ring of contours(iterations)) {
    trace(c, ring)
    const late = max(0, (s - 90) / (last - 90))
    c.strokeStyle = colour(s <= 90 ? s : 90 + round(late * 150))
    c.globalAlpha = floor(150 + (105 * s) / last) / 255
    c.lineWidth = 1.2 + (0.6 * s) / last + (late * (240 - last)) / 88
    c.stroke()
    if (s === last) edge = ring
    else yield
    s++
  }
  c.filter = 'blur(6px)'
  c.strokeStyle = '#edc9516e'
  c.lineWidth = 5.5
  c.stroke()
  c.filter = 'none'
  c.strokeStyle = '#fffaf0'
  c.lineWidth = 2
  c.stroke()
  original = { path: pathOf(edge), image: c.getImageData(0, 0, 1200, 1200) }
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

// The pressure wave crosses the sheet from the exact point where
// the two travelling ripples start. A fold moves out as the crest
// arrives and pulls back into the trough. Before and after, it stays put.
function thump(field, point, { pitch, gain, start }, now) {
  const age = now - start
  if (age <= 0) return
  const depth = ease((1000 - pitch) / 2400)
  const energy = gain * (0.32 + 0.68 * depth)
  const reach = 200 + 1430 * energy ** 1.4
  const width = 64 + 92 * energy
  const front = age * (1040 + 310 * depth)
  const end = min(reach, front + width)
  const begin = max(0, front - 2.35 * width)
  if (begin >= end) return
  const kick = energy * ease(age / 0.065)
  const xmin = max(0, Math.ceil((point.x - end) / step))
  const xmax = min(side - 1, floor((point.x + end) / step))
  const ymin = max(0, Math.ceil((point.y - end) / step))
  const ymax = min(side - 1, floor((point.y + end) / step))
  for (let j = ymin; j <= ymax; j++) {
    const dy = j * step - point.y
    for (let i = xmin; i <= xmax; i++) {
      const dx = i * step - point.x
      const d = sqrt(dx * dx + dy * dy)
      if (d >= end || d <= begin) continue
      const phase = (front - d) / width
      const crest = max(0, 1 - phase * phase)
      const trough = max(0, 1 - (phase - 1.35) ** 2)
      const strength = kick * (1 - ease((d / reach - 0.36) / 0.64))
      const pressure = strength * (crest * crest - 0.54 * trough * trough)
      const pull = (0.36 * width * pressure) / max(d, width * 0.67)
      const k = j * side + i
      // Pin the normal at the paper's edge so the retreating wave
      // never stretches one column of pixels into an exposed stripe.
      field.x[k] += dx * pull * ease(min(i, side - 1 - i) / 12)
      field.y[k] += dy * pull * ease(min(j, side - 1 - j) / 12)
      field.light[k] += 32 * pressure
      field.tint[k] += 18 * pressure
    }
  }
}

export function motion(path, reduced = false) {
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
      if (now < start + hold + voice.release)
        notes.push({ voice, pitch, at: origin(path, pitch), gain: p.amount, start, hold })
    }
    if (rate !== speed) {
      anchor = t
      position = now
      speed = rate
    }
    last = t
    notes = notes.filter((n) => now < n.start + n.hold + n.voice.release)
    if (!notes.length) return
    for (const a of Object.values(field)) a.fill(0)
    for (const note of notes) excite(path, field, note, now, reduced)
    for (let i = 0; i < field.light.length; i++) {
      if (!field.light[i]) continue
      field.x[i] = 20 * tanh(field.x[i])
      field.y[i] = 20 * tanh(field.y[i])
      field.tint[i] = (reduced ? 14 : 50) * tanh(field.tint[i])
      field.light[i] = (reduced ? 24 : 66) * tanh(field.light[i])
    }
    if (!reduced)
      for (const note of notes) {
        if (note.voice === voices.bass) thump(field, path[note.at], note, now)
      }
    return { ...field, hue: hueAt(wash, now) }
  }
}

// Bilinear samples of both the displacement and the original ink. Read
// from the same pristine print every time, never the preceding frame.
function mix(a, i, t) {
  return a[i] + (a[i + side] - a[i]) * t
}
function warp(src, dst, { x, y, light, tint }) {
  for (let j = 0; j < side - 1; j++) {
    for (let i = 0; i < side - 1; i++) {
      const k = j * side + i
      if (!(light[k] || light[k + 1] || light[k + side] || light[k + side + 1])) continue
      for (let dy = 0; dy < step; dy++) {
        const f = dy / step
        const a = mix(x, k, f),
          b = mix(y, k, f)
        const l = mix(light, k, f),
          r = mix(tint, k, f)
        const da = (mix(x, k + 1, f) - a) / step,
          db = (mix(y, k + 1, f) - b) / step
        const dl = (mix(light, k + 1, f) - l) / step,
          dr = (mix(tint, k + 1, f) - r) / step
        const row = j * step + dy
        let at = 4 * (row * 1200 + i * step)
        for (let dx = 0; dx < step; dx++) {
          const u = min(1199, max(0, i * step + dx - a - da * dx))
          const v = min(1199, max(0, row - b - db * dx))
          const left = min(1198, floor(u)),
            top = min(1198, floor(v))
          const from = 4 * (top * 1200 + left)
          const p = u - left,
            q = v - top
          const power = l + dl * dx,
            hue = r + dr * dx
          for (let c = 0; c < 3; c++) {
            const s = from + c
            const above = src[s] + p * (src[s + 4] - src[s])
            const below = src[s + 4800] + p * (src[s + 4804] - src[s + 4800])
            const glow = c === 0 ? power + hue : c === 1 ? power : power - hue
            dst[at + c] = above + q * (below - above) + glow
          }
          at += 4
        }
      }
    }
  }
}

let original
function paint(c, reduced) {
  let play, frame, dye
  let resting = false
  function draw(time) {
    if (!play) {
      // A synchronous canvas or reduced motion goes straight to the print.
      if (!original)
        for (const _ of draw.opening ?? print(c)) {
        }
      play = motion(original.path, reduced)
      frame = c.createImageData(1200, 1200)
      dye = palette(original.image.data)
    }
    const { image } = original
    const field = play(time)
    if (!field) {
      if (!resting) c.putImageData(image, 0, 0)
      resting = true
      return
    }
    resting = false
    const ink = dye(field.hue)
    frame.data.set(ink)
    warp(ink, frame.data, field)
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
      'Each note sends two ripples along the white line. A bass note sends a crest across the folds from its pitch. Watch the trough follow. Low, loud notes can reach the far edge. Chords turn the palette, leaving the white line lit. Follow a pluck as it races ahead.',
    width: 1200,
    height: 1200,
    paint,
  },
]
