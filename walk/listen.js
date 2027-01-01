// Only audible pulses enter here. No score, edit labels, file duration,
// animation frames or random seed. A rest can finish a turn but starts none.
const { PI, sin, cos, min, max, tanh, abs } = Math
const tau = 2 * PI
const clamp = (x) => min(1, max(0, x))
const lerp = (a, b, u) => a + (b - a) * u
const empty = () => ({ x: 0, y: 0, tilt: 0, pitch: 0, reach: 0, curl: 0, weight: 0 })

// Successive phrases take turns rewriting four parts of a drawing.
// Keep the contour of the lead, the bass relative to it, and the spacing
// between its attacks. An unpitched passage can still write with rhythm.
function revise(old, notes) {
  const lead = notes.filter((p) => p.name === 'melody')
  const line = lead.length >= 2 ? lead : notes
  const pitches = line.filter((p) => Number.isFinite(p.pitch)).map((p) => p.pitch / 100)
  const last = pitches.at(-1) ?? 0
  const bass = notes.findLast((p) => p.name === 'bass' && Number.isFinite(p.pitch))
  const root = (bass?.pitch ?? notes.findLast((p) => p.name === 'chord')?.pitch ?? 0) / 100
  let gaps = 0,
    steps = 0,
    bend = 0
  for (let i = 1; i < line.length; i++) {
    const dt = line[i].t - line[i - 1].t
    gaps += dt * dt
  }
  for (let i = 1; i < pitches.length; i++) {
    const d = pitches[i] - pitches[i - 1]
    steps += abs(d)
    bend += (i % 2 ? 1 : -1) * d
  }
  const pace = Math.sqrt(gaps / max(1, line.length - 1))
  const leap = steps / max(1, pitches.length - 1)
  const power = notes.reduce((s, p) => s + (p.amount ?? 1), 0) / notes.length
  const offbeat = notes.filter((p) => p.name === 'drum' || p.name === 'pluck').length
  const turn = tanh((last - (pitches[0] ?? 0)) / 7 + 0.08 * bend)
  const angle = (tau * (last - root)) / 12 + 2 * pace + 0.09 * offbeat
  const reach = tanh(0.13 * leap + 0.5 * pace)
  const gain = (0.16 + 0.28 * power) * (0.8 + 0.2 * reach)
  return {
    x: lerp(old.x, cos(angle) * (0.45 + 0.55 * reach), 0.68),
    y: lerp(old.y, sin(angle) * (0.45 + 0.55 * reach), 0.68),
    tilt: old.tilt + 0.68 * turn + 0.18 * sin((root * tau) / 12) + 0.1 * offbeat,
    pitch: lerp(old.pitch, sin((last * tau) / 12), 0.65),
    reach: lerp(old.reach, reach, 0.72),
    curl: lerp(old.curl, tanh(bend * 0.13 + pace - 0.4), 0.56),
    weight: lerp(old.weight, 1, gain),
  }
}

// Each step is one replacement. During its first few seconds interpolate
// the rule itself. At other times return the same object for cached fields.
export function listen(pulses = [], span = 1, opening) {
  const home = Array.from({ length: 4 }, () =>
    opening
      ? { ...empty(), ...Object.fromEntries(openingKeys.map((key) => [key, 0])), arc: 0 }
      : empty(),
  )
  const changes = []
  let rules = home,
    notes = [],
    strength = 0,
    previous = -Infinity
  function hear(batch) {
    for (const p of batch) {
      if (p.name !== 'clock' && p.amount <= 0) continue
      opening?.hear(p)
      if (p.name === 'clock') continue
      notes.push(p)
      strength += (p.amount ?? 1) * (p.name === 'melody' ? 1.5 : 1)
      if (strength < (changes.length ? 14 : 28) * span || p.t - previous < 3 * span) continue
      const i = changes.length % home.length
      const next = rules.slice()
      next[i] = revise(rules[i], notes)
      if (opening) Object.assign(next[i], opening.read(rules[i], next[i], p.t - previous))
      changes.push({ t: p.t, i, from: rules[i], rules: next })
      previous = p.t
      rules = next
      notes = []
      strength = 0
    }
  }
  hear(pulses)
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
  function at(t) {
    const change = changes[count(t) - 1]
    if (!change) return home
    const { rules, i, from } = change
    const a = clamp((t - change.t) / (3 * span))
    if (a === 1) return rules
    const state = rules.slice()
    state[i] = {}
    for (const key in from) state[i][key] = lerp(from[key], rules[i][key], a * a * (3 - 2 * a))
    return state
  }
  // A live canvas never seeks without resetting. After drawing a batch
  // keep the last turn and its slot in the four-part rotation.
  function discardPast() {
    if (changes.length > home.length)
      changes.splice(0, Math.floor((changes.length - 1) / home.length) * home.length)
  }
  return { changes, count, at, home, hear, discardPast }
}

const openingKeys = [
  'sample',
  'climb',
  'leaps',
  'strides',
  'thirds',
  'sustain',
  'bassRate',
  'chordRate',
  'bassOff',
  'chordOff',
  'bassSplit',
  'chordSplit',
  'backbeat',
  'heard',
]

// A saved drawing is just four sets of bounded coefficients. Never load
// functions, event history, source paths or audio from a drawing file.
export function restore(saved) {
  const limits = { x: 1, y: 1, tilt: 1e6, pitch: 1, reach: 1, curl: 1, weight: 1 }
  if (!Array.isArray(saved) || saved.length !== 4) throw Error('Expected four visual rules.')
  const hasOpening = saved[0]?.heard != null
  return saved.map((slot) => {
    const copy = empty()
    for (const [key, limit] of Object.entries(limits)) {
      const value = slot?.[key]
      if (
        !Number.isFinite(value) ||
        abs(value) > limit ||
        ((key === 'weight' || key === 'reach') && value < 0)
      )
        throw Error('Invalid visual rule.')
      copy[key] = value
    }
    if (Object.hasOwn(slot, 'heard') !== hasOpening) throw Error('Incomplete opening.')
    if (hasOpening) {
      if (!Number.isFinite(slot.arc) || slot.arc < 0 || slot.arc > 1e6)
        throw Error('Invalid travel.')
      copy.arc = slot.arc
      for (const key of openingKeys) {
        const v = slot[key]
        if (!Number.isFinite(v) || v < 0 || v > 1) throw Error('Invalid opening.')
        copy[key] = v
      }
    }
    return copy
  })
}
