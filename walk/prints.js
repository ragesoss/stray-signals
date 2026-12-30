import { chordScore } from '../chords.js'
import { entropyScore, patterns, rotation } from '../entropy.js'

const { min, max } = Math
const noteNames = 'C D♭ D E♭ E F F♯ G A♭ A B♭ B'.split(' ')
const qualities = {
  '0,4,7': '',
  '0,3,7': 'm',
  '0,3,6': 'dim',
  '0,5,7': 'sus4',
  '0,4,7,10': '7',
  '0,4,7,11': 'maj7',
  '0,3,7,10': 'm7',
  '0,2,3,7,10': 'm9',
  '0,2,4,7,10': '9',
}
function chordName(tones) {
  const root = tones[0]
  const notes = tones.map((p) => ((p - root) / 100 + 12) % 12).sort((a, b) => a - b)
  return noteNames[root / 100] + (qualities[notes.join()] ?? '…')
}

// Like Mode Collapse's ByChord with a repeatable first tonic. Equivalent
// voicings have one address. A seventh and its triad have separate plates.
const key = ([root, ...others]) => [root, ...others.sort((a, b) => a - b)].join()
export function prints(score) {
  const book = new Map()
  for (const tones of score?.chords ?? []) {
    if (book.has(key(tones))) continue
    const name = rotation[book.size % rotation.length]
    book.set(key(tones), { name, id: patterns.indexOf(name) + 1, chord: chordName(tones), tones })
  }
  return book
}

// Start the new chord with its own print. Let passing pitches pull toward
// other chords, omitting subsets (E major would always dilute E7). Lean
// toward the next known chord during the last half of the current one.
export function harmony(score, reduced = false) {
  const book = prints(score)
  const follow = chordScore(patterns)
  const play = entropyScore(reduced)
  let current, chords, to
  return (frame) => {
    if (frame.reset) current = undefined
    const pulses = []
    let first = 0
    for (const p of frame.pulses) {
      const here = p.tones && book.get(key(p.tones))
      if (!here) {
        pulses.push(p)
        continue
      }
      if (!current || key(current.tones) !== key(p.tones)) {
        first = pulses.length
        chords = { [here.name]: here.tones }
        for (const { name, tones } of book.values())
          if (!chords[name] && !tones.every((n) => p.tones.includes(n))) chords[name] = tones
      }
      current = p
      to = p.next && book.get(key(p.next))?.name
      if (to === here.name) to = undefined
      for (const pitch of [...p.tones].reverse()) pulses.push({ ...p, pitch })
    }
    const state = play({ ...frame, pulses, values: { pattern: rotation[0], drift: 0.36 } })
    if (current && !reduced) {
      const span = min(2.4, current.duration / 2)
      const x = to ? min(1, max(0, 1 - (current.t + current.duration - frame.t) / span)) : 0
      const pattern = { chords, to, mix: x * x * (3 - 2 * x) }
      state.layers = follow({
        ...frame,
        reset: frame.reset || first > 0,
        pulses: pulses.slice(first),
        values: { pattern },
      })
    }
    return state
  }
}
