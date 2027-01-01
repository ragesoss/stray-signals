import { analyseAudio, analyseMicrophone } from './stray-signals-audio.js'
import { mountStudy, studies, studyInfo, placardFor } from './stray-signals.js'
import { palettes, groups, presets } from './redsky/palettes.js'
import { showCode, showOriginal } from './code-links.js'

const $ = (id) => document.getElementById(id)
const audio = $('audio'),
  study = $('study'),
  pattern = $('pattern')
const main = document.querySelector('main')
const figure = document.querySelector('figure')
const logo = mountStudy($('logo'), 'Light & Ink', {
  values: { mark: 's', medium: 'rgb', transparent: true },
})
const gains = { clock: 1 }
let view,
  analysis,
  mic,
  live = false, // The microphone has replaced the file.
  silentSince,
  url,
  pictureFrame,
  tickAt,
  lastTime,
  lastVolume = 0.75

const now = () => (live ? mic.time : audio.currentTime)
function icon(button, symbol, label) {
  button.querySelector('use').setAttribute('href', '#' + symbol + 'Icon')
  button.title = label
  button.setAttribute('aria-label', label)
}
function fill(input) {
  input.style.setProperty('--fill', (100 * input.valueAsNumber) / Number(input.max) + '%')
}
function seconds(t) {
  return Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0')
}
function note(pitch) {
  const midi = Math.round(pitch / 100) + 60
  return (
    ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'][midi % 12] +
    (Math.floor(midi / 12) - 1)
  )
}

// The monitor represents pulses actually sent to the drawing. Keep its
// recent history on the same media timeline, including while paused.
function channel(name, color) {
  const label = name[0].toUpperCase() + name.slice(1)
  const row = document.createElement('div')
  row.className = 'voice'
  row.style.setProperty('--color', color)
  row.innerHTML = `<div class="voiceHead">
    <button aria-pressed="true">${label}</button><output></output>
    <canvas width="260" height="58" aria-hidden="true"></canvas>
  </div>
  <div class="setting"><input type="range" min="0" max="200" value="100" aria-label="${label} sensitivity"><span></span></div>`
  $('voices').append(row)
  const button = row.querySelector('button'),
    slider = row.querySelector('input')
  const history = [],
    c = row.querySelector('canvas').getContext('2d')
  const pitch = row.querySelector('output')
  function update() {
    const on = button.getAttribute('aria-pressed') === 'true'
    gains[name] = on ? slider.valueAsNumber / 100 : 0
    row.classList.toggle('off', !on)
    button.title = (on ? 'Mute ' : 'Enable ') + name + ' gestures'
    row.querySelector('span').textContent = on ? slider.value + '%' : 'Off'
    slider.setAttribute('aria-valuetext', slider.value + ' percent')
    fill(slider)
  }
  function enable(on) {
    button.setAttribute('aria-pressed', on)
    update()
  }
  slider.oninput = () => enable(true)
  button.onclick = () => enable(row.classList.contains('off'))
  function draw(t) {
    while (history.length && history[0].t < t - 3.5) history.shift()
    if ($('signals').hidden || main.classList.contains('inGallery')) return
    const latest = history.at(-1)
    const value = latest && t - latest.t < 0.8 && latest.pitch != null ? note(latest.pitch) : ''
    if (pitch.textContent !== value) pitch.textContent = value
    c.clearRect(0, 0, 260, 58)
    c.fillStyle = '#45474b'
    for (let x = 0; x < 260; x += 7) c.fillRect(x, 28, 3, 2)
    c.fillStyle = color
    for (const hit of history) {
      const age = Math.max(0, t - hit.t)
      const height = 4 + 24 * hit.amount
      c.globalAlpha = Math.max(0, 1 - age / 3.5)
      c.fillRect(254 - age * 72, 29 - height, 4, height * 2)
    }
    c.globalAlpha = 1
  }
  update()
  draw(0)
  return {
    name,
    history,
    draw,
    reset() {
      slider.value = 100
      enable(true)
    },
    listen(active) {
      slider.disabled = button.disabled = !active
      row.classList.toggle('unsupported', !active)
      if (!active) history.length = 0
    },
  }
}
const voices = [
  channel('bass', '#ff937b'),
  channel('melody', '#f7c571'),
  channel('chord', '#a89af5'),
  channel('pluck', '#6ed6bd'),
  channel('drum', '#74b9eb'),
]
function enableClock(on) {
  gains.clock = Number(on)
  $('clock').setAttribute('aria-pressed', on)
  $('clockRow').classList.toggle('off', !on)
  if (!on) $('tick').classList.remove('on')
}
$('clock').onclick = () => enableClock(!gains.clock)
$('reset').onclick = () => {
  for (const voice of voices) voice.reset()
  enableClock(true)
}
function monitor(time, pulses, bpm) {
  const inputs = studyInfo(study.value).inputs
  for (const p of pulses) {
    if (!inputs.includes(p.name)) continue
    if (p.name === 'clock') tickAt = p.t
    else voices.find((v) => v.name === p.name).history.push(p)
  }
  for (const voice of voices) voice.draw(time)
  $('tick').classList.toggle('on', !!gains.clock && time - tickAt < 0.12)
  const text = bpm ? bpm + ' BPM' : '— BPM'
  if ($('tempo').textContent !== text) $('tempo').textContent = text
}

function caption() {
  if (study.value === scrollTitle) {
    const active = Number(view?.canvas.dataset.scrollInk ?? held)
    Array.from($('swatches').children).forEach((button, i) => {
      const on = String(active === i)
      if (button.getAttribute('aria-pressed') !== on) button.setAttribute('aria-pressed', on)
    })
    return
  }
  const layers = view?.blend ?? []
  const label =
    layers.length > 1
      ? layers
          .map(({ pattern, weight }) => pattern + ' ' + Math.round(100 * weight) + '%')
          .join(' · ')
      : (view?.canvas.dataset.pattern ?? study.value)
  if ($('current').textContent !== label) $('current').textContent = label
}
const labels = new MutationObserver(caption)
function artError(error) {
  console.error(error)
  $('artError').textContent = import.meta.prints
    ? 'This drawing could not start. Choose another work in the gallery.'
    : 'This drawing could not start. Check the local server or try the standalone player.'
  $('artError').hidden = false
}
const inkControls = ['mark', 'palette', 'medium', 'tonic']
const inkLabels = {
  triad: 'Triad',
  complement: 'Split complement',
  quarter: 'Quarter turns',
  split: 'Split accents',
  fifths: 'Analogous',
  tonal: 'Tonal',
}
const wells = Array.from($('custom').querySelectorAll('input'))
for (const name of studyInfo('Light & Ink').palettes)
  $('palette').add(new Option(inkLabels[name], name))
$('palette').add(new Option('Custom', 'custom'))
'C D♭ D E♭ E F F♯ G A♭ A B♭ B'.split(' ').forEach((name, i) => $('tonic').add(new Option(name, i)))
$('tonic').value = '9'
function inkSelection(query) {
  for (const key of inkControls) {
    const value = query.get(key)
    if (Array.from($(key).options).some((o) => o.value === value)) $(key).value = value
  }
  const colours = query.get('colours')?.split(',')
  if (colours?.length === 3 && colours.every((v) => /^[a-f0-9]{6}$/i.test(v)))
    wells.forEach((input, i) => (input.value = '#' + colours[i]))
}
function updateInks() {
  $('picture').classList.toggle('soloM', $('mark').value === 'm')
  $('custom').hidden = $('palette').value !== 'custom'
  $('copyInks').textContent = 'Copy API settings'
  $('inkCode').hidden = true
}
$('copyInks').onclick = async () => {
  const code = JSON.stringify({ values: values() })
  try {
    await navigator.clipboard.writeText(code)
    $('copyInks').textContent = 'Copied'
  } catch {
    $('inkCode').value = code
    $('inkCode').hidden = false
    $('inkCode').select()
  }
}
$('inks').oninput = () => {
  updateInks()
  select(study.value)
  view?.frame(now(), [], values())
}
// The palette on the paper follows the painter's last completed frame.
// Tapping one of the four palettes only changes the incoming brush.
const scrollTitle = 'The painted scroll'
const colorBy = $('colorBy')
let scrollKeys = presets.mixed,
  scrollSeed = '2018',
  held = 0
const scrollChoices = Array.from({ length: 4 }, (_, i) => {
  const select = document.createElement('select')
  select.setAttribute('aria-label', 'Palette ' + (i + 1))
  for (const [name, keys] of Object.entries(groups)) {
    const group = document.createElement('optgroup')
    group.label = name
    for (const key of keys) group.append(new Option(palettes[key].name, key))
    select.append(group)
  }
  select.onchange = () => {
    $('scrollSet').value = 'custom'
  }
  $('scrollColors').append(select)
  return select
})
function deck(keys) {
  scrollChoices.forEach((select, i) => {
    select.value = keys[i]
  })
  $('scrollSet').value =
    Object.keys(presets).find((k) => presets[k].join() === keys.join()) ?? 'custom'
}
function updateScroll() {
  select(scrollTitle)
  // The media element can stop a few milliseconds past the last picture.
  // Changing a setting while paused must leave that exact column in place.
  view?.frame(lastTime ?? now(), [], values())
}
function swatches() {
  $('swatches').replaceChildren(
    ...scrollKeys.map((key, i) => {
      const button = document.createElement('button')
      const { name, hex, collection } = palettes[key]
      button.textContent = name
      button.title = 'Hold ' + name + ' · ' + collection
      const strip = document.createElement('span')
      for (const c of hex) {
        const chip = document.createElement('i')
        chip.style.backgroundColor = c
        strip.append(chip)
      }
      button.append(strip)
      button.onclick = () => {
        held = i
        colorBy.value = 'hold'
        updateScroll()
      }
      return button
    }),
  )
  $('scrollSeed').value = scrollSeed
  deck(scrollKeys)
  $('newScroll').querySelector('summary').textContent = 'New scroll · Seed ' + scrollSeed
  caption()
}
function scrollSelection(query) {
  const seed = query.get('seed')
  scrollSeed = /^\d{1,9}$/.test(seed) ? seed : '2018'
  const keys = query.get('inks')?.split(',')
  scrollKeys =
    keys?.length === 4 && keys.every((key) => Object.hasOwn(palettes, key)) ? keys : presets.mixed
  const mode = query.get('colorBy')
  held = /^[0-3]$/.test(mode) ? Number(mode) : 0
  colorBy.value = /^[0-3]$/.test(mode) ? 'hold' : mode === 'chord' ? 'chord' : 'phrase'
  const speed = query.get('speed')
  $('scrollSpeed').value = ['0', '0.5', '1', '1.5'].includes(speed) ? speed : '1'
}
$('scrollSet').onchange = () => {
  const set = presets[$('scrollSet').value]
  if (set) deck(set)
}
$('scrollForm').onsubmit = (e) => {
  e.preventDefault()
  scrollKeys = scrollChoices.map((s) => s.value)
  scrollSeed = $('scrollSeed').value
  $('newScroll').open = false
  swatches()
  updateScroll()
}
colorBy.onchange = () => {
  if (colorBy.value === 'hold') held = Number(view?.canvas.dataset.scrollInk ?? 0)
  updateScroll()
}
$('scrollSpeed').onchange = updateScroll

function values() {
  if (study.value === scrollTitle)
    return {
      scrollPalettes: scrollKeys,
      seed: scrollSeed,
      drift: Number($('scrollSpeed').value),
      colorBy: colorBy.value === 'hold' ? held : colorBy.value,
    }
  if (study.value === 'Light & Ink')
    return {
      mark: $('mark').value,
      medium: $('medium').value,
      tonic: Number($('tonic').value),
      palette: $('custom').hidden ? $('palette').value : wells.map((input) => input.value),
    }
  return { pattern: pattern.value || undefined }
}
function choose(print) {
  labels.disconnect()
  view?.dispose()
  view = undefined
  $('artError').hidden = true
  const info = studyInfo(study.value)
  document.title = info.name + ' · Stray Signals'
  $('studyName').textContent = info.name
  $('scrollTools').hidden = info.name !== scrollTitle
  if (info.name === scrollTitle) {
    $('scrollSpeed').parentElement.hidden = matchMedia('(prefers-reduced-motion: reduce)').matches
    swatches()
  }
  $('inks').hidden = !info.marks
  if (info.marks) updateInks()
  else $('picture').classList.remove('soloM')
  $('now').hidden = !info.patterns
  $('stage').setAttribute('aria-label', info.name)
  $('choice').hidden = !info.patterns
  pattern.replaceChildren(new Option('Cycle', ''))
  for (const name of info.patterns ?? []) pattern.add(new Option(name, name))
  if (info.patterns?.includes(print)) pattern.value = print
  placard()
  $('info').scrollTop = 0
  $('patternName').textContent = pattern.value || 'Cycle'
  for (const v of voices) {
    v.listen(info.inputs.includes(v.name))
    v.draw(now())
  }
  $('clock').disabled = !info.inputs.includes('clock')
  $('clockRow').classList.toggle('unsupported', $('clock').disabled)
  try {
    figure.style.setProperty('--ratio', 1.5)
    view = mountStudy($('stage'), info.name, {
      quality: 'playback',
      values: values(),
      onError: artError,
    })
    figure.style.setProperty(
      '--ratio',
      info.marks ? 1.5 : view.canvas.width / view.canvas.height || 1,
    )
    labels.observe(view.canvas, {
      attributes: true,
      attributeFilter: ['data-pattern', 'data-scroll-ink'],
    })
    if (url || live) view.frame(info.name === scrollTitle ? lastTime ?? now() : now(), [], values())
  } catch (error) {
    artError(error)
  }
  caption()
}
const tiles = new Map()
let scrollPosition = 0

// Keep the gallery still and cheap. These are frames of the actual studies,
// so browsing the collection doesn't start dozens of renderers.
function gallery() {
  const featured = [
    'Harmonium',
    scrollTitle,
    'Flow',
    'SF12',
    'Overtone',
    'Entropy',
    'Pale Circles',
    'Awaking',
    'Aestus Lagoon',
    'Substrate',
    'Licium Waves',
    'Kaleidoblot',
    'Rugae',
    'Soundings',
    'Reflections',
    'Light & Ink',
    'Autumn leaves composite',
    'Orb2',
  ]
  for (const name of new Set([...featured, ...studies])) {
    const { placard, patterns } = studyInfo(name)
    const tile = $('tile').content.firstElementChild.cloneNode(true)
    const file = name.toLowerCase().replaceAll('&', 'and').replaceAll(' ', '-') + '.webp'
    tile.href = '#' + new URLSearchParams({ study: name })
    tile.querySelector('img').src = import.meta.prints?.[file] ?? './audio-prints/' + file
    tile.querySelector('strong').textContent = name
    tile.querySelector('small').textContent = placard.artist
    const count = tile.querySelector('.count')
    if (patterns) {
      count.append(patterns.length)
      count.title = patterns.length + ' patterns'
      count.setAttribute('aria-label', count.title)
    } else count.remove()
    tile.dataset.kind = patterns ? 'collection' : 'single'
    tile.onclick = () => {
      scrollPosition = window.scrollY
    }
    tiles.set(name, tile)
    $('prints').append(tile)
    study.add(new Option(name, name))
  }
  const filters = document.querySelectorAll('[data-filter]')
  for (const button of filters)
    button.onclick = () => {
      for (const b of filters) b.setAttribute('aria-pressed', b === button)
      const kind = button.dataset.filter
      for (const tile of tiles.values()) tile.hidden = kind !== 'all' && kind !== tile.dataset.kind
    }

  // A small family of phase-shifted curves for the file chooser.
  const wave = $('wave'),
    c = wave.getContext('2d')
  const gradient = c.createLinearGradient(0, 0, wave.width, 0)
  for (const [at, color] of [
    [0, '#ffae6a00'],
    [0.28, '#ffc46985'],
    [0.57, '#ff9565'],
    [0.82, '#ef7c69'],
    [1, '#dc708e'],
  ])
    gradient.addColorStop(at, color)
  c.strokeStyle = gradient
  c.lineWidth = 1.5
  for (let i = 0; i < 36; i++) {
    c.beginPath()
    const k = i / 35
    for (let x = 0; x <= wave.width; x += 2) {
      const t = x / wave.width
      const y =
        Math.sin(t * 13 - k * 3.6) * (0.8 + 0.3 * Math.cos(15 * t + 2.4 * k)) +
        0.62 * Math.sin(24 * t + 1.2 * k)
      c.lineTo(x, wave.height / 2 + (34 + 78 * t) * y + (k - 0.5) * 46)
    }
    c.stroke()
  }
}

function route() {
  const query = new URLSearchParams(location.hash ? location.hash.slice(1) : location.search)
  const info = studyInfo(query.get('study'))
  main.classList.toggle('inGallery', !info)
  if (info) {
    study.value = info.name
    if (info.marks) inkSelection(query)
    if (info.name === scrollTitle) scrollSelection(query)
    choose(query.get('pattern'))
    window.scrollTo(0, 0)
    $('back').focus({ preventScroll: true })
  } else {
    labels.disconnect()
    view?.dispose()
    view = undefined
    document.title = 'Stray Signals · Generative art for your music'
    const previous = tiles.get(study.value)
    if (previous?.hidden) document.querySelector('[data-filter="all"]').click()
    window.scrollTo(0, scrollPosition)
    if (location.hash) previous?.focus({ preventScroll: true })
  }
}
function select(name, print) {
  const params = new URLSearchParams({ study: name })
  if (print) params.set('pattern', print)
  if (name === scrollTitle) {
    const v = values()
    if (v.seed !== '2018') params.set('seed', v.seed)
    if (v.scrollPalettes.join() !== presets.mixed.join())
      params.set('inks', v.scrollPalettes.join())
    if (v.colorBy !== 'phrase') params.set('colorBy', v.colorBy)
    if (v.drift !== 1) params.set('speed', v.drift)
  }
  if (name === 'Light & Ink') {
    for (const key of inkControls) params.set(key, $(key).value)
    if (!$('custom').hidden)
      params.set('colours', wells.map((input) => input.value.slice(1)).join(','))
  }
  history.replaceState(null, '', '#' + params)
}
study.onchange = () => {
  select(study.value)
  choose()
}
function step(delta) {
  study.selectedIndex = (study.selectedIndex + delta + study.length) % study.length
  study.onchange()
}
$('prev').onclick = () => step(-1)
$('next').onclick = () => step(1)
pattern.onchange = () => {
  select(study.value, pattern.value)
  $('patternName').textContent = pattern.value || 'Cycle'
  view?.frame(now(), [], values())
  caption()
  placard()
}

function placard() {
  const info = studyInfo(study.value)
  // Cycle keeps the collection text steady while the live label shows the blend.
  const card = placardFor(info.name, pattern.value || undefined)
  $('work').textContent = card.title
  $('artist').textContent = info.credit.text + '\u00a0↗'
  $('artist').href = info.credit.href
  $('description').textContent = card.description
  $('response').textContent = card.response
  $('date').hidden = !card.date
  if (card.date) {
    $('date').textContent =
      (card.date.kind === 'source' ? 'Source' : 'Artwork') + ' · ' + card.date.value + ' ↗'
    $('date').href = card.date.href
  }
  showOriginal($('original'), card, info.credit, 'Original')
  showCode($('adaptation'), card.code.adaptation, 'Stray Signals')
}
function tab(mix) {
  $('about').setAttribute('aria-pressed', !mix)
  $('mix').setAttribute('aria-pressed', mix)
  $('placard').hidden = mix
  $('signals').hidden = !mix
  if (mix) for (const v of voices) v.draw(now())
  $('info').scrollTop = 0
}
$('about').onclick = () => tab(false)
$('mix').onclick = () => tab(true)
$('panel').onclick = () => {
  const hide = main.classList.toggle('wide')
  $('panel').setAttribute('aria-expanded', !hide)
}
$('help').onclick = () => $('details').showModal()
$('details').onclick = (e) => {
  if (e.target === $('details')) $('details').close()
}

const picture = $('picture')
let fade
function showButton() {
  picture.classList.remove('quiet')
  clearTimeout(fade)
  if (picture.classList.contains('full'))
    fade = setTimeout(() => picture.classList.add('quiet'), 1500)
}
function full(active) {
  picture.classList.toggle('full', active)
  icon($('expand'), active ? 'collapse' : 'expand', active ? 'Exit full screen' : 'Full screen')
  showButton()
}
picture.onpointermove = picture.onpointerdown = showButton
$('expand').onclick = async () => {
  if (document.fullscreenElement) return document.exitFullscreen()
  if (picture.classList.contains('full')) return full(false)
  if (document.fullscreenEnabled) {
    try {
      await picture.requestFullscreen()
      return
    } catch {
      /* Embedded browsers may only allow the viewport view. */
    }
  }
  full(true)
}
document.onfullscreenchange = () => full(!!document.fullscreenElement)

function position(t) {
  $('elapsed').textContent = seconds(t)
  $('seek').value = t
  $('seek').setAttribute('aria-valuetext', seconds(t))
  fill($('seek'))
}
function rewind() {
  lastTime = tickAt = undefined
  analysis?.reset()
  mic?.reset()
  logo.frame(null)
  view?.frame(null)
  for (const voice of voices) voice.history.length = 0
  monitor(0, [])
}
function draw() {
  if (live ? !mic.active : audio.paused || !analysis) return
  if (live || (!audio.seeking && audio.readyState >= 2)) {
    if (now() < lastTime) rewind()
    const { time, pulses, bpm, level } = (live ? mic : analysis).read(gains)
    if (time !== lastTime) {
      logo.frame(time, pulses)
      view?.frame(time, pulses, values())
      if (view) {
        caption()
        monitor(time, pulses, bpm)
      }
      position(time)
      if (live) meter(time, level)
      lastTime = time
    }
  }
  pictureFrame = requestAnimationFrame(draw)
}
function volume() {
  const v = $('volume').valueAsNumber / 100
  if (v) lastVolume = v
  analysis?.setVolume(v)
  icon($('mute'), v ? 'sound' : 'mute', v ? 'Mute audio' : 'Unmute audio')
  fill($('volume'))
}
$('volume').oninput = volume
$('mute').onclick = () => {
  $('volume').value = $('volume').valueAsNumber ? 0 : lastVolume * 100
  volume()
}
$('loop').onclick = () => {
  audio.loop = !audio.loop
  $('loop').setAttribute('aria-pressed', audio.loop)
}
function message(text = '') {
  $('message').hidden = !text
  $('message').textContent = text
}
function chosen(name) {
  $('filename').textContent = $('filename').title = name
  $('drop').hidden = true
  $('gallery-title').textContent = 'Choose a visualization'
  $('transport').hidden = false
  $('transport').classList.toggle('live', live)
}

// The level confirms that sound is arriving even when nothing is detected.
function meter(time, level) {
  $('level').style.setProperty('--fill', 100 * level + '%')
  if (level) {
    if (silentSince === null) message()
    silentSince = undefined
  } else if (silentSince !== null) {
    silentSince ??= time
    if (time - silentSince > 3) {
      message('No sound is arriving. Check that the microphone is on and selected in your browser.')
      silentSince = null // Already reported.
    }
  }
}
function micPaused(text = '') {
  cancelAnimationFrame(pictureFrame)
  $('play').disabled = false
  icon($('play'), 'play', 'Start listening')
  $('status').textContent = 'Microphone off'
  $('level').style.setProperty('--fill', '0%')
  $('tick').classList.remove('on')
  silentSince = undefined
  message(text)
}
const micErrors = {
  NotAllowedError: 'The microphone is blocked. Allow it for this page in your browser, then try again.',
  NotFoundError: 'No microphone was found. Connect one and try again.',
  NotReadableError: 'The microphone could not be opened. Another app may be using it.',
}
async function listen() {
  message()
  try {
    if (!navigator.mediaDevices?.getUserMedia) {
      message('This page cannot use a microphone. Open it over HTTPS or from localhost.')
      return
    }
    mic ??= analyseMicrophone(() => micPaused('The microphone was disconnected.'))
    // A file keeps playing until permission is granted.
    const name = await mic.start()
    if (!name) return
    if (!live) {
      live = true
      audio.pause()
      audio.removeAttribute('src')
      audio.load()
      if (url) URL.revokeObjectURL(url)
      url = undefined
      rewind()
    }
    chosen(name)
    $('duration').textContent = 'Live'
    $('play').disabled = false
    icon($('play'), 'pause', 'Stop listening')
    $('status').textContent = 'Listening to the microphone'
    cancelAnimationFrame(pictureFrame)
    draw()
  } catch (error) {
    console.error(error)
    mic?.stop()
    const text = micErrors[error.name] ?? 'The microphone could not start. Try another input.'
    if (live) micPaused(text)
    else message(text)
  }
}
$('microphone').onclick = (e) => {
  e.stopPropagation()
  listen()
}
$('live').onclick = listen

function open(file) {
  if (!file) return
  if (
    file.type &&
    !/^(audio\/|video\/|application\/ogg)/.test(file.type) &&
    !/\.(mp3|flac|aac|wav|oga|ogg|m4a|opus|webm|aiff?)$/i.test(file.name)
  ) {
    message('Choose an audio file that your browser can play.')
    return
  }
  audio.pause()
  mic?.stop()
  live = false
  silentSince = undefined
  cancelAnimationFrame(pictureFrame)
  icon($('play'), 'play', 'Play')
  rewind()
  if (url) URL.revokeObjectURL(url)
  url = URL.createObjectURL(file)
  chosen(file.name)
  $('play').disabled = $('seek').disabled = true
  $('status').textContent = 'Loading audio…'
  $('duration').textContent = '—'
  message()
  position(0)
  audio.src = url
  audio.load()
}
$('file').onchange = () => {
  open($('file').files[0])
  $('file').value = ''
}
$('drop').onclick = $('replace').onclick = () => $('file').click()
document.ondragover = (e) => {
  if (!e.dataTransfer.types.includes('Files')) return
  e.preventDefault()
  $('target').hidden = false
}
document.ondragleave = (e) => {
  if (!e.relatedTarget) $('target').hidden = true
}
document.ondrop = (e) => {
  e.preventDefault()
  $('target').hidden = true
  open(e.dataTransfer.files[0])
}
audio.onloadedmetadata = () => {
  $('play').disabled = false
  $('status').textContent = 'Ready to play'
}
audio.ondurationchange = () => {
  const d = audio.duration
  $('seek').disabled = !Number.isFinite(d)
  if (Number.isFinite(d)) {
    $('duration').textContent = seconds(d)
    $('seek').max = d
  }
}
audio.onerror = () => {
  if (!audio.error) return
  audio.pause()
  $('drop').hidden = false
  $('gallery-title').textContent = 'Visualizations'
  $('transport').hidden = true
  $('status').textContent = 'Waiting for audio'
  message('This file could not be played. Try a different recording or format.')
  URL.revokeObjectURL(url)
  url = undefined
}
$('play').onclick = async () => {
  if (live) {
    if (!mic.active) return listen()
    mic.stop()
    return micPaused()
  }
  if (!audio.paused) return audio.pause()
  if (audio.ended) audio.currentTime = 0
  message()
  try {
    analysis ??= analyseAudio(audio)
    volume()
    await Promise.all([analysis.resume(), audio.play()])
  } catch (error) {
    if (error.name !== 'AbortError') {
      audio.pause()
      message('Playback could not start. Check audio permissions or choose another file.')
    }
  }
}
audio.onplaying = () => {
  icon($('play'), 'pause', 'Pause')
  $('status').textContent = 'Listening'
  cancelAnimationFrame(pictureFrame)
  draw()
}
audio.onpause = () => {
  if (live) return
  cancelAnimationFrame(pictureFrame)
  icon($('play'), 'play', 'Play')
  $('status').textContent = audio.ended ? 'Track ended' : 'Paused'
  $('tick').classList.remove('on')
  position(audio.currentTime)
}
$('seek').oninput = () => {
  audio.currentTime = $('seek').valueAsNumber
  position(audio.currentTime)
}
audio.onseeking = rewind
audio.onseeked = () => {
  position(audio.currentTime)
  if (audio.paused) view?.frame(audio.currentTime, [], values())
}
document.onkeydown = (e) => {
  if (e.key === 'Escape' && !document.fullscreenElement) full(false)

  if (
    e.code === 'Space' &&
    !$('details').open &&
    (url || live) &&
    !e.repeat &&
    !e.target.closest('button,input,textarea,select,summary')
  ) {
    e.preventDefault()
    $('play').click()
  }
}
window.addEventListener('pagehide', (e) => {
  if (e.persisted) {
    mic?.stop()
    if (live) micPaused()
    return
  }
  logo.dispose()
  view?.dispose()
  analysis?.dispose()
  mic?.dispose()
  if (url) URL.revokeObjectURL(url)
})
volume()
gallery()
window.addEventListener('hashchange', route)
route()
