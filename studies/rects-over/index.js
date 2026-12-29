// Rects Over, after Igor Spasić. See upstream/ for RectsOver.kt and its BSD licence.
const { abs, floor, round, trunc, min, max, hypot, tanh, cos, sin } = Math
const palette = [
  '#283c55',
  '#355070',
  '#6d597a',
  '#915f78',
  '#b56576',
  '#e56b6f',
  '#e77c76',
  '#e88c7d',
  '#eaac8b',
  '#eebba0',
]
const ease = (x) => {
  x = min(1, max(0, x))
  return x * x * (3 - 2 * x)
}

function shape(points) {
  let left = Infinity,
    top = Infinity,
    right = -Infinity,
    bottom = -Infinity
  for (const p of points) {
    left = min(left, p.x)
    right = max(right, p.x)
    top = min(top, p.y)
    bottom = max(bottom, p.y)
  }
  return { points, left, top, right, bottom }
}

// Sutherland–Hodgman. Both paths wind clockwise in screen coordinates.
// Retain the part of the first polygon inside each edge of the second.
export function intersect(subject, clip) {
  let points = subject
  let a = clip[clip.length - 1]
  for (const b of clip) {
    const dx = b.x - a.x,
      dy = b.y - a.y
    let p = points[points.length - 1]
    let side = dx * (p.y - a.y) - dy * (p.x - a.x)
    const inside = []
    for (const q of points) {
      const next = dx * (q.y - a.y) - dy * (q.x - a.x)
      const startsInside = side >= 0
      const endsInside = next >= 0
      if (startsInside !== endsInside) {
        const t = side / (side - next)
        // An entry comes from the new clip edge. An exit preserves
        // the ownership of the edge already on the polygon.
        inside.push({
          x: p.x + t * (q.x - p.x),
          y: p.y + t * (q.y - p.y),
          seam: !startsInside || q.seam,
        })
      }
      if (endsInside) inside.push(q)
      p = q
      side = next
    }
    if (inside.length < 3) return
    points = inside
    a = b
  }
  return shape(points)
}

function overlap(a, b) {
  if (
    min(a.right, b.right) - max(a.left, b.left) <= 10 ||
    min(a.bottom, b.bottom) - max(a.top, b.top) <= 10
  )
    return
  return intersect(a.points, b.points)
}

export function opening() {
  let seed = 20240528
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const jitter = () => 40 * random() - 20
  const ink = (x) => {
    // Kotlin integer division truncates towards zero. Palette.safe reflects
    // negative indices and wraps at the peach end of the scale.
    const i = trunc((trunc(x) * palette.length) / 1024) + floor(random() * 5) - 2
    return palette[abs(i) % palette.length]
  }
  const sheets = []
  for (let i = 0; i < 14; i++) {
    for (let j = 0; j < 14; j++) {
      const x = (i * 1024) / 12 + jitter(),
        y = (j * 1024) / 12 + jitter()
      const r = 60 + 90 * random()
      const points = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([u, v]) => ({ x: x + u * r + jitter(), y: y + v * r + jitter() }))
      sheets.push({ x, y, r, ...shape(points) })
    }
  }
  for (let i = sheets.length - 1; i > 0; i--) {
    const j = floor(random() * (i + 1))
    ;[sheets[i], sheets[j]] = [sheets[j], sheets[i]]
  }
  for (const a of sheets) {
    a.ink = ink(a.left)
    // Reserve a colour even for pairs that will first meet during a note.
    a.pairs = sheets.map((b) => ink(overlap(a, b)?.left ?? max(a.left, b.left)))
  }
  return sheets
}

const voices = {
  bass: { first: 0, reach: 480, rise: 0.21, tail: 1.35, sweep: 0.24 },
  melody: { first: 5, reach: 340, rise: 0.14, tail: 1.13, sweep: 0.16 },
  chord: { first: 6, reach: 440, rise: 0.24, tail: 1.56, sweep: 0.3 },
  pluck: { first: 9, reach: 300, rise: 0.09, tail: 0.76, sweep: 0.1 },
  drum: { first: 3, reach: 370, rise: 0.08, tail: 0.52, sweep: 0.09 },
}

function strike(p, pitch, start) {
  const note = round(pitch / 100)
  const key = ((note % 12) + 12) % 12
  const octave = max(-4, min(4, floor(note / 12)))
  const voice = voices[p.name]
  const hold = min(8, max(0, p.duration ?? 0))
  const end = start + voice.rise + hold + voice.tail + voice.sweep
  return {
    voice,
    start,
    hold,
    end,
    amount: p.amount,
    x: 128 + (key % 4) * 256,
    y: 512 + (1 - floor(key / 4)) * 288 - 48 * octave,
  }
}

function move(sheet, i, notes, now, reduced) {
  let slide = 0,
    lift = 0,
    spread = 0,
    tug = 0,
    squeeze = 0,
    light = 0
  for (const { voice, start, hold, amount, x, y } of notes) {
    const d = hypot(x - sheet.x, y - sheet.y) / voice.reach
    const t = now - start - voice.sweep * d
    if (d >= 1 || t <= 0) continue
    const gain =
      amount * ease(1 - d) * ease(t / voice.rise) * (1 - ease((t - voice.rise - hold) / voice.tail))
    if (reduced) light += gain
    else if (voice === voices.bass) slide += gain * (0.75 + 0.25 * cos(4 * t))
    else if (voice === voices.melody) lift += gain * (1 + 0.18 * sin(6 * t))
    else if (voice === voices.chord) spread += gain * (0.9 + 0.15 * sin(3 * t))
    else if (voice === voices.pluck) tug += gain * cos(12 * (t - voice.rise))
    else squeeze += gain * cos(7 * (t - voice.rise))
  }
  if (reduced) return { ...sheet, light: tanh(light) }
  if (!(slide || lift || spread || tug || squeeze)) return sheet
  const sign = i % 2 ? 1 : -1
  const dx = sign * 42 * tanh(slide) - 15 * tanh(tug)
  const dy = -29 * tanh(lift) + 15 * tanh(squeeze)
  const reach = sheet.r * 0.49 - 20
  // Jitter plus any combination of notes stays below half the radius on
  // each axis, so even the smallest sheets keep four convex corners.
  const points = sheet.points.map(({ x, y }, k) => {
    const u = k === 1 || k === 2 ? 1 : -1
    const v = k < 2 ? -1 : 1
    const size = spread - 1.4 * squeeze
    const pull = k === 0 ? 2 * tug : 0
    const rise = k === 1 ? 1.8 * lift : 0
    return {
      x: x + dx + reach * tanh(u * size - v * slide + rise - pull),
      y: y + dy + reach * tanh(v * size - rise - pull),
    }
  })
  return shape(points)
}

function path(c, p) {
  c.beginPath()
  c.moveTo(p.points[0].x, p.points[0].y)
  for (let i = 1; i < p.points.length; i++) c.lineTo(p.points[i].x, p.points[i].y)
  c.closePath()
}

function fill(c, ink, light) {
  c.fillStyle = ink
  c.fill()
  if (light) {
    const alpha = c.globalAlpha
    c.globalAlpha = alpha * light * 0.36
    c.fillStyle = '#faebd7'
    c.fill()
    c.globalAlpha = alpha
  }
}

// Work back through the pile, keeping a coarse map of exposed paper.
// A bit covers 32 by 16 pixels. Only remove cells wholly inside a sheet.
// Bounds expand for strokes and shrink for cover, leaving the edges intact.
function tiles(p) {
  const [a, b, c, d] = p.points
  const mask = (l, r) => {
    const x = max(0, l),
      end = min(32, r)
    return x < end ? (-1 << x) & (-1 >>> (32 - end)) : 0
  }
  return {
    from: max(0, floor((p.top - 3) / 16)),
    to: min(64, Math.ceil((p.bottom + 3) / 16)),
    outer: mask(floor((p.left - 3) / 32), Math.ceil((p.right + 3) / 32)),
    start: max(0, Math.ceil((max(a.y, b.y) + 2) / 16)),
    stop: min(64, floor((min(c.y, d.y) - 2) / 16)),
    inner: mask(Math.ceil((max(a.x, d.x) + 2) / 32), floor((min(b.x, c.x) - 2) / 32)),
  }
}

function visible(rows, p) {
  for (let y = p.from; y < p.to; y++) if (rows[y] & p.outer) return true
  return false
}

function draw(c, sheets, now, notes, reduced) {
  const paths = sheets.map((s, i) => move(s, i, notes, now, reduced))
  const grid = paths.map(tiles)
  const paper = new Int32Array(64).fill(-1)
  const open = new Int32Array(64)
  const layers = []
  for (let i = paths.length - 1; i >= 0; i--) {
    const a = paths[i],
      box = grid[i]
    if (!visible(paper, box)) continue
    open.fill(0)
    for (let y = box.from; y < box.to; y++) open[y] = paper[y] & box.outer
    for (let y = box.start; y < box.stop; y++) paper[y] &= ~box.inner
    // The upper sheet covers the first printing of each intersection.
    // Walk the lower sheets backwards to keep only the exposed overlaps.
    const pairs = []
    for (let j = i - 1; j >= 0; j--) {
      const other = grid[j]
      if (!visible(open, other)) continue
      const b = paths[j]
      const p = overlap(a, b)
      if (!p) continue
      const size = min(p.right - p.left, p.bottom - p.top)
      if (size <= 10) continue
      const alpha = ease((size - 10) / 10)
      pairs.push({ p, ink: sheets[i].pairs[j], light: reduced ? max(a.light, b.light) : 0, alpha })
      if (alpha === 1) for (let y = other.start; y < other.stop; y++) open[y] &= ~other.inner
    }
    layers.push({ a, ink: sheets[i].ink, pairs })
  }
  c.fillStyle = '#faebd7'
  c.fillRect(0, 0, 1024, 1024)
  c.strokeStyle = '#000000'
  c.lineWidth = 3
  c.lineCap = 'round'
  c.lineJoin = 'round'
  for (let i = layers.length - 1; i >= 0; i--) {
    const { a, ink, pairs } = layers[i]
    path(c, a)
    fill(c, ink, a.light)
    for (let j = pairs.length - 1; j >= 0; j--) {
      const b = pairs[j]
      c.globalAlpha = b.alpha
      path(c, b.p)
      fill(c, b.ink, b.light)
      // Draw only the other sheet's edges. Repeated strokes along
      // the top sheet would darken and alias its slanting outline.
      const points = b.p.points
      c.beginPath()
      c.moveTo(points.at(-1).x, points.at(-1).y)
      for (const q of points) {
        if (q.seam) c.lineTo(q.x, q.y)
        else c.moveTo(q.x, q.y)
      }
      c.stroke()
    }
    c.globalAlpha = 1
    path(c, a)
    c.stroke()
  }
  c.lineWidth = 20
  c.strokeStyle = '#2a2727'
  c.lineCap = 'butt'
  c.lineJoin = 'miter'
  c.strokeRect(10, 10, 1004, 1004)
}

let sheets
function paint(c, reduced = false) {
  sheets ??= opening()
  let last, anchor, position, speed, serial, notes, resting
  return ({ t, reset, resetAt, pulses = [], values }) => {
    const rate = 0.5 + 0.5 * min(1.5, max(0, values?.drift ?? 1))
    if (reset || last == null || t < last) {
      anchor = resetAt ?? t
      position = 0
      speed = rate
      serial = {}
      notes = []
      resting = false
    }
    const now = position + (t - anchor) * speed
    for (const p of pulses) {
      if (p.t > t || !(p.amount > 0) || !Object.hasOwn(voices, p.name)) continue
      let pitch = p.pitch
      if (!Number.isFinite(pitch)) {
        const key = serial[p.name] ?? voices[p.name].first
        serial[p.name] = (key + 5) % 12
        pitch = key * 100
      }
      notes.push(strike(p, pitch, position + ((p.t ?? t) - anchor) * speed))
    }
    if (rate !== speed) {
      position = now
      anchor = t
      speed = rate
    }
    last = t
    notes = notes.filter((n) => now < n.end)
    if (resting && !notes.length) return
    resting = !notes.length
    draw(c, sheets, now, notes, reduced)
  }
}

export const studies = [
  {
    name: 'Rects Over',
    artist: 'Igor Spasić',
    href: 'https://github.com/igr/gart/blob/main/arts/rects/rects-over.png',
    source:
      'https://github.com/igr/gart/blob/5ce5e32c4b71554bc7caf7dec7965dd1b4e0d7b5/arts/rects/src/rects/rectover/RectsOver.kt',
    code: '86 lines of Kotlin',
    license: 'BSD-2-Clause',
    date: '2024-05-28',
    description:
      'Trace a black line until it slips under a sheet of blue or peach. Fourteen rows of squares lie in a shuffled pile, their corners askew. Where two sheets meet, the overlap gets its own colour and outline.',
    response:
      'Bass slides neighbouring sheets past each other. Melody lifts their top right corners and plucks tug the top left. Chords spread the corners and drums press them in. Pitch picks the group that moves.',
    width: 1024,
    height: 1024,
    paint,
  },
]
