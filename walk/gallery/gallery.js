import { papers, printStill } from '../paper.js'
import rows from './pairs.js'
import { framing } from '../framing.js'
const n = rows.length
const $ = (id) => document.getElementById(id)
const element = (tag, parent, name, text) => {
  const el = document.createElement(tag)
  if (name) el.className = name
  if (text) el.textContent = text
  parent.append(el)
  return el
}
const tile = 240
const buffer = document.createElement('canvas')
const ctx = buffer.getContext('2d', { alpha: false })
let study, rotation, w, h, height, still
const pairName = (r, c) => rows[r].name + ' against ' + rows[c].name
const fullSet = () => (study === 'Kaleidoblot' ? 'All six' : 'All eight')
const chordLabels = (r) =>
  rotation
    .map((_, i) => rows[r].chords.filter((c, j) => j % rotation.length === i).join(' / '))
    .filter(Boolean)
const title = (p) => (p === -1 ? 'Quartet' : rotation[p])
const cuts = rows.map((row) =>
  row.cells.map((rules) => (rules.some((r) => r.weight) ? rules : undefined)),
)

// Every thumbnail is reduced from the same full-size printing used for
// export. There are no visual rules specific to the gallery.
function stamp(dest, r, c, p, x = 0, y = 0, width = w) {
  if (p === -1) {
    const half = width / 2
    for (let i = 0; i < 4; i++)
      stamp(dest, r, c, i, x + (i % 2) * half, y + (Math.floor(i / 2) * half * h) / w, half)
    return
  }
  const image = still(rotation[p], cuts[r][c], false, camera.values())
  if (width === w) dest.putImageData(image, x, y)
  else {
    ctx.putImageData(image, 0, 0)
    dest.imageSmoothingQuality = 'high'
    dest.drawImage(buffer, x, y, width, (h / w) * width)
  }
}

const query = new URLSearchParams(location.search)
const camera = framing(new URLSearchParams(location.hash.split('?')[1] ?? location.search))
let row = n - 1,
  col = 0,
  print = 0,
  page,
  revision = 0
const tiles = [],
  labels = [],
  headers = []
const matrix = $('matrix')
const carry = $('carry')
const place = carry.parentElement
const play = $('listen') && element('a', carry, '', 'Play held set in Far afield ↗')
if (play) {
  play.target = '_blank'
  play.rel = 'noopener'
}
function heldPrint() {
  const selected = $('detail').open ? page : print
  return study !== 'Entropy' && selected >= 0 ? title(selected) : ''
}
function carryLink() {
  if (!play) return
  const pair = new URLSearchParams({ study })
  camera.link(pair)
  $('listen').href = '../index.html?' + pair
  pair.set('hold', rows[row].name)
  pair.set('against', rows[col].name)
  const pattern = heldPrint()
  if (pattern) {
    pair.set('print', pattern)
    pair.set('live', '1')
  }
  play.textContent = 'Play held ' + (pattern || 'set') + ' in Far afield ↗'
  play.href = '../index.html?' + pair
}
$('detail').addEventListener('close', () => {
  place.insertBefore(carry, place.querySelector('p'))
  carryLink()
})
element('div', matrix, 'corner', 'Binding →\nMelody ↓').style.whiteSpace = 'pre-line'
for (const r of rows) headers.push(element('div', matrix, 'head top', r.name))
for (let i = 0; i < n; i++) {
  labels.push(element('div', matrix, 'head', rows[i].name))
  for (let j = 0; j < n; j++) {
    const button = element('button', matrix, 'cell')
    button.title = pairName(i, j)
    button.setAttribute('aria-label', button.title)
    const small = element('canvas', button)
    small.width = tile

    tiles.push({ button, small, i, j })
    button.onclick = () => {
      const again = i === row && j === col
      select(i, j)
      if (again || matchMedia('(max-width:1080px)').matches) open(-1)
    }
    button.onkeydown = (e) => {
      const shift = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[
        e.key
      ]
      if (!shift) return
      e.preventDefault()
      select((i + shift[0] + n) % n, (j + shift[1] + n) % n)
      tiles[row * n + col].button.focus()
    }
  }
}
function select(i, j) {
  row = i
  col = j
  for (const t of tiles) {
    const active = t.i === row && t.j === col
    t.button.setAttribute('aria-pressed', active)
    t.button.tabIndex = active ? 0 : -1
  }
  headers.forEach((item, i) => item.classList.toggle('active', i === col))
  labels.forEach((item, i) => item.classList.toggle('active', i === row))
  $('played').textContent = rows[row].name
  $('bound').textContent = rows[col].name
  carryLink()
  const chord = print >= 0 && chordLabels(row)[print]
  $('label').textContent =
    row === col
      ? 'ORIGINAL PRINT'
      : print === -1
        ? 'FIRST FOUR PRINTS'
        : chord
          ? 'CHORD · ' + chord
          : 'OUTSIDE THE CHORD CHART'
  $('print').textContent = title(print)
  $('single').textContent = print === -1 ? 'Save quartet ↓' : 'Save print ↓'
  $('swap').disabled = row === col
  $('reverse').disabled = row === col
  stamp($('preview').getContext('2d'), row, col, print)
}

let tabs, more
function collection(name) {
  study = name
  camera.show(name)
  const paper = papers[name]
  rotation = paper.rotation
  w = buffer.width = $('preview').width = paper.width
  h = buffer.height = $('preview').height = paper.height
  height = (tile * h) / w
  for (const { small } of tiles) small.height = height
  matrix.style.setProperty('--ratio', w + '/' + h)
  still = printStill(name, ctx)
  document.title = 'Melody against melody · ' + name + ' · Stray Signals'
  $('study').value = $('collection').textContent = name
  $('source').href = 'https://ediblemonad.dev/creative-coding/' + name.toLowerCase()
  $('flowNotes').hidden = name !== 'Flow'
  $('mirrorNotes').hidden = name !== 'Kaleidoblot'
  $('switch').replaceChildren()
  tabs = [0, 1, 2, 3, -1].map((p) => {
    const b = element('button', $('switch'), '', title(p))
    b.onclick = () => sheet(p)
    return { b, p }
  })
  more = element('select', $('switch'))
  more.setAttribute('aria-label', 'More prints')
  more.add(new Option('More', ''))
  more.options[0].disabled = true
  for (let p = 4; p < rotation.length; p++) more.add(new Option(rotation[p], p))
  more.onchange = () => sheet(Number(more.value))
}

// Yield between cells. Replacing the sheet cancels in-flight work and a
// partial grid cannot be exported as the next print.
async function sheet(p) {
  print = p
  const current = ++revision
  $('save').disabled = true
  for (const tab of tabs) tab.b.setAttribute('aria-pressed', tab.p === p)
  more.value = p > 3 ? String(p) : ''
  more.classList.toggle('picked', p > 3)
  select(row, col)
  const home = tiles[0].small
  for (const t of tiles) t.small.style.visibility = 'hidden'
  for (const [k, t] of tiles.entries()) {
    if (current !== revision) return
    const dest = t.small.getContext('2d')
    if (t.i === t.j && k > 0) dest.drawImage(home, 0, 0)
    else stamp(dest, t.i, t.j, p, 0, 0, tile)
    t.small.style.visibility = ''
    if (k % 9 === 0) $('message').textContent = 'Printing row ' + (t.i + 1) + ' of ' + n
    if (globalThis.scheduler?.yield) await scheduler.yield()
    else await new Promise((resolve) => setTimeout(resolve, 0))
  }
  if (current !== revision) return
  $('message').textContent = ''
  $('save').disabled = false
}

function open(chosen) {
  page = chosen
  const parts = chordLabels(row)
  $('names').textContent = pairName(row, col)
  $('choices').replaceChildren()
  for (let p = study === 'Entropy' ? -1 : -2; p < rotation.length; p++) {
    const b = element('button', $('choices'))
    if (parts[p]) element('span', b, '', parts[p])
    b.append(p === -2 ? fullSet() : p < 0 ? 'Chord set' : title(p))
    b.setAttribute('aria-pressed', p === page)
    b.onclick = () => open(p)
  }
  const count = page === -2 ? rotation.length : page < 0 ? parts.length : 1
  const cols = Math.ceil(Math.sqrt(count)),
    lines = Math.ceil(count / cols)
  const paper = $('proof')
  paper.width = cols * (w + 14) - 14
  paper.height = lines * (h + 14) - 14
  const dest = paper.getContext('2d')
  dest.fillStyle = '#131412'
  dest.fillRect(0, 0, paper.width, paper.height)
  for (let i = 0; i < count; i++) {
    const y = Math.floor(i / cols)
    const pad = Math.max(0, (y + 1) * cols - count) / 2
    stamp(dest, row, col, page < 0 ? i : page, ((i % cols) + pad) * (w + 14), y * (h + 14))
  }
  $('download').textContent = page < 0 ? 'Save set ↓' : 'Save print ↓'
  $('dialogCredit').textContent =
    page === -2
      ? fullSet() + ' prints in rotation order.'
      : page < 0
        ? 'In chord order, from left to right. Select a print below the sheet to enlarge it.'
        : parts[page]
          ? 'Played by ' + parts[page] + ' in ' + rows[row].name + '.'
          : 'This print lies outside the chords of ' + rows[row].name + '.'
  if (!$('detail').open) {
    $('detail').append(carry)
    $('detail').showModal()
  }
  carryLink()
}
function download(blob, name) {
  const a = document.createElement('a')
  a.download = name
  a.href = URL.createObjectURL(blob)
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
function save(canvas, name) {
  canvas.toBlob((blob) => download(blob, name + '.png'))
}
$('rules').onclick = () => {
  const data = {
    format: 'stray-signals/drawing/1',
    name: study,
    rules: rows[row].cells[col],
    print: heldPrint(),
    ...camera.values(),
    live: !!heldPrint(),
  }
  download(
    new Blob([JSON.stringify(data)], { type: 'application/json' }),
    study + ' - ' + pairName(row, col) + '.json',
  )
}
$('framing').onchange = () => {
  sheet(print)
  if ($('detail').open) open(page)
}
$('large').onclick = () => open(print)
$('open').onclick = () => open(-1)
$('swap').onclick = () => select(col, row)
$('reverse').onclick = () => {
  select(col, row)
  open(page)
}
$('single').onclick = () => save($('preview'), pairName(row, col) + ' - ' + title(print))
$('download').onclick = () =>
  save(
    $('proof'),
    pairName(row, col) + ' - ' + (page === -2 ? fullSet() : page < 0 ? study : title(page)),
  )
$('about').onclick = () => $('notes').showModal()
for (const button of document.querySelectorAll('.close'))
  button.onclick = () => button.closest('dialog').close()

// A labelled sheet is also useful away from a browser.
function poster() {
  const paper = document.createElement('canvas')
  const gap = 10,
    x = 268,
    y = 208,
    dx = tile + gap,
    dy = height + gap
  paper.width = x + n * dx + 42
  paper.height = y + n * dy + 106
  const c = paper.getContext('2d')
  c.fillStyle = '#131412'
  c.fillRect(0, 0, paper.width, paper.height)
  c.fillStyle = '#f4f0e5'
  c.font = '64px Georgia,serif'
  c.fillText('Melody against melody', 52, 91)
  c.fillStyle = '#f6c484'
  c.font = '32px system-ui,sans-serif'
  c.textAlign = 'right'
  c.fillText(
    'Stray Signals     /     ' + study + '     /     ' + title(print),
    paper.width - 52,
    89,
  )
  c.font = '23px system-ui,sans-serif'
  c.fillText('Binding →', x - 28, y - 53)
  c.fillText('Melody ↓', x - 28, y - 22)
  c.fillStyle = '#f4f0e5'
  for (const [i, r] of rows.entries()) {
    const words = r.name.split(' ')
    const lines = [words.slice(0, -1).join(' '), words.at(-1)].filter(Boolean)
    for (const [j, line] of lines.entries()) {
      c.textAlign = 'center'
      c.fillText(line, x + i * dx + tile / 2, y - 23 - (lines.length - j - 1) * 30)
      c.textAlign = 'right'
      c.fillText(line, x - 28, y + i * dy + height / 2 + 8 + (j - (lines.length - 1) / 2) * 31)
    }
  }
  for (const t of tiles) c.drawImage(t.small, x + t.j * dx, y + t.i * dy)
  c.textAlign = 'left'
  c.font = '20px system-ui,sans-serif'
  c.fillStyle = '#c0c0b7'
  c.fillText(
    'After Akshay Nair’s ' +
      study +
      '   ·   Mode Collapse and Slipway   ·   Each row plays one melody against the nine column bindings. The diagonal holds the originals.',
    52,
    paper.height - 62,
  )
  c.fillText(
    'Cedar Point Reel uses an AI-generated melody chosen, arranged, harmonized, named and tabbed by Marcel Ardans. No licence was given.',
    52,
    paper.height - 30,
  )
  return paper
}
$('save').onclick = () => save(poster(), study + ' - ' + title(print))
function loadCollection() {
  const requested =
    location.hash.slice(1).split('?')[0] || query.get('study') || document.body.dataset.study
  collection(Object.hasOwn(papers, requested) ? requested : 'Entropy')
  const initial = rotation.indexOf(query.get('print'))
  sheet(query.get('print') === 'Quartet' ? -1 : Math.max(0, initial))
}
$('study').onchange = () => {
  location.hash = $('study').value
}
window.addEventListener('hashchange', loadCollection)
loadCollection()
