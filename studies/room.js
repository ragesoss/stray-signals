import { atlas } from './atlas.js'
import { playThreads } from './waves.js'
import { playPrint } from './keys.js'
import { voiceInks } from './pale-circles/index.js'
import { sets } from './catalogue.js'
import { mountStudy, studies as allStudies, studyInfo } from './index.js'
import { score, length } from './score.js'
import { parts } from '../voices.js'

const $ = (selector, parent = document) => parent.querySelector(selector)
const works = $('#works')
const params = new URLSearchParams(location.search)
if (!params.has('study') && !params.has('pattern') && document.body.dataset.pattern)
  params.set('pattern', document.body.dataset.pattern)
// The focused Gȧrt programme puts all six drawings one tap apart.
const programme =
  params.has('gart') || document.body.hasAttribute('data-gart') ? sets.get('Gȧrt') : null
const studies = programme ? programme.map((p) => p.name) : allStudies
if (programme) {
  $('.edition').textContent = 'Gȧrt · Igor Spasić'
  $('nav').classList.add('prints')
  $('nav').setAttribute('aria-label', 'Gȧrt prints')
}
const panes = []
const tabs = new Map()
const voices = new Map()
const bpm = $('#bpm')
const play = $('#play')
const solo = $('#solo')
let manual = false
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
let next = score(),
  playing = !reduced,
  last,
  time = 0,
  animation
const playable = ({ credit, photos }) => credit.collection === 'Gȧrt' || Boolean(photos)
const pad = (n) => String(n).padStart(2, '0')

function updateAddress() {
  const url = new URL(location.href)
  url.searchParams.delete('grid')
  for (const [i, key] of ['study', 'compare'].entries()) {
    const pane = panes[i]
    const { from, to, mix } = pane?.selection() ?? {}
    const keys = i ? ['other', 'otherTo', 'otherMix'] : ['pattern', 'to', 'mix']
    for (const [index, value] of [pane?.info.name, from, to, mix].entries()) {
      const field = index ? keys[index - 1] : key
      if (value != null && value !== '') url.searchParams.set(field, value)
      else url.searchParams.delete(field)
    }
  }
  for (const [i, key] of ['tune', 'otherTune'].entries()) {
    const set = Object.entries(panes[i]?.tuning() ?? {})
    if (set.length) url.searchParams.set(key, set.map(([k, v]) => k + '-' + +v.toFixed(2)).join('_'))
    else url.searchParams.delete(key)
  }
  try {
    history.replaceState(null, '', url)
  } catch {
    /* Some file viewers disallow this. */
  }
  const selected = programme ? panes[0].info.name : panes[0].info.credit.collection
  const coloured = panes.some((p) => p.info.name === 'Pale Circles')
  for (const [key, { button }] of voices)
    button.style.setProperty('--voice', coloured ? voiceInks[key] : '')
  for (const [group, tab] of tabs) {
    const active = group === selected
    if (active && tab.getAttribute('aria-current') !== 'true') {
      const nav = tab.parentElement
      nav.scrollLeft = tab.offsetLeft - nav.offsetLeft - (nav.clientWidth - tab.offsetWidth) / 2
    }
    tab.setAttribute('aria-current', active)
  }
  $('#compare').setAttribute('aria-pressed', panes.length === 2)
  $('#compare').hidden = studies.length < 2
  works.classList.toggle('pair', panes.length === 2)
  const keyboard = $('#works:not(.pair) .keyboard:not([hidden])')
  const settings = keyboard?.closest('.notes').querySelector('.settings')
  if (settings) settings.append(solo)
  else if (solo.parentElement !== $('.parts')) $('.parts').prepend(solo)
  solo.hidden = !panes.some((p) => p.info.directions || playable(p.info))
  if (solo.hidden) setManual(false)
  document.title = panes.map((p) => p.info.name).join(' + ') + ' · Stray Signals'
}

function pane() {
  const root = $('#work').content.firstElementChild.cloneNode(true)
  works.append(root)
  const find = (s) => $(s, root)
  const picker = find('h2 select')
  const pattern = find('.from')
  const to = find('.to')
  const mix = find('.amount input')
  let observer
  const drift = find('.drift input')
  const sheet = find('.sheet')
  const state = { choose, step, draw, dispose, selection, tuning: () => tune }
  const keys = panes.length ? ['other', 'otherTo', 'otherMix'] : ['pattern', 'to', 'mix']
  const tuneKey = panes.length ? 'otherTune' : 'tune'
  let tune = {}
  panes.push(state)
  for (const [group, list] of sets) {
    if (programme && list !== programme) continue
    const section = document.createElement('optgroup')
    section.label = group
    for (const { name } of list) section.append(new Option(name, name))
    picker.append(section)
  }
  picker.oninput = () => choose(picker.value)
  find('.prev').onclick = () => step(-1)
  find('.next').onclick = () => step(1)
  function selection() {
    if (!pattern.value) return {}
    if (!to.value || to.value === pattern.value) return { from: pattern.value }
    return { from: pattern.value, to: to.value, mix: mix.valueAsNumber / 100 }
  }
  function controls() {
    const choice = selection()
    find('.blend').hidden = !choice.from
    find('.amount').hidden = !choice.to
    find('.amount output').value = mix.value + '%'
    showTuning()
    updateAddress()
  }
  // Each slider shows what the pattern does until it is moved.
  function showTuning() {
    const { dial, knobs, presets } = state.info.tuning ?? {}
    if (!dial) return
    const { from = state.view.canvas.dataset.pattern, to = from, mix = 0 } = selection()
    find('.dial input').value = tune[dial.key] ?? dial.initial
    for (const row of find('.knobs').children) {
      const key = row.dataset.key
      const [a, b] = [presets[from]?.[key] ?? 0, presets[to]?.[key] ?? 0]
      const value = tune[key] ?? a + (b - a) * mix
      row.classList.toggle('own', key in tune)
      row.querySelector('input').value = value
      row.querySelector('output').value = value.toFixed(2)
    }
    find('.tuning button').disabled = !Object.keys(knobs).some((k) => k in tune)
  }
  function buildTuning(initial) {
    const { tuning } = state.info
    tune = {}
    find('.tuning').hidden = !tuning
    if (!tuning) return
    const { dial, knobs } = tuning
    const set = (key) => (event) => {
      tune[key] = event.target.valueAsNumber
      showTuning()
      updateAddress()
      draw()
    }
    if (initial)
      for (const [key, value] of (params.get(tuneKey) ?? '').split('_').map((s) => s.split('-')))
        if ((key === dial.key || Object.hasOwn(knobs, key)) && value && Number.isFinite(+value))
          tune[key] = Math.min(knobs[key]?.max ?? 1, +value)
    const [low, high] = root.querySelectorAll('.dial span')
    low.textContent = dial.from
    high.textContent = dial.to
    find('.dial input').oninput = set(dial.key)
    find('.dial input').setAttribute('aria-label', dial.from + ' to ' + dial.to)
    find('.tuning details').open = Object.keys(knobs).some((k) => k in tune)
    find('.knobs').replaceChildren(
      ...Object.entries(knobs).map(([key, { label, max, about }]) => {
        const row = document.createElement('label')
        const input = Object.assign(document.createElement('input'), { type: 'range', min: 0, max, step: 0.05 })
        row.dataset.key = key
        row.title = about
        input.oninput = set(key)
        row.append(label, input, document.createElement('output'))
        return row
      }),
    )
    find('.tuning button').onclick = () => {
      for (const key in knobs) delete tune[key]
      showTuning()
      updateAddress()
      draw()
    }
  }
  pattern.oninput =
    to.oninput =
    mix.oninput =
      () => {
        controls()
        draw()
      }
  drift.oninput = () => {
    find('.drift output').value = drift.valueAsNumber.toFixed(2)
    draw()
  }
  function step(by) {
    choose(studies[(studies.indexOf(state.info.name) + by + studies.length) % studies.length])
  }
  function draw(pulses = []) {
    const choice = selection()
    state.view.frame(time, pulses, {
      drift: drift.valueAsNumber,
      tune: state.info.tuning && tune,
      pattern: choice.to ? choice : choice.from,
    })
  }
  function dispose() {
    observer?.disconnect()
    state.view.dispose()
    root.remove()
  }
  function choose(name, initial = false) {
    observer?.disconnect()
    state.view?.dispose()
    const info = (state.info = studyInfo(name))
    picker.value = name
    find('.notes').dataset.name = name
    find('h2 span').textContent = name
    find('.number').textContent = pad(studies.indexOf(name) + 1) + ' / ' + pad(studies.length)
    find('.byline a').href = info.href
    find('.byline a').textContent = info.artist + ' ↗'
    find('time').textContent = info.date ?? ''
    find('.about').textContent = info.description
    find('.response').textContent = info.response
    find('.source a').href = info.source
    find('.source a').textContent = (info.code || 'Original code') + ' ↗'
    find('.source span').textContent = info.license
    find('.patterns').hidden = !info.patterns
    find('.atlas').hidden = !info.patterns || playable(info)
    find('.atlas').onclick = () =>
      atlas(name, (from, end) => {
        pattern.value = from
        to.value = end === from ? '' : end
        mix.value = '50'
        controls()
        restart()
      })
    pattern.replaceChildren(new Option('Cycle', ''))
    to.replaceChildren(new Option('Off', ''))
    for (const title of info.patterns ?? []) {
      pattern.append(new Option(title, title))
      to.append(new Option(title, title))
    }
    mix.value = '50'
    if (initial && info.patterns) {
      const [fromTitle, toTitle, amount] = keys.map((k) => params.get(k))
      if (info.patterns.includes(fromTitle)) pattern.value = fromTitle
      if (info.patterns.includes(toTitle)) to.value = toTitle
      if (amount != null && Number.isFinite(+amount)) mix.value = +amount * 100
    }
    find('.rule').hidden = true
    buildTuning(initial)
    sheet.replaceChildren()
    state.view = mountStudy(sheet, name, {
      reducedMotion: reduced,
      onError(error) {
        sheet.textContent = info.photos
          ? error.message || 'This study needs WebGL 2 and all sixteen photographs.'
          : 'Could not draw ' + name + '. Try another study.'
        console.error(error)
      },
    })
    const keysPanel = find('.waves')
    keysPanel.hidden = !info.directions
    if (info.directions) playThreads(keysPanel, state.view.canvas, strike)
    const keyboard = find('.keyboard')
    keyboard.hidden = !playable(info)
    if (!keyboard.hidden) playPrint(keyboard, state.view.canvas, name, strike)
    if (info.patterns) {
      function placard() {
        const title = state.view.canvas.dataset.pattern
        const piece = info.patternPlacards?.[title]
        const rule = find('.rule')
        rule.hidden = !title
        rule.textContent = title + (piece?.description ? ' · ' + piece.description : '')
        find('.source a').href = piece?.source ?? info.source
        find('.source a').textContent = (piece?.code ?? info.code ?? 'Original code') + ' ↗'
        find('time').textContent = piece?.date ?? info.date ?? ''
        showTuning()
      }
      observer = new MutationObserver(placard)
      observer.observe(state.view.canvas, { attributes: true, attributeFilter: ['data-pattern'] })
      placard()
    }
    controls()
    restart()
  }
  return state
}

function compare(name) {
  if (panes.length === 2) {
    panes.pop().dispose()
    updateAddress()
  } else {
    const first = panes[0].info
    const other = programme
      ? studies[(studies.indexOf(first.name) + 1) % studies.length]
      : studies.find((n) => studyInfo(n).credit.collection !== first.credit.collection)
    pane().choose(name ?? other ?? studies.find((n) => n !== first.name), Boolean(name))
  }
}

const bars = Array.from({ length }, () => {
  const mark = document.createElement('i')
  $('#phrase').append(mark)
  return mark
})
for (const [key, label] of Object.entries(parts)) {
  const button = document.createElement('button')
  button.textContent = label
  button.setAttribute('aria-pressed', 'true')
  button.title = 'Mute ' + label
  const voice = { button, enabled: true }
  button.onclick = () => {
    voice.enabled = !voice.enabled
    button.setAttribute('aria-pressed', voice.enabled)
    button.title = (voice.enabled ? 'Mute ' : 'Enable ') + label
    button.classList.remove('hit')
  }
  voices.set(key, voice)
  $('.parts').append(button)
}
for (const [group, list] of programme ? programme.map((print) => [print.name, [print]]) : sets) {
  const button = document.createElement('button')
  button.textContent = list[0].photos ? 'Autumn leaves' : group
  const number = document.createElement('small')
  number.textContent = pad(tabs.size + 1)
  button.prepend(number)
  button.onclick = () => panes[0].choose(list[0].name)
  tabs.set(group, button)
  $('nav').append(button)
}

function setManual(enabled) {
  manual = enabled
  solo.setAttribute('aria-pressed', enabled)
  for (const { button } of voices.values()) button.disabled = enabled
}
solo.onclick = () => {
  setManual(!manual)
  restart()
}
function strike(hits) {
  if (!playing) {
    setManual(true)
    playing = true
    sync()
  }
  for (const pane of panes) pane.draw(hits)
}
function indicate(beat) {
  $('#position').value =
    (manual ? 'Manual · ' : beat >= 24 ? 'Rest · ' : '') + pad(beat + 1) + ' / ' + length
  bars.forEach((bar, i) => bar.classList.toggle('played', i <= beat))
}
function restart() {
  next = score()
  last = undefined
  time = 0
  for (const { button } of voices.values()) button.classList.remove('hit')
  for (const p of panes) {
    p.view.frame(null)
    p.draw()
  }
  indicate(0)
}
function tick(stamp) {
  const elapsed = last === undefined ? 0 : Math.min(0.15, (stamp - last) / 1000)
  last = stamp
  const frame = next(elapsed, bpm.valueAsNumber)
  time = frame.t
  const due = frame.pulses.filter(
    (p) => p.name === 'clock' || (!manual && voices.get(p.name).enabled),
  )
  // Let the bass occupy its own octave in the six prints. Both panes
  // hear the same register, and a key played by hand keeps its pitch.
  if (panes.some((p) => playable(p.info)))
    for (const p of due) if (p.name === 'bass') p.pitch -= 1200
  for (const p of panes) p.draw(due)
  if (due.length) indicate(frame.beat)
  for (const hit of due) {
    const voice = voices.get(hit.name)
    if (voice) {
      clearTimeout(voice.remove)
      voice.button.classList.add('hit')
      voice.remove = setTimeout(() => voice.button.classList.remove('hit'), 125)
    }
  }
  animation = requestAnimationFrame(tick)
}
function sync() {
  cancelAnimationFrame(animation)
  play.textContent = playing ? 'Pause' : 'Play'
  last = undefined
  if (playing && !document.hidden && !$('#atlas').open) animation = requestAnimationFrame(tick)
}
$('#compare').onclick = () => compare()
$('#reset').onclick = restart
play.onclick = () => {
  playing = !playing
  sync()
}
bpm.oninput = () => ($('.tempo output').value = bpm.value + ' BPM')
bpm.oninput()
$('#atlas').addEventListener('close', sync)
$('#atlas').addEventListener('beforetoggle', (event) => {
  if (event.newState === 'open') cancelAnimationFrame(animation)
})
document.addEventListener('visibilitychange', sync)
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey || e.target.matches('select,input,button,a')) return
  if (e.key === ' ') play.click()
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
    panes[0].step(e.key === 'ArrowLeft' ? -1 : 1)
  else return
  e.preventDefault()
})
const first = params.get('study') ?? document.body.dataset.study
pane().choose(studies.includes(first) ? first : studies[0], true)
if (studies.includes(params.get('compare'))) compare(params.get('compare'))
if (params.get('grid') === '1' && !$('.atlas').hidden) $('.atlas').click()
sync()
