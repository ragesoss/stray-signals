// Shared host-time score for Akshay Nair's collections.
import { beatClock } from './timing.js'

const { sin, cos, PI, min, max, floor, sqrt } = Math
const tau = 2 * PI
const clamp = (x) => min(1, max(0, x))
const ease = (x) => x * x * (3 - 2 * x)
const length = (x, y) => sqrt(x * x + y * y)
const fract = (x) => x - floor(x)

// A host can pin a single piece, pass a playlist, or drive a pair directly.
// Copy and validate here, before any caller-owned data crosses a worker boundary.
export function patternChoice(value, patterns) {
  if (patterns.includes(value)) return value
  if (Array.isArray(value)) {
    const list = value.filter((name) => patterns.includes(name))
    if (list.length > 0) return list.length === 1 ? list[0] : list
  } else if (
    value &&
    patterns.includes(value.from) &&
    patterns.includes(value.to) &&
    Number.isFinite(value.mix)
  ) {
    if (value.from === value.to) return value.from
    return { from: value.from, to: value.to, mix: clamp(value.mix) }
  }
}
const voices = ['bass', 'melody', 'chord', 'pluck', 'drum']
const life = [3.2, 2.6, 4, 1.4, 1.1]

// Score the exact instants of host changes even when the worker can only
// paint the last one. Earlier frames need notes and controls, not the
// melody variation, which has already been accumulated on the host.
export function combineCollection(pending, frame) {
  if (!pending || frame.reset) return frame
  const { before = [], variation, ...boundary } = pending
  return { ...frame, before: [...before, boundary] }
}

export function collectionScore(patterns, cycle, reduced) {
  let start, last, clock, hits, serial, harmony, previousHarmony, change
  let rate, anchor, position, sign, origin, beatOffset
  let selection, playlist, index, since, beatAt, from
  return ({ t, reset, resetAt, pulses, values }) => {
    const direction = values?.direction === 'in' ? -1 : 1
    const drift = min(1.5, max(0, values?.drift ?? 1))
    if (reset || last == null || t < last) {
      start = resetAt ?? t
      playlist = null
      clock = beatClock()
      hits = []
      harmony = previousHarmony = serial = 0
      change = start
      rate = drift
      anchor = position = origin = beatOffset = 0
      sign = direction
    }
    last = t
    const choice = values?.pattern
    const manual = choice?.from && choice.to ? choice : null
    const requested = manual ? manual.to : choice
    const key = Array.isArray(requested) ? requested.join(',') : requested
    if (!playlist || selection !== key || reset) {
      selection = key
      playlist = Array.isArray(requested)
        ? requested.map((name) => patterns.indexOf(name) + 1)
        : patterns.includes(requested)
          ? [patterns.indexOf(requested) + 1]
          : cycle
      since = reset ? start : t
      beatAt = clock(since, [])
      index = 0
      from = 0
    }
    const chord = (time) =>
      previousHarmony + (harmony - previousHarmony) * ease(clamp((time - change) / 1.8))
    for (const p of pulses) {
      if (p.t > t) continue
      if (p.name === 'clock') {
        // When the second tick establishes tempo, the beat counter catches
        // up by one interval. Only the velocity of the ink should change.
        const before = clock(p.t, [])
        beatOffset += before - clock(p.t, [p])
        continue
      }
      const part = voices.indexOf(p.name)
      if (part < 0 || !(p.amount > 0)) continue
      const beats = clock(p.t, [])
      const age = p.t - since
      // Wait through silence. Prefer a harmonic change, then a strong onset,
      // then any new voice if the host supplies neither clock nor chords.
      if (
        !reduced &&
        playlist.length > 1 &&
        age >= 6 &&
        ((part === 2 && (beats - beatAt >= 7 || age >= 8)) ||
          (part === 0 && (beats - beatAt >= 12 || age >= 11)) ||
          age >= 15)
      ) {
        from = playlist[index]
        index = (index + 1) % playlist.length
        since = p.t
        beatAt = beats
      }
      serial++
      const pitch = Number.isFinite(p.pitch)
        ? fract(p.pitch / 1200)
        : fract(serial * 0.381966 + 0.25)
      if (part === 2) {
        previousHarmony = chord(p.t)
        change = p.t
        harmony = (pitch - 0.5) * 2 * p.amount
      }
      hits.push({ part, t: p.t, pitch, amount: p.amount, direction })
    }
    const beat = clock(t, [])
    const time = t - start
    const force = new Float64Array(5)
    const phase = new Float64Array(5)
    const waves = []
    const currents = []
    hits = hits.filter((h) => t - h.t < life[h.part])
    for (const hit of hits) {
      const part = hit.part,
        age = t - hit.t
      // Each onset leaves a moving wave. Superpose in quadrature so that
      // simultaneous notes can reinforce or cancel in different places.
      // An onset starts a displacement at zero rather than teleporting the
      // entire field. The smooth attack and release have zero endpoint slopes.
      const rise = ease(clamp(age / (part > 2 ? 0.145 : 0.28)))
      const power = hit.amount * rise * (1 - ease(age / life[part]))
      if (!reduced) currents.push({ part, pitch: hit.pitch, age, power })
      const angle = hit.pitch * tau + age * (part > 2 ? 3.4 : 1.4)
      if (!reduced && part === 0)
        waves.push({
          at: hit.direction > 0 ? age * 0.195 : 0.62 - age * 0.195,
          power: hit.amount * rise * ease(clamp((life[part] - age) / 0.55)),
        })
      force[part] += power * cos(angle)
      phase[part] += power * sin(angle)
    }
    // A speed edit changes the slope at this instant, without seeking back
    // through the drawing or changing the musical phrase boundaries.
    const distance = time * 0.11 + (beat + beatOffset) * 0.075
    const travel = reduced ? 0 : position + rate * (distance - anchor)
    if (drift !== rate) {
      position = travel
      anchor = distance
      rate = drift
    }
    // The ink coordinate is signed. Reversing the flow keeps every layer
    // in place at the instant of the change, including during a pause.
    const flow = origin + sign * travel
    if (sign !== direction) {
      sign = direction
      origin = flow - sign * travel
    }
    const amount = force.reduce((sum, f, i) => sum + length(f, phase[i]), 0)
    if (reduced) {
      force.fill(0)
      phase.fill(0)
    }
    const next = playlist[index]
    const source = manual ? patterns.indexOf(manual.from) + 1 : from
    const progress =
      source === next ? 1 : manual ? manual.mix : source ? ease(clamp((t - since) / 4.8)) : 1
    return {
      id: next,
      from: progress < 1 && source !== next ? source : 0,
      progress,
      travel,
      flow,
      waves,
      currents,
      force,
      phase,
      accent: clamp(amount) * (reduced ? 0.07 : 0.1),
      harmony: reduced ? 0 : chord(t),
    }
  }
}

// Chord maps have explicit layers. A playlist or manual choice has at
// most two, with a zero-weight endpoint omitted at the start of a turn.
export function layersOf(state) {
  if (state.layers) return state.layers
  const { id, from, progress } = state
  if (!from) return [{ id, weight: 1 }]
  if (!progress) return [{ id: from, weight: 1 }]
  return [
    { id: from, weight: 1 - progress },
    { id, weight: progress },
  ]
}

// Keep the single title for callers that only need a label. Mounted views
// also collect the two weights at the point the renderer uses them.
export function pairLabel(from, to, mix, details) {
  if (details && from && from !== to && mix > 0 && mix < 1)
    details.blend = [
      { pattern: from, weight: 1 - mix },
      { pattern: to, weight: mix },
    ]
  return mix < 0.5 ? from : to
}

// The single-worker and synchronous views use the very same snapshot
// painter as the parallel view. A reduced-motion hold needs no repaint.
export function paintCollection(context, width, height, reduced, score, paint) {
  const image = context.createImageData(width, height)
  const pixels = new Uint32Array(image.data.buffer)
  let last
  return (picture, details) => {
    const state = score(picture)
    if (
      !picture.reset &&
      reduced &&
      state.id === last?.id &&
      state.from === last.from &&
      state.progress === last.progress &&
      state.variation === last.variation &&
      state.movingCenter === last.movingCenter &&
      state.zoom === last.zoom &&
      state.accent === last.accent
    )
      return
    last = state
    const pattern = paint(state, pixels, reduced, details)
    context.putImageData(image, 0, 0)
    return pattern
  }
}
