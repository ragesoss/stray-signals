// Independent implementation of Jared S Tarbell's perpendicular growth idea.
// https://www.jaredstarbell.com/algorithms/substrate/ · No Tarbell code or assets.
// Stroke timing and open-space scoring adapted from Mode Collapse, stray-signals#1.
import { packed, mix } from './ink.js'

const { PI, sin, cos, floor, min, max } = Math
export const paperWidth = 1280
const height = 1024,
  width = paperWidth,
  half = PI / 2
const paper = packed('#f6f1e5'),
  seam = packed('#38261b')
const earth = [
  '#764221',
  '#b27940',
  '#705340',
  '#b34825',
  '#856d51',
  '#5e3822',
  '#b08d51',
  '#456668',
  '#884221',
  '#514735',
  '#647069',
  '#93412f',
].map(packed)
const fract = (v) => v - floor(v)
function random(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}

const memory = 40,
  bloom = 0.9,
  flash = 0.35
const parts = {
  bass: { both: true, reach: 264, weight: 1.15, light: packed('#d33d13') },
  chord: { both: true, reach: 230, weight: 1, light: packed('#17686c') },
  melody: { reach: 177, weight: 0.97, light: packed('#d04316') },
  pluck: { reach: 75, weight: 0.66, light: packed('#df972c') },
  drum: { reach: 46, weight: 1.22, light: packed('#c42918') },
}

// Intersections are in sheet coordinates. A strike claims its entire segment
// immediately, so a simultaneous reply can branch from it, even in a worker
// that hasn't painted the first strike yet.
function space(lines, x, y, dx, dy, cutoff) {
  let room = min(
    dx === 0 ? Infinity : ((dx > 0 ? width : 0) - x) / dx,
    dy === 0 ? Infinity : ((dy > 0 ? height : 0) - y) / dy,
  )
  for (const line of lines) {
    if (line.born <= cutoff) continue
    const cross = dx * line.dy - dy * line.dx
    if (Math.abs(cross) < 1e-10) continue
    const u = line.x - x,
      v = line.y - y
    const d = (u * line.dy - v * line.dx) / cross
    if (d <= 1e-7 || d >= room) continue
    const at = (u * dy - v * dx) / cross
    if (at >= -line.back && at <= line.run) room = d
  }
  return room
}

// A host may deliver a late attack while a newer line is still blooming.
// Keep both queues ordered by onset, preserving simultaneous hits in order.
function insert(lines, line) {
  let at = lines.length
  while (at && lines[at - 1].born > line.born) at--
  lines.splice(at, 0, line)
}

// The model stores one segment per onset. Only the most recent 40 seconds
// have collision geometry. No tips or unfinished branches survive a rest.
export function city(onStrike) {
  let lines, rnd, serial, hue, count, now
  function forget(t) {
    while (lines.length && t - lines[0].born >= memory - 1e-9) lines.shift()
  }

  function strike(p, pigment) {
    const kind = p.name,
      part = parts[kind],
      power = min(1, p.amount)
    const i = serial[kind] || 0
    serial[kind] = i + 1
    const pitched = Number.isFinite(p.pitch)
    const degree = pitched ? fract(p.pitch / 1200) : fract(0.27 + i * 0.382)
    // Give each of the twelve pitch classes a consistent pigment. Fractional
    // pitch still bends the branch continuously by up to twelve degrees.
    const note = kind === 'melody' && pitched
    const tilt = note ? (degree - 0.5) * 0.42 : 0
    if (kind === 'chord') hue = floor(earth.length * degree)
    const cutoff = p.t - (power > 0.8 ? 7 : memory)
    const lean = -0.95 + degree * 1.78 + (rnd() - 0.5) * 0.26
    const choices = []
    function tryWay(x, y, angle, parent = 0, boundaryOnly = false) {
      const limit = boundaryOnly ? Infinity : cutoff
      const dx = cos(angle),
        dy = sin(angle)
      const run = space(lines, x, y, dx, dy, limit)
      const back = part.both ? space(lines, x, y, -dx, -dy, limit) : 0
      const length = run + back
      if (length < 8) return
      // A long path down an already narrow alley divides little open space.
      const mx = x + ((run - back) * dx) / 2,
        my = y + ((run - back) * dy) / 2
      const halfWidth = min(
        260,
        space(lines, mx, my, -dy, dx, cutoff),
        space(lines, mx, my, dy, -dx, cutoff),
      )
      choices.push({ x, y, dx, dy, angle, parent, run, back, worth: length * halfWidth })
    }
    for (let j = 0; j < 36; j++) {
      if (lines.length && kind !== 'chord') {
        const parent = lines[floor(rnd() * lines.length)]
        const offset = (0.06 + 0.88 * fract(degree + rnd())) * parent.length - parent.back
        tryWay(
          parent.x + offset * parent.dx,
          parent.y + offset * parent.dy,
          parent.angle + (rnd() < 0.5 ? half : -half) + tilt,
          parent.id,
        )
      } else {
        tryWay((0.08 + 0.84 * rnd()) * width, (0.08 + 0.84 * rnd()) * height, lean)
      }
    }
    // If an exceptionally dense burst leaves no viable branch, seed a
    // fresh axis through it. Never drop a note or interrupt a previous cut.
    if (!choices.length) tryWay((0.2 + 0.6 * rnd()) * width, height / 2, lean, 0, true)
    choices.sort((a, b) => b.worth - a.worth)
    const path = choices[floor((1 - power) * choices.length * 0.8)]
    // Limit quiet marks even on a nearly empty sheet. A full-strength cut
    // runs all the way to the boundary or a recent seam.
    const span = path.run + path.back
    const length = min(span, 32 + 1620 * power ** 5)
    const scale = length / span
    const line = {
      ...path,
      run: path.run * scale,
      back: path.back * scale,
      length,
      kind,
      power,
      id: ++count,
      born: p.t,
      pigment,
      seed: floor(rnd() * 4294967296),
      side: rnd() < 0.5 ? -1 : 1,
      colour:
        earth[
          note
            ? Math.round(degree * earth.length) % earth.length
            : (hue + floor(rnd() * 4)) % earth.length
        ],
      weight: part.weight * (0.7 + 1.35 * power ** 3),
    }
    onStrike?.(lines, line)
    insert(lines, line)
  }

  return ({ t, reset, pulses, values }) => {
    if (!lines || reset || t < now) {
      lines = []
      rnd = random(1723)
      serial = {}
      hue = count = 0
      now = undefined
    }
    const pigment = max(0, min(1.5, values?.pigment ?? 1))
    for (const p of pulses) {
      if (!Object.hasOwn(parts, p.name) || !(p.amount > 0) || !(p.t <= t)) continue
      if (now != null && p.t <= now - memory) continue
      forget(p.t)
      strike(p, pigment)
    }
    forget(t)
    now = t
    return lines
  }
}

// Precompute each wash once at the strike, independent of paint frequency.
// Grains are stored in order of deposition, from the seam out into the room
// that was open when it sounded. A later line can cross older pigment.
const clampCell = (v, n) => min(n - 1, max(0, floor(v)))
function wash(lines, line) {
  const { x, y, dx, dy, side, power, length, back, pigment, born } = line
  if (pigment === 0) return new Uint32Array(0)
  const reach = parts[line.kind].reach * (0.4 + 0.6 * power)
  const nx = -dy * side,
    ny = dx * side
  const rnd = random(line.seed),
    phase = rnd() * 2 * PI
  const room = new Float32Array(Math.ceil(length / 4))
  for (let i = 0; i < room.length; i++) {
    const d = 4 * i - back
    room[i] =
      min(reach, space(lines, x + d * dx, y + d * dy, nx, ny, born - memory)) *
      (0.76 + 0.13 * sin(phase + d / 53) + 0.09 * sin(d / 18))
  }
  // A cell index fits in 21 bits. The upper bits hold opacity.
  const grains = new Uint32Array(min(54000, floor(length * reach * 0.43)))
  for (let i = 0; i < grains.length; i++) {
    const spread = 1 - Math.sqrt(1 - (i + 1) / grains.length)
    const d = (rnd() * length - back) * min(1, 0.22 + spread * 2)
    const u = rnd(),
      r = u * u * room[floor((d + back) / 4)] * spread
    const a = clampCell(x + dx * d + nx * r, width),
      b = clampCell(y + dy * d + ny * r, height)
    const alpha = floor(pigment * (0.35 + 0.65 * power) * (84 - 77 * u))
    grains[i] = (alpha << 21) | (a + b * width)
  }
  return grains
}

const progress = (age) => (age >= flash ? 1 : 1 - 0.78 * Math.exp(-age / 0.046))

// Scan perpendicular to the dominant axis for a continuous, antialiased
// seam. The local flash uses the same endpoints as the permanent stroke.
function stroke(pixels, line, fraction, weight, colour, opacity, stamp) {
  const steep = Math.abs(line.dy) > Math.abs(line.dx)
  const [x, y, dx, dy, w, h] = steep
    ? [line.y, line.x, line.dy, line.dx, height, width]
    : [line.x, line.y, line.dx, line.dy, width, height]
  const back = -line.back * fraction,
    front = line.run * fraction
  const first = x + dx * back,
    last = x + dx * front
  const start = max(0, floor(min(first, last) - weight / 2)),
    end = min(w, Math.ceil(max(first, last) + weight / 2))
  const radius = weight / (2 * Math.abs(dx))
  for (let u = start; u < end; u++) {
    const center = y + (dy * (u + 0.5 - x)) / dx
    const bottom = max(0, center - radius),
      top = min(h, center + radius)
    for (let v = floor(bottom); v < top; v++) {
      const k = steep ? u * width + v : v * width + u
      const projection = (u + 0.5 - x) * dx + (v + 0.5 - y) * dy
      let coverage = min(v + 1, top) - max(v, bottom)
      if (projection < back || projection > front) {
        const tip = projection < back ? back : front
        coverage = min(
          1,
          weight / 2 + 0.5 - Math.hypot(u + 0.5 - x - dx * tip, v + 0.5 - y - dy * tip),
        )
        if (coverage <= 0) continue
      }
      const amount = floor(opacity * coverage)
      pixels[k] = mix(pixels[k], colour, amount)
      if (stamp && amount) stamp(k, pixels[k])
    }
  }
}

// Keep the dry drawing in one layer. Only fresh strokes have to be painted
// again while shooting and blooming, even in a dense passage.
export function substrate(c, reduced = false) {
  const sheet = c.createImageData(width, height),
    pixels = new Uint32Array(sheet.data.buffer)
  const dry = new Uint32Array(pixels.length),
    ink = new Uint32Array(pixels.length)
  const born = new Float32Array(pixels.length)
  const wet = []
  let last, origin, coats, blank
  const advance = city((lines, line) => {
    // Freeze watercolour room before any later simultaneous marks arrive.
    insert(wet, { ...line, grains: wash(lines, line) })
  })
  function fade(t) {
    // Stagger the return to paper over four seconds. Each step refreshes
    // a different scattering of cells, independent of the host frame rate.
    const end = floor((t - origin) * 60)
    for (let n = max(coats + 1, end - 240); n <= end; n++) {
      const time = n / 60
      for (let i = (n * 109) % 241; i < ink.length; i += 241) {
        const age = time - born[i]
        if (age > 7)
          dry[i] =
            age >= memory ? paper : mix(ink[i], paper, floor((256 * (age - 7)) / (memory - 7)))
      }
    }
    coats = max(coats, end)
  }
  function lay(line, age, settled) {
    const dest = settled ? dry : pixels
    const stamp = settled
      ? (i, colour) => {
          ink[i] = colour
          born[i] = line.born - origin
        }
      : null
    const spread = settled ? 1 : 1 - (1 - age / bloom) ** 5
    const end = floor(line.grains.length * spread)
    for (let i = 0; i < end; i++) {
      const g = line.grains[i],
        k = g & 0x1fffff
      dest[k] = mix(dest[k], line.colour, g >>> 21)
      if (stamp && g >>> 21) stamp(k, dest[k])
    }
    const extent = settled ? 1 : progress(age)
    stroke(dest, line, extent, line.weight, seam, 256, stamp)
    if (!settled && age < flash) {
      const pulse = (1 - age / flash) ** 3
      stroke(
        dest,
        line,
        extent,
        line.weight + 24 * line.power ** 1.55 * pulse,
        parts[line.kind].light,
        min(256, 490 * pulse),
      )
    }
  }
  return (frame) => {
    const { t } = frame
    if (last == null || frame.reset || t < last) {
      dry.fill(paper)
      ink.fill(paper)
      born.fill(0)
      wet.length = 0
      origin = frame.resetAt ?? t
      coats = 0
      blank = false
    }
    last = t
    const lines = advance(frame)
    if (!lines.length && blank && !wet.length) return
    blank = !lines.length
    while (wet.length && (reduced || t - wet[0].born >= bloom)) {
      const line = wet.shift()
      fade(line.born + (reduced ? 0 : bloom))
      lay(line, 0, true)
    }
    fade(t)
    if (!lines.length) dry.fill(paper)
    pixels.set(dry)
    for (const line of wet) lay(line, t - line.born, false)
    c.putImageData(sheet, 0, 0)
  }
}
