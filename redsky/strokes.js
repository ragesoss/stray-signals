// A broad brush travels down the paper and back up in the next lane.
// Measure its progress in paper pixels so a change of pace keeps the
// bristles anchored to the same hills. Calculate this once per strip.
export const passWidth = 52
export const divisions = 4
// One full pass, one lane's width, 44 pixels of lead and room for
// the largest bend and longest hairs. Keep this below the film width.
export const maxDelay = 196

export function washPath(height, width, grain) {
  return function row(y, start, end, paintAt, load, layers, blank, ink, index) {
    const v = (y + 0.5) / height
    const bow = 13 * Math.sin(5 * v + 0.4) + 6 * Math.sin(12 * v)
    const phase = v + 0.034 * Math.sin(2 * Math.PI * v)
    const weight = 204 + 14 * Math.sin(v * Math.PI)
    function edge(pass) {
      return pass * passWidth - 44 + bow + 15 * grain(pass * 0.7, y / 170) + 3 * grain(pass, y / 12)
    }
    const first = start - width + 1
    let pass = Math.floor((first + 44) / passWidth) - 1
    let left = edge(pass - 1),
      right = edge(pass)
    for (let x = start, p = index; x < end; x++, p++) {
      const entry = x - width + 1
      while (entry >= right) {
        left = right
        right = edge(++pass)
      }
      // A rounded, oblique fan. Hairs separate at the edges, keeping
      // their identity along a stroke. The terrain deflects the tip.
      const across = (entry - left) / (right - left)
      const u = 2 * across - 1
      const along = pass & 1 ? 1 - phase : phase
      const hair = grain(pass * 63 + across * 38, y / 95)
      const ridge = layers[p * 4] / 255
      const dark = Math.max(0, blank[4 * p] - ink[4 * p]) / 255
      const tip = u * u * 3.7 + u * 1.7 - 1.9 * hair - 1.8 * ridge - dark
      const contact = (pass + along) * passWidth + tip - 1
      paintAt[p] = Math.max(1, Math.min(maxDelay, contact - entry))
      load[p] = Math.round(weight + 36 * hair - 66 * u ** 6)
    }
  }
}

// The smaller brushes follow the music clock. A stroke is fixed in the
// paper's coordinates at its onset, even if the host batches many notes.
export function gestures(height, width, random) {
  let last
  return function start(p, distance) {
    const amount = Math.min(1, Math.max(0, p.amount ?? 1))
    const note = Number.isFinite(p.pitch)
      ? ((Math.round(p.pitch / 100) % 12) + 12) % 12
      : Math.floor(random() * 12)
    const melody = p.name === 'melody'
    const direction = note < 6 ? 1 : -1
    const length = Math.round(melody ? 98 + 124 * amount : 54 + 54 * amount)
    const sign = random() < 0.5 ? -1 : 1
    const nearby = !melody && last && p.t - last.onset < 1.4
    const cx = melody
      ? distance + ((note + 0.5) * (width - 98)) / 12
      : nearby
        ? last.cx
        : distance + width - 136
    const cy = nearby ? last.cy : height * (0.26 + 0.48 * random())
    const stroke = {
      onset: p.t,
      next: p.t,
      pass: 0,
      amount,
      melody,
      duration: melody ? 0.38 + 0.34 * amount : 0.5 + 0.38 * amount,
      length,
      cx,
      cy,
      y: Math.round(Math.max(0, Math.min(height - length, cy - length / 2))),
      sign,
      direction,
      dx: melody ? 142 * (random() - 0.5) : direction * (100 + 95 * amount),
      bow: (random() - 0.5) * 58,
      phase: random() * 6.28,
      reach: melody ? 10 + 17 * amount : 20 + 33 * amount,
    }
    if (melody) last = stroke
    return stroke
  }
}
