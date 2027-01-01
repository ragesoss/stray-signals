import { palettes as scrollInks } from './redsky/palettes.js'
import { logoPicture } from './design/unison/input.js'
import { patternChoice } from './patterns.js'
import { chordChoice } from './chords.js'

// Copy only defined signal fields. A host event may carry arbitrary non-cloneable
// data, and the renderer may be running in a worker.
const localNames = { bass: 'flare', melody: 'reply', pluck: 'knock' }
const legacyInputs = new Set(['Glider', 'In Passing', 'SF12'])
export function pictureFor(info, t, pulses, values, reset) {
  if (info.name === 'Light & Ink') return logoPicture(t, pulses, values, reset)
  const due = []
  for (const pulse of pulses) {
    if (!info.inputs.includes(pulse?.name)) continue
    const { name, t: at = t, amount = 1, beats = 1, pitch, duration, source } = pulse
    if (!Number.isFinite(at) || at > t) continue
    const position = info.supportsMelody && Number.isFinite(pulse.position) && pulse.position >= 0
    if (name === 'clock') {
      if (Number.isFinite(beats) && beats > 0)
        due.push({ name, t: at, beats, ...(position && { position: pulse.position }) })
      continue
    }
    if (!Number.isFinite(amount) || amount <= 0) continue
    const hit = {
      name: legacyInputs.has(info.name) ? localNames[name] : name,
      t: at,
      amount: Math.min(amount, 1),
      source: typeof source === 'string' ? source : name,
    }
    if (
      info.name === 'The painted scroll' &&
      name === 'chord' &&
      Array.isArray(pulse.tones) &&
      pulse.tones.length &&
      pulse.tones.length <= 12 &&
      Array.from(pulse.tones).every(Number.isFinite)
    )
      hit.tones = pulse.tones.map((p) => (((Math.round(p / 100) % 12) + 12) % 12) * 100)
    if (info.directions?.includes(pulse.direction)) hit.direction = pulse.direction
    if (Number.isFinite(pitch)) hit.pitch = pitch
    if (Number.isFinite(duration) && duration >= 0) hit.duration = duration
    if (info.supportsMelody && name === 'melody') {
      if (position) hit.position = pulse.position
      if (Number.isFinite(pulse.length) && pulse.length > 0) hit.length = pulse.length
    }
    due.push(hit)
  }
  due.sort((a, b) => a.t - b.t)
  const picture = { t, reset, pulses: due, values: {} }
  for (const control of info.controls ?? (info.control ? [info.control] : [])) {
    const { key, min, max, initial } = control
    const value = values[key]
    if (control !== info.control && !Number.isFinite(value)) continue
    picture.values[key] = Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : initial
  }
  if (info.name === 'The painted scroll') {
    const { seed, colorBy, scrollPalettes } = values
    if (typeof seed === 'string' && /^\d{1,9}$/.test(seed)) picture.values.seed = seed
    if (['phrase', 'chord', 0, 1, 2, 3].includes(colorBy)) picture.values.colorBy = colorBy
    if (
      Array.isArray(scrollPalettes) &&
      scrollPalettes.length === 4 &&
      Array.from(scrollPalettes).every((k) => typeof k === 'string' && Object.hasOwn(scrollInks, k))
    )
      picture.values.scrollPalettes = [...scrollPalettes]
  }
  if (info.name === 'Soundings') {
    if (typeof values.seed === 'string' && values.seed.trim())
      picture.values.seed = values.seed.trim().slice(0, 100)
    if (values.hold === true) picture.values.hold = true
    if (Number.isFinite(values.position))
      picture.values.position = Math.min(22, Math.max(0, values.position))
  }
  if (info.credit.collection === 'Swirl' && Array.isArray(values.stablePitches)) {
    const stable = values.stablePitches.filter(Number.isFinite)
    if (stable.length) {
      picture.values.stablePitches = stable
      if (Number.isFinite(values.tolerance))
        picture.values.tolerance = Math.max(0, Math.min(600, values.tolerance))
    }
  }
  if (info.tuning && values.tune) {
    const known = [info.tuning.dial.key, ...Object.keys(info.tuning.knobs)]
    picture.values.tune = Object.fromEntries(
      known
        .filter((k) => Number.isFinite(values.tune[k]))
        .map((k) => [k, Math.max(0, Math.min(1, values.tune[k]))]),
    )
  }
  if (info.name === 'Glider' && values.turned === true) picture.values.turned = true
  if (info.name === 'In Passing' && [3, 4, 5, 6].includes(values.focus)) {
    picture.values.focus = values.focus
    const count = values.focus === 6 ? 3 : values.focus === 4 ? 2 : 1
    if (Number.isInteger(values.pencil) && values.pencil >= 1 && values.pencil <= count)
      picture.values.pencil = values.pencil
  }
  if (info.patterns) {
    const selected =
      patternChoice(values.pattern, info.patterns) ??
      ((info.name === 'Entropy' || info.name === 'Kaleidoblot') &&
        chordChoice(values.pattern, info.patterns))
    if (selected) picture.values.pattern = selected
    if (info.name === 'Entropy' && values.direction === 'in') picture.values.direction = 'in'
    if (info.name === 'Kaleidoblot') {
      if (values.movingCenter === true) picture.values.movingCenter = true
      if (values.zoom === false) picture.values.zoom = false
    }
  }
  return picture
}
