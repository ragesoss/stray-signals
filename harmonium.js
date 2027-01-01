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
  let unpitched = 0,
    rate = 0,
    lastStrike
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
    // Keep several phrases on the sheet. Give each returning voice a
    // smaller patch so a run of notes cannot replace a whole composition.
    // Count attacks over the last few seconds, including simultaneous
    // voices. In a fast run, trade neighbours for more time on the page.
    rate = 0.25 + rate * Math.exp(-max(0, t - (lastStrike ?? t)) / 4)
    lastStrike = t
    const share = min(1, 1.2 / rate)
    const limit = 240 + (55 - 8 * (revision?.drift ?? 0) - 240) * mix
    // Ease out of a burst without clearing the whole backlog on the next note.
    while (groups.length >= limit && t - groups[0].t >= 36 * mix && retired.length < 2)
      retired.push(retire())
    while (groups.length && (space.coverage > 0.695 || groups.length >= 240)) retired.push(retire())
    const strength = clamp(amount, 0, 1)
    const count =
      1 + round((bass ? 34 : melody ? (turn ? 17 : 10) : 20) * breadth * (0.6 + 0.4 * strength))
    // Let the first contour run all the way to its natural boundary.
    // Limit the neighbours by their total length as well as their count.
    const goal = mix
      ? min(
          0.8,
          space.coverage +
            (bass ? 0.029 : melody ? 0.014 : 0.01) * (0.6 + 0.4 * strength) * breadth * share,
        )
      : Infinity
    const wanted = 1 + round((count - 1) * (1 - mix + mix * 4 * share))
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

const spread = 1.9
const longest = 3.7
const brushBeat = (beat) => clamp(beat, 0.5, 0.9)

// One tapered outline per stroke. Keep the finished path for when a
// neighbour lifts and the ink underneath needs to be restored.
function section(ctx, pts, a, b) {
  const p = pts[a]
  ctx.moveTo(p.x + p.nx, p.y + p.ny)
  for (let i = a + 1; i <= b; i++) {
    const p = pts[i]
    ctx.lineTo(p.x + p.nx, p.y + p.ny)
  }
  for (let i = b; i >= a; i--) {
    const p = pts[i]
    ctx.lineTo(p.x - p.nx, p.y - p.ny)
  }
}

function drawGroup(ctx, group, t, tile) {
  const { lines, beat } = group
  const elapsed = (t - group.t) / brushBeat(beat)
  const opacity = ctx.globalAlpha ?? 1
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (tile && !(line.tiles & tile)) continue
    const { points, seed } = line
    const delay = (spread * i) / lines.length
    const time = 1.8 + min(1, points.length / 450) * (longest - 1.8)
    const age = (elapsed - delay) / time
    if (age < 0) break
    const end = points.length - 1
    ctx.fillStyle = line.ink
    if (age < 1) ctx.globalAlpha = opacity * min(1, 0.16 + 0.84 * (elapsed - delay))
    if (age >= 1 && typeof Path2D === 'function') {
      if (!line.path) {
        line.path = new Path2D()
        section(line.path, points, 0, end)
      }
      ctx.fill(line.path)
    } else {
      const tip = age >= 1 ? end : 1 + floor(age * max(seed, end - seed))
      ctx.beginPath()
      section(ctx, points, max(0, seed - tip), min(end, seed + tip))
      ctx.fill()
    }
    if (age < 1) ctx.globalAlpha = opacity
  }
}

// Repaint a fixed set of tiles. Erasing a stroke directly would also
// erase the antialiased edge of its neighbour. Always clipping at the
// same whole pixels keeps a seek and a live drawing in agreement.
const grid = 5 // one bit per tile in a 25-bit mask
function tilesFor(group) {
  let tiles = 0
  const cell = (x) => clamp(floor((x * grid) / side), 0, grid - 1)
  for (const line of group.lines) {
    let left = side,
      top = side,
      right = 0,
      bottom = 0
    for (const { x, y } of line.points) {
      left = min(left, x)
      right = max(right, x)
      top = min(top, y)
      bottom = max(bottom, y)
    }
    let mask = 0
    for (let row = cell(top - gap); row <= cell(bottom + gap); row++)
      for (let col = cell(left - gap); col <= cell(right + gap); col++)
        mask |= 1 << (row * grid + col)
    line.tiles = mask
    tiles |= mask
  }
  group.tiles = tiles
  return tiles
}
function cacheInk(layer, settled, added, erased) {
  let touched = erased
  for (const group of added) touched |= tilesFor(group)
  const edge = (n) => round((n * layer.canvas.width) / grid)
  for (let i = 0; touched; i++, touched >>>= 1) {
    if (!(touched & 1)) continue
    const tile = 1 << i
    const col = i % grid,
      row = floor(i / grid)
    const x = edge(col),
      y = edge(row)
    layer.save()
    layer.beginPath()
    layer.rect(x, y, edge(col + 1) - x, edge(row + 1) - y)
    layer.clip()
    layer.scale(layer.canvas.width / side, layer.canvas.width / side)
    if (erased & tile) layer.clearRect(0, 0, side, side)
    for (const group of erased & tile ? settled : added)
      if (group.tiles & tile) drawGroup(layer, group, Infinity, tile)
    layer.restore()
  }
}

// Keep the finished ink on one transparent sheet while lifted groups
// disappear underneath and fresh strokes grow over it.
function inkLayer(ctx) {
  if (!ctx.canvas || !ctx.drawImage) return
  const size = ctx.canvas.width
  const canvas =
    typeof OffscreenCanvas === 'function'
      ? new OffscreenCanvas(size, size)
      : ctx.canvas.ownerDocument?.createElement('canvas')
  if (!canvas) return
  if (canvas.width !== size || canvas.height !== size) canvas.width = canvas.height = size
  return canvas.getContext('2d')
}

export function harmonium(ctx, reduced = false, rewrite) {
  let sheet, music, layer, settled, active, fading, previous
  return ({ t, pulses = [], reset, values = {} }) => {
    let erased = 0
    const start = reset || !sheet
    if (start) {
      if (!rewrite) music = listenHarmonium()
      sheet = plate(rewrite ?? reviser(music.at))
      settled = new Set()
      active = new Set()
      fading = []
      if (layer) layer.clearRect(0, 0, layer.canvas.width, layer.canvas.height)
    }
    if (!start && !pulses.length && (previous === t || (!active.size && !fading.length))) return
    previous = t
    music?.hear(pulses)
    let changed = start || active.size > 0 || fading.length > 0
    for (const event of pulses) {
      const added = sheet.strike(event, values.breadth)
      if (!added) continue
      changed = true
      for (const old of added.retired) {
        active.delete(old)
        if (settled.delete(old) && layer) erased |= old.tiles
        if (!reduced && old.t < event.t) {
          old.lifted = event.t
          old.fade = clamp(old.beat * 7, 2.8, 5)
          if (t < old.lifted + old.fade) fading.push(old)
        }
      }
      active.add(added.group)
    }
    music?.discardPast()
    if (!changed) return

    // Freeze the two tips at the musical instant the group was lifted.
    // A worker may skip that frame or seek here through a whole phrase.
    ctx.fillStyle = paper
    ctx.fillRect(0, 0, side, side)
    if (fading.length) {
      fading = fading.filter((group) => t < group.lifted + group.fade)
      for (const group of fading) {
        const age = (t - group.lifted) / group.fade
        ctx.globalAlpha = 1 - age * age * (3 - 2 * age)
        drawGroup(ctx, group, group.lifted)
      }
      ctx.globalAlpha = 1
    }
    // Only cache a finished prefix. Even across changes in tempo the
    // order of the ink is identical on a direct seek and during playback.
    const finished = []
    for (const group of active) {
      if (!reduced && t - group.t < (spread + longest) * brushBeat(group.beat)) break
      if (!reduced && !settled.size && !layer) layer = inkLayer(ctx)
      settled.add(group)
      active.delete(group)
      if (layer) finished.push(group)
    }
    if (layer) {
      if (finished.length || erased) cacheInk(layer, settled, finished, erased)
      ctx.drawImage(layer.canvas, 0, 0, side, side)
    } else for (const group of settled) drawGroup(ctx, group, Infinity)
    for (const group of active) drawGroup(ctx, group, t)
  }
}
