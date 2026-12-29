// The photographic plate. Adapted from SF12.kt by Igor Spasić (BSD-2-Clause).
import { envelope } from './signals.js'
import { chamber, randomSource, distanceAt, positionAt } from './chamber.js'

const { PI, min, max, floor, ceil, cos, sin } = Math
const paper = '#ded5af',
  chalk = '#fff6cf'
const SIZE = 1024
function layer(w, h) {
  const canvas =
    typeof OffscreenCanvas !== 'undefined'
      ? new OffscreenCanvas(w, h)
      : document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas.getContext('2d')
}

function dot(c, x, y, r) {
  c.moveTo(x + r, y)
  c.arc(x, y, r, 0, 2 * PI)
}

function background() {
  const c = layer(SIZE, SIZE)
  const rnd = randomSource(71)
  const grain = c.createImageData(SIZE, SIZE)
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++) {
      const i = (x + SIZE * y) * 4
      const r = ((x - 510) ** 2 + (y - 465) ** 2) / 512 ** 2
      const noise = (rnd() + rnd() - 1) * 14
      const tone = 53 - r * 7 + noise
      grain.data[i] = tone
      grain.data[i + 1] = tone + 0.5
      grain.data[i + 2] = tone - 5
      grain.data[i + 3] = 255
    }
  c.putImageData(grain, 0, 0)

  // The 5 × 5 registration marks and unconnected boiling in the liquid.
  c.fillStyle = paper
  for (let i = 0; i < 1400; i++) {
    c.globalAlpha = 0.12 + 0.3 * rnd()
    c.beginPath()
    dot(c, rnd() * SIZE, rnd() * SIZE, 0.44 + rnd() * 0.86)
    c.fill()
  }
  c.globalAlpha = 0.49
  c.beginPath()
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 5; j++) {
      const x = SIZE * (0.1 + i * 0.2) + 6 * rnd() - 3,
        y = SIZE * (0.1 + j * 0.2) + 6 * rnd() - 3
      c.moveTo(x - 7, y)
      c.lineTo(x + 7, y)
      c.moveTo(x, y - 7)
      c.lineTo(x, y + 7)
    }
  c.strokeStyle = paper
  c.lineWidth = 1.25
  c.stroke()
  return c.getImageData(0, 0, SIZE, SIZE)
}

// A track covers very few pixels in a large rectangle. Cache the
// antialiased footprint of each bubble and only develop those pixels.
// The dot offsets let us truncate a path exactly, even for a late cue.
function develop({ dots, red }) {
  const offsets = new Uint32Array(dots.length + 1)
  const pixels = []
  const coverage = []
  for (const [i, d] of dots.entries()) {
    const r = d.r * (red ? 1.42 : 1)
    const left = max(0, ceil(d.x - r - 1)),
      right = min(SIZE, floor(d.x + r) + 1)
    const bottom = min(SIZE, floor(d.y + r) + 1)
    for (let y = max(0, ceil(d.y - r - 1)); y < bottom; y++) {
      for (let x = left; x < right; x++) {
        const dx = x + 0.5 - d.x,
          dy = y + 0.5 - d.y
        const alpha = r + 0.5 - Math.sqrt(dx * dx + dy * dy)
        if (alpha > 0) {
          pixels.push(4 * (y * SIZE + x))
          coverage.push(min(alpha, 1))
        }
      }
    }
    offsets[i + 1] = pixels.length
  }
  return { pixels: new Uint32Array(pixels), coverage: new Float32Array(coverage), offsets, red }
}

function expose(cache, data, track, t, levels) {
  const distance = distanceAt(track, t)
  let stamp = cache.get(track)
  if (!stamp || stamp.red !== track.red) {
    stamp = develop(track)
    cache.set(track, stamp)
  }
  const { pixels, coverage, offsets, red } = stamp
  const old = max(0, t - track.end) / track.life
  const opacity = red
    ? 1
    : track.kind === 'stray'
      ? 0.37
      : track.kind === 'beam'
        ? 0.72
        : track.light
          ? 0.98
          : 0.88
  const ink = (1 - old) ** 1.65 * opacity
  const lift = levels ? 0.28 * levels[track.light ? 1 : 0] : 0
  const r = (red ? 240 : 222) + lift * 70
  const g = (red ? 96 : 213) + lift * 190
  const b = (red ? 49 : 175) + lift * 160
  const count = visibleDots(track.dots, distance)
  for (let j = 0; j < offsets[count]; j++) {
    const i = pixels[j],
      a = coverage[j] * ink
    data[i] += (r - data[i]) * a
    data[i + 1] += (g - data[i + 1]) * a
    data[i + 2] += (b - data[i + 2]) * a
  }
  return count
}

function visibleDots(dots, s) {
  let lo = 0,
    hi = dots.length
  while (lo < hi) {
    const i = (lo + hi) >> 1
    if (dots[i].s <= s) lo = i + 1
    else hi = i
  }
  return lo
}

function halo(c, x, y, r, red, amount) {
  const glow = c.createRadialGradient(x, y, 0, x, y, r)
  glow.addColorStop(0, red ? '#ff7842' : '#ffedb8')
  glow.addColorStop(0.23, red ? '#ff672d65' : '#ffdf9265')
  glow.addColorStop(1, red ? '#ff602600' : '#ffdc8800')
  c.globalAlpha = amount
  c.fillStyle = glow
  c.fillRect(x - r, y - r, 2 * r, 2 * r)
}

function leadingEdge(c, track, t, count) {
  if (t >= track.end || track.kind === 'stray') return
  const { x, y } = positionAt(track, t)
  const strength = track.kind === 'beam' ? 0.54 : track.kind === 'delta' ? 0.46 : 1
  const s = distanceAt(track, t)
  const hot = track.red
  halo(c, x, y, hot ? 26 : 17, hot, strength * 0.65)
  c.fillStyle = hot ? '#ffb066' : chalk
  const dots = track.dots
  // The newest few bubbles are still bright. Follow the curve even
  // at the very end of a spiral, where many turns fit under the tip.
  c.globalAlpha = 0.86 * strength
  c.beginPath()
  for (let i = count - 1; i >= 0 && dots[i].s > s - 48; i--) {
    const d = dots[i]
    dot(c, d.x, d.y, d.r * (hot ? 1.8 : 1.5) * (1 - (s - d.s) / 70))
  }
  c.fill()
  c.globalAlpha = strength
  c.fillStyle = chalk
  c.beginPath()
  dot(c, x, y, hot ? 3.1 : 2.35)
  c.fill()
}

function collision(c, { x, y, h, t, energy, red }, now) {
  const age = now - t
  if (age < 0 || age >= 0.62) return
  const flash = Math.exp(-age * 8)
  const heat = energy * (1 - age / 0.62) ** 2
  // A little spray of boiling liquid right at the discontinuity.
  // Fixed angles and radii, so the same collision never flickers.
  halo(c, x, y, 26 + 62 * energy + 80 * age, red, heat)
  c.fillStyle = red ? '#ff9e58' : chalk
  c.globalAlpha = heat
  c.beginPath()
  for (let i = 0; i < 22; i++) {
    const a = h + i * 2.4
    const r = (1 - flash * 0.91) * energy * (7 + ((i * 17) % 33))
    dot(c, x + cos(a) * r, y + sin(a) * r, 1 + (i % 3) * 0.5)
  }
  c.fill()
  c.globalAlpha = min(1, flash * 1.7)
  c.fillStyle = '#fffce1'
  c.beginPath()
  dot(c, x, y, 2.5 + flash * 6 * energy)
  c.fill()
}

export function plate(c, reducedMotion = false) {
  const glass = background()
  const image = c.createImageData(SIZE, SIZE)
  const cache = new WeakMap()
  const low = envelope(),
    high = envelope()
  let advance, origin, last, previousLevels
  return (picture) => {
    const { t, pulses, reset } = picture
    if (!advance || reset || t < last) {
      advance = chamber()
      origin = picture.resetAt ?? t
    } else if (last === t && !pulses.length) return
    last = t
    // With reduced motion hold the opening plate and let the two
    // families of ink brighten slightly, without sparks or travel.
    let levels
    if (reducedMotion) {
      levels = [low(picture, 'flare'), high(picture, 'reply')].map((v) => Math.round(v * 20) / 20)
      if (!reset && levels.every((v, i) => v === previousLevels?.[i])) return
      previousLevels = levels
    }
    const now = reducedMotion ? 0 : t - origin
    const hits = reducedMotion ? [] : pulses.map((p) => ({ ...p, t: p.t - origin }))
    const { tracks, vertices } = advance(now, hits)
    image.data.set(glass.data)
    const counts = tracks.map((track) => expose(cache, image.data, track, now, levels))
    c.putImageData(image, 0, 0)
    if (!reducedMotion) {
      tracks.forEach((track, i) => leadingEdge(c, track, now, counts[i]))
      for (const v of vertices) collision(c, v, now)
    }
    c.globalAlpha = 1
    c.fillStyle = '#cac4a2'
    c.beginPath()
    c.rect(0, 0, SIZE, SIZE)
    c.roundRect(10, 10, SIZE - 20, SIZE - 20, 32)
    c.fill('evenodd')
  }
}
