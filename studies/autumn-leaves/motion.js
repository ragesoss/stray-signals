// Where each photograph is and how much light it gives. No clock, no sound
// and no randomness in here: mix.js does the pushing.
const { sin, cos, min, max, floor, PI } = Math
const tau = 2 * PI
export const count = 16
export const ease = (x) => ((x = min(1, max(0, x))), x * x * (3 - 2 * x))
export const hash = (n) => ((n = sin(n * 127.1 + 11.7) * 43758.5453), n - floor(n))

// Photograph i after s seconds of travel, on a path that never quite repeats.
// far: 0 at home in 2008, 1 fully away. amount: 1 is the usual size of each
// movement and 0 is none.
export function pose(i, s, far, amount) {
  const a = i * 2.399963
  const wave = (seconds, phase) =>
    sin((tau * s) / (seconds * (0.85 + 0.3 * hash(i + seconds))) + phase)
  const { size, pan, zoom, turn, ripple, stretch, alone = 0 } = amount
  // About its size in 2008. Edges that come into the sheet are mirrored, and
  // lost in the crowd.
  const crowd = size * (1 + 0.18 * zoom * wave(89, 4 * a + 3)) - 1
  return {
    x: far * pan * (0.075 * wave(71, a) + 0.03 * wave(43, 3 * a)),
    y: far * pan * (0.075 * wave(83, 2 * a + 1) + 0.03 * wave(47, 5 * a)),
    turn: far * turn * (0.34 * wave(97, 3 * a + 2) + 0.12 * wave(59, a + 4)),
    zoom: far * (crowd + (max(0.38, crowd) - crowd) * alone),
    ripple: far * ripple * (0.034 + 0.02 * wave(67, a + 5)),
    phase: [a + (tau * s) / 46, 2 * a - (tau * s) / 61],
    stretch: far * stretch * 0.15 * wave(79, 2 * a),
  }
}

// A photograph left on its own settles and comes nearer, so that its edges
// stay outside the frame. In a crowd nobody sees them.
export function settle(amount, thin) {
  const k = min(1, max(0, thin)) ** 3
  return {
    ...amount,
    pan: amount.pan * (1 - 0.75 * k),
    turn: amount.turn * (1 - 0.8 * k),
    ripple: amount.ripple * (1 - 0.8 * k),
    stretch: amount.stretch * (1 - 0.6 * k),
    alone: k * min(1, amount.pan + amount.turn),
  }
}

// How many photographs are left: sixteen at 0, one at 1. Most of the range
// stays crowded. Only the far end is down to a few.
export const breadth = (thin) => 1 + (count - 1) * (1 - min(1, max(0, thin)) ** 2.2)

// How strongly each photograph's large shapes stand out, measured, mean 1.
const bold = [0.87, 0.94, 0.85, 0.96, 0.94, 1.07, 1.07, 0.92, 0.93, 0.96, 1.02, 1.14, 1.11, 1.12, 1.2, 0.98]
const fade = 0.7

// Shares that add up to sixteen. Photographs fade out one after another and
// the ones still in stay level, so none of them leads until few are left.
// Each has a slow rise and fall that decides whose turn it is. `last` is the
// one that should outlast the rest, and `pull` is how sure that is, 0 to 1.
export function shares(s, thin, last, pull) {
  if (!(thin > 0)) return Array(count).fill(1)
  const up = bold.map((_, i) => {
    const a = i * 2.399963
    return (
      sin((tau * s) / (170 + 90 * hash(i + 3)) + 2.6 * a) +
      0.35 * sin((tau * s) / (67 + 20 * hash(i + 8)) + a) +
      (i === last ? 3.4 * pull : 0)
    )
  })
  // Once some have gone, bold shapes would show first. Hold those back.
  const even = bold.map((b) => b ** (-1.2 * ease(thin / 0.5)))
  const target = breadth(thin)
  // The leader is always fully in, so a change of leader is a slow crossfade.
  let low = min(...up) - fade, high = max(...up) - fade
  for (let k = 0; k < 40; k++) {
    const line = (low + high) / 2
    if (up.reduce((n, v) => n + ease((v - line) / fade), 0) > target) low = line
    else high = line
  }
  const w = up.map((v, i) => even[i] * ease((v - low) / fade))
  const sum = w.reduce((x, y) => x + y)
  return w.map((v) => (v * count) / sum)
}
