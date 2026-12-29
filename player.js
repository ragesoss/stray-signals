import { connect } from './live.js'
import { prints, original, mountPrint } from './gart.js'
import { band, synth, timeline, twoLights } from './signals.js'
import { study } from './art.js'

const get = (id) => document.getElementById(id)
const player = get('player'),
  surface = get('surface'),
  host = get('host')
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const studies = ['Tidal', 'Epicycle', ...Object.keys(prints)]
for (const name of studies) get('title').add(new Option(name, name))
get('title').onchange = () => select(get('title').selectedIndex)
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

function newFeed() {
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
    const picture = mapping.map(frame(time, inputs, state, reset))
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

function toggle() {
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
  index = (i + studies.length) % studies.length
  get('number').textContent = String(index + 1).padStart(2, '0')
  const name = studies[index]
  get('title').selectedIndex = index
  if (parent === window && (location.hash.startsWith('#study=') || artwork)) {
    history.replaceState(null, '', '#study=' + encodeURIComponent(name))
  }
  const print = Object.hasOwn(prints, name)
  player.classList.toggle('print', print)
  get('credit').hidden = !print
  if (print) get('credit').href = original(name)
  player.querySelector('[role=alert]').textContent = ''
  artwork?.dispose()
  artwork = null
  try {
    artwork = print
      ? mountPrint(surface, name, motion.matches, fail)
      : study(name).mount(surface, { reducedMotion: motion.matches })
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
  get('reply').textContent = host.value === 'guitar' ? 'Guitar' : 'Melody'
  newFeed()
  draw()
}
function pulse(part) {
  draw([{ kind: 'attack', part, t: time, strength: 1, id: 'tap-' + manual++ }])
}
get('bass').onclick = () => pulse('bass')
get('reply').onclick = () => pulse(host.value)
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
  if (linkedStudy() >= 0) select(linkedStudy())
})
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
