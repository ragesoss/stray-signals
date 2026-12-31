import { defaults, score, paths, art, svg, curve, overlap } from './marks.js'
import { names, pc, fifths, lattice, harmony, medium, grounds } from './palette.js'
import { colours, spelling, pigments } from './inks.js'
import { pdf } from './print.js'
import { player } from './player.js'
const $ = (id) => document.getElementById(id)
const initial = { ...defaults, style: 'triad', model: 'both', voices: true, mono: false }
const opt = { ...initial }
let choice = -1,
  animation,
  at,
  paint,
  palette,
  dotColour,
  labels,
  captions,
  numerals,
  stops = [],
  waves = [],
  playerView
const dot = (p, r, fill, edge = 'none') =>
  '<circle cx="' +
  p[0] +
  '" cy="' +
  p[1] +
  '" r="' +
  r +
  '" stroke-width="1.3" stroke="' +
  edge +
  '" fill="' +
  fill +
  '"/>'
const ground = (side) => grounds[medium(opt.model, side)]
const edge = (side) => (side === 's' ? dotColour.other : dotColour.dot)
const formula = () => numerals.slice(0, 4).join('  ·  ') + '  ·  unison'
function select(k) {
  choice = k
  $('notes')
    .querySelectorAll('button')
    .forEach((el, i) => el.setAttribute('aria-pressed', String(i === k)))
  const points = []
  if (k >= 0)
    for (const side of ['m', 's'])
      for (let i = 0; i < 3; i++) {
        points.push(dot(at(i, k)[side], 3, ground(side), edge(side)))
      }
  $('pins').innerHTML = points.join('')
  $('caption').textContent =
    k === -1 ? formula() : numerals[k] + '  ·  ' + labels[k] + '  ·  ' + captions[k]
}
function resetTrace() {
  cancelAnimationFrame(animation)
  animation = undefined
  $('trace').textContent = 'Trace'
  $('trace').removeAttribute('data-active')
  $('tracing')?.remove()
  $('stage').querySelector('g').style.opacity = ''
  $('stage').querySelector('circle').style.opacity = ''
  select(choice)
}
function trace() {
  if (animation) {
    resetTrace()
    return
  }
  playerView.pause()
  select(-1)
  $('trace').dataset.active = ''
  $('trace').textContent = 'Stop'
  const start = performance.now()
  const original = $('stage').querySelector('g')
  const layer = original.cloneNode(true)
  layer.id = 'tracing'
  original.after(layer)
  original.style.opacity = '.18'
  const join = $('stage').querySelector('circle')
  const strokes = Array.from(layer.querySelectorAll('path'), (el) => {
    const hand = el.dataset.hand
    const voice = Number(el.dataset.voice)
    const from = Number(el.dataset.from ?? (hand === 'm' ? 0 : 4)),
      to = Number(el.dataset.to ?? (hand === 'm' ? 4 : 0))
    const point = (t) => at(voice, t)[hand]
    const start = hand === 'm' ? from : 8 - from
    return {
      el,
      start,
      end: start + Math.abs(from - to),
      point,
      from: hand === 's' ? overlap(point, from) : from,
      whole: el.getAttribute('d'),
    }
  })
  function draw(now) {
    const t = Math.max(0, (now - start) / 710)
    if (t >= 8.4) {
      resetTrace()
      return
    }
    const pos = t <= 4 ? t : Math.max(4, t - 0.4),
      side = pos <= 4 ? 'm' : 's'
    const time = 4 - Math.abs(pos - 4)
    join.style.opacity = pos < 4 ? '.18' : '1'
    for (const { el, start, end, point, from, whole } of strokes) {
      if (pos < start) {
        el.style.visibility = 'hidden'
        continue
      }
      el.style.visibility = ''
      if (pos < end) el.setAttribute('d', curve(point, from, time, Math.ceil((end - start) * 10)))
      else if (el.getAttribute('d') !== whole) el.setAttribute('d', whole)
    }
    $('pins').innerHTML = [0, 1, 2]
      .map((i) => dot(at(i, time)[side], 3.1, ground(side), edge(side)))
      .join('')
    $('caption').textContent =
      (pos > 4 ? 'Drawing back through ' : 'Tracing ') + labels[Math.round(time)]
    animation = requestAnimationFrame(draw)
  }
  animation = requestAnimationFrame(draw)
}
function recolor(hits) {
  if (waves.length === 0 && !hits.length) return
  waves = hits
  if (waves.length)
    $('heard').style.setProperty('--hit', palette.swatch(waves.at(-1).note - opt.tonic))
  if (!stops.length) return
  const cache = new Map()
  for (const { node, voice, t, side, index } of stops) {
    let value = cache.get(index)
    if (!value) {
      value = paint(voice, t, side, waves)
      cache.set(index, value)
    }
    if (node.getAttribute('stop-color') !== value) node.setAttribute('stop-color', value)
  }
}
function remember(id, which, name, small = false) {
  if (!small) {
    const print = $(id + 'pdf')
    print.href = '#'

    print.onclick = () => {
      print.download =
        name + (opt.model === 'both' && which === 'pair' ? '-rgb-cmyk' : '-cmyk') + '.pdf'
      const file = pdf({ ...opt, which, waves })
      const url = URL.createObjectURL(new Blob([file], { type: 'application/pdf' }))
      print.href = url
      setTimeout(() => URL.revokeObjectURL(url), 60000)
    }
  }
  $(id).onclick = () => {
    const data = svg({ ...opt, which, small, waves })
    $(id).href = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(data)
  }
  $(id).href = '#'
  $(id).download = name + (small ? '-small' : '') + '.svg'
}
const studies = [
  ['triad', 'Triad', 'Three hues evenly spaced, 120° apart.'],
  ['complement', 'Split complement', 'Two accents flank the color opposite the root.'],
  ['quarter', 'Quarter turns', 'Two opposite accents, each 90° from the root.'],
  ['split', 'Split accents', 'The thirds answer in two colors across the wheel.'],
  ['fifths', 'Analogous', 'Thirds take the hue between the root and fifth.'],
  ['tonal', 'Tonal', 'The same intervals, mostly in light and shade.'],
]

function wheel(chordA, chordB) {
  const both = opt.model === 'both'
  $('mpdf').hidden = opt.model !== 'cmyk'
  $('spdf').hidden = $('pairpdf').hidden = opt.model === 'rgb'
  $('pairpdf').textContent = both ? 'RGB + CMYK PDF' : 'CMYK PDF'
  $('voices').disabled = opt.mono || opt.style === 'duet'
  $('voices').setAttribute('aria-pressed', String(opt.voices))
  const { tonic, home, leap, away } = opt
  const print = both ? harmony({ ...opt, model: 'cmyk' }) : palette
  const roles = ['Root', 'Third', 'Fifth']
  $('trio').hidden = opt.mono || opt.style === 'duet'
  $('trio').innerHTML = [0, home, 7]
    .map((interval, i) => {
      const a = palette.swatch(interval),
        b = print.swatch(interval)
      return (
        '<span><i style="background:linear-gradient(99deg,' +
        a +
        ' 50%,' +
        b +
        ' 50%)"></i>' +
        roles[i] +
        ' <b>' +
        chordA[i] +
        '</b></span>'
      )
    })
    .join('')
  $('degrees').textContent = opt.hue + '°'
  $('hue').style.setProperty('--base', harmony({ ...opt, tonic: 9 }).swatch(0))
  $('keyname').textContent = names[tonic] + (home === 3 ? ' minor' : ' major')
  $('keyinfo').textContent = opt.mono
    ? 'One ink'
    : opt.style === 'duet'
      ? 'Tonic and third'
      : 'Each step moves up a fifth'
  for (const [i, n] of fifths.entries()) {
    const b = $('keyshelf').children[i]
    const { swatch } = harmony({ ...opt, tonic: n })
    b.setAttribute('aria-pressed', String(n === tonic))
    b.style.setProperty(
      '--swatch',
      'linear-gradient(90deg,' +
        swatch(0) +
        ' 46%,' +
        swatch(home) +
        ' 46% 73%,' +
        swatch(7) +
        ' 73%)',
    )
  }
  document.documentElement.style.setProperty('--accent', palette.swatch(0))
  for (const [i, [style]] of studies.entries()) {
    const button = $('proofs').children[i]
    button.setAttribute('aria-pressed', String(!opt.mono && style === opt.style))
    button.querySelector('.proof').innerHTML = svg({ ...opt, style, mono: '', prefix: 'proof' + i })
  }
  // Highlight the two triads in the same key. Spell notes from the score.
  const homeNotes = [0, home, 7],
    awayNotes = [leap, leap + away, leap + 7].map(pc)
  const common = homeNotes.filter((n) => awayNotes.includes(n))
  const note = (n) =>
    homeNotes.includes(n)
      ? chordA[homeNotes.indexOf(n)]
      : awayNotes.includes(n)
        ? chordB[awayNotes.indexOf(n)]
        : names[pc(tonic + n)]
  const isFlat = opt.mono || opt.style === 'duet'
  $('guide').textContent = isFlat
    ? 'Follow the three voices into one dot, then read the same phrase in reverse.'
    : opt.voices
      ? (both
          ? 'Mode Collapse in light. Stray Signals in ink. '
          : 'Each voice carries one color. ') +
        'All three meet on ' +
        names[tonic] +
        ', the tonic.'
      : opt.collapse
        ? 'As the voices move together, the outer lines take on the color of the third.'
        : leap === 7
          ? 'Follow ' +
            chordA[2] +
            ' from the top of ' +
            chordA[0] +
            (home === 3 ? ' minor' : ' major') +
            ' to the bottom of ' +
            chordB[0] +
            (away === 3 ? ' minor' : ' major') +
            '. Its color goes with it.'
          : common.length
            ? 'Both chords share ' +
              common.map(note).join(' and ') +
              '. Find the same colors in both chords.'
            : 'The two chords share no notes. Each voice changes color as it moves between them.'
  // Repeat a node at a seam if a triangle reaches past the displayed
  // patch. Octave-equivalent copies use exactly the same ink.
  const nodes = lattice.map(({ x, y }, i) => ({ x, y, i }))
  const edges = new Set()
  for (const [root, third] of [
    [0, home],
    [leap, away],
  ]) {
    const { x, y } = lattice[root]
    const triangle = [
      [x, y],
      [x + 0.5, y + (third === 4 ? 1 : -1)],
      [x + 1, y],
    ].map(([a, b]) => {
      let found = nodes.findIndex((v) => v.x === a && v.y === b)
      if (found < 0) found = nodes.push({ x: a, y: b, i: pc((a - b / 2) * 7 + b * 4) }) - 1
      return found
    })
    for (const p of triangle) for (const q of triangle) if (p > q) edges.add(p + ',' + q)
  }
  const position = ({ x, y }) => [146 + 78 * x, 109 - y * 68]
  let net = ''
  for (const [i, p] of nodes.entries())
    for (const [j, q] of nodes.entries()) {
      if (i <= j || Math.hypot(p.x - q.x, 0.866 * (p.y - q.y)) > 1.01) continue
      const strong = edges.has(i + ',' + j)
      net +=
        '<path d="M' +
        position(p) +
        'L' +
        position(q) +
        '" stroke="currentColor" stroke-width="' +
        (strong ? 3 : 1) +
        '" opacity="' +
        (strong ? '.72' : '.16') +
        '"/>'
    }
  for (const p of nodes) {
    const { i } = p
    const [x, y] = position(p)
    const active = homeNotes.includes(i) || awayNotes.includes(i)
    if (common.includes(i)) net += dot([x, y], 29, 'none', 'currentColor')
    net +=
      dot([x, y], 23, ground()) +
      '<g opacity="' +
      (active ? 1 : 0.56) +
      '">' +
      dot([x, y], 23, palette.swatch(i)) +
      '<text x="' +
      x +
      '" y="' +
      (y + 6) +
      '" font-size="17" font-weight="600" text-anchor="middle" fill="' +
      ground() +
      '">' +
      note(i) +
      '</text></g>'
  }
  const top = Math.min(0, ...nodes.map((p) => position(p)[1] - 35))
  const width = Math.max(370, ...nodes.map((p) => position(p)[0] + 35))
  const height = Math.max(218, ...nodes.map((p) => position(p)[1] + 35)) - top
  $('wheel').innerHTML =
    '<svg viewBox="0 ' +
    top +
    ' ' +
    width +
    ' ' +
    height +
    '" role="img" aria-label="Tonnetz of the two written chords">' +
    net +
    '</svg>'
  $('shared').textContent =
    labels[0] +
    ' → ' +
    labels[1] +
    ' · ' +
    (common.length
      ? common.map(note).join(' and ') +
        (common.length === 1 ? ' stays' : ' stay') +
        ' the same color.'
      : 'No common notes.')
}
function matrix() {
  if (!$('allkeys').open) return
  for (const [i, tonic] of fifths.entries()) {
    const options = { ...opt, tonic, prefix: 'key' + tonic }
    const { swatch } = harmony(options)
    const button = $('matrix').children[i]
    const label = names[tonic] + (opt.home === 3 ? ' minor' : ' major')
    button.setAttribute('aria-label', label)
    button.setAttribute('aria-pressed', String(opt.tonic === tonic))
    const strip = opt.mono
      ? [swatch(0)]
      : opt.style === 'duet'
        ? [swatch(0), swatch(opt.home)]
        : opt.voices
          ? [swatch(0), swatch(opt.home), swatch(7)]
          : [...new Set([0, opt.home, 7, opt.leap, opt.leap + opt.away, opt.leap + 7].map(swatch))]
    button.innerHTML =
      svg(options) +
      '<span class="row">' +
      label +
      '<b>' +
      strip.map((c) => '<i style="background:' + c + '"></i>').join('') +
      '</b></span>'
  }
}
$('allkeys').ontoggle = matrix
function refresh() {
  palette = harmony(opt)
  dotColour = colours(opt)
  if (waves.length)
    $('heard').style.setProperty('--hit', palette.swatch(waves.at(-1).note - opt.tonic))
  at = paths(opt)
  const notes = score(opt)
  paint = pigments(opt, notes)
  const { tonic, home, away, leap } = opt
  const a = names[tonic],
    b = spelling(tonic, leap, leap === 8 ? 6 : 5)
  const x = a + (home === 3 ? 'm' : ''),
    y = b + (away === 3 ? 'm' : '')
  labels = [x, y, x, y, a + ' in unison']
  const one = home === 3 ? 'i' : 'I',
    next = leap === 6 ? '♭V' : leap === 8 ? '♭VI' : 'V'
  const second = away === 3 ? next.toLowerCase() : next
  numerals = [one, second, one, second, '1']
  $('leap')
    .querySelectorAll('option')
    .forEach((el) => {
      const n = +el.value
      el.textContent = spelling(tonic, n, n === 8 ? 6 : 5) + ' · +' + n
    })
  const spelled = (n, interval, degree) => [
    spelling(tonic, n, degree),
    spelling(tonic, n + interval, degree + 2),
    spelling(tonic, n + 7, degree + 4),
  ]
  const chordA = spelled(0, home, 1),
    chordB = spelled(leap, away, leap === 8 ? 6 : 5)
  const namesByChord = [chordA, chordB, chordA, chordB, [a]]
  captions = notes.map(([lo, mid, hi], k) => {
    if (k === 4) return 'one ' + a
    if (opt.collapse === 1) return namesByChord[k][1] + ' × 3'
    if (!opt.collapse) return namesByChord[k].join('  ')
    return [mid - lo, hi - mid].map((v) => +v.toFixed(2)).join(' + ')
  })
  for (let i = 0; i < 5; i++) {
    const row =
      !opt.collapse && i !== 4
        ? namesByChord[i]
            .map(
              (name, j) =>
                '<i style="--note:' +
                (opt.mono
                  ? palette.swatch(0)
                  : opt.style === 'duet'
                    ? 'transparent'
                    : palette.swatch(opt.voices ? notes[0][j] : notes[i][j])) +
                '">' +
                name +
                '</i>',
            )
            .join('')
        : captions[i]
    $('notes').children[i].innerHTML =
      '<strong>' + [x, y, x, y, a][i] + '</strong><span>' + row + '</span>'
  }
  $('angle').textContent = leap + ' × 30° = ' + leap * 30 + '°'
  $('level').textContent = Math.round(100 * opt.collapse) + '%'
  $('notes').nextElementSibling.firstElementChild.textContent =
    opt.collapse > 0 && opt.collapse < 1
      ? 'Gaps in semitones. Tap a chord to locate it.'
      : 'Tap a chord to find its notes on both marks.'
  $('stage').innerHTML =
    art({ ...opt, field: [-116, -87, 82, 22], prefix: 'joint', live: true, waves }).body +
    '<g id="pins"></g>'
  resetTrace()
  for (const which of ['m', 's'])
    for (const prefix of ['solo', 'badge', 'tiny']) {
      const target = prefix + which.toUpperCase()
      $(target).innerHTML = svg({
        ...opt,
        which,
        small: prefix === 'tiny',
        prefix: target,
        live: true,
        waves,
      })
    }
  stops = Array.from(document.querySelectorAll('[data-stop]'), (node) => {
    const index = node.dataset.stop
    return { node, index, side: index[0], voice: Number(index[1]), t: Number(index.slice(3)) }
  })
  wheel(chordA, chordB)
  matrix()
}
function chooseModel(model) {
  opt.model = model
  document.documentElement.classList.toggle('paper', model === 'cmyk')
  document.documentElement.classList.toggle('both', model === 'both')
  document.querySelector('meta[name=theme-color]').setAttribute('content', ground())
  for (const option of ['rgb', 'both', 'cmyk'])
    $(option).setAttribute('aria-pressed', String(option === model))
}
for (let i = 0; i < 5; i++) {
  const el = document.createElement('button')
  el.className = 'beat'
  el.onclick = () => {
    resetTrace()
    select(choice === i ? -1 : i)
  }
  $('notes').append(el)
}
for (const [style, label, info] of studies) {
  const option = document.createElement('option')
  option.value = style
  option.textContent = label
  $('style').insertBefore(option, $('style').lastElementChild)
  const button = document.createElement('button')
  button.innerHTML =
    '<span class="proof"></span><strong>' + label + '</strong><span>' + info + '</span>'
  button.onclick = () => {
    $('style').value = style
    $('style').onchange()
    if (!window.matchMedia('(min-width: 651px)').matches)
      $('stage').scrollIntoView({ block: 'start' })
  }
  $('proofs').append(button)
}
for (const n of fifths) {
  const el = document.createElement('button')
  el.textContent = names[n]
  el.onclick = () => {
    opt.tonic = n
    refresh()
    playerView.transpose()
  }
  $('keyshelf').append(el)
  const item = document.createElement('button')
  item.onclick = () => {
    el.click()
    $('stage').scrollIntoView({ block: 'start' })
  }
  $('matrix').append(item)
}
$('trace').onclick = trace
$('ink').onclick = () => {
  opt.mono = !opt.mono
  $('ink').setAttribute('aria-pressed', String(!!opt.mono))
  refresh()
}
for (const model of ['rgb', 'both', 'cmyk'])
  $(model).onclick = () => {
    chooseModel(model)
    refresh()
  }
$('voices').onclick = () => {
  opt.voices = !opt.voices
  refresh()
}
$('style').onchange = () => {
  opt.style = $('style').value
  opt.mono = false
  $('ink').setAttribute('aria-pressed', 'false')
  refresh()
}
for (const key of ['home', 'away', 'leap', 'hue', 'collapse'])
  $(key).oninput = () => {
    opt[key] = Number($(key).value) / (key === 'collapse' ? 100 : 1)
    refresh()
  }
$('reset').onclick = () => {
  Object.assign(opt, initial)
  for (const key of ['home', 'away', 'leap', 'hue', 'collapse', 'style']) $(key).value = opt[key]
  $('ink').setAttribute('aria-pressed', 'false')
  chooseModel(opt.model)
  choice = -1
  playerView.reset()
  refresh()
}
remember('pair', 'pair', 'mode-collapse-stray-signals')
for (const [id, name] of [
  ['m', 'mode-collapse'],
  ['s', 'stray-signals'],
]) {
  remember(id, id, name)
  remember(id + 's', id, name, true)
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden && animation) resetTrace()
})
$('style').value = opt.style
chooseModel(opt.model)
refresh()
playerView = player({ tonic: () => opt.tonic, onFrame: recolor, onPlay: resetTrace })
// Original Unison at rest. Its adjustments are independent of this score.
function previous() {
  const gold = '#ffc263'
  const idx = $('mode').selectedIndex
  const shift = idx === 1 || idx === 3 ? -5 : 0,
    dip = idx === 3 ? 6 : 0,
    end = idx >= 2 ? 57 : 61
  const old = [-1, 0, 1]
    .map((i) => {
      const a = 61 + 16 * i,
        b = 36 + 19 * i,
        c = 59 + 17 * i - dip,
        d = b + shift
      return (
        '<path d="M5 ' +
        a +
        ' C12 ' +
        a +
        ' 15 ' +
        b +
        ' 25 ' +
        b +
        ' C35 ' +
        b +
        ' 35 ' +
        c +
        ' 45 ' +
        c +
        ' C54 ' +
        c +
        ' 55 ' +
        d +
        ' 64 ' +
        d +
        ' C75 ' +
        d +
        ' 75 ' +
        end +
        ' 88 ' +
        end +
        '"/>'
      )
    })
    .join('')
  $('then').innerHTML =
    '<svg viewBox="0 0 100 90" fill="none"><g stroke="' +
    gold +
    '" stroke-width="5.9" stroke-linecap="round">' +
    old +
    '</g>' +
    dot([88, end], 8, gold) +
    '</svg>'
}
$('mode').onchange = previous
previous()
