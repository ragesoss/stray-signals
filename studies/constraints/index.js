// Canvas port of Akshay Nair's Constraints (MIT, see upstream/LICENSE).
import { pairLabel } from '../../patterns.js'

const { abs, cos, sin, floor, PI, min, max, sqrt } = Math
const tau = 2 * PI
const lerp = (a, b, t) => a + (b - a) * t
const clamp = (x) => min(1, max(0, x))
const fract = (x) => x - floor(x)
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))

const patterns = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8']
const descriptions = [
  'White threads fade to charcoal at both ends. Each step samples simplex noise at fifty times the position, so close neighbours often kink the same way.',
  'Every step turns through 0.06 radians. The arcs nest when a wall sends the pen along its edge. A fork reverses the horizontal component of the heading.',
  'Perlin noise changes the angle a little at every step. Watch the pale paths meet and follow a single vein along the red edge.',
  'A fresh random turn of up to half a radian at every step makes a felt of white and pink. Only the four edges give the paths a common direction.',
  'A broad field of simplex noise guides the pink branches. The same turn persists over many steps, gathering the threads into curls along the walls.',
  'Each step can go straight, turn a right angle or double back. The first slanted grid meets a second one aligned with the walls. Every eleventh branch carries a wider pen.',
  'There are only five turns, from −0.6 to 0.6 radians in steps of 0.3. Every thirteenth branch draws a heavy line through the violet and red tangle.',
  'A pen starts just inside the top edge. It turns roughly sixty degrees at every step, changing direction across the centre line. Little hexagons collect along the seam.',
]
const tree = 'https://git.ediblemonad.dev/art-playground-love/tree/art/constraints'
const pin = '?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f'
const date = '2026-11-12'
const lines = [21, 19, 21, 23, 23, 30, 28, 33]
const patternPlacards = Object.fromEntries(
  patterns.map((name, i) => [
    name,
    {
      description: descriptions[i],
      source: tree + '/' + name + '.fnl' + pin,
      code: lines[i] + ' lines of Fennel',
      date,
    },
  ]),
)

// Same two noise functions as the Stray Signals port of Flow.
// The classic Perlin permutation keeps the large bends at the coordinates
// Nair selected in LÖVE. Both noise functions return values centred on 0.5.
// prettier-ignore
const permutation = new Uint8Array([
  151,160,137,91,90,15,131,13,201,95,96,53,194,233,7,225,
  140,36,103,30,69,142,8,99,37,240,21,10,23,190,6,148,
  247,120,234,75,0,26,197,62,94,252,219,203,117,35,11,32,
  57,177,33,88,237,149,56,87,174,20,125,136,171,168,68,175,
  74,165,71,134,139,48,27,166,77,146,158,231,83,111,229,122,
  60,211,133,230,220,105,92,41,55,46,245,40,244,102,143,54,
  65,25,63,161,1,216,80,73,209,76,132,187,208,89,18,169,
  200,196,135,130,116,188,159,86,164,100,109,198,173,186,3,64,
  52,217,226,250,124,123,5,202,38,147,118,126,255,82,85,212,
  207,206,59,227,47,16,58,17,182,189,28,42,223,183,170,213,
  119,248,152,2,44,154,163,70,221,153,101,155,167,43,172,9,
  129,22,39,253,19,98,108,110,79,113,224,232,178,185,112,104,
  218,246,97,228,251,34,242,193,238,210,144,12,191,179,162,241,
  81,51,145,235,249,14,239,107,49,192,214,31,181,199,106,157,
  184,84,204,176,115,121,50,45,127,4,150,254,138,236,205,93,
  222,114,67,29,24,72,243,141,128,195,78,66,215,61,156,180,
])
function gradient(i, j, x, y) {
  const h = permutation[(i + permutation[j & 255]) & 255] & 7
  const u = h < 4 ? x : y,
    v = h < 4 ? y : x
  return (h & 1 ? -u : u) + (h & 2 ? -2 * v : 2 * v)
}
const fade = (x) => x * x * x * (10 + x * (6 * x - 15))
function perlin(x, y) {
  const i = floor(x),
    j = floor(y)
  x -= i
  y -= j
  const a = lerp(gradient(i, j, x, y), gradient(i + 1, j, x - 1, y), fade(x))
  const b = lerp(gradient(i, j + 1, x, y - 1), gradient(i + 1, j + 1, x - 1, y - 1), fade(x))
  return 0.5 + 0.2535 * lerp(a, b, fade(y))
}
const skew = (sqrt(3) - 1) / 2,
  unskew = (3 - sqrt(3)) / 6
function corner(i, j, x, y) {
  const r = max(0, 0.5 - x * x - y * y)
  return r * r * r * r * gradient(i, j, x, y)
}
function simplex(x, y) {
  const s = (x + y) * skew
  const i = floor(x + s),
    j = floor(y + s)
  x -= i - (i + j) * unskew
  y -= j - (i + j) * unskew
  const u = x > y ? 1 : 0,
    v = 1 - u
  return (
    0.5 +
    22.615325 *
      (corner(i, j, x, y) +
        corner(i + u, j + v, x - u + unskew, y - v + unskew) +
        corner(i + 1, j + 1, x - 1 + 2 * unskew, y - 1 + 2 * unskew))
  )
}

function random(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}

// The sRGB helper in lib/utils/draw.fnl raises all four channels to 2.2.
// p6's paper uses the raw vector. Only p1–p3 pass alpha through the helper.
const rgb = (r, g, b) => [r, g, b].map((v) => 255 * v ** 2.2)
const paper = [
  null,
  rgb(0.34, 0.3, 0.3),
  rgb(0.94, 0.93, 0.82),
  rgb(0.74, 0.33, 0.48),
  rgb(0.22, 0.33, 0.45),
  rgb(0.51, 0.36, 0.56),
  [92, 10, 0],
  rgb(0.2, 0.2, 0.2),
  rgb(0.32, 0.28, 0.18),
]
const inks = [
  null,
  [rgb(1, 1, 1)],
  [rgb(0.44, 0.43, 0.4)],
  [rgb(0.82, 0.7, 0.7)],
  [rgb(1, 1, 1), rgb(1, 0.5, 0.6)],
  [rgb(0.95, 0.44, 0.59)],
  [rgb(0.91, 0.76, 0.47), rgb(0.81, 0.66, 0.37)],
  [rgb(0.51, 0.51, 0.76), rgb(0.76, 0.5, 0.56)],
  [rgb(0.36, 0.61, 0.07), rgb(0.62, 0.68, 0.18), rgb(0.8, 0.62, 0.18), rgb(0.52, 0.48, 0.28)],
]
const colour = (mode, i) =>
  mode === 8 && i % 13 === 0
    ? 2
    : mode === 8 && i % 21 === 0
      ? 3
      : inks[mode].length === 1
        ? 0
        : 1 - (i % 2)
const heavy = (mode, i) => mode >= 6 && i % (mode === 7 ? 13 : 11) === 0
const lengths = [0, 0.005, 0.009, 0.009, 0.009, 0.009, 0.02, 0.009, 0.02]
function turn(mode, x, y, r) {
  switch (mode) {
    case 1:
      return simplex(x * 50, y * 50) - 0.5
    case 2:
      return 0.06
    case 3:
      return perlin(x * 50, y * 50) - 0.5
    case 4:
      return r - 0.5
    case 5:
      return simplex(x * 10, y * 10) - 0.5
    case 6:
      return ((floor(r * 5) - 2) * PI) / 2
    case 7:
      return (floor(r * 5) - 2) * 0.3
    case 8:
      return ((x < 0 ? -1 : 1) * PI) / 3 + (r - 0.5) * 0.1
  }
}

// A branch retains every successful step. Its children inherit the proposed
// angle, before any of the four clockwise wall turns take effect.
function step(b, from, to, mix, r) {
  const { x, y } = b
  const length = lerp(lengths[from], lengths[to], mix)
  const first = turn(from, x, y, r)
  const aim = b.a + (from === to ? first : lerp(first, turn(to, x, y, r), mix))
  let a = aim,
    u = x + length * cos(a),
    v = y + length * sin(a)
  if (v <= -0.25) {
    a = 0
    u = x + length
    v = y
  }
  if (u <= -0.25) {
    a = -PI / 2
    u = x
    v = y - length
  }
  if (v >= 0.25) {
    a = -PI
    u = x - length
    v = y
  }
  if (u >= 0.25) {
    a = PI / 2
    u = x
    v = y + length
  }
  if (abs(u) >= 0.25 || abs(v) >= 0.25) return false
  b.x = u
  b.y = v
  b.a = a
  b.fork = PI - aim
  return true
}

// Keep a bank of early forks in each print. An occasional new shoot can
// retrace one of them even after a long passage has taken the pen elsewhere.
const banks = new Map()
function bank(mode, pixels) {
  if (banks.get(mode)?.pixels === pixels) return banks.get(mode)
  const rand = random([0, 54, 43, 1, 30, 122, 133, 96, 225][mode])
  const points = [{ x: 0, y: mode === 8 ? -0.24 : 0, a: -PI / 3 }]
  const tips = []
  function begin({ x, y, a }) {
    tips.push({ x, y, a, path: [x * size, y * size] })
  }
  begin(points[0])
  for (let i = 0; i < 300 && tips.length < 1850; i++) {
    const n = tips.length
    for (let j = 0; j < n; j++) {
      const tip = tips[j]
      if (!step(tip, mode, mode, 0, rand())) continue
      const { x, y, fork: a } = tip
      tip.path.push(x * size, y * size)
      if (rand() >= 0.96) {
        const child = { x, y, a }
        if (points.length < 420) points.push(child)
        begin(child)
      }
    }
  }
  // Cache the oldest layer of the print. Keep the paths in the middle of
  // their lives, where Nair's triangular opacity profile puts the most ink.
  const plate = new OffscreenCanvas(pixels, pixels)
  const ctx = plate.getContext('2d', { willReadFrequently: true })
  if (pixels !== size / 2) ctx.scale((2 * pixels) / size, (2 * pixels) / size)
  ctx.translate(size / 4, size / 4)
  const colours = inks[mode].map((ink) => css(ink, ink, 0))
  ctx.globalAlpha = [0.0, 0.45, 0.8, 0.68, 0.84, 0.7, 0.49, 0.84, 0.48][mode]
  for (let i = 0; i < tips.length; i++) {
    const p = tips[i].path
    if (p.length <= 20) continue
    const k = 2 * floor(p.length * 0.075)
    ctx.lineWidth = heavy(mode, i + 1)
      ? 1.8
      : [0.0, 0.65, 1.12, 0.83, 1.05, 0.87, 0.5, 1.1, 0.42][mode]
    ctx.strokeStyle = colours[colour(mode, i + 1)]
    ctx.beginPath()
    ctx.moveTo(p[k], p[k + 1])
    for (let j = k + 2; j < p.length - k; j += 2) ctx.lineTo(p[j], p[j + 1])
    ctx.stroke()
  }
  const result = { points, plate, pixels }
  banks.set(mode, result)
  return result
}

const size = 1152
const liveLimit = 220
const voiceLimit = 195
const period = 22
function garden(mode, pixels) {
  let serial = 0,
    tilt = 0,
    onset = 0
  const rand = random(91)
  let tips = []
  function start(x, y, a, weight = 0, steps = 36 + floor(rand() * 30), speed = 1) {
    const path = new Float32Array(2 * (steps + 1))
    path[0] = x * size
    path[1] = y * size
    tips.push({ x, y, a, path, weight, steps, speed, age: 0, n: 0, id: ++serial })
  }
  function seed(id) {
    const { points } = bank(id, pixels)
    const { x, y, a } = points[floor(rand() * points.length)]
    start(x, y, a)
  }
  for (let i = 0; i < liveLimit; i++) seed(mode)

  function tick(from, to, mix) {
    let live = tips.reduce((n, b) => n + (!b.weight && b.n < b.steps), 0)
    const n = tips.length
    for (let i = 0; i < n; i++) {
      const b = tips[i]
      b.age++
      if (b.n === b.steps) continue
      for (let j = 0; j < b.speed && b.n < b.steps; j++) {
        if (!step(b, from, to, mix, rand())) {
          b.steps = b.n
          break
        }
        b.n++
        b.path[b.n * 2] = b.x * size
        b.path[b.n * 2 + 1] = b.y * size
        if (rand() >= 0.96 && live < liveLimit) {
          start(b.x, b.y, b.fork + tilt)
          live++
        }
      }
    }
    tips = tips.filter((b) => b.age < b.steps / b.speed + period)
    const target = rand() < mix ? to : from
    if (live < liveLimit || rand() < 0.6) seed(target)
    tilt *= 0.98
  }
  for (let i = 0; i < 76; i++) tick(mode, mode, 0)

  // Choose among the pens still growing. A repeated pitch finds a different
  // parent as the thicket changes, even when nothing else has played.
  function attack({ name, amount, pitch }) {
    const key = Number.isFinite(pitch) ? fract(pitch / 1200) : fract(++onset * 0.382)
    const active = tips.filter((b) => b.n < b.steps)
    const at = (k) => active[floor(fract(k) * active.length)]
    if (!active.length || tips.filter((b) => b.weight).length >= voiceLimit) return
    const root = at(key)
    if (name === 'chord') {
      tilt = (key - 0.5) * 1.6 * amount
      for (let j = 0; j < 3; j++) {
        const b = at(key + j / 3)
        for (let i = -1; i <= 1; i++)
          start(b.x, b.y, PI - b.a + tilt + i * 0.14, amount * 0.55, 32, 2)
      }
    } else if (name === 'melody') {
      for (let i = -1; i <= 1; i++)
        start(root.x, root.y, key * tau + 0.08 * i, amount * (i === 0 ? 1.65 : 0.75), 48, 2)
    } else if (name === 'pluck') {
      for (let i = -3; i <= 3; i++) start(root.x, root.y, root.a + i * 0.46, amount * 0.76, 12, 3)
    } else if (name === 'bass') {
      const edge = (floor(key * 4) * PI) / 2
      for (let i = -5; i <= 5; i++) {
        const d = (fract(key * 4) - 0.5) * 0.32 + i * 0.006
        start(
          d * cos(edge) + 0.245 * sin(edge),
          d * sin(edge) - 0.245 * cos(edge),
          edge + PI / 2 + i * 0.035,
          amount,
          40,
          2,
        )
      }
    } else if (name === 'drum') {
      for (let i = 0; i < 9; i++) {
        const b = at(key + i / 9)
        start(b.x, b.y, b.a + PI / 2, amount, 9, 3)
        b.a -= PI / 2
      }
    }
  }
  return { tick, attack, strokes: () => tips }
}

const css = (a, b, t) => 'rgb(' + a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',') + ')'
const nib = [0, 0.72, 1.03, 1.1, 1.22, 0.83, 0.55, 0.76, 0.47]
function draw(ctx, pixels, branches, from, to, mix, fraction, tint) {
  ctx.fillStyle = css(paper[from], paper[to], mix)
  ctx.fillRect(0, 0, size, size)
  ctx.save()
  ctx.translate(size / 2, size / 2)
  if (from !== to && mix > 0) {
    ctx.globalAlpha = mix * 0.86
    ctx.drawImage(bank(to, pixels).plate, -size / 4, -size / 4, size / 2, size / 2)
  }
  if (from === to || mix < 1) {
    ctx.globalAlpha = (from === to ? 1 : 1 - mix) * 0.86
    ctx.drawImage(bank(from, pixels).plate, -size / 4, -size / 4, size / 2, size / 2)
  }
  ctx.lineJoin = 'round'
  const colours = inks[from].map((a) => inks[to].map((b) => css(a, b, mix)))
  // A little extra contrast lets a player's line show through the print.
  const wet = (mode) =>
    inks[mode].map((ink) => ink.map((v) => (mode === 2 ? v * 0.26 : min(255, v * 1.35 + 16))))
  const accents = wet(from).map((a) => wet(to).map((b) => css(a, b, mix)))
  const width = lerp(nib[from], nib[to], mix)
  const gamma = lerp(from <= 3 ? 2.2 : 1, to <= 3 ? 2.2 : 1, mix)
  for (const b of branches) {
    const { path, n, weight, id } = b
    const age = b.age - 1 + fraction
    const end = min(age * b.speed, n)
    const visibility =
      smooth((end - (weight ? 0 : 6)) / (weight ? 2 : 8)) *
      (1 - smooth((age - b.steps / b.speed) / period))
    if (visibility <= 0) continue
    const thick = lerp(+heavy(from, id), +heavy(to, id), mix)
    ctx.lineWidth = width * (1 + thick * 2) + weight * 3.1
    ctx.strokeStyle = (weight ? accents : colours)[colour(from, id)][colour(to, id)]
    const last = floor(end)
    for (let i = 0; i < end; i += 5) {
      const stop = min(end, i + 5)
      const u = (i + stop) / end - 1
      const taper = (1 - abs(u)) ** gamma
      ctx.globalAlpha = min(1, (taper * 0.84 + min(0.38, weight * 0.4) + tint) * visibility)
      ctx.beginPath()
      ctx.moveTo(path[2 * i], path[2 * i + 1])
      for (let j = i + 1; j <= stop; j++) ctx.lineTo(path[2 * j], path[2 * j + 1])
      if (stop > last) {
        const k = 2 * last
        ctx.lineTo(
          lerp(path[k], path[k + 2], end - last),
          lerp(path[k + 1], path[k + 3], end - last),
        )
      }
      ctx.stroke()
    }
  }
  ctx.restore()
}

const voices = ['bass', 'melody', 'chord', 'pluck', 'drum']
const order = [5, 2, 8, 3, 6, 1, 4, 7]
const index = (name) => patterns.indexOf(name) + 1
function paint(ctx, reduced = false) {
  const pixels = Math.ceil((ctx.canvas?.width ?? size) / 2)
  let bed, last, position, speed, tempo, clock, energy, since, choice, current, list
  let from, to, mix, manual, transitionAt

  function advance(until) {
    if (until <= last) return
    const dt = until - last
    const decay = Math.exp(-dt / 0.72)
    if (!reduced) {
      const beatTime = clock == null ? 0 : max(0, min(until, clock + 2) - last)
      const steps = speed * (dt * 9 + tempo * beatTime * 3) + energy * 8 * (1 - decay)
      // A rule change takes 84 steps. Sampling it by distance keeps forks
      // identical whether a host paints every frame or sends a whole phrase.
      // Bound catch-up work after a long suspension.
      const next = position + min(steps, 360)
      for (let n = floor(position) + 1; n <= next; n++) {
        if (!manual) mix = smooth((n - transitionAt) / 84)
        bed.tick(from, to, mix)
      }
      position = next
      if (!manual) mix = smooth((position - transitionAt) / 84)
    }
    energy *= decay
    last = until
  }

  return ({ t, reset, resetAt, pulses = [], values = {} }, details) => {
    const drift = max(0, min(1.5, values.drift ?? 1))
    const pattern = values.pattern
    const pair = index(pattern?.from) && index(pattern.to) && Number.isFinite(pattern.mix)
    const key = pair
      ? pattern.from + '>' + pattern.to
      : Array.isArray(pattern)
        ? pattern.join(',')
        : pattern
    if (reset || last == null || t < last || choice !== key) {
      choice = key
      manual = !!pair
      list = Array.isArray(pattern)
        ? pattern.map(index).filter(Boolean)
        : index(pattern)
          ? [index(pattern)]
          : order
      if (!list.length) list = order
      current = 0
      from = manual ? index(pattern.from) : list[0]
      to = manual ? index(pattern.to) : from
      bed = garden(manual && pattern.mix >= 0.5 ? to : from, pixels)
      speed = drift
      clock = undefined
      since = last = resetAt ?? t
      transitionAt = mix = position = tempo = energy = 0
    }
    if (manual) mix = clamp(pattern.mix)
    for (const pulse of pulses) {
      if (pulse.t > t) continue
      advance(pulse.t)
      if (pulse.name === 'clock') {
        if (clock != null && pulse.t > clock) tempo = min(4, (pulse.beats ?? 1) / (pulse.t - clock))
        clock = pulse.t
      } else if (voices.includes(pulse.name) && pulse.amount > 0) {
        if (
          !reduced &&
          !manual &&
          list.length > 1 &&
          (from === to || mix === 1) &&
          pulse.t - since >= (pulse.name === 'chord' ? 10 : 14)
        ) {
          from = to
          current = (current + 1) % list.length
          to = list[current]
          transitionAt = position
          since = pulse.t
          mix = 0
        }
        if (!reduced) bed.attack(pulse)
        energy = min(2.3, energy + pulse.amount)
      }
    }
    advance(t)
    speed = drift
    draw(ctx, pixels, bed.strokes(), from, to, mix, fract(position), reduced ? 0.045 * energy : 0)
    return pairLabel(patterns[from - 1], patterns[to - 1], mix, details)
  }
}

export const studies = [
  {
    name: 'Constraints',
    artist: 'Akshay Nair',
    href: 'https://ediblemonad.dev/creative-coding/constraints',
    source: tree + pin,
    code: '314 lines of Fennel',
    license: 'MIT',
    date,
    description:
      'A pen walks inside a square. At each step it has a four percent chance of leaving a second pen with a mirrored heading. Each wall sends the pen clockwise along the edge. Eight different rules for turning between walls make eight prints.',
    response:
      'Bass grows a comb from one wall. Melody gives a branch a new heading and plucks open it into a fan. Chords tilt the mirror for the next forks. Drums send the paths into right-angle turns. Follow a branch through a rest as its oldest ink fades.',
    width: size,
    height: size,
    paint,
    patterns,
    rotation: order.map((i) => patterns[i - 1]),
    patternPlacards,
  },
]
