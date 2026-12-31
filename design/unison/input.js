// Only the four pitched parts travel down the pens. The same filter serves
// the small standalone module and the full Stray Signals catalogue.
export const inputs = Object.freeze(['bass', 'melody', 'chord', 'pluck'])
export const marks = Object.freeze(['pair', 'm', 's'])
export const palettes = Object.freeze([
  'triad',
  'complement',
  'quarter',
  'split',
  'fifths',
  'tonal',
])

function trio(list) {
  if (!Array.isArray(list) || list.length !== 3) return
  const colours = []
  for (const colour of list) {
    if (typeof colour !== 'string' || !/^#(?:[a-f\d]{3}|[a-f\d]{6})$/i.test(colour)) return
    colours.push(colour.length === 4 ? colour.replace(/[a-f\d]/gi, '$&$&') : colour)
  }
  return colours
}

function palette(value) {
  if (palettes.includes(value)) return value
  const custom = trio(value)
  if (custom) return custom
  const rgb = trio(value?.rgb),
    cmyk = trio(value?.cmyk)
  return rgb && cmyk ? { rgb, cmyk } : 'triad'
}

export function logoPicture(t, pulses, values, reset) {
  const tonic = Number.isInteger(values.tonic) ? ((values.tonic % 12) + 12) % 12 : 9
  const offset = values.relativePitch === true ? tonic * 100 : 0
  const due = []
  for (const pulse of pulses) {
    if (!inputs.includes(pulse?.name)) continue
    const { name, t: at = t, amount = 1, pitch, tones } = pulse
    if (!Number.isFinite(at) || at > t || !Number.isFinite(amount) || amount <= 0) continue
    const hit = { name, t: at, amount: Math.min(1, amount) }
    if (name === 'chord' && Array.isArray(tones) && tones.length >= 3) {
      const notes = [tones[0], tones[1], tones[2]]
      if (notes.every(Number.isFinite)) hit.tones = notes.map((n) => n + offset)
    }
    hit.pitch = Number.isFinite(pitch) ? pitch + offset : hit.tones?.[0]
    if (hit.pitch !== undefined) due.push(hit)
  }
  due.sort((a, b) => a.t - b.t)
  return {
    t,
    reset,
    pulses: due,
    values: {
      mark: marks.includes(values.mark) ? values.mark : 'pair',
      palette: palette(values.palette),
      medium: ['rgb', 'cmyk'].includes(values.medium) ? values.medium : 'both',
      tonic,
      relativePitch: values.relativePitch === true,
      transparent: values.transparent === true,
      holdVoices: values.holdVoices !== false,
    },
  }
}
