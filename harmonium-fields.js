// Fields for Harmonium, in units of one sheet. At each point the direction
// is an axis (modulo π). The second coordinate is a distance through the
// colour bands. A curve following a band keeps its colour, a fan cuts across.
const { abs, atan2, cos, floor, min, max, PI, sin, sqrt } = Math
const half = PI / 2
const tau = PI * 2
const fract = (x) => x - floor(x)
const mix = (a, b, t) => a + (b - a) * t
function ease(t) {
  t = min(1, max(0, t))
  return t * t * (3 - 2 * t)
}
function axis(a, b, t) {
  if (t === 0) return a
  if (t === 1) return b
  const d = 2 * (b - a)
  return a + 0.5 * atan2(t * sin(d), 1 - t + t * cos(d))
}

function moons(x, y, r) {
  const left = x < 0
  const u = x + (left ? 0.237 : -0.22)
  const v = y + (left ? 0.16 : -0.17) * (1 + 0.5 * r.pitch)
  const d = sqrt(u * u + v * v) / (left ? 0.235 : 0.177 + r.reach * 0.04)
  const a = atan2(v, u)
  const grid = 0.6 * sin(17 * x + 3 * sin(8 * y)) + 0.4 * sin(28 * y - 13 * x)
  return [axis(a + half, grid, ease(12 * (d - 0.96))), d < 1 ? 0.42 * d : 0.52 + 0.33 * sin(d * 3)]
}

function silk(x, y, r) {
  const a = (6 + r.reach * 3) * x + r.pitch
  const height = 0.148 + r.curl * 0.08
  return [atan2(height * (6 + r.reach * 3) * cos(a), 1), (y - height * sin(a)) * 1.63]
}

function tiles(x, y, r) {
  const n = 3.2 + 4 * r.reach
  const u = n * x + 0.22 * sin(8 * y + r.pitch)
  const v = n * y + 0.2 * cos(7 * x)
  const a = fract(u) - 0.5,
    b = fract(v) - 0.5
  const twist = ((floor(u) + floor(v)) % 2 ? -1 : 1) * (0.28 + 0.24 * r.curl)
  return [atan2(a ** 3, -(b ** 3)) + twist, 1.65 * max(abs(a), abs(b)) + 0.16 * sin(u + v)]
}

function poles(x, y, r) {
  const s = 0.128 + 0.145 * r.reach
  const a = atan2(y, x + s),
    b = atan2(y, x - s)
  return [a + b + half + 0.18 * r.curl, (a - b) / PI + 0.15 * r.pitch]
}

function relief(x, y, r) {
  // Follow level sets of a corrugated surface. The same potential that
  // defines the contours also picks out the ridges in a different ink.
  const u = 10 * x + 2.2 * sin(6 * y + r.curl)
  const v = 13 * y + 1.9 * cos(9 * x)
  const w = 32 * (x + y) + 3 * sin(17 * (x - y))
  const dx = 10 * cos(u) - 17.1 * sin(9 * x) * cos(v)
  const dy = 13.2 * cos(6 * y + r.curl) * cos(u) + 13 * cos(v)
  const ripple = 0.22 * cos(w),
    skew = 51 * cos(17 * (x - y))
  return [
    atan2(dx + ripple * (32 + skew), -dy - ripple * (32 - skew)),
    0.36 * (sin(u) + sin(v) + 0.22 * sin(w)),
  ]
}

function tracks(x, y, r) {
  const n = 2.7 + 2.8 * r.reach
  const v = (fract(y * n) - 0.5) / n
  const offset = 0.144 * sin(floor(y * n) * 5 + r.pitch)
  const u = x - offset
  const end = 0.22 + r.curl * 0.1
  const dx = u - max(-end, min(end, u))
  return [atan2(dx, -v), n * sqrt(v * v + dx * dx) + 0.13 * floor(y * n)]
}

function shell(x, y, r) {
  const a = atan2(y, x),
    d = sqrt(x * x + y * y)
  const turn = 0.36 + r.curl * 0.21
  return [a + half - turn, (a - Math.log(d + 0.001) / Math.tan(turn)) / PI]
}

function scales(x, y, r) {
  const n = 4 + r.reach * 6
  const row = floor(y * n)
  const u = fract(x * n + row * 0.5) - 0.5,
    v = fract(y * n) - 0.5
  const d = sqrt(u * u + v * v)
  return [atan2(v, u) + half + r.curl * d, d * 1.37 + 0.28 * sin(row * 2.4)]
}

function facets(x, y, r) {
  const u = x + y,
    v = y - x
  const ripples = sin(14 * u + r.pitch) + sin(16 * v + 2.6 * sin(8 * u))
  const fold = floor(ripples * 1.7)
  return [(fold * PI) / 6 + 0.13 * sin(27 * x), 0.064 * fold + 0.94 * v]
}

const fields = [moons, silk, tiles, poles, relief, tracks, shell, scales, facets]
const palettes = [
  ['163940', '397178', '8bb5ad', 'e3dac1', 'da583d', 'ffb862'],
  ['152c56', '3658ab', '829ae5', 'b8e6f2', 'f28578', 'ffebba'],
  ['351f4a', '874379', 'dc8294', 'ffdbca', '65bcb8', 'c7ffe0'],
  ['481f28', 'ae4730', 'ef8d48', 'ffdb81', '618ba6', 'fceac6'],
  ['263627', '647938', 'b6ba54', 'fce7a3', 'c35941', 'ffba78'],
  ['0f3644', '177b84', '50c1bb', 'c5ead5', 'e9a32c', 'ffdf7a'],
  ['292852', '584595', 'aa9edf', 'f3d6de', 'e66264', 'ffd8a0'],
]
function between(list, position, callback) {
  const i = floor(position),
    k = ((i % list.length) + list.length) % list.length
  const t = ease(fract(position))
  return callback(list[k], list[(k + 1) % list.length], t)
}
function blendInk(a, b, t) {
  let colour = '#'
  for (let j = 0; j < 6; j += 2) {
    const from = parseInt(a.slice(j, j + 2), 16),
      to = parseInt(b.slice(j, j + 2), 16)
    colour += Math.round(mix(from, to, t))
      .toString(16)
      .padStart(2, '0')
  }
  return colour
}
function palette(position) {
  return between(palettes, position, (a, b, t) => a.map((hex, i) => blendInk(hex, b[i], t)))
}

// Keep the two memories legible together. The line chooses a family of
// contours and pigments. The accompaniment changes the space in which
// every field is drawn. No paths are transformed after they are traced.
function layout(average, tilt, pitch, curl, reach) {
  // A slot that has not heard its first phrase is not a silent bass
  // or a flat melody. Give it no vote in the opening proportions.
  const sample = average('sample')
  const mean = (key) => min(1, average(key) / sample)
  const climb = mean('climb'),
    strides = mean('strides'),
    thirds = mean('thirds')
  const broad = ease((mean('leaps') - 0.38) / 0.35)
  const rising = ease((climb - 0.56) / 0.19) * (1 - ease((thirds - 0.15) / 0.34))
  const walking = ease((strides - 0.29) / 0.2) * (1 - ease((thirds - 0.3) / 0.18))
  const held = mean('sustain'),
    bass = mean('bassRate'),
    chords = mean('chordRate')
  const back = mean('backbeat')
  const on = ease(average('heard'))
  const off = mean('chordOff'),
    split = mean('chordSplit')
  const cut = mean('bassSplit'),
    lift = mean('bassOff')
  const still = ease((held - 0.39) / 0.56)
  // Long held bass with a regular backbeat leaves the old sheet open.
  const sweep = still * ease(back / 0.25)
  const open = on * (1 - rising * sweep)
  const arc = average('arc')
  const phase = 1.8 * pitch + 0.5 * tilt + curl

  // As the phrase turns, trade emphasis between two groups of bends.
  // A syncopated chord can pull a fan open, then ripple the next sweep.
  const sway = 0.39 * arc + 2 * (thirds - strides) + 0.72 * curl
  const swing = sin(sway + phase)
  const pulse = open * (0.59 + 0.41 * swing)
  const answer = open * (0.59 - 0.41 * swing)
  const echoes = 2.5 * pulse * split * cut * (1 - bass)
  const facets = 1.8 * answer * split * (1 - cut) * lift
  const march = pulse * (1 - off) * back * (1 - still)
  const waves = 1.7 * answer * off * (1 - chords)
  const fan = 1.4 * pulse * off * chords * (1 - held)
  const concertina = 1.4 * answer * off * (1 - split) * (held + chords)
  const rotor = 1.6 * answer * bass * (1 - chords) * lift
  const blocks = pulse * bass * chords * (0.6 + 0.4 * cos(phase - sway))
  const drift = open * still * (1 - sweep)
  const travel =
    open *
    (1.8 * thirds +
      2.15 * broad +
      1.35 * strides +
      2 * (bass - chords) +
      arc * (0.09 + 0.16 * drift - 0.06 * back) +
      0.48 * sin(phase))
  const direction =
    open * (0.75 * (thirds - climb) + 0.31 * sin(phase)) +
    0.87 * march +
    1.2 * waves +
    0.6 * concertina
  const ink = [rising, walking * (1 - rising), (1 - walking) * (1 - rising), broad]
  const fold = 0.94 * march + 0.82 * facets + 0.58 * blocks
  const pleat = (0.44 + 0.13 * pitch) * (1 + 0.24 * curl)
  // Long gaps and leaps make room for a wider sweep, even in a fast arrangement.
  const release = open * ease((reach - 0.36 * pulse - 0.35) / 0.54) * (1 - still)
  // Make a long sweep possible even in a very busy arrangement. The
  // spacing of the accompaniment survives as the smaller folds subside.
  const sweepSize = ease((arc - 2) / 3) * ease(0.5 - 0.5 * cos(0.94 * arc + 0.55 * tilt))
  const scale = max(
    0.46,
    1 +
      0.12 * open * (walking - broad) -
      0.34 * drift -
      0.14 * echoes -
      0.36 * release -
      0.36 * sweepSize,
  )
  const aspect = 1 + 0.51 * march + 0.22 * waves + 0.43 * open * walking
  const band = 1 + 0.68 * rotor + 0.43 * facets - 0.43 * drift + 0.54 * concertina
  const step = tau / (5 + Math.round(4 * thirds))
  const rosette = open * broad
  const arch = open * (1 - broad) * (1 - rising) * (1 - walking)
  const swingPhase = 0.22 * arc + 0.54 * pitch + 0.38 * curl
  const bend = sin(swingPhase)
  const curlSize = 0.34 + 0.06 * bend
  const slant = 0.11 * climb + 0.12 * thirds
  const mirror = open * walking * (1 - broad) * (1 - rising)
  function map(x, y) {
    let u = x * scale * aspect,
      v = (y * scale) / aspect
    let turn = 0
    if (rosette > 0 || fan > 0 || rotor > 0 || echoes > 0) {
      const a = atan2(v, u),
        d = sqrt(u * u + v * v)
      turn =
        rosette * step * floor(a / step + 0.5) +
        (echoes * 0.58 + rotor * 0.72) * sin((7 + 6 * reach) * d + phase)
      const ca = cos(turn),
        sa = sin(turn)
      const radial = 1 + rotor * 0.18 * cos(7 * a + pitch) + fan * 0.1 * sin(5 * a)
      ;[u, v] = [radial * (ca * u + sa * v), radial * (ca * v - sa * u)]
    }
    if (waves > 0) u += 0.15 * waves * sin(v * 9 + phase)
    if (arch > 0) {
      const bow = 1.4 * arch * (0.7 + 0.3 * cos(phase))
      v -= bow * (u * u - 0.12)
      turn += atan2(2 * bow * u, 1)
    }
    if (mirror > 0) {
      // A line that walks mainly in whole tones gets a second contour
      // that doubles back. The two sides meet on every other fold.
      const layer = floor(u / curlSize + 0.5)
      const offset = u - curlSize * layer
      u = mix(u, (layer % 2 ? -1 : 1) * offset + slant, mirror)
      if (layer % 2) turn += PI * 0.5 * mirror
    }
    if (march > 0) v += 0.08 * march * abs(sin(7 * u + phase))
    if (concertina > 0) v += 0.17 * concertina * sin(u * 11 + phase)
    if (facets > 0 || blocks > 0) {
      const row = floor(v / pleat),
        col = floor(u / pleat)
      u += (row % 2 ? -1 : 1) * (0.12 * facets + 0.2 * blocks) * (1 - sweepSize)
      v += (col % 2 ? 1 : -1) * 0.16 * blocks * (1 - sweepSize)
    }
    return [u, v, turn]
  }

  // Leave parts of the current colour bands unpainted. A band can
  // open up along a sweep, peter out among folds, then close entirely.
  // The next phrase can draw across a gap left by the previous one.
  const response = cos(sway - 0.35 * tilt + 1.9 * pitch)
  const width = open * min(0.3, 0.09 + 0.17 * (cut + off) + 0.11 * back + 0.09 * chords)
  const spacing = 0.65 + 0.54 * strides + 0.52 * bass + 0.28 * bend
  const offset = 0.31 * swingPhase + 0.28 * pitch + 0.4 * lift
  const interval = 4 + 8 * split + 3 * chords
  const cross = 1.45 * (back - lift) + 0.62 * swing
  const curve = 2.8 * (off - cut) + 2 * curl
  const repeat = 1.45 * split + 1.2 * reach
  function margin(bandAt, x, y, u, v) {
    const level = 0.28 + 0.75 * response + 0.44 * sin(interval * u + 4 * v + phase)
    if (level <= 0) return false
    const beat = bandAt(x, y) * spacing + cross * u + curve * v + repeat * (u * u + v * v) + offset
    return abs(fract(beat) - 0.5) < width * min(1, level)
  }
  return { open, travel, direction, ink, map, band, fold, margin, echoes, drift }
}

// Related colours keep some of the changing band palette. Only the
// pigment ratios last, so the same hue can move from shadow to highlight.
const dyes = [
  ['163940', '397178', '8bb5ad', 'e3dac1', 'da583d', 'ffb862'],
  ['192449', '354cad', '7382f7', 'b5e8ff', 'df4386', 'ffd9cc'],
  ['213725', '58812a', 'bed444', 'f7e391', 'ed6831', 'fffadd'],
  ['302040', '7c3363', 'df6d85', 'f6c2ba', '89ceca', 'fff2d9'],
].map((row) => row.map((hex) => parseInt(hex, 16)))

function dye(ink, layout, phase) {
  const {
    open,
    ink: [a, b, c, d],
  } = layout
  if (!open) return ink
  const strength = open * (0.34 + 0.11 * sin(phase))
  return ink.map((hex, i) => {
    const base = parseInt(hex.slice(1), 16)
    let result = '#'
    for (const k of [16, 8, 0]) {
      const channel = (row) => (row[i] >> k) & 255
      const pigment = mix(
        a * channel(dyes[0]) + b * channel(dyes[1]) + c * channel(dyes[2]),
        channel(dyes[3]),
        d,
      )
      result += Math.round(mix((base >> k) & 255, pigment, strength))
        .toString(16)
        .padStart(2, '0')
    }
    return result
  })
}

export function reviser(at, size) {
  return (base, pulse, root) => {
    const rules = at(pulse.t)
    if (!rules) return
    const mean = (key) => (rules[0][key] + rules[1][key] + rules[2][key] + rules[3][key]) / 4
    const weight = mean('weight')
    if (!weight) return
    const amount = ease(weight * 2.4)
    const tilt = mean('tilt'),
      pitch = mean('pitch'),
      curl = mean('curl')
    const x = mean('x'),
      y = mean('y'),
      reach = mean('reach')
    const r = { pitch, reach, curl }
    // Turn, contour and final interval can pull in opposite directions.
    // Moving back through the same pair of fields doesn't restore its scale,
    // its orientation, the bands, or the old marks in the way of the pen.
    const branch = mean('sample') ? layout(mean, tilt, pitch, curl, reach) : undefined
    // Distance accumulates even when an answering phrase undoes the
    // previous turn. Keep it separate from the signed, local inflections.
    const arc = branch ? mean('arc') : 0
    const travel =
      (branch?.travel ?? 0) + 0.4 * arc + 0.23 * tilt + 0.45 * pitch + 0.3 * curl + 0.32 * (x - y)
    const direction = (branch?.direction ?? 0) + 0.34 * tilt + 0.4 * y + 0.12 * arc
    const ca = cos(direction),
      sa = sin(direction)
    const focus = rules[root % 4]
    const cx = (0.5 + 0.15 * x) * size,
      cy = (0.5 + 0.15 * y) * size
    // Both the margins and the ink follow the same band coordinate. Skip
    // the angular interpolation when testing a gap or choosing a colour.
    const sample = between(fields, travel, (a, b, t) => (px, py, bandOnly) => {
      const dx = (px - cx) / size,
        dy = (py - cy) / size
      const u = ca * dx + sa * dy,
        v = ca * dy - sa * dx
      if (branch?.open) {
        const [x, y, angle] = branch.map(u, v)
        const [aa, da] = (t === 1 ? b : a)(x, y, r)
        const [ab, db] = t > 0 && t < 1 ? b(x, y, r) : [aa, da]
        if (bandOnly)
          return mix(da, db, t) * branch.band + 0.35 * branch.echoes * sin(24 * x + curl)
        const theta = axis(aa, ab, t)
        const local = theta + angle
        const snapped = (PI / 4) * Math.round((local * 4) / PI)
        const fold = min(1, branch.fold)
        return axis(local, snapped, fold)
      }
      if (!t) return a(u, v, r)[bandOnly ? 1 : 0]
      if (t === 1) return b(u, v, r)[bandOnly ? 1 : 0]
      const [aa, da] = a(u, v, r),
        [ab, db] = b(u, v, r)
      return bandOnly ? mix(da, db, t) : axis(aa, ab, t)
    })
    const bandAt = (x, y) => sample(x, y, true)
    const phase = 0.58 * arc + 0.12 * tilt - 0.48 * curl + 0.6 * pitch
    const colours = palette(phase)
    const ink = branch ? dye(colours, branch, phase) : colours
    return {
      amount,
      drift: branch?.drift ?? 0,
      field: {
        cx: mix(base.cx, cx + 0.21 * size * focus.x, amount),
        cy: mix(base.cy, cy + 0.21 * size * focus.y, amount),
        radius: base.radius * (1 + 0.5 * focus.weight * focus.pitch),
        margin: branch?.open
          ? (x, y) => branch.margin(bandAt, x, y, (x - cx) / size, (y - cy) / size)
          : undefined,
        angle(x, y) {
          const a = sample(x, y, false) + direction
          return amount === 1 ? a : axis(base.angle(x, y), a, amount)
        },
      },
      colour(p, i, fallback) {
        const stripe = fract(bandAt(p.x, p.y) + 0.28 * y)
        let band
        if (stripe < 0.048 || (pulse.name === 'melody' && i === 0)) band = 5
        else if (stripe < 0.21) band = 4
        else band = floor(3.99 * (0.5 - 0.5 * cos(6.8 * (stripe - 0.15))))
        return amount === 1 ? ink[band] : blendInk(fallback.slice(1), ink[band].slice(1), amount)
      },
      forget(old, fraction) {
        if (old.root !== root || old.name !== pulse.name || pulse.t - old.t < (branch ? 20 : 1.5))
          return false
        const d = abs(old.fraction - fraction)
        return focus.weight > 0.35 && min(d, 1 - d) < 0.048 * focus.weight ** 2
      },
    }
  }
}
