// Mode Collapse × Stray Signals. All positions come from one five-column score.
// Pitch is in semitones above the tonic. The fifth column is our unison cadence.
import { colours, pigments } from './inks.js'
import { grounds, seam } from './palette.js'
const { PI, cos, sin } = Math
const ease = (t) => (1 - cos(t * PI)) / 2
const lerp = (a, b, t) => a + (b - a) * t
export const defaults = { tonic: 9, hue: 78, home: 3, away: 4, leap: 7, collapse: 0 }

export function score(options = {}) {
  const { home, away, leap, collapse } = { ...defaults, ...options }
  const triad = (root, third) => [0, third, 7].map((p) => root + lerp(p, third, collapse))
  const a = triad(0, home),
    b = triad(leap, away)
  return [a, b, a, b, [0, 0, 0]]
}

// Score time runs left to right on M and in reverse, from the dot, on S.
// At each point the pen separation is the very same interval as on M.
export function paths(options = {}) {
  const settings = { ...defaults, ...options }
  const notes = score(settings)
  const sweep = (settings.leap * PI) / 6
  const launch = sweep - PI
  const height = 16 * (1 + cos(launch))
  const entry = 26 - 24 * sin(launch)
  return (voice, t) => {
    t = Math.min(4, Math.max(0, t))
    const k = Math.min(3, Math.floor(t))
    const f = ease(t - k)
    const pitch = lerp(notes[k][voice], notes[k + 1][voice], f)
    const m = [26 * (t - 4), -4.6 * pitch]
    // Read the two outer voices as the edges of a ribbon. Zero width
    // at the shared note, then one unit of width per semitone.
    const centre = lerp((notes[k][0] + notes[k][2]) / 2, (notes[k + 1][0] + notes[k + 1][2]) / 2, f)
    const offset = 2.82 * (pitch - centre)
    const side = t >= 2 ? -1 : 1
    const heading = launch - (Math.min(4 - t, t) * sweep) / 2
    // Two adjoining circular arcs in pen space, flattened and slanted
    // together. Ease the pen forward on takeoff to clear the downstroke.
    const x = 16 * (sin(launch) + side * sin(heading)) - offset * sin(heading)
    const y = -16 * side * (1 + cos(heading)) - height + offset * cos(heading)
    const s = [1.5 * x - 0.3 * y + entry * ease(Math.min(1, 4 - t)), y]
    return { m, s, pitch }
  }
}

const number = (x) => +x.toFixed(3)
const xy = (p) => p.map(number).join(' ')
// Short cubic spans sampled from the functions. End tangents are one-sided
// so a change of curvature at the waist never moves a note.
export function curve(at, start, end, segments = 40) {
  let d = 'M' + xy(at(start))
  const dt = (end - start) / segments,
    h = dt * 0.0001
  function handle(t, step) {
    const a = at(t),
      b = at(t + step)
    return xy(a.map((v, k) => v + (b[k] - v) / 0.0003))
  }
  for (let i = 0; i < segments; i++) {
    const t0 = start + i * dt,
      t1 = start + (i + 1) * dt
    d += 'C' + handle(t0, h) + ' ' + handle(t1, -h) + ' ' + xy(at(t1))
  }
  return d
}

// Back up a fraction of a pen width at each join. The inner and outer
// arcs have very different speeds for the same increment of score time.
export function overlap(point, start) {
  if (start === 4) return start
  const [x, y] = point(start),
    [u, v] = point(start + 0.001)
  return start + Math.min(0.035, 0.00045 / Math.hypot(x - u, y - v))
}

// The M advances uniformly in x. On the S each short arc gets its own
// local gradient, so the colour never jumps across neighbouring bends.
export function* segments(side, point) {
  const reverse = side === 's'
  const count = reverse ? 16 : 1
  for (let j = 0; j < count; j++) {
    const start = reverse ? 4 - j / 4 : 0,
      end = reverse ? start - 0.25 : 4
    const d = curve(point, reverse ? overlap(point, start) : start, end, reverse ? 3 : 40)
    yield { j, start, end, d, from: point(start), to: point(end), tip: reverse && j === count - 1 }
  }
}

function stroke(side, i, point, paint, options, solid) {
  const attr = ' data-hand="' + side + '" data-voice="' + i + '"'
  const reverse = side === 's'
  if (solid)
    return {
      defs: '',
      body:
        '<path' +
        attr +
        ' stroke="' +
        solid +
        '" d="' +
        (reverse ? curve(point, 4, 0) : curve(point, 0, 4)) +
        '"/>',
    }
  const steps = reverse ? 5 : 80
  let defs = '',
    body = ''
  for (const { j, start, end, from, to, d, tip } of segments(side, point)) {
    const [x, y] = from,
      [u, v] = to
    const id = (options.prefix || 'unison') + '-' + side + i + '-' + j
    let stops = ''
    for (let k = 0; k <= steps; k++) {
      const t = start + ((end - start) * k) / steps
      const colour = paint(i, t, side, options.waves)
      const info = options.live ? ' data-stop="' + side + i + ' ' + t + '"' : ''
      stops += '<stop' + info + ' offset="' + number(k / steps) + '" stop-color="' + colour + '"/>'
    }
    defs +=
      '<linearGradient id="' +
      id +
      '" gradientUnits="userSpaceOnUse" x1="' +
      number(x) +
      '" y1="' +
      number(y) +
      '" x2="' +
      number(u) +
      '" y2="' +
      number(v) +
      '">' +
      stops +
      '</linearGradient>'
    // Butt joins meet along the local normal. A tiny overlap prevents
    // hairline gaps. Round the two real endpoints, never each subdivision.
    const timing = options.live ? ' data-from="' + start + '" data-to="' + end + '"' : ''
    const cap = reverse ? ' stroke-linecap="butt"' : ''
    body += '<path' + attr + cap + timing + ' stroke="url(#' + id + ')" d="' + d + '"/>'
    if (tip)
      body +=
        '<path' +
        attr +
        ' data-from="0" data-to="0"' +
        ' stroke="url(#' +
        id +
        ')" d="M' +
        xy(point(0)) +
        'l0 0"/>'
  }
  return { defs, body }
}

export function layout(options = {}) {
  const { which = 'pair', small = false } = options
  const at = paths(options)
  const voices = small ? [0, 2] : [0, 1, 2]
  const pens = []
  const xs = [],
    ys = []
  for (const side of which === 'pair' ? ['m', 's'] : [which]) {
    for (const i of voices) {
      const point = (t) => at(i, t)[side]
      for (let j = 0; j <= 160; j++) {
        const [x, y] = point(j / 40)
        xs.push(x)
        ys.push(y)
      }
      pens.push({ side, i, point })
    }
  }
  const sw = small ? 8.25 : 5.1
  const radius = small ? 8.9 : 6.8
  const pad = sw / 2 + 1.2
  const l = Math.floor(Math.min(...xs) - pad),
    top = Math.floor(Math.min(...ys) - pad)
  const right = Math.ceil(Math.max(Math.max(...xs) + pad, radius + 1))
  const bottom = Math.ceil(Math.max(Math.max(...ys) + pad, radius + 1))
  const bounds = [which === 's' ? Math.min(l, -Math.ceil(radius + 1)) : l, top, right, bottom]
  return { bounds, sw, radius, pens }
}

export function art(options = {}) {
  const { which = 'pair', mono = '', small = false } = options
  const { bounds, sw, radius, pens } = layout(options)
  const flat = colours(options)
  const paint = pigments(options, score(options))
  let defs = '',
    body = ''
  for (const { side, i, point } of pens) {
    const colour = mono || options.style === 'duet' ? flat[side] : ''
    const piece = stroke(side, i, point, paint, options, colour)
    defs += piece.defs
    body += piece.body
  }
  let dot = which === 's' ? flat.other : flat.dot
  let ground = ''
  if (options.model === 'both' && which === 'pair') {
    // The diagonal passes through the centre of the tonic. Keep the M
    // and S on their own grounds, even when the pen angle changes.
    const prefix = options.prefix || 'unison'
    const divide = (id, a, b) =>
      '<linearGradient id="' +
      prefix +
      '-' +
      id +
      '" gradientUnits="userSpaceOnUse" x1="-1" y1="' +
      seam +
      '" x2="1" y2="' +
      -seam +
      '"><stop offset=".5" stop-color="' +
      a +
      '"/><stop offset=".5" stop-color="' +
      b +
      '"/></linearGradient>'
    defs += divide('field', grounds.rgb, grounds.cmyk) + divide('join', flat.dot, flat.other)
    const padding = small ? 7 : 10
    const [l, t, r, b] = options.field || [
      bounds[0] - padding,
      bounds[1] - padding,
      bounds[2] + padding,
      bounds[3] + padding,
    ]
    bounds.splice(0, 4, l, t, r, b)
    // Bleed under the frame to avoid hairlines at fractional pixel sizes.
    ground =
      '<rect x="' +
      (l - 1) +
      '" y="' +
      (t - 1) +
      '" width="' +
      (r - l + 2) +
      '" height="' +
      (b - t + 2) +
      '" fill="url(#' +
      prefix +
      '-field)"/>'
    dot = 'url(#' + prefix + '-join)'
  }
  return {
    bounds,
    body:
      (defs ? '<defs>' + defs + '</defs>' : '') +
      ground +
      '<g fill="none" stroke-width="' +
      sw +
      '" stroke-linecap="round" stroke-linejoin="round">' +
      body +
      '</g><circle r="' +
      radius +
      '" fill="' +
      dot +
      '"/>',
  }
}
export function svg(options = {}) {
  const {
    body,
    bounds: [l, t, r, b],
  } = art(options)
  const title = { pair: 'Mode Collapse × Stray Signals', m: 'Mode Collapse', s: 'Stray Signals' }[
    options.which || 'pair'
  ]
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' +
    [l, t, r - l, b - t].join(' ') +
    '" role="img"><title>' +
    title +
    '</title>' +
    body +
    '</svg>'
  )
}
