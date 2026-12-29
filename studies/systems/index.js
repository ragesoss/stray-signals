// After Akshay Nair's Systems (MIT, see LICENSE). Musical score by Stray Signals.
import { collectionScore, pairLabel, patternChoice } from '../../patterns.js'
import { mix } from '../../ink.js'
import { plate } from './print.js'

const sketches = [
  [
    4,
    'Geomorphology',
    72,
    'A sine curve sets the horizon. The sun favours horizontal steps. Below it, four bands of simplex noise steer the paths and each starting point decides between grass and water.',
  ],
  [
    1,
    'Phytology',
    74,
    'Perlin noise orders the four possible steps at every square. The green in a shoot grows with the square of its progress, while the stem thickens at a steady rate.',
  ],
  [
    10,
    'Papyrology',
    63,
    'Prime numbers greater than three mark the ruled lines of this sheet. A prime column takes precedence over a prime row when a stroke chooses its next turn.',
  ],
  [
    3,
    'Urbanism',
    79,
    'A sine changes sign to set the skyline. Two overlapping circles cut out a crescent where the walker can move through an otherwise empty sky.',
  ],
  [
    11,
    'Electronics',
    49,
    'A different rule for the first ten rows makes the upright contacts. Short paths take copper or ivory and the longer tracks disappear into two shades of green.',
  ],
  [
    2,
    'Manufacturing',
    51,
    'A slowly varying simplex field sends many neighbouring tracks the same way. Every fifth path thickens from red to blue among the grey pipes.',
  ],
  [
    6,
    'Engineering',
    59,
    'Three ranges of Perlin noise steer a fine blue drawing. Each step takes six strokes with slightly different endpoints, like a pencil going over its own work.',
  ],
  [
    8,
    'Epidemiology',
    44,
    'A fresh shuffle sets the direction at every step. A dot marks the place just left and fades with distance along the walk. Every fifth trail runs red.',
  ],
  [
    5,
    'Hematology',
    51,
    'Amplifying the Perlin field can put a choice beyond the list of possible turns. Paths stop short. Red branches gather colour as the pale ones fade.',
  ],
  [
    7,
    'Theology',
    49,
    'A coarse square grid and a field of Perlin noise give this maze its turns. Six uneven strokes thicken each gold step.',
  ],
]
const patterns = sketches.map(([, name]) => name)
const cycle = patterns.map((_, i) => i + 1)
const width = 1200,
  height = 900
const { min, max, round, abs, sin, sqrt, floor } = Math
const clamp = (x) => min(1, max(0, x))
const smooth = (x) => x * x * (3 - 2 * x)
const fract = (x) => x - floor(x)

// Move through the two walks stroke by stroke. The paper changes a
// little ahead of some threads and a little behind the others.
function front(x, y) {
  return 0.22 + 0.36 * x + 0.2 * y + 0.087 * sin(10 * y + 4 * x) + 0.057 * sin(19 * x - 12 * y)
}

function prepare(index, w, h) {
  const p = plate(sketches[index - 1][0], w, h)
  const { count, x, y, step, start } = p
  const phase = new Float32Array(count),
    recipe = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    phase[i] = fract(start[i] * 6.93 + step[i] * 0.012)
    // Carry the change of print down a sloping front, with the individual
    // strokes reaching it in the order they were drawn.
    recipe[i] = min(0.94, max(0.06, front(x[i], y[i]) + 0.17 * (phase[i] - 0.5)))
  }
  return {
    ...p,
    phase,
    recipe,
    pressure: new Float32Array(count),
    turn: new Float32Array(count),
    ink: new Uint32Array(count),
  }
}

// A front briefly clears a space, throws the switches and draws the ink
// back along the new route. Sum different voices before choosing the turn.
function sound(p, state) {
  const { x, y, step, start, phase, pressure, bend, turn, count } = p
  const { currents, flow, harmony } = state
  const reach = flow * 0.67,
    wet = smooth(clamp(abs(flow) * 4))
  for (let i = 0; i < count; i++) {
    const distance = fract(phase[i] - reach)
    const head = max(0, 1 - abs(distance - 0.17) / 0.13)
    pressure[i] = head * head * 0.3 * wet
    turn[i] = head * head * 0.72 * wet + max(0, harmony * (start[i] - 0.5) * 2)
  }
  for (const { part, age, pitch, power } of currents) {
    if (power <= 0) continue
    for (let i = 0; i < count; i++) {
      let front,
        amount = power
      switch (part) {
        case 0: // Bass moves up the sheet. Adjacent paths enter in canon.
          front = (1 - y[i] + 0.085 * phase[i] - 0.42 * age) * 9
          break
        case 1: {
          // A pitched group of neighbouring starts.
          const d = abs(start[i] - pitch)
          amount *= max(0, 1 - 4 * min(d, 1 - d))
          front =
            (fract(step[i] * 0.009 + (start[i] - pitch) * 0.18 - age * 0.58 + 0.4) - 0.4) * 5.2
          break
        }
        case 2:
          front = (x[i] + 0.25 * y[i] + 0.12 * phase[i] - 0.45 * age) * 7
          break
        case 3: // A pluck skips forward in short packets, one bend at a time.
          front = (fract(step[i] * 0.031 + start[i] - pitch - age * 1.43 + 0.2) - 0.2) * 12
          amount *= 0.4 + 0.65 * bend[i]
          break
        case 4: {
          const dx = (x[i] - 0.5) * 1.33,
            dy = y[i] - 0.5
          front = (sqrt(dx * dx + dy * dy) - age * 0.97) * 11
          break
        }
      }
      if (front < -1.5 || front > 1 || !amount) continue
      const leading = max(0, 1 - abs(front - 0.22) * 1.5)
      const trail = max(0, 1 - abs(front + 0.6) * 1.15)
      pressure[i] += amount * (1.13 * leading - 0.45 * trail)
      turn[i] += 1.32 * amount * trail
    }
  }
}

// Each mark owns a run of cached samples. Its colour is live throughout,
// including when two patterns exchange their paths.
function stamp(samples, pixels, a, b, ink) {
  for (let j = a; j < b; j++) {
    const cell = samples[j],
      pixel = cell >>> 8
    pixels[pixel] = mix(pixels[pixel], ink, (cell & 255) + 1)
  }
}

function render(p, pixels, state, progress, incoming, reduced) {
  const { count, point, samples, switches, ink, line, turn, pressure, recipe, bg, accent } = p
  if (!reduced) sound(p, state)
  for (let i = 0; i < count; i++) {
    const v = reduced ? state.accent : pressure[i]
    const tint = v < 0 ? bg : accent
    ink[i] = mix(line[i], tint, round(256 * clamp(abs(v))))
    if (state.from) {
      const shown = smooth(clamp(0.5 + (progress - recipe[i]) * 10))
      const amount = incoming ? shown : 1 - shown
      if (!amount) ink[i] = bg
      else if (amount < 1) ink[i] = mix(bg, ink[i], round(256 * amount))
    }
  }
  let a = point[count]
  for (let j = 0; j < switches.length; j += 4) {
    const i = switches[j],
      k = switches[j + 1],
      b = switches[j + 2],
      c = switches[j + 3]
    const change = smooth(clamp((max(turn[i], turn[k]) - 0.33) * 2))
    if (change && (ink[i] !== bg || ink[k] !== bg)) {
      const weight = round(change * 256)
      // Dotted paths exchange pigment in place as the paired walk turns.
      if (p.id === 8) {
        const old = ink[i]
        ink[i] = mix(old, ink[k], weight)
        ink[k] = mix(ink[k], old, weight)
      } else {
        stamp(samples, pixels, a, b, mix(bg, ink[i], weight))
        stamp(samples, pixels, b, c, mix(bg, ink[k], weight))
        ink[i] = mix(ink[i], bg, weight)
        ink[k] = mix(ink[k], bg, weight)
      }
    }
    a = c
  }
  for (let i = 0; i < count; i++)
    if (ink[i] !== bg) stamp(samples, pixels, point[i], point[i + 1], ink[i])
}

function paint(ctx, reduced = false) {
  const cw = ctx.canvas?.width ?? width,
    ch = ctx.canvas?.height ?? height
  const image = ctx.createImageData(cw, ch)
  const out = new Uint32Array(image.data.buffer)
  // In the pair chooser, a whole step can fit inside a pixel. Sample the
  // miniature twice as finely and reuse the ten small plates across pairs.
  const small = cw <= 336 && ch <= 252
  const w = small ? 2 * cw : cw,
    h = small ? 2 * ch : ch
  const pixels = small ? new Uint32Array(w * h) : out
  const cache = new Map()
  const score = collectionScore(patterns, cycle, reduced)
  function get(index) {
    if (!cache.has(index)) {
      if (!small && cache.size === 2) cache.delete(cache.keys().next().value)
      cache.set(index, prepare(index, w, h))
    }
    return cache.get(index)
  }
  let sheet
  return (picture, details) => {
    const pattern = patternChoice(picture.values?.pattern, patterns)
    const state = score({ pulses: [], ...picture, values: { ...picture.values, pattern } })
    const { id, from, progress } = state
    const next = get(id)
    if (from) {
      const old = get(from)
      if (!sheet) {
        sheet = new Uint16Array(w * h)
        for (let j = 0; j < h; j++)
          for (let i = 0; i < w; i++)
            sheet[j * w + i] = round(1024 * min(0.875, max(0.125, front(i / w, j / h))))
      }
      const offset = round(progress * 1024) + 128
      for (let k = 0; k < sheet.length; k++) {
        const amount = offset - sheet[k]
        pixels[k] = amount <= 0 ? old.bg : amount >= 256 ? next.bg : mix(old.bg, next.bg, amount)
      }
      render(old, pixels, state, progress, false, reduced)
    } else pixels.fill(next.bg)
    render(next, pixels, state, progress, true, reduced)
    if (small)
      for (let j = 0; j < ch; j++)
        for (let i = 0; i < cw; i++) {
          const k = 2 * (j * w + i)
          const top = mix(pixels[k], pixels[k + 1], 128)
          const bottom = mix(pixels[k + w], pixels[k + w + 1], 128)
          out[j * cw + i] = mix(top, bottom, 128)
        }
    ctx.putImageData(image, 0, 0)
    return pairLabel(patterns[from - 1], patterns[id - 1], progress, details)
  }
}

const tree = 'https://git.ediblemonad.dev/art-playground-love/tree/art/walker'
const pin = '?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f'
const patternPlacards = Object.fromEntries(
  sketches.map(([id, name, lines, description]) => [
    name,
    {
      description,
      source: tree + '/p' + id + '.fnl' + pin,
      code: lines + ' lines of Fennel',
      date: '2026-11-' + (id <= 4 ? '26' : '27'),
    },
  ]),
)
export const studies = [
  {
    name: 'Systems',
    artist: 'Akshay Nair',
    href: 'https://ediblemonad.dev/creative-coding/systems',
    source: tree + pin,
    code: '687 lines of Fennel',
    license: 'MIT',
    date: '2026-11-27',
    description:
      'A walker visits each square at most once. When all its choices are blocked it starts again on an empty square. Changing the order of four directions turns the same walk into landscapes, labyrinths and circuits.',
    response:
      'Parallel paths can trade partners. Bass sends the change up the page. A melody pitch picks a column of starting points and a chord can hold some turns open. Plucks catch the bends and drums send rings out from the centre.',
    patterns,
    patternPlacards,
    width,
    height,
    paint,
  },
]
