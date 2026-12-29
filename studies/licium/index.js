// Licium, after Igor Spasić (BSD 2-Clause, see LICENSE and Licium.kt).
// The first row is the seed-2 shuffle, identified by the ink at each end.
const top = [
  39, 49, 20, 10, 1, 17, 15, 48, 51, 38, 35, 5, 47, 43, 45, 23, 19, 4, 54, 31, 52, 50, 37, 33, 7, 3,
  29, 13, 25, 9, 41, 0, 27, 44, 16, 12, 32, 14, 36, 8, 2, 22, 6, 11, 24, 42, 46, 53, 21, 55, 26, 40,
  30, 18, 28, 34,
]
const ground = '#1b2a2e'
const ocellus = [
  0xeef3d5, 0x9cc9b5, 0x30a09b, 0x168c8a, 0xa5ae93, 0xfcc388, 0xffc06a, 0xffb027, 0xff980e,
  0xfe7e30, 0xfc5d61, 0x953f4f,
]
const { min, max, floor, round, fround, sin, exp, tanh } = Math
const n = top.length,
  passes = 13,
  margin = 70,
  span = 1024 - 2 * margin,
  wide = span / n
// Round the palette interpolation to Kotlin Float precision.
const inks = top.map((_, i) => {
  const position = fround(fround(i / (n - 1)) * (ocellus.length - 1))
  const stop = min(ocellus.length - 2, floor(position)),
    f = position - stop
  return [16, 8, 0].map((shift) => {
    const a = (ocellus[stop] >> shift) & 255,
      b = (ocellus[stop + 1] >> shift) & 255
    return floor(fround(fround(a * (1 - f)) + fround(b * f)))
  })
})
const ease = (v) => {
  const x = min(1, max(0, v))
  return x * x * (3 - 2 * x)
}
const bell = (x) => exp(-x * x)

// Record the inverse permutation at each pass, just as in the print.
// A note can trade slots once the comb has passed. Each smaller comb
// works on the result of *all* the trades above it, in performance order.
function comb(ties) {
  const order = top.slice()
  const slots = new Uint8Array((passes + 1) * n)
  let gap = n
  for (let row = 0; row <= passes; row++) {
    for (const tie of ties) {
      if (tie.row !== row) continue
      for (const i of tie.at) {
        const j = i + tie.space
        const thread = order[i]
        order[i] = order[j]
        order[j] = thread
      }
    }
    for (let i = 0; i < n; i++) slots[row * n + order[i]] = i
    if (row === passes) break
    gap = max(1, floor(gap / 1.3))
    // Give even a crowded phrase a straight hem. Collapse any remaining
    // neighbour passes into the last bend, which is empty in the print.
    let changed
    do {
      changed = false
      for (let i = 0; i < n - gap; i++) {
        if (order[i] <= order[i + gap]) continue
        const thread = order[i]
        order[i] = order[i + gap]
        order[i + gap] = thread
        changed = true
      }
    } while (row === passes - 1 && changed)
  }
  return slots
}
const opening = comb([])

function tieFor({ name, pitch, amount, t, duration }) {
  if (name === 'chord') {
    const first = floor(12 * pitch)
    return {
      row: 6,
      at: [first, first + 18, first + 36],
      space: 1 + round(6 * amount),
      end: t + min(5, max(2.8, duration || 0)),
    }
  }
  if (name === 'melody') {
    const i = round(49 * pitch)
    return {
      row: 8,
      at: amount > 0.55 ? [i, i + 1] : [i],
      space: 1 + round(4 * amount),
      end: t + 1.8,
    }
  }
  if (name === 'pluck') {
    return { row: 11, at: [round(52 * pitch)], space: round(1 + 2 * amount), end: t + 0.7 }
  }
}

// A tie coming out changes the sort just as much as one going in. Replay
// both edges in audible time, including those passed during a missed frame.
// Smooth each change of route. Farther rows receive the change later.
function routes(t, hits) {
  const active = [],
    edges = []
  for (const h of hits) {
    if (!h.tie || t - h.tie.end >= 0.5) continue
    if (t - h.t >= 0.5) active.push(h.tie)
    else edges.push({ t: h.t, tie: h.tie })
    if (t >= h.tie.end) edges.push({ t: h.tie.end, tie: h.tie })
  }
  edges.sort((a, b) => a.t - b.t)
  let before = active.length ? comb(active) : opening
  if (!edges.length) return before
  const slots = new Float64Array(before)
  for (const edge of edges) {
    const { tie } = edge
    if (edge.t === tie.end) active.splice(active.indexOf(tie), 1)
    else active.push(tie)
    const after = comb(active)
    // Every transition within a row uses the same easing. Then overlapping
    // trades always give a weighted average of real positions on the page.
    for (let row = tie.row; row < passes; row++) {
      const f = ease((t - edge.t - (row - 6) * 0.02) / 0.36)
      for (let i = row * n; i < (row + 1) * n; i++) slots[i] += f * (after[i] - before[i])
    }
    before = after
  }
  return slots
}

function paint(c, reduced = false) {
  let last, travel, hits, serial, ticks
  return ({ t, reset, resetAt, pulses = [], values }) => {
    if (reset || last == null || t < last) {
      last = resetAt ?? t
      travel = 0
      hits = []
      ticks = []
      serial = {}
    }
    const drift = reduced ? 0 : max(0, min(1.5, values?.drift ?? 1))
    for (const p of pulses) {
      if (p.t > t) continue
      if (p.name === 'clock') {
        if (p.beats > 0) ticks.push(p)
        continue
      }
      if (!(p.amount > 0)) continue
      const count = (serial[p.name] = (serial[p.name] || 0) + 1)
      const pitch = Number.isFinite(p.pitch)
        ? (((p.pitch % 1200) + 1200) % 1200) / 1200
        : (count * 0.382) % 1
      const tie = tieFor({ ...p, pitch })
      hits.push({
        ...p,
        tie,
        pitch,
        end: tie ? tie.end + 0.5 : p.t + (p.name === 'bass' ? 2.6 : 1.1),
      })
    }
    // Absorb each clock increment over one second without snapping on a tick.
    let delta = t - last
    for (const tick of ticks) delta += 0.32 * tick.beats * (ease(t - tick.t) - ease(last - tick.t))
    travel += drift * delta
    last = t
    ticks = ticks.filter((p) => t - p.t < 1)
    hits = hits.filter((h) => t < h.end).sort((a, b) => a.t - b.t)
    const slots = reduced ? opening : routes(t, hits)

    // Vary the distance between combs, keeping both ends pinned. Bass
    // draws the broad turns down. A drum stroke packs them from below.
    const stretch = new Float64Array(passes)
    const ink = new Float64Array(n)
    for (const h of hits) {
      const age = t - h.t
      const power =
        h.amount * ease(age / (h.name === 'bass' ? 0.23 : 0.11)) * (1 - ease(age / (h.end - h.t)))
      if (h.name === 'bass' || h.name === 'drum') {
        const bass = h.name === 'bass'
        const at = bass ? 0.6 + age * 4.5 : 12 - age * 13
        for (let r = 0; r < passes; r++) {
          stretch[r] += power * (bass ? 0.58 : -0.32) * bell((r - at) / (bass ? 1.8 : 1.15))
        }
        for (let i = 0; i < n; i++) {
          ink[i] += power * 0.55 * (bass ? bell(i / 13) : bell((i - 50) / 11))
        }
      } else if (h.tie) {
        // Follow the colours actually taken up by a tooth of the comb.
        const { row, at, space } = h.tie
        for (let i = 0; i < n; i++) {
          const x = slots[row * n + i]
          for (const start of at) ink[i] += power * (bell(x - start) + bell(x - start - space))
        }
      }
    }
    let total = 0.35
    for (let r = 0; r < passes; r++) {
      const wave = 0.23 * ease(travel / 2) * sin(0.64 * r - travel * 0.82)
      stretch[r] = reduced ? 1 : 1 + wave + 0.49 * tanh(stretch[r])
      total += stretch[r]
    }
    const unit = span / total
    c.fillStyle = ground
    c.fillRect(0, 0, 1024, 1024)
    c.lineJoin = 'round'
    for (let i = 0; i < n; i++) {
      let x = margin + (slots[i] + 0.5) * wide,
        y = margin
      c.beginPath()
      c.moveTo(x, y)
      for (let r = 0; r < passes; r++) {
        const h = stretch[r] * unit,
          next = margin + (slots[(r + 1) * n + i] + 0.5) * wide
        if (x !== next) {
          const mid = y + 0.675 * h
          c.lineTo(x, y + 0.35 * h)
          c.bezierCurveTo(x, mid, next, mid, next, y + h)
        }
        x = next
        y += h
      }
      c.lineTo(x, margin + span)
      c.lineWidth = wide
      c.strokeStyle = ground
      c.stroke()
      const light = (reduced ? 0.18 : 0.27) * tanh(ink[i])
      c.lineWidth = wide * 0.72
      c.strokeStyle = 'rgb(' + inks[i].map((v) => round(v + (255 - v) * light)).join(',') + ')'
      c.stroke()
    }
  }
}

// Licium Waves. Pitch class runs across the hem, register within a group.
// Five registers fit for the first eight pitch classes and four for the rest.
function threadOf(pitch) {
  const key = round(pitch / 100) + 24
  const pc = ((key % 12) + 12) % 12
  const octave = min(pc < 8 ? 4 : 3, max(0, floor(key / 12)))
  return 4 * pc + min(pc, 8) + octave
}

const keys = new Int16Array(n)
for (let pitch = -2400; pitch <= 3100; pitch += 100) keys[threadOf(pitch)] = pitch

export function pitchAtEdge(fraction, direction) {
  const slot = min(n - 1, max(0, floor((fraction * 1024 - margin) / wide)))
  return keys[direction === 'down' ? top[slot] : slot]
}

// Keep the exact commands of the still print. Beside them, measure the
// centreline in page units so a crest can take a long horizontal detour.
function measureThread(i) {
  const h = span / (passes + 0.35)
  const x = (row) => margin + (opening[row * n + i] + 0.5) * wide
  const points = [{ x: x(0), y: margin, s: 0 }]
  const commands = []
  function segment(...args) {
    const a = points.at(-1)
    const dx = args.at(-2) - a.x,
      dy = args.at(-1) - a.y
    const cubic = args.length === 6
    const count = Math.ceil(Math.hypot(dx, dy) / (cubic ? 1.6 : 2.4))
    const first = points.length - 1
    for (let j = 1; j <= count; j++) {
      const u = j / count
      const px = a.x + dx * (cubic ? ease(u) : u)
      // Both control points lie halfway down the bend.
      const py = a.y + dy * (cubic ? u * (1.5 - 1.5 * u + u * u) : u)
      const prev = points.at(-1)
      points.push({ x: px, y: py, s: prev.s + Math.hypot(px - prev.x, py - prev.y) })
    }
    commands.push({ first, last: points.length - 1, args })
  }
  let y = margin
  for (let r = 0; r < passes; r++) {
    if (x(r) !== x(r + 1)) {
      segment(x(r), y + 0.35 * h)
      const mid = y + 0.675 * h
      segment(x(r), mid, x(r + 1), mid, x(r + 1), y + h)
    }
    y += h
  }
  segment(x(passes), margin + span)
  const length = points.at(-1).s
  // Take a short chord for the tangent. This keeps a moving strand from
  // folding over itself where the original cubic has a very tight elbow.
  let a = 0,
    b = 0
  for (const p of points) {
    while (points[a].s < p.s - 21) a++
    while (b < points.length - 1 && points[b].s < p.s + 21) b++
    const dx = points[b].x - points[a].x,
      dy = points[b].y - points[a].y
    const scale = ease(min(p.s, length - p.s) / 32) / Math.hypot(dx, dy)
    p.nx = dy * scale
    p.ny = -dx * scale
  }
  return { points, commands, length }
}

const voices = {
  bass: { direction: 'up', wavelength: 199, first: 3 },
  melody: { direction: 'down', wavelength: 161, first: 25 },
  chord: { direction: 'down', wavelength: 181, first: 14 },
  pluck: { direction: 'up', wavelength: 117, first: 46 },
  drum: { direction: 'down', wavelength: 135, first: 39 },
}

// Superpose transverse waves before limiting their displacement. The bright
// leading crest and two darker folds behind it also read on a pale thread.
function vibration(thread, packets) {
  const { points, length } = thread
  const dx = new Float32Array(points.length)
  const ink = new Float32Array(points.length)
  for (const p of packets) {
    const head = p.sign === 1 ? p.travel : length - p.travel
    const width = p.wavelength
    const power = Math.sqrt(p.amount) * (0.53 + 0.47 * ease(p.travel / 56))
    for (let j = 0; j < points.length; j++) {
      const u = ((points[j].s - head) * p.sign) / width
      if (u < -1.9 || u > 0.65) continue
      const wave = power * ease(1 - Math.abs(u) / (u < 0 ? 1.9 : 0.65))
      const phase = Math.cos(2 * Math.PI * u)
      dx[j] += wave * phase
      ink[j] += wave * (0.63 * min(0, phase) + 1.44 * bell(u / 0.32))
    }
  }
  const trace = points.slice()
  const marks = []
  for (let j = 0; j < points.length; j++) {
    if (!dx[j] && !ink[j]) {
      if (ink[j - 1]) marks.push(points[j])
      continue
    }
    const p = points[j]
    const shift = 13 * tanh(dx[j] * 1.16)
    trace[j] = { x: p.x + p.nx * shift, y: p.y + p.ny * shift, tone: tanh(ink[j]) }
    marks.push(trace[j])
  }
  return { trace, marks }
}

function tint(i, level) {
  const target = level > 0 ? [255, 254, 233] : [27, 42, 46]
  return (
    'rgb(' + inks[i].map((v, k) => round(v + (target[k] - v) * Math.abs(level))).join(',') + ')'
  )
}

// Each crest lifts its thread above the weave. Draw nested strokes so
// that the edge keeps the thread's colour even over a warmer crossing.
function crest(c, trace, level, width, colour) {
  let pen = false,
    mark = false
  c.beginPath()
  for (const p of trace) {
    if (!(level > 0 ? p.tone >= level : p.tone <= level)) {
      pen = false
    } else if (pen) {
      c.lineTo(p.x, p.y)
      mark = true
    } else {
      c.moveTo(p.x, p.y)
      pen = true
    }
  }
  if (!mark) return
  c.lineWidth = width
  c.strokeStyle = colour
  c.stroke()
}

function paintWaves(c, reduced = false) {
  const threads = top.map((_, i) => measureThread(i))
  let last, anchor, position, speed, packets, serial, resting
  return ({ t, reset, resetAt, pulses = [], values }) => {
    const rate = 420 + 200 * min(1.5, max(0, values?.drift ?? 1))
    if (reset || last == null || t < last) {
      anchor = resetAt ?? t
      position = 0
      speed = rate
      resting = false
      packets = []
      serial = {}
    }
    const now = position + (t - anchor) * speed
    for (const p of pulses) {
      if (p.t > t || !(p.amount > 0) || !Object.hasOwn(voices, p.name)) continue
      const voice = voices[p.name]
      const i = Number.isFinite(p.pitch) ? threadOf(p.pitch) : (serial[p.name] ?? voice.first)
      if (!Number.isFinite(p.pitch)) serial[p.name] = (i + 13) % n
      const direction =
        p.direction === 'up' || p.direction === 'down' ? p.direction : voice.direction
      packets.push({
        i,
        t: p.t,
        start: position + (p.t - anchor) * speed,
        sign: direction === 'up' ? -1 : 1,
        wavelength: voice.wavelength,
        amount: p.amount,
      })
    }
    if (speed !== rate) {
      position = now
      anchor = t
      speed = rate
    }
    last = t
    const ringing = new Map()
    packets = packets.filter((p) => {
      p.travel = now - p.start
      if (reduced ? t - p.t > 1.5 : p.travel > threads[p.i].length + 1.9 * p.wavelength)
        return false
      if (!ringing.has(p.i)) ringing.set(p.i, [])
      ringing.get(p.i).push(p)
      return true
    })
    if (resting && !packets.length) return
    resting = !packets.length

    c.fillStyle = ground
    c.fillRect(0, 0, 1024, 1024)
    c.lineJoin = 'round'
    const lifted = []
    for (let i = 0; i < n; i++) {
      const notes = ringing.get(i)
      const thread = threads[i]
      const { points, commands } = thread
      const { trace, marks } = !reduced && notes ? vibration(thread, notes) : {}
      c.beginPath()
      c.moveTo(points[0].x, points[0].y)
      for (const { first, last, args } of commands) {
        if (
          trace &&
          notes.some((p) => {
            const head = p.sign === 1 ? p.travel : thread.length - p.travel
            return (
              head + 1.9 * p.wavelength >= points[first].s &&
              head - 1.9 * p.wavelength <= points[last].s
            )
          })
        ) {
          for (let j = first + 1; j <= last; j++) c.lineTo(trace[j].x, trace[j].y)
        } else if (args.length === 6) c.bezierCurveTo(...args)
        else c.lineTo(...args)
      }
      c.lineWidth = wide
      c.strokeStyle = ground
      c.stroke()
      const level =
        reduced && notes
          ? 0.3 *
            tanh(
              notes.reduce((sum, p) => {
                const age = t - p.t
                return sum + p.amount * ease(age / 0.15) * (1 - ease(age / 1.5))
              }, 0),
            )
          : 0
      c.lineWidth = wide * 0.72
      c.strokeStyle = tint(i, level)
      c.stroke()
      if (!trace) continue
      c.lineCap = 'round'
      crest(c, marks, -0.08, wide * 0.65, tint(i, -0.16))
      crest(c, marks, -0.22, wide * 0.58, tint(i, -0.32))
      c.lineCap = 'butt'
      lifted.push({ i, trace: marks })
    }
    c.lineCap = 'round'
    for (const { i, trace } of lifted) {
      crest(c, trace, 0.32, wide * 1.02, ground)
      crest(c, trace, 0.09, wide * 0.73, tint(i, 0.1))
      crest(c, trace, 0.26, wide * 0.73, tint(i, 0.38))
      crest(c, trace, 0.5, wide * 0.73, tint(i, 0.63))
      crest(c, trace, 0.67, wide * 0.73, tint(i, 0.84))
      crest(c, trace, 0.43, wide * 0.33, '#ffffed')
    }
    c.lineCap = 'butt'
  }
}

const licium = {
  name: 'Licium',
  artist: 'Igor Spasić',
  href: 'https://github.com/igr/gart/blob/main/arts/lines/licium.png',
  source:
    'https://github.com/igr/gart/blob/b1d72bb12787bf58975272a1e7d43d32d7f31dc3/arts/lines/src/lines/licium/Licium.kt',
  code: '113 lines of Kotlin',
  license: 'BSD-2-Clause',
  date: '2026-12-09',
  description:
    'Follow a thread from the shuffle at the top to its place in the gradient below. Each row is one pass of a comb sort. The gap between threads compared shrinks until only neighbours trade places.',
  response:
    'Chords tie three knots across the cloth. Melody trades threads by pitch and plucks catch them near the hem. The comb sorts the new order below each knot. Bass pulls the rows apart and drums pack them together.',
  width: 1024,
  height: 1024,
  paint,
}
export const studies = [
  licium,
  {
    ...licium,
    name: 'Licium Waves',
    response:
      'Each pitch belongs to a single thread. A crest runs up from the sorted hem or down from the shuffle, bending around every crossing. Send the same pitch from both ends to watch the waves meet and pass.',
    paint: paintWaves,
  },
]
