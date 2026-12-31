// A fold belongs to a print. Move each print's mirrors first, then trace
// one address through the shared wedge for every ink in the chord.
const { sin, cos, PI, sqrt, min } = Math
const orders = [null, [3, 3], [8, 3], [16, 3], [6, 4], [7, 3], [8, 3]]
const lerp = (a, b, t) => a + (b - a) * t

// The whole set needs one common rotation. A three- or seven-spoke
// print splits each spoke in two before any even neighbours join in.
// Drive both stages by ink share so an interruption can retrace any
// part of the split without keeping a second clock.
const smooth = (x) => x * x * (3 - 2 * x)
export function spokes(inks) {
  const odd = inks.find(({ id, weight }) => weight > 0.5 && orders[id][0] % 2)
  const folds = new Map()
  function add(n, weight) {
    if (weight > 0) folds.set(n, (folds.get(n) ?? 0) + weight)
  }
  let share = 1
  if (odd) {
    const n = orders[odd.id][0]
    // At three quarters both stages meet on 2n alone, with zero slope.
    if (odd.weight >= 0.75) {
      const split = min(1, Math.abs(PI / odd.shape.angle - n) / n)
      const native = (1 - split) * smooth(4 * odd.weight - 3)
      add(n, native)
      add(2 * n, 1 - native)
      return Array.from(folds).flat()
    }
    share = smooth(3 - 4 * odd.weight)
    add(2 * n, 1 - share)
  }
  for (const { id, shape, weight } of inks) {
    const n = orders[id][0]
    if (n % 2) {
      add(2 * n, share * weight)
      continue
    }
    // Keep a quarter-turn among p2, p3 and p6 even as the music
    // opens a fractional wedge. p4 shares a half-turn with them.
    const step = n % 4 === 0 ? 4 : 2
    const order = Math.max(step, PI / shape.angle)
    const lower = step * Math.floor(order / step)
    const fraction = (order - lower) / step
    add(lower, share * weight * (1 - fraction))
    add(lower + step, share * weight * fraction)
  }
  return Array.from(folds).flat()
}

function geometry(id, w, h, zoom) {
  const [n, m] = orders[id]
  const a = cos(PI / m)
  return {
    angle: PI / n,
    centre: id === 1 ? 1 : a / sqrt(a * a - sin(PI / n) ** 2),
    tilt: id === 1 ? -PI / 6 : 0,
    // With zoom locked, keep p3's framing even as a chord brings in
    // p1 or p4, which normally have their own magnifications.
    scale: zoom && id === 1 ? 1 / w : (zoom && id === 4 ? 1 : 1.2) / min(w, h),
    offset: 0,
    dx: 0,
    dy: 0,
    twist: 0,
  }
}

// Different sections of the same performance steer the hinge, inversion
// circle, ink and pole in each print. p3 retains the first Far afield walk.
const parts = [
  null,
  [2, 3, 0, 1],
  [1, 2, 3, 0],
  [0, 1, 2, 3],
  [3, 1, 0, 2],
  [2, 0, 1, 3],
  [1, 3, 2, 0],
]
export function mirrors(id, w, h, { variation: rules, phrases, movingCenter, zoom = true }) {
  const shape = geometry(id, w, h, zoom)
  if (!rules) return { shape }
  const [a, b, c, d] = parts[id].map((j) => rules[j])
  const [n] = orders[id]
  const target = [
    0,
    9 + 5 * a.pitch,
    6 + 3 * a.pitch,
    6 - 2.7 * a.pitch,
    11 + 5 * a.pitch,
    8 - 4 * a.pitch,
    5 + 2 * a.pitch,
  ][id]
  const direction = id % 2 ? 1 : -1
  shape.angle = PI / (n + a.weight * (target - n))
  shape.centre = lerp(shape.centre, 1.35 + 0.27 * b.x, b.weight)
  shape.offset = 0.23 * b.weight * sin(b.tilt)
  if (zoom) shape.scale *= 1 - 0.24 * b.weight * b.reach
  shape.tilt += 0.22 * a.tilt * (phrases ? 1 : a.weight)
  shape.twist = direction * (2 + 2.5 * sin(d.tilt)) * d.weight ** 2
  // The pole is the intersection of the straight mirrors. The circular
  // mirror can still move and bend the outer folds around a fixed pole.
  if (movingCenter) {
    shape.dx = d.weight * 0.42 * d.x
    shape.dy = d.weight * 0.36 * d.y
  }
  const ink = {
    colour: c.weight * d.weight,
    balance: 0.5 + 0.5 * sin(c.tilt + d.pitch),
    harmonic: 3 + 2.6 * c.weight * sin(c.tilt),
    curl: 1.45 * c.weight * c.curl,
    weft: c.weight * (c.pitch + c.reach),
    spread: c.weight,
    phase: d.tilt,
    lean: c.weight * c.x,
    lift: c.weight * c.y,
  }
  return { shape, ink }
}

export function sharedMirror(layers, { turn, force, phase }) {
  if (layers.length === 1) return layers[0].shape
  // The original two-print arc is 0.24*t*(1-t). Sum the contribution
  // of every pair, including during an interrupted chord transition.
  const shape = { ...layers[0].shape }
  let total = layers[0].weight,
    arc = 0
  for (const { shape: next, weight } of layers.slice(1)) {
    arc += total * weight
    total += weight
    for (const key in shape) shape[key] = lerp(shape[key], next[key], weight / total)
  }
  shape.offset += 0.24 * arc
  if (turn) {
    // Sweep the whole sheet along one axis, wind the rim along the
    // other. A melody can tip the balance on another visit to this pair.
    const a = 0.35 * Math.tanh(force[1] + 0.5 * phase[0])
    const sweep = turn.x * cos(a) - turn.y * sin(a)
    const wind = turn.x * sin(a) + turn.y * cos(a)
    shape.tilt += 0.14 * sweep
    shape.twist += 0.25 * wind
    shape.angle *= 1 + 0.08 * wind
    shape.offset += 0.045 * sweep
  }
  return shape
}
