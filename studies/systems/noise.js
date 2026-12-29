// Same two gradient fields as Stray Signals' Flow (../../flow.js).
const { floor, max, sqrt } = Math
const lerp = (a, b, f) => a + f * (b - a)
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
export function perlin(x, y) {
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
export function simplex(x, y) {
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
