// After Akshay Nair's Entropy, p1–p10 (MIT, see upstream/entropy/LICENSE).
// The score is in seconds and beats. It has no dependency on the paint rate.
import { collectionScore, paintCollection } from './patterns.js'
import { recut } from './entropy-prints.js'
import { chordScore } from './chords.js'
import { packed, mix } from './ink.js'

const { sin, cos, PI, sqrt, abs, min, max, floor, atan2, exp } = Math
const tau = 2 * PI
const clamp = (x) => min(1, max(0, x))
const ease = (x) => x * x * (3 - 2 * x)
const length = (x, y) => sqrt(x * x + y * y)
const fract = (x) => x - floor(x)
export const patterns = Object.freeze([
  'Accretion',
  'Stains',
  'Mitosis',
  'Halo',
  'Separation',
  'Butterfly',
  'Bloom',
  'Friction',
  'Echoes',
  'Bubblegum',
])
// Put a very different line family after each one. The manual list stays in
// the artist's original file order, so e.g. Bloom always points to p7.
const cycle = [7, 3, 9, 6, 4, 8, 10, 2, 5, 1]
export const rotation = Object.freeze(cycle.map((id) => patterns[id - 1]))

// Score the exact instants of host changes even when the worker can only
// paint the last one. Earlier frames need notes and controls, not the
// melody variation, which has already been accumulated on the host.
export function combineEntropy(pending, frame) {
  if (!pending || frame.reset) return frame
  const { before = [], variation, ...boundary } = pending
  return { ...frame, before: [...before, boundary] }
}

export function entropyScore(reduced = false) {
  const advance = collectionScore(patterns, cycle, reduced)
  const follow = chordScore(patterns)
  const melody = melodyScore()
  return function score(frame) {
    if (frame.before) for (const boundary of frame.before) score(boundary)
    const layers = follow(frame, reduced)
    // Pin the ordinary playlist while the chord map owns the selection.
    const state = advance(
      layers ? { ...frame, values: { ...frame.values, pattern: patterns[0] } } : frame,
    )
    if (layers) {
      state.layers = layers
      state.id = layers.reduce((a, b) => (a.weight >= b.weight ? a : b)).id
    }
    // Apply response after limiting. Even a dense passage can be played
    // very quietly, or turned up in the middle of a sustained gesture.
    const response = frame.values?.response ?? 1
    const gain = response * (0.52 + 0.27 * response)
    for (let i = 0; i < 5; i++) {
      const scale = gain / sqrt(1 + state.force[i] ** 2 + state.phase[i] ** 2)
      state.force[i] *= scale
      state.phase[i] *= scale
    }
    state.accent *= response
    state.harmony *= response
    for (const wave of state.waves) wave.power *= gain
    const { currents, ...snapshot } = state
    snapshot.shape = gestures(currents, gain)
    snapshot.bows = reduced ? [] : melody(frame, gain * (frame.values?.melodyDepth ?? 1))
    if (frame.variation) snapshot.variation = frame.variation
    return snapshot
  }
}

// Keep the slow, overlapping turns of the phrase. Give each melody attack
// its own much faster bend as well. Register survives octave doubling here,
// even though a chord map treats the two pitches as the same note.
function melodyScore() {
  let last, centre, notes
  return ({ t, reset, pulses }, gain) => {
    if (reset || last == null || t < last) {
      centre = undefined
      notes = []
    }
    last = t
    for (const p of pulses) {
      if (p.name !== 'melody' || p.t > t || !(p.amount > 0)) continue
      if (Number.isFinite(p.pitch)) centre ??= p.pitch
      const pitch = p.pitch ?? centre ?? 0
      notes.push({
        at: p.t,
        duration: 0.68 + min(0.72, p.duration ?? 0.28),
        amount: p.amount,
        height: -0.29 * Math.tanh((pitch - (centre ?? 0)) / 1370),
        angle: tau * fract(pitch / 1200),
      })
    }
    notes = notes.filter((n) => t - n.at < n.duration)
    if (!gain) return []
    return notes.map((n) => {
      const age = t - n.at
      const progress = age / n.duration
      const power = gain * n.amount * ease(clamp(age / 0.105)) * (1 - ease(progress))
      return { height: n.height, angle: n.angle, progress, power }
    })
  }
}

// The large folds turn more slowly than the fine ripples. Each voice excites
// a pair of modes in quadrature and a third, unsigned opening motion. Keep
// the gesture bounded even for a dense run of attacks at the same pitch.
const attack = [0.92, 0.84, 1.35, 0.58, 0.43]
const frequency = [0.82, 1.28, 0.54, 2.1, 2.6]
function gestures(currents, gain) {
  const modes = new Float64Array(15)
  for (const { part, pitch, age, power } of currents) {
    const k = 3 * part
    const f = power * ease(clamp(age / attack[part]))
    const angle = pitch * tau + age * frequency[part]
    modes[k] += f * cos(angle)
    modes[k + 1] += f * sin(angle)
    modes[k + 2] += f
  }
  for (let k = 0; k < modes.length; k += 3) {
    const scale = gain / sqrt(0.55 + modes[k + 2] ** 2)
    modes[k] *= scale
    modes[k + 1] *= scale
    modes[k + 2] *= scale
  }
  return modes
}

// A seeded bank of ink densities. Sample once per contour instead of computing
// several octaves of noise from scratch at every screen pixel.
function random(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
const samples = Float32Array.from({ length: 4096 }, random(121))
function noise(x) {
  const i = floor(x)
  return samples[i & 4095] + (samples[(i + 1) & 4095] - samples[i & 4095]) * ease(x - i)
}
const texture = (x) =>
  0.5 * noise(x) + 0.25 * noise(2 * x) + 0.15 * noise(4 * x) + 0.1 * noise(8 * x)

// Paper, shadow, ink, highlight. The light and dark contours share a
// coordinate. The paper grain stays put as the contour moves through it.
const colors = [
  null,
  ['100812', 'a71949', 'ed2551', 'ffbf2c'],
  ['143959', '1a4f75', '33768b', 'ec3555'],
  ['04020c', '5b0fbb', '38ddb0', 'fc2485'],
  ['674589', '936db6', '798ad7', 'abbaea'],
  ['193f65', '26537e', '6fae81', 'a5d695'],
  ['122c46', '214769', 'ef8b27', 'e93754'],
  ['170709', '6b0d25', 'db1249', 'ff9c25'],
  ['0b1522', '203d63', '426298', 'e79752'],
  ['09291e', '105038', '22aa67', '70eb9a'],
  ['901b3d', 'be3659', 'e994a1', 'ffd6d7'],
].map((row) => row?.map((c) => packed('#' + c)))

const inks = new WeakMap()
function ink(id, palette = colors[id]) {
  if (inks.has(palette)) return inks.get(palette)
  const table = new Uint32Array(2048)
  for (let i = 0; i < table.length; i++) {
    const x = i / 64
    const grain = texture(x * 1.7 + id * 69)
    // Bands of uneven width, split by much finer hairlines.
    const stripe = abs(fract(x + 0.58 * texture(x * 0.65)) - 0.5)
    let value = 1.3 * grain + 0.29 * noise(x * 9) + (0.19 - stripe) * 0.95
    if (id === 3) value = (grain - 0.5) * 3.6 + 0.45
    if (id === 8) value -= 0.15
    if (id === 6) value -= 0.07
    if (id === 7) value += 0.035
    const v = clamp((value - 0.47) * 1.4) * 2.999
    const k = floor(v)
    table[i] = mix(palette[k], palette[k + 1], floor(256 * (v - k)))
  }
  // Pre-filter tightly converging lines instead of flashing near a pole.
  const soft = new Uint32Array(table.length)
  for (let i = 0; i < soft.length; i++) {
    const near = mix(table[(i - 5) & 2047], table[(i + 5) & 2047], 128)
    const far = mix(table[(i - 15) & 2047], table[(i + 15) & 2047], 128)
    soft[i] = mix(near, far, 96)
  }
  const haze = new Uint32Array(table.length)
  for (let i = 0; i < haze.length; i++) {
    const left = mix(soft[(i - 46) & 2047], soft[(i - 22) & 2047], 128)
    const right = mix(soft[(i + 46) & 2047], soft[(i + 22) & 2047], 128)
    haze[i] = mix(soft[i], mix(left, right, 128), 184)
  }
  const result = { table, soft, haze }
  inks.set(palette, result)
  return result
}

// Largest empty disc first, with the published 0.6-wide packing area.
// The packing supplies resting centres. The live circles can move off them.
function pack() {
  const rand = random(10),
    discs = []
  for (let i = 0; i < 25; i++) {
    let best = { r: 0 }
    const limit = 0.052 + rand() * 0.066
    for (let j = 0; j < 150; j++) {
      const x = rand() * 0.56 - 0.28,
        y = rand() * 0.56 - 0.28
      let r = min(limit, 0.3 - abs(x), 0.3 - abs(y))
      for (const d of discs) r = min(r, length(d.x - x, d.y - y) - d.r)
      if (r > best.r) best = { x, y, r }
      if (best.r >= limit * 0.94) break
    }
    if (best.r > 0.017) discs.push(best)
  }
  return discs
}
const discs = pack()

// Evaluate the artist's ten contour functions on a grid. Interpolate the
// coordinates, never the finished pictures, to keep the finest lines sharp.
export const sheetWidth = 960,
  sheetHeight = 720
export const step = 4,
  cols = sheetWidth / step + 1,
  rows = sheetHeight / step + 1
function field() {
  return { line: new Float32Array(cols * rows), tint: new Float32Array(cols * rows) }
}

// A bass strike compresses a narrow travelling band. Compute it once
// along the radius, then sample it along all the petals.
function pressure(waves) {
  const band = new Float32Array(768)
  for (const { at, power } of waves) {
    const center = at * 1024
    for (let i = max(0, floor(center - 96)); i < min(band.length, center + 96); i++) {
      const d = (i - center) / 34
      band[i] += power * d * exp(-d * d)
    }
  }
  return band
}
// All the prints share the fine ripples in paper coordinates. Cache their
// spatial terms so each extra print needs only its own contour calculation.
let geometry
function spatialTerms() {
  const terms = new Float64Array(cols * rows * 10)
  for (let j = 0, k = 0; j < rows; j++) {
    const y = (j * step - sheetHeight / 2) / sheetWidth
    for (let i = 0; i < cols; i++, k += 10) {
      const x = (i * step - sheetWidth / 2) / sheetWidth
      const radius = length(x, y)
      const angle = atan2(y, x)
      const knot = 3 * angle + 9 * (radius + 1e-6)
      const comb = x * 59 + y * 20
      terms[k] = radius
      terms[k + 1] = angle
      terms[k + 2] = sin(knot)
      terms[k + 3] = cos(knot)
      terms[k + 4] = sin(comb)
      terms[k + 5] = cos(comb)
      terms[k + 6] = sin(75 * radius)
      terms[k + 7] = cos(75 * radius)
      terms[k + 8] = cos(19 * radius)
      terms[k + 9] = sin(19 * radius)
    }
  }
  return terms
}

// Draw two outward-moving bends in contour space. Each pushes the lines
// together on one edge and apart on the other. Evaluate this just once per
// frame, even when the harmony brings several fields into the drawing.
function bowField(field, bows) {
  if (!bows.length) return null
  field.fill(0)
  for (const { height, angle, progress: p, power } of bows) {
    const front = 0.61 * p * (2 - p)
    const width = 0.125 + 0.085 * p
    for (let i = 0; i < cols; i++) {
      const x = (i * step - sheetWidth / 2) / sheetWidth
      const along = (abs(x) - front) / (0.24 + 0.19 * p)
      if (abs(along) >= 1) continue
      const center = height + 0.068 * sin(angle + 13 * abs(x) - 4 * p) + 0.085 * x * cos(angle)
      const strength = power * (1 - along * along) ** 2
      const low = max(0, floor(((center - width) * sheetWidth + sheetHeight / 2) / step))
      const high = min(rows, ((center + width) * sheetWidth + sheetHeight / 2) / step)
      for (let j = low; j < high; j++) {
        const v = ((j * step - sheetHeight / 2) / sheetWidth - center) / width
        // The cubic envelope is sampled tens of thousands of times per note.
        const edge = 1 - v * v
        if (edge > 0) field[j * cols + i] += strength * v * (edge * edge * edge)
      }
    }
  }
  for (let k = 0; k < field.length; k++) {
    const f = field[k] * 3.7
    field[k] = (405 * f) / sqrt(1 + f * f)
  }
  return field
}

function movingDiscs(shape, u) {
  const [bass, roll, , lead, lift, , chord, tilt, , pluck, , tug, , , beat] = shape
  const slant = 0.16 * lead + 0.11 * tilt + 0.04 * pluck
  return discs.map((d, i) => ({
    x: d.x * (1 + 0.18 * bass) + d.y * slant + 0.024 * (lead * cos(i) + lift * sin(i)),
    y: d.y * (1 - 0.14 * bass) - d.x * slant + 0.022 * (lead * sin(i) - lift * cos(i)),
    r:
      d.r *
      (0.89 +
        0.1 * cos(i + u) +
        0.23 * roll +
        0.15 * beat +
        0.32 * (chord * cos(i * 1.7) + tilt * sin(i * 1.7)) +
        0.19 * tug * sin(i * 3)),
  }))
}

function trace(
  { line, tint },
  id,
  { travel: u, flow, waves, harmony: h, force: a, phase: b, shape },
  cut,
) {
  const [bass, roll, depth, lead, lift, song, chord, tilt, span, pluck, flick, tug, , , beat] =
    shape
  const fixed = (geometry ??= spatialTerms())
  const band = id === 7 ? pressure(waves) : null
  const w = sin(u * 0.63),
    sway = sin(u * 0.46),
    bend = 0.18 * w + 0.09 * h
  const lobes = max(-1, min(1, 0.14 * sin(u * 0.42) + 0.4 * h + 0.38 * tilt))
  const fold = 0.08 + 0.048 * depth + 0.028 * chord + 0.018 * lead
  const wing = 0.04 + 0.055 * span + 0.038 * bass + 0.023 * lift
  const slant = 0.16 * lead + 0.11 * tilt + 0.04 * pluck
  const stretch = 0.23 * bass - 0.19 * span + 0.11 * lift
  // Axes with poles need a stable centre. Move their folds locally instead.
  const axis = id === 7 ? 0 : [1, 3, 5, 6, 8, 10].includes(id) ? 0.16 : 0.65
  const cx = axis * (0.018 * sin(u * 0.61) + 0.0025 * a[1] + 0.002 * b[2]),
    cy = axis * (0.014 * sin(u * 0.84) + 0.002 * b[1])
  const rotation = axis * (0.035 * sin(u * 0.53) + 0.026 * h)
  const ca = cos(rotation),
    sa = sin(rotation)
  let bubbles = id === 9 ? movingDiscs(shape, u) : null
  if (bubbles && cut) bubbles = cut.discs(bubbles)
  for (let j = 0, k = 0; j < rows; j++) {
    const Y = (j * step - sheetHeight / 2) / sheetWidth
    const fiber = (noise(Y * 170) - 0.5) * 0.51
    const cross = axis * (sin(Y * 15 + u) * 0.003 + b[3] * sin(Y * 61 - u) * 0.00065)
    const weave =
      (lead * sin(Y * 10) + lift * cos(Y * 10)) * 0.048 +
      0.022 * (pluck * sin(Y * 24) + flick * cos(Y * 24)) +
      0.017 * beat * sin(Y * 39)
    for (let i = 0; i < cols; i++, k++) {
      const X = (i * step - sheetWidth / 2) / sheetWidth
      const base = 10 * k
      const radius = fixed[base]
      const dx = X - cx,
        dy = Y - cy
      let x = dx * ca - dy * sa + cross,
        y = dy * ca + dx * sa
      if (cut?.axes) {
        const point = cut.axes(x, y)
        x = point.x
        y = point.y
      }
      const r = (id === 7 ? radius : length(x, y)) + 1e-6
      const motion =
        (id === 7 ? 0 : 0.58 * (a[0] * fixed[base + 8] + b[0] * fixed[base + 9])) +
        (a[1] * fixed[base + 2] + b[1] * fixed[base + 3]) * 0.46 +
        (a[2] * x + b[2] * y) * 1.3 +
        0.24 * (a[3] * fixed[base + 4] + b[3] * fixed[base + 5]) +
        0.19 * (a[4] * fixed[base + 6] + b[4] * fixed[base + 7])
      let s,
        shade = 0
      switch (id) {
        case 1: {
          const px = abs(x + 0.27 * weave) - fold
          const angle =
            atan2(y, px) +
            sin(y * (3 + bend + 0.48 * roll + 0.22 * lift)) * (2 + 0.24 * span + 0.085 * beat)
          const den = cos(angle)
          s = (89 * px * den) / (den * den + 0.0005) - 1.65 * noise(y * 13) - 0.5 * sin(y * 65)
          shade = -0.66 * radius
          break
        }
        case 2: {
          const warp =
            x +
            0.01 * sin(y * 5 + u) +
            0.01 * h * sin(x * 13) +
            weave +
            0.042 * span * sin(x * 8 + y * 4) +
            0.04 * bass * cos(y * 9)
          const weft = y + 0.008 * cos(x * 10 + u) + 0.048 * roll * sin(x * 12) + x * slant
          s = 239 * warp + 2 * noise(warp * 55)
          shade = weft * 130 + noise(x * 9 + y * 5) * 0.7
          break
        }
        case 3: {
          const py = y + 0.31 + 0.009 * sway - 0.085 * depth - 0.047 * chord
          let f =
            (y + 0.31 + 0.009 * sway) * (20 + 0.34 * h) +
            0.1 * w +
            2.9 * stretch * y +
            0.34 * roll +
            0.82 * (lead * cos(x * 9) + lift * sin(x * 9)) +
            0.31 * pluck * cos(x * 24) +
            0.19 * beat * sin(x * 16)
          if (cut) f = cut.split(x, y, f)
          const den = cos(f)
          s =
            70 * length(x + slant * y, py) -
            4 * texture(abs(x) * 8) -
            (2.4 * sin(f) * den) / (den * den + 0.004)
          break
        }
        case 4: {
          const py = y - 0.16 + 0.098 * depth - 0.044 * lift + 0.014 * beat,
            px = x + slant * 0.57 + 0.2 * weave,
            d = length(px * (1 + stretch * 0.55), py) + 1e-5
          s =
            71 *
              (2 * d +
                ((py + px * (0.09 * lead + 0.07 * chord)) / d) *
                  (1 + bend * 0.27 + 0.11 * roll + 0.033 * tug)) -
            0.57 * noise(py * 37)
          shade = radius
          break
        }
        case 5: {
          const th = atan2(y, x)
          const ring =
            r -
            0.238 -
            0.014 * w -
            0.051 * bass -
            0.005 * cos(3 * th + u) * h -
            0.042 * (lead * cos(3 * th) + lift * sin(3 * th)) -
            0.021 * pluck * sin(7 * th + u) -
            0.033 * (tilt * cos(2 * th) + chord * sin(2 * th))
          const width = ring / (1 + 0.36 * roll + 0.22 * beat)
          const v = abs(width) < 0.06 ? x : y
          s = v * 140 + 10 * texture(x * 37 + 3 * noise(y * 49)) + 4 * sin(y * 88 + x * 19)
          shade = width
          break
        }
        case 6: {
          const px = (cut ? cut.fold(x + 0.18 * weave, y) : abs(x + 0.18 * weave)) - wing,
            py = y + 0.1 + 0.054 * roll - 0.025 * beat + 0.03 * chord
          const turns = atan2(py, px) + 1 / cos(px * (3 + bend + 0.27 * lead + 0.2 * tilt))
          const den = cos(turns)
          s =
            (56 * (px + 0.4) * den) / (den * den + 0.0008) -
            0.9 * noise(py * 13) -
            0.44 * sin(py * 65)
          shade = -0.67 * radius
          break
        }
        case 7: {
          // Label each moving layer by the distance it still has to the
          // centre. A vanishing angular term gives the flower a single
          // source, with lobes gradually unfurling as each ring travels.
          const th = fixed[base + 1]
          const open = r / (r + 0.1)
          const theta =
            8 * th +
            u * 0.34 +
            0.12 * sin(3 * th - u) +
            (2.3 * lead + 1.7 * tilt) * open +
            1.38 * lift * sin(r * 13) +
            0.55 * flick * sin(4 * th)
          const petals =
            sin(theta) * (1 - abs(lobes)) +
            max(lobes, 0) * sin(11 * th - u) +
            max(-lobes, 0) * sin(5 * th + u)
          let d =
            r -
            open *
              ((0.067 + 0.029 * bass + 0.018 * song + 0.012 * beat) * petals +
                0.019 * pluck * sin(16 * th + u) +
                0.028 * roll * cos(3 * th - r * 12))
          if (cut) d = cut.bloom(x, y, d)
          const at = d * 1024,
            n = floor(at)
          const push =
            n >= 0 && n + 1 < band.length ? band[n] + (band[n + 1] - band[n]) * (at - n) : 0
          s = (d - flow * 0.155) * 96 + open * (fiber * 0.48 - 0.22 * cos(y * 107) - 1.55 * push)
          shade = -0.69 * radius + 0.21 * abs(push)
          break
        }
        case 8: {
          const px = x * 10,
            py = y * 10
          const d =
            length(px - 2 - sway * 0.34 + 1.15 * lead + 0.88 * span, py + 1 + 1.1 * lift) -
            2.4 -
            0.14 * h -
            0.78 * bass -
            0.29 * beat
          const l = px - py * py * py * (0.05 + 0.036 * tilt) + 0.8 + roll
          const m = py + exp(min(5, px + 3 + chord)) * 0.1 - sin(px * 2) * (0.2 + 0.46 * tug) - 0.5
          const n = py - px * px * (0.1 + 0.06 * chord) + 0.4 * pluck
          s = (d < 0 ? d : l < 0 ? l : m < 0 ? m : n) * 17
          shade = -0.54 * clamp(1 - abs(min(abs(l), abs(m), abs(d))) * 2.6)
          break
        }
        case 9: {
          let d = 2
          for (const disc of bubbles) d = min(d, length(x - disc.x, y - disc.y) - disc.r)
          s = d * 137
          shade = d
          break
        }
        case 10: {
          const grid =
            sin((15 + bend + 3.9 * roll) * x + u * 0.27 + 1.1 * lead + weave * 9) *
              sin((15 + 4.2 * chord) * y + lift + x * 1.9 * pluck) -
            cos((31.25 + 2 * h + 14 * tilt) * x * y + u * 0.22 + 1.4 * bass + 0.43 * beat)
          s = (r * 0.25 - grid) * 12 + 0.2 * noise(x * 37 + y * 96)
          break
        }
      }
      const shift = id === 7 ? motion * min(1, r * 13) : motion + u * 0.82
      line[k] = (s + shift) * 64
      tint[k] = shade
    }
  }
}

const black = packed('#000000')
const cloth = packed('#286987'),
  scarlet = packed('#e93652')
const stone = packed('#233f61'),
  rust = packed('#a34c32')
const pale = packed('#d4b1e2')
const size = sheetWidth * sheetHeight

// Sample the continuous contour fields at pixel centres. Fold the levels
// back and forth over 16 bands: neighbouring levels stay neighbours, and a
// pole in one field cannot force the other to race through thousands of bands.
// Folding after interpolation avoids seams at the grid boundaries.
function scanline() {
  return {
    level: new Float32Array(sheetWidth),
    light: new Float32Array(sheetWidth),
    filter: new Float32Array(sheetWidth / step),
    rgb: new Int32Array(sheetWidth),
  }
}
function sample(row, { id, weight, grid: { line, tint }, wash }, y) {
  const q = (y % step) / step
  let k = floor(y / step) * cols
  let edge = line[k] + (line[k + cols] - line[k]) * q
  let tone = tint[k] + (tint[k + cols] - tint[k]) * q
  const { level, filter, light } = row
  for (let x = 0; x < sheetWidth; x += step) {
    k++
    const v = edge,
      m = tone
    edge = line[k] + (line[k + cols] - line[k]) * q
    tone = tint[k] + (tint[k + cols] - tint[k]) * q
    const dx = (edge - v) / step,
      dm = (tone - m) / step
    const rate = max(abs(dx), abs(line[k + cols] - line[k]) / step)
    // The filter is constant for the four pixels between grid points.
    filter[x / step] += (min(255, rate * 5) | 0) * weight
    for (let z = 0; z < step; z++) {
      level[x + z] += abs(((v + z * dx + 32768) & 2047) - 1024) * weight
    }
    if (wash) {
      for (let z = 0; z < step; z++) wash[x + z] = m + z * dm
      if (id === 5)
        for (let z = 0; z < step; z++)
          light[x + z] -= 0.36 * clamp(1 - abs(abs(wash[x + z]) - 0.06) * 15) * weight
    } else if (id !== 3 && id !== 10) {
      for (let z = 0; z < step; z++) light[x + z] += Math.fround(m + z * dm) * weight
    }
  }
}

// Different bands take ink from different harmonies. Follow the same level
// all the way around a contour. At a single print the weights cancel exactly.
function paletteFor(layers, blended, travel) {
  if (layers.length === 1) return layers[0].ink
  const overlap = 1 - layers.reduce((s, layer) => s + layer.weight ** 2, 0)
  const strength = new Float64Array(layers.length)
  for (let i = 0; i < 2048; i++) {
    const phase = (i * tau) / 600 + 0.6 * travel
    let sum = 0
    for (let j = 0; j < layers.length; j++) {
      const { id, weight } = layers[j]
      const affinity = 1.1 + cos(phase - 2.4 * id)
      strength[j] = weight * (0.3 + affinity * affinity)
      sum += strength[j]
    }
    for (const name of ['table', 'soft', 'haze']) {
      let r = 0,
        g = 0,
        b = 0
      for (let j = 0; j < layers.length; j++) {
        const c = layers[j].ink[name][i],
          w = strength[j] / sum
        r += (c & 255) * w
        g += ((c >> 8) & 255) * w
        b += ((c >> 16) & 255) * w
      }
      const grey = (r + g + b) / 3
      const shift = overlap * (grey * 0.43 + 28)
      const gain = 1 + overlap * 0.85
      blended[name][i] =
        0xff000000 |
        min(255, max(0, r * gain - shift)) |
        (min(255, max(0, g * gain - shift)) << 8) |
        (min(255, max(0, b * gain - shift)) << 16)
    }
  }
  return blended
}

// Apply each wash along a full scanline. Keep the choice of material
// outside the per-pixel loop, preserving the layering order of the inks.
function applyWash({ id, wash, ink, alpha }, row, grain, offset) {
  if (!alpha) return
  if (id === 2) {
    for (let x = 0; x < sheetWidth; x++) {
      const weft = ink.soft[((wash[x] * 64) | 0) & 2047]
      const clothColor = mix(cloth, mix(row[x], weft, 125), 110)
      row[x] = mix(
        row[x],
        (weft & 255) > 85 && grain[offset + x] > 195 ? mix(clothColor, scarlet, 76) : clothColor,
        alpha,
      )
    }
  } else if (id === 4) {
    for (let x = 0; x < sheetWidth; x++)
      row[x] = mix(row[x], pale, (clamp(wash[x] * 1.25) * alpha * 0.515625) | 0)
  } else if (id === 5) {
    for (let x = 0; x < sheetWidth; x++) {
      const m = wash[x]
      if (abs(m) < 0.06) row[x] = mix(row[x], mix(stone, cloth, grain[offset + x] >> 2), alpha)
      else if (m < 0) row[x] = mix(row[x], mix(stone, scarlet, min(256, (row[x] & 255) * 2)), alpha)
    }
  } else if (id === 9) {
    for (let x = 0; x < sheetWidth; x++) {
      if (wash[x] > 0) row[x] = mix(row[x], stone, alpha >> 2)
      else if (wash[x] < 0 && (row[x] & 255) > 32 && grain[offset + x] > 210)
        row[x] = mix(row[x], rust, (alpha * 0.40625) | 0)
    }
  }
}

// A melody acts on the combined contours so opposite slopes in different
// prints cannot cancel the attack. Stay within the ink table near zero.
function bend(row, field, y) {
  const q = (y % step) / step
  let k = floor(y / step) * cols
  let edge = field[k] + (field[k + cols] - field[k]) * q
  for (let x = 0; x < sheetWidth; ) {
    k++
    let v = edge
    edge = field[k] + (field[k + cols] - field[k]) * q
    const dv = (edge - v) / step
    for (let z = 0; z < step; z++, x++, v += dv) {
      row.level[x] = abs(row.level[x] + v)
      row.light[x] += v * 0.0012
    }
  }
}

function develop(pixels, { active: layers, palette, roughness, baseLight, bow }, row, grain) {
  const { table, soft, haze } = palette
  const washes = layers.filter((l) => l.wash)
  for (let y = 0, k = 0; y < sheetHeight; y++) {
    row.filter.fill(0)
    row.level.fill(0)
    row.light.fill(0)
    for (let i = 0; i < layers.length; i++) sample(row, layers[i], y)
    if (bow) bend(row, bow, y)
    for (let x = 0; x < sheetWidth; x++) {
      const level = row.level[x],
        filter = row.filter[floor(x / step)],
        fleck = grain[k + x] - 128
      const n = (level + 128 + fleck * roughness) | 0
      let rgb = filter > 115 ? haze[n] : filter > 30 ? soft[n] : table[n]
      if (filter > 140) rgb = mix(rgb, haze[n + 65], (filter - 140) | 0)
      row.rgb[x] = rgb
    }
    for (const l of washes) applyWash(l, row.rgb, grain, k)
    for (let x = 0; x < sheetWidth; x++, k++) {
      const brightness = row.light[x],
        fleck = grain[k] - 128
      const exposure = min(256, max(0, (baseLight + brightness * 235 + fleck * 0.28) | 0))
      pixels[k] = mix(black, row.rgb[x], exposure)
    }
  }
}

export function entropy(context, reduced = false) {
  return paintCollection(
    context,
    sheetWidth,
    sheetHeight,
    reduced,
    entropyScore(reduced),
    renderEntropy(),
  )
}

// Both painters use the same ordered layers, ink tables, paper and melody bends.
// Only the evaluation of the contour grid and the printing of each pixel differ.
export function entropyMaterials() {
  const bends = new Float32Array(cols * rows)
  const blended = {
    table: new Uint32Array(2048),
    soft: new Uint32Array(2048),
    haze: new Uint32Array(2048),
  }
  const grain = new Uint8Array(size)
  const rand = random(90210)
  for (let i = 0; i < size; i++) grain[i] = rand() * 256
  let previous, cutPrint
  function prepare(state, details) {
    if (state.variation !== previous) {
      previous = state.variation
      cutPrint = previous && recut(previous, cycle)
    }
    const bow = bowField(bends, state.bows)
    const layers =
      state.layers ??
      (state.from
        ? [
            { id: state.from, weight: 1 - state.progress },
            { id: state.id, weight: state.progress },
          ]
        : [{ id: state.id, weight: 1 }])
    const active = layers
      .filter((l) => l.weight > 0)
      .map(({ id, weight }) => {
        const cut = cutPrint?.(id, colors[id])
        return { id, weight, alpha: Math.round(weight * 256), ink: ink(id, cut?.palette), cut }
      })
    if (details && active.length > 1)
      details.blend = active.map(({ id, weight }) => ({ pattern: patterns[id - 1], weight }))
    const pattern = patterns[(state.progress < 0.5 ? state.from : state.id) - 1]
    const roughness = 0.049 + 0.171 * (active.find((l) => l.id === 5)?.weight ?? 0)
    const baseLight = 235 + state.accent * 117
    const palette = paletteFor(active, blended, state.travel)
    return { pattern, active, palette, roughness, baseLight, bow }
  }
  return { prepare, grain, samples, pressure, movingDiscs }
}

export function renderEntropy() {
  const pool = [],
    row = scanline()
  const { prepare, grain } = entropyMaterials()
  return (state, pixels, reduced, details) => {
    const frame = prepare(state, details)
    frame.active.forEach((layer, i) => {
      const slot = (pool[i] ??= { grid: field(), tint: new Float32Array(sheetWidth) })
      trace(slot.grid, layer.id, state, layer.cut)
      layer.grid = slot.grid
      layer.wash = [2, 4, 5, 9].includes(layer.id) ? slot.tint : null
    })
    develop(pixels, frame, row, grain)
    return frame.pattern
  }
}
