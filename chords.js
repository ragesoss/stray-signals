import { collectionScore } from './patterns.js'

// Chord membership is octave equivalent. The host supplies cents, as for a
// pitched pulse. Store a set of semitones per print, independent of voicing.
const tone = (cents) => ((Math.round(cents / 100) % 12) + 12) % 12

export function chordChoice(choice, patterns) {
  const value = choice?.chords
  if (!value || typeof value !== 'object') return
  const chords = {}
  for (const name of Object.keys(value)) {
    if (!patterns.includes(name) || !Array.isArray(value[name])) continue
    const notes = new Set(value[name].filter(Number.isFinite).map(tone))
    if (notes.size >= 2) chords[name] = Array.from(notes, (n) => n * 100).sort((a, b) => a - b)
  }
  if (!Object.keys(chords).length) return
  if (patterns.includes(choice.to) && Number.isFinite(choice.mix))
    return { chords, to: choice.to, mix: Math.max(0, Math.min(1, choice.mix)) }
  return { chords }
}

// Let each sounding pitch vote among the most complete chords containing it.
// C E G gives everything to C major. Add B and E and G split their votes
// with E minor, while C and B each belong to just one complete triad.
function resolve(anchors, held, passing) {
  const notes = new Float64Array(12)
  for (const { pitch, amount } of [...held, ...passing])
    notes[pitch] = Math.max(notes[pitch], amount)
  // A whisper completing a second chord should only take a whisper's
  // share of their common tones. An octave doubling gets no extra votes.
  const votes = anchors.map(({ tones }) => {
    const active = tones.map((n) => notes[n]).filter(Boolean)
    return {
      support: active.length / tones.length,
      strength: active.length ? Math.min(...active) : 0,
      weight: 0,
    }
  })
  let sum = 0
  for (let n = 0; n < 12; n++) {
    if (!notes[n]) continue
    let best = 0
    const matches = []
    anchors.forEach(({ tones }, i) => {
      if (!tones.includes(n) || votes[i].support < best) return
      if (votes[i].support > best) {
        best = votes[i].support
        matches.length = 0
      }
      matches.push(i)
    })
    if (!matches.length) continue
    const total = matches.reduce((s, i) => s + votes[i].strength, 0)
    for (const i of matches) votes[i].weight += notes[n] * (votes[i].strength / total)
    sum += notes[n]
  }
  return sum ? votes.map(({ weight }) => weight / sum) : null
}

// Convolve successive targets with a finite, smooth envelope. A new chord
// can arrive mid-turn without interrupting the previous motion. Evaluate at
// actual attacks and releases, even if the host skipped the frames between.
export function chordScore(patterns) {
  let key, anchors, held, passing, lastChord, turns, last
  return ({ t, pulses, reset, values }, reduced, moves) => {
    const chords = values?.pattern?.chords
    if (!chords) {
      key = undefined
      return
    }
    const next = JSON.stringify(chords)
    if (reset || key !== next || t < last) {
      key = next
      anchors = Object.entries(chords).map(([name, pitches]) => ({
        id: patterns.indexOf(name) + 1,
        tones: pitches.map(tone),
      }))
      held = []
      passing = []
      lastChord = undefined
      turns = [{ at: -Infinity, weights: anchors.map((_, i) => Number(i === 0)) }]
    }
    last = t
    if (reduced) return [{ id: anchors[0].id, weight: 1 }]
    function turn(at) {
      const weights = resolve(anchors, held, passing)
      if (!weights) return
      if (turns.at(-1).at === at) turns.pop()
      turns.push({ at, weights })
    }
    function release(until) {
      while (passing.length && passing[0].end <= until) {
        const at = passing[0].end
        do {
          passing.shift()
        } while (passing[0]?.end === at)
        turn(at)
      }
    }
    for (const p of pulses) {
      if (p.t > t || !Number.isFinite(p.pitch) || !(p.amount > 0) || p.name === 'drum') continue
      release(p.t)
      const note = { pitch: tone(p.pitch), amount: p.amount }
      if (p.name === 'chord') {
        if (p.t !== lastChord) held = []
        lastChord = p.t
        held.push(note)
      } else {
        passing.push({ ...note, end: p.t + Math.max(0.38, p.duration ?? 1.1) })
        passing.sort((a, b) => a.end - b.end)
      }
      turn(p.t)
    }
    release(t)
    const span = 1.8
    while (turns.length > 1 && t - turns[1].at >= span) turns.shift()
    // A host can lean from the live blend to one print. Keep scoring even
    // under a single print so releasing it reveals the current harmony.
    const { to, mix = 0 } = values.pattern
    const targetId = patterns.indexOf(to) + 1
    if (mix === 1) return [{ id: targetId, weight: 1 }]
    const weights = new Float64Array(anchors.length)
    let previous = 0
    for (let i = turns.length - 1; i >= 0; i--) {
      const target = turns[i]
      const x = Math.min(1, (t - target.at) / span)
      const amount = x * x * (3 - 2 * x)
      // The running weights include only newer targets. Keep the signed transfer
      // between each pair, so simultaneous votes for both prints cancel.
      // A single A → B change traces 4*mix*(1-mix), zero at both ends.
      if (moves && previous > 0) {
        for (let a = 0; a < weights.length; a++) {
          for (let b = a + 1; b < weights.length; b++) {
            const net = target.weights[a] * weights[b] - target.weights[b] * weights[a]
            if (net)
              moves.push({
                from: anchors[a].id,
                to: anchors[b].id,
                strength: 4 * net * (amount - previous) * (1 - mix) ** 2,
              })
          }
        }
      }
      for (let j = 0; j < weights.length; j++) weights[j] += (amount - previous) * target.weights[j]
      previous = amount
    }
    // Skip vanishing contributions below the ink table's precision.
    const blend = anchors.map(({ id }, i) => ({ id, weight: weights[i] * (1 - mix) }))
    if (mix) {
      if (moves)
        for (const { id, weight } of blend)
          if (weight && id !== targetId)
            moves.push({ from: id, to: targetId, strength: 4 * weight * mix })
      const target = blend.find((layer) => layer.id === targetId)
      if (target) target.weight += mix
      else blend.push({ id: targetId, weight: mix })
    }
    const layers = blend.filter(({ weight }) => weight > 0.00001)
    const total = layers.reduce((s, l) => s + l.weight, 0)
    for (const layer of layers) layer.weight /= total
    return layers
  }
}

// A chord map steers the same ink and gestures as a manual morph. Retain
// the usual clock, but pause the automatic cycle while following chords.
export function chordCollection(patterns, cycle, reduced) {
  const advance = collectionScore(patterns, cycle, reduced)
  const follow = chordScore(patterns)
  return (frame, moves) => {
    const layers = follow(frame, reduced, moves)
    const state = advance(
      layers ? { ...frame, values: { ...frame.values, pattern: patterns[0] } } : frame,
    )
    if (layers) {
      state.layers = layers
      state.id = layers.reduce((a, b) => (a.weight >= b.weight ? a : b)).id
    }
    return state
  }
}
