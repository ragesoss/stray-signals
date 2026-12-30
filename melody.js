// One repeating, monophonic line. The host supplies beat positions and
// pitches in cents, independently of its audio voicing and drawing choice.
export const ticks = 960
export const tick = (beat) => Math.round(ticks * beat)
const slot = (length, pitch) => ({ length: Math.max(1, tick(length)), pitch })
export const same = (a, b) => a?.pitch === b?.pitch && a?.length === b?.length

function copy(line) {
  if (
    !Number.isFinite(line?.beats) ||
    !Number.isSafeInteger(tick(line.beats)) ||
    tick(line.beats) < 1 ||
    !Array.isArray(line.notes)
  )
    throw TypeError('Expected a melody with a positive beat count and notes.')
  const notes = line.notes
    .map((note) => {
      if (!Array.isArray(note)) throw TypeError('Expected [beat, length, cents].')
      const [at, length, pitch] = note
      if (![at, length, pitch].every(Number.isFinite) || at < 0 || at >= line.beats || length <= 0)
        throw RangeError(
          'Expected a note in the repeating melody with positive length and finite pitch.',
        )
      return Object.freeze([at, length, pitch])
    })
    .sort((a, b) => a[0] - b[0])
  return Object.freeze({ beats: line.beats, notes: Object.freeze(notes) })
}

export function positions(line, beats = line.beats) {
  const scale = beats / line.beats
  return new Map(
    line.notes.map(([at, length, pitch]) => [
      Math.min(tick(beats) - 1, tick(scale * at)),
      slot(scale * length, pitch),
    ]),
  )
}

// Studies can observe each replacement in order, even if many attacks have
// arrived in one frame. Only the current line belongs to the shared memory.
// A study decides whether it needs a longer trail of its own.
export function trackMelody({ written: source, binding: reference, played: take, secondsPerBeat }) {
  const written = copy(source)
  const binding = reference && reference !== source ? copy(reference) : written
  const initial = take ? copy(take) : written
  if (initial.beats !== written.beats)
    throw RangeError('The played melody must have the written beat count.')
  if (secondsPerBeat != null && !(Number.isFinite(secondsPerBeat) && secondsPerBeat > 0))
    throw RangeError('Expected positive seconds per beat.')
  const size = tick(written.beats)
  let played, pending, index, start, snapshot
  function reset() {
    played = positions(initial)
    pending = [...played.keys()]
    index = start = 0
    snapshot = undefined
  }
  reset()
  function read() {
    if (!snapshot) {
      const notes = [...played]
        .sort(([a], [b]) => a - b)
        .map(([pos, n]) => Object.freeze([pos / ticks, n.length / ticks, n.pitch]))
      snapshot = Object.freeze({
        written,
        binding,
        played: Object.freeze({ beats: written.beats, notes: Object.freeze(notes) }),
      })
    }
    return snapshot
  }
  function hear(batch, changed) {
    function replace(t, pos, note) {
      if (same(played.get(pos), note)) return
      if (note) played.set(pos, note)
      else played.delete(pos)
      snapshot = undefined
      changed?.(t, played)
    }
    function cross(t, at) {
      while (index < pending.length && start + pending[index] < at) replace(t, pending[index++])
    }
    for (const p of batch) {
      if (p.name !== 'clock' && p.name !== 'melody') continue
      const at = tick(p.position ?? (secondsPerBeat ? p.t / secondsPerBeat : NaN))
      if (!Number.isSafeInteger(at) || at < start) continue
      // Crossing an unplayed onset confirms a rest. A clock at the
      // onset itself can still be followed by the corresponding note.
      cross(p.t, at)
      if (at >= start + size) {
        pending = [...played.keys()].sort((a, b) => a - b)
        index = 0
        start = Math.floor(at / size) * size
        cross(p.t, at)
      }
      if (p.name !== 'melody' || !(p.amount > 0) || !Number.isFinite(p.pitch)) continue
      const pos = at - start
      if (pending[index] === pos) index++
      const duration =
        secondsPerBeat && p.duration > 0
          ? p.duration / secondsPerBeat
          : (played.get(pos)?.length ?? ticks) / ticks
      replace(p.t, pos, slot(p.length ?? duration, p.pitch))
    }
  }
  return { written, binding, initial, hear, reset, read }
}

// Feed one study its interpretation of a shared melody. Only plain data
// prepared by the study crosses the worker boundary. The full line stays
// available to the host without copying it on every animation frame.
export function bindMelody(input, interpret, reduced) {
  const line = trackMelody(input)
  let study = interpret(line)
  return {
    read: line.read,
    apply(frame) {
      if (frame.reset) {
        line.reset()
        study = interpret(line)
      }
      line.hear(frame.pulses, reduced ? undefined : study.changed)
      study.apply(frame)
    },
  }
}
