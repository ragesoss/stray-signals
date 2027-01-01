import { connect } from './live.js'
import {
  catalogue as studies,
  galleryControls,
  galleryPlacard,
  reference,
  mountGallery,
  onPaper,
} from './catalogue.js'
import { band, synth, timeline, twoLights } from './signals.js'
import { bandVoices, demoVoices } from './voices.js'
import { study } from './art.js'
import { collectionInfo, studyInfo } from './stray-signals.js'
import { showCode, showOriginal } from './code-links.js'

const get = (id) => document.getElementById(id)
const player = get('player'),
  surface = get('surface'),
  host = get('host')
if (new URLSearchParams(location.search).get('demo') === 'mc') host.value = 'melody'
const motion = matchMedia('(prefers-reduced-motion: reduce)')
for (const name of studies) get('title').add(new Option(name, name))
get('title').onchange = () => select(get('title').selectedIndex)
const turn = get('turn'),
  sheet = get('sheet'),
  pencil = get('pencil')
let turned = false
turn.onclick = () => {
  turned = !turned
  turn.textContent = turned ? 'Restore pair' : 'Turn one over'
  turn.setAttribute('aria-pressed', String(turned))
  draw()
}
sheet.onchange = () => {
  pencil.value = ''
  pencil.hidden = !['4', '6'].includes(sheet.value)
  pencil.options[3].hidden = sheet.value !== '6'
  draw()
}
pencil.onchange = () => draw()
const pattern = get('pattern')
const selections = new Map()
const direction = get('direction')
let inward = false
function displayDirection(active) {
  direction.hidden = motion.matches || (pattern.value || active) !== 'Bloom'
  direction.textContent = inward ? '↙ Inward' : '↗ Outward'
  direction.title = inward ? 'Send layers out from the centre' : 'Draw layers into the centre'
  direction.setAttribute('aria-pressed', String(inward))
}
direction.onclick = () => {
  inward = !inward
  displayDirection('Bloom')
  updateLink('Entropy')
  draw()
}
const showPattern = new MutationObserver(() => {
  const active = surface.querySelector('canvas')?.dataset.pattern
  if (active) pattern.options[0].textContent = 'Cycle · ' + active
  displayDirection(active)
})
function readPattern() {
  const query = new URLSearchParams(location.hash.slice(1))
  const name = query.get('study')
  if (name === 'Entropy') inward = query.get('direction') === 'in'
  const choice = query.get('pattern')
  const patterns = studyInfo(name)?.patterns
  if (patterns) selections.set(name, patterns.includes(choice) ? choice : '')
}
function updateLink(name) {
  if (parent !== window) return
  let hash = '#study=' + encodeURIComponent(name)
  if (studyInfo(name)?.patterns && pattern.value)
    hash += '&pattern=' + encodeURIComponent(pattern.value)
  if (name === 'Entropy' && inward) hash += '&direction=in'
  history.replaceState(null, '', hash)
}
pattern.onchange = () => {
  const name = studies[index]
  selections.set(name, pattern.value)
  displayDirection(studyInfo(name).rotation[0])
  updateLink(name)
  draw()
}
let artwork,
  index = 0,
  mapping,
  frame,
  run = 0
let playing = false,
  time = 0,
  origin,
  nextStep = 0,
  manual = 0,
  request
let fresh = true
let ringUntil = 0
let sketching = false

const control = () => galleryControls[studies[index]]
const levels = new Map()
const buttons = ['bass', 'reply', 'third', 'pluck', 'drum'].map(get)

const gliderHints = {
  paired: 'F♯ turns the next guest.',
  turning: 'Watch the next meeting.',
  solo: 'F♯ splits the traveller.',
  splitting: 'Watch for a new pair.',
}

function configureParts() {
  const extended = control()
  const info = studyInfo(studies[index])
  const glider = studies[index] === 'Glider'
  const passing = studies[index] === 'In Passing'
  player.classList.toggle('swirl', glider || passing)
  get('swirl-controls').hidden = !glider && !passing
  get('pitch-test').hidden = (!glider && !passing) || motion.matches
  if (passing) get('pitch-hint').textContent = 'F♯ sends one pencil ahead on Six.'
  turn.hidden = !glider
  sheet.hidden = !passing
  pencil.hidden = !passing || !['4', '6'].includes(sheet.value)
  player.classList.toggle('has-patterns', Boolean(info?.patterns))
  get('pattern-line').hidden = !info?.patterns
  if (info?.patterns) {
    const first = info.rotation[0]
    pattern.setAttribute('aria-label', info.name + ' pattern')
    pattern.replaceChildren(new Option('Cycle · ' + first, ''))
    for (const title of info.patterns) pattern.add(new Option(title, title))
    pattern.options[0].hidden = motion.matches
    pattern.value = selections.get(info.name) || (motion.matches ? first : '')
    displayDirection(first)
  }

  player.classList.toggle('five-parts', Boolean(extended))
  if (extended) {
    get('lens-label').textContent = extended.label
    get('lens').setAttribute('aria-label', extended.label)
    get('lens').value = levels.get(studies[index]) ?? 100
    get('lens-value').textContent = get('lens').value + '%'
  }
  get('lens-control').hidden = !extended || motion.matches
  get('host').options[0].textContent = extended ? 'String Band' : 'Ugly Duckling String Band'
  const labels =
    host.value === 'guitar'
      ? ['Bass', 'Guitar', 'Fiddle', 'Banjo', 'Mandolin']
      : ['Bass', 'Melody', 'Chords', 'Arp', 'Drums']
  buttons.forEach((button, i) => {
    button.hidden = i > 1 && !extended
    button.textContent = labels[i]
    button.title = 'Play ' + labels[i].toLowerCase() + ' in the drawing'
  })
}

function newFeed() {
  endAudition()
  frame = timeline(String(++run))
  mapping = twoLights(host.value)
  nextStep = Math.ceil(time / interval())
  fresh = true
}

function interval() {
  return host.value === 'guitar' ? 0.65 : 0.24
}

function attacks(n) {
  const t = n * interval()
  if (control())
    return demoVoices(host.value, n, t).map((p, i) => ({ ...p, id: 'demo-' + n + '/' + i }))
  if (host.value === 'guitar') {
    if (n % 24 >= 15) return []
    return band(n, [[n % 3 ? 'guitar' : 'bass', t, n % 3 ? 0.66 : 1]])
  }
  if (n % 64 >= 42) return []
  const events = []
  if (n % 2 === 0) events.push({ seq: n * 2, kind: 'bass', t, v: 0.8 })
  if ([0, 3, 7].includes(n % 8)) events.push({ seq: n * 2 + 1, kind: 'melody', t })
  return synth(events)
}

function fail() {
  cancelAnimationFrame(request)
  playing = false
  artwork?.dispose()
  artwork = null
  get('play').textContent = '▶   Play'
  player.querySelector('[role=alert]').textContent =
    'Drawing unavailable. Try another study or browse the collection below.'
}

function draw(inputs = [], reset = false, stopped = false) {
  if (!artwork) return
  try {
    const state = stopped ? 'stopped' : playing || inputs.length ? 'running' : 'paused'
    const snapshot = frame(time, inputs, state, reset)
    let picture
    if (control()) {
      const pulses = snapshot.cues.filter((c) => c.name)
      pulses.push(...bandVoices(snapshot.cues.filter((c) => !c.name)))
      picture = {
        t: time,
        reset: snapshot.reset,
        state,
        pulses,
        values: {
          [control().key]: get('lens').valueAsNumber / 100,
          ...(studyInfo(studies[index])?.patterns && { pattern: pattern.value }),
          ...(studies[index] === 'Entropy' && { direction: inward ? 'in' : 'out' }),
        },
      }
    } else {
      picture = mapping.map(snapshot)
      if (player.classList.contains('swirl')) picture.values.stablePitches = [0, 400, 700]
      if (studies[index] === 'Glider') picture.values.turned = turned
      if (studies[index] === 'In Passing') {
        picture.values.focus = Number(sheet.value)
        picture.values.pencil = Number(pencil.value)
      }
    }
    picture.reset ||= fresh
    fresh = false
    const status = artwork.draw(picture)
    if (studies[index] === 'Glider' && get('pitch-hint').textContent !== gliderHints[status])
      get('pitch-hint').textContent = gliderHints[status]
  } catch {
    fail()
  }
}

function tick() {
  const now = (performance.now() - origin) / 1000
  const gap = now - time > 0.5
  time = now
  if (gap) nextStep = Math.ceil(time / interval())
  const inputs = []
  while (nextStep * interval() <= time) inputs.push(...attacks(nextStep++))
  draw(inputs, gap)
  if (playing) request = requestAnimationFrame(tick)
}

// A single tap on the stopped print can ring out without starting the demo.
// A deliberately paused performance keeps its frozen clock.
function endAudition(keepDrawing = false) {
  if (!ringUntil && !sketching) return
  cancelAnimationFrame(request)
  if (sketching && keepDrawing) {
    ringUntil = 0
    nextStep = Math.ceil(time / interval())
    return
  }
  sketching = false
  time = ringUntil = 0
  fresh = true
}
function audition() {
  if (time >= ringUntil) {
    endAudition(true)
    if (!sketching) draw([], true, true)
    return
  }
  time = (performance.now() - origin) / 1000
  draw()
  if (artwork) request = requestAnimationFrame(audition)
}

function toggle() {
  endAudition(true)
  sketching = false
  if (!artwork) return
  playing = !playing
  get('play').textContent = playing ? 'Ⅱ   Pause' : '▶   Play'
  if (playing) {
    origin = performance.now() - time * 1000
    tick()
  } else cancelAnimationFrame(request)
}

function resize() {
  try {
    artwork?.resize(surface.clientWidth, surface.clientHeight, devicePixelRatio)
    draw()
  } catch {
    fail()
  }
}

function select(i) {
  endAudition()
  index = (i + studies.length) % studies.length
  get('number').textContent = String(index + 1).padStart(2, '0')
  const name = studies[index]
  configureParts()
  get('title').selectedIndex = index
  if (parent === window && (location.hash.startsWith('#study=') || artwork)) {
    updateLink(name)
  }
  const source = reference(name)
  const print = onPaper(name)
  player.classList.add('print')
  player.classList.toggle(
    'wide-study',
    !print ||
      name === 'Aestus Lagoon' ||
      name === 'Substrate' ||
      name === 'Soundings' ||
      name === 'The painted scroll' ||
      Boolean(studyInfo(name)?.patterns),
  )
  get('credit').hidden = !source
  if (source) {
    get('credit').href = source.href
    get('credit').textContent = (source.text ?? source.artist) + ' ↗'
  }
  player.querySelector('[role=alert]').textContent = ''
  showPattern.disconnect()
  artwork?.dispose()
  artwork = null
  try {
    artwork = print
      ? mountGallery(surface, name, motion.matches, fail)
      : study(name).mount(surface, { reducedMotion: motion.matches })
    if (studyInfo(name)?.patterns)
      showPattern.observe(artwork.canvas, { attributes: true, attributeFilter: ['data-pattern'] })
    fresh = true
    resize()
  } catch {
    fail()
  }
}

get('prev').onclick = () => select(index - 1)
get('next').onclick = () => select(index + 1)
get('play').onclick = toggle
get('stop').onclick = () => {
  if (playing) toggle()
  time = 0
  newFeed()
  draw([], true, true)
}
host.onchange = () => {
  configureParts()
  newFeed()
  draw()
}
function tap(i, pitch) {
  const id = 'tap-' + manual++
  if (!playing && (time === 0 || ringUntil || sketching)) {
    sketching =
      ['Substrate', 'Harmonium', 'Reflections'].includes(studies[index]) || player.classList.contains('swirl')
    if (!ringUntil) {
      origin = performance.now() - time * 1000
      request = requestAnimationFrame(audition)
    }
    ringUntil = time + (studies[index] === 'Glider' ? 9 : 3.5)
  }
  if (!control())
    return draw([
      { kind: 'attack', part: i === 0 ? 'bass' : host.value, t: time, strength: 1, id, pitch },
    ])
  const names =
    host.value === 'guitar'
      ? ['bass', 'chord', 'melody', 'pluck', 'drum']
      : ['bass', 'melody', 'chord', 'pluck', 'drum']
  const name = names[i]
  draw([{ id, name, source: name, amount: 1, t: time }])
}
buttons.forEach((button, i) => {
  button.onclick = () => tap(i)
})
for (const key of get('pitch-test').querySelectorAll('button')) {
  const pitch = Number(key.dataset.pitch)
  key.onclick = () => tap(pitch ? 1 : 0, pitch)
}
get('lens').oninput = () => {
  levels.set(studies[index], get('lens').valueAsNumber)
  get('lens-value').textContent = get('lens').value + '%'
  draw()
}
get('about').onclick = () => get('about-dialog').showModal()

function showDate(link, date) {
  link.hidden = !date
  if (!date) return
  link.textContent = (date.kind === 'source' ? 'Revision · ' : '') + date.value + ' ↗'
  link.href = date.href
}

// Capture the pattern once so a rotation can't change the text mid-read.
get('show-placard').onclick = () => {
  const name = studies[index]
  const active = pattern.value || artwork?.canvas.dataset.pattern
  const work = galleryPlacard(name, studyInfo(name)?.patterns ? active : undefined)
  const group = collectionInfo(work.collection)?.placard
  get('work-kind').textContent = collectionInfo(work.title) ? 'Collection' : 'Study'
  get('work-title').textContent = work.title
  get('work-artist').textContent = work.artist + ' ↗'
  get('work-artist').href = work.href
  showDate(get('work-date'), work.date)
  showOriginal(get('work-code'), work, reference(name))
  get('work-description').textContent = work.description
  get('work-response').textContent = work.response
  showCode(get('adapter-code'), work.code.adaptation, work.code.shared ? 'Shared module' : '')
  get('work-group').hidden = !group
  if (group) {
    get('group-title').textContent = group.title + ' ↗'
    get('group-title').href = group.href
    showDate(get('group-date'), group.date)
    get('group-description').textContent = group.description
    showOriginal(get('group-code'), group, reference(name), 'Selection')
  }
  get('placard').showModal()
  get('placard').scrollTop = 0
}

const full = get('full')
function updateFull() {
  const active = document.fullscreenElement || player.classList.contains('expanded')
  full.setAttribute('aria-label', active ? 'Exit fullscreen' : 'Enter fullscreen')
  full
    .querySelector('path')
    .setAttribute(
      'd',
      active
        ? 'M2 7H7V2 M13 2V7H18 M18 13H13V18 M7 18V13H2'
        : 'M2 8V2H8 M12 2H18V8 M18 12V18H12 M8 18H2V12',
    )
}
full.onclick = async () => {
  if (document.fullscreenElement) return document.exitFullscreen()
  if (player.classList.contains('expanded')) player.classList.remove('expanded')
  else {
    try {
      await player.requestFullscreen()
    } catch {
      player.classList.add('expanded')
    }
  }
  updateFull()
}
document.addEventListener('fullscreenchange', updateFull)
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !document.querySelector('dialog[open]')) {
    player.classList.remove('expanded')
    updateFull()
  }
})
motion.onchange = () => select(index)
new ResizeObserver(resize).observe(surface)
newFeed()
function linkedStudy() {
  const name = new URLSearchParams(location.hash.slice(1)).get('study')
  return studies.indexOf(studyInfo(name)?.name ?? name)
}
window.addEventListener('hashchange', () => {
  readPattern()
  if (linkedStudy() >= 0) select(linkedStudy())
})
readPattern()
select(Math.max(0, linkedStudy()))

const live = new URLSearchParams(location.search).get('live')
if (parent !== window && (live === 'ud' || live === 'mc')) {
  document.body.classList.add('live')
  host.value = live === 'ud' ? 'guitar' : 'melody'
  host.onchange()
  const label = document.querySelector('.source small')
  label.textContent = 'Waiting for host'
  const stop = get('stop')
  stop.textContent = 'Stop visuals'
  stop.onclick = connect(live, (packet) => {
    playing = packet.running
    time = packet.time
    if (packet.reset) newFeed()
    const status = playing ? 'Live' : 'Waiting for host'
    if (label.textContent !== status) label.textContent = status
    draw(packet.cues, packet.reset, !playing)
  })
  host.disabled = true
  get('play').disabled = true
  stop.focus()
}
