import { harmony, mix, screen, names, pc, medium, spacing } from './palette.js'
export function colours(options = {}) {
  const { home = 3, mono } = options
  const { swatch } = harmony(options)
  const paper = options.model === 'both' ? harmony({ ...options, model: 'cmyk' }).swatch : swatch
  // In the one-ink study, all strokes use the tonic.
  return { m: swatch(0), s: paper(mono ? 0 : home), dot: swatch(0), other: paper(0) }
}
export function spelling(tonic, interval, degree) {
  const letters = 'CDEFGAB',
    letter = (letters.indexOf(names[pc(tonic)][0]) + degree - 1) % 7
  const delta = pc(tonic + interval - [0, 2, 4, 5, 7, 9, 11][letter] + 6) - 6
  return letters[letter] + (delta < 0 ? '♭' : '♯').repeat(Math.abs(delta))
}

// Sorted Stray Signals pulses in seconds, with pitch in cents from C4.
// A direct seek evaluates just the attacks still visible at that instant.
const lane = { bass: 0, chord: 1, melody: 2, pluck: 2 }
const span = 3.2,
  tail = 0.75
export const historySeconds = span + tail
export function paintAt(pulses, t) {
  let lo = 0,
    hi = pulses.length
  while (lo < hi) {
    const mid = (lo + hi) >>> 1
    if (pulses[mid].t < t - span - tail) lo = mid + 1
    else hi = mid
  }
  const waves = []
  for (let i = lo; i < pulses.length && pulses[i].t <= t; i++) {
    const p = pulses[i]
    if (!Object.hasOwn(lane, p.name) || !Number.isFinite(p.pitch) || !(p.amount > 0)) continue
    const age = t - p.t
    if (age >= span + tail) continue
    // A scored chord already has a voicing. Route its three notes down
    // the three pens together. A detected chord may have just one pitch.
    const pitches =
      p.name === 'chord'
        ? (p.midi?.map((n) => pc(n)) ?? p.tones?.map((c) => pc(c / 100)))
        : undefined
    const chord = pitches?.length >= 3 ? pitches.slice(0, 3) : undefined
    waves.push({
      chord,
      age,
      note: pc(p.pitch / 100),
      voice: lane[p.name],
      strength: Math.min(1, Math.sqrt(p.amount) * 1.2),
    })
  }
  return waves
}

// Chord maps in Entropy and Kaleidoblot receive one pulse per pitch.
// Assign simultaneous chord tones after merging the history so that a
// voicing split across host frames still reaches the same three pens.
export function logoWaves(history, t) {
  const waves = paintAt(history, t)
  const chords = new Map()
  for (const wave of waves) {
    if (wave.voice !== 1 || wave.chord) continue
    if (!chords.has(wave.age)) chords.set(wave.age, [])
    chords.get(wave.age).push(wave)
  }
  for (const notes of chords.values()) {
    if (notes.length < 3) continue
    for (let i = 0; i < notes.length; i++) notes[i].voice = Math.min(2, i)
  }
  return waves
}

export function pigments(options, notes) {
  if (options.model === 'both') {
    const paints = Object.fromEntries(
      ['m', 's'].map((side) => [
        side,
        pigments({ ...options, model: medium(options.model, side) }, notes),
      ]),
    )
    return (voice, t, side, waves, raw) => paints[side](voice, t, side, waves, raw)
  }
  const { tonic = 9, collapse = 0, leap = 7 } = options
  const { at, meeting } = harmony(options)
  const held = options.voices === true
  // Collapse pulls both outer colours into the third. Interpolate the
  // voices themselves, not a walk across unrelated pitch classes.
  const points = notes.map((chord, k) => {
    const root = held || k % 2 === 0 ? 0 : leap
    const centre = at(held ? notes[0][1] : chord[1])
    return k === 4
      ? chord.map(() => at(0))
      : [mix(at(root), centre, collapse), centre, mix(at(root + 7), centre, collapse)]
  })
  const three = !!spacing[options.style ?? 'triad']
  return (voice, t, side, waves, raw = false) => {
    const i = Math.min(3, Math.floor(t))
    // Hold each ink over the note, then hand it to the next voice.
    const phase = three ? Math.min(1, Math.max(0, (t - i - 0.26) / 0.48)) : t - i
    const f = (1 - Math.cos(Math.PI * phase)) / 2
    const amount = held && i === 3 ? Math.max(0, (t - 3.35) / 0.65) ** 1.5 : f
    let colour = mix(points[i][voice], points[i + 1][voice], amount)
    if (waves?.length) {
      const delay = ((side === 'm' ? t : options.solo ? 4 - t : 8 - t) * span) / 8
      let sum = 0
      const total = colour.map(() => 0)
      for (const w of waves) {
        const life = (w.age - delay) / tail
        if (life <= 0 || life >= 1) continue
        const weight =
          w.strength * Math.sin(Math.PI * life) ** 2 * (w.chord || voice === w.voice ? 1 : collapse)
        if (!weight) continue
        sum += weight
        let hit = at((w.chord?.[voice] ?? w.note) - tonic)
        if (w.chord && collapse) hit = mix(hit, at(w.chord[1] - tonic), collapse)
        for (let j = 0; j < total.length; j++) total[j] += weight * hit[j]
      }
      if (sum) {
        colour = mix(
          colour,
          total.map((x) => x / sum),
          Math.min(1, sum),
        )
        // A small highlight keeps repeated notes visible even when a
        // pitch already matches its pen. Never tint the tonic at the join.
        if (options.accent) {
          const paper = options.model === 'cmyk'
          const edge = colour.length === 4 ? [0, 0, 0, 1] : colour.map(() => (paper ? 0 : 255))
          colour = mix(colour, edge, options.accent * Math.min(1, sum))
        }
      }
    }
    // The tonic stays fixed at the join even under a live attack.
    const result = t >= 4 ? meeting : mix(colour, meeting, Math.max(0, (t - 3.6) / 0.4) ** 1.6)
    return raw ? result : screen(result)
  }
}
