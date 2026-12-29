// After Akshay Nair's walker.fnl and the Systems sketches (MIT, see LICENSE).
import { perlin, simplex } from './noise.js'

const { floor, sin, hypot, sign, PI } = Math

// LÖVE's xorshift64* sequence after hashing seed zero. Nair draws from an
// inclusive integer range, normalises to [0, 1], then scales to his interval.
function random() {
  let state = 8633297058295171728n
  return () => {
    state ^= state >> 12n
    state ^= BigInt.asUintN(64, state << 25n)
    state ^= state >> 27n
    const bits = BigInt.asUintN(64, state * 2685821657736338717n)
    return floor(Number(bits) * (10000001 / 2 ** 64)) / 10000000
  }
}

// noise.shuffle draws the kth remaining square in row order. A tree of
// counts avoids repeated splices on arrays up to 57,600 elements long.
function shuffle(size, rand) {
  const tree = new Uint16Array(size + 1)
  const cells = new Uint16Array(size)
  for (let i = 1; i <= size; i++) tree[i] = i & -i
  const high = 2 ** floor(Math.log2(size))
  for (let i = 0; i < size; i++) {
    let k = Math.min(size - i - 1, floor(rand() * (size - i)))
    let at = 0
    for (let step = high; step; step >>= 1) {
      if (at + step <= size && tree[at + step] <= k) {
        at += step
        k -= tree[at]
      }
    }
    cells[i] = at
    for (let j = at + 1; j <= size; j += j & -j) tree[j]--
  }
  return cells
}

function primeish(n) {
  if (n < 5 || !(n % 2) || !(n % 3)) return false
  for (let k = 5; k * k <= n; k += 6) if (!(n % k) || !(n % (k + 2))) return false
  return true
}

export const moon = (x, y) => hypot(x - 112, y - 12)
export const sun = (x, y) => hypot(x - 187.2, y - 29.25)

// Positive integers repeatedly take that one-based rank from the remaining
// directions. Out-of-range ranks leave a hole. Negative numbers encode the
// fraction used to draw a fresh rank as the list shrinks.
function priority(id, x, y) {
  switch (id) {
    case 1:
    case 7:
      return -perlin(x * 0.1, y * 0.1)
    case 2:
      return -simplex(x * 0.02, y * 0.02)
    case 3:
    case 8:
      return 0
    case 4: {
      if (y < 78 + 6 * sin(x * 0.03 - PI)) return sun(x, y) < 36.4 ? 1 : 0
      return 4 - floor(4 * simplex(x * 0.06, y * 0.06))
    }
    case 5:
      return -1.72 * perlin(x * 0.05, y * 0.05)
    case 6: {
      const n = 0.1 + perlin(x * 0.09, y * 0.09)
      return n > 0.4 ? 1 : n > 0.2 ? 2 : 4
    }
    case 10:
      return primeish(x) ? 2 : primeish(y) ? 4 : 1
    case 11:
      return y <= 10 ? 4 : -perlin(x * 0.1, y * 0.1)
  }
}

function city(x, y, count, rand) {
  const h = 0.22 + 0.16 * rand()
  if (y > 67.2 + 120 * h * sign(sin((x * 30) / 160))) return y > 102 ? 1 + floor(rand() * count) : 1
  if (moon(x, y) < 11.2 && moon(x + 6.4, y + 4.32) > 11.2) return 1 + floor(rand() * 2)
  return 0
}

const sizes = {
  1: [200, 200],
  2: [160, 160],
  3: [160, 120],
  4: [260, 195],
  5: [160, 160],
  6: [240, 240],
  7: [80, 80],
  8: [160, 120],
  10: [144, 108],
  11: [120, 90],
}

export function walk(id) {
  const [cols, rows] = sizes[id]
  const rand = random()
  const size = cols * rows
  const seeds = shuffle(size, rand)
  const visited = new Uint8Array(size)
  const paths = []
  const choices = new Int16Array(4)
  for (const start of seeds) {
    if (visited[start]) continue
    const path = []
    paths.push(path)
    let at = start
    while (at !== -1) {
      visited[at] = 1
      path.push(at)
      const x = (at % cols) + 1,
        y = floor(at / cols) + 1
      const rule = priority(id, x, y)
      choices[0] = x < cols ? 1 : 0
      choices[1] = y < rows ? cols : 0
      choices[2] = x > 1 ? -1 : 0
      choices[3] = y > 1 ? -cols : 0
      let count = 4,
        next = -1
      for (let i = 0; i < 4; i++) {
        const rank =
          id === 3
            ? city(x, y, count, rand)
            : id === 8
              ? 1 + floor(count * rand())
              : rule < 0
                ? 1 + floor(-rule * count)
                : rule
        if (rank < 1 || rank > count) continue
        const dir = choices[rank - 1]
        if (next === -1 && dir && !visited[at + dir]) next = at + dir
        count--
        for (let j = rank - 1; j < count; j++) choices[j] = choices[j + 1]
      }
      at = next
    }
  }
  return { paths, cols, rows }
}
