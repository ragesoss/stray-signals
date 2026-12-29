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

function slotAtEdge(fraction) {
  return min(n - 1, max(0, floor((fraction * 1024 - margin) / wide)))
}

export function pitchAtEdge(fraction) {
  return keys[slotAtEdge(fraction)]
}

// Capture every string between two pointer samples, in the order played.
export function strum(from, to) {
  const end = slotAtEdge(to)
  if (from == null) return [keys[end]]
  const start = slotAtEdge(from),
    step = Math.sign(end - start)
  return Array.from({ length: Math.abs(end - start) }, (_, i) => keys[start + (i + 1) * step])
}

// The low voices carry broad, slowly turning lobes. A pluck gives a
// sharper attack, with a second, faster ripple separating from it.
const voices = {
  bass: { direction: 'up', length: 1.18, first: 3, phaseStep: 0.72, turn: 3.9, partial: 0.12 },
  melody: { direction: 'down', length: 1, first: 25, phaseStep: 1.17, turn: 5.6, partial: 0.42 },
  chord: { direction: 'down', length: 1.1, first: 14, phaseStep: 0.94, turn: 4.6, partial: 0.32 },
  pluck: { direction: 'up', length: 0.74, first: 46, phaseStep: 1.65, turn: 7.4, partial: 0.68 },
  drum: { direction: 'down', length: 0.64, first: 39, phaseStep: 1.1, turn: 8.2, partial: 0.25 },
}
const lead = 170
const rowHeight = span / (passes + 0.35)
const column = (i) => margin + (i + 0.5) * wide
const turns = passes + 2
const distance = span + lead

// Each pass of the comb supplies a target displacement from the sorted
// thread. The front has two extra turns so it can enter from a straight edge.
// Recompute all the bends from the distance travelled, including between
// events. The two oscillations advance at different rates and lose energy
// at different rates, so the folds separate and change shape as they go.
function evolve(p) {
  const { voice, amount, i, travel, sustain, phase, tempo, bends } = p
  const age = travel / distance
  const weight = amount ** 2 * bell((age - 1) / 0.29)
  const free = 1 - weight
  const spread = ease(age / 1.35)
  const frequency = voice.phaseStep * (1 + 0.36 * (amount - 0.7) - 0.38 * sustain)
  const swing = age * voice.turn * tempo
  const overtone = voice.partial * amount * (1 - 0.52 * spread)
  const reach = (20 + 11 * amount) * (0.94 - 0.35 * spread)
  const sign = i < n / 2 ? 1 : -1
  let at = 0,
    y = 0
  for (let j = 0; j < turns; j++) {
    const bend = bends[j]
    const row = j - 1
    const slot = j === 0 ? (i % 28 < 14 ? 14 : -14) : opening[row * n + i] - i
    const angle = frequency * j
    const main = Math.cos(angle - swing + phase)
    const fine = sin(1.82 * angle - 2.49 * swing + phase * 0.5)
    const envelope = exp(-j * (0.19 - 0.075 * spread - 0.12 * sustain)) * ease((turns - j - 1) / 4)
    const displacement =
      (sign * reach * envelope * (main + overtone * fine)) / (1 + 0.38 * overtone)
    // Reflect at the sides of the cloth. A thread close to either edge
    // still has the whole width of the sheet in which to answer a note.
    const x = i + displacement
    const reflected = x < 0 ? -x : x > n - 1 ? 2 * (n - 1) - x : x
    const to = amount * (slot * (weight + 0.16 * free) + (reflected - i) * 0.84 * free)
    const start = j === 0 ? 0 : j === 1 ? 92 : lead + (row - 0.65) * rowHeight
    const end = j === 0 ? 66 : lead + row * rowHeight
    const stretch =
      0.39 * (spread - 0.5) * (1 - j / 7) + 0.22 * sin(angle * 0.8 - swing * 0.71 + phase)
    const height = (end - y) * (1 + free * stretch)
    const gap = (start - y) / (end - y)
    bend.start = j === 0 ? 0 : bends[j - 1].end + height * gap * (1 + free * 0.5 * fine)
    bend.end = (j === 0 ? 0 : bends[j - 1].end) + height
    bend.from = at
    bend.to = to
    at = to
    y = end
  }
  // Spread the folds within a packet of fixed length. Its tail can never
  // reverse across the edge and reappear after the note has been retired.
  const scale = p.length / (bends.at(-1).end + 0.35 * rowHeight)
  for (const bend of bends) {
    bend.start *= scale
    bend.end *= scale
  }
}

// At full strength and one sheet of travel past the leading turns, every
// displacement and handle reaches its comb position. The front keeps moving.
function single(c, i, p) {
  const a = p.sign > 0 ? margin : margin + span
  const b = 1024 - a
  let x = column(i),
    begun = false
  for (const bend of p.bends) {
    if (bend.from === bend.to) continue
    const start = p.travel - bend.start
    if (start <= 0) break
    const end = p.travel - bend.end
    const next = column(i + bend.to)
    if (end < span - 1e-8) {
      if (!begun) {
        c.moveTo(x, b)
        begun = true
      }
      const mid = a + p.sign * (start + end) * 0.5
      c.lineTo(x, a + p.sign * start)
      c.bezierCurveTo(x, mid, next, mid, next, a + p.sign * end)
    }
    x = next
  }
  if (!begun) c.moveTo(x, b)
  c.lineTo(x, a)
}

// To superpose packets, evaluate their curves at common heights. Every
// cubic has its handles halfway down. Invert its height once on a unit grid.
const curve = Float64Array.from({ length: 513 }, (_, j) => {
  const y = j / 512
  let u = y
  for (let k = 0; k < 4; k++) u -= (u * (1.5 - 1.5 * u + u * u) - y) / (1.5 - 3 * u + 3 * u * u)
  return ease(u)
})

function combine(c, i, notes, offsets) {
  const [left, right] = offsets
  left.fill(0)
  right.fill(0)
  for (const p of notes) {
    let index = 0
    for (let j = max(0, Math.ceil(span - p.travel)); j <= span; j++) {
      const s = p.travel - span + j
      while (index < turns && s >= p.bends[index].end) index++
      if (index === turns) break
      const bend = p.bends[index]
      const f = max(0, (s - bend.start) / (bend.end - bend.start)) * 512
      const k = min(511, floor(f))
      const u = curve[k] + (f - k) * (curve[k + 1] - curve[k])
      const d = bend.from * (1 - u) + bend.to * u
      const y = p.sign > 0 ? span - j : j
      // Opposing bends cancel. Reinforcing bends share the space left.
      if (d > 0) right[y] += d * (1 - right[y] / (n - 1 - i))
      if (d < 0) left[y] -= d * (1 - left[y] / i)
    }
  }
  let prev,
    lastY = 0
  for (let y = 0; y <= span; y++) {
    const x = column(i + right[y] - left[y])
    if (!y) c.moveTo(x, margin)
    else if (x !== prev || y === span) {
      if (y > lastY + 1) c.lineTo(prev, margin + y - 1)
      c.lineTo(x, margin + y)
      lastY = y
    }
    prev = x
  }
}

const colours = inks.map((rgb) => 'rgb(' + rgb.join(',') + ')')
function paintWaves(c, reduced = false) {
  const offsets = [new Float64Array(span + 1), new Float64Array(span + 1)]
  let last, anchor, position, speed, packets, serial, resting, beat, tick, previous
  return ({ t, reset, resetAt, pulses = [], values }) => {
    const rate = 420 + 200 * min(1.5, max(0, values?.drift ?? 1))
    if (reset || last == null || t < last) {
      anchor = resetAt ?? t
      position = 0
      speed = rate
      resting = false
      tick = undefined
      beat = 0.5
      previous = new Array(n)
      packets = []
      serial = {}
    }
    const now = position + (t - anchor) * speed
    for (const p of pulses) {
      if (p.t > t) continue
      if (p.name === 'clock') {
        if (tick != null && p.t > tick) beat = max(0.25, min(1, (p.t - tick) / (p.beats || 1)))
        tick = p.t
        continue
      }
      if (!(p.amount > 0) || !Object.hasOwn(voices, p.name)) continue
      const voice = voices[p.name]
      const i = Number.isFinite(p.pitch) ? threadOf(p.pitch) : (serial[p.name] ?? voice.first)
      if (!Number.isFinite(p.pitch)) serial[p.name] = (i + 13) % n
      const direction =
        p.direction === 'up' || p.direction === 'down' ? p.direction : voice.direction
      // A close repeat takes up the phase of the preceding strike.
      const lastHit = previous[i]
      const gap = lastHit ? (p.t - lastHit.t) / beat : Infinity
      const echo = gap > 0 && gap < 3 ? 1.6 * (1 - ease(gap / 3)) * sin(2.5 * gap) : 0
      const phase = gap === 0 ? lastHit.phase : 0.47 * sin(i * 0.38) + echo
      previous[i] = { t: p.t, phase }
      const sustain = Number.isFinite(p.duration) ? 0.32 * tanh(p.duration / beat - 1) : 0
      packets.push({
        i,
        t: p.t,
        start: position + (p.t - anchor) * speed,
        sign: direction === 'up' ? -1 : 1,
        voice,
        phase,
        tempo: Math.sqrt(0.5 / beat),
        sustain,
        length: distance * voice.length * (1 + sustain),
        bends: Array.from({ length: turns }, () => ({})),
        amount: min(1, p.amount),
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
      // Seeking and continuous playback can differ by a rounding error at
      // the edge. Use the same crossing decision to a millionth of a pixel.
      p.travel = round((now - p.start) * 1e6) / 1e6
      if (reduced ? t - p.t > 1.5 : p.travel >= span + p.length) return false
      if (!reduced) evolve(p)
      if (!ringing.has(p.i)) ringing.set(p.i, [])
      ringing.get(p.i).push(p)
      return true
    })
    if (resting && !packets.length) return
    resting = !packets.length

    c.fillStyle = ground
    c.fillRect(0, 0, 1024, 1024)
    c.save()
    c.beginPath()
    c.rect(margin, margin, span, span)
    c.clip()
    c.lineJoin = 'round'
    function stroke(i, notes) {
      c.beginPath()
      let colour = colours[i]
      if (!notes || reduced) {
        c.moveTo(column(i), margin)
        c.lineTo(column(i), margin + span)
        if (notes) {
          const ink = notes.reduce((sum, p) => {
            const age = t - p.t
            return sum + p.amount * ease(age / 0.15) * (1 - ease(age / 1.5))
          }, 0)
          colour =
            'rgb(' + inks[i].map((v) => round(v + (255 - v) * 0.3 * tanh(ink))).join(',') + ')'
        }
      } else if (notes.length === 1) single(c, i, notes[0])
      else combine(c, i, notes, offsets)
      c.lineWidth = wide
      c.strokeStyle = ground
      c.stroke()
      c.lineWidth = wide * 0.72
      c.strokeStyle = colour
      c.stroke()
    }
    // A moving thread crosses in front of the resting warp. Between two
    // moving threads, keep the original warm-over-cool order.
    for (let i = 0; i < n; i++) if (!ringing.has(i)) stroke(i)
    for (let i = 0; i < n; i++) if (ringing.has(i)) stroke(i, ringing.get(i))
    c.restore()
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
    description:
      'At rest, 56 threads hang straight in colour order. Two oscillations move at different rates inside each wave. Where they coincide, a wide bend can split into smaller folds. The sideways moves of a comb sort guide the curves. At full strength the waves can line up to form Igor Spasić’s print.',
    response:
      'Each pitch bends one thread. Try the same pitch as a held bass and a short pluck. The bass rolls upwards in broad folds. The pluck sends a tighter ripple after the first bend. Strength changes the reach, and a quick repeat catches a different part of the swing.',
    paint: paintWaves,
  },
]
