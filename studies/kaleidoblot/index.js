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

// Precompute the artist's folded coordinates. Only one quadrant needs
// tracing, except p1 and p5 which have just one of the two axial mirrors.
function mirrors(id, w, h) {
  const [n, m] = orders[id]
  const nx = -sin(PI / n),
    ny = cos(PI / n),
    a = cos(PI / m)
  // The (3,3) shader has no real inversion circle. Its two flat mirrors
  // alone make the six wedges seen in the first gallery print.
  const c = id === 1 ? 0 : a / sqrt(a * a - nx * nx)
  const radius2 = c * c - 1
  const across = id === 5 ? w : Math.ceil(w / 2)
  const down = id === 1 ? h : Math.ceil(h / 2)
  const size = across * down
  const offsets = new Uint32Array(size),
    fx = new Uint8Array(size),
    fy = new Uint8Array(size)
  const scale = id === 1 ? 1 / w : (id === 4 ? 1 : 1.2) / min(w, h)
  const density = densities[id]
  const stride = density + 2
  const active = new Uint8Array(stride * stride)
  for (let j = 0, k = 0; j < down; j++) {
    for (let i = 0; i < across; i++, k++) {
      let x = (i + 0.5 - w / 2) * scale,
        y = (j + 0.5 - h / 2) * scale
      if (id === 1) {
        const u = x * cos(-PI / 6) - y * sin(-PI / 6)
        y = x * sin(-PI / 6) + y * cos(-PI / 6)
        x = u
      }
      for (let pass = 0; pass < 16; ++pass) {
        y = abs(y)
        const d = x * nx + y * ny
        if (d > 0) {
          x -= 2 * d * nx
          y -= 2 * d * ny
        }
        const r2 = (x - c) * (x - c) + y * y
        if (r2 < radius2) {
          x = c + ((x - c) * radius2) / r2
          y *= radius2 / r2
        } else if (d <= 0) break
      }
      const u = abs(x) * density,
        v = abs(y) * density
      const p = floor(u) + floor(v) * stride
      offsets[k] = p
      fx[k] = (u - floor(u)) * 256
      fy[k] = (v - floor(v)) * 256
      active[p] = active[p + 1] = active[p + stride] = active[p + stride + 1] = 1
    }
  }
  const points = []
  for (let i = 0; i < active.length; i++) if (active[i]) points.push(i)
  const ink = new Uint32Array(points[points.length - 1] + 1)
  const xs = Float32Array.from(points, (i) => (i % stride) / density)
  const ys = Float32Array.from(points, (i) => floor(i / stride) / density)
  const motif = motifs[id]({ id, xs, ys })
  const light = packed('#ffce8d')
  return (score, reduced, image) => {
    const color = motif(score.flow * 3.8)
    const displace = currents(score, id)
    for (let i = 0; i < points.length; ++i) {
      const rgb = displace(color, xs[i], ys[i], i)
      ink[points[i]] = reduced ? mix(rgb, light, Math.round(180 * score.accent)) : rgb
    }
    for (let j = 0, k = 0; j < down; j++) {
      const row = j * w
      for (let i = 0; i < across; i++, k++) {
        const rgb = sample(ink, stride, offsets[k], fx[k], fy[k])
        image[row + i] = rgb
        if (across < w) image[row + w - 1 - i] = rgb
      }
      if (down < h) image.copyWithin((h - j - 1) * w, row, row + w)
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
    const bow = 0.034 * tanh(bass[floor(r * 1024)])
    const curl = 0.012 * (a * sin(20 * x) + b * cos(20 * x))
    const ripple = 0.006 * tanh(plucks[floor(x * 1024)])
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

function paint(ctx, reduced = false) {
  const score = collectionScore(patterns, cycle, reduced)
  const { width: w = width, height: h = height } = ctx.canvas ?? {}
  const cells = new Map()
  const image = ctx.createImageData(w, h)
  const pixels = new Uint32Array(image.data.buffer)
  let radius, previous
  const print = (id, state, buffer) => {
    if (!cells.has(id)) cells.set(id, mirrors(id, w, h))
    cells.get(id)(state, reduced, buffer)
  }
  let last
  return (picture, details) => {
    const state = score(picture)
    const name = pairLabel(patterns[state.from - 1], patterns[state.id - 1], state.progress, details)
    if (
      !picture.reset &&
      reduced &&
      state.id === last?.id &&
      state.from === last.from &&
      state.progress === last.progress &&
      state.accent === last.accent
    )
      return name
    last = state
    print(state.id, state, pixels)
    if (state.from) {
      previous ??= new Uint32Array(w * h)
      print(state.from, state, previous)
      // A new family of mirrors opens from the centre. Keep both cells
      // evolving in the same time and under the same touch at the seam.
      if (!radius) {
        radius = new Float32Array(w * h)
        const scale = 1.64 / sqrt(w * w + h * h)
        for (let i = 0; i < radius.length; ++i) {
          const x = (i % w) + 0.5 - w / 2,
            y = floor(i / w) + 0.5 - h / 2
          radius[i] = scale * sqrt(x * x + y * y)
        }
      }
      for (let i = 0; i < pixels.length; i++) {
        const d = min(1, max(0, (state.progress - radius[i]) / 0.18))
        pixels[i] = mix(previous[i], pixels[i], Math.round(d * d * (3 - 2 * d) * 256))
      }
    }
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
      'Bass sends a crease across the mirrors. Melody curls the ink and chords leave the cell tilted. Plucks catch a narrow band chosen by pitch. Drums ruffle every edge. On phrase changes the next pattern opens from the centre.',
    width,
    height,
    paint,
    patterns, rotation: cycle.map(i => patterns[i - 1]),
    patternPlacards,
  },
]
