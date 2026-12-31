// A fold belongs to a print. Move each print's mirrors first, then trace
// one address through the shared wedge for every ink in the chord.
const { sin, cos, PI, sqrt, min } = Math
const orders = [null, [3, 3], [8, 3], [16, 3], [6, 4], [7, 3], [8, 3]]
const lerp = (a, b, t) => a + (b - a) * t

// Fold the incident ray independently for each ink before sharing
// the circular mirror. Each print can then open on all its spokes
// at once, even when its neighbour has a different number of them.
export function spokes(inks) {
  if (inks.length === 1) return
  const folds = []
  for (const { shape, weight } of inks) {
    // An evolved print can fall between whole orders. Give both
    // neighbours a share so the angular pattern always closes.
    const order = PI / shape.angle
    const n = Math.floor(order)
    const fraction = order - n
    folds.push(n, (1 - fraction) * weight, fraction * weight)
  }
  return folds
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
  // A solo print with an off-axis circle can invert before reaching
  // the first wedge. Ease its own folded address back in on approach,
  // keeping the entire middle of the change on the distributed folds.
  const solo = layers.find((l) => l.weight > 0.6)
  if (solo) {
    const t = (solo.weight - 0.6) / 0.4
    shape.solo = t * t * (3 - 2 * t)
    shape.soloAngle = solo.shape.angle
    shape.soloCentre = solo.shape.centre
    shape.soloOffset = solo.shape.offset
  }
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
