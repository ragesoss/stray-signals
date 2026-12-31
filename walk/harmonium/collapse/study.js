const $ = (id) => document.getElementById(id)
const audio = $('sound')
const dialog = $('large')
const params = new URLSearchParams(location.search)
const time = (seconds) =>
  Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0')
const percent = (n) => Math.round(n * 100) + '%'
const rate = (n) => (n * 100).toFixed(1) + '%'
const storage = 'harmonium-320-v1'
const stars = new Set()
let pair = params.get('pair') || '00'
let path = params.get('path') === 'held' ? 'held' : 'free'
let rows,
  stage,
  index,
  frame,
  current,
  source,
  cursor,
  pending,
  revision = 0
const all = new Map()
const opening = 'Shared opening'
const steps = [
  'The players start with the written melody. Compare the two tunes in the same band.',
  'Both paths have reached the end of the earlier study. The next edit separates them.',
  'Repeated phrases have been free to change independently for 40 edits.',
  'The editor can now move the notes that used to anchor the ends of phrases.',
  'The first ten changes to the chord chart are in place. Fidelity is still at 75%.',
  'The band has 30 changes to its chart. The fidelity setting is halfway down.',
  'Editing stops here. The band has two minutes to play freely over the new chart.',
]
const guarded =
  'The melody keeps changing. Repeats stay linked, arrivals protected and the chart fixed.'
const keys = () =>
  Object.keys(rows)
    .filter((k) => k.endsWith('free'))
    .map((k) => k.slice(0, 2))
const title = (id) => rows[id + 'free'].preset.replace(', ', ' · ')
const route = () => (index < 2 ? opening : path === 'free' ? 'Loosen' : 'Keep protections')
const file = (id, p, s) => id + (s.edit <= 40 ? 'free' : p) + '-' + s.edit
const print = (id, p, s, offset) => file(id, p, s) + '-' + offset
const url = (name, size = 'thumb') => size + '/' + name + '.webp'
const thumb = (name, label, fn) => {
  const b = document.createElement('button')
  b.className = 'thumb'
  b.setAttribute('aria-label', label)
  const im = new Image(400, 400)
  im.alt = ''
  im.loading = 'lazy'
  im.src = url(name)
  b.append(im)
  b.onclick = fn
  return b
}

function updateStars() {
  const marked = stars.has(current)
  for (const id of ['star', 'mark']) {
    $(id).textContent = marked ? '★' : '☆'
    $(id).setAttribute('aria-pressed', String(marked))
  }
  $('save').hidden = $('favourites').hidden = !stars.size
  $('save').textContent = 'Save stars · ' + stars.size
}
function toggle() {
  if (!stars.delete(current)) stars.add(current)
  try {
    localStorage.setItem(storage, JSON.stringify([...stars]))
  } catch {
    $('status').textContent = 'Stars will last until you leave. Save a copy below.'
  }
  updateStars()
  favourites()
}
function favourites() {
  $('picks').replaceChildren(
    ...[...stars].map((name) => {
      const item = all.get(name)
      return thumb(name, item.label, () => {
        pair = item.pair
        path = item.path
        choose(item.index, item.offset)
        $('player').scrollIntoView()
      })
    }),
  )
}
$('star').onclick = $('mark').onclick = toggle
$('save').onclick = () => {
  const a = document.createElement('a')
  const data = [...stars].map((id) => all.get(id))
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
  )
  a.download = 'harmonium-320-stars.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

function series() {
  const sheet = $('sheet')
  if (!$('series').open || sheet.dataset.path === path) return
  sheet.dataset.path = path
  $('pathTitle').textContent =
    (path === 'held' ? 'Keep protections' : 'Loosen') +
    ' · First print at each stage. Tap a print to jump to its passage.'
  sheet.replaceChildren()
  for (const id of keys()) {
    const label = document.createElement('strong')
    label.textContent = title(id)
    sheet.append(label)
    rows[id + path].stages.forEach((s, i) => {
      const b = thumb(print(id, path, s, 0), title(id) + ' · ' + s.edit + ' edits', () => {
        pair = id
        choose(i)
        $('player').scrollIntoView()
      })
      b.append(String(s.edit))
      sheet.append(b)
    })
  }
}
$('series').ontoggle = series
function overview() {
  $('overview').textContent =
    route() +
    ' · ' +
    (stage.edit ? 'Edit ' + stage.edit : 'Opening') +
    ' at ' +
    time(stage.start + frame) +
    '. Pick another performance at this moment.'
  $('grid').replaceChildren(
    ...keys().map((id) => {
      const name = print(id, path, stage, frame)
      const b = thumb(name, title(id), () => {
        pair = id
        choose(index, cursor)
        $('player').scrollIntoView()
      })
      const label = document.createElement('b')
      label.textContent = title(id)
      b.append(label)
      b.setAttribute('aria-current', String(id === pair))
      return b
    }),
  )
}
function enlarge() {
  $('title').textContent = title(pair) + ' · ' + time(stage.start + frame)
  $('full').src = $('open').href = url(current, 'prints')
  $('full').alt = $('art').alt
  $('prev').disabled = index === 0 && frame === 0
  $('next').disabled = index === steps.length - 1 && frame === stage.duration - 6
}
function show(t) {
  cursor = Math.max(0, Math.min(t, stage.duration))
  $('position').value = cursor
  $('clock').textContent = time(cursor) + ' / ' + time(stage.duration)
  const offset = Math.min(stage.duration - 6, 6 * Math.floor(cursor / 6))
  if (frame === offset) return
  frame = offset
  current = print(pair, path, stage, frame)
  $('art').src = url(current, 'prints')
  $('art').alt = all.get(current).label
  $('time').textContent = time(stage.start + frame)
  $('moment').textContent = 'Print ' + (frame / 6 + 1) + ' of ' + stage.duration / 6
  const start = Math.floor(frame / 24) * 24
  const strip = $('frames')
  if (strip.dataset.start !== String(start)) {
    strip.dataset.start = start
    strip.replaceChildren(
      ...Array.from({ length: 4 }, (_, i) => {
        const at = start + 6 * i
        const name = print(pair, path, stage, at)
        const b = thumb(name, 'Jump to ' + time(at), () => seek(at))
        const label = document.createElement('span')
        label.textContent = time(at)
        b.append(label)
        return b
      }),
    )
  }
  Array.from(strip.children).forEach((b, i) =>
    b.setAttribute('aria-current', String(start + 6 * i === frame)),
  )
  updateStars()
  if (dialog.open) enlarge()
  overview()
  const query = new URLSearchParams({ pair, edit: stage.edit, path, at: frame })
  history.replaceState(null, '', '?' + query + location.hash)
}
function seek(t) {
  if (audio.readyState) audio.currentTime = t
  else pending = t
  show(t)
}
function choose(next, t = 0, play = !audio.paused) {
  revision++
  index = next
  stage = rows[pair + path].stages[index]
  $('tune').selectedIndex = +pair[0]
  $('genre').selectedIndex = +pair[1]
  for (const id of ['held', 'free']) $(id).setAttribute('aria-pressed', String(id === path))
  Array.from($('stages').children).forEach((b, i) =>
    b.setAttribute('aria-pressed', String(i === index)),
  )
  $('position').max = stage.duration
  $('chapter').textContent = route() + ' · ' + (stage.edit ? 'Edit ' + stage.edit : 'Unedited')
  $('caption').textContent =
    index < 2 || path === 'free'
      ? steps[index]
      : index === 6
        ? 'Editing stops here. Listen for familiar endings over the original chords.'
        : guarded
  $('exact').textContent = stage.exact + ' / ' + stage.notes
  $('land').textContent = stage.retained + ' / ' + stage.landings
  $('chart').textContent = percent(stage.chart)
  $('pull').textContent = stage.fidelity * 100 + '%'
  $('heard').textContent = stage.hits
    ? stage.matched + ' of ' + stage.hits + ' lead notes on chord tones'
    : 'The lead rests in this passage.'
  $('baseline').textContent = stage.hits
    ? 'Played ' + rate(stage.matched / stage.hits) + ' · Shuffled ' + rate(stage.shuffled)
    : ''
  series()
  $('status').textContent = ''
  delete $('frames').dataset.start
  frame = -1
  const name = file(pair, path, stage)
  if (source !== name) {
    audio.pause()
    source = name
    pending = t
    audio.src = 'audio/' + name + '.mp3'
    audio.preload = t ? 'metadata' : 'none'
    audio.load()
    show(t)
  } else seek(t)
  if (play) start()
}
async function start() {
  const target = revision
  $('status').textContent = ''
  try {
    if (cursor >= stage.duration - 0.01) seek(0)
    await audio.play()
  } catch (e) {
    if (target === revision && e.name !== 'AbortError')
      $('status').textContent = 'Press Play to start the passage.'
  }
}
audio.onloadedmetadata = () => {
  if (pending != null) {
    const t = pending
    pending = null
    if (t) audio.currentTime = t
  }
}
audio.ontimeupdate = () => {
  if (pending == null && audio.readyState) show(audio.currentTime)
}
audio.onplay = () => ($('play').textContent = 'Pause')
audio.onpause = () => ($('play').textContent = 'Play')
audio.onerror = () =>
  ($('status').textContent = 'This excerpt could not load. Try another passage.')
audio.onended = () => {
  if ($('through').checked && index < steps.length - 1) choose(index + 1, 0, true)
}
$('position').oninput = (e) => seek(+e.target.value)
$('play').onclick = () => (audio.paused ? start() : audio.pause())
$('tune').onchange = $('genre').onchange = () => {
  pair = String($('tune').selectedIndex) + $('genre').selectedIndex
  choose(index, cursor)
}
for (const id of ['held', 'free'])
  $(id).onclick = () => {
    if (path === id) return
    path = id
    choose(index, audio.readyState && pending == null ? audio.currentTime : cursor)
  }
$('zoom').onclick = () => {
  enlarge()
  dialog.showModal()
}
$('close').onclick = () => dialog.close()
function move(delta) {
  const t = frame + 6 * delta
  if (t < 0 && index > 0) choose(index - 1, rows[pair + path].stages[index - 1].duration - 6)
  else if (t >= stage.duration && index < steps.length - 1) choose(index + 1)
  else if (t >= 0 && t < stage.duration) seek(t)
}
$('prev').onclick = () => move(-1)
$('next').onclick = () => move(1)
dialog.onkeydown = (e) => {
  if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
    e.preventDefault()
    move(e.key === 'ArrowLeft' ? -1 : 1)
  }
}
let touch
$('full').ontouchstart = (e) => {
  touch = e.touches.length === 1 ? e.touches[0] : null
}
$('full').ontouchend = (e) => {
  if (!touch) return
  const dx = e.changedTouches[0].clientX - touch.clientX
  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(e.changedTouches[0].clientY - touch.clientY))
    move(dx > 0 ? -1 : 1)
  touch = null
}

async function init() {
  rows = await (await fetch('results.json')).json()
  if (!keys().includes(pair)) pair = '00'
  for (const [key, data] of Object.entries(rows)) {
    const id = key.slice(0, 2),
      p = key.slice(2)
    data.stages.forEach((s, i) => {
      if (i < 2 && p === 'held') return
      for (let offset = 0; offset < s.duration; offset += 6) {
        const name = print(id, p, s, offset)
        const label =
          title(id) +
          ' · ' +
          (i < 2 ? opening : p === 'free' ? 'Loosen' : 'Keep protections') +
          ' · ' +
          s.edit +
          ' edits · ' +
          time(s.start + offset)
        all.set(name, {
          label,
          pair: id,
          path: p,
          index: i,
          edit: s.edit,
          offset,
          second: s.start + offset,
          print: name,
        })
      }
    })
  }
  try {
    for (const name of JSON.parse(localStorage.getItem(storage) || '[]'))
      if (all.has(name)) stars.add(name)
  } catch {}
  const stages = rows[pair + path].stages
  stages.forEach((s, i) => {
    const b = document.createElement('button')
    b.textContent = s.edit
    b.onclick = () => choose(i)
    $('stages').append(b)
  })
  const i = Math.max(
    0,
    stages.findIndex((s) => s.edit === Number(params.get('edit'))),
  )
  const offset = Number(params.get('at'))
  favourites()
  choose(i, offset >= 0 && offset < stages[i].duration ? offset : 0)
  $('loading').hidden = true
  $('player').hidden = false
  if (location.hash === '#series') {
    $('series').open = true
    series()
  }
  if (['#all', '#about', '#measures', '#series'].includes(location.hash))
    $(location.hash.slice(1)).scrollIntoView()
}
init().catch((e) => {
  $('loading').textContent = 'Could not load the study. Check the connection and reload.'
  console.error(e)
})
