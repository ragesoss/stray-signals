// Two memories with different lifetimes. The first few dozen notes give
// the sheet its proportions. The four changing phrases still move through it.
import { listen } from './walk/listen.js'

const { abs, min, max, round, sin, PI } = Math
const clamp = (x) => min(1, max(0, x))
const octave = (a, b) => abs(a - b - 12 * round((a - b) / 12))

function lineOf(notes) {
  // If a pedal keeps answering the lead, follow the moving voice. Test
  // both parities. A repeated phrase on both sides is not a pedal.
  if (notes.length < 16) return notes
  const repeats = [0, 0]
  for (let i = 2; i < 16; i++) if (octave(notes[i], notes[i - 2]) < 0.5) repeats[i % 2]++
  const side = repeats[0] > repeats[1] ? 0 : 1
  if (repeats[side] < 5 || repeats[1 - side] > 2) return notes
  return notes.filter((_, i) => i % 2 !== side)
}

function contour(notes) {
  const line = lineOf(notes).slice(0, 40)
  let rise = 0,
    wide = 0,
    steps = 0,
    smallThirds = 0,
    largeThirds = 0
  for (let i = 1; i < line.length; i++) {
    const d = line[i] - line[i - 1]
    const gap = octave(line[i], line[i - 1])
    rise += Math.sign(d) * min(1, abs(d))
    steps += clamp(1 - abs(gap - 2))
    smallThirds += clamp(1 - abs(gap - 3))
    largeThirds += clamp(1 - abs(gap - 4))
    wide += clamp(gap - 2)
  }
  // Weigh the thirds that recur above a common pitch. The comparison
  // is independent of register. A third with notes a semitone to
  // either side also distinguishes a run of steps from a broken chord.
  const counts = Array(12).fill(0)
  for (const pitch of line) counts[((round(pitch) % 12) + 12) % 12] += 1 / line.length
  const colour = counts.reduce(
    (sum, v, i) =>
      sum + v * (v + counts[(i + 7) % 12]) * (counts[(i + 4) % 12] - counts[(i + 3) % 12]),
    0,
  )
  const neighbours = counts.reduce(
    (sum, v, i) => sum + v * counts[(i + 4) % 12] * counts[(i + 5) % 12],
    0,
  )
  const n = max(1, line.length - 1)
  const confidence = clamp((line.length - 1) / 25)
  return {
    climb: confidence * clamp(0.5 + rise / n),
    leaps: (confidence * wide) / n,
    strides: (confidence * steps) / n,
    thirds:
      confidence *
      clamp(0.5 + (largeThirds - smallThirds) / n + 20 * colour + 42 * (neighbours - 0.004)),
  }
}

// Hear the accompaniment independently of lead density and visual phrase
// length. Measure positions on the beat, including off-grid attacks. A clock
// alone cannot close the window or start a visual change.
function opening() {
  const notes = []
  let clock,
    origin,
    beat = 0.5,
    position = 0,
    melody
  let bass = 0,
    chords = 0,
    length = 0,
    durationCount = 0
  let back = 0,
    halves = 0,
    quarters = 0,
    sub = 0,
    drums = 0,
    span = 0
  function hear(p) {
    if (p.name === 'clock') {
      if (span >= 64) return
      if (clock != null && p.t > clock) {
        position += p.beats ?? 1
        beat = max(0.15, min(2, (p.t - clock) / (p.beats ?? 1)))
      }
      clock = p.t
      return
    }
    if (p.name === 'melody' && Number.isFinite(p.pitch) && notes.length < 80) {
      notes.push(p.pitch / 100)
      melody = undefined
    }
    if (span >= 64) return
    origin ??= p.t
    const at = clock == null ? (p.t - origin) / beat : position + (p.t - clock) / beat
    span = min(64, max(span, at))
    if (at >= 64) return
    if (p.name === 'bass') {
      bass++
      halves += sin(PI * at) ** 2
      sub += sin(2 * PI * at) ** 2
      if (Number.isFinite(p.duration)) {
        durationCount++
        length += clamp(p.duration / (3 * beat))
      }
    } else if (p.name === 'chord') {
      chords++
      back += sin(PI * at) ** 2
      quarters += sin(2 * PI * at) ** 2
    } else if (p.name === 'drum') drums++
  }
  function read(old, next, elapsed) {
    const beats = max(12, span)
    // Once the four voices of the drawing are established, a succession
    // of short phrases shares the turn a single long phrase could make.
    // The note still draws immediately. A rest starts no movement.
    const turn = old.weight ? clamp(elapsed / 9) : 1
    const move = (key) => (turn === 1 ? next[key] : old[key] + turn * (next[key] - old[key]))
    const distance =
      0.44 * abs(next.pitch - old.pitch) +
      0.64 * abs(next.curl - old.curl) +
      0.52 * abs(next.tilt - old.tilt) +
      0.28 * abs(next.y - old.y) +
      0.22 * next.reach
    return {
      ...(melody ??= contour(notes)),
      sample: 1,
      x: move('x'),
      y: move('y'),
      tilt: move('tilt'),
      pitch: move('pitch'),
      curl: move('curl'),
      reach: move('reach'),
      // Distance through changing phrases, even when successive turns
      // cancel. Keep the first revision at the opening field.
      arc: old.weight ? old.arc + turn * distance : 0,
      sustain: durationCount ? length / durationCount : 0.5,
      bassRate: clamp(bass / (3 * beats)),
      chordRate: clamp(chords / (3 * beats)),
      bassOff: halves / max(1, bass),
      chordOff: back / max(1, chords),
      bassSplit: sub / max(1, bass),
      chordSplit: quarters / max(1, chords),
      backbeat: clamp(drums / beats),
      heard: clamp(span / 32),
    }
  }
  return { hear, read }
}

export function listenHarmonium(pulses, span) {
  return listen(pulses, span, opening())
}
