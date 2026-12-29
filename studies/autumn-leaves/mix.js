// How a performance moves the photographs. Everything here is a function of
// the attacks and the time, so skipped frames never change a later picture.
import { pairLabel } from '../../patterns.js'
import { count, ease, hash, pose, settle, shares } from './motion.js'
const { sin, cos, exp, min, max, floor, PI } = Math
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
// What a note, a chord and a swell can do. Every pattern is a row of these, so
// any of them can be tuned, and any two blended.
export const knobs = {
  hang: { label: 'Move', max: 1, about: 'How far a note sends its photograph to a new place, angle and size' },
  lean: { label: 'Colour of chords', max: 1, about: 'How far a chord tips the mix towards one side of the colour circle' },
  key: { label: 'Colour of notes', max: 1, about: 'How strongly a note asks for a colour. Wherever a photograph has it, it counts for more' },
  thin: { label: 'Thinning', max: 1, about: 'How many photographs a swell can clear from the sheet' },
  focus: { label: 'Focus', max: 1, about: 'How clearly a note brings one photograph out of the average' },
  every: { label: 'Every note', max: 1, about: 'At 0 only strong melody notes focus. At 1 every note does' },
  soft: { label: 'Softness', max: 1, about: 'How far out of focus it stays. At 1 only its colour shows' },
}
// From the most abstract to the most photographic.
export const ways = {
  'Equal parts': { hang: 0, lean: 0, key: 0, thin: 0, focus: 0, every: 0, soft: 0 },
  Siblings: { hang: 1, lean: 0.2, key: 0, thin: 0, focus: 0, every: 0, soft: 0 },
  Sixteenths: { hang: 0, lean: 1, key: 0, thin: 0, focus: 0.5, every: 1, soft: 1 },
  Embers: { hang: 0.3, lean: 0.2, key: 0.8, thin: 0, focus: 0, every: 1, soft: 0 },
  Focus: { hang: 0, lean: 0, key: 0, thin: 0, focus: 1, every: 0, soft: 0 },
  Ensemble: { hang: 0, lean: 0, key: 0, thin: 1, focus: 1, every: 0, soft: 0 },
  Surfacing: { hang: 0.4, lean: 0.3, key: 0, thin: 0, focus: 1, every: 1, soft: 0 },
}
export const patterns = Object.keys(ways)

const cycleAfter = 40, cycleTakes = 12
const idle = 0.5 // travel in a second without notes; a full band doubles it
const push = 2.4, pushAll = 0.6, pushTakes = 6
const setOff = 16, restAfter = 6, wayHome = 20
const bendTakes = 12
const focusGap = 4 // seconds between one focus and the next
const rise = 0.25, fall = 4, letGo = 2.4
const hangTakes = 18
// How each voice looks at a photograph when every note does.
const looks = {
  bass: { reach: 0.62, rise: 0.35, fall: 3.6, share: 0.84 },
  melody: { reach: 0.36, rise: 0.16, fall: 2.8, share: 0.9 },
  pluck: { reach: 0.23, rise: 0.09, fall: 1.8, share: 0.86 },
}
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
  const i = (pitchClass(n) + floor(n / 12)) % list.length
  return list[(i + list.length) % list.length]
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

// A direction round the circle of fifths, and the colour that lies there.
const fifths = (cents) => (tau * pitchClass(note(cents) * 7)) / 12
const hue = (x, y) => [0, 1, 2].map((k) => x * cos((k * tau) / 3) + y * sin((k * tau) / 3))

// Apply the player's own settings to a pattern. photos runs from 0, where all
// sixteen stay equal and only move, through 0.5, the pattern as it is, to 1,
// where every note shows a photograph and a busy passage thins the sheet.
export function tuned(way, { photos = 0.5, ...own } = {}) {
  const v = { ...way }
  for (const k in knobs) if (Number.isFinite(own[k])) v[k] = min(knobs[k].max, max(0, own[k]))
  const less = min(1, max(0, 2 * photos)), more = min(1, max(0, 2 * photos - 1))
  const up = (x) => x * less + (1 - x * less) * more
  return { ...v, thin: up(v.thin), focus: up(v.focus), every: v.every + (1 - v.every) * more,
    lean: v.lean * less, key: v.key * less, soft: v.soft * (1 - more), more }
}

// A chord sets how much the photographs bend and turn. Roots a fifth apart
// ask for nearly the same.
const straight = { ripple: 1, turn: 1, stretch: 1, leanX: 0, leanY: 0 }
function bending(cents, amount) {
  const angle = fifths(cents), k = min(1, 1.4 * amount)
  return {
    ripple: 1 + 0.5 * k * cos(angle),
    turn: 1 + 0.4 * k * cos(angle + tau / 3),
    stretch: 1 + 0.5 * k * cos(angle - tau / 3),
    leanX: k * cos(angle),
    leanY: k * sin(angle),
  }
}

export function performance(reduced = false) {
  let recent, pushed, spots, glances, hung, hangs, going, silent, bends, turns, now, norm, lastStrike, leader, led, since
  function reset() {
    recent = []
    spots = []
    glances = []
    turns = 0
    since = null
    hung = Array.from({ length: count }, () => [0, 0, 0, 0].map(still))
    hangs = 0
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
      since ??= t
      if (t - since > cycleAfter) {
        since = t
        turns++
      }
      return
    }
    const photo = photoOf(name, pitch)
    recent.push({ t, photo, all: 0, one: push * amount })
    const n = 31 * ++hangs + 7 * photo
    const there = [0.26 * (hash(n) - 0.5), 0.26 * (hash(n + 1) - 0.5), hash(n + 2) - 0.5, 0.4 * (hash(n + 3) - 0.5)]
    hung[photo] = hung[photo].map((g, k) => {
      const [from, speed] = glide(g, t)
      return { t, takes: hangTakes, from, speed, to: there[k] }
    })
    // Each voice looks at one photograph at a time.
    glances = glances.filter((g) => t - g.t < 25)
    for (const g of glances) if (g.name === name) g.cut ??= t
    const ask = fifths(pitch)
    const tint = name === 'bass' ? [-6, -1, 5] : name === 'pluck' ? [7, 6, 2] : hue(9 * cos(ask), 9 * sin(ask))
    glances.push({ name, t, photo, tint, share: looks[name].share * min(1, amount) ** 0.8, hold: min(3, hold), ...placeOf(pitch) })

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
  function way(t, pattern, details) {
    const order = Array.isArray(pattern) && pattern.length ? pattern : patterns
    const blend = (from, to, f) => ({
      name: pairLabel(from, to, f, details),
      ...Object.fromEntries(Object.keys(knobs).map((k) => [k, ways[from][k] + (ways[to][k] - ways[from][k]) * f])),
    })
    if (typeof pattern === 'string' && Object.hasOwn(ways, pattern)) return { name: pattern, ...ways[pattern] }
    if (pattern?.from && Object.hasOwn(ways, pattern.from) && Object.hasOwn(ways, pattern.to)) return blend(pattern.from, pattern.to, pattern.mix)
    const n = turns, next = order[n % order.length]
    if (!n) return { name: next, ...ways[next] }
    return blend(order[(n - 1) % order.length], next, ease((t - since) / cycleTakes))
  }

  // What the picture should be doing now, before it is drawn.
  function aim(t, drift = 1, pattern, tune, details) {
    return { drift, ...tuned(way(t, pattern, details), tune) }
  }
  function render(t, w) {
    const { drift, more } = w
    const far = Number.isFinite(silent) ? max(0, away(t)[0]) : 0
    const level = intensity(t)
    // Full until it is loud, unless the player wants to see photographs.
    const thin = min(1, w.thin * level ** (1.6 - 1.2 * more) * min(1, far))
    let weights = shares(t, thin, leader, ease((level - 0.45) / 0.5))
    const [leanX, leanY] = [bends.leanX, bends.leanY].map((g) => far * glide(g, t)[0])
    if (w.lean * far > 0) {
      weights = weights.map((v, i) => v * exp(1.8 * w.lean * (leanX * cos((tau * i) / count) + leanY * sin((tau * i) / count))))
      const total = weights.reduce((a, b) => a + b)
      weights = weights.map((v) => (v * count) / total)
    }
    const key = hue(leanX, leanY).map((v) => 3.5 * w.key * v)

    const bend = Object.fromEntries(['ripple', 'turn', 'stretch'].map((k) => [k, drift * glide(bends[k], t)[0]]))
    const roam = drift * (1 - 0.5 * w.hang)
    const amount = settle({ size: 1 + (0.3 * more - 0.1) * min(1, drift), pan: roam, zoom: drift, ...bend }, thin)
    const sent = reduced ? 0 : far * drift * w.hang * (1 - 0.8 * thin ** 3)
    const poses = Array.from({ length: count }, (_, i) => {
      let s = idle * t + pushed[i]
      for (const p of recent) s += reach(p, i) * ease((t - p.t) / pushTakes)
      const p = pose(i, s, reduced ? 0 : far, amount)
      if (sent > 0) {
        const [x, y, turn, zoom] = hung[i].map((g) => sent * glide(g, t)[0])
        Object.assign(p, { x: p.x + x, y: p.y + y, turn: p.turn + turn, zoom: p.zoom + zoom })
      }
      return p
    })

    // Two ways to look: the strong melody notes on their own, or every note.
    const focused = []
    function look(s, { rise, fall, reach }, much, colour) {
      const age = t - s.t, held = s.hold + 1.5 * more
      if (age < 0) return
      const up = ease(age / (reduced ? 2 * rise + 0.2 : rise) + 0.04)
      const down = (1 - ease((age - rise - held) / (fall * (1 + more)))) * (s.cut == null ? 1 : 1 - ease((t - s.cut) / letGo))
      const share = 0.98 * much * s.share * up * down
      const tint = (s.tint ?? [0, 0, 0]).map((v) => v * colour * ease(age / 1.2) * down)
      // Out of focus at the attack, sharp a moment later, soft as it sinks.
      if (share > 0.003 || tint.some((v) => Math.abs(v) > 0.01))
        focused.push({ ...s, share, tint, reach: reach * (1 + 0.5 * colour), soft: 3.4 * w.soft + 3 * (1 - up) + 1.5 * (1 - down) })
    }
    for (const g of glances) look(g, looks[g.name], w.focus * w.every, w.key)
    for (const s of spots) look(s, { rise, fall, reach: 0.34 }, 0.94 * w.focus * (1 - w.every), 0)
    return { name: w.name, poses, weights, key, focused, thin, resting: far === 0 && !focused.length }
  }
  const mix = (t, drift, pattern, tune) => render(t, aim(t, drift, pattern, tune))
  return { reset, strike, aim, render, mix }
}
