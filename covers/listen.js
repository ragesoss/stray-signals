import { trackMelody, positions, tick, ticks, same } from '../melody.js'

// Unit of pitch at this boundary is one cent. Keep pickups in their written
// order for the opening, but put them at the loop's end for the listener.
export function loopScore({ beats, notes }) {
  return {
    beats,
    notes: notes.map(([a, d, p]) => [a < 0 ? a + beats : a, d, p]).sort((a, b) => a[0] - b[0]),
  }
}

function departures(written, played, beats) {
  const marks = []
  // Integrate the difference along the line. A displaced attack only
  // occupies the beats it actually displaced, not two whole wrong notes.
  const size = tick(beats),
    boundaries = new Set([0, size])
  for (const line of [written, played])
    for (const [at, n] of line) {
      boundaries.add(at)
      boundaries.add(Math.min(size, at + n.length))
    }
  const cuts = [...boundaries].sort((a, b) => a - b)
  let a,
    b,
    mass = 0
  for (let i = 0; i < cuts.length - 1; i++) {
    const at = cuts[i]
    if (a?.end <= at) a = null
    if (b?.end <= at) b = null
    if (written.has(at)) a = { ...written.get(at), at, end: at + written.get(at).length }
    if (played.has(at)) b = { ...played.get(at), at, end: at + played.get(at).length }
    if (a?.pitch === b?.pitch && a?.at === b?.at) continue
    const width = (cuts[i + 1] - at) / size
    const jump = a && b ? (b.pitch - a.pitch) / 100 : 0
    const value = !a
      ? 1
      : !b
        ? -1
        : jump
          ? Math.sign(jump) * Math.min(1, 0.38 + 0.11 * Math.abs(jump))
          : Math.sign(b.at - a.at) * Math.min(0.38, Math.abs(b.at - a.at) / ticks)
    mass += Math.abs(value) * width
    marks.push({ start: at / size, width, value, pitch: (b ?? a).pitch / 100, jump })
  }
  return { marks, amount: Math.min(1, mass / 0.55) }
}

export function listener({ written, secondsPerBeat }) {
  const track = trackMelody({ written, secondsPerBeat })
  const original = positions(track.written),
    sounding = new Map(original),
    pending = new Map()
  const beats = written.beats
  const underBeat = secondsPerBeat ?? 0.45
  const keys = [...original.keys()]
  let current = { amount: 0, marks: [] },
    deep = current,
    next = -Infinity
  let last = -Infinity,
    position = 0,
    peak = 0,
    leading = 0,
    bass = -Infinity,
    chord = -Infinity,
    held = 0
  const hitAt = (t) => {
    const age = t - last
    return age >= 3
      ? 0
      : Math.exp(-age * 1.6) * (leading + (peak - leading) * (1 - Math.exp(-age * 16)))
  }
  function advance(t) {
    if (t >= next && deep !== current) {
      deep = current
      next = Number.isFinite(next) ? next + 2.4 : t + 2.4
    }
  }
  function changed(t, played) {
    const before = current
    current = departures(original, played, beats)
    const difference = Math.abs(current.amount - before.amount) * Math.max(1, original.size)
    leading = hitAt(t)
    peak = Math.min(1.25, leading + 0.24 + 0.24 * Math.min(1.6, difference))
    last = t
    // Clear both layers as soon as the whole turn agrees.
    if (!current.marks.length) {
      deep = current
      next = -Infinity
    } else if (t >= next) {
      deep = current
      next = t + 2.4
    }
  }
  function due(t, at) {
    for (const [pos, entry] of pending)
      if (at >= entry.until - 1e-7) {
        sounding.set(pos, entry.note)
        pending.delete(pos)
        changed(t, sounding)
      }
  }
  function hear(pulses) {
    for (const p of pulses) {
      if (p.ghost || p.double || p.line?.double || p.source === 'echo') continue
      if (p.name === 'bass' && p.amount > 0) bass = p.t
      if (p.name === 'chord' && p.amount > 0) {
        chord = p.t
        held = p.duration ?? 1
      }
      if (p.name !== 'clock' && p.name !== 'melody') continue
      if (p.name === 'melody' && (!(p.amount > 0) || !Number.isFinite(p.pitch))) continue
      let at = p.position ?? (secondsPerBeat ? p.t / secondsPerBeat : NaN)
      if (!Number.isFinite(at) || at < 0) continue
      position = (at % beats) / beats
      // An onset is still possible until the timing tolerance has passed.
      // Snap only to a nearby written slot. Do not quantise intentional moves.
      const jitter = 0.004 / underBeat
      advance(p.t)
      due(p.t, at)
      const start = Math.floor(at / beats) * beats
      if (p.name === 'clock') at = Math.max(0, at - jitter)
      else {
        const near = keys.find((k) => Math.abs(at - start - k / ticks) <= jitter)
        if (near != null) at = start + near / ticks
        else if (start + beats - at <= jitter && original.has(0)) at = start + beats
      }
      const slot = original.get(tick(at) % tick(beats))
      let len = p.length ?? (secondsPerBeat ? p.duration / secondsPerBeat : undefined)
      if (slot && Math.abs(len - slot.length / ticks) <= jitter) len = slot.length / ticks
      track.hear([{ ...p, position: at, length: len }], (t, line) => {
        // A different release cannot be heard yet at the attack.
        for (const pos of new Set([...line.keys(), ...sounding.keys()])) {
          const a = sounding.get(pos),
            b = line.get(pos)
          if (same(a, b) || (b && pending.get(pos)?.note === b)) continue
          if (
            a &&
            b &&
            a.pitch === b.pitch &&
            a.length !== b.length &&
            tick(at) % tick(beats) === pos
          ) {
            pending.set(pos, { note: b, until: at + Math.min(a.length, b.length) / ticks })
            continue
          }
          pending.delete(pos)
          if (b) sounding.set(pos, b)
          else sounding.delete(pos)
          changed(t, sounding)
        }
      })
    }
  }
  return {
    hear,
    read: track.read,
    at(t) {
      return {
        position,
        amount: current.amount,
        marks: current.marks,
        deep: t >= next ? current : deep,
        hit: hitAt(t),
        bass: Math.exp(-Math.max(0, t - bass) * 3),
        chord: Math.exp(-Math.max(0, t - chord - held) * 2),
      }
    },
  }
}
