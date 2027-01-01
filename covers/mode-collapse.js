// Optional bridge for Mode Collapse at a0d241c. The ordinary study catalogue
// stays untouched. The host retains this object across visual remounts.
import { mountStudy } from './study.js'
import { listener } from './listen.js'

export function edition({ current, original }, key, canonical) {
  function line(s) {
    return {
      beats: s.beats,
      notes: s.notes
        .filter((n) => n.how !== 'double' && !n.double)
        .map((n) => [n.beat, n.beats, 100 * (n.midi - 48 - key)]),
    }
  }
  return {
    metre: current.metre,
    in_two: current.in_two,
    key,
    written: line(current),
    binding: original && line(original),
    canonical,
  }
}
export function pulse(e, score) {
  if (e.ghost || e.double) return
  const { kind, t, dur } = e
  if (kind === 'melody' || kind === 'step') {
    const line = kind === 'step' ? e : e.line
    if (!line || line.bar < 0 || line.double || line.how === 'double') return
    const factor = (line.in_two ?? score.in_two) ? 2 : 1
    const position = (line.bar * score.metre + line.k / 4) * factor
    if (kind === 'step') return { name: 'clock', t, position }
    return {
      name: 'melody',
      t,
      position,
      pitch: (line.midi - 48 - score.key) * 100,
      length: (line.length * factor) / 4,
      amount: e.v ?? 0.8,
    }
  }
  const name = { bass: 'bass', bassheld: 'bass', chord: 'chord', stab: 'chord' }[kind]
  if (name) return { name, t, amount: e.v ?? 0.8, duration: dur }
}

// Only read the trailing contents of a host-owned analyser. This adapter
// neither creates an audio context nor asks for the microphone.
export function windowFrom(analyser) {
  if (!analyser) return
  const x = new Float32Array(analyser.fftSize)
  const spectrum = new Float32Array(analyser.frequencyBinCount)
  analyser.getFloatTimeDomainData(x)
  analyser.getFloatFrequencyData(spectrum)
  const out = new Int8Array(160)
  for (let i = 0; i < 128; i++) {
    const lo = Math.floor((i * x.length) / 128),
      hi = Math.floor(((i + 1) * x.length) / 128)
    let sum = 0
    for (let j = lo; j < hi; j++) sum += x[j]
    out[i] = Math.max(-127, Math.min(127, Math.round((600 * sum) / Math.max(1, hi - lo))))
  }
  for (let i = 0; i < 32; i++) {
    const bin = Math.round((80 * 60 ** (i / 31) * x.length) / analyser.context.sampleRate)
    out[128 + i] = Math.max(0, Math.min(127, Math.round(100 + (spectrum[bin] ?? -100))))
  }
  return out
}

export function coverHost({ analyser, ...options } = {}) {
  let view,
    current,
    opening,
    running = false,
    tracking,
    previous = -1,
    sound
  function begin() {
    opening = current
    previous = -1
    tracking = opening && listener(opening)
    sound = undefined
    view?.setMelody(opening)
  }
  function restore(root) {
    view?.dispose()
    view = null
    if (!opening) return false
    // Reuse the listener's current turn across remounts. Keeping every step of
    // a long set just to reconstruct that turn would grow without bound.
    view = mountStudy(root, 'Evolving covers', {
      ...options,
      melody: opening,
      createListener: () => tracking,
    })
    if (previous >= 0) view.frame(previous, [], { sound })
    return true
  }
  return {
    // When a tune changes, explicitly begin a new edition. A change of
    // backing band, style or speed cannot decide that a new tune started.
    setScore(score, { newTune = false } = {}) {
      current = structuredClone(score)
      if (!running || !opening || !score || newTune) begin()
    },
    play() {
      if (!running) {
        running = true
        begin()
      }
    },
    stop() {
      running = false
      begin()
    },
    restore,
    frame(t, events = [], { seek = false, window } = {}) {
      if (!opening || !running) return
      if (seek || t < previous) {
        // A backward seek supplies the complete due prefix, including
        // intervening steps and accompaniment. Never replay future events.
        tracking = listener(opening)
        sound = undefined
        view?.frame(null)
      }
      const due = []
      for (const e of events) {
        if (e.t > t) continue
        const p = pulse(e, opening)
        if (p) due.push(p)
      }
      previous = t
      if (!view) {
        tracking.hear(due)
        sound = window
        return
      }
      view?.frame(t, due, {
        sound: () => {
          sound = window ?? windowFrom(analyser)
          return sound
        },
      })
    },
    get melody() {
      return tracking?.read() ?? null
    },
    dispose() {
      view?.dispose()
      view = tracking = current = opening = sound = null
      running = false
      previous = -1
    },
  }
}
