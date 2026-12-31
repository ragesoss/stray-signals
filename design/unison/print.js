// DeviceCMYK artwork, optionally paired with DeviceRGB. A sampled axial shading paints each pen segment.
// All streams use ASCII so byte offsets equal string offsets in the PDF.
import { paths, score, curve, art, overlap } from './marks.js'
import { harmony, medium, seam, grounds } from './palette.js'
import { pigments } from './inks.js'

const decimal = (x) => String(+x.toFixed(5))
const coords = (a) => a.map(decimal).join(' ')
const byte = (v) =>
  Math.round(255 * v)
    .toString(16)
    .padStart(2, '0')
function path(at, start, end, steps) {
  const [head, ...pieces] = curve(at, start, end, steps).slice(1).split('C')
  return head + ' m ' + pieces.map((p) => p + ' c').join(' ') + ' S\n'
}
function stream(dict, text) {
  return '<<' + dict + ' /Length ' + text.length + '>>\nstream\n' + text + '\nendstream'
}
export function pdf(options = {}) {
  const opts = { ...options, model: options.model === 'both' ? 'both' : 'cmyk' }
  const { which = 'pair', home = 3, small, style, waves } = opts
  const at = paths(opts),
    color = pigments(opts, score(opts))
  const [l, t, r, b] = art(opts).bounds
  const objects = []
  function add(text) {
    objects.push(text)
    return objects.length + ' 0 R'
  }
  add('<< /Type /Catalog /Pages 2 0 R >>')
  add('<< /Type /Pages /Kids [3 0 R] /Count 1 >>')
  add('')
  let patterns = '',
    drawing = '4 0 0 -4 ' + -4 * l + ' ' + 4 * b + ' cm\n' + (small ? 8.25 : 5.1) + ' w 1 j\n'
  const sides = which === 'pair' ? ['m', 's'] : [which]
  const flat = options.mono || style === 'duet'
  const mixed = opts.model === 'both' && which === 'pair'
  const polygon = (left) => {
    const points = left
      ? [
          [l, t],
          [seam * t, t],
          [seam * b, b],
          [l, b],
        ]
      : [
          [seam * t, t],
          [r, t],
          [r, b],
          [seam * b, b],
        ]
    return points.map((p, i) => coords(p) + (i ? ' l ' : ' m ')).join('') + 'h '
  }
  if (mixed) {
    const background = (key) =>
      coords(
        grounds[key]
          .slice(1)
          .match(/../g)
          .map((v) => parseInt(v, 16) / 255),
      )
    drawing +=
      background('rgb') +
      ' rg ' +
      polygon(true) +
      'f\n' +
      background('cmyk') +
      ' rg ' +
      polygon(false) +
      'f\n'
  }
  let spots = ''
  for (const side of sides) {
    const reverse = side === 's'
    const model = medium(opts.model, side)
    const palette = harmony({ ...opts, model })
    const rgb = model === 'rgb'
    const channels = rgb ? 3 : 4
    const unit = (values) => (rgb ? values.map((n) => n / 255) : values)
    const solid = (n) => coords(unit(palette.at(n))) + (rgb ? ' RG ' : ' K ')
    if (mixed) spots += 'q ' + polygon(!reverse) + 'W n '
    if (mixed || !spots) spots += solid(0) + '1 J ' + (small ? 17.8 : 13.6) + ' w 0 0 m 0 0 l S\n'
    if (mixed) spots += 'Q\n'
    for (const voice of small ? [0, 2] : [0, 1, 2]) {
      const point = (s) => at(voice, s)[side]
      if (flat) {
        drawing += solid(reverse && !options.mono ? home : 0) + '1 J ' + path(point, 0, 4, 48)
        continue
      }
      const count = reverse ? 16 : 1,
        samples = reverse ? 6 : 81
      for (let j = 0; j < count; j++) {
        const start = reverse ? 4 - j / 4 : 0,
          end = reverse ? start - 0.25 : 4
        const axis = coords([...point(start), ...point(end)])
        let data = ''
        for (let k = 0; k < samples; k++) {
          const pos = start + ((end - start) * k) / (samples - 1)
          data += unit(color(voice, pos, side, waves, true))
            .map(byte)
            .join('')
        }
        const fn = add(
          stream(
            ' /FunctionType 0 /Domain [0 1] /Range [' +
              '0 1 '.repeat(channels) +
              '] /Size [' +
              samples +
              '] /BitsPerSample 8 /Filter /ASCIIHexDecode',
            data + '>',
          ),
        )
        const id = '/P' + objects.length
        const pattern = add(
          '<< /Type /Pattern /PatternType 2 /Matrix [4 0 0 -4 ' +
            -4 * l +
            ' ' +
            4 * b +
            '] /Shading << /ShadingType 2 /ColorSpace /' +
            (rgb ? 'DeviceRGB' : 'DeviceCMYK') +
            ' /Coords [' +
            axis +
            '] /Extend [true true] /Function ' +
            fn +
            ' >> >>',
        )
        patterns += id + ' ' + pattern + '\n'
        drawing +=
          '/Pattern CS ' +
          id +
          ' SCN ' +
          (reverse ? 0 : 1) +
          ' J ' +
          path(point, reverse ? overlap(point, start) : start, end, reverse ? 3 : 40)
        if (reverse && j === count - 1)
          drawing += '1 J ' + coords(point(0)) + ' m ' + coords(point(0)) + ' l S\n'
      }
    }
  }
  drawing += spots
  const contents = add(stream('', drawing))
  objects[2] =
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' +
    4 * (r - l) +
    ' ' +
    4 * (b - t) +
    '] /Resources << /Pattern << ' +
    patterns +
    ' >> >> /Contents ' +
    contents +
    ' >>'
  let file = '%PDF-1.4\n',
    entries = '0000000000 65535 f \n'
  objects.forEach((obj, i) => {
    entries += String(file.length).padStart(10, '0') + ' 00000 n \n'
    file += i + 1 + ' 0 obj\n' + obj + '\nendobj\n'
  })
  const n = objects.length + 1
  return (
    file +
    'xref\n0 ' +
    n +
    '\n' +
    entries +
    'trailer\n<< /Size ' +
    n +
    ' /Root 1 0 R >>\nstartxref\n' +
    file.length +
    '\n%%EOF\n'
  )
}
