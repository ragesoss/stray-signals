// How a performance moves the photographs. Everything here is a function of
// the attacks and the time, so skipped frames never change a later picture.
import { count, ease, pose, settle, shares } from './motion.js'
const { cos, exp, min, max, floor, PI } = Math
const tau = 2 * PI

// The sixteen exposures in a circle of colour: maroon, green, yellow, gold,
// orange, red and back.
export const photos = [
  '3000809827', '2975948403', '2976792794', '2975924089', '2976765584', '2996198050',
  '2989495109', '2996191088', '3054620868', '2975944055', '2976771360', '2975930447',
  '2995348679', '2976754992', '2995350191', '2996192572',
]
// Each photograph belongs to one voice. Pitch chooses among them.
export const voices = {
  bass: [1, 2, 0, 3, 9],
  melody: [14, 5, 7, 15, 12, 8],
  pluck: [11, 6, 13, 4, 10],
}
//   thin   how far a loud passage can narrow the mix
//   focus  how clearly a strong melody note resolves one photograph
const ways = {
  Ensemble: { thin: 1, focus: 1 },
  'Equal parts': { thin: 0, focus: 0 },
  Focus: { thin: 0, focus: 1 },
}
export const patterns = Object.keys(ways)

const cycleAfter = 40, cycleTakes = 12
const idle = 0.5 // travel in a second without notes; a full band doubles it
const push = 2.4, pushAll = 0.6, pushTakes = 6
const setOff = 16, restAfter = 6, wayHome = 20
const bendTakes = 12
const focusGap = 4 // seconds between one focus and the next
const rise = 0.25, fall = 4, letGo = 2.4
const loudness = { bass: 1, chord: 1, melody: 1, pluck: 1, drum: 0.4 }
const usual = 2.2 // the loudness to expect before anything has been heard

const wrap = (x) => x - floor(x)
const note = (cents) => Math.round((Number.isFinite(cents) ? cents : 0) / 100)
const pitchClass = (n) => ((n % 12) + 12) % 12

// Twelve columns of pitch classes. The octaves climb each column, and each
// column starts at a different height, so a scale wanders over the whole sheet.
export function placeOf(cents) {
  const n = note(cents), pc = pitchClass(n), octave = floor(n / 12)
  return { x: (pc + 0.5) / 12, y: 0.06 + 0.88 * wrap(pc * 0.618034 - octave / 5 + 0.45) }
}
export function centsAt(x, y) {
  if (x < 0 || x > 1 || y < 0 || y > 1) return null
  let best = null, nearest = Infinity
  for (let n = -24; n < 36; n++) {
    const p = placeOf(n * 100)
    const d = (1.25 * (p.x - x)) ** 2 + (p.y - y) ** 2
    if (d < nearest) (nearest = d), (best = n * 100)
  }
  return best
}
export function photoOf(name, cents) {
  const n = note(cents), list = voices[name]
  return list[(pitchClass(n) + floor(n / 12) + 120) % list.length]
}

// A way from one value to another that keeps the speed it starts with, so a
// change of mind is never a jerk. Returns the value and its speed.
function glide({ t, takes, from, speed, to }, now) {
  const u = max(0, (now - t) / takes), v = speed * takes
  if (u >= 1) return [to, 0]
  return [
    from + v * u + (3 * (to - from) - 2 * v) * u ** 2 + (v - 2 * (to - from)) * u ** 3,
    (v + 2 * (3 * (to - from) - 2 * v) * u + 3 * (v - 2 * (to - from)) * u ** 2) / takes,
  ]
}
const still = (to) => ({ t: 0, takes: 1, from: to, speed: 0, to })

// A running average of loudness. Three stages, so an attack bends the curve
// and never steps it.
function average(seconds, start) {
  const s = [start, start, start]
  const at = (dt) => {
    const x = max(0, dt) / seconds, e = exp(-x)
    return [s[0] * e, (s[1] + s[0] * x) * e, (s[2] + s[1] * x + (s[0] * x * x) / 2) * e]
  }
  return {
    read: (dt) => at(dt)[2],
    hear(dt, amount) {
      at(dt).forEach((v, k) => (s[k] = v))
      s[0] += amount / seconds
    },
  }
}

// A chord sets how much the photographs bend and turn. Roots a fifth apart
// ask for nearly the same.
const straight = { ripple: 1, turn: 1, stretch: 1 }
function bending(cents, amount) {
  const angle = (tau * pitchClass(note(cents) * 7)) / 12, k = min(1, 1.4 * amount)
  return {
    ripple: 1 + 0.5 * k * cos(angle),
    turn: 1 + 0.4 * k * cos(angle + tau / 3),
    stretch: 1 + 0.5 * k * cos(angle - tau / 3),
  }
}

export function performance(reduced = false) {
  let recent, pushed, spots, going, silent, bends, turns, now, norm, lastStrike, leader, led
  function reset() {
    recent = []
    spots = []
    turns = []
    pushed = new Float64Array(count)
    going = still(0)
    silent = lastStrike = -Infinity
    bends = Object.fromEntries(Object.entries(straight).map(([k, v]) => [k, still(v)]))
    now = average(4, 0)
    norm = average(30, usual)
    leader = 14
    led = false
  }
  reset()

  // How far from home. Six seconds after the last sound they turn back.
  function away(t) {
    const back = silent + restAfter
    if (!(t > back)) return glide(going, t)
    const [from, speed] = glide(going, back)
    return glide({ t: back, takes: wayHome, from, speed, to: 0 }, t)
  }
  // Loudness against what this performance has been like so far. The usual
  // level gives about 0.4 and twice that gives 1. A silence does not count towards the usual.
  function intensity(t) {
    const dt = Number.isFinite(lastStrike) ? t - lastStrike : 0
    return ease(now.read(dt) / max(0.5, norm.read(min(dt, restAfter))) / 1.75)
  }
  const reach = (p, i) => p.all + (p.photo === i ? p.one : 0)

  function strike({ name, t, amount = 1, pitch, duration, source }) {
    if (!Object.hasOwn(loudness, name) || !(amount > 0)) return
    const hold = min(8, max(0, duration ?? 0))
    if (!(t <= silent + restAfter)) {
      const [from, speed] = Number.isFinite(silent) ? away(t) : [0, 0]
      going = { t, takes: setOff, from, speed, to: 1 }
    }
    // The next photograph to stand alone is chosen while the mix is full,
    // when the choice cannot be seen.
    const level = intensity(t)
    if (level > 0.6) led = true
    else if (level < 0.45 && led) (leader = (leader + 7) % count), (led = false)
    const dt = Number.isFinite(lastStrike) ? t - lastStrike : 0
    now.hear(dt, amount * loudness[name])
    norm.hear(min(dt, restAfter), amount * loudness[name])
    lastStrike = max(lastStrike, t)
    silent = max(silent, t + hold)
    if (name === 'drum') return

    while (recent.length && t - recent[0].t > pushTakes) {
      const p = recent.shift()
      for (let i = 0; i < count; i++) pushed[i] += reach(p, i)
    }
    if (name === 'chord') {
      recent.push({ t, all: pushAll * amount, one: 0 })
      for (const [k, to] of Object.entries(bending(pitch, amount))) {
        const [from, speed] = glide(bends[k], t)
        bends[k] = { t, takes: bendTakes, from, speed, to }
      }
      turns.start ??= t
      if (t - (turns.at(-1) ?? turns.start) > cycleAfter) turns.push(t)
      return
    }
    const photo = photoOf(name, pitch)
    recent.push({ t, photo, all: 0, one: push * amount })

    // By hand every note is a request to look. In a performance only the
    // strong notes of the melody are, and not too often.
    const hand = source === 'hand'
    const share = hand ? ease(0.4 + 0.6 * amount) : name === 'melody' ? ease((amount - 0.7) / 0.2) : 0
    if (share < 0.05 || (!hand && t - (spots.at(-1)?.t ?? -Infinity) < focusGap)) return
    spots = spots.filter((s) => t - s.t < 20)
    for (const s of spots) s.cut ??= t
    spots.push({ t, photo, share, hold: min(3, max(0.5, hold)), ...placeOf(pitch) })
  }

  // Without a choice, a chord moves on to the next way after 40 seconds.
  function way(t, pattern) {
    if (Array.isArray(pattern)) pattern = pattern[0]
    const blend = (from, to, f) => ({
      name: f < 0.5 ? from : to,
      thin: ways[from].thin + (ways[to].thin - ways[from].thin) * f,
      focus: ways[from].focus + (ways[to].focus - ways[from].focus) * f,
    })
    if (ways[pattern]) return { name: pattern, ...ways[pattern] }
    if (ways[pattern?.from] && ways[pattern.to]) return blend(pattern.from, pattern.to, pattern.mix)
    const n = turns.length, next = patterns[n % patterns.length]
    if (!n) return { name: next, ...ways[next] }
    return { ...blend(patterns[(n - 1) % patterns.length], next, ease((t - turns[n - 1]) / cycleTakes)), name: next }
  }

  function mix(t, drift = 1, pattern) {
    const w = way(t, pattern)
    const far = Number.isFinite(silent) ? max(0, away(t)[0]) : 0
    const level = intensity(t)
    const thin = min(1, w.thin * level ** 1.6 * min(1, far)) // full until it is loud
    const weights = shares(t, thin, leader, ease((level - 0.45) / 0.5))

    const bend = Object.fromEntries(Object.entries(bends).map(([k, g]) => [k, drift * glide(g, t)[0]]))
    const amount = settle({ size: 1 - 0.1 * min(1, drift), pan: drift, zoom: drift, ...bend }, thin)
    const poses = Array.from({ length: count }, (_, i) => {
      let s = idle * t + pushed[i]
      for (const p of recent) s += reach(p, i) * ease((t - p.t) / pushTakes)
      return pose(i, s, reduced ? 0 : far, amount)
    })

    const focused = []
    for (const s of spots) {
      const age = t - s.t
      const up = ease(age / (reduced ? 2 * rise : rise) + 0.04)
      const down = (1 - ease((age - rise - s.hold) / fall)) * (s.cut == null ? 1 : 1 - ease((t - s.cut) / letGo))
      const share = 0.92 * w.focus * s.share * up * down
      // Out of focus at the attack, sharp a moment later, soft as it sinks.
      if (age >= 0 && share > 0.003)
        focused.push({ ...s, share, reach: 0.34, soft: 3 * (1 - up) + 1.5 * (1 - down) })
    }
    return { name: w.name, poses, weights, focused, thin, resting: far === 0 && !focused.length }
  }
  return { reset, strike, mix }
}
