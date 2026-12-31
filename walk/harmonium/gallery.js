import { tunes, genres, times } from './series.js'

const $ = (id) => document.getElementById(id)
const params = new URLSearchParams(location.search)
const tracks = { tune: tunes, genre: genres }
const format = (t) => Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0')
const series = 2
const key = 'harmonium-series-' + series
const sheet = $('sheet'),
  dialog = $('large')
const picks = new Set()
try {
  for (const id of JSON.parse(localStorage.getItem(key) || '[]')) picks.add(id)
} catch {
  /* Browsing also works without storage. */
}
const all = tunes.flatMap((tune, i) =>
  genres.map((genre, j) => ({
    i,
    j,
    tune,
    genre,
    prints: times.map((t, k) => ({
      i,
      j,
      k,
      t,
      tune,
      genre,
      id: String(i) + j + '-' + String(t).padStart(3, '0'),
      label: [tune, genre, format(t)].join(' · '),
    })),
  })),
)
const prints = all.flatMap((row) => row.prints)
let selected,
  starred = false
const fixed = { tune: 0, genre: 0 }
function pick(axis, index) {
  $('axis').value = axis
  fixed[axis] = tracks[axis][index] ? index : 0
  $('fixed').replaceChildren(...tracks[axis].map((v, i) => new Option(v, i)))
  $('fixed').value = fixed[axis]
  starred = false
  redraw()
}
function showTime() {
  const k = +$('time').value
  const start = Math.min(times.length - 3, Math.max(0, k - 1))
  for (const figure of sheet.querySelectorAll('figure')) {
    const at = +figure.dataset.index
    figure.toggleAttribute('data-out', !starred && (at < start || at > start + 2))
    figure.classList.toggle('now', at === k)
  }
  $('stamp').textContent = format(times[k])
  $('time').setAttribute('aria-valuetext', format(times[k]))
}
function updateStar(button, entry) {
  const marked = picks.has(entry.id)
  button.textContent = marked ? '★' : '☆'
  button.setAttribute('aria-pressed', String(marked))
  button.setAttribute('aria-label', 'Star ' + entry.label)
}
function count() {
  $('count').textContent = picks.size
  $('stars').setAttribute('aria-label', 'Show starred prints, ' + picks.size + ' selected')
  $('stars').setAttribute('aria-pressed', String(starred))
  $('save').hidden = !picks.size
}
function toggle(entry) {
  if (!picks.delete(entry.id)) picks.add(entry.id)
  try {
    localStorage.setItem(key, JSON.stringify([...picks]))
  } catch {
    $('status').textContent = 'Storage unavailable. Save your list before leaving.'
  }
  if (starred) redraw()
  else {
    const button = $(entry.id)
    if (button) updateStar(button, entry)
    count()
  }
  if (dialog.open) updateStar($('mark'), entry)
}
function figure(entry) {
  const box = document.createElement('figure'),
    link = document.createElement('a')
  const image = new Image(420, 420)
  box.dataset.index = entry.k
  image.loading = 'lazy'
  image.alt = entry.label
  image.src = 'thumb/' + entry.id + '.webp'
  link.href = 'full/' + entry.id + '.webp'
  link.onclick = (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return
    e.preventDefault()
    show(entry)
  }
  link.append(image)
  const caption = document.createElement('figcaption'),
    time = document.createElement('time'),
    star = document.createElement('button')
  time.textContent = format(entry.t)
  star.id = entry.id
  updateStar(star, entry)
  star.onclick = () => toggle(entry)
  caption.append(time, star)
  box.append(link, caption)
  return box
}
function redraw() {
  const axis = $('axis').value
  const tune = axis === 'tune'
  const rows = starred ? all : all.filter((r) => (tune ? r.i : r.j) === fixed[axis])
  sheet.replaceChildren()
  count()
  $('time').disabled = starred
  for (const row of rows) {
    const entries = row.prints.filter((entry) => !starred || picks.has(entry.id))
    if (!entries.length) continue
    const article = document.createElement('article'),
      h = document.createElement('h3')
    const other = tune ? 'genre' : 'tune'
    const index = tune ? row.j : row.i
    const anchor = document.createElement('a')
    anchor.textContent = (starred ? row.tune + ' · ' + row.genre : tracks[other][index]) + ' ↗'
    anchor.href = '?' + other + '=' + index
    anchor.title = 'Hold ' + tracks[other][index]
    anchor.onclick = (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return
      e.preventDefault()
      pick(other, index)
      window.scrollTo(0, 0)
    }
    h.append(anchor)
    const strip = document.createElement('div')
    strip.className = 'strip'
    strip.append(...entries.map(figure))
    article.append(h, strip)
    sheet.append(article)
  }
  if (!sheet.children.length)
    sheet.textContent = 'No starred prints yet. Tap Starred again to show all prints.'
  showTime()
  if (location.protocol !== 'file:') history.replaceState(null, '', '?' + axis + '=' + fixed[axis])
}
function adjacent(dx, dy) {
  const { i, j, k } = selected
  if (starred) {
    const order = prints.filter((p) => picks.has(p.id) || p === selected)
    return !dy ? order[order.indexOf(selected) + dx] : undefined
  }
  const tune = $('axis').value === 'tune'
  return all.find((r) => r.i === i + (tune ? 0 : dy) && r.j === j + (tune ? dy : 0))?.prints[k + dx]
}
const arrows = { prev: [-1, 0], next: [1, 0], up: [0, -1], down: [0, 1] }
function show(entry) {
  if (!entry) return
  selected = entry
  $('title').textContent = entry.label
  $('art').src = 'full/' + entry.id + '.webp'
  $('art').alt = entry.label
  $('full').href = $('art').src
  updateStar($('mark'), entry)
  for (const [key, delta] of Object.entries(arrows)) $(key).disabled = !adjacent(...delta)
  if (!dialog.open) dialog.showModal()
}
for (const [key, delta] of Object.entries(arrows)) $(key).onclick = () => show(adjacent(...delta))
dialog.onkeydown = (e) => {
  const name = { ArrowLeft: 'prev', ArrowRight: 'next', ArrowUp: 'up', ArrowDown: 'down' }[e.key]
  if (name) {
    e.preventDefault()
    $(name).click()
  }
}
let touch
$('art').ontouchstart = (e) => {
  touch = e.touches.length === 1 ? e.touches[0] : null
}
$('art').ontouchend = (e) => {
  if (!touch) return
  const dx = e.changedTouches[0].clientX - touch.clientX
  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(e.changedTouches[0].clientY - touch.clientY))
    $(dx > 0 ? 'prev' : 'next').click()
  touch = null
}
$('mark').onclick = () => {
  toggle(selected)
  show(selected)
}
$('close').onclick = () => dialog.close()
dialog.onclick = (e) => {
  if (e.target !== dialog) return
  const r = dialog.getBoundingClientRect()
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
    dialog.close()
}
$('axis').onchange = () => pick($('axis').value, fixed[$('axis').value])
$('fixed').onchange = () => pick($('axis').value, +$('fixed').value)
$('time').oninput = showTime
$('stars').onclick = () => {
  starred = !starred
  redraw()
}
$('mono').onclick = () =>
  $('mono').setAttribute('aria-pressed', String(document.body.classList.toggle('mono')))
$('save').onclick = () => {
  const chosen = prints
    .filter((p) => picks.has(p.id))
    .map(({ tune, genre, t, id }) => ({ tune, genre, seconds: t, print: id }))
  const a = document.createElement('a')
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify({ study: 'Harmonium', series, chosen }, null, 2)], {
      type: 'application/json',
    }),
  )
  a.download = 'harmonium-series-' + series + '.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 500)
}
const axis = params.has('genre') ? 'genre' : 'tune'
pick(axis, Number(params.get(axis)))
