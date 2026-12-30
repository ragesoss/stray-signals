// Experiments in the original drawing algorithms, before rasterization.
// See the artist links, pinned sources and notices in README.md.
import { mix, packed } from '../ink.js'
import { kaleidoblot } from '../studies/kaleidoblot/index.js'
import { entropyScore, renderEntropy, sheetWidth, sheetHeight } from '../entropy.js'
import { harmony } from './prints.js'
import { flowScore, renderFlow, flowWidth, flowHeight } from '../flow.js'
import { harmonium, side } from '../harmonium.js'

const { PI, sin, cos, min, abs, sqrt, atan2 } = Math
const tau = 2 * PI
const lerp = (a, b, u) => a + (b - a) * u
export const sizes = {
  Kaleidoblot: [768, 576],
  Entropy: [sheetWidth, sheetHeight],
  Flow: [flowWidth, flowHeight],
  Harmonium: [side, side],
}

// A hinge, the circle, the two nets in the ink, and the origin. A fractional
// order no longer closes up symmetrically on the opposite side of the page.
function mirrors([a, b, c, d]) {
  const colour = c.weight * d.weight
  return {
    angle: PI / (16 - a.weight * (10 + 2.7 * a.pitch)),
    centre: lerp(0.5 / sqrt(0.25 - sin(PI / 16) ** 2), 1.35 + 0.27 * b.x, b.weight),
    offset: 0.23 * b.weight * sin(b.tilt),
    zoom: 1 - 0.24 * b.weight * b.reach,
    tilt: 0.22 * a.tilt,
    twist: (2 + 2.5 * sin(d.tilt)) * d.weight ** 2,
    colour,
    balance: 0.5 + 0.5 * sin(c.tilt + d.pitch),
    dx: d.weight * 0.42 * d.x,
    dy: d.weight * 0.36 * d.y,
    harmonic: 3 + 2.6 * c.weight * sin(c.tilt),
    curl: 1.45 * c.weight * c.curl,
    weft: c.weight * (c.pitch + c.reach),
  }
}

const cool = ['#031720', '#114f58', '#26aeae', '#fee8bd'].map(packed)
const warm = ['#1a0c27', '#593996', '#f25d83', '#fff3cf'].map(packed)
function dye(r, i) {
  return mix(cool[i], warm[i], Math.round(128 + 128 * sin(r.tilt + r.curl)))
}

// Each part acquires an eddy. Gradually gather the original launches on
// four broken ellipses. The ordinary bass jets meet the new currents too.
function streams(rules) {
  const eddies = rules.map((r, i) => ({
    x: 0.5 + 0.3 * r.x + 0.14 * cos((i * PI) / 2),
    y: 0.5 + 0.3 * r.y + 0.14 * sin((i * PI) / 2),
    ink: dye(r, 2),
    tip: dye(r, 3),
    turn: r.tilt,
    pull: 0.6 * r.curl,
    weight: r.weight,
    spin: (i % 2 ? -1 : 1) * (0.7 + r.reach),
    radius: 0.15 + 0.1 * r.pitch,
  }))
  return {
    steer(grid, cols, rows) {
      for (let i = 0; i < cols * rows; i++) {
        const x = (i % cols) / cols,
          y = Math.floor(i / cols) / rows
        let u = grid[i * 2],
          v = grid[i * 2 + 1]
        for (const e of eddies) {
          const dx = ((x - e.x) * cols) / rows,
            dy = y - e.y
          const d = dx * dx + dy * dy
          const k = (e.weight * 0.17) / (0.18 + d)
          const a = k / sqrt(d + 0.001)
          u = (1 - k) * u - a * (dy * e.spin + dx * e.pull)
          v = (1 - k) * v + a * (dx * e.spin - dy * e.pull)
        }
        grid[i * 2] = u
        grid[i * 2 + 1] = v
      }
    },
    launch(s, i, w, h) {
      const e = eddies[i % 4]
      const a = e.turn + 4.5 * s.phase
      const radius = e.radius * (1 + 0.4 * sin(3 * a + e.turn))
      const gather = e.weight * 0.96
      s.x = lerp(s.x, w * (e.x + radius * cos(a)), gather)
      s.y = lerp(s.y, h * (e.y + radius * sin(a)), gather)
      s.a = mix(s.a, e.ink, Math.round(256 * gather))
      s.b = mix(s.b, e.tip, Math.round(232 * gather))
      s.length *= 1 - 0.45 * gather
      s.width *= 1 - 0.6 * gather
    },
  }
}

// Leave old strokes where they were drawn. A return visits a changed
// field, lifts earlier answers near the same pitch and tries the gaps.
export function reviser(at) {
  return (base, pulse, root) => {
    const rules = at(pulse.t)
    if (!rules) return
    const r = rules[root % 4]
    const a = r.tilt + (tau * root) / 12
    const cx = base.cx + 0.2 * side * r.x * r.weight
    const cy = base.cy + 0.2 * side * r.y * r.weight
    const rate = 8 + 20 * r.reach,
      ca = cos(a),
      sa = sin(a)
    return {
      field: {
        cx,
        cy,
        radius: base.radius * (1 + 0.5 * r.weight * r.pitch),
        angle(x, y) {
          const dx = (x - cx) / side,
            dy = (y - cy) / side
          const u = (ca * dx + sa * dy) * rate,
            v = (ca * dy - sa * dx) * rate
          const winding = atan2(sin(v + r.curl * sin(u)), cos(u + r.pitch * cos(v)))
          const b = base.angle(x, y)
          return b + r.weight * (0.45 * sin(u - v) + 0.5 * sin(winding - 2 * b))
        },
      },
      forget(old, fraction) {
        if (old.root !== root || old.name !== pulse.name || pulse.t - old.t < 1.5) return false
        const d = abs(old.fraction - fraction)
        return r.weight > 0.35 && min(d, 1 - d) < 0.22 * r.weight ** 2
      },
    }
  }
}

// Isolate one or more plates at rest. Only revisions to the melody can
// move them. Paint at native resolution so a saved sheet keeps the grain.
const gutter = 14
function layout(n) {
  const cols = Math.ceil(Math.sqrt(n)),
    rows = Math.ceil(n / cols)
  return { cols, rows, w: sheetWidth + gutter, h: sheetHeight + gutter }
}
export function dimensions({ name, plates }) {
  if (!plates?.length || name !== 'Entropy') return sizes[name]
  const { cols, rows, w, h } = layout(plates.length)
  return [cols * w - gutter, rows * h - gutter]
}
function proofs(ctx, at, plates) {
  const { cols, w, h } = layout(plates.length)
  const stills = plates.map((pattern, i) => {
    const state = entropyScore(true)({ t: 0, reset: true, pulses: [], values: { pattern } })
    const row = Math.floor(i / cols)
    const margin = (Math.max(0, cols * (row + 1) - plates.length) * w) / 2
    return { state, x: margin + (i % cols) * w, y: row * h }
  })
  const paint = renderEntropy()
  const image = ctx.createImageData(sheetWidth, sheetHeight)
  const pixels = new Uint32Array(image.data.buffer)
  let previous
  return (frame) => {
    const rules = at(frame.t)
    if (!frame.reset && rules === previous) return
    previous = rules
    for (const { state, x, y } of stills) {
      state.variation = rules
      paint(state, pixels, true)
      ctx.putImageData(image, x, y)
    }
  }
}

export function drawing(ctx, name, at, reduced = false, chart, plates) {
  if (name === 'Harmonium') return harmonium(ctx, reduced, reviser(at))
  if (name === 'Entropy' && plates?.length) return proofs(ctx, at, plates)
  const kaleido = name === 'Kaleidoblot',
    entropy = name === 'Entropy'
  const pattern = kaleido ? 'p3' : 'Prominence'
  const score = !kaleido && (entropy ? harmony(chart, reduced) : flowScore(reduced))
  const paint = kaleido ? kaleidoblot(ctx, reduced) : (entropy ? renderEntropy : renderFlow)()
  const image = !kaleido && ctx.createImageData(...sizes[name])
  const pixels = image && new Uint32Array(image.data.buffer)
  let previous, rule
  return (frame) => {
    const rules = at(frame.t)
    if (previous !== rules) {
      previous = rules
      rule = rules && !entropy && (kaleido ? mirrors : streams)(rules)
    }
    const picture = { ...frame, values: { pattern, drift: 0.36 } }
    if (kaleido) {
      paint({ ...picture, mirrors: rule })
      return
    }
    const state = score(picture)
    if (entropy) state.variation = rules
    else state.field = rule
    paint(state, pixels, reduced)
    ctx.putImageData(image, 0, 0)
    if (entropy) return state.layers
  }
}
