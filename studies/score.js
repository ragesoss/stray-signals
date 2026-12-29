// A silent eight-bar phrase. Beats continue through the last two bars.
// A new voicing on each repeat lets the drawings answer a different pitch.
const roots = [0, 7, 2, 5, 9, 4]
const melody = [0, 2, 4, 7, 9, 11, 7, 4]
export const length = 32

function step(n, t, beat) {
  const pulses = [{ name: 'clock', t, beats: 0.25 }]
  const bar = Math.floor(n / 16) % 8
  if (bar >= 6) return pulses
  const root = (roots[bar] + 5 * Math.floor(n / 128)) % 12
  const add = (name, at, amount, duration, source = name) =>
    pulses.push({ name, t, pitch: (at % 12) * 100, amount, duration: duration * beat, source })
  const slot = n % 16
  if (!slot) add('chord', root, 0.65, 3.5)
  if (!slot || slot === 10) add('bass', root + (slot ? 7 : 0), slot ? 0.6 : 0.95, 1.4)
  if ([2, 5, 8, 14].includes(slot))
    add('melody', root + melody[(slot + bar) % 8], slot === 8 ? 0.95 : 0.68, 0.75)
  if (bar && slot % 4 === 3) add('pluck', root + [4, 7, 11, 7][slot >> 2], 0.57, 0.25)
  if (bar >= 2 && slot % 2 === 0) {
    const part = ['kick', 'hat', 'snare', 'hat'][(slot / 2) % 4]
    add('drum', slot, part === 'hat' ? 0.27 : 0.62, 0.15, part)
  }
  return pulses
}

export function score() {
  let now = 0,
    position = 0,
    next = 0
  return (seconds, bpm) => {
    const beat = 60 / bpm
    const end = position + seconds / beat
    const pulses = []
    while (next / 4 <= end) {
      pulses.push(...step(next, Math.min(now + seconds, now + (next / 4 - position) * beat), beat))
      next++
    }
    now += seconds
    position = end
    return { t: now, beat: Math.floor(position) % length, pulses }
  }
}
