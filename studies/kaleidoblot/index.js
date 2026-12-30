// Kaleidoblot p1–p6, after Akshay Nair (MIT, see LICENSE).
import { collectionScore, pairLabel } from '../../patterns.js'
import { mix, packed } from '../../ink.js'
import { motifs, sample } from './motifs.js'

const { sin, cos, PI, sqrt, abs, floor, max, min, tanh } = Math
const width = 960,
  height = 720
const patterns = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6']
const cycle = [3, 2, 6, 1, 4, 5]
const orders = [null, [3, 3], [8, 3], [16, 3], [6, 4], [7, 3], [8, 3]]
const densities = [0, 410, 820, 820, 510, 960, 670]

// The two lines and circle move together. Interpolate the centre of the
// inversion circle instead of n and m in the radical, which is imaginary
// in p1. At c = 1 the circle shrinks to a point and only the lines remain.
function geometry(id, w, h) {
  const [n, m] = orders[id]
  const a = cos(PI / m)
  return {
    angle: PI / n,
    centre: id === 1 ? 1 : a / sqrt(a * a - sin(PI / n) ** 2),
    tilt: id === 1 ? -PI / 6 : 0,
    scale: id === 1 ? 1 / w : (id === 4 ? 1 : 1.2) / min(w, h),
  }
}

function between(a, b, t) {
  const arc = 4 * t * (1 - t)
  return {
    angle: a.angle + t * (b.angle - a.angle),
    centre: a.centre + t * (b.centre - a.centre),
    // Even p2 and p6, which have identical orders, acquire new folds.
    tilt: a.tilt + t * (b.tilt - a.tilt),
    scale: a.scale + t * (b.scale - a.scale),
    offset: 0.06 * arc,
  }
}

// Trace one address per pixel, shared by both inks. The fractional orders
// between prints need not have either of the original axial symmetries.
function fold(
  xy,
  w,
  h,
  across,
  { angle, centre: c, tilt, scale, offset = 0, dx = 0, dy = 0, twist = 0 },
) {
  const nx = -sin(angle),
    ny = cos(angle)
  const radius2 = c * c - 1
  const ca = cos(tilt),
    sa = sin(tilt)
  const down = tilt || dy || twist ? h : Math.ceil(h / 2)
  for (let j = 0, k = 0; j < down; ++j) {
    const v = (j + 0.5 - h / 2) * scale - dy
    for (let i = 0; i < across; i++) {
      const u = (i + 0.5 - w / 2) * scale - dx
      let x = u * ca - v * sa,
        y = v * ca + u * sa
      if (twist) {
        // Rotate the incident direction as a function of radius. Each
        // straight mirror now winds round the pole as it travels outwards.
        const a = twist * (x * x + y * y)
        const X = x * cos(a) - y * sin(a)
        y = x * sin(a) + y * cos(a)
        x = X
      }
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
// paints. Only the two current motifs need storage.
function cell(id) {
  const density = densities[id],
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
function currents({ waves, currents, force, phase, harmony }, id) {
  if (!currents.length && !harmony) return (color, x, y, i) => color(x, y, i)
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

export function kaleidoblot(ctx, reduced = false) {
  const score = collectionScore(patterns, cycle, reduced)
  const { width: w = width, height: h = height } = ctx.canvas ?? {}
  const cells = new Map()
  const image = ctx.createImageData(w, h)
  const pixels = new Uint32Array(image.data.buffer)
  const xy = new Float32Array(2 * w * h)
  let last, down, across, previous
  return (picture, details) => {
    const state = score(picture)
    const { from, id, progress } = state
    const name = pairLabel(patterns[from - 1], patterns[id - 1], progress, details)
    const a = from || id,
      b = progress ? id : a
    const rule = picture.mirrors
    const moved =
      id !== last?.id || from !== last.from || progress !== last.progress || rule !== previous
    if (!picture.reset && reduced && !moved && state.accent === last.accent) return name
    if (moved) {
      const base = geometry(a, w, h)
      const shape = a === b ? base : between(base, geometry(b, w, h), progress)
      across = !rule && a === b && a !== 5 ? Math.ceil(w / 2) : w
      down = fold(
        xy,
        w,
        h,
        across,
        rule ? { ...shape, ...rule, scale: shape.scale * rule.zoom } : shape,
      )
    }
    last = state
    previous = rule
    for (const key of cells.keys()) if (key !== a && key !== b) cells.delete(key)
    for (const key of [a, b]) if (!cells.has(key)) cells.set(key, cell(key))
    const first = cells.get(a)(state, reduced, rule)
    const next = a !== b && cells.get(b)(state, reduced, rule)
    const weight = Math.round(progress * 256)
    for (let j = 0, k = 0; j < down; ++j) {
      const row = j * w
      for (let i = 0; i < across; ++i) {
        const x = xy[k++],
          y = xy[k++]
        let rgb = first(x, y)
        if (next) rgb = mix(rgb, next(x, y), weight)
        pixels[row + i] = rgb
        if (across < w) pixels[row + w - 1 - i] = rgb
      }
    }
    if (down < h)
      for (let j = 0; j < h - down; ++j) pixels.copyWithin((h - j - 1) * w, j * w, (j + 1) * w)
    ctx.putImageData(image, 0, 0)
    return name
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
      'Bass sends a crease across the mirrors. Melody curls the ink and chords leave the cell tilted. Plucks catch a narrow band chosen by pitch. Drums ruffle every edge. At a phrase change the mirrors turn and the two inks meet inside the same changing wedge.',
    width,
    height,
    paint: kaleidoblot,
    patterns,
    rotation: cycle.map((i) => patterns[i - 1]),
    patternPlacards,
  },
]
