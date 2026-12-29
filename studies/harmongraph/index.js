// Harmongraph HA–HH, after Igor Spasić's Gȧrt (BSD-2-Clause, see LICENSE).
// Each pencil starts a little later in the same pair of oscillations.
import { collectionScore, pairLabel, patternChoice } from '../../patterns.js'

const { sin, cos, exp, PI, abs, floor, max, min, tanh } = Math
const tau = 2 * PI
const paper = 0xcac4a2
const charcoal = 0x33332d
const size = 768
const resolution = size / 1024

// The Kotlin curves, with trace time t and independent starting phases x and y.
// HD's two 45° rotations put its negative cosine sum on the horizontal axis.
const prints = [
  {
    id: 'A',
    ink: 0x235a7c,
    alpha: 100,
    lines: 800,
    steps: 70,
    dt: 0.1,
    curve: (t, x, y) => [
      400 * sin(1.7 * t - 7 + x) * exp(-0.6 * t),
      100 * sin(0.2 * t - 7 + y) * exp(0.2 * t),
    ],
    description:
      'One swing loses energy while the other gains it. The blue sheet stretches from a broad horizontal edge to a fine vertical point.',
    response:
      'Bass bends the broad edge. Follow the tip as melody notes pick out successive folds and a chord changes how far they twist.',
  },
  {
    // After 100 long steps the remaining radius is below two pixels.
    id: 'B',
    ink: 0x4d7c23,
    alpha: 80,
    lines: 400,
    steps: 100,
    dt: 16,
    curve: (t, x, y) => [
      300 * (sin(2 * t + x) + cos(6 * t + x)) * exp(-0.004 * t),
      300 * (sin(t + y) + sin(3 * t + PI / 4 + y)) * exp(-0.004 * t),
    ],
    description:
      'The pen takes long steps, joining distant points of a four-frequency rose with straight lines. Each step is shorter than the last on average.',
    response:
      'Bass swings the long outer spokes. A melody pulls one fan of points out of line. A drum strike travels inward to the dense green centre.',
  },
  {
    id: 'C',
    ink: 0x6b237c,
    alpha: 90,
    lines: 700,
    steps: 190,
    curve: (t, x, y) => [
      200 * sin(1.3 * t + 0.03 + x) * exp(-1.5 * t),
      200 * sin(-0.5 * t + 0.03 + y) * exp(0.1 * t),
    ],
    second: (t, x, y) => [
      400 * sin(1.3 * t + 0.09 + x) * exp(-1.5 * t),
      400 * sin(-1.5 * t + 0.03 + y) * exp(-0.1 * t),
    ],
    description:
      'Two stacks of 700 curves share a shrinking horizontal swing. The smaller stack grows taller as the larger one falls inwards.',
    response:
      'Bass prises apart the overlapping sheets. Melody catches a fold on each one. A chord draws their trailing edges in different directions.',
  },
  {
    id: 'D',
    ink: 0x237c6b,
    alpha: 180,
    lines: 600,
    steps: 150,
    curve: (t, x, y) => [
      -300 * (cos(3 * t - 0.015 * t * t + x) + 0.4 * cos(11 * t + x) * exp(-0.003 * t)),
      300 * (sin(5 * t + 0.02 * t * t + y) + 0.3 * sin(7 * t + y) * exp(-0.005 * t)),
    ],
    description:
      'The two principal oscillations of a Lissajous figure slowly change speed. Two faster companions curl the edges of the teal bands.',
    response:
      'Chords draw the bands across one another. Bass tilts the whole weave while a pluck lifts a few threads out of it.',
  },
  {
    id: 'E',
    ink: 0xb8236b,
    alpha: 60,
    lines: 600,
    steps: 250,
    curve: (t, x, y) => [
      260 *
        (sin(PI * t + x) * sin((13 * PI * t) / 7 + x) +
          cos(2 * PI * t + x) * sin((17 * PI * t) / 11 + x)),
      260 *
        (cos(PI * t + y) * cos((11 * PI * t) / 6 + y) +
          sin(3 * PI * t + y) * cos((19 * PI * t) / 13 + y)),
    ],
    description:
      'Each coordinate adds two products of waves. Pairs of nearly matching frequencies make long lobes where the curves sweep back over one another.',
    response:
      'A chord changes how quickly the waves slip past each other. Melody draws one lobe aside and drum hits crease the paper along the pen’s path.',
  },
  {
    id: 'F',
    ink: 0xca4d23,
    alpha: 100,
    lines: 600,
    steps: 180,
    curve: (t, x, y) => [
      320 * (sin(1.2 * t + x) * cos(3.7 * t + x) + 0.6 * sin(2.1 * t + PI / 6 + x)),
      320 * (cos(0.9 * t + y) * sin(4.3 * t + y) + 0.4 * cos(1.8 * t + PI / 3 + y)),
    ],
    description:
      'Multiplying two waves doubles the rate at which the pencil responds to a change of starting phase. A slower third wave folds the red net back on itself.',
    response:
      'Bass rolls the outer fold. Melody notes tug at the fine net inside it. Plucks send a narrow opening through the mesh.',
  },
  {
    id: 'G',
    ink: 0xb86b23,
    alpha: 80,
    lines: 800,
    steps: 450,
    spacing: 0.15,
    curve: (t, x, y) => [
      280 * (sin(3 * t + PI / 4 + x) + 0.5 * sin(5 * t + x)),
      280 * (cos(2 * t + y) + 0.7 * cos(7 * t + PI / 3 + y)),
    ],
    description:
      'Three and five swings cross two and seven. Starting each pencil 0.15 radians further round the cycle builds a knot of overlapping copper ribbons.',
    response:
      'Bass leans the knot sideways. A chord shifts the crossings along its length. A pluck singles out a narrow bundle of threads.',
  },
  {
    id: 'H',
    ink: charcoal,
    alpha: 100,
    lines: 900,
    steps: 250,
    curve: (t, x, y) => [
      280 * (sin(t + x) + sin(3 * t + x) / 3 + sin(5 * t + x) / 5),
      280 * (cos(t + y) + cos(3 * t + y) / 3 + cos(5 * t + y) / 5),
    ],
    description:
      'The first three odd harmonics turn together. Each contributes in inverse proportion to its frequency. Every starting phase gives a rotated copy of the same curve.',
    response:
      'Bass tips the ring into an ellipse. The melody’s pitch selects a sector to bend. Chords open a split between the inner and outer rims.',
  },
]

const tails = { bass: 2.6, melody: 2.4, chord: 4, pluck: 1.45, drum: 1.05 }
const bell = (u) => exp(-u * u)
const clamp = (u) => min(1, max(0, u))
const eased = (u) => 0.5 - 0.5 * cos(PI * clamp(u))

// Pulses act on two different coordinates. Notes pick out a group of
// pencils by starting phase. Chords and drums act along the path each draws.
function score(reduced) {
  let last, serial, history, clock, drift, time
  return ({ t, pulses = [], values, reset, resetAt }) => {
    const speed = min(1.5, max(0, values?.drift ?? 1))
    if (reset || last == null || last > t) {
      last = resetAt ?? t
      serial = {}
      history = []
      clock = []
      time = 0
      drift = speed
    }
    for (const p of pulses) {
      if (!(p.t <= t)) continue
      if (p.name === 'clock') {
        if (p.beats > 0) clock.push(p)
      } else if (p.amount > 0 && Object.hasOwn(tails, p.name)) {
        const n = serial[p.name] ?? 0
        serial[p.name] = n + 1
        const degree = Number.isFinite(p.pitch)
          ? (((p.pitch % 1200) + 1200) % 1200) / 1200
          : n * 0.382
        const hold = p.name === 'chord' ? min(5, max(0, p.duration || 0)) : 0
        history.push({
          name: p.name,
          start: p.t,
          angle: tau * degree,
          amount: min(1, p.amount),
          hold,
        })
      }
    }
    // Spread each tick over one second so sparse clocks still give a
    // continuous velocity. Integrate the control, avoiding jumps on edits.
    let advance = t - last
    for (const tick of clock) {
      advance += 0.27 * tick.beats * (eased(t - tick.t) - eased(last - tick.t))
    }
    clock = clock.filter((p) => t - p.t < 1)
    time += advance * drift
    drift = speed
    last = t

    history = history.filter((p) => t - p.start < tails[p.name] + p.hold)
    const notes = [],
      waves = []
    let bass = 0,
      chord = 0,
      pressure = 0
    for (const { name, start, angle, amount, hold } of history) {
      const age = t - start
      const fade = clamp((age - hold) / tails[name])
      const attack = name === 'chord' ? 0.65 : name === 'bass' ? 0.23 : 0.11
      const gain = amount * eased(age / attack) * (1 - fade) ** 2
      pressure += gain
      if (name === 'bass') bass += gain * cos(3.6 * age - 0.85 + 0.45 * sin(angle))
      if (name === 'chord') chord += gain * (0.95 + 0.55 * cos(angle))
      if (name === 'drum') waves.push({ pos: 1.42 * age, gain })
      if (name === 'melody' || name === 'pluck') {
        const narrow = name === 'pluck'
        notes.push({ angle: angle + age * (narrow ? 3.7 : -0.55), narrow, gain })
      }
    }
    return {
      time: reduced ? 0 : time,
      bass: reduced ? 0 : 0.28 * tanh(bass),
      chord: reduced ? 0 : 0.55 * tanh(chord),
      notes: reduced ? [] : notes,
      waves: reduced ? [] : waves,
      pressure: reduced ? 1 - 0.22 * tanh(pressure) : 1,
    }
  }
}

function pencils(angles, state, phases) {
  const { time, bass, notes } = state
  for (let i = 0; i < angles.length; i++) {
    const a = angles[i]
    let tilt = 0,
      lift = 0
    for (const note of notes) {
      const distance = 1 - cos(note.angle - a)
      if (note.narrow) lift += note.gain * exp(-distance * 32)
      else tilt += note.gain * exp(-distance * 2.3)
    }
    const x = a + bass + 0.13 * sin(0.21 * time) - 0.12 * tanh(lift)
    const y = a - 0.09 * sin(0.16 * time) + 0.38 * tanh(tilt) + 0.12 * tanh(lift)
    phases[i * 4] = sin(x)
    phases[i * 4 + 1] = cos(x)
    phases[i * 4 + 2] = sin(y)
    phases[i * 4 + 3] = cos(y)
  }
}

// Every coordinate is a sum of a constant and first and second harmonics
// of starting phase. Sample five phases once per step to recover those
// coefficients exactly, then reuse them across hundreds of pencils.
function coefficients(print, curve, state, table, scaleFactor = 1) {
  const { time, chord, waves } = state
  for (let j = 0; j < print.steps; j++) {
    const t = j * (print.dt ?? 0.01)
    const u = print.id === 'B' ? 1 - exp(-0.055 * j) : j / (print.steps - 1)
    const twist = (u - 0.5) * (chord + 0.16 * sin(0.27 * time))
    let dent = 0
    for (const wave of waves) dent += wave.gain * bell((u - wave.pos) / 0.15)
    const scale = resolution * scaleFactor * (1 - 0.14 * tanh(dent))
    const at = (p) => curve(t, p + twist, p - twist)
    const a = at(0),
      b = at(PI / 2),
      c = at(PI),
      d = at(-PI / 2),
      e = at(PI / 4)
    for (let k = 0; k < 2; k++) {
      const offset = (a[k] + b[k] + c[k] + d[k]) * 0.25
      const sine = (b[k] - d[k]) * 0.5,
        cosine = (a[k] - c[k]) * 0.5
      const m = j * 10 + k * 5
      table[m] = size / 2 + scale * offset
      table[m + 1] = scale * sine
      table[m + 2] = scale * cosine
      table[m + 3] = scale * (e[k] - offset - Math.SQRT1_2 * (sine + cosine))
      table[m + 4] = scale * (a[k] - offset - cosine)
    }
  }
}

// Accumulate optical density along the dominant axis of each line. Sharing
// each sample between two neighbours keeps a moving subpixel thread visible.
// Split ink at the diagonal in the final pass, after all the intersections.
function segment(field, x, y, x1, y1, pressure) {
  const dx = x1 - x,
    dy = y1 - y
  const steep = abs(dx) < abs(dy)
  let u = steep ? y : x,
    v = steep ? x : y
  let end = steep ? y1 : x1
  if (end === u) return
  const slope = steep ? dx / dy : dy / dx
  if (u > end) {
    end = u
    u = steep ? y1 : x1
    v = steep ? x1 : y1
  }
  const lo = max(0, Math.ceil(u - 0.5)),
    hi = min(size, Math.ceil(end - 0.5))
  const along = steep ? size : 1,
    across = steep ? 1 : size
  const w = Math.round(64 * resolution * pressure * Math.sqrt(1 + slope * slope))
  v += slope * (lo + 0.5 - u) - 0.5
  for (let i = lo; i < hi; i++, v += slope) {
    if (v < 0 || v >= size - 1) continue
    const k = v | 0
    const at = i * along + k * across
    const other = ((v - k) * w + 0.5) | 0
    if (field[at] < 4096) field[at] += w - other
    if (field[at + across] < 4096) field[at + across] += other
  }
}

function trace(field, phases, table, weights, gain = 1) {
  for (let i = 0; i < phases.length; i += 4) {
    const pressure = gain * weights[i / 4]
    if (pressure < 0.006) continue
    const sx = phases[i],
      cx = phases[i + 1],
      sy = phases[i + 2],
      cy = phases[i + 3]
    const sx2 = 2 * sx * cx,
      cx2 = 1 - 2 * sx * sx,
      sy2 = 2 * sy * cy,
      cy2 = 1 - 2 * sy * sy
    let px, py
    for (let j = 0; j < table.length; j += 10) {
      const x =
        table[j] + table[j + 1] * sx + table[j + 2] * cx + table[j + 3] * sx2 + table[j + 4] * cx2
      const y =
        table[j + 5] +
        table[j + 6] * sy +
        table[j + 7] * cy +
        table[j + 8] * sy2 +
        table[j + 9] * cy2
      if (j) segment(field, px, py, x, y, pressure)
      px = x
      py = y
    }
  }
}

function palette(ground, ink, alpha) {
  const bytes = new Uint8ClampedArray(4096 * 4)
  for (let i = 0; i < bytes.length; i += 4) {
    const cover = 1 - (1 - alpha / 255) ** (i / 256)
    for (let k = 0; k < 3; k++) {
      const shift = (2 - k) * 8
      bytes[i + k] = (1 - cover) * ((ground >> shift) & 255) + cover * ((ink >> shift) & 255)
    }
    bytes[i + 3] = 255
  }
  return new Uint32Array(bytes.buffer)
}

const patterns = prints.map((p) => 'H' + p.id)
const cycle = prints.map((_, i) => i + 1)
const lerp = (x, y, t) => x + (y - x) * t
const anglesOf = (p) =>
  Float64Array.from({ length: p.lines }, (_, i) => (i * (p.spacing ?? 0.1)) % tau).sort()

// Match pencils by position around the circle. Sorting prevents the sweep
// from spinning through many turns as HG changes the phase step to 0.15.
// The surplus pencils enter at their own angles under lighter pressure.
function pair(a, b) {
  const first = anglesOf(a),
    second = anglesOf(b)
  const many = a.lines >= b.lines ? first : second
  const few = first === many ? second : first
  const angles = many.slice()
  const weights = new Float64Array(many.length)
  const phases = new Float64Array(many.length * 4)
  const left = new Float64Array(a.steps * 10),
    right = new Float64Array(b.steps * 10)
  const path = a === b ? null : joinPaths(a, b)
  return (field, state, mix) => {
    const t = many === first ? 1 - mix : mix
    weights.fill(t)
    for (let j = 0; j < few.length; j++) {
      const i = floor((j * many.length) / few.length)
      weights[i] = 1
      angles[i] = lerp(few[j], many[i], t)
    }
    pencils(angles, state, phases)
    coefficients(a, a.second ?? a.curve, state, left)
    if (path) coefficients(b, b.second ?? b.curve, state, right)
    trace(field, phases, path ? path(left, right, mix) : left, weights)
    // HC alone has a second, smaller sheet. Unfold it from the centre
    // with the same pencils as the outer sheet.
    if (a.second || b.second) {
      const inner = a.second ? a : b
      const table = a.second ? left : right
      const growth = a === b ? 1 : a.second ? 1 - mix : mix
      coefficients(inner, inner.curve, state, table, sin((growth * PI) / 2))
      trace(field, phases, table, weights, growth)
    }
  }
}

// Keep every original vertex. For each one, find the corresponding point
// on the other polyline and interpolate its Fourier coefficients there.
// HB takes progressively shorter steps as it winds down toward the centre.
function joinPaths(a, b) {
  function knots(p) {
    return Array.from({ length: p.steps }, (_, i) =>
      p.id === 'B' ? (1 - exp(-0.055 * i)) / (1 - exp(-0.055 * (p.steps - 1))) : i / (p.steps - 1),
    )
  }
  const x = knots(a),
    y = knots(b)
  const points = [...new Set([...x, ...y])].sort((a, b) => a - b)
  function locate(knots) {
    let i = 0
    return points.map((p) => {
      while (p > knots[i + 1]) i++
      return { start: i * 10, t: (p - knots[i]) / (knots[i + 1] - knots[i]) }
    })
  }
  const from = locate(x),
    to = locate(y)
  const out = new Float64Array(points.length * 10)
  return (left, right, mix) => {
    for (let j = 0; j < points.length; j++) {
      const u = from[j],
        v = to[j]
      for (let k = 0; k < 10; k++) {
        const x = u.start + k,
          y = v.start + k
        const l = lerp(left[x], left[x + 10], u.t)
        const r = lerp(right[y], right[y + 10], v.t)
        out[j * 10 + k] = lerp(l, r, mix)
      }
    }
    return out
  }
}

function combineInk(a, b, mix) {
  let colour = 0
  for (const shift of [0, 8, 16])
    colour |= Math.round(lerp((a >> shift) & 255, (b >> shift) & 255, mix)) << shift
  return colour
}

function renderer(print, ctx, reduced) {
  const advance = score(reduced)
  const choose = print ? null : collectionScore(patterns, cycle, reduced)
  const field = new Uint16Array(size * size)
  const image = ctx.createImageData(size, size)
  const pixels = new Uint32Array(image.data.buffer)
  let previous, draw, source, target, position, above, below
  return (frame, details) => {
    const state = advance(frame)
    let a = print,
      b = print,
      mix = 1
    if (choose) {
      const pattern = patternChoice(frame.values?.pattern, patterns)
      const { id, from, progress } = choose({
        ...frame,
        pulses: frame.pulses ?? [],
        values: { ...frame.values, pattern },
      })
      a = prints[(from || id) - 1]
      b = progress === 0 ? a : prints[id - 1]
      // Keep halfway labels and ink rounding stable under clock subtraction.
      if (a !== b) mix = Math.round(progress * 1e10) / 1e10
    }
    const label = choose ? pairLabel('H' + a.id, 'H' + b.id, mix, details) : undefined
    const changed = source !== a || target !== b
    const moved = changed || mix !== position
    if (changed) {
      draw = pair(a, b)
      source = a
      target = b
    }
    if (moved) {
      position = mix
      // Give the extra crossings in the middle of a fold room to show.
      const alpha = lerp(a.alpha, b.alpha, mix) * (1 - 1.45 * mix * (1 - mix))
      above = palette(charcoal, paper, alpha)
      below = palette(paper, combineInk(a.ink, b.ink, mix), alpha)
    }
    const still = !state.bass && !state.chord && !state.notes.length && !state.waves.length
    if (
      !moved &&
      still &&
      previous?.time === state.time &&
      previous.pressure === state.pressure &&
      !frame.reset
    )
      return label
    if (moved || !reduced || !previous) {
      field.fill(0)
      draw(field, state, mix)
    }
    previous = still ? state : undefined
    const weight = state.pressure
    let i = 0
    for (let y = 0; y < size; y++) {
      for (let x = 0; x <= y; x++, i++) pixels[i] = below[min(4095, floor(field[i] * weight + 0.5))]
      for (let x = y + 1; x < size; x++, i++)
        pixels[i] = above[min(4095, floor(field[i] * weight + 0.5))]
    }
    ctx.putImageData(image, 0, 0)
    return label
  }
}

const lines = { A: 52, B: 81, C: 76, D: 65, E: 57, F: 59, G: 55, H: 54 }
const root =
  'https://github.com/igr/gart/blob/b1d72bb12787bf58975272a1e7d43d32d7f31dc3/arts/harmongraph/'
const singles = prints.map((print) => ({
  name: 'Harmongraph H' + print.id,
  artist: 'Igor Spasić',
  href: root + 'h' + print.id + '.png',
  source: root + 'src/harmongraph/formulas/h' + print.id + '.kt',
  code: lines[print.id] + ' lines of Kotlin',
  license: 'BSD-2-Clause',
  date: print.id === 'A' ? '2025-07-30' : '2025-07-31',
  description: print.description,
  response: print.response,
  width: size,
  height: size,
  paint: (ctx, reducedMotion = false) => renderer(print, ctx, reducedMotion),
}))

const collection = {
  name: 'Harmongraph',
  artist: 'Igor Spasić',
  href: 'https://github.com/igr/gart#harmongraph',
  source: root.replace('/blob/', '/tree/') + 'src/harmongraph/formulas',
  code: '499 lines of Kotlin across eight sketches',
  license: 'BSD-2-Clause',
  date: '2025-07-30',
  description:
    'Hundreds of pencils follow the same curve at different starting phases. Each thread changes ink as it crosses the diagonal. Spasić varies the waves behind the pen to make eight prints.',
  response:
    'A new phrase can turn one family of curves into another. Bass pulls the whole sweep sideways. Melody and plucks catch individual folds while chords twist the strokes and drums send a crease along them.',
  patterns,
  patternPlacards: Object.fromEntries(
    singles.map(({ paint, ...card }, i) => [patterns[i], { ...card, name: patterns[i] }]),
  ),
  width: size,
  height: size,
  paint: (ctx, reducedMotion = false) => renderer(null, ctx, reducedMotion),
}

export const studies = [collection, ...singles]
