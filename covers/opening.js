// Port of the collection's threshold_start.opening_inputs. Negative pickups
// precede beat zero here, even when playback moves them to the end of a loop.
const sum = (xs) => xs.reduce((s, x) => s + x, 0)
const mean = (xs) => sum(xs) / Math.max(1, xs.length)
const sd = (xs) => {
  const m = mean(xs)
  return Math.sqrt(mean(xs.map((v) => (v - m) ** 2)))
}
const subtract = (xs) => xs.slice(1).map((x, i) => x - xs[i])
function coordinates(data, score) {
  const { beats, notes } = score
  if (!notes.length || !(beats > 0)) throw Error('Choose a written line with notes.')
  const pitches = notes.map((n) => (n[2] - notes[0][2]) / 100)
  const lengths = notes.map((n) => n[1])
  const steps = subtract(pitches),
    dirs = steps.map((v) => Math.tanh(v / 2))
  const measures = [
    notes.length / beats,
    mean(steps.map(Math.abs)),
    sd(pitches),
    -mean(dirs.slice(1).map((v, i) => v * dirs[i])),
    sd(lengths) / mean(lengths),
  ]
  const q = measures.map((x, i) => (x - data.center[i]) / data.scale[i])
  const dist = data.profile.map((row) => sum(row.map((x, i) => (x - q[i]) ** 2)))
  const d = Math.min(...dist)
  const w = dist.map((x) => Math.exp((d - x) / (2 * data.width ** 2)))
  const total = sum(w),
    weights = w.map((x) => x / total)
  const seeds = data.vectors
  const z = new Float32Array(512)
  for (let s = 0; s < weights.length; s++) {
    for (let i = 0; i < 512; i++) z[i] += Math.fround(weights[s]) * seeds[s][i]
  }
  const scale = Math.sqrt(512 / z.reduce((acc, v) => acc + v * v, 0)),
    centre = mean(pitches)
  const start = Math.min(0, notes[0][0]),
    dt = (beats - start) / 512
  const contour = new Float64Array(512)
  for (let i = 0; i < 512; i++) {
    const t = start + i * dt
    let amount = 0,
      height = 0
    for (let j = 0; j < notes.length; j++) {
      const [at, l] = notes[j]
      const span = Math.max(0, Math.min(at + l, t + dt) - Math.max(at, t))
      amount += span
      height += span * (pitches[j] - centre)
    }
    contour[i] = height / Math.max(1e-8, amount)
    z[i] = z[i] * scale + 2 * data.contour * Math.tanh(contour[i] / 6)
  }
  return { z, contour, weights }
}
export function opening(data, score) {
  const { z, contour, weights } = coordinates(data, score)
  const pull = data.references.map(({ shape }) => {
    const delta = contour.map((v, i) => v - shape[i]).sort()
    const centre = (delta[255] + delta[256]) / 2
    const gap = mean(delta.map((x) => Math.min(1, Math.abs(x - centre) / 3)))
    return 0.94 * Math.max(0, 1 - (gap / 0.35) ** 2) ** 3
  })
  const norm = Math.max(1, sum(pull))
  for (let i = 0; i < 512; i++) {
    let shift = 0
    data.references.forEach((r, j) => {
      shift += ((r.z[i] - z[i]) * pull[j]) / norm
    })
    z[i] += shift
  }
  return { z, weights, pull }
}
