// Entropy, Flow and Kaleidoblot compare the same four sections of a performance.
// Each print interprets those differences in its own drawing rules.
import { positions, same, tick, ticks, trackMelody } from './melody.js'
const { sin, cos, tanh, PI, sqrt, abs, min, max, floor } = Math
const tau = 2 * PI
function difference(a, b) {
  const pitch = abs(a.pitch - b.pitch) / 100
  const rhythm = abs(a.length - b.length) / max(a.length, b.length)
  return min(1, 0.35 * rhythm + 0.85 * tanh(pitch / 3))
}

// Project the melody in four sections. Pitch around the octave locates
// centres. Higher harmonics of the line respond to register, displacement,
// articulation and syncopation. Always sum in score order, so rewriting
// the same passage by different routes gives exactly the same print.
function measure(written, played, size) {
  const parts = Array.from({ length: 4 }, () => ({
    x: 0,
    y: 0,
    tilt: 0,
    pitch: 0,
    reach: 0,
    curl: 0,
    weight: 0,
    count: 0,
  }))
  const positions = [...new Set([...written.keys(), ...played.keys()])].sort((a, b) => a - b)
  let previous
  for (const pos of positions) {
    const phase = (pos * 4) / size
    const r = parts[floor(phase)]
    const a = written.get(pos),
      b = played.get(pos)
    r.count += Number(!!a) + Number(!!b)
    if (a && b) {
      previous = undefined
      if (same(a, b)) continue
      r.weight += 2 * difference(a, b)
    } else if (previous && !!previous.a !== !!a && pos - previous.pos < ticks / 4) {
      // An adjacent omission and insertion may be the same note displaced
      // by a fraction of a beat. Keep both actual positions in the drawing.
      const late = ((pos - previous.pos) * 4) / ticks
      const cost = late + (1 - late) * difference(previous.note, a ?? b)
      previous.part.weight += cost - 1
      r.weight += cost
      previous = undefined
    } else {
      r.weight++
      previous = { pos, part: r, a, note: a ?? b }
    }
    function add(note, sign) {
      if (!note) return
      const p = note.pitch / 100,
        d = note.length / ticks
      const angle = tau * (phase + p / 12)
      const strength = sign * sqrt(min(3, d) + 0.35)
      r.x += strength * cos(angle)
      r.y += strength * sin(angle)
      r.tilt += strength * sin(2 * angle + 0.21 * p)
      r.pitch += strength * cos(0.26 * p - tau * phase)
      r.reach += sign * (0.65 + cos(angle + (tau * pos) / ticks) - 0.6 * d)
      r.curl += strength * sin(3 * angle - 0.7 * d + (tau * pos) / ticks)
    }
    add(a, -1)
    add(b, 1)
  }
  return parts.map((r) => {
    const scale = 1 / sqrt(max(1, r.count * 0.45))
    return {
      x: tanh(r.x * scale),
      y: tanh(r.y * scale),
      tilt: PI * tanh(r.tilt * scale),
      pitch: tanh(r.pitch * scale),
      reach: 0.5 + 0.5 * tanh(r.reach * scale),
      curl: tanh(r.curl * scale),
      weight: r.count ? min(1, max(0, r.weight / r.count)) : 0,
    }
  })
}

// Offline comparisons keep the complete timeline. A mounted study retains
// just the transitions that can still be seen and their starting state.
export function memory(score, span = 1, binding = score) {
  const line = trackMelody({ written: score, binding, secondsPerBeat: score.seconds })
  return impression(line, 0.7 * span)
}

function impression(line, width) {
  const { beats } = line.written
  const size = tick(beats)
  const written = positions(line.binding, beats)
  const home = measure(written, written, size)
  const opening =
    line.binding === line.initial ? home : measure(written, positions(line.initial), size)
  const changes = []
  function changed(t, played) {
    const rules = measure(written, played, size)
    changes.push({ t, rules: rules.some((r) => r.weight) ? rules : home })
  }
  function hear(batch) {
    line.hear(batch, changed)
  }
  function count(t) {
    let lo = 0,
      hi = changes.length
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (changes[mid].t <= t) lo = mid + 1
      else hi = mid
    }
    return lo
  }
  // Smooth successive replacements with overlapping finite envelopes.
  // The target has no accumulated drift. It can return all the way home.
  function at(t) {
    let i = count(t) - 1
    if (i < 0) return opening
    if (t - changes[i].t >= width) return changes[i].rules
    const result = home.map(() => ({}))
    let previous = 0
    for (; i >= -1; i--) {
      const x = i < 0 ? 1 : min(1, (t - changes[i].t) / width)
      const amount = x * x * (3 - 2 * x)
      const rules = i < 0 ? opening : changes[i].rules
      for (let j = 0; j < 4; j++) {
        for (const key in rules[j])
          result[j][key] = (result[j][key] ?? 0) + (amount - previous) * rules[j][key]
      }
      if (x === 1) break
      previous = amount
    }
    return result
  }
  return { home, hear, at, count, changes, changed }
}

export function printMelody(line) {
  const width = 2.8
  const plan = impression(line, width)
  return {
    changed: plan.changed,
    apply(frame) {
      const before = plan.count(frame.t - width)
      if (before > 1) plan.changes.splice(0, before - 1)
      const rules = plan.at(frame.t)
      if (rules.some((r) => r.weight > 0)) frame.variation = rules
      else delete frame.variation
    },
  }
}
