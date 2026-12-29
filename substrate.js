// Independent implementation of Jared S Tarbell's perpendicular growth idea.
// https://www.jaredstarbell.com/algorithms/substrate/ · No upstream code or assets.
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
].map(packed)
const step = 0.85
const index = (x, y) => floor(x) + width * floor(y)
const inside = (x, y) => x >= 0 && x < width && y >= 0 && y < height
const fract = (v) => v - floor(v)
function random(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}

// Model and painter have separate random streams. Pigment and paint
// frequency must never change which lines can meet.
export function city(paint, reduced = false) {
  const grid = new Uint32Array(width * height)
  let paths, tips, rnd, serial, hue, steps, now, origin, tick, tempo, page, washed

  function clear() {
    grid.fill(0)
    paths = [null]
    tips = []
    serial = {}
    rnd = random(1723 + page * 3917)
    hue = steps = 0
    washed = 0
    if (page === 0) paint.clear()
  }

  function start(x, y, angle, kind, power, budget, parent = 0) {
    const id = paths.length
    const speed = { bass: 265, melody: 214, chord: 163, pluck: 330, drum: 390 }[kind]
    const colour =
      earth[(hue + floor(rnd() * earth.length) + (kind === 'chord' ? 3 : 0)) % earth.length]
    const line = {
      id,
      parent,
      x,
      y,
      angle,
      dx: cos(angle),
      dy: sin(angle),
      length: 0,
      kind,
      power,
      speed: speed * (0.65 + 0.5 * power),
      colour,
      side: rnd() < 0.5 ? -1 : 1,
      budget,
      reach:
        kind === 'bass'
          ? 285
          : kind === 'chord'
            ? 212
            : kind === 'melody'
              ? 174
              : kind === 'pluck'
                ? 87
                : 48,
      phase: rnd() * PI * 2,
      carry: 0,
    }
    paths.push(line)
    tips.push(line)
  }

  // The first axes are independent. Later branches inherit the exact
  // normal of an existing seam, even when its tip is no longer active.
  function seed(kind, degree, power, budget) {
    const x = (0.2 + 0.6 * fract(degree + 0.32 * rnd())) * width
    const y = (0.18 + 0.64 * rnd()) * height
    const angle = -0.95 + degree * 1.78 + (rnd() - 0.5) * 0.26
    start(x, y, angle, kind, power, budget)
    start(x, y, angle + PI, kind, power, budget, paths.length - 1)
  }

  function branch(kind, degree, power, budget) {
    let parent,
      best = 0
    for (let j = 0; j < 12; j++) {
      const line = paths[1 + floor(rnd() * (paths.length - 1))]
      if (!line || line.length < 8) continue
      const score = min(270, line.length) * rnd()
      if (score > best) {
        best = score
        parent = line
      }
    }
    if (!parent) return seed(kind, degree, power, budget)
    const side = rnd() < 0.5 ? 1 : -1
    const count = kind === 'pluck' ? 3 : kind === 'drum' ? 2 : 1
    const center = parent.length * (0.08 + 0.84 * degree)
    for (let j = 0; j < count; j++) {
      const offset = center + (j - (count - 1) / 2) * min(14, parent.length / (count + 1))
      if (offset < 0 || offset > parent.length) continue
      const x = parent.x + offset * parent.dx,
        y = parent.y + offset * parent.dy
      const angle = parent.angle + side * half
      start(x, y, angle, kind, power, budget, parent.id)
      if (kind === 'bass') start(x, y, angle + PI, kind, power, budget, parent.id)
    }
  }

  function attack(p) {
    if (p.name === 'clock') {
      const dt = p.t - tick
      if (dt > 0 && p.beats > 0) tempo = max(0.55, min(1.85, (0.5 * p.beats) / dt))
      tick = p.t
      return
    }
    if (!['bass', 'chord', 'melody', 'pluck', 'drum'].includes(p.name) || !(p.amount > 0)) return
    const id = serial[p.name] || 0
    serial[p.name] = id + 1
    const degree = Number.isFinite(p.pitch) ? fract(p.pitch / 1200) : fract(0.27 + id * 0.382)
    const power = min(1, p.amount)
    const budget = reduced
      ? 0
      : p.name === 'bass'
        ? 3
        : p.name === 'chord'
          ? 2
          : p.name === 'melody'
            ? 1
            : 0
    if (p.name === 'chord') hue = floor(earth.length * degree)
    if (paths.length === 1 || p.name === 'chord' || (p.name === 'bass' && steps < 1800))
      seed(p.name, degree, power, budget)
    else branch(p.name, degree, power, budget)
    if (tips.length > 36) tips.splice(0, tips.length - 36)
  }

  function grow(line, distance) {
    line.carry += distance
    while (line.carry >= step) {
      line.carry -= step
      const length = line.length + step
      const x = line.x + length * line.dx,
        y = line.y + length * line.dy
      if (!inside(x, y)) return false
      const cell = index(x, y)
      const owner = grid[cell]
      if (owner && owner !== line.id && length > 2) return false
      // Mark the intervening cell on a diagonal step. Otherwise two
      // diagonals can cross between pixels without ever touching.
      const prior = index(x - line.dx * step, y - line.dy * step)
      if (Math.abs(cell - prior) > 1 && (cell - prior) % width !== 0) {
        const bridge = index(x, y - line.dy * step)
        if (grid[bridge] && grid[bridge] !== line.id && length > 2) return false
        if (!grid[bridge]) grid[bridge] = line.id
      }
      if (!owner) grid[cell] = line.id
      line.length = length
      steps++
      // Measure open watercolour room perpendicular to the tip.
      const nx = -line.dy * line.side,
        ny = line.dx * line.side
      let reach = 2
      while (reach < line.reach) {
        const a = x + reach * nx,
          b = y + reach * ny
        if (!inside(a, b) || grid[index(a, b)]) break
        reach += step
      }
      paint.mark(line, x, y, nx, ny, reach)
    }
    return true
  }

  function advance() {
    const active = tips
    tips = []
    for (const line of active) {
      if (grow(line, reduced ? width * 2 : (line.speed * tempo) / 60)) tips.push(line)
      else if (line.budget > 0) branch('melody', rnd(), line.power * 0.87, line.budget - 1)
    }
    // Wash over the last districts in thin coats. Keep a faint
    // impression of this sheet when the next one starts to grow.
    const density = max(steps / 95000, paths.length / 9000)
    const coats = floor(60 * max(0, density - 0.7)) + (page ? min(18, floor(steps / 900)) : 0)
    while (washed < coats) {
      paint.wash()
      washed++
    }
    if (density >= 1) {
      page++
      clear()
    }
  }

  return ({ t, reset, resetAt, pulses }) => {
    if (!paths || reset || t < now) {
      now = origin = resetAt ?? t
      tick = undefined
      tempo = 1
      page = 0
      clear()
    }
    // Step up to each onset before introducing its new tips. Dropping
    // display frames cannot change the order in which cracks collide.
    const until = (time) => {
      if (reduced) return
      const target = floor((time - origin) * 60 + 1e-7)
      for (let frame = floor((now - origin) * 60 + 1e-7); frame < target && tips.length; frame++)
        advance()
      now = time
    }
    for (const p of pulses) {
      if (p.t > t) continue
      until(max(now, p.t))
      attack(p)
      if (reduced) advance()
    }
    until(t)
    now = t
    return { steps, active: tips.length, page }
  }
}

// The paper is persistent. Deposit a small antialiased square of ink
// without sending a separate drawing command to Canvas for every grain.
export function substrate(c, reduced = false) {
  const sheet = c.createImageData(width, height)
  const pixels = new Uint32Array(sheet.data.buffer)
  let rnd, pigment, dirty
  function grain(x, y, size, colour, amount) {
    const x1 = min(width, x + size),
      y1 = min(height, y + size)
    for (let v = max(0, floor(y)); v < y1; v++) {
      const intensity = amount * (min(v + 1, y1) - max(v, y))
      for (let u = max(0, floor(x)); u < x1; u++) {
        const index = v * width + u
        const alpha = floor(intensity * (min(u + 1, x1) - max(u, x)))
        pixels[index] = mix(pixels[index], colour, alpha)
      }
    }
  }
  const advance = city(
    {
      clear() {
        rnd = random(271)
        pixels.fill(paper)
        dirty = true
      },
      wash() {
        for (let i = 0; i < pixels.length; i++) pixels[i] = mix(pixels[i], paper, 19)
        dirty = true
      },
      mark(line, x, y, nx, ny, reach) {
        const fan =
          reach * (0.76 + 0.13 * sin(line.phase + line.length / 53) + 0.09 * sin(line.length / 18))
        const grains = min(67, 6 + floor(reach * 0.25))
        const strength = 256 * (0.36 + 0.64 * line.power) * pigment
        for (let i = 0; i < grains; i++) {
          const u = rnd()
          const r = u * u * fan
          grain(
            x + nx * r + rnd() - 0.5,
            y + ny * r + rnd() - 0.5,
            1.6,
            line.colour,
            strength * (0.25 - 0.225 * u),
          )
        }
        const weight = line.kind === 'bass' ? 1.8 : line.kind === 'chord' ? 1.55 : 1.1
        grain(x - weight / 2, y - weight / 2, weight, seam, 166 + 72 * rnd())
        dirty = true
      },
    },
    reduced,
  )
  return (frame) => {
    pigment = max(0, min(1.5, frame.values?.pigment ?? 1))
    advance(frame)
    if (dirty) c.putImageData(sheet, 0, 0)
    dirty = false
  }
}
