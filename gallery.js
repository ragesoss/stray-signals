import { reference } from './catalogue.js'
import { collectionInfo } from './stray-signals.js'
// Read the collection's small Markdown convention without injecting HTML.
export function entries(markdown, programme) {
  const works = []
  for (const section of markdown.split(/^###? /m).slice(1)) {
    const [title, credit, ...body] = section.trim().split(/\n\s*\n/)
    const url = credit?.match(/\]\((https?:\/\/[^)]+)\)/)?.[1]
    const artist = credit?.match(/^\*\*(.+?)\*\*/)?.[1] || programme.artist
    if (!url || !artist || !body.length || !/^(\[|\*\*)/.test(credit)) continue
    const type = programme.prints?.includes(title) ? 'Prints' : programme.type
    works.push({ title, artist, url, type, body: [credit, ...body] })
  }
  return works
}

function element(tag, value = '', className = '') {
  const el = document.createElement(tag)
  el.textContent = value
  el.className = className
  return el
}

function link(label, url) {
  const a = element('a', label)
  a.href = url
  a.target = '_blank'
  a.rel = 'noopener noreferrer'
  return a
}

function paragraph(text) {
  const p = element('p')
  const pattern = /\[([^\]]+)\]\((https?:\/\/[^)]+)\)|\*\*(.+?)\*\*/g
  let start = 0
  for (const match of text.matchAll(pattern)) {
    p.append(
      text.slice(start, match.index),
      match[3] ? element('b', match[3]) : link(match[1], match[2]),
    )
    start = match.index + match[0].length
  }
  p.append(text.slice(start))
  return p
}

function row(work, i) {
  const details = element('details')
  details.dataset.type = work.type
  const summary = element('summary')
  const original = link('Original ↗', work.url)
  original.setAttribute('aria-label', work.title + ' original (new tab)')
  summary.append(
    element('span', String(i + 1).padStart(2, '0'), 'index'),
    element('strong', work.title),
    element('span', work.artist, 'artist'),
    original,
  )
  const notes = element('div', '', 'notes')
  notes.append(...work.body.map(paragraph))
  const group = collectionInfo(work.title)
  const target = reference(work.title)
    ? work.title
    : group?.pieces.length === 1
      ? group.pieces[0].study
      : null
  if (target) {
    const open = element(
      'button',
      target === work.title ? 'Open study ↑' : 'Open ' + target + ' ↑',
      'open-study',
    )
    open.onclick = () => {
      const picker = document.getElementById('title')
      picker.value = target
      picker.dispatchEvent(new Event('change'))
      picker.focus({ preventScroll: true })
      document.getElementById('player').scrollIntoView({ block: 'center' })
    }
    notes.prepend(open)
  }
  details.append(summary, notes)
  return details
}

async function load() {
  const list = document.getElementById('list')
  const programmes = await (await fetch('collection/index.json')).json()
  const groups = await Promise.all(
    programmes.map(async (programme) => {
      const response = await fetch('collection/' + programme.file)
      if (!response.ok) throw Error(programme.file)
      return entries(await response.text(), programme)
    }),
  )
  const rows = groups.flat().map(row)
  list.replaceChildren(...rows)
  const buttons = document.querySelectorAll('#filters button')
  for (const button of buttons)
    button.onclick = () => {
      for (const b of buttons) b.setAttribute('aria-pressed', b === button)
      for (const r of rows)
        r.hidden = button.textContent !== 'All' && r.dataset.type !== button.textContent
    }
}

if (typeof document !== 'undefined')
  load().catch(() => {
    document.getElementById('list').textContent =
      'Could not load the collection. Serve this folder over HTTP and refresh.'
  })
