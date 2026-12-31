// An independent interpretation of Jeff Palmer's description of Harmonium.
// https://jpalmer.dev/2022/07/harmonium/ · Stray Signals, BSD-2-Clause.
import { reviser as reviseFields } from './harmonium-fields.js'
import { listenHarmonium } from './harmonium-opening.js'

const { abs, atan2, cos, floor, max, min, PI, round, sin } = Math
export const side = 1280
export const reviser = (at) => reviseFields(at, side)
const tau = 2 * PI
const paper = '#09131c'
const gap = 4.85
const step = 2.1
const margin = 3
const clamp = (v, lo, hi) => min(hi, max(lo, v))
const octave = (cents) => ((cents % 1200) + 1200) % 1200
const fract = (x) => x - floor(x)
const golden = 0.61803398875

// A direction and its reverse represent the same axis. Blend the doubled
// angles of the two fields, then take either of the two perpendicular axes.
// Cache the smooth coefficients, not the streamlines. Each return to a chord
// has to rediscover which of its paths are still clear.
function field(root) {
  const a = (tau * root) / 12
  const cx = 0.5 + 0.19 * cos(a + 0.58)
  const cy = 0.5 + 0.21 * sin(a + 0.58)
  const radius = 0.298 + 0.044 * cos(3 * a + 0.82)
  const n = 112,
    stride = (n + 1) * 2
  const map = new Float32Array(stride * (n + 1))
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      const x = i / n,
        y = j / n,
        u = x - cx,
        v = y - cy
      const d2 = u * u + v * v + 1e-7
      const bend =
        0.31 * sin(9 * y + 4 * x + 2 * a) +
        0.17 * cos(15 * x - 7 * y + a) +
        0.064 * sin(35 * y + 19 * x - a)
      const theta = 2 * (a * 0.5 - 0.41 + bend)
      const weight = 1 / (1 + (d2 / (radius * radius)) ** 3)
      const k = j * stride + i * 2
      map[k] = (1 - weight) * cos(theta) + (weight * (v * v - u * u)) / d2
      map[k + 1] = (1 - weight) * sin(theta) - (weight * 2 * u * v) / d2
    }
  function angle(x, y) {
    const u = (x * n) / side,
      v = (y * n) / side,
      i = floor(u),
      j = floor(v),
      dx = u - i,
      dy = v - j
    const k = j * stride + 2 * i,
      l = k + stride
    const a = (1 - dx) * (1 - dy),
      b = dx * (1 - dy),
      c = (1 - dx) * dy,
      d = dx * dy
    return (
      0.5 *
      atan2(
        a * map[k + 1] + b * map[k + 3] + c * map[l + 1] + d * map[l + 3],
        a * map[k] + b * map[k + 2] + c * map[l] + d * map[l + 2],
      )
    )
  }
  return { cx: cx * side, cy: cy * side, radius: radius * side, angle }
}

// Points live in bins one exclusion radius wide. A retired line can be
// unlinked without rebuilding the index or affecting ink in adjacent bins.
function spacing() {
  const stride = Math.ceil(side / gap) + 2
  const bins = Array(stride * stride)
  const bin = (x, y) => (floor(y / gap) + 1) * stride + floor(x / gap) + 1
  let count = 0
  function clear(x, y, id, index) {
    if (x < margin || y < margin || x >= side - margin || y >= side - margin) return false
    const k = bin(x, y)
    for (let row = k - stride; row <= k + stride; row += stride)
      for (let i = row - 1; i <= row + 1; i++) {
        const list = bins[i]
        if (!list) continue
        for (const p of list) {
          if (id === p.id && abs(p.index - index) <= 3) continue
          const dx = p.x - x,
            dy = p.y - y
          if (dx * dx + dy * dy < gap * gap) return false
        }
      }
    return true
  }
  function add(p) {
    const k = bin(p.x, p.y)
    ;(bins[k] ??= []).push(p)
    count++
    return p
  }
  function remove(points) {
    for (const p of points) {
      const list = bins[bin(p.x, p.y)]
      list.splice(list.indexOf(p), 1)
    }
    count -= points.length
  }
  return {
    clear,
    add,
    remove,
    get coverage() {
      return (count * gap * step) / (side * side)
    },
  }
}

// Walk away from the very same seed in both directions. Compare the local
// tangent with the last step to cross angle wraps without reversing course.
function trace(space, field, x, y, turn, id) {
  if (!space.clear(x, y) || field.margin?.(x, y)) return
  const offset = turn ? PI / 2 : 0
  const t = field.angle(x, y) + offset
  const seed = space.add({ x, y, id, index: 0, dx: cos(t), dy: sin(t) })
  function arm(sign) {
    let p = seed
    const pts = []
    // Each point enters the index immediately, so a loop stops when it
    // reaches its own earlier ink, even on an otherwise blank sheet.
    for (let j = 1; ; j++) {
      const ux = p.dx,
        uy = p.dy
      const mx = p.x + 0.5 * step * sign * ux,
        my = p.y + 0.5 * step * sign * uy
      const angle = field.angle(mx, my) + offset
      let dx = cos(angle),
        dy = sin(angle)
      const dot = dx * ux + dy * uy
      if (abs(dot) < 0.78) break
      if (dot < 0) {
        dx = -dx
        dy = -dy
      }
      const x = p.x + step * sign * dx,
        y = p.y + step * sign * dy
      // The two radial axes lose their orientation at the centre.
      if (
        (x - field.cx) ** 2 + (y - field.cy) ** 2 < gap * gap * 2 ||
        !space.clear(x, y, id, sign * j) ||
        field.margin?.(x, y)
      )
        break
      p = space.add({ x, y, id, index: sign * j, dx, dy })
      pts.push(p)
    }
    return pts
  }
  const right = arm(1),
    left = arm(-1)
  const points = left.reverse().concat(seed, right)
  if (points.length < 10) {
    space.remove(points)
    return
  }
  return { points, seed: left.length }
}

const inks = {
  bass: ['#315968', '#417780', '#68a2a1', '#91bfb3', '#d2d8c4', '#9ebbb9', '#688a93', '#48667b'],
  melody: ['#aa553b', '#df713e', '#f49c50', '#ffd47a', '#ffc677', '#f0884d', '#c56242'],
  pluck: ['#254658', '#356175', '#49798a', '#699598', '#92afa8', '#739aa4', '#477885'],
}
function dress(line, part, group, i, strength, revision) {
  const mix = revision?.amount ?? 0
  const pts = line.points,
    n = pts.length
  const level = part === 'bass' ? 1 : part === 'melody' ? 0.85 : 0.84
  const original =
    gap * 0.46 * level * (0.46 + 0.54 * Math.sqrt(min(1, n / 220))) * (0.82 + 0.18 * strength)
  const weight = original + mix * (gap * (part === 'bass' ? 0.497 : 0.46) - original)
  const inksForPart = inks[part]
  const shade = fract(group * 0.3819 + i * 0.066)
  const tone = 0.5 - 0.49 * cos(tau * shade)
  line.ink = inksForPart[round(tone * (inksForPart.length - 1))]
  line.chunk = revision ? 16 : 6
  if (revision) line.ink = revision.colour(pts[floor(n / 2)], i, line.ink)
  for (let j = 0; j < n; j++) {
    const p = pts[j]
    const r = weight * sin((PI * j) / (n - 1)) ** (0.62 - 0.29 * mix)
    p.nx = -p.dy * r
    p.ny = p.dx * r
  }
}

// Seed a neighbour on either side of a line. Walk a little along the
// contour when the requested position has already been taken.
function beside(line, fraction, distance) {
  const pts = line.points,
    p = pts[round(fraction * (pts.length - 1))]
  return [p.x - p.dy * distance, p.y + p.dx * distance]
}
export function plate(rewrite) {
  const space = spacing(),
    groups = [],
    fields = []
  let root = 0,
    turned = false,
    serial = 0,
    pathId = 0,
    lastBass,
    beat = 0.53,
    tick
  let unpitched = 0
  function retire(index = 0) {
    const [old] = groups.splice(index, 1)
    if (lastBass === old) lastBass = null
    for (const line of old.lines) space.remove(line.points)
    return old
  }
  function strike(pulse, breadth = 1) {
    const { name, t, pitch, amount = 1 } = pulse
    if (name === 'clock') {
      if (tick != null && t > tick) beat = clamp((t - tick) / (pulse.beats || 1), 0.22, 1.1)
      tick = t
      return
    }
    if (!(amount > 0)) return
    if (name === 'chord') {
      root = Number.isFinite(pitch) ? round(octave(pitch) / 100) % 12 : (root + 5) % 12
      return
    }
    if (name === 'drum') {
      turned = true
      return
    }
    if (!Object.hasOwn(inks, name)) return
    const original = (fields[root] ??= field(root))
    const revision = rewrite?.(original, pulse, root)
    const f = revision?.field ?? original
    const turn = turned
    turned = false
    const fraction = Number.isFinite(pitch) ? octave(pitch) / 1200 : fract(++unpitched * golden)
    const bass = name === 'bass',
      melody = name === 'melody'
    const index = serial++
    const retired = []
    const group = { index, root, turn, name, t, lines: [], beat, fraction }
    // Only lift the most recent answer. Erasing every earlier near-unison
    // at once leaves repeated passages almost empty.
    if (revision?.forget) {
      for (let i = groups.length - 1; i >= 0; --i)
        if (revision.forget(groups[i], fraction)) {
          retired.push(retire(i))
          break
        }
    }
    const { lines } = group
    const mix = revision?.amount ?? 0
    // Broad new contours need room before the next field takes over.
    // Ease from the original store of fine strokes to 27 wider groups.
    const limit = 240 + (27 - 15 * (revision?.drift ?? 0) - 240) * mix
    while (groups.length && (space.coverage > 0.695 + mix * 0.09 || groups.length >= limit))
      retired.push(retire())
    const strength = clamp(amount, 0, 1)
    const count =
      1 + round((bass ? 34 : melody ? (turn ? 17 : 10) : 20) * breadth * (0.6 + 0.4 * strength))
    // On short, tightly folded paths allow up to seven times the neighbours.
    // On a sweep across the page stop when this attack has filled its share.
    const goal = mix
      ? min(
          0.8,
          space.coverage + (0.04 + 0.028 * strength + 0.05 * (revision?.drift ?? 0)) * breadth,
        )
      : Infinity
    const wanted = count + round((count - 1) * mix * 6)
    const start = tau * (fraction + 0.11 + root / 12)
    const r = f.radius * (0.59 + 0.19 * sin(tau * fraction))
    const target = [f.cx + cos(start) * r, f.cy + sin(start) * r]
    const anchor = lastBass?.root === root ? lastBass.spine : null
    const recent = groups.at(-1)?.spine
    let minimum = bass ? 132 : melody ? 34 : 59
    function tryLine(x, y, eitherAxis = false) {
      // Favour a station with room for either direction, so a drum can
      // turn the melody at the same point without displacing its pitch.
      if (eitherAxis) {
        const other = trace(space, f, x, y, !turn, ++pathId)
        if (!other) return false
        space.remove(other.points)
        if (other.points.length < minimum) return false
      }
      const line = trace(space, f, x, y, turn, ++pathId)
      if (!line) return false
      if (!lines.length && line.points.length < minimum) {
        space.remove(line.points)
        return false
      }
      dress(line, name, index, lines.length, strength, revision)
      lines.push(line)
      return true
    }
    // A pitched melody searches near a specific station on the bass line.
    // Plucks visit the open side of a recently drawn line before probing gaps.
    const base = melody ? anchor : !bass ? recent : null
    if (base)
      for (let i = 0; i < 75 && !lines.length; i++) {
        // Stay within half a semitone of the requested pitch along the line.
        const u = 0.06 + 0.88 * fraction + 0.009 * sin(i * 4) * floor(i / 17)
        const distance = (i % 2 ? 1 : -1) * gap * (1.16 + floor(i / 2) * (melody ? 1.04 : 1.88))
        tryLine(...beside(base, u, distance), melody)
      }
    if (!lines.length && (bass || melody)) {
      for (let i = 0; i < 42 && !lines.length; i++) {
        const a = tau * golden * i,
          d = gap * i * 0.69
        tryLine(target[0] + cos(a) * d, target[1] + sin(a) * d)
      }
    }
    // A low-discrepancy search has no dependence on wall time or frame count.
    while (!lines.length) {
      for (let i = 0; i < 100 && !lines.length; i++) {
        if (i === 32) minimum = 30
        if (i === 64) minimum = 10
        const k = index * 101 + i + 1
        tryLine(
          side * fract(0.37 + 0.754877666 * k + fraction * 0.31),
          side * fract(0.81 + 0.569840291 * k),
        )
      }
      if (lines.length) break
      if (!groups.length) throw Error('No clear seed on a blank sheet')
      retired.push(retire())
    }
    group.spine = lines[0]
    // Grow outwards in waves. Bias the front towards recent, long lines,
    // then use earlier strokes to fill any pockets between the two sides.
    const attempts = mix ? wanted : wanted * 8
    for (let j = 0; j < attempts && lines.length < wanted && space.coverage < goal; j++) {
      const k = lines.length - 1
      const source = lines[j % 4 === 3 ? floor(fract(j * golden) * lines.length) : k]
      const u = 0.14 + 0.72 * fract(0.39 + j * golden)
      const d = gap * (1.068 + 0.04 * sin(j * 3.2))
      if (!tryLine(...beside(source, u, d))) tryLine(...beside(source, u, -d))
    }
    // When a returning voice clears a broad patch, let the same attack
    // start afresh in other openings before the next note comes along.
    if (mix && lines.length < wanted && space.coverage < 0.76) {
      for (let j = 0; j < wanted * 3 && lines.length < wanted && space.coverage < goal; j++) {
        const k = 989 * index + j
        if (j % 10 === 0)
          tryLine(side * fract(k * 0.754877666), side * fract(k * 0.569840291 + fraction))
        else {
          const u = 0.16 + 0.68 * fract(golden * k)
          tryLine(...beside(lines.at(-1), u, (j % 2 ? 1 : -1) * gap * 1.05))
        }
      }
    }
    if (bass) lastBass = group
    groups.push(group)
    return { group, retired }
  }
  return {
    strike,
    get coverage() {
      return space.coverage
    },
    get count() {
      return groups.length
    },
  }
}

// Ink is opaque. Each small section is filled once as the two tips pass it,
// with a one-step overlap to hide joins. The gaps protect adjacent strokes
// when the oldest group is lifted from the page.
function section(ctx, pts, a, b) {
  const p = pts[a]
  ctx.beginPath()
  ctx.moveTo(p.x + p.nx, p.y + p.ny)
  for (let i = a + 1; i <= b; i++) {
    const p = pts[i]
    ctx.lineTo(p.x + p.nx, p.y + p.ny)
  }
  for (let i = b; i >= a; i--) {
    const p = pts[i]
    ctx.lineTo(p.x - p.nx, p.y - p.ny)
  }
  ctx.fill()
}

function expose(ctx, line, age) {
  const { points, seed, ink } = line
  const end = points.length - 1
  const length = max(seed, end - seed)
  // Fixed seams keep the same antialiasing when a worker misses a frame.
  const chunk = line.chunk,
    target = min(length, chunk + floor((age * length) / chunk) * chunk)
  let old = line.drawn ?? 0
  if (target > old) ctx.fillStyle = ink
  while (old < target) {
    const tip = min(length, old + chunk)
    if (!old) section(ctx, points, max(0, seed - tip), min(end, seed + tip))
    else {
      if (seed > old) section(ctx, points, max(0, seed - tip), seed - old + 1)
      if (end - seed > old) section(ctx, points, seed + old - 1, min(end, seed + tip))
    }
    old = tip
  }
  line.drawn = old
  return old === length
}
export function harmonium(ctx, reduced = false, rewrite) {
  let sheet, active, retained, music
  return ({ t, pulses = [], reset, values = {} }) => {
    if (reset || !sheet) {
      if (!rewrite) music = listenHarmonium()
      sheet = plate(rewrite ?? reviser(music.at))
      active = new Set()
      retained = new Set()
      ctx.fillStyle = paper
      ctx.fillRect(0, 0, side, side)
    }
    music?.hear(pulses)
    let rebuild = false
    for (const event of pulses) {
      const added = sheet.strike(event, values.breadth)
      if (!added) continue
      for (const old of added.retired) {
        active.delete(old)
        retained.delete(old)
        if (old.spine.drawn) rebuild = true
      }
      active.add(added.group)
      retained.add(added.group)
    }
    music?.discardPast()
    // Selective erasure can touch the antialiased fringe of a neighbour.
    // Restore surviving strokes in their original order on those frames.
    if (rebuild) {
      ctx.fillStyle = paper
      ctx.fillRect(0, 0, side, side)
      active = new Set(retained)
      for (const group of active) for (const line of group.lines) line.drawn = 0
    }
    for (const group of active) {
      let complete = true
      const { lines, beat } = group
      const elapsed = t - group.t
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i]
        const delay = (beat * 0.54 * i) / lines.length
        const time = beat * (0.47 + min(1, line.points.length / 450) * 1.32)
        const age = reduced ? 1 : (elapsed - delay) / time
        if (age < 0 || !expose(ctx, line, age)) complete = false
      }
      if (complete) active.delete(group)
    }
  }
}
