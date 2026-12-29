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
