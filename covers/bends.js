import { Memory } from './opening.js'

// Spindle's reference walk has 384 positions. Measure in fractions of
// a written turn so tempo changes and seeks stay on the same drawing.
// Rebuild the bounded snapshot from the listener's current departures.
// Every absent mark is a restored slot, including on a fresh remount.
const slots = 384
function turn(marks, position, gains) {
  const memory = new Memory(slots, gains)
  for (const { start, width } of marks) {
    const first = Math.floor(start * slots + 1e-7)
    const end = Math.min(slots, Math.ceil((start + width) * slots - 1e-7))
    for (let i = first; i < end; i++) memory.put(i, 1)
  }
  // Recent ink looks back from the last completed position. Do not let
  // the order of the marks choose which phrase counts as recent.
  memory.last = (Math.floor(position * slots + 1e-7) + slots - 1) % slots
  return memory.bends()
}

function level(samples) {
  if (!samples?.length) return 0
  let power = 0
  for (const x of samples) power += x * x
  return Math.min(1, Math.sqrt(power / samples.length) / 127)
}

export function bends(state, options, gains) {
  const { mode = 'both', effect = 'drift', steer = true, strength = 1 } = options
  const { marks, deep, position = 0, hit, sound, delta, bass, chord } = state
  if (mode === 'clean' || !marks.length || !strength) return {}
  const current = turn(marks, position, gains)
  const past = deep.marks === marks ? current : turn(deep.marks, position, gains)
  const shape = mode === 'recent' ? 0 : past.shape * strength
  if (mode === 'memory') return { shape, ink: 0 }
  let ink = current.ink * strength
  if (mode === 'recent') ink *= Math.min(1, hit)
  // Optional accompaniment only shades existing departures. Both layers
  // are always drawn from the unmodified weights.
  if (steer) {
    const wave = level(sound?.slice(0, 128))
    const spectrum = level(sound?.slice(128))
    if (effect === 'positive') ink = -ink * (1 + wave)
    else if (effect === 'negative') ink *= 1 + wave
    else if (effect === 'spectrum') ink *= 1 + spectrum
    else if (effect === 'difference') ink *= 1 + level(delta)
    else ink *= 1 + 0.12 * bass + 0.06 * chord + 0.12 * wave
  }
  return { shape, ink }
}
