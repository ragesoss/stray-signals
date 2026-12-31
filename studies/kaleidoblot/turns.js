// A small Tonnetz around each departing pitch. A fifth goes right.
// Major and minor thirds run up and down the two diagonals. Add steps
// for more distant neighbours and reverse them for the inverse interval.
const h = Math.sqrt(3) / 2
const steps = [
  [0, 0],
  [0, 2 * h],
  [2, 0],
  [0.5, -h],
  [0.5, h],
  [-1, 0],
]
const classes = (tones) => [...new Set(tones.map((p) => ((Math.round(p / 100) % 12) + 12) % 12))]

function direction(from, to) {
  const a = classes(from),
    b = classes(to)
  const leaving = a.filter((n) => !b.includes(n))
  const arriving = b.filter((n) => !a.includes(n))
  if (!leaving.length && !arriving.length) return [0, 0]
  // Hold common notes still. When only adding or dropping a note,
  // measure its interval from the chord that stays behind.
  let x = 0,
    y = 0
  for (const p of leaving.length ? leaving : a) {
    for (const q of arriving.length ? arriving : b) {
      const d = (q - p + 12) % 12
      if (d === 6) continue // the tritone has two equally short paths
      const [dx, dy] = steps[Math.min(d, 12 - d)]
      x += d < 6 ? dx : -dx
      y += d < 6 ? dy : -dy
    }
  }
  // Break ties (including a lone tritone) toward the new tones on
  // the circle of fifths. Octave doublings and inversions agree.
  if (Math.hypot(x, y) < 1e-8) {
    for (const p of [...leaving, ...arriving]) {
      const sign = arriving.includes(p) ? 1 : -1
      x += sign * Math.cos((p * 7 * Math.PI) / 6)
      y += sign * Math.sin((p * 7 * Math.PI) / 6)
    }
  }
  const length = Math.max(1, Math.hypot(x, y))
  return [x / length, y / length]
}

// A host can also conduct a pair without naming the two chords. Let
// the sounding harmony steer the tilt and the print order set its sign.
export function turn(state, moves, tones) {
  let x = 0,
    y = 0
  for (const { from, to, strength } of moves) {
    const a = tones(from),
      b = tones(to)
    if (a && b) {
      const [dx, dy] = direction(a, b)
      x += strength * dx
      y += strength * dy
    } else {
      const { force, phase, harmony } = state
      const sound = Math.hypot(harmony, ...force.slice(0, 4), ...phase.slice(0, 4))
      const bend = Math.sign(to - from) * strength * Math.tanh(3 * sound)
      x += bend * Math.cos(harmony * 2)
      y += bend * Math.sin(harmony * 2)
    }
  }
  if (x || y) state.turn = { x, y }
}
