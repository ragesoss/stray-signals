// The example and gallery use only the public code summary. No source is
// fetched until a reader chooses a file.
function count(lines, language) {
  return lines.toLocaleString('en') + (lines === 1 ? ' line of ' : ' lines of ') + language
}

function link(file) {
  const a = document.createElement('a')
  a.href = file.href
  a.target = '_blank'
  a.rel = 'noopener noreferrer'
  a.textContent = file.name + ' ↗'
  return a
}

export function showOriginal(root, card, credit, prefix = '') {
  if (card.sources) {
    const files = document.createElement('div')
    showCode(files, card.code.original, prefix)
    const list = document.createElement('ul')
    list.className = 'source-credits'
    for (const source of card.sources) {
      const item = document.createElement('li')
      item.append(source.role + ' · ', link(source))
      list.append(item)
    }
    root.replaceChildren(list, files)
    return
  }
  if (credit?.relation === 'original') {
    root.replaceChildren(link({ href: card.href, name: 'How the marks are drawn' }))
    return
  }
  const photos = credit?.photographs
  if (!photos) return showCode(root, card.code.original, prefix)
  const file = prefix
    ? { href: credit.sourceLicense.href, name: credit.sourceLicense.spdx }
    : { href: photos.album, name: photos.sources.length + ' photographs' }
  root.replaceChildren(link(file))
}

export function showCode(root, source, prefix = '') {
  const { byLanguage, files } = source
  if (!files.length) {
    root.replaceChildren('Independent implementation from the artist’s description')
    return
  }
  const totals = Object.entries(byLanguage).map(([language, lines]) => count(lines, language))
  const label = (prefix ? prefix + ' · ' : '') + totals.join(' + ')
  if (files.length === 1) {
    const a = link(files[0])
    a.textContent = label + ' ↗'
    a.title = 'Read ' + files[0].name
    root.replaceChildren(a)
    return
  }
  const details = document.createElement('details')
  const summary = document.createElement('summary')
  summary.textContent = label + ' · ' + files.length + ' files'
  const list = document.createElement('ul')
  for (const file of files) {
    const item = document.createElement('li')
    item.append(link(file), ' · ' + count(file.lines, file.language))
    list.append(item)
  }
  details.append(summary, list)
  root.replaceChildren(details)
}
