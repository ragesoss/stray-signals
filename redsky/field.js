// Huang's sampling convention comes from Processing / p5.js. Evaluate the
// four octaves as trilinear samples of a periodic table. The table must be
// filled on first use, at the same point in the artist's random stream.
export function field(random) {
  let table
  const ease = (n) => (1 - Math.cos(Math.PI * (n - Math.floor(n)))) / 2
  const lerp = (a, b, weight) => a + weight * (b - a)
  function plane(i, u, v) {
    const a = lerp(table[i & 4095], table[(i + 1) & 4095], u)
    const b = lerp(table[(i + 16) & 4095], table[(i + 17) & 4095], u)
    return lerp(a, b, v)
  }
  return function sample(x, y = 0, z = 0) {
    table ??= Float64Array.from({ length: 4096 }, random)
    let sum = 0
    for (const scale of [1, 2, 4, 8]) {
      const a = Math.abs(x) * scale,
        b = Math.abs(y || 0) * scale,
        c = Math.abs(z || 0) * scale
      const i = Math.floor(a) + 16 * Math.floor(b) + 256 * Math.floor(c)
      const u = ease(a),
        v = ease(b)
      sum += lerp(plane(i, u, v), plane(i + 256, u, v), ease(c)) / (2 * scale)
    }
    return sum
  }
}
