// After Akshay Nair's Flow (MIT, upstream/flow/LICENSE). Coordinates and
// accelerations below are in the original 3840 × 2160 plate's units.
import { collectionScore, paintCollection, pairLabel } from './patterns.js'
import { varyFlow } from './flow-prints.js'
import { packed, mix } from './ink.js'

export const patterns = Object.freeze([
  'Turbulence',
  'Journey',
  'Prominence',
  'Spill',
  'Spiral',
  'Windblown',
  'Echoes',
  'Flōra',
])
const cycle = [3, 5, 1, 2, 6, 4, 8, 7]
export const rotation = Object.freeze(cycle.map((id) => patterns[id - 1]))
export function flowScore(reduced = false) {
  const advance = collectionScore(patterns, cycle, reduced)
  return (frame) => {
    if (frame.before) for (const boundary of frame.before) advance(boundary)
    const state = advance(frame)
    if (frame.variation) state.variation = frame.variation
    return state
  }
}
export const flowWidth = 1152,
  flowHeight = 648
const W = 3840,
  H = 2160,
  scale = flowWidth / W
const cols = 192,
  rows = 108
const { floor, ceil, min, max, sin, cos, abs, sqrt, atan2, hypot, PI } = Math
const tau = 2 * PI
const clamp = (x) => max(0, min(1, x))
const lerp = (a, b, f) => a + f * (b - a)
const smooth = (x) => {
  x = clamp(x)
  return x * x * (3 - 2 * x)
}
const fract = (x) => x - floor(x)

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

// p3–p9, flora.fnl. Grid cells start at one. Vector2:atan2 points FROM the
// sample TO its argument. Windblown's sun instead uses the outward vector.
function direction(id, x, y) {
  const u = x / cols,
    v = y / rows,
    dx = 96 - x,
    dy = 54 - y
  switch (id) {
    case 1: {
      const a = atan2(86.4 - y, 38.4 - x) + PI / 2,
        b = atan2(21.6 - y, 153.6 - x) + PI / 2
      const d = hypot(38.4 - x, 86.4 - y) - hypot(153.6 - x, 21.6 - y)
      const h = hypot(dx, dy) - hypot(134.4 - x, 86.4 - y)
      return lerp(lerp(a, b, smooth((d + 70) / 70)), b, smooth((h + 30) / 40))
    }
    case 2:
      return tau * simplex(0.5 * u, 0.5 * v)
    case 3:
      return tau * simplex((x + 2100) / cols, v)
    case 4:
      return atan2(dy, dx) + atan2(dy + sin(y), dx + sin(y)) * simplex(x * 8, y * 8)
    case 5:
      return atan2(dy, dx) + 1.9 * perlin(u * 5, v * 5)
    case 6: {
      if (hypot(x - 142, y - 20) < 20) return atan2(y - 20, x - 142) + PI / 2
      const n = perlin((u + 1) * 2, (v + 1) * 2)
      return v > 0.6 ? (n - 0.5) * PI * 0.5 : tau * n
    }
    case 7:
      return tau * simplex(u * 2, v * 2)
    case 8: {
      const n = (simplex(abs(u - 0.5) * 5, (v - 0.5) * 5) - 0.5) * PI
      return u <= 0.5 ? PI - n : n
    }
    case 9:
      return tau * simplex(u * 8, v * 8) // Flōra, lower layer
  }
}
function* field(id) {
  const grid = new Float32Array(cols * rows * 2)
  for (let i = 0; i < cols * rows; i++) {
    if (i && i % 1024 === 0) yield
    const angle = direction(id, 1 + (i % cols), 1 + floor(i / cols))
    grid[2 * i] = cos(angle)
    grid[2 * i + 1] = sin(angle)
  }
  return grid
}
const counts = [0, 1200, 1000, 2000, 3800, 1150, 1200, 300, 1600, 2400]
const steps = [0, 700, 500, 700, 800, 800, 3600, 800, 500, 360]
const paper = [
  '#000000',
  '#242b36',
  '#e6e3e0',
  '#141f29',
  '#856b91',
  '#1c1c14',
  '#cce6f2',
  '#30293d',
  '#130a05',
  '#130a05',
].map(packed)
const colours = [
  '000000',
  'a366cc 8ac7e0',
  'de292b 00599c 29171f e8d16b',
  'e34252 ccad4f',
  '6bb5b8 7d819d',
  'e6cc80 80cc4d',
  'ccb333 db3357 33b3cc 4780bd',
  '33b3cc 4780bd c22942 e0b33d',
  '9c1926 ad6206 751536 410c07 28a129 83dbbf 0b2614',
  '092004 6a2c20',
].map((s) => s.split(' ').map((c) => packed('#' + c)))
const ribbon = (id) => id === 2 || id === 6
function seed(id, i, u, v) {
  let x = W * u,
    y = H * v
  const c = colours[id]
  const odd = i % 2
  let a = c[odd],
    b = a,
    width = 1
  if (id === 1) {
    a = c[0]
    b = c[1]
  }
  if (id === 2) {
    a = b = c[i % 4]
    width = [28, 16, 8, 20][i % 4]
  }
  if (id === 5) {
    x = W / 2 + 2 * i * cos(i * 0.1)
    y = H / 2 + 2 * i * sin(i * 0.1)
  }
  if (id === 6) {
    const sun = i < 320
    if (sun) {
      x = i < 270 ? 2600 + 480 * u : 2400 + 200 * u
      y = 160 + 480 * v
    } else y = H * (0.66 + 0.34 * v)
    a = c[sun ? 0 : 2]
    b = c[sun ? 1 : 3]
    width = 28
  }
  if (id === 7) {
    a = c[2 * odd]
    b = c[2 * odd + 1]
  }
  if (id === 8) {
    const sepal = i <= counts[id] * 0.1,
      stem = !sepal && i <= counts[id] * 0.15
    x = W * (0.5 + (u - 0.5) * (stem ? 0.02 : 0.3))
    y = H * ((sepal ? 0.6 : stem ? 0.68 : 0.48) + (v - 0.5) * (sepal ? 0.05 : stem ? 0.4 : 0.2))
    a = sepal || stem ? c[sepal && i % 11 === 0 ? 5 : 4] : c[i % 13 === 0 ? 2 : i % 8 === 0 ? 1 : 0]
    b = c[sepal || stem ? 6 : 3]
  }
  if (id === 9) {
    a = c[i % 13 === 0 ? 1 : 0]
    b = paper[id]
  }
  return { x, y, a, b, width, limit: 1 }
}
function* seeds(id, n) {
  let state = 131
  const random = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
  const points = []
  for (let i = 0; i < n; i++) {
    if (i % 512 === 0) yield
    points.push(seed(id, i + 1, random(), random()))
  }
  return points
}

// Integrate in short batches of the original steps. Interpolating neighbouring
// vectors keeps tiny moves between seed positions continuous during a morph.
function trace(grid, path, startX, startY, ticks, speed, force, vx, vy) {
  let x = startX,
    y = startY
  const interval = ticks / (path.length / 2 - 1)
  for (let k = 0; k < path.length; k += 2) {
    path[k] = x * scale
    path[k + 1] = y * scale
    if (k + 2 === path.length) break
    // A short last step varies continuously as a ribbon length changes.
    for (let left = interval; left > 0; left -= 12) {
      const dt = min(left, 12)
      const u = max(0, min(cols - 1.001, x / 20 - 0.5)),
        v = max(0, min(rows - 1.001, y / 20 - 0.5))
      const i = 2 * (floor(u) + cols * floor(v)),
        j = i + 2 * cols
      const a = fract(u),
        b = fract(v)
      vx += force * dt * lerp(lerp(grid[i], grid[i + 2], a), lerp(grid[j], grid[j + 2], a), b)
      vy +=
        force * dt * lerp(lerp(grid[i + 1], grid[i + 3], a), lerp(grid[j + 1], grid[j + 3], a), b)
      const m = vx * vx + vy * vy
      if (m > speed * speed) {
        const cap = speed / sqrt(m)
        vx *= cap
        vy *= cap
      }
      x += vx * dt
      y += vy * dt
    }
  }
}

// p4 and p8 stop at the first neighbouring stroke. Record the fraction
// reached on each plate once. Interpolating those lengths avoids a cascade
// of changed collisions when a moving line just grazes a neighbour.
function* spaceRibbons(id, points, grid) {
  const cell = 6,
    stride = W / cell,
    mask = new Uint8Array((stride * H) / cell)
  const path = new Float32Array((steps[id] / 5 + 1) * 2)
  for (let index = 0; index < counts[id]; index++) {
    if (index % 8 === 0) yield
    const p = points[index]
    trace(grid, path, p.x, p.y, steps[id], 1, 0.06, 0, 0)
    const r = (p.width + (id === 2 ? 10 : 6)) / cell,
      d = ceil(r)
    let k = 0
    outer: for (; k < path.length; k += 2) {
      const x = floor(path[k] / (cell * scale)),
        y = floor(path[k + 1] / (cell * scale))
      if (x < 0 || x >= stride || y < 0 || y >= H / cell) break
      for (let j = -d; j <= d; j++)
        for (let i = max(-x, -d); i <= min(stride - 1 - x, d); i++) {
          if (i * i + j * j < r * r && mask[x + i + (y + j) * stride]) break outer
        }
    }
    p.limit = clamp((k - 2) / (path.length - 2))
    for (let j = 0; j < k; j += 2)
      mask[floor(path[j] / (cell * scale)) + stride * floor(path[j + 1] / (cell * scale))] = 1
  }
}

function* plate(id) {
  const grid = yield* field(id)
  const points = yield* seeds(id, max(...counts))
  if (ribbon(id)) yield* spaceRibbons(id, points, grid)
  return { id, grid, points, paper: paper[id] }
}
const blend = (a, b, f) => mix(a, b, Math.round(f * 256))
const white = packed('#fff8dc')
const segments = 48

// Interpolate forces, launches, drag limits, trail lengths and pigments.
// A particle has one trajectory, even at a half-way setting.
function paths(cpu) {
  let previous, lastField, lastA, lastB
  const strands = []
  const grid = new Float32Array(cols * rows * 2)
  const bundle = { grid, strands }
  return (a, b, f, field) => {
    const key = [a.id, b.id, f].join('/')
    if (key === previous && field === lastField && a === lastA && b === lastB) return bundle
    lastA = a
    lastB = b
    lastField = field
    previous = key
    for (let i = 0; i < grid.length; i++) grid[i] = lerp(a.grid[i], b.grid[i], f)
    if (field) field.steer(grid, cols, rows)
    const weight = (id) => (a.id === id ? 1 - f : 0) + (b.id === id ? f : 0)
    const thick = weight(2) + weight(6)
    const thin = 1.9 + weight(3) * 5.6 + weight(4) * 0.6 + weight(8) * 1.7 + weight(9) * 3.4
    const speed = 1 + weight(3),
      force = 0.06 + 0.04 * weight(3)
    const count = max(counts[a.id], counts[b.id])
    bundle.speed = speed
    bundle.force = force
    strands.length = count
    for (let i = 0; i < count; i++) {
      const p = a.points[i],
        q = b.points[i]
      const s = (strands[i] ??= {})
      const lengthA = steps[a.id] * p.limit,
        lengthB = steps[b.id] * q.limit
      const length = lerp(lengthA, lengthB, f)
      // Use the same samples throughout a transition. Even a small change
      // in the number of integration steps can shift an entire filament.
      const x = lerp(p.x, q.x, f),
        y = lerp(p.y, q.y, f)
      const phase = fract((i + 1) * 0.61803399)
      s.strength = lerp(+(i < counts[a.id]), +(i < counts[b.id]), f) * clamp(length * 0.04)
      s.strength *= clamp(1 + min(x, W - x, y, H - y) / 60)
      s.strength *= s.strength
      if (i >= counts[7] && weight(7)) s.strength *= 1 - weight(7)
      s.phase = phase
      s.a = blend(p.a, q.a, f)
      s.b = blend(p.b, q.b, f)
      s.width = (lerp(p.width, q.width, f) + (1 - thick) * (thin - 1)) * scale
      s.x = x
      s.y = y
      s.length = length
      s.vx = weight(9) * phase
      s.vy = (weight(8) + weight(9)) * fract(phase * 71)
      if (field) field.launch(s, i, W, H)
      if (cpu && s.strength > 0) {
        s.path ??= new Float32Array(2 * segments + 2)
        trace(grid, s.path, s.x, s.y, s.length, speed, force, s.vx, s.vy)
      }
    }
    return bundle
  }
}

// A continuous current carries neighbouring strands together. Pitch places
// each disturbance on the sheet. A chord also leaves its bend after the
// transient has passed. Evaluate once per mesh point, not per brush hair.
const mesh = 18,
  stride = flowWidth / mesh + 1
function current() {
  const map = new Float32Array(stride * (flowHeight / mesh + 1) * 2)
  return ({ travel, harmony, currents }) => {
    for (let k = 0; k < map.length; k += 2) {
      const x = ((k / 2) % stride) * mesh,
        y = floor(k / 2 / stride) * mesh
      let dx =
        8 * sin(y * 0.012 + travel * 1.6) +
        5 * cos(x * 0.007 - travel * 0.9) +
        harmony * 54 * sin(y * 0.008)
      let dy =
        9 * cos(x * 0.009 + travel * 1.2) +
        4 * sin(y * 0.01 - travel * 1.3) +
        harmony * 34 * cos(x * 0.006)
      for (const { part, pitch, age, power } of currents) {
        const px = x - (0.14 + 0.72 * pitch) * flowWidth,
          py = y - (0.5 + 0.27 * sin(tau * pitch)) * flowHeight
        const r = sqrt(px * px + py * py)
        if (part === 0 || part === 4) {
          const d = (r - age * (part === 0 ? 180 : 480)) / (part === 0 ? 130 : 65)
          const wave = (power * (part === 0 ? 17 : 12)) / ((1 + d * d) * (r + 20))
          dx += px * wave
          dy += py * wave
        } else if (part === 1) {
          const a = power * 0.36 * clamp(1 - r / 340) ** 2
          dx -= py * a
          dy += px * a
        } else if (part === 3) {
          const dist = (px + 0.38 * py - 90 * age) / 85
          dy += (power * 13 * sin(2 * dist)) / (1 + dist * dist)
        }
      }
      map[k] = dx
      map[k + 1] = dy
    }
    return map
  }
}
function move(path, out, map) {
  for (let k = 0; k < path.length; k += 2) {
    const x = path[k],
      y = path[k + 1]
    const u = max(0, min(stride - 1.001, x / mesh)),
      v = max(0, min(flowHeight / mesh - 0.001, y / mesh))
    const i = 2 * (floor(u) + floor(v) * stride),
      j = i + stride * 2
    const a = fract(u),
      b = fract(v)
    out[k] = x + lerp(lerp(map[i], map[i + 2], a), lerp(map[j], map[j + 2], a), b)
    out[k + 1] = y + lerp(lerp(map[i + 1], map[i + 3], a), lerp(map[j + 1], map[j + 3], a), b)
  }
}

function brush() {
  let pixels
  function dot(x, y, r, c, a) {
    for (let v = max(0, ceil(y - r)); v <= min(flowHeight - 1, y + r); v++) {
      for (let u = max(0, ceil(x - r)); u <= min(flowWidth - 1, x + r); u++) {
        const coverage = clamp(r - sqrt((x - u) ** 2 + (y - v) ** 2))
        const i = v * flowWidth + u
        pixels[i] = mix(pixels[i], c, floor(a * coverage))
      }
    }
  }
  // Scan along the major axis. Coverage on the two edges stays fractional
  // even for a subpixel thread sliding across the sheet.
  function line(x, y, X, Y, width, c, a) {
    const vertical = abs(X - x) < abs(Y - y)
    let u = vertical ? y : x,
      v = vertical ? x : y,
      U = vertical ? Y : X,
      V = vertical ? X : Y
    if (u > U) {
      const t = u
      u = U
      U = t
      const h = v
      v = V
      V = h
    }
    if (U - u < 0.001 || a < 1) return
    const slope = (V - v) / (U - u),
      r = 0.5 * width * sqrt(1 + slope * slope)
    const limit = vertical ? flowWidth : flowHeight,
      advance = vertical ? 1 : flowWidth
    const end = min(vertical ? flowHeight : flowWidth, ceil(U))
    for (let j = max(0, ceil(u)); j < end; j++) {
      const center = v + slope * (j - u)
      let i = vertical ? j * flowWidth : j
      if (r < 0.5) {
        const l = floor(center)
        if (l < 0 || l + 1 >= limit) continue
        i += l * advance
        const ink = a * 2 * r
        pixels[i] = mix(pixels[i], c, floor(ink * (1 - center + l)))
        pixels[i + advance] = mix(pixels[i + advance], c, floor(ink * (center - l)))
      } else {
        const lo = max(0, ceil(center - r - 0.5)),
          hi = min(limit - 1, center + r + 0.5)
        i += lo * advance
        for (let k = lo; k <= hi; k++, i += advance)
          pixels[i] = mix(pixels[i], c, floor(a * min(1, r + 0.5 - abs(k - center))))
      }
    }
  }
  return {
    line,
    dot,
    target(buffer) {
      pixels = buffer
    },
  }
}

export function flow(context, reduced = false) {
  return paintCollection(context, flowWidth, flowHeight, reduced, flowScore(reduced), renderFlow())
}

// Share the seeded plates, collision lengths, score and ink between both
// brushes. WebGL integrates the same launch data in its vertex program.
export const flowGrid = { cols, rows, segments, scale, mesh, stride, echoes: counts[7] }
export function flowMaterials(cpu = true) {
  const currentMap = current()
  const plates = new Map(),
    routes = paths(cpu),
    vines = paths(cpu)
  // The ribbon collision masks are expensive to build on the playback
  // thread. Advance the same deterministic builder in short slices. A seek
  // into a partly prepared plate simply finishes it before drawing.
  const waiting = new Map([...cycle, 9].map((id) => [id, plate(id)]))
  function advance(id) {
    const step = waiting.get(id).next()
    if (step.done) {
      plates.set(id, step.value)
      waiting.delete(id)
    }
  }
  const vary = varyFlow(cols, rows, W, H)
  function get(id, variation) {
    while (waiting.has(id)) advance(id)
    const base = plates.get(id)
    return variation ? vary(base, variation) : base
  }
  function prepareAhead() {
    if (!waiting.size) return
    const stop = performance.now() + 0.7
    const id = waiting.keys().next().value
    do {
      advance(id)
    } while (waiting.has(id) && performance.now() < stop)
  }
  function layer(bundle, map, state, a, b, f, strength, reduced) {
    const weight = (id) => (id === a ? 1 - f : 0) + (id === b ? f : 0)
    const spiral = weight(5),
      silk = weight(3),
      echo = weight(7),
      thick = weight(2) + weight(6)
    const midColour = weight(6) + echo
    const saturation = 1.3 + 0.32 * silk + 0.34 * spiral + 0.62 * echo + 0.6 * weight(8)
    const bass = state.currents.filter((h) => h.part === 0)
    const drum = state.currents.filter((h) => h.part === 4)
    const light = state.accent * (reduced ? 1 : 0.29)
    const { strands } = bundle
    for (let index = 0; index < strands.length; index++) {
      const s = strands[index]
      if (!s.strength) continue
      s.t = fract(s.phase + state.travel * 0.32)
      s.alpha = 256 * strength * s.strength
      let burst = 0,
        front = 0,
        split = 0
      for (const h of bass) {
        const distance = abs(s.phase - h.pitch)
        const power = h.power * clamp(1 - min(distance, 1 - distance) * 7)
        if (power > burst) {
          burst = power
          front = h.age * 0.44
        }
      }
      for (const h of drum) {
        const distance = abs(s.phase - h.pitch)
        split += h.power * clamp(1 - 12 * min(distance, 1 - distance))
      }
      s.burst = burst
      s.front = front
      s.split = min(1, split)
    }
    return {
      ...bundle,
      map,
      spiral,
      silk,
      echo,
      thick,
      midColour,
      saturation,
      light,
      weight,
      bass: a === 9 ? [] : bass,
    }
  }
  return (state, reduced, details) => {
    const a = state.from || state.id,
      b = state.progress === 0 ? a : state.id,
      f = state.progress
    const map = currentMap(state)
    const first = get(a, state.variation)
    const second = a === b ? first : get(b, state.variation)
    const paperColour = blend(first.paper, second.paper, f)
    const layers = []
    if (a === 8 || b === 8) {
      const leaves = get(9, state.variation)
      layers.push(
        layer(
          vines(leaves, leaves, 1),
          map,
          state,
          9,
          9,
          1,
          (a === 8 ? 1 - f : 0) + (b === 8 ? f : 0),
          reduced,
        ),
      )
    }
    layers.push(layer(routes(first, second, f, state.field), map, state, a, b, f, 1, reduced))
    const title = pairLabel(patterns[a - 1], patterns[b - 1], f, details)
    if (!cpu && !reduced) prepareAhead()
    return { title, paperColour, layers }
  }
}

// Each bass note releases particles into the same mixed field as the trails.
// The moving front grows from its source even when Drift is held.
export function bassTrails({ bass, strands, weight }, launch) {
  for (const { age, power, pitch } of bass) {
    const u = 0.14 + 0.72 * pitch,
      v = 0.5 + 0.27 * sin(tau * pitch)
    const sx = W * lerp(u, 0.5 + 0.3 * (u - 0.5), weight(8))
    const sy = H * (v + weight(8) * (0.48 - 0.8 * v) + weight(6) * (0.78 - 0.7 * v))
    for (let i = 0; i < 18; i++) {
      const theta = i * 2.4
      const colour = blend(strands[i].a, white, 0.25)
      launch(
        sx + cos(theta) * i * 6,
        sy + sin(theta) * i * 6,
        cos(theta),
        sin(theta),
        colour,
        age * (0.42 + 0.005 * i),
        power,
      )
    }
  }
}

export function renderFlow() {
  const prepare = flowMaterials()
  const { line, dot, target } = brush()
  const moved = new Float32Array(2 * segments + 2)
  const jet = new Float32Array(moved.length)
  function draw(layer) {
    const { grid, strands, map, spiral, silk, echo, thick, midColour, saturation } = layer
    for (let index = 0; index < strands.length; index++) {
      const s = strands[index]
      if (!s.strength) continue
      const { t, alpha, burst, front, split } = s
      const n = s.path.length - 2
      move(s.path, moved, map)
      let x = moved[0],
        y = moved[1]
      if (spiral) dot(x, y, 1.8, s.a, alpha * spiral * (0.85 + 0.15 * cos(t * tau)))
      let lastX = 0,
        lastY = 0,
        branchX = x,
        branchY = y
      for (let k = 2; k <= n; k += 2) {
        const X = moved[k],
          Y = moved[k + 1],
          u = (k - 1) / n
        const mid = 1 - abs(2 * u - 1)
        const crest = clamp(1 - abs(u - front) * 4) * burst
        const wave = clamp(1.25 - abs(fract(t - u * 0.68 + 0.5) - 0.5) * 2.5)
        const light = layer.light + 0.4 * crest
        const c = blend(blend(s.a, s.b, lerp(u, mid, midColour)), white, clamp(light))
        const taper =
          mid * (1 - spiral - thick - echo) + spiral * (1 - u) * 0.65 + thick + echo * 0.85
        const opacity = alpha * min(1, taper * saturation * (0.2 + wave + crest + thick * 0.36))
        line(x, y, X, Y, s.width, c, opacity)
        // Percussion splits off a fine second path which rejoins its
        // parent. Alternate sides so a chord of hits can fan out.
        if (split > 0) {
          const branch = sin(u * PI) * split * (index % 2 ? 1 : -1)
          const sx = X + branch * 10,
            sy = Y - branch * 7
          line(branchX, branchY, sx, sy, 0.84, c, opacity * split * 0.7)
          branchX = sx
          branchY = sy
        }
        if (echo && index < counts[7]) {
          const length = sqrt((X - x) ** 2 + (Y - y) ** 2) || 1,
            dx = (X - x) / length,
            dy = (Y - y) / length
          if (k > 2) {
            for (let h = 1; h <= 10; h++) {
              const d = 0.13 * (h * 4.7) ** 2 * scale
              line(
                x + lastX * d,
                y + lastY * d,
                X + dx * d,
                Y + dy * d,
                0.86,
                c,
                opacity * echo * (1 - h / 11) * 0.93,
              )
            }
          }
          lastX = dx
          lastY = dy
        }
        x = X
        y = Y
      }
    }
    bassTrails(layer, (x, y, vx, vy, colour, front, power) => {
      trace(grid, jet, x, y, 820, 1 + silk, 0.06, vx, vy)
      move(jet, moved, map)
      for (let k = 2; k < moved.length; k += 2) {
        const d = front - (k - 1) / (2 * segments)
        if (d < 0 || d > 0.55) continue
        const opacity = power * clamp(d * 60) * (1 - d / 0.55)
        line(moved[k - 2], moved[k - 1], moved[k], moved[k + 1], 1.1, colour, 256 * opacity)
      }
    })
  }
  return (state, pixels, reduced = false, details) => {
    target(pixels)
    const { title, paperColour, layers } = prepare(state, reduced, details)
    pixels.fill(paperColour)
    for (const layer of layers) draw(layer)
    return title
  }
}
