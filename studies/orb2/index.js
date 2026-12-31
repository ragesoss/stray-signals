// Orb2, after Igor Spasić. See upstream/Orb2.kt and upstream/LICENSE.
const { PI, sin, cos, abs, min, max, sqrt, tanh } = Math
const tau = 2 * PI
const width = 1024
const pearl = 0xedeae5
const charcoal = '#33332d'
const cool85 = [0x00a0b0, 0x6a4a3c, 0xcc333f, 0xeb6841, 0xedc951]
const inks = cool85.concat(cool85.slice().reverse())

// Gȧrt's Flow2 measures the angle clockwise from the top of the page.
export function current(x, y) {
  const a =
    tau *
    (sin(x * 0.017) * 0.5 +
      cos(y * 0.013) * 0.3 +
      sin((x + y) * 0.007) * 0.4 +
      cos((x - y) * 0.023) * 0.2 +
      sin(x * y * 0.00005) * 0.3)
  const m = 0.6 + abs(sin((x + y) * 0.005)) * 0.8
  return [m * sin(a), -m * cos(a)]
}

const grid = 257
function field() {
  const v = new Float32Array(grid * grid * 2)
  let i = 0
  for (let y = 0; y <= width; y += 4) {
    for (let x = 0; x <= width; x += 4) {
      const [dx, dy] = current(x, y)
      v[i++] = dx
      v[i++] = dy
    }
  }
  return v
}

export const count = 18700
function source() {
  let seed = 20260419
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return (seed / 4294967296) * width
  }
  const points = []
  while (points.length < count) {
    // One random x for the ink, an independent draw for the position.
    const shade = random()
    const y = random()
    const x = random()
    if ((x - 512) ** 2 + (y - 512) ** 2 > 495 ** 2) continue
    points.push({ x, y, ink: inks[Math.floor((shade + y) / 100) % inks.length] })
  }
  return points
}

// Store all four channels in one word. Interpolate pairs of bytes in parallel.
const little = new Uint8Array(Uint32Array.of(1).buffer)[0]
function rgba(rgb) {
  return little
    ? (0xff000000 | ((rgb & 255) << 16) | (rgb & 0xff00) | (rgb >> 16)) >>> 0
    : ((rgb << 8) | 255) >>> 0
}
function blend(a, b, t) {
  const mask = 0xff00ff
  const lo = a & mask
  const hi = (a >>> 8) & mask
  return (
    ((lo + ((((b & mask) - lo) * t) >> 8)) & mask) |
    (((hi + (((((b >>> 8) & mask) - hi) * t) >> 8)) & mask) << 8)
  )
}

// Subpixel footprints of the two-pixel brush. Cache coverage at 16 positions
// across each axis so that very small shifts do not snap to the pixel grid.
function brush() {
  const coverage = new Uint8Array(256 * 25)
  const offsets = new Int16Array(256 * 25)
  const first = new Uint16Array(257)
  let i = 0
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      first[16 * y + x] = i
      for (let j = -2; j <= 2; j++) {
        for (let k = -2; k <= 2; k++) {
          const d = Math.hypot(k + 0.5 - (x + 0.5) / 16, j + 0.5 - (y + 0.5) / 16)
          if (d >= 2.48) continue
          coverage[i] = 169 * min(1, 2.48 - d)
          offsets[i++] = width * j + k
        }
      }
    }
  }
  first[256] = i
  return { coverage, offsets, first }
}

// Interleave the tracers in drawing order, as in Orb2.kt. Leave an extra
// eight steps on each line so individual grains can run ahead of the print.
export function runs(v = field()) {
  const points = source()
  const steps = 63
  const n = count * steps
  const xx = new Float32Array(n)
  const yy = new Float32Array(n)
  for (let l = 0; l < count; l++) {
    let { x, y } = points[l]
    for (let k = l; k < n; k += count) {
      if (x < 2 || x >= 1022 || y < 2 || y >= 1022) break
      const u = x * 0.25
      const w = y * 0.25
      const i = 2 * ((u | 0) + (w | 0) * grid)
      const j = i + 2 * grid
      const s = u - (u | 0)
      const t = w - (w | 0)
      const a = (1 - s) * (1 - t),
        b = s * (1 - t),
        c = (1 - s) * t,
        d = s * t
      x += 1.55 * (a * v[i] + b * v[i + 2] + c * v[j] + d * v[j + 2])
      y += 1.55 * (a * v[i + 1] + b * v[i + 3] + c * v[j + 1] + d * v[j + 3])
      xx[k] = x
      yy[k] = y
    }
  }
  const seen = new Uint8Array(width * width)
  // Walk backwards, keeping just the visible layers. The paths converge
  // so strongly along some seams that a single pixel can have hundreds.
  const paths = []
  for (let k = n - 8 * count - 1; k >= 0; k--) {
    const x = xx[k]
    const y = yy[k]
    if ((x - 512) ** 2 + (y - 512) ** 2 > 445 ** 2) continue
    const p = (y | 0) * width + (x | 0)
    if (seen[p] >= 2) continue
    seen[p - width - 1]++
    seen[p - width]++
    seen[p - width + 1]++
    seen[p - 1]++
    seen[p]++
    seen[p + 1]++
    seen[p + width - 1]++
    seen[p + width]++
    seen[p + width + 1]++
    paths.push(k)
  }
  return {
    xx,
    yy,
    paths: Uint32Array.from(paths.reverse()),
    colours: Uint32Array.from(points, (p) => rgba(p.ink)),
  }
}

const voices = {
  bass: { speed: 450, reach: 590, pitch: 700, period: 1.22, size: 25, decay: 1.22, ink: 0x6a4a3c },
  melody: { speed: 540, reach: 425, pitch: 0, period: 0.77, size: 18, decay: 0.88, ink: 0xcc333f },
  chord: { speed: 360, reach: 540, pitch: 400, period: 1.6, size: 17, decay: 1.24, ink: 0xedc951 },
  pluck: { speed: 655, reach: 280, pitch: 900, period: 0.47, size: 9, decay: 0.51, ink: 0x00a0b0 },
  drum: { speed: 825, reach: 370, pitch: 200, period: 0.46, size: 13, decay: 0.5, ink: 0xeb6841 },
}
function ease(u) {
  u = min(1, max(0, u))
  return u * u * (3 - 2 * u)
}

// One turn around the disc per octave. Keep the radius continuous across C.
function strike(p, start, pitch) {
  const voice = voices[p.name]
  const a = (tau * pitch) / 1200
  const r = 212 + 105 * tanh(pitch / 1600)
  const hold = min(8, max(0, p.duration ?? 0))
  return {
    voice,
    start,
    end: start + hold + voice.decay + voice.reach / voice.speed,
    hold,
    amount: p.amount,
    x: 512 + r * sin(a),
    y: 512 - r * cos(a),
  }
}

// Sample the travelling waves on a coarser grid than the flow. The first
// two components turn the current. The third changes the time each grain
// spends downstream, independently of its neighbours on other strands.
const side = 65
const stride = 7
function spread(mesh, note, now, reduced) {
  const { voice: v, amount, hold } = note
  const age = now - note.start
  if (age <= 0) return
  const reach = reduced ? 205 : min(v.reach, age * v.speed)
  const row0 = max(0, Math.ceil((note.y - reach) / 16))
  const row1 = min(side - 1, Math.floor((note.y + reach) / 16))
  for (let row = row0; row <= row1; row++) {
    const dy = 16 * row - note.y
    for (let col = 0; col < side; col++) {
      const dx = 16 * col - note.x
      const distance = sqrt(dx * dx + dy * dy)
      if (distance >= reach) continue
      const phase = age - (reduced ? 0 : distance / v.speed)
      if (phase >= hold + v.decay) continue
      const strength =
        amount *
        (1 - ease(distance / (reduced ? 205 : v.reach))) *
        ease(phase / (reduced ? 0.22 : min(0.19, v.period * 0.25))) *
        (1 - ease((phase - hold) / v.decay))
      const i = (row * side + col) * stride
      // Mix overlapping dyes before interpolating across the sheet.
      mesh[i + 3] += strength
      mesh[i + 4] += strength * (v.ink >> 16)
      mesh[i + 5] += strength * ((v.ink >> 8) & 255)
      mesh[i + 6] += strength * (v.ink & 255)
      if (reduced) continue
      const angle = (tau * phase) / v.period
      const bend = v.size * strength
      const u = dx / (distance + 48)
      const w = dy / (distance + 48)
      const a = sin(angle)
      const b = cos(angle)
      let x, y
      if (v === voices.bass) {
        x = u * a
        y = w * a
      } else if (v === voices.melody) {
        x = b
        y = a
      } else if (v === voices.chord) {
        x = -w * b
        y = u * b
      } else if (v === voices.pluck) {
        x = a
        y = b
      } else {
        x = u * b
        y = w * b
      }
      mesh[i] += bend * x
      mesh[i + 1] += bend * y
      mesh[i + 2] += strength * (a + 0.4 * b)
    }
  }
}

export function waves(reduced = false) {
  const mesh = new Float32Array(side * side * stride)
  let last, anchor, position, speed, notes, serial
  return ({ t, reset, resetAt, values, pulses = [] }) => {
    const rate = 0.5 + 0.5 * min(1.5, max(0, values?.drift ?? 1))
    if (reset || last == null || t < last) {
      anchor = resetAt ?? t
      position = 0
      speed = rate
      notes = []
      serial = {}
    }
    const now = position + (t - anchor) * speed
    for (const p of pulses) {
      if (p.t > t || !(p.amount > 0) || !Object.hasOwn(voices, p.name)) continue
      let pitch = p.pitch
      if (!Number.isFinite(pitch)) {
        pitch = serial[p.name] ?? voices[p.name].pitch
        serial[p.name] = (pitch + 500) % 1200
      }
      notes.push(strike(p, position + ((p.t ?? t) - anchor) * speed, pitch))
    }
    if (rate !== speed) {
      anchor = t
      position = now
      speed = rate
    }
    last = t
    notes = notes.filter((n) => now < n.end)
    mesh.fill(0)
    if (!notes.length) return { mesh, resting: true }
    for (const note of notes) spread(mesh, note, now, reduced)
    for (let i = 0; i < mesh.length; i += stride) {
      mesh[i] = 23 * tanh(mesh[i] / 23)
      mesh[i + 1] = 23 * tanh(mesh[i + 1] / 23)
      mesh[i + 2] = 5 * tanh(mesh[i + 2])
      const total = mesh[i + 3]
      if (total) {
        const alpha = (reduced ? 64 : 81) * tanh(total)
        mesh[i + 3] = alpha
        mesh[i + 4] *= alpha / total
        mesh[i + 5] *= alpha / total
        mesh[i + 6] *= alpha / total
      }
    }
    return { mesh, resting: false }
  }
}

function sample(mesh, i, a, b, c, d) {
  const j = i + side * stride
  return a * mesh[i] + b * mesh[i + stride] + c * mesh[j] + d * mesh[j + stride]
}

function trace({ paths, xx, yy, colours }, { coverage, offsets, first }, pixels, mesh) {
  for (let l = 0; l < paths.length; l++) {
    const index = paths[l]
    const seed = index % count
    const u = xx[index] / 16
    const v = yy[index] / 16
    const i = ((u | 0) + (v | 0) * side) * stride
    const s = u - (u | 0),
      t = v - (v | 0)
    const a = (1 - s) * (1 - t),
      b = s * (1 - t),
      c = (1 - s) * t,
      d = s * t
    const dx = sample(mesh, i, a, b, c, d)
    const dy = sample(mesh, i + 1, a, b, c, d)
    const offset = sample(mesh, i + 2, a, b, c, d)
    const dye = sample(mesh, i + 3, a, b, c, d)
    let colour = colours[seed]
    if (dye >= 1) {
      const r = sample(mesh, i + 4, a, b, c, d) / dye
      const g = sample(mesh, i + 5, a, b, c, d) / dye
      const blue = sample(mesh, i + 6, a, b, c, d) / dye
      colour = blend(colour, rgba((r << 16) | (g << 8) | blue), dye | 0)
    }
    // Each seed slips along its own trajectory at a slightly different rate.
    // Interpolate between successive trace points, then bend the strand.
    const ahead = max(0, ((index / count) | 0) + offset * (0.4 + (0.6 * (seed % 17)) / 16))
    const p0 = (ahead | 0) * count + seed
    const p1 = p0 + count
    const f = ahead - (ahead | 0)
    const x = xx[p0] + (xx[p1] - xx[p0]) * f + dx
    const y = yy[p0] + (yy[p1] - yy[p0]) * f + dy
    const p = (y | 0) * width + (x | 0)
    const stamp = ((x * 16) & 15) + ((y * 16) & 15) * 16
    const end = first[stamp + 1]
    for (let k = first[stamp]; k < end; k++) {
      const q = p + offsets[k]
      pixels[q] = blend(pixels[q], colour, coverage[k])
    }
  }
}

function mount(c) {
  c.fillStyle = charcoal
  c.beginPath()
  c.rect(0, 0, width, width)
  c.moveTo(912, 512)
  c.arc(512, 512, 400, 0, tau)
  c.fill('evenodd')
  c.save()
  c.beginPath()
  c.arc(512, 512, 400, 0, tau)
  c.lineWidth = 15
  c.strokeStyle = charcoal
  c.shadowBlur = 40
  c.shadowColor = '#000'
  c.stroke()
  c.restore()
}

function paint(c, reduced = false) {
  const points = runs()
  const dots = brush()
  const image = c.createImageData(width, width)
  const pixels = new Uint32Array(image.data.buffer)
  const move = waves(reduced)
  let idle = false
  return (frame) => {
    const { mesh, resting } = move(frame)
    if (idle && resting) return
    idle = resting
    pixels.fill(rgba(pearl))
    trace(points, dots, pixels, mesh)
    c.putImageData(image, 0, 0)
    mount(c)
  }
}

export const studies = [
  {
    name: 'Orb2',
    artist: 'Igor Spasić',
    href: 'https://github.com/igr/gart/blob/main/arts/flowforce/orb2.png',
    source:
      'https://github.com/igr/gart/blob/5ce5e32c4b71554bc7caf7dec7965dd1b4e0d7b5/arts/flowforce/src/flowforce/Orb2.kt',
    code: '97 lines of Kotlin',
    license: 'BSD-2-Clause',
    date: '2026-04-19',
    description:
      'Five waves steer the coloured threads. Their turns gather into fine seams and fan out again, showing flashes of pearl between the curls.',
    response:
      'Pitch winds clockwise around the disc, one turn per octave. The melody rolls a red curl, bass pushes a broad swell through the ink and chords twist it sideways. Teal plucks turn back against the melody. Drums send out short ripples.',
    width,
    height: width,
    paint,
  },
]
