// A small projection of Mode Collapse's melody_walk.py output. Keep note
// identities across insertions and moves. The host owns the score and audio.
const row = ({ id, beat, beats, midi }) => [id, beat, beats, midi]
const notes = (score) => score.notes.filter((note) => note.how !== 'double').map(row)

// An unedited Mode Collapse tune, or a compact chart like slipway.json.
// Use the main line only. The separate pickup precedes the repeating form.
const intervals = {
  '': [0, 4, 7],
  m: [0, 3, 7],
  7: [0, 4, 7, 10],
  m7: [0, 3, 7, 10],
  maj7: [0, 4, 7, 11],
  9: [0, 4, 7, 10, 2],
  m9: [0, 3, 7, 10, 2],
  dim: [0, 3, 6],
  sus4: [0, 5, 7],
}
function pitches(symbol) {
  const [, letter, accidental, quality] = /^([A-G])([b#]?)(.*)$/.exec(symbol) ?? []
  if (!letter || !Object.hasOwn(intervals, quality)) throw Error('Unknown chord ' + symbol)
  const root = 'C D EF G A B'.indexOf(letter) + { '#': 1, b: -1, '': 0 }[accidental]
  return intervals[quality].map((n) => (n + root + 12) % 12)
}

export function readTune(tune) {
  const metre = tune.metre ?? 4
  const notes = tune.melody ?? tune.notes
  const chart = tune.chart ?? [tune.chords]
  const bars = chart.flatMap((line) =>
    line
      .split('|')
      .map((bar) => bar.trim())
      .filter(Boolean),
  )
  if (!bars.length || !notes?.length || notes.length > 512 || metre * bars.length > 256)
    throw Error('Choose a melody with a chord chart of up to 256 beats and 512 notes.')
  const chords = []
  for (const [bar, text] of bars.entries()) {
    const symbols = text.split(/\s+/)
    const duration = metre / symbols.length
    for (const [i, symbol] of symbols.entries()) {
      if (symbol === '/' && chords.length) chords.at(-1)[1] += duration
      else chords.push([bar * metre + i * duration, duration, pitches(symbol)])
    }
  }
  return {
    name: tune.name,
    credit: typeof tune.credit === 'string' ? tune.credit : tune.credit?.text,
    metre,
    beats: bars.length * metre,
    tempo: tune.bpm ?? tune.tempo ?? 108,
    chords,
    notes: notes.map(([at, length, midi], i) => [String(i), at, length, midi]),
    steps: [],
  }
}

export function readWalk(walk) {
  const source = walk.checkpoints?.[0]
  if (
    !source ||
    !source.notes.length ||
    source.beats > 128 ||
    source.beats < 1 ||
    walk.steps.length > 256 ||
    !walk.steps.length ||
    walk.settings.chords !== 'fixed'
  )
    throw Error('Choose a fixed-chord melody walk with 1–128 beats and 1–256 edits.')
  const { name, credit, beats, tempo, metre } = source
  const chords = source.chords.map((c) => [c.beat, c.beats, c.pitches])
  function branch({ steps }) {
    return steps.map(({ edit }) => {
      const before = edit.fragments.flatMap((f) => f.before).filter((n) => n.how !== 'double')
      const after = edit.fragments.flatMap((f) => f.after).filter((n) => n.how !== 'double')
      return [edit.family, edit.description, before.map((n) => n.id), after.map(row)]
    })
  }
  return {
    name,
    credit: credit?.text,
    beats,
    metre,
    tempo: tempo || 108,
    chords,
    notes: notes(source),
    steps: branch(walk),
    fork: walk.fork && branch(walk.fork),
    split: walk.settings.fork,
  }
}

export function versions(piece, alternate = false) {
  const { beats, tempo, metre, chords } = piece
  const valid = (at, length) =>
    Number.isFinite(at) &&
    at >= 0 &&
    at < beats &&
    Number.isFinite(length) &&
    length > 0 &&
    length <= beats
  const pitch = (p) => Number.isInteger(p) && p >= 0 && p <= 127
  if (
    !(
      Number.isFinite(tempo) &&
      tempo >= 30 &&
      tempo <= 240 &&
      Number.isFinite(beats) &&
      Number.isInteger(metre) &&
      metre > 0
    ) ||
    chords.length > 128 ||
    !chords.every(([at, length, ps]) => valid(at, length) && ps.length && ps.every(pitch))
  )
    throw Error('This walk needs a regular beat, a tempo of 30–240 BPM and playable chords.')
  const steps =
    alternate && piece.fork ? piece.steps.slice(0, piece.split).concat(piece.fork) : piece.steps
  let line = new Map()
  function write(rows) {
    for (const [id, at, length, midi] of rows) {
      if (!valid(at, length) || !pitch(midi) || typeof id !== 'string')
        throw Error('Use a melody without a pickup before the first bar.')
      line.set(id, { id, at, length, midi })
    }
    if (line.size > 512) throw Error('Choose a shorter melody.')
    return Array.from(line.values()).sort((a, b) => a.at - b.at)
  }
  const all = [{ notes: write(piece.notes), changes: [], description: 'Opening score' }]
  for (const [family, description, remove, insert] of steps) {
    const parent = line
    line = new Map(parent)
    for (const id of remove) line.delete(id)
    const notes = write(insert)
    const changes = []
    for (const id of new Set([...remove, ...insert.map((n) => n[0])])) {
      const a = parent.get(id),
        b = line.get(id)
      if (a && b && a.at === b.at && a.midi === b.midi && a.length === b.length) continue
      changes.push({ a, b })
    }
    all.push({ notes, changes, family, description })
  }
  return all
}

// Melody, accompaniment and drawing share these exact onsets. Pitches for
// the studies are cents from middle C. Only the host uses the MIDI voicing.
const tones = (notes) => notes.map((p) => (p % 12) * 100)
export function phrase(piece, version) {
  const seconds = 60 / piece.tempo
  const events = []
  const add = (name, beat, duration, midi, amount, source = name) => {
    if (beat < piece.beats)
      events.push({
        name,
        t: beat * seconds,
        duration: Math.min(piece.beats - beat, duration) * seconds,
        pitch: (midi[0] - 60) * 100,
        midi,
        amount,
        source,
      })
  }
  for (let i = 0; i < piece.beats * 4; i++)
    events.push({ name: 'clock', beats: 0.25, t: (i / 4) * seconds })
  for (const [i, [beat, length, ps]] of piece.chords.entries()) {
    const root = ps[0] % 12
    const chord = ps.map((p) => 48 + (p % 12) + (p % 12 < root ? 12 : 0))
    add('chord', beat, length, chord, 0.52)
    events.at(-1).tones = tones(ps)
    events.at(-1).next = tones(piece.chords[(i + 1) % piece.chords.length][2])
    add('bass', beat, length * 0.68, [36 + root], 0.82)
    if (length > 2.75) add('pluck', beat + 2.5, 0.42, [chord[1] ?? chord[0]], 0.48)
  }
  for (let i = 1; i < piece.beats; i += piece.metre === 3 ? 3 : 2)
    add('drum', i, 0.12, [50], 0.35, 'rim')
  for (const note of version.notes)
    add('melody', note.at, note.length, [note.midi], note.at % 1 === 0 ? 0.92 : 0.74)
  return events.sort((a, b) => a.t - b.t)
}

export function scoreOf(piece) {
  return {
    seconds: 60 / piece.tempo,
    beats: piece.beats,
    chords: piece.chords.map(([, , ps]) => tones(ps)),
    notes: piece.notes.map(([, at, length, midi]) => [
      at,
      Math.min(length, piece.beats - at),
      (midi - 60) * 100,
    ]),
  }
}

// Play one opening pass and sixteen returns. The fork and the control
// (repeat the unedited line) keep the same accompaniment and pulse times
// for every voice except melody.
export function performanceOf(piece, route) {
  const all = versions(piece, route === 'fork')
  const period = (piece.beats * 60) / piece.tempo
  const turns = all.length === 1 ? 4 : Math.min(16, all.length - 1)
  const passes = [],
    events = []
  for (let i = 0; i <= turns; i++) {
    // A short take over the unchanged chart, the same take again, then
    // back to the written line. Use the editor's existing early variations.
    const take = i % 4 === 1 || i % 4 === 2
    const step =
      route === 'repeat'
        ? 0
        : route === 'takes'
          ? take
            ? Math.min(all.length - 1, 2 + Math.floor(i / 4) * 2)
            : 0
          : Math.round(((all.length - 1) * i) / turns)
    passes.push({ step, t: i * period })
    for (const event of phrase(piece, all[step])) events.push({ ...event, t: i * period + event.t })
  }
  // The chart is available to the player before the first attack. Never
  // substitute an edited checkpoint or a transcription of the first pass.
  events[0].score = scoreOf(piece)
  const finalChord = events.findLast((e) => e.name === 'chord')
  if (finalChord) delete finalChord.next
  // Close the final measure, including any missing attacks at the end.
  events.push({ name: 'clock', beats: 0.25, t: (turns + 1) * period })
  return { events, passes, duration: (turns + 1) * period + 3, period }
}
