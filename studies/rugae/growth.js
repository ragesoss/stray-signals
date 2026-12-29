// Rugae.kt, Igor Spasić. The noise field follows Gȧrt's SimplexNoise.kt
// (Stefan Gustavson's 2-D method) and PerlinPermTable.kt. See upstream/.
const { cos, floor, max, min, sin, sqrt } = Math
const permutation = [
  151, 160, 137, 91, 90, 15, 131, 13, 201, 95, 96, 53, 194, 233, 7, 225, 140, 36, 103, 30, 69, 142,
  8, 99, 37, 240, 21, 10, 23, 190, 6, 148, 247, 120, 234, 75, 0, 26, 197, 62, 94, 252, 219, 203,
  117, 35, 11, 32, 57, 177, 33, 88, 237, 149, 56, 87, 174, 20, 125, 136, 171, 168, 68, 175, 74, 165,
  71, 134, 139, 48, 27, 166, 77, 146, 158, 231, 83, 111, 229, 122, 60, 211, 133, 230, 220, 105, 92,
  41, 55, 46, 245, 40, 244, 102, 143, 54, 65, 25, 63, 161, 1, 216, 80, 73, 209, 76, 132, 187, 208,
  89, 18, 169, 200, 196, 135, 130, 116, 188, 159, 86, 164, 100, 109, 198, 173, 186, 3, 64, 52, 217,
  226, 250, 124, 123, 5, 202, 38, 147, 118, 126, 255, 82, 85, 212, 207, 206, 59, 227, 47, 16, 58,
  17, 182, 189, 28, 42, 223, 183, 170, 213, 119, 248, 152, 2, 44, 154, 163, 70, 221, 153, 101, 155,
  167, 43, 172, 9, 129, 22, 39, 253, 19, 98, 108, 110, 79, 113, 224, 232, 178, 185, 112, 104, 218,
  246, 97, 228, 251, 34, 242, 193, 238, 210, 144, 12, 191, 179, 162, 241, 81, 51, 145, 235, 249, 14,
  239, 107, 49, 192, 214, 31, 181, 199, 106, 157, 184, 84, 204, 176, 115, 121, 50, 45, 127, 4, 150,
  254, 138, 236, 205, 93, 222, 114, 67, 29, 24, 72, 243, 141, 128, 195, 78, 66, 215, 61, 156, 180,
]
const gx = [1, -1, 1, -1, 1, -1, 1, -1, 0, 0, 0, 0]
const gy = [1, 1, -1, -1, 0, 0, 0, 0, 1, -1, 1, -1]
const skew = (sqrt(3) - 1) / 2
const unskew = (3 - sqrt(3)) / 6

function corner(i, j, x, y) {
  const d = 0.5 - x * x - y * y
  if (d < 0) return 0
  const k = permutation[(i + permutation[j & 255]) & 255] % 12
  return d * d * d * d * (gx[k] * x + gy[k] * y)
}

function food(x, y) {
  const s = (x + y) * skew
  const i = floor(x + s)
  const j = floor(y + s)
  const t = (i + j) * unskew
  x -= i - t
  y -= j - t
  const a = x > y ? 1 : 0
  const b = 1 - a
  const sum =
    corner(i, j, x, y) +
    corner(i + a, j + b, x - a + unskew, y - b + unskew) +
    corner(i + 1, j + 1, x - 1 + 2 * unskew, y - 1 + 2 * unskew)
  return (0.5 + 35 * sum) ** 2
}

// XORWOW, seeded as for Kotlin's Random(47).
function random() {
  let x = 47,
    y = 0,
    z = 0,
    w = 0,
    v = ~47,
    counter = 47 << 10
  function next() {
    const t = x ^ (x >>> 2)
    x = y
    y = z
    z = w
    w = v
    v ^= (v << 4) ^ t ^ (t << 1)
    counter = (counter + 362437) | 0
    return (counter + v) >>> 0
  }
  for (let i = 0; i < 64; i++) next()
  return {
    pick: (n) => ((n & (n - 1)) === 0 ? next() >>> (32 - Math.log2(n)) : (next() >>> 1) % n),
    unit: () => (next() >>> 8) / 16777216,
  }
}

const limit = 12000
const radius = 44
const stride = Math.ceil(1200 / radius) + 2
const cell = (x) => max(1, min(stride - 2, floor(x / radius) + 1))
const wall = (x) => (max(40, min(1160, x)) - x) * 0.05

export function* contours(iterations = 640) {
  const { unit, pick } = random()
  let n = 50
  const x = new Float32Array(limit)
  const y = new Float32Array(limit)
  const fx = new Float32Array(limit)
  const fy = new Float32Array(limit)
  const heads = new Int16Array(stride * stride)
  const next = new Int16Array(limit)
  for (let i = 0; i < n; i++) {
    const angle = (i * 2 * Math.PI) / n
    const r = 46 + unit() * 4
    x[i] = 600 + cos(angle) * r
    y[i] = 624 + sin(angle) * r
  }

  function split(i) {
    const j = i + 1 === n ? 0 : i + 1
    const mx = (x[i] + x[j]) / 2 + unit() * 0.6 - 0.3
    const my = (y[i] + y[j]) / 2 + unit() * 0.6 - 0.3
    x.copyWithin(i + 2, i + 1, n)
    y.copyWithin(i + 2, i + 1, n)
    x[i + 1] = mx
    y[i + 1] = my
    n++
  }

  function step() {
    // Insert a point only after its two neighbours have passed. They
    // cannot repel it. Each other pair contributes once.
    // A border of empty cells keeps the nine-cell search branch-free.
    heads.fill(-1)
    for (let i = 0; i < n; i++) {
      const a = i ? i - 1 : n - 1
      const b = i + 1 === n ? 0 : i + 1
      const px = x[i]
      const py = y[i]
      let u = ((x[a] + x[b]) * 0.5 - px) * 0.45 + wall(px) + unit() * 0.24 - 0.12
      let v = ((y[a] + y[b]) * 0.5 - py) * 0.45 + wall(py) + unit() * 0.24 - 0.12
      const at = cell(px) + cell(py) * stride
      if (i > 2) {
        const k = i - 3
        const bin = cell(x[k]) + cell(y[k]) * stride
        next[k] = heads[bin]
        heads[bin] = k
      }
      for (let row = at - stride; row <= at + stride; row += stride) {
        for (let h = row - 1; h <= row + 1; h++) {
          for (let j = heads[h]; j !== -1; j = next[j]) {
            if (i - j >= n - 2) continue
            const dx = px - x[j]
            const dy = py - y[j]
            const d2 = dx * dx + dy * dy
            if (d2 >= radius * radius || d2 < 1e-6) continue
            const f = 1.2 * (1 / sqrt(d2) - 1 / radius)
            u += dx * f
            v += dy * f
            fx[j] -= dx * f
            fy[j] -= dy * f
          }
        }
      }
      fx[i] = u
      fy[i] = v
    }
    for (let i = 0; i < n; i++) {
      const s = min(1, 1.9 / sqrt(fx[i] ** 2 + fy[i] ** 2))
      x[i] += fx[i] * s
      y[i] += fy[i] * s
    }

    if (n >= limit) return
    for (let i = 0; i < n && n < limit; i++) {
      const j = i + 1 === n ? 0 : i + 1
      if ((x[i] - x[j]) ** 2 + (y[i] - y[j]) ** 2 > 81) split(i++)
    }
    for (let count = max(3, floor(n / 40)); count && n < limit; count--) {
      const i = pick(n)
      const j = i + 1 === n ? 0 : i + 1
      const chance = food((x[i] + x[j]) * 0.0021, (y[i] + y[j]) * 0.0021)
      if (unit() < chance) split(i)
    }
  }

  for (let i = 0; i < iterations; i++) {
    step()
    if (i % 5 === 0 || i === iterations - 1) yield { x: x.subarray(0, n), y: y.subarray(0, n) }
  }
}

// After the last split the ring keeps the same vertices. Follow a vertex
// through the remaining ages. It has two neighbours on the ring, and may
// also face another fold across a narrow channel. Cache that contact at
// rest so that the live solver needs no all-pairs search during playback.
export function bed(first, last) {
  const { x, y } = first
  const n = x.length
  const array = () => new Float32Array(n)
  const heads = new Int32Array(stride * stride).fill(-1)
  const next = new Int32Array(n)
  const other = new Int32Array(n)
  const ux = array(),
    uy = array(),
    nx = array(),
    ny = array()
  for (let i = 0; i < n; i++) {
    const at = cell(x[i]) + cell(y[i]) * stride
    next[i] = heads[at]
    heads[at] = i
  }
  for (let i = 0; i < n; i++) {
    const a = (i + n - 2) % n,
      b = (i + 2) % n
    const dx = y[b] - y[a],
      dy = x[a] - x[b]
    const length = max(1, sqrt(dx * dx + dy * dy))
    // Keep the direction the fold was growing, including inward folds.
    const growth = ((last.x[i] - x[i]) * dx + (last.y[i] - y[i]) * dy) / length
    const rate = Math.tanh(growth / 12) / length
    nx[i] = dx * rate
    ny[i] = dy * rate
    const at = cell(x[i]) + cell(y[i]) * stride
    let best = radius * radius
    other[i] = i
    for (let row = at - stride; row <= at + stride; row += stride)
      for (let h = row - 1; h <= row + 1; h++)
        for (let j = heads[h]; j !== -1; j = next[j]) {
          const gap = Math.abs(i - j)
          if (gap <= 7 || gap >= n - 7) continue
          const dx = x[i] - x[j],
            dy = y[i] - y[j]
          const d = dx * dx + dy * dy
          if (d >= best || d < 1e-6) continue
          best = d
          other[i] = j
          ux[i] = dx / sqrt(d)
          uy[i] = dy / sqrt(d)
        }
  }
  return { x, y, nx, ny, other, ux, uy }
}

// Measure the journey to the bottom of each stack once per strike.
// A low, loud attack can feed growth all the way across the plate.
export function strike(bed, point, pitch, gain) {
  const depth = min(1, max(0, (1000 - pitch) / 2400))
  const energy = gain * (0.32 + 0.68 * depth)
  const reach = 190 + 1430 * energy ** 1.4
  const speed = 1080 + 330 * depth
  const n = bed.x.length
  const delay = new Float32Array(n),
    fx = new Float32Array(n),
    fy = new Float32Array(n)
  const power = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const dx = bed.x[i] - point.x,
      dy = bed.y[i] - point.y
    const distance = sqrt(dx * dx + dy * dy)
    delay[i] = distance / speed
    const decay = min(1, max(0, (distance / reach - 0.36) / 0.64))
    power[i] = energy * (1 - decay * decay * (3 - 2 * decay))
    const outward = 19 / max(85, distance)
    fx[i] = outward * dx + 13 * bed.nx[i]
    fy[i] = outward * dy + 13 * bed.ny[i]
  }
  return { delay, fx, fy, power }
}

// Start from equilibrium for each frame. A delayed impulse climbs up
// a column of descendants. As in the initial growth, midpoint tension
// pulls neighbours together and opposite folds resist compression.
export function tissue(bed) {
  const n = bed.x.length
  const array = () => new Float32Array(n)
  const px = array(),
    py = array(),
    x = array(),
    y = array(),
    food = array()
  const { ux, uy, other } = bed
  return (pulses, height) => {
    px.fill(0)
    py.fill(0)
    food.fill(0)
    for (const { wake, age } of pulses) {
      const { delay, power, fx, fy } = wake
      const t = age - 0.157 * height
      if (t <= 0) continue
      for (let i = 0; i < n; i++) {
        const dt = t - delay[i]
        if (dt <= 0 || dt >= 0.39 || !power[i]) continue
        const peak = max(0, 1 - ((dt - 0.094) / 0.094) ** 2)
        const trough = max(0, 1 - ((dt - 0.266) / 0.122) ** 2)
        const force = power[i] * (peak * peak - 0.46 * trough * trough)
        food[i] += force
        px[i] += fx[i] * force
        py[i] += fy[i] * force
      }
    }
    for (let i = 0; i < n; i++) {
      const a = i ? i - 1 : n - 1,
        b = i === n - 1 ? 0 : i + 1,
        j = other[i]
      const compression = max(0, (px[j] - px[i]) * ux[i] + (py[j] - py[i]) * uy[i])
      const repel = 0.4 * compression
      const lift = (0.48 + 0.76 * height) / max(1, Math.abs(food[i]))
      x[i] = lift * (0.55 * px[i] + 0.225 * (px[a] + px[b]) + repel * ux[i])
      y[i] = lift * (0.55 * py[i] + 0.225 * (py[a] + py[b]) + repel * uy[i])
    }
    return { x, y, food }
  }
}
