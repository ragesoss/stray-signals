// Gȧrt's two-dimensional SimplexNoise (after Stefan Gustavson), Perlin
// permutation, math/hash.kt and the random sequences for the print's seed 1.
const { floor, imul, sqrt } = Math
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
const p = new Uint8Array([...permutation, ...permutation])
const gx = [1, -1, 1, -1, 1, -1, 1, -1, 0, 0, 0, 0]
const gy = [1, 1, -1, -1, 0, 0, 0, 0, 1, -1, 1, -1]
const f = (sqrt(3) - 1) / 2,
  g = (3 - sqrt(3)) / 6
function corner(x, y, key) {
  const k = key % 12,
    t = 0.5 - x * x - y * y
  return t > 0 ? t * t * t * t * (gx[k] * x + gy[k] * y) : 0
}
export function noise(x, y) {
  const s = (x + y) * f
  const i = floor(x + s),
    j = floor(y + s)
  x = x - i + (i + j) * g
  y = y - j + (i + j) * g
  const a = i & 255,
    b = j & 255,
    hi = +(x > y)
  return (
    70 *
    (corner(x, y, p[a + p[b]]) +
      corner(x - hi + g, y - (1 - hi) + g, p[a + hi + p[b + 1 - hi]]) +
      corner(x - 1 + 2 * g, y - 1 + 2 * g, p[a + 1 + p[b + 1]]))
  )
}
export function hash(a, b) {
  let v = imul(a, 0x1f1f1f1f) ^ imul(b, -0x61c88647)
  v = imul(v ^ (v >>> 15), -0x7ee3623b)
  v = imul(v ^ (v >>> 13), -0x3d4d51cb)
  return (((v ^ (v >>> 16)) >>> 8) & 65535) / 32767.5 - 1
}

// Xorwow with Kotlin's Long seed split into two words.
export function random(x, y) {
  let z = 0,
    w = 0,
    v = ~x,
    d = (x << 10) ^ (y >>> 4)
  function next() {
    const t = x ^ (x >>> 2)
    x = y
    y = z
    z = w
    w = v
    v = v ^ (v << 4) ^ (t ^ (t << 1))
    d = (d + 362437) | 0
    return (v + d) >>> 0
  }
  for (let i = 0; i < 64; i++) next()
  return {
    float: () => (next() >>> 8) / 16777216,
    double: () => ((next() >>> 6) * 134217728 + (next() >>> 5)) / 9007199254740992,
  }
}
