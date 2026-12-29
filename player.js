import { connect } from './live.js'
import { catalogue as studies, galleryControls, reference, mountGallery } from './catalogue.js'
import { band, synth, timeline, twoLights } from './signals.js'
import { bandVoices, demoVoices } from './voices.js'
import { studyInfo } from './stray-signals.js'
import { study } from './art.js'

const get = (id) => document.getElementById(id)
const player = get('player'),
  surface = get('surface'),
  host = get('host')
if (new URLSearchParams(location.search).get('demo') === 'mc') host.value = 'melody'
const motion = matchMedia('(prefers-reduced-motion: reduce)')
for (const name of studies) get('title').add(new Option(name, name))
get('title').onchange = () => select(get('title').selectedIndex)
const pattern = get('pattern')
const flow = studyInfo('Flow')
pattern.add(new Option('Cycle · ' + flow.rotation[0], ''))
for (const title of flow.patterns) pattern.add(new Option(title, title))
const showPattern = new MutationObserver(() => {
  const active = surface.querySelector('canvas')?.dataset.pattern
  if (active) pattern.options[0].textContent = 'Cycle · ' + active
})
function readPattern() {
  const query = new URLSearchParams(location.hash.slice(1))
  if (query.get('study') !== 'Flow') return
  const choice = query.get('pattern')
  pattern.value = flow.patterns.includes(choice) ? choice : ''
}
function updateLink(name) {
  if (parent !== window) return
  let hash = '#study=' + encodeURIComponent(name)
  if (name === 'Flow' && pattern.value) hash += '&pattern=' + encodeURIComponent(pattern.value)
  history.replaceState(null, '', hash)
}
pattern.onchange = () => {
  updateLink('Flow')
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

function configureParts() {
  const extended = control()
  const hasPatterns = studies[index] === 'Flow'
  player.classList.toggle('has-patterns', hasPatterns)
  get('pattern-line').hidden = !hasPatterns
  pattern.options[0].hidden = motion.matches
  if (hasPatterns && motion.matches && !pattern.value) pattern.value = flow.rotation[0]
  if (hasPatterns && !pattern.value) pattern.options[0].textContent = 'Cycle · ' + flow.rotation[0]
  player.classList.toggle('five-parts', Boolean(extended))
  if (extended) {
    get('lens-label').textContent = extended.label
    get('lens').setAttribute('aria-label', extended.label)
    get('lens').value = levels.get(extended.key) ?? 100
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
          ...(studies[index] === 'Flow' && { pattern: pattern.value }),
        },
      }
    } else picture = mapping.map(snapshot)
    picture.reset ||= fresh
    fresh = false
    artwork.draw(picture)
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
  const print = reference(name)
  player.classList.toggle('print', Boolean(print))
  player.classList.toggle(
    'wide-study',
    name === 'Aestus Lagoon' || name === 'Substrate' || name === 'Flow',
  )
  get('credit').hidden = !print
  if (print) {
    get('credit').href = print.href
    get('credit').textContent = (print.text ?? print.artist) + ' ↗'
  }
  player.querySelector('[role=alert]').textContent = ''
  showPattern.disconnect()
  artwork?.dispose()
  artwork = null
  try {
    artwork = print
      ? mountGallery(surface, name, motion.matches, fail)
      : study(name).mount(surface, { reducedMotion: motion.matches })
    if (name === 'Flow')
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
buttons.forEach((button, i) => {
  button.onclick = () => {
    const id = 'tap-' + manual++
    if (!control())
      return draw([
        { kind: 'attack', part: i === 0 ? 'bass' : host.value, t: time, strength: 1, id },
      ])
    const names =
      host.value === 'guitar'
        ? ['bass', 'chord', 'melody', 'pluck', 'drum']
        : ['bass', 'melody', 'chord', 'pluck', 'drum']
    const name = names[i]
    if (!playing && (time === 0 || ringUntil || sketching)) {
      sketching = studies[index] === 'Substrate'
      if (!ringUntil) {
        origin = performance.now() - time * 1000
        request = requestAnimationFrame(audition)
      }
      ringUntil = time + 3.5
    }
    draw([{ id, name, source: name, amount: 1, t: time }])
  }
})
get('lens').oninput = () => {
  levels.set(control().key, get('lens').valueAsNumber)
  get('lens-value').textContent = get('lens').value + '%'
  draw()
}
get('about').onclick = () => document.querySelector('dialog').showModal()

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
  if (e.key === 'Escape') {
    player.classList.remove('expanded')
    updateFull()
  }
})
motion.onchange = () => select(index)
new ResizeObserver(resize).observe(surface)
newFeed()
function linkedStudy() {
  const name = new URLSearchParams(location.hash.slice(1)).get('study')
  return studies.indexOf(name)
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
