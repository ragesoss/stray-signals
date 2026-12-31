// Stray Signals adaptation of Akshay Nair's Fractals (MIT, see LICENSE).
import { collectionScore, pairLabel, patternChoice } from '../../patterns.js'
import { parameters, sample, palette } from './orbit.js'

const { SQRT2, sin, cos, tanh, exp, round } = Math
const patterns = ['Candle flame', 'Ornaments', 'Scars']
const size = 720

// Each chart takes the form c = B + A/(z - P). A fixes the orientation
// and scale, P is the pole, B the limit at infinity. Travel between charts
// by keeping track of the same bud, the neck of the period-two bulb at
// c = -3/4. This keeps it in frame as the pole leaves the page.
const charts = [
  [0, 0.24, 0, -SQRT2 / 7.7, 0, 0, 0],
  [0, -1.1, 0, -SQRT2 / 1.2, 0, 0, 0],
  [0.5 / 9, 0.8 / 9, 1 / 24, -1 / 6, 0.29, -0.08, 0.5],
].map(([px, py, ax, ay, bx, by, tiles]) => {
  const x = -0.75 - bx,
    y = -by,
    d = x * x + y * y
  return {
    neckX: px + (ax * x + ay * y) / d,
    neckY: py + (ay * x - ax * y) / d,
    scale: Math.log(Math.hypot(ax, ay)),
    angle: Math.atan2(ay, ax),
    bx,
    by,
    tiles,
  }
})

export function projection({ id, from, progress, flow, harmony, force, phase }) {
  const a = charts[(from || id) - 1],
    b = charts[id - 1]
  const between = (key) => a[key] + (b[key] - a[key]) * progress
  const flame = id === 1 ? progress : from === 1 ? 1 - progress : 0
  const scars = 2 * between('tiles')
  const drift = sin(0.66 * flow),
    roll = sin(0.91 * flow)
  // Harmony changes the lens and stays there. A pitched voice steers the
  // complex offset, so the two sides of the cardioid take different paths.
  const tune = 0.64 * harmony + 0.36 * tanh(phase[2])
  const tilt = 0.047 * drift + 0.106 * tune + 0.033 * tanh(force[1])
  const angle = between('angle') + tilt
  const scale = exp(between('scale') + (1 - 0.8 * flame) * (0.037 * roll + 0.068 * tune))
  const ax = cos(angle) * scale,
    ay = sin(angle) * scale
  const bx = between('bx') + (1 - 0.85 * flame) * (0.014 * drift + 0.018 * tanh(force[1]))
  const by = between('by') + 0.011 * sin(flow) + 0.024 * tanh(phase[1])
  const x = -0.75 - bx,
    y = -by,
    d = x * x + y * y
  return {
    px: between('neckX') + 0.018 * sin(flow) - (ax * x + ay * y) / d,
    py: between('neckY') + 0.009 * roll - (ay * x - ax * y) / d,
    ax,
    ay,
    bx,
    by,
    tiles: between('tiles') * (1 + scars * 0.052 * (tune + 0.6 * roll)),
  }
}

// Write a travelling disturbance into the complex plane before looking
// up an orbit. Conjugate points move together and every copy in Scars
// experiences the same wave. The sharp drum front follows the broad bass.
export function ripples({ currents, id, from, progress }, stretch) {
  // Ornaments crops the origin away. Strike closer to its first visible band.
  const crown = id === 2 ? progress : from === 2 ? 1 - progress : 0
  const origin = 0.04 + crown * 0.57
  stretch.fill(0)
  for (const p of currents) {
    if (p.part !== 0 && p.part !== 4) continue
    const bass = p.part === 0
    const center = origin + p.age * (bass ? 0.59 : 1.57) * (1 - 0.5 * crown)
    const width = bass ? 0.19 : 0.095
    const weight = p.power * (bass ? 0.065 : 0.039)
    for (let i = 0; i < stretch.length; i++) {
      const x = (Math.sqrt(i / 1024) - center) / width
      stretch[i] += weight * x * exp(-x * x)
    }
  }
  for (let i = 0; i < stretch.length; i++) stretch[i] = 1 + 0.05 * tanh(stretch[i] * 20)
}

export function fractalScore(reduced) {
  const advance = collectionScore(patterns, [1, 2, 3], reduced)
  return (picture) => {
    const pattern = patternChoice(picture.values?.pattern, patterns)
    return advance({ ...picture, values: { ...picture.values, pattern } })
  }
}

function paint(ctx, reduced = false) {
  const score = fractalScore(reduced)
  const width = ctx.canvas?.width ?? size,
    height = ctx.canvas?.height ?? size
  const image = ctx.createImageData(width, height)
  const pixels = new Uint32Array(image.data.buffer)
  const table = parameters()
  const ink = new Uint32Array(table.colors)
  const stretch = new Float32Array(4096)
  let last
  return (picture, details) => {
    const state = score(picture)
    const title = pairLabel(
      patterns[state.from - 1],
      patterns[state.id - 1],
      state.progress,
      details,
    )
    if (
      !picture.reset &&
      last?.id === state.id &&
      last.from === state.from &&
      state.progress === last.progress &&
      state.flow === last.flow &&
      state.harmony === last.harmony &&
      state.accent === last.accent &&
      !state.currents.length &&
      !last.currents.length
    )
      return title
    last = state
    const { px, py, ax, ay, bx, by, tiles } = projection(state)
    palette(state, reduced, ink, table.boxes)
    const scale = Math.hypot(ax, ay) / width
    ripples(state, stretch)
    const gap = tiles ? 1 / tiles : 0
    for (let j = 0, k = 0; j < height; j++) {
      const y = (j + 0.5 - height / 2) / width - py
      for (let i = 0; i < width; i++) {
        const x = (i + 0.5) / width - 0.5 - px
        const d = 1 / Math.max(1e-20, x * x + y * y)
        let u = bx + (ax * x + ay * y) * d
        let v = by + (ay * x - ax * y) * d
        if (tiles) {
          u -= round((u + 0.46) * tiles) * gap
          v -= round((v + 0.08) * tiles) * gap
        }
        const r2 = (u * u + v * v) * 1024
        const s = r2 < stretch.length ? stretch[r2 | 0] : 1
        pixels[k++] = sample(table, ink, u * s, v * s, scale * d)
      }
    }
    ctx.putImageData(image, 0, 0)
    return title
  }
}

const revision = '?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f'
const tree = 'https://git.ediblemonad.dev/art-playground-love/tree/art/fractal'
const date = '2026-11-28'
const placard = (id, lines, description) => ({
  description,
  source: tree + '/p' + id + '.glsl' + revision,
  code: lines + ' lines of GLSL and 36 of Fennel',
  date,
})

export const studies = [
  {
    name: 'Fractals',
    artist: 'Akshay Nair',
    href: 'https://ediblemonad.dev/creative-coding/fractals',
    source: tree + revision,
    code: '230 lines of GLSL and 108 of Fennel',
    license: 'MIT',
    date,
    description:
      'A flame, a crown and a chain of red scars all grow from one rule. Nair squares a complex number and adds a constant, again and again. Each point takes its colour from how long the orbit lasts.',
    response:
      'Bass sends a swell through the buds. Drums send narrower ripples. Melody tips the lens with pitch and a chord holds its new angle. Plucks light the escape bands in order.',
    width: size,
    height: size,
    patterns,
    patternPlacards: {
      'Candle flame': placard(
        1,
        78,
        'The tip of the flame is the cusp of the Mandelbrot set. A reciprocal turns the set inside out. Around the wick, a single extra step of the orbit draws another band of red.',
      ),
      Ornaments: placard(
        3,
        73,
        'A circle of midnight blue wears a crown of gold. Nair moves the centre of inversion off the page to bring one round bud and its tiny satellites into view.',
      ),
      Scars: placard(
        4,
        79,
        'The red branches repeat in smaller and smaller circles around a pinhole. A fractional linear map winds a square grid of Mandelbrot sets around its pole.',
      ),
    },
    paint,
  },
]
