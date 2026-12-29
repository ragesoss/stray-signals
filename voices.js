// Visual parts. The clock is a separate input, even in a passage without drums.
export const parts = {
  bass: 'Bass',
  chord: 'Chords',
  melody: 'Melody',
  pluck: 'Arp',
  drum: 'Drums',
}

export const bandParts = {
  bass: 'bass',
  guitar: 'chord',
  fiddle: 'melody',
  dobro: 'melody',
  banjo: 'pluck',
  mandolin: 'drum',
}

const modeParts = {
  bass: 'bass',
  bassheld: 'bass',
  chord: 'chord',
  stab: 'chord',
  melody: 'melody',
  arp: 'pluck',
  glint: 'pluck',
  drum: 'drum',
}

// A pitch is a position on the wheel in cents. Preserve zero as a real pitch.
// Chord events describe the harmony, even when the pad is silent.
export function modeVoices(events) {
  const pulses = []
  for (const e of events) {
    if (e.ghost) continue
    if (e.kind === 'step') {
      pulses.push({ name: 'clock', t: e.t, beats: 0.25 })
      continue
    }
    if (!Object.hasOwn(modeParts, e.kind) || e.v === 0) continue
    pulses.push({
      name: modeParts[e.kind],
      t: e.t,
      amount: e.v ?? 0.8,
      pitch: e.kind === 'chord' ? e.root * 100 : e.at,
      duration: e.dur,
      source: e.kind === 'drum' ? e.part : e.kind,
    })
  }
  return pulses
}

export function bandVoices(cues) {
  const pulses = []
  for (const { part, t, strength } of cues) {
    if (part === 'beat') pulses.push({ name: 'clock', t, beats: 1 })
    else if (Object.hasOwn(bandParts, part) && strength !== 0)
      pulses.push({ name: bandParts[part], t, amount: strength ?? 0.75, source: part })
  }
  return pulses
}

// Silent timing fixtures. Keep the clock going through the long rest.
export function demoVoices(host, n, t) {
  if (host === 'guitar') {
    const cues = [{ part: 'beat', t }]
    if (n % 24 < 15) {
      cues.push({ part: n % 3 ? 'guitar' : 'bass', t })
      if (n % 3 === 2) cues.push({ part: 'mandolin', t })
      if (n % 4 === 0) cues.push({ part: 'fiddle', t })
      if (n % 2) cues.push({ part: 'banjo', t })
    }
    return bandVoices(cues)
  }
  const rows = [{ kind: 'step', t }]
  if (n % 64 < 42) {
    if (n % 16 === 0) rows.push({ kind: 'chord', t, root: ((n / 16) * 5) % 12, dur: 3.84 })
    if (n % 4 === 0) rows.push({ kind: 'bass', t, at: 100 * (n % 12) })
    if ([0, 3, 7].includes(n % 8)) rows.push({ kind: 'melody', t, at: 100 * ((n * 7) % 12) })
    if (n % 2) rows.push({ kind: 'arp', t, at: 100 * ((n * 5) % 12) })
    if (!(n % 2)) rows.push({ kind: 'drum', t, part: ['kick', 'hat', 'snare', 'hat'][(n / 2) % 4] })
  }
  return modeVoices(rows)
}
