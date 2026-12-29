import { bins } from './growth.js'
import { smooth } from './mineral.js'
const { max, min, floor, tanh } = Math
const voices = {
  bass: { k: 1, pace: 0.088, span: 0.16, decay: 1.68, rise: 0.15, push: 1.47 },
  chord: { k: 2, pace: 0.065, span: 0.24, decay: 1.84, rise: 0.22, push: 0.84 },
  drum: { k: 3, pace: 0.19, span: 0.103, decay: 0.63, rise: 0.054, push: 0.93 },
  melody: { k: 4, pace: 0.204, span: 0.129, decay: 1.51, rise: 0.093, push: 1.23 },
  pluck: { k: 5, pace: 0.297, span: 0.085, decay: 0.85, rise: 0.065, push: 0.86 },
}
// A semitone visits one calendar month. Halfway between notes is the
// first of the next month. Keep February correct on the drum ring.
function date(cents, days) {
  const leap = days - 365
  const months = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334, 365].map(
    (v, i) => v + (i >= 2 ? leap : 0),
  )
  const phase = (((cents / 100 + 0.5) % 12) + 12) % 12,
    m = floor(phase)
  return (months[m] + (months[m + 1] - months[m]) * (phase - m)) / days
}
const pressure = []
for (const { k, push } of Object.values(voices)) pressure[k] = push
function field() {
  return Array.from({ length: 6 }, () => new Float32Array(bins))
}
export function movement({ years, marks }, reduced = false) {
  const gold = years.map((_, k) => marks.filter((m) => m.k === k && m.gold))
  const light = field(),
    edge = field()
  edge[0].set(years[0].edge)
  let last, anchor, speed, position, notes, count
  return ({ t, reset, resetAt, pulses = [], values }) => {
    const rate = 0.5 + 0.5 * max(0, min(1.5, values?.drift ?? 1))
    if (last == null || reset || t < last) {
      anchor = resetAt ?? t
      position = 0
      speed = rate
      notes = []
      count = years.map(() => 0)
    }
    const now = position + (t - anchor) * speed
    for (const p of pulses) {
      if (!(p.t <= t && p.amount > 0) || !Object.hasOwn(voices, p.name)) continue
      const v = voices[p.name],
        k = v.k
      const pitched = Number.isFinite(p.pitch)
      const turn = pitched
        ? date(p.pitch, years[k].days)
        : gold[k][count[k]++ % gold[k].length].turn
      const pace = v.pace * (pitched ? 2 ** max(-1, min(1, p.pitch / 4800)) : 1)
      const start = position + (p.t - anchor) * speed
      const hold = max(0, min(8, p.duration ?? 0))
      notes.push({ v, start, hold, turn, pace, gain: p.amount })
    }
    last = t
    if (rate !== speed) {
      anchor = t
      position = now
      speed = rate
    }
    notes = notes.filter((n) => now < n.start + n.hold + n.v.decay)
    if (!notes.length) return
    for (const row of light) row.fill(0)
    for (const { v, start, turn, pace, gain, hold } of notes) {
      const age = now - start
      const height = gain * smooth(0, reduced ? 0.2 : v.rise, age) * smooth(v.decay, 0, age - hold)
      if (!height) continue
      const centre = bins * (turn + (reduced ? 0 : age * pace))
      const span = bins * v.span
      const band = light[v.k]
      for (let j = floor(centre - span); j <= centre + span; j++) {
        const window = smooth(span, 0, Math.abs(j - centre))
        band[j & (bins - 1)] += height * window * window
      }
    }
    // A swelling year lifts all younger rings. Limit the pressure
    // transmitted across a boundary so even a silent band stays open.
    for (let i = 0; i < bins; i++) {
      let lift = 0
      for (let k = 1; k <= 5; k++) {
        const energy = light[k][i]
        lift *= 0.8
        if (energy && !reduced) lift += (98 - lift) * tanh(energy * pressure[k])
        edge[k][i] = years[k].edge[i] + lift
        light[k][i] = tanh(1.7 * energy) * (reduced ? 0.55 : 1)
      }
    }
    return { edge, light }
  }
}
