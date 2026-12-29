// Times are seconds on the host's audible clock.
export function band(sequence, notes, origin = 0) {
  return notes.map(([part, time, strength], i) => ({
    kind: 'attack',
    id: sequence + '/' + i,
    part,
    t: time - origin,
    strength,
  }))
}

export function synth(events) {
  return events
    .filter((e) => e.kind === 'bass' || e.kind === 'melody')
    .map(({ seq, kind, t, v }) => ({
      kind: 'attack',
      id: String(seq),
      part: kind,
      t,
      ...(v == null ? {} : { strength: v }),
    }))
}

export function timeline(run) {
  const seen = new Set()
  let pending = [],
    previous
  return function frame(t, incoming = [], state = 'running', reset = false) {
    const stopped = state === 'stopped'
    const jump = reset || stopped || t < previous
    if (jump) {
      pending = []
      seen.clear()
    }
    for (const cue of incoming) {
      if (stopped || seen.has(cue.id) || !Number.isFinite(cue.t)) continue
      seen.add(cue.id)
      if (!jump || cue.t >= t) pending.push(cue)
    }
    pending.sort((a, b) => a.t - b.t)
    const cues = []
    while (state === 'running' && pending.length && pending[0].t <= t) {
      cues.push(pending.shift())
    }
    const first = previous === undefined
    previous = t
    return { version: 0, run, t, state, reset: first || jump, cues, values: {} }
  }
}

export function twoLights(replyPart) {
  return {
    id: 'two-lights-v1',
    required: ['attack:bass', 'attack:' + replyPart],
    map({ t, reset, state, cues }) {
      const pulses = []
      for (const cue of cues) {
        if (cue.kind !== 'attack') continue
        const name = cue.part === 'bass' ? 'flare' : cue.part === replyPart ? 'reply' : null
        if (name)
          pulses.push({
            name,
            t: cue.t,
            amount: cue.strength ?? 0.5,
            ...(Number.isFinite(cue.pitch) && { pitch: cue.pitch }),
          })
      }
      return { t, reset, state, pulses, values: {} }
    },
  }
}
