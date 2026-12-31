import { mountLogo, marks } from '../design/unison/logo.js'
import { historySeconds } from '../design/unison/inks.js'
import { createCanvasWorker } from '../canvas.js'
import slipway from './slipway.js'
import { readWalk, readTune, scoreOf, performanceOf } from './score.js'
import { transport } from './audio.js'
import { restore } from './listen.js'
import { planFor } from './memory.js'
import { prints, outside } from './prints.js'
import { papers } from './paper.js'
import rows from './gallery/pairs.js'
import { mount } from './view.js'
import { framing } from './framing.js'

const $ = (id) => document.getElementById(id)
const get = new URLSearchParams(location.search)
const studies = {
  Kaleidoblot: [
    'By chord',
    'kaleidoblot',
    'Watch the mirrors turn as one chord gives way to the next. The melody rewrites the ink inside each reflection.',
  ],
  Entropy: [
    'By chord',
    'entropy',
    'Each chord has a print. Passing notes pull other prints into the blend. Each new take writes over the melody that shapes them.',
  ],
  Flow: [
    'By chord',
    'flow',
    'Follow a strand from one chord to the next. Each new take changes where the strands begin and the currents they meet.',
  ],
  Harmonium: [
    '',
    '',
    'Follow the amber lines. The opening melody shapes the curves and colours. Watch the gaps along the bands of colour. The same rhythm can open a gap in one phrase and close it in the next.',
  ],
}
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const player = transport()
const logo = mountLogo($('logo'), {
  values: { medium: 'rgb', transparent: true, palette: get.get('palette') },
})
let logoIndex = 0,
  logoTime = -Infinity
function showLogo(t) {
  const mark = $('logo').dataset.mark
  const tonic = menu.value === 'slipway' ? 2 : 9
  // A seek or new take needs only the attacks still crossing the pens.
  if (t < logoTime || t - logoTime > historySeconds) {
    logo.frame(null)
    logoIndex = 0
    while (track.pulses[logoIndex]?.t < t - historySeconds) logoIndex++
  }
  const first = logoIndex
  while (track.pulses[logoIndex]?.t <= t) logoIndex++
  logo.frame(t, track.pulses.slice(first, logoIndex), { mark, tonic })
  logoTime = t
}
const menu = $('music')
const pieces = new Map()
const clock = (t) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0')
const announce = (text) => {
  $('status').textContent = text
}
const error = (e) => announce(e.message || 'Unable to open this performance.')
let name = Object.hasOwn(studies, get.get('study')) ? get.get('study') : 'Kaleidoblot'
let route = ['fork', 'takes', 'repeat'].includes(get.get('route')) ? get.get('route') : 'main'
let solo = get.get('print') || ''
$('live').checked = get.get('live') === '1'
const gallery = $('gallery').href
const camera = framing(get)
function galleryLink() {
  // A gallery embedded in a standalone file uses a blob URL. Carry
  // the optional framing in the fragment so that URL stays intact.
  const params = new URLSearchParams()
  camera.link(params)
  const page = name === 'Entropy' ? '' : '#' + name
  $('gallery').href = gallery + page + (params.size ? '?' + params : '')
}
$('evolution').value = get.get('evolution') === 'phrases' ? 'phrases' : 'melody'
const phrases = () => name === 'Kaleidoblot' && (!track.score || $('evolution').value === 'phrases')
const eddies = () => name === 'Flow' && (!track.score || solo === 'eddies')
let rule = reduced ? 'home' : 'walk'
let track,
  view,
  plan,
  pin = reduced ? 0 : null,
  held,
  revision = 0,
  request,
  playing = false,
  muted = false
let time = Math.max(0, Number(get.get('t')) || 0)
let stops = [],
  analysis,
  reading = 0

function buttons(id, key, value) {
  for (const button of $(id).children)
    button.setAttribute('aria-pressed', button.dataset[key] === value)
}
function display(t) {
  time = Math.min(track.duration, t)
  view.send({ t: time, pin, rules: held, values: camera.values() })
  showLogo(time)
  $('time').value = clock(time)
  $('seek').value = time
  $('seek').setAttribute('aria-valuetext', clock(time))
  $('turn').value =
    rule === 'home'
      ? 'Original'
      : rule === 'hold'
        ? 'Held'
        : papers[name] && track.score && !eddies() && !phrases()
          ? Math.round(plan.at(time).reduce((s, r) => s + r.weight, 0) * 25) + '% apart'
          : 'Change ' + plan.count(time)
  const active = stops.findLast((s) => s.t <= time)
  for (const s of stops) s.button.setAttribute('aria-current', String(s === active))
}

function plateControls() {
  const paper = papers[name]
  $('plates').hidden = !paper || !track.score?.chords.length
  $('reference').hidden = $('plates').hidden
  const kaleido = name === 'Kaleidoblot'
  camera.show(name)
  $('rewrite').hidden = !kaleido || $('plates').hidden
  $('binding').hidden = phrases()
  if ($('plates').hidden) return
  const flow = name === 'Flow'
  const book = prints(track.score, name)
  const plates = [...book.values()].slice(0, paper.rotation.length)
  const notes = kaleido ? outside(book) : []
  if (kaleido)
    for (const [i, entry] of [...book.values()].entries()) {
      if (i >= plates.length) plates[i % plates.length].chord += ' / ' + entry.chord
    }
  const options = [
    { name: '', label: 'Live blend' },
    { name: 'set', label: 'Print set' },
  ]
  if (flow || kaleido) options.push({ name: 'cycle', label: 'Cycle all' })
  if (flow) options.push({ name: 'eddies', label: 'Eddies' })
  if (kaleido) options[1].label = 'All six'
  options.push(...plates)
  if (flow || kaleido)
    for (const pattern of paper.rotation.slice(plates.length))
      options.push({
        name: pattern,
        id: paper.patterns.indexOf(pattern) + 1,
        chord: notes.find((entry) => entry.name === pattern)?.chord,
      })
  if (!options.some((p) => p.name === solo)) solo = ''
  $('plates').setAttribute('aria-label', name + ' prints')
  $('prints').classList.toggle('flow', flow)
  $('prints').classList.toggle('mirrors', kaleido)
  galleryLink()
  $('bind').disabled = rule !== 'walk' || eddies()
  $('prints').replaceChildren()
  const bars = new Map()
  for (const p of options) {
    const button = document.createElement('button')
    button.dataset.print = p.name
    if (p.chord) {
      const chord = document.createElement('span')
      chord.textContent = p.chord
      button.append(chord, p.name)
    } else button.textContent = p.label ?? p.name
    if (p.id) bars.set(p.id, button)
    button.onclick = () => {
      if (solo === p.name) return
      if (rule === 'hold' && (eddies() || p.name === 'eddies')) setRule('walk')
      solo = p.name
      openStudy()
      $('prints').querySelector('[aria-pressed=true]').focus({ preventScroll: true })
    }
    $('prints').append(button)
  }
  buttons('prints', 'print', solo)
  const single = (flow || kaleido) && paper.patterns.includes(solo)
  $('liveLabel').hidden = !single
  const mode =
    solo === 'cycle' || solo === 'eddies' || (single && $('live').checked) ? solo : undefined
  const source = phrases() ? 'each phrase' : 'the melody'
  let hint = 'Gold lines show the blend. Choose a print to watch ' + source + ' rewrite it.'
  if (kaleido && notes.length)
    hint =
      'Gold lines show the blend. Notes outside the chart bring in ' +
      notes.map((n) => n.name).join(', ') +
      '.'
  if (eddies()) hint = 'Four eddies follow groups of attacks, even on an exact repeat.'
  else if (mode === 'cycle')
    hint =
      'The band moves through all ' +
      (kaleido ? 'six' : 'eight') +
      ' prints. Gold lines show the blend.'
  else if (single)
    hint = mode
      ? 'The band plays this print as it evolves.'
      : phrases()
        ? 'Each new phrase revises the print.'
        : 'Only changes to the remembered melody move this print.'
  else if (solo)
    hint = phrases()
      ? 'Each phrase revises all six prints.'
      : 'The melody alone rewrites the prints. Choose Live blend to follow the chords.'
  $('hint').textContent = hint
  $('png').textContent = solo === 'set' ? 'Save set ↓' : 'Save print ↓'
  if (solo && !mode)
    return {
      plates: solo === 'set' ? (kaleido ? paper.rotation : plates.map((p) => p.name)) : [solo],
    }
  return {
    mode,
    onBlend(layers) {
      for (const [id, bar] of bars) {
        const weight = layers.find((l) => l.id === id)?.weight ?? 0
        bar.style.setProperty('--weight', 100 * weight + '%')
      }
    },
  }
}
function openStudy() {
  const [pattern, path, watch] = studies[name]
  buttons('studies', 'study', name)
  $('stage').classList.toggle('flow', name === 'Flow')
  const controls = plateControls()
  const recording = name === 'Entropy' && !track.score
  $('watch').textContent = recording
    ? 'With no written melody, the detected attacks reshape Bloom. Choose a tune for chord blends and melody bindings.'
    : eddies()
      ? 'Four eddies gather the loose ends of Prominence into arcs. Each bass note tests the new current.'
      : phrases()
        ? 'The band revises a different part of the drawing with each phrase. Follow the winding mirrors and the inks they reflect.'
        : watch
  let title = pattern
  if (recording) title = 'Bloom'
  else if (eddies()) title = 'Prominence'
  else if (name === 'Kaleidoblot' && !track.score) title = 'p3'
  else if (papers[name]?.patterns.includes(solo)) title = solo
  else if (controls?.mode === 'cycle') title = 'Cycle'
  $('artist').textContent = path ? title + ' · After Akshay Nair ↗' : 'After Jeff Palmer ↗'
  $('artist').href = path
    ? 'https://ediblemonad.dev/creative-coding/' + path
    : 'https://jpalmer.dev/2022/07/harmonium/'
  view?.dispose()
  const binding =
    controls && !phrases() && $('bind').value ? scoreOf(pieces.get($('bind').value)) : undefined
  plan = planFor(name, track.pulses, track.span, binding, controls?.mode, phrases())
  view = mount(
    $('paper'),
    {
      name,
      pulses: track.pulses,
      span: track.span,
      reduced,
      binding,
      plates: controls?.plates,
      mode: controls?.mode,
      phrases: phrases(),
    },
    error,
    controls?.onBlend,
  )
  display(time)
}

function setRule(next, saved) {
  rule = next
  pin = next === 'home' ? 0 : next === 'hold' ? ++revision : null
  held = next === 'hold' ? (saved ?? plan.at(time)) : undefined
  buttons('rules', 'rule', rule)
  $('pace').disabled = rule !== 'walk'
  $('evolution').disabled = rule !== 'walk'
  $('bind').disabled = rule !== 'walk' || eddies()
  $('clue').textContent = {
    walk: 'The music rewrites the drawing. Hold a version to play it again.',
    hold: 'These rules stay with you, even if you return to the start or choose another performance.',
    home: 'The original rules respond to the same notes. Choose Evolve to see where the drawing went.',
  }[rule]
  display(time)
}
function pause() {
  cancelAnimationFrame(request)
  playing = false
  player.stop()
  $('play').classList.remove('playing')
  $('play').title = 'Play'
  $('play').setAttribute('aria-label', 'Play')
}
function play() {
  if (time >= track.duration) display(0)
  playing = true
  $('play').classList.add('playing')
  $('play').title = 'Pause'
  $('play').setAttribute('aria-label', 'Pause')
  try {
    player.start(track, time).catch((e) => {
      pause()
      error(e)
    })
  } catch (e) {
    pause()
    return error(e)
  }
  function tick() {
    display(Math.max(time, player.time()))
    if (time >= track.duration) pause()
    else request = requestAnimationFrame(tick)
  }
  request = requestAnimationFrame(tick)
}
function seek(t) {
  const resume = playing
  pause()
  display(t)
  if (resume && t < track.duration) play()
}
function strip() {
  const c = $('strip').getContext('2d')
  c.clearRect(0, 0, 1800, 96)
  for (const p of track.pulses) {
    if (p.name === 'clock') continue
    const x = (1800 * p.t) / track.duration
    const lead = p.name === 'melody'
    const y = lead ? 37 - Math.min(30, Math.max(-22, (p.pitch || 0) * 0.014)) : 78
    c.fillStyle = lead ? '#efba72' : '#62665d'
    c.fillRect(
      x,
      y - p.amount * 9,
      Math.max(2, ((p.duration || 0) * 1500) / track.duration),
      4 + p.amount * 15,
    )
  }
  $('stops').replaceChildren()
  stops = Array.from({ length: 5 }, (_, i) => {
    const takes = route === 'takes' && track.passes?.length === 17
    const pass =
      track.passes?.[takes ? [0, 5, 6, 7, 14][i] : Math.round((i * (track.passes.length - 1)) / 4)]
    const t = pass?.t ?? (i === 4 ? Math.max(0, track.duration - 4) : (track.duration * i) / 4)
    const button = document.createElement('button')
    button.textContent = takes
      ? ['Opening', 'Take 2', 'Again', 'Written', 'Take 4 again'][i]
      : !i
        ? 'Opening'
        : !pass || !pass.step
          ? clock(t)
          : pass.step === track.split
            ? 'Fork · ' + pass.step
            : pass.step + ' edits'
    button.onclick = () => seek(t)
    $('stops').append(button)
    return { button, t }
  })
}
function load(reset) {
  const piece = pieces.get(menu.value)
  if (!piece.fork && route === 'fork') route = 'main'
  if (!piece.steps?.length) route = 'main'
  const next = piece.buffer ? piece : performanceOf(piece, route)
  const resume = playing && !reset
  pause()
  if (reset) time = 0
  announce('')
  track = next
  logoTime = -Infinity
  const mark = get.get('mark')
  $('logo').dataset.mark = marks.includes(mark) ? mark : menu.value === 'mode' ? 'pair' : 's'
  track.split = piece.split
  track.span = Number($('pace').value)
  track.pulses = track.events.map(({ midi, ...pulse }) => pulse)
  track.score = track.pulses[0]?.score
  $('routes').hidden = !piece.steps?.length
  $('routes').children[1].disabled = !piece.fork
  buttons('routes', 'route', route)
  $('seek').max = track.duration
  $('end').value = clock(track.duration)
  $('credit').textContent = piece.buffer ? 'Analysed on this device' : piece.credit
  if (menu.value === 'mode') {
    const licence = document.createElement('a')
    licence.href = 'https://creativecommons.org/licenses/by/4.0/'
    licence.textContent = 'CC BY 4.0'
    licence.target = '_blank'
    $('credit').append(' · ', licence, ' · Variations by Mode Collapse')
  }
  strip()
  openStudy()
  if (resume) play()
}

function add(id, label, piece) {
  if (!piece.buffer) $('bind').add(new Option(piece.name || label, id))
  if (!pieces.has(id)) menu.add(new Option(label, id))
  else Array.from(menu.options).find((o) => o.value === id).text = label
  pieces.set(id, piece)
}
function cancelRead() {
  reading++
  analysis?.terminate()
  analysis = null
}
async function openFile(input) {
  const file = input.files[0]
  if (!file) return
  input.value = ''
  pause()
  cancelRead()
  const key = reading
  function select(piece) {
    if (key !== reading) return
    const id = piece.buffer ? 'audio' : pieces.has('file') ? 'file-' + pieces.size : 'file'
    add(id, piece.name || file.name, piece)
    menu.value = id
    route = 'main'
    load(true)
  }
  try {
    if (input === $('json')) {
      const data = JSON.parse(await file.text())
      if (key !== reading) return
      if (data.format === 'stray-signals/drawing/1') {
        if (!Object.hasOwn(studies, data.name)) throw Error('Unknown drawing.')
        const rules = restore(data.rules)
        name = data.name
        if (papers[name])
          solo = typeof data.print === 'string' ? data.print : name === 'Flow' ? 'eddies' : ''
        const legacy = name === 'Kaleidoblot' && typeof data.print !== 'string'
        if (name === 'Kaleidoblot') {
          $('evolution').value = legacy || data.phrases ? 'phrases' : 'melody'
          camera.restore(data)
        }
        if (legacy) solo = 'p3'
        $('live').checked = legacy || data.live === true
        setRule('hold', rules)
        openStudy()
        announce('Restored ' + name + '. Choose a performance to play it.')
        return
      }
      const piece = data.checkpoints ? readWalk(data) : readTune(data)
      performanceOf(piece, 'main')
      if (piece.fork) performanceOf(piece, 'fork')
      select(piece)
      return
    }
    announce('Reading the recording…')
    const buffer = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(
      await file.arrayBuffer(),
    )
    if (key !== reading) return
    const mono = new Float32Array(buffer.length)
    for (let c = 0; c < buffer.numberOfChannels; c++) {
      const channel = buffer.getChannelData(c)
      for (let i = 0; i < mono.length; i++) mono[i] += channel[i] / buffer.numberOfChannels
    }
    announce('Finding the attacks once for every replay…')
    analysis = createCanvasWorker(new URL('./analyse.js', import.meta.url))
    analysis.onmessage = ({ data }) => {
      if (key !== reading) return
      analysis.terminate()
      analysis = null
      select({ name: file.name, buffer, duration: buffer.duration, events: data })
    }
    analysis.onerror = error
    analysis.postMessage({ mono, rate: buffer.sampleRate }, [mono.buffer])
  } catch (e) {
    if (key === reading) error(e)
  }
}

for (const title of Object.keys(studies)) {
  const button = document.createElement('button'),
    image = new Image()
  button.dataset.study = title
  image.src = import.meta.prints?.[title] ?? '../audio-prints/' + title.toLowerCase() + '.webp'
  image.alt = ''
  button.append(image, title)
  button.onclick = () => {
    if (name === title) return
    if (rule === 'hold' && (papers[title] || papers[name])) setRule('walk')
    if (papers[name] && papers[title] && solo !== 'set') solo = ''
    name = title
    openStudy()
  }
  $('studies').append(button)
}

const local = import.meta.extended === false ? null : await import('./mode.js').catch(() => null)
if (local) add('mode', 'Mode Collapse · extended', local.default)
add('slipway', 'Slipway · short', slipway)
if (pieces.has(get.get('piece'))) menu.value = get.get('piece')
if (pieces.has(get.get('bind'))) $('bind').value = get.get('bind')
if (menu.value === 'slipway') $('pace').value = '1'
load(false)
const pair = rows.find((row) => row.name === get.get('hold'))
const column = rows.findIndex((row) => row.name === get.get('against'))
if (papers[name] && pair && column >= 0) {
  setRule('hold', pair.cells[column])
  $('clue').textContent =
    'Held prints from ' +
    pair.name +
    ' against ' +
    rows[column].name +
    '. The selected performance plays them. Choose Evolve to use its own melody.'
} else setRule(rule)
$('play').onclick = () => (playing ? pause() : play())
$('restart').onclick = () => seek(0)
$('seek').oninput = () => seek($('seek').valueAsNumber)
$('mute').onclick = () => {
  player.mute((muted = !muted))
  $('mute').setAttribute('aria-pressed', String(muted))
  $('mute').title = muted ? 'Unmute' : 'Mute'
  $('mute').setAttribute('aria-label', $('mute').title)
}
$('about').onclick = () => document.querySelector('dialog').showModal()
$('expand').onclick = () =>
  document.fullscreenElement ? document.exitFullscreen() : $('stage').requestFullscreen()
$('expand').hidden = !document.fullscreenEnabled
function download(blob, filename) {
  const link = document.createElement('a')
  link.download = filename
  link.href = URL.createObjectURL(blob)
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
$('save').onclick = () => {
  const rules = rule === 'hold' ? held : rule === 'home' ? plan.home : plan.at(time)
  const json = JSON.stringify({
    format: 'stray-signals/drawing/1',
    name,
    rules,
    print:
      name === 'Kaleidoblot'
        ? track.score
          ? solo
          : 'p3'
        : name === 'Flow'
          ? eddies()
            ? 'eddies'
            : solo
          : undefined,
    phrases: phrases() || undefined,
    ...camera.values(),
    live:
      ((name === 'Flow' || name === 'Kaleidoblot') && (!track.score || $('live').checked)) ||
      undefined,
  })
  download(
    new Blob([json], { type: 'application/json' }),
    name + '-' + clock(time).replace(':', '-') + '.json',
  )
}
$('png').onclick = () => {
  view.repaint?.()
  const file = (solo || name) + '-' + clock(time).replace(':', '-') + '.png'
  $('paper')
    .querySelector('canvas')
    .toBlob((blob) => download(blob, file))
}
$('framing').onchange = () => {
  galleryLink()
  display(time)
}
$('live').onchange = openStudy
$('bind').onchange = openStudy
$('evolution').onchange = openStudy
$('audio').onchange = () => openFile($('audio'))
$('json').onchange = () => openFile($('json'))
menu.onchange = () => {
  cancelRead()
  $('pace').value = menu.value === 'slipway' ? '1' : '4'
  load(true)
}
$('pace').onchange = () => {
  track.span = Number($('pace').value)
  openStudy()
}
for (const b of $('rules').children)
  b.onclick = () => {
    if (rule !== b.dataset.rule) setRule(b.dataset.rule)
  }
for (const b of $('routes').children)
  b.onclick = () => {
    route = b.dataset.route
    load(false)
  }
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause()
})
document.addEventListener('keydown', (e) => {
  if (e.code !== 'Space' || e.target !== document.body || e.repeat) return
  e.preventDefault()
  $('play').click()
})
