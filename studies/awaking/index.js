// Awaking, after Igor Spasić. See upstream/ for awaking.kt and the BSD notice.
const { cos, sin, min, max, floor, sqrt, exp, tanh } = Math
const tau = 2 * Math.PI
// ImageData stores R, G, B and A in order, low byte first on little-endian hosts.
function rgba(rgb) {
  return 0xff000000 | ((rgb & 255) << 16) | (rgb & 0xff00) | (rgb >> 16)
}
const paper = rgba(0x33332d)
const palette = [
  0xf8f9fa, 0xe9ecef, 0xdee2e6, 0xced4da, 0xadb5bd, 0x6c757d, 0x495057, 0x343a40, 0x212529,
].map(rgba)
function ease(x) {
  x = min(1, max(0, x))
  return x * x * (3 - 2 * x)
}

// The jump halfway through Gȧrt's CubicInOut makes the long, fine spokes.
// The short reversal after the jump knots the threads back into a hexagon.
function distance(u) {
  return u < 0.5 ? 4 * u * u * u : 1 + 2 * (u - 1) * u * u
}

// Cardinal spline at tension 0.1. Sum the lengths of the 50 short chords
// between each pair of knots, then take 500 samples at equal distances.
function spline(points) {
  const x = [points[0].x],
    y = [points[0].y],
    length = [0]
  for (let i = 1; i < points.length; i++) {
    const a = points[max(0, i - 2)],
      b = points[i - 1]
    const c = points[i],
      d = points[min(i + 1, points.length - 1)]
    for (let j = 1; j <= 50; j++) {
      const t = j / 50,
        u = 1 - t
      const s = ease(t),
        m = 0.45 * t * u * u,
        n = -0.45 * t * t * u
      const px = b.x + s * (c.x - b.x) + m * (c.x - a.x) + n * (d.x - b.x)
      const py = b.y + s * (c.y - b.y) + m * (c.y - a.y) + n * (d.y - b.y)
      const k = x.length - 1
      length.push(length[k] + sqrt((px - x[k]) ** 2 + (py - y[k]) ** 2))
      x.push(px)
      y.push(py)
    }
  }
  const path = new Float32Array(1000)
  for (let j = 0, k = 1; j < 500; j++) {
    const target = (j / 499) * length[length.length - 1]
    while (length[k] < target) k++
    const f = (target - length[k - 1]) / (length[k] - length[k - 1])
    path[j * 2] = x[k - 1] + f * (x[k] - x[k - 1])
    path[j * 2 + 1] = y[k - 1] + f * (y[k] - y[k - 1])
  }
  return path
}

function engraving() {
  let seed = 20251105
  const jitter = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return 40 * (seed / 4294967296) - 20
  }
  // createNtagonPoints takes radians. PathMeasure includes both endpoints.
  return Array.from({ length: 200 }, (_, i) => {
    const side = (6 * i) / 199,
      f = side - floor(side)
    const a = 15 + (floor(side) * tau) / 6,
      b = a + tau / 6
    const x = 800 * ((1 - f) * cos(a) + f * cos(b))
    const y = 800 * ((1 - f) * sin(a) + f * sin(b))
    const path = spline(
      Array.from({ length: 80 }, (_, j) => {
        const r = distance(j / 79)
        return { x: r * x + jitter(), y: r * y + jitter() }
      }),
    )
    return {
      angle: Math.atan2(y, x),
      path,
      id: i,
      speed: 1 + 0.11 * sin(8.213 * i) + 0.05 * cos(i * 27.4),
    }
  })
}

const voices = {
  bass: { arms: 3, spread: 0.14, rise: 0.49, tail: 1.5, turn: 0.9, gain: 1.45 },
  chord: { arms: 6, spread: 0.97, rise: 0.62, tail: 1.4, turn: -1.2, gain: 0.88 },
  melody: { arms: 2, spread: 0.96, rise: 0.36, tail: 1.1, turn: 2.7, gain: 1.06 },
  pluck: { arms: 9, spread: 0.99, rise: 0.24, tail: 0.72, turn: -3.4, gain: 0.84 },
  drum: { arms: 1, spread: 0.12, rise: 0.21, tail: 0.58, turn: 0.6, gain: 1.12 },
}

function note(pulse, start) {
  const { name, amount, duration, pitch } = pulse
  const voice = voices[name]
  const hold = min(8, max(0, duration ?? 0))
  const cents = Number.isFinite(pitch) ? pitch : 0
  const angle = ((cents % 1200) / 1200 - 0.25) * tau
  const turn = voice.turn * (1 + 0.26 * tanh(cents / 2400))
  return { ...voice, start, hold, angle, turn, gain: voice.gain * amount }
}

// Every strike sends a fresh bend through the knots of each strand.
// The first flash is sharp. A sustained note keeps twisting the wire
// behind it. Neighbouring rays share the broad gesture but not the timing.
function field(notes, now, reduced) {
  const waves = []
  for (const note of notes) {
    const { arms, spread, rise, tail, start, hold, turn, gain, angle } = note
    const age = now - start
    if (age <= 0) continue
    const release = 1 - ease((age - rise - hold) / tail)
    const phase = age * turn
    const strength = release * gain
    const arrive = ease(age / (rise * 0.48))
    const charge = strength * (0.62 + 0.48 * exp(-age * 1.6))
    const seed = start * 123.85 + angle * 7 + arms * 1.34
    waves.push({ age, phase, strength, spread, angle, rise, arms, arrive, charge, seed })
  }
  return ({ angle, id, speed }) => {
    let strength = 0,
      light = 0,
      outer = 0,
      twist = 0,
      energy = 0
    const sparks = []
    for (const w of waves) {
      const u = angle - w.angle
      const bias = 1 + 0.18 * cos(u)
      if (reduced) {
        light += w.strength * ease(w.age / 0.3) * bias * (1 + w.spread * cos(u * w.arms))
        continue
      }
      const pattern = u * w.arms - w.phase
      const envelope = w.charge * bias
      const amp = envelope * (1 + w.spread * cos(pattern))
      const phase = w.seed + id * 15.195 + angle * w.arms
      const head = (w.age * speed * (1 + 0.115 * sin(phase))) / w.rise
      const bend = amp * w.arrive
      strength += amp * (0.22 + 0.78 * w.arrive)
      outer += envelope * (1 + w.spread * cos(pattern + 0.64)) * w.arrive
      energy += w.strength * w.arrive
      twist += bend * sin(pattern)
      if (amp > 0.002) sparks.push({ head, amp, phase, turn: w.phase })
    }
    if (reduced) return { inner: 1, outer: 1, twist: 0, light: tanh(light) }
    const gain = 1.18 / max(1, 0.8 + 0.38 * energy)
    return {
      inner: 1.08 * tanh(strength * gain),
      outer: 1.04 * tanh(outer * gain),
      twist: 0.11 * tanh(twist),
      light: ease(2.7 * strength),
      sparks,
      gain,
      time: now,
    }
  }
}

// Draw in order of distance along the spline. A knot at the edge
// can still be burning from one attack as a new one starts at the hub.
// Only the sparse control points need trigonometry. The pen interpolates
// their offsets while it walks the original 500 distance samples.
const stride = 8
function ignite(ray, wave, controls) {
  const { id, angle, speed } = ray
  const nx = cos(angle),
    ny = sin(angle)
  const force = wave.gain
  for (let k = 0; k < controls.length; k += 4) {
    const u = (k * stride) / (4 * 499)
    let along = 0,
      across = 0,
      glow = 0,
      bolt = 0
    for (const s of wave.sparks) {
      const lag = s.head - u
      if (lag < -0.06) continue
      const attack = s.amp * ease((lag + 0.06) / 0.08)
      const front = attack * max(0, 1 - 10 * Math.abs(lag - 0.055))
      const phase = s.phase + s.turn * 2 + u * 5
      const wind = 0.72 * attack + 0.54 * front
      const ripple = lag * (5 + 1.8 * speed)
      across += wind * (sin(phase + ripple) + 0.48 * sin(phase * 1.7 + 2.1 * ripple))
      along += wind * cos(phase - ripple * 1.3)
      glow += attack
      bolt += front
    }
    const reach = ease(u / 0.11)
    const power = tanh(force * glow)
    // A travelling kink over a slower sideways sweep. The rim folds
    // and unfolds at the return of the cubic, even during a long hold.
    const time = wave.time * speed
    const fine = sin(id * 9.93 + k * 25.32 + 27 * time) * cos(id + k * 4.72 - 12 * time)
    const curl = sin(id * 77.19 + k * 0.39 - time * 12)
    const tip = tanh(bolt * force)
    const flicker = sin(id * 51.11 + k * 0.23 - time * 16)
    const a = reach * (26 * tanh(force * across) + power * (10 * curl + 11 * fine) + 8 * tip * fine)
    const b = reach * (16 * tanh(force * along) + power * (11 * flicker - 7 * fine))
    controls[k] = b * nx - a * ny
    controls[k + 1] = b * ny + a * nx
    controls[k + 2] = ease(glow * 4) * (0.73 + 0.26 * flicker + 0.35 * tip)
    controls[k + 3] = tip * (0.7 + 0.3 * curl)
  }
}

const mix = Float32Array.from({ length: 500 }, (_, i) => ease((i - 148) / 160))

// The 99,800 short strokes are expensive to submit individually to Canvas.
// Cover each pixel along a segment's longer axis, blending the two edges
// according to their fractional pixel coverage. Store opaque RGBA pixels.
function blend(pixels, i, rgb, a) {
  const dst = pixels[i]
  const rb = dst & 0xff00ff,
    g = dst & 0x00ff00
  pixels[i] =
    0xff000000 |
    ((rb + (Math.imul((rgb & 0xff00ff) - rb, a) >> 8)) & 0xff00ff) |
    ((g + ((((rgb & 0x00ff00) - g) * a) >> 8)) & 0x00ff00)
}

function stroke(pixels, x, y, px, py, rgb, width, alpha) {
  const dx = px - x,
    dy = py - y
  const steep = Math.abs(dx) < Math.abs(dy)
  const stride = steep ? 1 : 1024
  const lo = steep ? min(y, py) : min(x, px)
  const hi = steep ? max(y, py) : max(x, px)
  const slope = steep ? dx / dy : dy / dx
  const mid = steep ? x - slope * y : y - slope * x
  const reach = sqrt(1 + slope * slope)
  const r = width === 1 ? 0.5 : (width * reach) / 2
  for (let j = max(0, floor(lo)); j < hi && j < 1024; j++) {
    const centre = mid + slope * (j + 0.5)
    if (centre < -r || centre >= 1024 + r) continue
    const start = centre - r
    const a = alpha * (min(j + 1, hi) - max(j, lo))
    let k = floor(start)
    let i = steep ? j * 1024 + k : j + k * 1024
    if (width === 1) {
      const f = start - k
      if (k >= 0) blend(pixels, i, rgb, min(256, a * reach * (1 - f)) | 0)
      if (k < 1023) blend(pixels, i + stride, rgb, min(256, a * reach * f) | 0)
    } else {
      // The two wider pens only visit the inner tangle.
      if (start < 0 || centre + r > 1024) continue
      const end = centre + r
      blend(pixels, i, rgb, (a * (k + 1 - start)) | 0)
      i += stride
      while (++k + 1 <= end) {
        blend(pixels, i, rgb, a | 0)
        i += stride
      }
      if (k < end) blend(pixels, i, rgb, (a * (end - k)) | 0)
    }
  }
}

function thread(pixels, ray, wave, controls) {
  const { inner, outer, twist, light, sparks } = wave
  if (light < 0.002) return
  const path = ray.path
  if (sparks) ignite(ray, wave, controls)
  let x = 0,
    y = 0
  for (let j = 0; j < 500; j++) {
    const u = mix[j]
    const a = inner + (outer - inner) * u
    const b = twist * (1 - 1.5 * u)
    let px = 512 + a * path[2 * j] - b * path[2 * j + 1]
    let py = 512 + a * path[2 * j + 1] + b * path[2 * j]
    let power = light,
      flash = 0
    if (sparks) {
      const at = floor(j / stride) * 4,
        f = (j % stride) / stride
      px += controls[at] * (1 - f) + controls[at + 4] * f
      py += controls[at + 1] * (1 - f) + controls[at + 5] * f
      power *= controls[at + 2] * (1 - f) + controls[at + 6] * f
      flash = controls[at + 3] * (1 - f) + controls[at + 7] * f
    }
    if (j && power > 0.002) {
      const k = j - 1
      const rgb = palette[floor(k / 16) % palette.length]
      const alpha = k > 400 ? 256 - floor(k / 3) : 256
      stroke(pixels, x, y, px, py, rgb, k < 200 ? 2 : 1, alpha * min(1, power))
      if (k >= 100 && k <= 200) stroke(pixels, x, y, px, py, rgb, 10, 80 * power)
      if (flash > 0.016) stroke(pixels, x, y, px, py, palette[0], 1, 246 * flash * light)
    }
    x = px
    y = py
  }
}

let rays
function paint(c, reduced = false) {
  rays ??= engraving()
  const sheet = c.createImageData(1024, 1024)
  const pixels = new Uint32Array(sheet.data.buffer)
  const controls = new Float32Array(4 * (Math.ceil(499 / stride) + 1))
  let last, anchor, position, speed, notes, resting
  return ({ t, reset, resetAt, pulses = [], values }) => {
    const rate = 0.5 + 0.5 * min(1.5, max(0, values?.drift ?? 1))
    if (reset || last == null || t < last) {
      anchor = resetAt ?? t
      position = 0
      speed = rate
      notes = []
      resting = false
    }
    const now = position + (t - anchor) * speed
    for (const p of pulses) {
      if (p.t > t || !(p.amount > 0) || !Object.hasOwn(voices, p.name)) continue
      notes.push(note(p, position + (p.t - anchor) * speed))
    }
    if (rate !== speed) {
      position = now
      anchor = t
      speed = rate
    }
    last = t
    notes = notes.filter((p) => now < p.start + p.rise + p.hold + p.tail)
    if (resting && !notes.length) return
    resting = !notes.length
    pixels.fill(paper)
    if (!resting) {
      const wave = field(notes, now, reduced)
      for (const ray of rays) thread(pixels, ray, wave(ray), controls)
    }
    // A single antialiased dot is left when the last wave dies out.
    for (let y = 509; y <= 514; y++) {
      for (let x = 509; x <= 514; x++) {
        const d = sqrt((x - 511.5) ** 2 + (y - 511.5) ** 2)
        blend(pixels, y * 1024 + x, palette[0], (256 * ease(3.25 - d)) | 0)
      }
    }
    c.putImageData(sheet, 0, 0)
  }
}

export const studies = [
  {
    name: 'Awaking',
    artist: 'Igor Spasić',
    href: 'https://github.com/igr/gart/blob/main/arts/circledots/awaking.png',
    source:
      'https://github.com/igr/gart/blob/5ce5e32c4b71554bc7caf7dec7965dd1b4e0d7b5/arts/circledots/src/circledots/awaking/awaking.kt',
    code: '73 lines of Kotlin',
    license: 'BSD-2-Clause',
    date: '2025-11-05',
    description:
      'Follow a white thread out of the central tangle. A sudden jump in the spacing of its knots pulls it straight. It doubles back at the far end, where two hundred threads trace the sides of a hexagon.',
    response:
      'Each strike lights the threads at the centre. The flash bends each thread in a different place on its way to the rim. Bass opens the whole drawing, melody two arms and chords six. The outer knots keep turning until the last spark dies back to one point.',
    width: 1024,
    height: 1024,
    paint,
  },
]
