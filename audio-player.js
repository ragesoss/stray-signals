import { analyseAudio } from './stray-signals-audio.js'
import { mountStudy, studies, studyInfo, placardFor } from './stray-signals.js'
import { showCode, showOriginal } from './code-links.js'

const $ = (id) => document.getElementById(id)
const audio = $('audio'),
  study = $('study'),
  pattern = $('pattern')
const gains = { clock: 1 }
let view,
  analysis,
  url,
  pictureFrame,
  tickAt,
  lastTime,
  lastVolume = 0.75
const query = new URLSearchParams(location.search)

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
function artError() {
  $('artError').textContent =
    'This drawing could not start. Try another study or check WebGL 2 support.'
  $('artError').hidden = false
}
function values() {
  return { pattern: pattern.value || undefined }
}
function choose(first = false) {
  labels.disconnect()
  view?.dispose()
  view = undefined
  $('artError').hidden = true
  const info = studyInfo(study.value)
  $('studyName').textContent = info.name
  $('byline').textContent = info.credit.text
  $('choice').hidden = !info.patterns
  pattern.replaceChildren(new Option('Cycle', ''))
  for (const name of info.patterns ?? []) pattern.add(new Option(name, name))
  if (first && info.patterns?.includes(query.get('pattern'))) pattern.value = query.get('pattern')
  $('patternName').textContent = pattern.value || 'Cycle'
  for (const v of voices) {
    v.listen(info.inputs.includes(v.name))
    v.draw(audio.currentTime)
  }
  $('clock').disabled = !info.inputs.includes('clock')
  $('clockRow').classList.toggle('unsupported', $('clock').disabled)
  try {
    $('picture').style.removeProperty('--ratio')
    view = mountStudy($('stage'), info.name, {
      quality: 'playback',
      values: values(),
      onError: artError,
    })
    if (view.canvas.height)
      $('picture').style.setProperty('--ratio', view.canvas.width / view.canvas.height)
    labels.observe(view.canvas, { attributes: true, attributeFilter: ['data-pattern'] })
    if (url) view.frame(audio.currentTime, [], values())
  } catch {
    artError()
  }
  caption()
}
for (const name of studies) study.add(new Option(name, name))
study.value = studyInfo(query.get('study'))?.name ?? 'Flow'
study.onchange = () => choose()
function step(delta) {
  study.selectedIndex = (study.selectedIndex + delta + studies.length) % studies.length
  choose()
}
$('prev').onclick = () => step(-1)
$('next').onclick = () => step(1)
pattern.onchange = () => {
  $('patternName').textContent = pattern.value || 'Cycle'
  view?.frame(audio.currentTime, [], values())
  caption()
}

$('about').onclick = () => {
  const info = studyInfo(study.value)
  const card = placardFor(info.name, view?.canvas.dataset.pattern) ?? info.placard
  $('work').textContent = card.title
  $('artist').textContent = info.credit.text + ' ↗'
  $('artist').href = info.credit.href
  $('description').textContent = card.description
  $('response').textContent = card.response
  showOriginal($('original'), card, info.credit, 'Original')
  showCode($('adaptation'), card.code.adaptation, 'Stray Signals')
  $('instructions').hidden = true
  $('placard').hidden = false
  $('details').showModal()
}
$('help').onclick = () => {
  $('instructions').hidden = false
  $('placard').hidden = true
  $('details').showModal()
}
$('details').onclick = (e) => {
  if (e.target === $('details')) $('details').close()
}
$('expand').hidden = !document.fullscreenEnabled
$('expand').onclick = () =>
  document.fullscreenElement ? document.exitFullscreen() : $('picture').requestFullscreen()
document.onfullscreenchange = () =>
  document.fullscreenElement
    ? icon($('expand'), 'collapse', 'Exit full screen')
    : icon($('expand'), 'expand', 'Full screen')

function position(t) {
  $('elapsed').textContent = seconds(t)
  $('seek').value = t
  $('seek').setAttribute('aria-valuetext', seconds(t))
  fill($('seek'))
}
function rewind() {
  lastTime = tickAt = undefined
  analysis?.reset()
  view?.frame(null)
  for (const voice of voices) voice.history.length = 0
  monitor(0, [])
}
function draw() {
  if (audio.paused || !analysis) return
  if (!audio.seeking && audio.readyState >= 2) {
    if (audio.currentTime < lastTime) rewind()
    const { time, pulses, bpm } = analysis.read(gains)
    if (time !== lastTime) {
      view?.frame(time, pulses, values())
      caption()
      monitor(time, pulses, bpm)
      position(time)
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
  cancelAnimationFrame(pictureFrame)
  icon($('play'), 'play', 'Play')
  rewind()
  if (url) URL.revokeObjectURL(url)
  url = URL.createObjectURL(file)
  $('filename').textContent = $('filename').title = file.name
  $('play').disabled = $('seek').disabled = true
  $('status').textContent = 'Loading audio…'
  $('duration').textContent = '—'
  $('drop').hidden = true
  $('transport').hidden = false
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
  $('transport').hidden = true
  $('status').textContent = 'Waiting for audio'
  message('This file could not be played. Try a different recording or format.')
  URL.revokeObjectURL(url)
  url = undefined
}
$('play').onclick = async () => {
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
  if (
    e.code === 'Space' &&
    !$('details').open &&
    url &&
    !e.repeat &&
    !e.target.closest('button,input,select,a')
  ) {
    e.preventDefault()
    $('play').click()
  }
}
window.addEventListener('pagehide', (e) => {
  if (e.persisted) return
  view?.dispose()
  analysis?.dispose()
  if (url) URL.revokeObjectURL(url)
})
volume()
choose(true)
