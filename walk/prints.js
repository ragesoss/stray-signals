import { chordScore } from '../chords.js'
import { papers } from './paper.js'
import { layersOf } from '../patterns.js'
import { turn } from '../studies/kaleidoblot/turns.js'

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
export function prints(score, study = 'Entropy') {
  const { patterns, rotation } = papers[study]
  const book = new Map()
  for (const tones of score?.chords ?? []) {
    if (book.has(key(tones))) continue
    const name = rotation[book.size % rotation.length]
    book.set(key(tones), { name, id: patterns.indexOf(name) + 1, chord: chordName(tones), tones })
  }
  return book
}

// A note outside the whole chart has no vote in a chord map. Give these
// tones to spare mirrors, in turn from the first root. Keep at least two
// pitch classes in each group so a host can use the same chord map.
export function outside(book) {
  const chords = [...book.values()]
  const spare = papers.Kaleidoblot.rotation.slice(chords.length)
  if (!spare.length || !chords.length) return []
  const heard = new Set(chords.flatMap((entry) => entry.tones))
  const other = Array.from({ length: 12 }, (_, i) => (chords[0].tones[0] + 100 * i) % 1200).filter(
    (n) => !heard.has(n),
  )
  const names = spare.slice(0, Math.floor(other.length / 2))
  return names.map((name, i) => {
    const tones = other.filter((n, j) => j % names.length === i)
    return { name, tones, chord: tones.map((n) => noteNames[n / 100]).join(' ') }
  })
}

// Start the new chord with its own print. Let passing pitches pull toward
// other chords, omitting subsets (E major would always dilute E7). Lean
// toward the next known chord during the last half of the current one.
export function harmony(score, reduced = false, study = 'Entropy', mode) {
  const { patterns, rotation, score: advance } = papers[study]
  const play = advance(reduced)
  if (mode === 'cycle' || patterns.includes(mode)) {
    const pattern = mode === 'cycle' ? undefined : mode
    return (frame) => play({ ...frame, values: { ...frame.values, pattern, drift: 0.36 } })
  }
  const book = prints(score, study)
  const extra = study === 'Kaleidoblot' ? outside(book) : []
  const follow = chordScore(patterns)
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
        for (const { name, tones } of [...book.values(), ...extra])
          if (!chords[name] && !tones.every((n) => p.tones.includes(n))) chords[name] = tones
      }
      current = p
      to = p.next && book.get(key(p.next))?.name
      if (to === here.name) to = undefined
      for (const pitch of [...p.tones].reverse()) pulses.push({ ...p, pitch })
    }
    const state = play({
      ...frame,
      pulses,
      values: { ...frame.values, pattern: rotation[0], drift: 0.36 },
    })
    if (current && !reduced) {
      const span = min(2.4, current.duration / 2)
      const x = to ? min(1, max(0, 1 - (current.t + current.duration - frame.t) / span)) : 0
      const pattern = { chords, to, mix: x * x * (3 - 2 * x) }
      const moves = study === 'Kaleidoblot' ? [] : undefined
      state.layers = follow(
        {
          ...frame,
          reset: frame.reset || first > 0,
          pulses: pulses.slice(first),
          values: { pattern },
        },
        reduced,
        moves,
      )
      // The chart knows the next chord even if its tones were omitted
      // from the current vote (e.g. E on the way out of E7).
      if (moves?.length)
        turn(state, moves, (i) => (patterns[i - 1] === to ? current.next : chords[patterns[i - 1]]))
      state.id = state.layers.reduce((a, b) => (a.weight >= b.weight ? a : b)).id
    }
    return state
  }
}

// Flow can carry one trajectory through two fields. Land on the chord's
// print at its attack and approach the next one over the tail of the chord.
// The same chords take the same route regardless of melody or paint rate.
export function flowHarmony(score, reduced = false, mode) {
  const book = prints(score, 'Flow')
  const play = papers.Flow.score(reduced)
  let current
  return (frame) => {
    if (frame.reset) current = undefined
    for (const p of frame.pulses) if (p.tones) current = p
    const first = papers.Flow.rotation[0]
    let pattern = first
    if (papers.Flow.patterns.includes(mode)) pattern = mode
    else if (!reduced && mode === 'cycle') pattern = undefined
    else if (!reduced && current) {
      const from = book.get(key(current.tones))?.name ?? first
      const to = current.next && book.get(key(current.next))?.name
      const span = min(4.8, current.duration * 0.75)
      const x = span ? min(1, max(0, 1 - (current.t + current.duration - frame.t) / span)) : 0
      pattern = to && from !== to ? { from, to, mix: x * x * (3 - 2 * x) } : from
    }
    const state = play({ ...frame, values: { pattern, drift: 0.36 } })
    state.layers = layersOf(state)
    return state
  }
}
