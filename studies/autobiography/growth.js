// The five cross sections of Autobiography.kt, in the author's drawing units.
import { commits } from './history.js'
import { noise, random } from './noise.js'
const { floor, round, max, sqrt, cos, sin, exp, asinh, log1p } = Math
export const bins = 2048,
  tau = 2 * Math.PI
const starts = [0, 365, 730, 1096, 1461, 1826]
const ring = () => new Float64Array(bins)
function bell(days) {
  const g = (x) => exp(-0.5 * (x / days) ** 2) / (days * sqrt(tau))
  return ring().map((_, i) => {
    const x = (i * 365.25) / bins
    return g(x) + g(x - 365.25) + g(x + 365.25)
  })
}
function wobble(rng, days) {
  const x = rng.float() * 100,
    y = rng.float() * 100
  const a = ring().map((_, i) =>
    noise(x + (10 / days) * cos((tau * i) / bins), y + (10 / days) * sin((tau * i) / bins)),
  )
  const mean = a.reduce((sum, v) => sum + v, 0) / bins
  const spread = sqrt(a.reduce((sum, v) => sum + (v - mean) ** 2, 0) / bins)
  return a.map((v) => (v - mean) / spread)
}
export function growth() {
  const rng = random(0x7f4a7c15, 0x9e3779b9)
  const lanes = random(7920, 0)
  const slow = wobble(rng, 29),
    quick = wobble(rng, 13)
  const heart = ring().map((_, i) => 42 + 3 * slow[i] + 1.5 * quick[i])
  const years = [{ edge: heart, lines: 3 }]
  const marks = []
  const [broad, middle, narrow, two, six, fifteen] = [23, 8, 2.75, 2, 6, 15].map(bell)
  const impact = broad.map((v, i) => 0.68 * v + 0.24 * middle[i] + 0.08 * narrow[i])
  let row = 0
  for (let y = 0; y < 5; y++) {
    const days = starts[y + 1] - starts[y]
    const busy = ring(),
      mid = ring(),
      wide = ring(),
      width = ring()
    const weeks = new Set()
    const events = [],
      counts = new Map()
    for (; row < commits.length && commits[row] < starts[y + 1] * 86400; row += 4) {
      const day = commits[row] / 86400 - starts[y],
        turn = day / days
      const adds = commits[row + 1],
        dels = commits[row + 2],
        births = commits[row + 3]
      const at = round(bins * turn)
      const weight = 0.52 + 0.38 * log1p(adds) - 0.26 * log1p(dels)
      for (let i = 0; i < bins; i++) {
        const j = (i - at) & (bins - 1)
        width[i] += weight * impact[j]
        busy[i] += two[j]
        mid[i] += six[j]
        wide[i] += fifteen[j]
      }
      weeks.add(floor(day / 7))
      const date = floor(day),
        rank = counts.get(date) ?? 0
      counts.set(date, rank + 1)
      events.push({ date, turn, adds, dels, births, rank })
    }
    const a = wobble(rng, 27),
      b = wobble(rng, 10),
      c = wobble(rng, 3.5)
    const inner = years[y].edge
    const edge = width.map(
      (w, i) => inner[i] + max(42, 60 + 118 * asinh(0.8 * w) + 5.5 * a[i] + 3 * b[i] + c[i]),
    )
    years.push({ edge, lines: weeks.size, busy, mid, wide, days, count: events.length })
    for (const { date, turn, adds, dels, births, rank } of events) {
      const n = counts.get(date)
      const lane = n === 1 ? 0.2 + 0.6 * lanes.double() : 0.15 + (0.7 * (rank + 0.5)) / n
      const phi = turn * tau,
        i = floor(turn * bins)
      for (let q = 0; q < max(1, births); q++) {
        const u = births > 1 ? 0.16 + (0.68 * q) / (births - 1) : lane
        const radius = inner[i] + u * (edge[i] - inner[i])
        marks.push({
          k: y + 1,
          phi,
          turn,
          u,
          x: radius * sin(phi),
          y: -radius * cos(phi),
          size: log1p(adds + dels) / 7,
          deleted: (adds - dels) / (adds + dels + 1) < -0.1,
          gold: births > 0,
        })
      }
    }
  }
  marks.sort((a, b) => a.gold - b.gold)
  return { years, marks }
}
