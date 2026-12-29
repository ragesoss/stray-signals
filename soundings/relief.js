// Soundings · Stray Signals. The island model comes directly from The Ruby Trader.
// All interpolation for the print happens after the game has picked its world.
import { raiseIsland, GRID, MAP_SIZE, spread, smoothHeights, contours } from './island.js'
import { B, isSea, BIOMES, BIOME_KEYS } from '../upstream/ruby-trader/docs/js/concepts/biome.js'

const N = GRID,
  width = N * 3,
  side = N * 2
// Seaward contours soften with distance from shore. The inner shoreline
// still follows the game's jittered region grid, right down to the inlets.
function smooth(source, radius, step) {
  const out = new Float32Array(source.length)
  const n = step === 1 ? width : N
  for (let start = 0; start < source.length; start += step === 1 ? width : 1) {
    if (step > 1 && start >= width) break
    let sum = 0
    const at = (j) => source[start + step * Math.max(0, Math.min(n - 1, j))]
    for (let j = -radius; j <= radius; j++) sum += at(j)
    for (let j = 0; j < n; j++) {
      out[start + j * step] = sum / (radius * 2 + 1)
      sum += at(j + radius + 1) - at(j - radius)
    }
  }
  return out
}
export function relief(seed) {
  const isle = raiseIsland(seed)
  const { regions, regionGrid, grid, shore } = isle
  const hills = smoothHeights(regions.elevation, regionGrid)
  const sea = new Float32Array(width * N).fill(1e6)
  const edge = new Float32Array(N * N)
  for (let i = 0; i < N * N; i++) {
    const ocean = isSea(grid[i])
    sea[N + Math.floor(i / N) * width + (i % N)] = ocean ? shore[i] : 0
    edge[i] = ocean ? -shore[i] : shore[i]
  }
  spread(sea, width, N)
  const soft = smooth(smooth(sea, 5, 1), 5, width)
  const deep = smooth(smooth(soft, 15, 1), 15, width)
  const z = Float32Array.from(sea, (d, i) => {
    if (d < 6) return -d
    const q = Math.min(1, (d - 6) / 28)
    const a = Math.min(1, (d - 6) / 10)
    return -(d + (soft[i] + q * (deep[i] - soft[i]) - d) * a)
  })
  for (let i = 0; i < N * N; i++) {
    if (isSea(grid[i])) continue
    const d = shore[i],
      h = 100 * hills[i]
    const f = Math.min(1, d / 9)
    z[N + Math.floor(i / N) * width + (i % N)] = grid[i] === B.lake ? -2 : (1 - f) * d + f * (6 + h)
  }
  // Half-cell sampling. Keep scalar heights, never a painted snapshot.
  const levels = new Uint16Array(2 * width * side)
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < width; x++) {
      const k = x + y * width,
        j = x === width - 1 ? k : k + 1
      const off = y === N - 1 ? 0 : width
      const a = z[k],
        b = z[j],
        c = z[k + off],
        d = z[j + off]
      const p = 2 * x + y * 4 * width
      levels[p] = 24576 + 32 * a
      levels[p + 1] = 24576 + 16 * (a + b)
      levels[p + 2 * width] = 24576 + 16 * (a + c)
      levels[p + 2 * width + 1] = 24576 + 8 * (a + b + c + d)
    }
  }
  // Steep faces can cross several fine contour bands in a single pixel.
  // Flag them for the softer ink table, using the neighbour heights.
  const row = 2 * width
  for (let i = 0; i < levels.length - row; i++) {
    if (
      levels[i] > 24576 &&
      Math.max(Math.abs(levels[i] - levels[i + row]), Math.abs(levels[i] - levels[i + 1])) > 41
    )
      levels[i] |= 32768
  }
  const shores = contours(edge, N, 0)
    .filter((p) => p.length > 20)
    .sort((a, b) => b.length - a.length)
  const record = {
    ...isle.record,
    ...regions,
    regionGrid,
    biomeInks: BIOME_KEYS.map((k) => BIOMES[k].color),
  }
  return { seed, side, levels, record, rivers: isle.rivers, shores, extent: MAP_SIZE }
}

// Pass the grids and mesh straight from generator to host to drawing worker.
// Several views can share one buffer, which may only be transferred once.
export function mapBuffers(map) {
  const buffers = new Set([map.levels.buffer])
  for (const field of Object.values(map.record)) {
    if (ArrayBuffer.isView(field)) buffers.add(field.buffer)
  }
  return [...buffers]
}
