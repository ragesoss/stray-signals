import { chordKey } from '../walk/chord-names.js'
import { listen } from '../walk/listen.js'

// A change selects the next paint to load. No previous note is reanalysed
// when the player switches between chord, phrase and single-colour modes.
export function conductor() {
  const phrases = listen([], 1.5)
  const addresses = new Map()
  let chord = 0,
    phrase = 0,
    number = 1,
    last = -Infinity

  function hear(pulse) {
    if (pulse.name === 'clock' || pulse.amount <= 0) return
    if (pulse.name === 'chord' && (pulse.tones || Number.isFinite(pulse.pitch))) {
      // Scores give the whole chord. The recording adapter supplies the
      // strongest pitch class when the harmonic profile changes.
      const key = pulse.tones ? chordKey(pulse.tones) : (Math.round(pulse.pitch / 100) + 120) % 12
      if (!addresses.has(key)) addresses.set(key, addresses.size % 4)
      // Fast harmonic flicker in a recording can otherwise use up a
      // whole palette before its first wash even reaches full strength.
      if (pulse.tones || pulse.t - last >= 2.5) {
        const next = addresses.get(key)
        if (chord !== next || last === -Infinity) last = pulse.t
        chord = next
      }
    }
    const before = phrases.changes.length
    phrases.hear([pulse])
    if (phrases.changes.length > before) {
      const { rules, i } = phrases.changes.at(-1)
      // The direction of the latest revision in Far afield selects one
      // of the three other wells. A clock tick by itself never changes it.
      const { x, y } = rules[i]
      const turn = (Math.atan2(y, x) + 2 * Math.PI) % (2 * Math.PI)
      phrase = (phrase + 1 + Math.floor((turn * 3) / (2 * Math.PI))) % 4
      number++
      phrases.discardPast()
    }
  }
  return {
    hear,
    get number() {
      return number
    },
    pick(mode) {
      return mode === 'chord' ? chord : phrase
    },
  }
}
