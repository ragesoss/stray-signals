// After Akshay Nair, Reflections (Circles p6, MIT, upstream/reflections/LICENSE).
import { collectionScore } from './patterns.js'
import { packed, mix } from './ink.js'

const { floor, ceil, min, max, abs, sqrt, sin, cos, PI } = Math
export const size = 800
const radius = 0.46 * size,
  center = (size - 1) / 2
const rays = 2000,
  depth = 6

// Intersect a unit ray from inside the unit disc with its wall. At the
// wall the positive root reduces to Nair's -2 dot(point, direction).
export function reflect(path, x, y, vx, vy) {
  path[0] = x
  path[1] = y
  for (let i = 2; i < path.length; i += 2) {
    const dot = x * vx + y * vy
    const d = i === 2 ? sqrt(max(0, dot * dot + 1 - x * x - y * y)) - dot : -2 * dot
    x += d * vx
    y += d * vy
    path[i] = x
    path[i + 1] = y
    const projection = 2 * (x * vx + y * vy)
    vx -= projection * x
    vy -= projection * y
  }
}

// Light from a single pigment accumulates as optical depth. This lets faint
// sixth reflections build up at the caustic without rounding to zero.
function segment(light, side, x, y, X, Y, alpha, startPhase = 0, endPhase = 0) {
  const vertical = abs(X - x) < abs(Y - y)
  let u = vertical ? y : x,
    v = vertical ? x : y,
    U = vertical ? Y : X,
    V = vertical ? X : Y
  if (u > U) {
    const a = u,
      b = v
    u = U
    v = V
    U = a
    V = b
    const tmp = startPhase
    startPhase = endPhase
    endPhase = tmp
  }
  if (U - u < 0.001) return
  const slope = (V - v) / (U - u),
    power = Math.round(65536 * alpha * sqrt(1 + slope * slope))
  // Keep subpixel coordinates in 16.16 fixed point in the inner loop.
  const across = vertical ? 1 : side,
    along = vertical ? side : 1
  const start = ceil(u),
    end = ceil(U)
  const step = Math.round(slope * 65536)
  let position = Math.round((v + (start - u) * slope) * 65536)
  const last = end * along
  if (startPhase !== endPhase) {
    const rate = (endPhase - startPhase) / (U - u)
    let phase = startPhase + (start - u) * rate
    for (let j = start * along; j < last; j += along, position += step, phase += rate) {
      const k = j + (position >> 16) * across
      const amount = (power * glow[phase | 0]) | 0
      const edge = ((amount * (position & 65535)) / 65536) | 0
      light[k] += amount - edge
      light[k + across] += edge
    }
    return
  }
  for (let j = start * along; j < last; j += along, position += step) {
    const k = j + (position >> 16) * across
    const edge = ((power * (position & 65535)) / 65536) | 0
    light[k] += power - edge
    light[k + across] += edge
  }
}

const background = packed('#001721'),
  disc = packed('#0d1c2e'),
  sand = packed('#d6bda3')
// p6 draws backwards from the sixth bounce with exponential easing.
// Convert coverage to optical depth, scaled from the original 3840 px print.
const gain = Float64Array.from({ length: depth }, (_, k) => {
  const opacity = 2 ** ((-10 * (k + 1)) / (depth + 1))
  return (-Math.log1p(-opacity) * size) / 3840
})
const exposure = Uint16Array.from({ length: 8192 }, (_, i) =>
  Math.round(256 * (1 - Math.exp(-i / 1024))),
)
function sheet() {
  const opening = new Uint32Array(size * size)
  for (let k = 0; k < opening.length; k++) {
    const x = (k % size) - center,
      y = floor(k / size) - center
    opening[k] = mix(
      background,
      disc,
      floor(256 * min(1, max(0, 0.48 * size + 0.5 - sqrt(x * x + y * y)))),
    )
  }
  return opening
}

// The first image is Nair's rim source. Ease off at the edge of the fan as
// the lamp leaves the wall, where a hard cutoff would reveal a straight seam.
function lamp({ travel, harmony, currents }) {
  let bass = 0,
    melody = 0,
    chord = 0
  for (const h of currents) {
    if (h.part === 0) {
      const f = min(1, h.age / 0.6)
      bass += h.power * f * f * (3 - 2 * f)
    }
    if (h.part === 2) chord += h.power
    if (h.part === 1) melody += h.power * sin(2 * PI * h.pitch + 1.4 * h.age)
  }
  const theta =
    0.48 * travel + 0.28 * harmony + 0.085 * Math.tanh(melody) + 0.035 * Math.tanh(chord)
  const r = 1 - 0.19 * (1 - cos(travel * 1.7)) - 0.2 * Math.tanh(bass)
  return { x: r * cos(theta), y: r * sin(theta), theta, feather: (1 - r) * 0.27 }
}

function transmission(u, feather) {
  if (!feather) return 1
  const a = min(1, min(u, 1 - u) / feather)
  return a * a * (3 - 2 * a)
}

const flightSpeed = 6.4 // mirror radii per second
const tail = 1.25
const lifetime = (depth * 2 + tail) / flightSpeed
const angles = Float64Array.from({ length: rays }, (_, i) => PI * (0.5 + (i + 0.5) / rays))

// The score may receive many frames together. Sample the lamp at each
// launch on the host timeline, including ticks and note gestures before it.
export function reflectionScore(reduced = false) {
  const motion = collectionScore(['Reflections'], [1], reduced)
  let last,
    packets = []
  return (picture) => {
    const { t, reset, resetAt, pulses, values } = picture
    if (reset || last == null || t < last) {
      packets = []
      last = resetAt ?? t
      motion({ t: last, reset: true, pulses: [], values })
    }
    packets = packets.filter((p) => t - p.t < lifetime)
    let first = 0
    if (!reduced) {
      for (let i = 0; i < pulses.length; i++) {
        const p = pulses[i]
        if (
          (p.name !== 'drum' && p.name !== 'pluck') ||
          p.t > t ||
          t - p.t >= lifetime ||
          !(p.amount > 0)
        )
          continue
        const at = max(last, p.t)
        const state = motion({ t: at, pulses: pulses.slice(first, i + 1), values })
        first = i + 1
        const pitch = Number.isFinite(p.pitch)
          ? (((p.pitch % 1200) + 1200) % 1200) / 1200
          : (state.currents.at(-1)?.pitch ?? 0)
        packets.push({
          t: p.t,
          amount: p.amount,
          pluck: p.name === 'pluck',
          pitch,
          source: lamp(state),
        })
      }
    }
    const state = motion({ t, pulses: first ? pulses.slice(first) : pulses, values })
    last = t
    return { source: lamp(state), packets, accent: reduced ? state.accent : 0 }
  }
}

// Render the two sharpest caustics at full resolution. Accumulate the
// faint later reflections and moving light on a softer half-size plane.
const half = size / 2,
  origin = (half - 1) / 2,
  small = radius / 2
function illuminate(light, soft, source, path) {
  const { x, y, theta, feather } = source
  for (let i = 0; i < rays; i++) {
    const a = theta + angles[i]
    const power = transmission((i + 0.5) / rays, feather)
    reflect(path, x, y, cos(a), sin(a))
    for (let k = 0; k < 2; k++) {
      segment(
        light,
        size,
        center + path[2 * k] * radius,
        center + path[2 * k + 1] * radius,
        center + path[2 * k + 2] * radius,
        center + path[2 * k + 3] * radius,
        gain[k] * power,
      )
    }
    for (let k = 2; k < depth; k++) {
      segment(
        soft,
        half,
        origin + path[2 * k] * small,
        origin + path[2 * k + 1] * small,
        origin + path[2 * k + 2] * small,
        origin + path[2 * k + 3] * small,
        gain[k] * power * 0.5,
      )
    }
  }
}

// In a circular mirror the first segment can be shorter. All subsequent
// chords of a ray have identical length. Cache that geometry at the attack.
const entry = 3 + 2 * (depth + 1)
function launch({ source, pluck, pitch }, path) {
  const { x, y, theta, feather } = source
  const focus = 0.09 + 0.82 * pitch
  // Sample alternate rays on the half-size plane and keep one compact
  // buffer per onset. Each entry holds two lengths, power and seven points.
  const stride = 2
  const low = pluck ? max(0, floor((focus - 0.09) * rays)) : 0
  const high = pluck ? min(rays, ceil((focus + 0.09) * rays)) : rays
  const paths = new Float32Array(ceil((high - low) / stride) * entry)
  let n = 0
  for (let i = low; i < high; i += stride) {
    const u = (i + 0.5) / rays
    const band = pluck ? max(0, 1 - ((u - focus) / 0.09) ** 2) ** 2 : 1
    const a = theta + angles[i]
    reflect(path, x, y, cos(a), sin(a))
    paths[n++] = Math.hypot(path[2] - x, path[3] - y)
    paths[n++] = Math.hypot(path[4] - path[2], path[5] - path[3])
    paths[n++] = band * transmission(u, feather)
    for (let j = 0; j < path.length; j++) paths[n++] = origin + small * path[j]
  }
  return paths
}

// Advance a soft stripe by distance along the ray. Short grazing paths
// can reflect several times before a ray through the centre arrives once.
const glow = Float32Array.from({ length: 513 }, (_, i) => {
  const z = i / 512
  return z < 0.2 ? 0.5 - 0.5 * cos((PI * z) / 0.2) : 0.5 + 0.5 * cos((PI * (z - 0.2)) / 0.8)
})
function pulse(light, paths, packet, t) {
  const head = (t - packet.t) * flightSpeed
  const width = packet.pluck ? tail : tail * 0.73
  const power = packet.amount * (packet.pluck ? 0.285 : 0.092)
  for (let i = 0; i < paths.length; i += entry) {
    const length = paths[i],
      chord = paths[i + 1],
      weight = paths[i + 2]
    if (head - width > length + (depth - 1) * chord) continue
    let start = 0
    for (let k = 0; k < depth && start < head; k++) {
      const distance = k ? chord : length
      const end = start + distance
      if (end > head - width && distance > 1e-6) {
        const j = i + 3 + 2 * k
        const x = paths[j],
          y = paths[j + 1]
        const dx = (paths[j + 2] - x) / distance,
          dy = (paths[j + 3] - y) / distance
        const a = (power * weight) / (1 + 0.18 * k)
        const lo = max(0, head - width - start)
        const hi = min(distance, head - start)
        const scale = 512 / width
        segment(
          light,
          half,
          x + lo * dx,
          y + lo * dy,
          x + hi * dx,
          y + hi * dy,
          a,
          (head - start - lo) * scale,
          (head - start - hi) * scale,
        )
      }
      start = end
    }
  }
}

export function reflections(context, reduced = false) {
  const score = reflectionScore(reduced)
  const image = context.createImageData(size, size)
  const pixels = new Uint32Array(image.data.buffer),
    opening = sheet()
  const soft = new Uint32Array(half * half),
    base = new Uint32Array(size * size),
    light = new Uint32Array(half * half)
  const path = new Float64Array(2 * (depth + 1))
  const softEdge = new Uint32Array(half * half)
  const launches = new WeakMap()
  let previous
  return (picture) => {
    const state = score(picture)
    const { source, packets, accent } = state
    if (source.x !== previous?.source.x || source.y !== previous?.source.y) {
      base.fill(0)
      soft.fill(0)
      illuminate(base, soft, source, path)
    } else if (
      !picture.reset &&
      !packets.length &&
      !previous.packets.length &&
      previous.accent === accent
    )
      return
    previous = state
    light.set(soft)
    for (const packet of packets) {
      if (!launches.has(packet)) launches.set(packet, launch(packet, path))
      pulse(light, launches.get(packet), packet, picture.t)
    }
    // Smooth the broad pulse fronts before interpolation. The original
    // high-resolution caustics in the base layer remain sharp.
    for (let i = half; i < light.length - half; i++) {
      softEdge[i] = (light[i - 1] + 2 * light[i] + light[i + 1]) / 4
    }
    for (let i = half; i < light.length - half; i++) {
      light[i] = (softEdge[i - half] + 2 * softEdge[i] + softEdge[i + half]) / 4
    }
    pixels.set(opening)
    const strength = (1 + accent) / 64
    for (let y = 2; y < size - 2; y++) {
      const row = (y >> 1) * half,
        other = y & 1 ? half : -half
      for (let x = 2; x < size - 2; x++) {
        const i = y * size + x,
          j = row + (x >> 1),
          next = x & 1 ? 1 : -1
        const spread =
          (9 * light[j] + 3 * (light[j + other] + light[j + next]) + light[j + next + other]) / 16
        const edge = (base[i] * 4 + base[i - 1] + base[i + 1] + base[i - size] + base[i + size]) / 8
        const value = spread + edge
        if (value)
          pixels[i] = mix(opening[i], sand, exposure[min(8191, Math.round(value * strength))])
      }
    }
    context.putImageData(image, 0, 0)
  }
}
