// Kaleidoblot p1–p6, after Akshay Nair (MIT, see LICENSE).
import { layersOf, paintCollection } from '../../patterns.js'
import { chordCollection } from '../../chords.js'
import { mirrors, sharedMirror, spokes } from './mirrors.js'
import { turn } from './turns.js'
import { mix, packed } from '../../ink.js'
import { motifs, sample } from './motifs.js'

const { sin, cos, PI, sqrt, abs, floor, max, min, tanh } = Math
const width = 960,
  height = 720
const patterns = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6']
const cycle = [3, 2, 6, 1, 4, 5]
export const densities = [0, 410, 820, 820, 510, 960, 670]

// Trace one address per pixel, shared by all inks.
function fold(xy, w, h, across, { angle, centre: c, tilt, scale, offset, dx, dy, twist }, folds) {
  const nx = -sin(angle),
    ny = cos(angle)
  const radius2 = c * c - 1
  const down = tilt || dy || twist ? h : Math.ceil(h / 2)
  for (let j = 0, k = 0; j < down; ++j) {
    const v = (j + 0.5 - h / 2) * scale - dy
    for (let i = 0; i < across; i++) {
      const u = (i + 0.5 - w / 2) * scale - dx
      const r2 = u * u + v * v
      const theta = (Math.atan2(v, u) + tilt + twist * r2) / (2 * PI)
      let mean = 0,
        square = 0
      for (let f = 0; f < folds.length; f += 2) {
        const sector = theta * folds[f]
        const distance = 2 * abs(sector - Math.round(sector))
        mean += distance * folds[f + 1]
        square += distance * distance * folds[f + 1]
      }
      // Opposite slopes can cancel across a whole sector. Bow the
      // fold where the spokes disagree to keep its interior moving.
      const phi = angle * (mean + 0.85 * (square - mean * mean))
      const radius = sqrt(r2)
      let x = radius * cos(phi),
        y = radius * sin(phi)
      for (let pass = 0; pass < 16; ++pass) {
        y = abs(y)
        const d = x * nx + y * ny
        if (d > 0) {
          x -= 2 * d * nx
          y -= 2 * d * ny
        }
        const r2 = (x - c) * (x - c) + (y - offset) * (y - offset)
        if (r2 < radius2 && r2 > 1e-12) {
          x = c + ((x - c) * radius2) / r2
          y = offset + ((y - offset) * radius2) / r2
        } else if (d <= 0) break
      }
      xy[k++] = min(1, abs(x))
      xy[k++] = min(1, abs(y))
    }
  }
  return down
}

// A moving mirror can expose fresh portions of the ink. Compute each
// lattice point at most once per paint and keep the static noise between
// paints. A chord can bring the same ink back on the next attack.
function cell(id, scale) {
  const density = Math.round(densities[id] * scale),
    stride = density + 2
  const ink = new Uint32Array(stride * stride)
  const motif = motifs[id]({ id, size: ink.length, stride, density })
  const light = packed('#ffce8d')
  return (score, reduced, rule) => {
    ink.fill(0)
    const colour = motif(score.flow * 3.8, rule)
    const displace = currents(score, id)
    const accent = Math.round(180 * score.accent)
    function point(i) {
      if (ink[i]) return
      const x = Math.fround((i % stride) / density)
      const y = Math.fround(floor(i / stride) / density)
      const rgb = displace(colour, x, y, i)
      ink[i] = reduced ? mix(rgb, light, accent) : rgb
    }
    return (x, y) => {
      const u = x * density,
        v = y * density
      const i = floor(u) + floor(v) * stride
      point(i)
      point(i + 1)
      point(i + stride)
      point(i + stride + 1)
      return sample(ink, stride, i, ((u - floor(u)) * 256) | 0, ((v - floor(v)) * 256) | 0)
    }
  }
}

// Move ink inside the cell before reflecting it. Each copy inherits a
// bend from its neighbours across every mirror, even the circular ones.
export function gestures({ waves, currents, force, phase, harmony }, id) {
  const bass = new Float32Array(1024),
    plucks = new Float32Array(1024)
  for (const { at, power } of waves) {
    const centre = at * 1024
    for (let j = max(0, floor(centre - 96)); j < min(1024, centre + 96); j++) {
      const d = (j - centre) / 44
      bass[j] += power * d * Math.exp(-d * d)
    }
  }
  for (const hit of currents) {
    if (hit.part !== 3) continue
    const reach = [0, 0.42, 0.26, 0.53, 0.32, 0.18, 0.26][id]
    const centre = (0.06 + hit.pitch * reach) * 1024
    for (let j = max(0, floor(centre - 80)); j < centre + 80; ++j) {
      const d = (j - centre) / 35
      plucks[j] += hit.power * cos(5 * d - 10 * hit.age) * Math.exp(-d * d)
    }
  }
  const a = tanh(force[1]),
    b = tanh(phase[1]),
    kick = tanh(Math.hypot(force[4], phase[4]))
  const tilt = 0.054 * harmony + 0.023 * tanh(phase[2])
  const twist = 0.014 * tanh(force[2])
  const bend = id === 3 ? 0.55 : 1
  return { bass, plucks, a, b, kick, tilt, twist, bend }
}

function currents(state, id) {
  if (!state.currents.length && !state.harmony) return (color, x, y, i) => color(x, y, i)
  const { bass, plucks, a, b, kick, tilt, twist, bend } = gestures(state, id)
  return (color, x, y, i) => {
    const r = sqrt(x * x + y * y)
    const bow = 0.034 * tanh(bass[min(1023, floor(r * 1024))])
    const curl = 0.012 * (a * sin(20 * x) + b * cos(20 * x))
    const ripple = 0.006 * tanh(plucks[min(1023, floor(x * 1024))])
    const dx = bow + curl * sin(y * 26) - y * tilt + kick * 0.006 * sin(76 * r)
    const dy =
      0.5 * bow +
      curl +
      ripple +
      (x - 0.09) * tilt +
      twist * sin(12 * x) +
      0.006 * kick * cos(69 * x)
    return color(x + bend * dx, y + bend * dy, i)
  }
}

export function kaleidoblotScore(reduced = false) {
  const advance = chordCollection(patterns, cycle, reduced)
  return (frame) => {
    if (frame.before) for (const boundary of frame.before) advance(boundary)
    const moves = []
    const state = advance(frame, moves)
    if (!reduced) {
      const { from, id, progress } = state
      if (from && progress) moves.push({ from, to: id, strength: 4 * progress * (1 - progress) })
      if (moves.length) turn(state, moves, (i) => frame.values?.pattern?.chords?.[patterns[i - 1]])
    }
    if (frame.variation) state.variation = frame.variation
    state.movingCenter = frame.values?.movingCenter === true
    state.zoom = frame.values?.zoom !== false
    return state
  }
}

export function kaleidoblot(ctx, reduced = false) {
  const { width: w = width, height: h = height } = ctx.canvas ?? {}
  return paintCollection(ctx, w, h, reduced, kaleidoblotScore(reduced), renderKaleidoblot(w, h))
}

export function mirrorsFor(state, w, h, details) {
  const layers = layersOf(state)
  if (details && layers.length > 1)
    details.blend = layers.map(({ id, weight }) => ({ pattern: patterns[id - 1], weight }))
  let total = 0
  const inks = layers.map(({ id, weight }) => {
    total += weight
    const alpha = Math.round((256 * weight) / total)
    return { id, weight, alpha, ...mirrors(id, w, h, state) }
  })
  const title = patterns[(state.progress < 0.5 ? state.from : state.id) - 1]
  const shape = sharedMirror(inks, state)
  return { inks, shape, folds: spokes(inks), title }
}

export function renderKaleidoblot(w = width, h = height) {
  const cells = []
  const scale = Math.max(0.5, Math.min(1, h / height))
  const xy = new Float32Array(2 * w * h)
  let down, across, previous, lastFolds
  return (state, pixels, reduced, details) => {
    const { inks, shape, folds, title } = mirrorsFor(state, w, h, details)
    for (const ink of inks) {
      const draw = (cells[ink.id] ??= cell(ink.id, scale))
      ink.colour = draw(state, reduced, ink.ink)
    }
    const columns = !state.variation && inks.length === 1 && inks[0].id !== 5 ? Math.ceil(w / 2) : w
    if (
      across !== columns ||
      Object.keys(shape).some((key) => shape[key] !== previous[key]) ||
      folds.length !== lastFolds.length ||
      folds.some((f, i) => f !== lastFolds[i])
    ) {
      across = columns
      down = fold(xy, w, h, across, shape, folds)
      previous = shape
      lastFolds = folds
    }
    // Each new ink takes its share of the running mixture. For two
    // contributors this is the original pair interpolation exactly.
    const first = inks[0].colour
    for (let j = 0, k = 0; j < down; ++j) {
      const row = j * w
      for (let i = 0; i < across; ++i) {
        const x = xy[k++],
          y = xy[k++]
        let rgb = first(x, y)
        for (let n = 1; n < inks.length; n++) {
          const ink = inks[n]
          rgb = mix(rgb, ink.colour(x, y), ink.alpha)
        }
        pixels[row + i] = rgb
        if (across < w) pixels[row + w - 1 - i] = rgb
      }
    }
    if (down < h)
      for (let j = 0; j < h - down; ++j) pixels.copyWithin((h - j - 1) * w, j * w, (j + 1) * w)
    return title
  }
}

const tree = 'https://git.ediblemonad.dev/art-playground-love/tree/art/kaleidoscope'
const pin = '?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f'
const descriptions = [
  'Three scales of noise stain a dark ground. The two straight mirrors meet at sixty degrees, repeating each pool of green or wine six times.',
  'A coarse layer of blue and green covers a finer layer of ochre. An eighth of a turn takes each pair of mirrored wedges to the next pair. Circle inversion shrinks them towards the corners.',
  'Sixteen spokes carry two nets of light. Sines of squared coordinates draw the pale net, while a third harmonic pulls the amber lines into loops. Noise bends both.',
  'Each of 160 spots follows its own pair of sine and cosine tracks. The shader lays sixteen exposures over one another, then the sixfold pattern fills with moving embers.',
  'Ten nested rectangles change height together. Only their long edges reach the mirrored cell. The straight lines return as curved triangles around seven-pointed stars.',
  'The reciprocal of a moving point sets the constant in a complex iteration of cosine and tangent. How long the orbit takes to escape divides the paper into rose, black and cream.',
]
const patternPlacards = Object.fromEntries(
  patterns.map((name, i) => [
    name,
    {
      description: descriptions[i],
      source: tree + '/' + name + '.glsl' + pin,
      code:
        [90, 45, 46, 50, 37, 54][i] + ' lines of GLSL and ' + (i === 3 ? 34 : 35) + ' of Fennel',
      date: i < 2 ? '2026-12-04' : '2026-12-05',
    },
  ]),
)

export const studies = [
  {
    name: 'Kaleidoblot',
    artist: 'Akshay Nair',
    href: 'https://ediblemonad.dev/creative-coding/kaleidoblot',
    source: tree + pin,
    code: '414 lines of GLSL and 209 of Fennel',
    license: 'MIT',
    date: '2026-12-04',
    description:
      'Two straight mirrors fold the drawing into a wedge. In five of these six studies a third, circular mirror fits smaller and smaller copies around the rim of a disc.',
    response:
      'Bass sends a crease across the mirrors. Melody curls the ink and chords leave the cell tilted. Plucks catch a narrow band chosen by pitch. Drums ruffle every edge. At a phrase change the mirrors turn. A chord map can fold several inks together in one wedge. With a written melody, each new take changes how the mirrors and inks are made.',
    width,
    height,
    paint: kaleidoblot,
    patterns,
    rotation: cycle.map((i) => patterns[i - 1]),
    patternPlacards,
  },
]
