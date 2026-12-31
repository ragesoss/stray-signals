// Pale Circles, after Igor Spasić. See upstream/ for both Kotlin files and BSD notice.
const { floor, round, min, max, tanh, sin, cos } = Math
const side = 12
const size = floor(800 / side)
const count = 16
const inks = ['#ffc6ac', '#fff6dc', '#ffa194', '#1e1f15', '#ffffff']
const ease = (x) => {
  x = max(0, min(1, x))
  return x * x * (3 - 2 * x)
}

// Freeze one draw of CircleSet.kt. Integer division gives a two-pixel
// diagonal step. The inclusive loop produces seventeen circles per set.
function opening() {
  let seed = 20230815
  const pick = (n) => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return floor((seed / 4294967296) * n)
  }
  const step = floor(size / (2 * count))
  return Array.from({ length: side * side }, (_, i) => ({
    x: (i % side) * size,
    y: floor(i / side) * size,
    rings: Array.from({ length: count + 1 }, (_, j) => ({
      x: size - step * j + pick(10) - 5,
      y: step * j + pick(10) - 5,
      r: 6 + (size / 1.6 / count) * j,
      ink: inks[pick(inks.length)],
      u: j / count,
    })).reverse(),
  }))
}
const sets = opening()

// Stagger successive columns to spread even a one-octave phrase across
// the print. An octave always moves up one place in the same column.
const wrap = (n) => ((n % side) + side) % side
function key(pitch) {
  const note = round(pitch / 100)
  const pc = wrap(note)
  const octave = min(5, max(-6, floor(note / 12)))
  return side * wrap(5 + 5 * pc - octave) + wrap(5 + pc)
}

// Keep each hit target fixed while its circles move through adjacent cells.
const pitches = new Int16Array(sets.length)
for (let p = -7200; p <= 7100; p += 100) pitches[key(p)] = p

export function pitchAt(x, y) {
  x *= 800
  y *= 800
  if (x >= 25 && y >= 25 && x < 775 && y < 775)
    return pitches[side * floor(y / size) + floor(x / size)]
}

const voices = {
  bass: { start: 102, sweep: 0.39, turn: 5.4, decay: 1.7, ink: 0x2446a2 },
  melody: { start: 65, sweep: 0.26, turn: -8.8, decay: 1.25, ink: 0xf33413 },
  chord: { start: 34, sweep: 0.34, turn: -5.9, decay: 1.65, ink: 0x8d49a7 },
  pluck: { start: 41, sweep: 0.16, turn: 14, decay: 0.84, ink: 0x008b7f },
  drum: { start: 84, sweep: 0.12, turn: -18, decay: 0.61, ink: 0xef9a06 },
}
export const voiceInks = Object.freeze(
  Object.fromEntries(
    Object.entries(voices).map(([name, v]) => [name, '#' + v.ink.toString(16).padStart(6, '0')]),
  ),
)

function strike(notes, i, p, start) {
  const voice = voices[p.name]
  const hold = min(8, max(0, p.duration ?? 0)) * 0.76
  const end = start + hold + voice.sweep + voice.decay
  const add = (at, lag, gain) =>
    notes.push({
      i: at,
      voice,
      start: start + lag,
      end: end + lag,
      hold,
      gain: gain * p.amount,
      echo: at !== i,
    })
  add(i, 0, 1)
  // Only the four sets sharing a side answer, each once. Do not wrap
  // across a seam or feed a neighbour's motion back into the source.
  if (i % side) add(i - 1, 0.11, 0.11)
  if (i % side < side - 1) add(i + 1, 0.11, 0.11)
  if (i >= side) add(i - side, 0.11, 0.11)
  if (i + side < sets.length) add(i + side, 0.11, 0.11)
}

function visitSet(mark, x, y, rings, notes, now, reduced) {
  for (const ring of rings) {
    const { u } = ring
    let dx = 0,
      dy = 0,
      swell = 0,
      light = 0
    let red = 0,
      green = 0,
      blue = 0,
      lead = 0,
      pigment = 0
    if (notes) {
      // The small end unwinds first. Each successive circle catches up
      // a little later, leaving a curl that travels out through the set.
      for (const note of notes) {
        const { voice, start, gain, hold } = note
        const age = now - start - (reduced ? 0 : voice.sweep * u)
        if (age <= 0) continue
        const power =
          gain * ease(age / (reduced ? 0.18 : 0.065)) * (1 - ease((age - hold) / voice.decay))
        if (!power) continue
        // Let the new note overtake the tail of an old one. Neighbours
        // carry the motion, with just a hint of its colour.
        const dye =
          power * (note.echo ? 0.12 : 1) * (1 - ease((age - hold * 0.4) / (voice.decay * 0.78)))
        if (voice === voices.melody) lead += dye
        else {
          pigment += dye
          red += dye * (voice.ink >> 16)
          green += dye * ((voice.ink >> 8) & 255)
          blue += dye * (voice.ink & 255)
        }
        light += power
        if (reduced) continue
        const phase = voice.turn * age + u * 1.9
        dx += power * cos(phase)
        dy += power * sin(phase)
        swell += power * (0.55 + 0.64 * sin(phase * 1.55))
      }
    }
    const reach = 28 - 15 * u
    const r = ring.r * (1 + 0.56 * tanh(swell))
    mark(
      x + ring.x + reach * tanh(dx),
      y + ring.y + reach * tanh(dy),
      r,
      0.5 + (reduced ? 0 : 0.62 * tanh(light)),
      ring.ink,
      pigment ? (reduced ? 0.28 : 0.52) * tanh(1.5 * pigment) : 0,
      pigment ? round(red / pigment) : 0,
      pigment ? round(green / pigment) : 0,
      pigment ? round(blue / pigment) : 0,
      lead ? (reduced ? 0.34 : 0.71) * tanh(1.75 * lead) : 0,
    )
  }
}

function drawSet(c, ...args) {
  c.strokeStyle = '#000'
  visitSet(
    (x, y, r, width, ink, opacity, red, green, blue, lead) => {
      c.beginPath()
      c.arc(x, y, r, 0, Math.PI * 2)
      c.fillStyle = ink + '55'
      c.fill()
      if (opacity) {
        c.globalAlpha = opacity
        c.fillStyle = `rgb(${red},${green},${blue})`
        c.fill()
        c.globalAlpha = 1
      }
      // A separate top wash keeps the melody legible even in a unison.
      if (lead) {
        c.globalAlpha = lead
        c.fillStyle = voiceInks.melody
        c.fill()
        c.globalAlpha = 1
      }
      c.lineWidth = width
      c.stroke()
    },
    ...args,
  )
}

// Match the raster scale and subpixel origin of the moving pen. When
// the first note reaches a tile its resting outlines should stay put.
function cache(scale) {
  if (typeof OffscreenCanvas === 'undefined') return
  const tile = Math.ceil(112 * scale)
  const sheet = new OffscreenCanvas(tile * side, tile * side)
  const c = sheet.getContext('2d')
  c.scale(scale, scale)
  const tiles = sets.map(({ x, y, rings }) => {
    const u = (x / size) * tile,
      v = (y / size) * tile
    const left = round((x - 20) * scale) / scale,
      top = round((y - 20) * scale) / scale
    drawSet(c, u / scale + x - left, v / scale + y - top, rings)
    return [u, v, tile, tile, left, top, tile / scale, tile / scale]
  })
  return (ctx, i) => ctx.drawImage(sheet, ...tiles[i])
}

export function circleScore(reduced = false) {
  let last, anchor, position, speed, serial, notes
  return ({ t, reset, resetAt, pulses = [], values }) => {
    const rate = 0.5 + 0.5 * min(1.5, max(0, values?.drift ?? 1))
    if (reset || last == null || t < last) {
      anchor = resetAt ?? t
      position = 0
      speed = rate
      serial = {}
      notes = []
    }
    const now = position + (t - anchor) * speed
    for (const p of pulses) {
      if (p.t > t || !(p.amount > 0) || !Object.hasOwn(voices, p.name)) continue
      let i
      if (Number.isFinite(p.pitch)) i = key(p.pitch)
      else {
        i = serial[p.name] ?? voices[p.name].start
        serial[p.name] = (i + 37) % sets.length
      }
      strike(notes, i, p, position + (p.t - anchor) * speed)
    }
    if (rate !== speed) {
      position = now
      anchor = t
      speed = rate
    }
    last = t
    notes = notes.filter((note) => now < note.end)
    const ringing = new Map()
    for (const note of notes) {
      if (now <= note.start) continue
      if (!ringing.has(note.i)) ringing.set(note.i, [])
      ringing.get(note.i).push(note)
    }
    return { now, ringing, resting: !notes.length, reduced }
  }
}

// Both brushes use the artist's two passes and exactly the same moving
// centres, outlines, mixed pigments and separate melody wash.
export function circles({ now, ringing, reduced }, mark) {
  for (let pass = 0; pass < 2; pass++) {
    for (let i = pass; i < sets.length; i += 2) {
      const { x, y, rings } = sets[i]
      visitSet(mark, x, y, rings, ringing.get(i), now, reduced)
    }
  }
}

function paint(c, reduced = false) {
  const stamp = cache((c.canvas?.width ?? 800) / 800)
  const score = circleScore(reduced)
  let idle = false
  return (frame) => {
    const { now, ringing, resting } = score(frame)
    if (idle && resting && !frame.reset) return
    idle = resting
    c.fillStyle = '#ffffff'
    c.fillRect(0, 0, 800, 800)
    // PaleCircles.kt makes two passes over the row-major matrix.
    for (let pass = 0; pass < 2; pass++) {
      for (let i = pass; i < sets.length; i += 2) {
        const { x, y, rings } = sets[i]
        const active = ringing.get(i)
        if (stamp && !active) stamp(c, i)
        else drawSet(c, x, y, rings, active, now, reduced)
      }
    }
    c.strokeStyle = '#1a1a1a'
    c.lineWidth = 50
    c.strokeRect(0, 0, 800, 800)
  }
}

export const studies = [
  {
    name: 'Pale Circles',
    artist: 'Igor Spasić',
    href: 'https://github.com/igr/gart/blob/main/arts/palecircles/palecircles.png',
    source:
      'https://github.com/igr/gart/blob/5ce5e32c4b71554bc7caf7dec7965dd1b4e0d7b5/arts/palecircles/src/palecircles/PaleCircles.kt',
    code: '132 lines of Kotlin',
    license: 'BSD-2-Clause',
    date: '2023-08-15',
    description:
      'Follow a stack of circles towards its small end. Each centre steps up and to the right, with a little random scatter. Seventeen translucent discs make each stack. Alternate columns cross in front of the others.',
    response:
      'Follow the vermilion melody from stack to stack. Bass is indigo, chords violet, plucks teal and drums amber. Each pitch turns one stack. The four nearest neighbours stir a moment later. An octave moves one row up the same column.',
    width: 800,
    height: 800,
    paint,
  },
]
