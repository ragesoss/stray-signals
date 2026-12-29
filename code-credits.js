// Original files point to the artist's code. Local links open the unbundled
// study modules. The release places readable copies in web/source/.
import sources from './source-files.js'
import { gartPrints } from './studies/series.js'

function summary(rows) {
  const byLanguage = {}
  const files = []
  const seen = new Set()
  let lines = 0
  for (const [name, language, count, link] of rows) {
    const href = link ?? new URL((import.meta.sourceRoot ?? './') + name, import.meta.url).href
    if (seen.has(href)) continue
    seen.add(href)
    files.push(Object.freeze({ name, language, lines: count, href }))
    byLanguage[language] = (byLanguage[language] ?? 0) + count
    lines += count
  }
  return Object.freeze({
    lines,
    byLanguage: Object.freeze(byLanguage),
    files: Object.freeze(files),
  })
}

export function codeCredit({ original, adaptation }, shared = false) {
  return Object.freeze({
    original: summary(original),
    adaptation: summary(adaptation),
    shared,
  })
}

function together(names) {
  const files = names.map((name) => sources[name])
  return codeCredit({
    original: files.flatMap((source) => source.original),
    adaptation: files.flatMap((source) => source.adaptation),
  })
}

// The palette is shared across Gȧrt prints. Count it once in the collection,
// and keep the artist's individual sketch counts independent of the toolkit.
const series = new Map([
  ['Gȧrt', together(['SF12', 'Overtone', 'Aestus Lagoon', ...gartPrints.map((p) => p.name)])],
  ['Swirl', together(['Glider', 'In Passing'])],
  ['Circles', together(['Reflections'])],
  ['Licium', together(['Licium', 'Licium Waves'])],
])

export function codeFor(title, collection, href) {
  if (collection === 'Autumn leaves composite') return codeCredit(sources[collection], true)
  if (collection === 'Licium') return codeCredit(sources[title], true)
  if (series.has(title)) return series.get(title)
  if (
    [
      'Flow',
      'Entropy',
      'Harmongraph',
      'Constraints',
      'Kaleidoblot',
      'Fractals',
      'Systems',
    ].includes(collection)
  ) {
    const source = sources[collection]
    // Echoes has both a compute shader and its own Fennel driver. Flow's
    // three common modules belong to the series, outside the sketch counts.
    const stem = href.split('?')[0].split('/').pop().split('.')[0]
    const original = source.original.filter(([name]) => name.split('.')[0] === stem)
    return codeCredit({ original, adaptation: source.adaptation }, true)
  }
  const source = sources[title]
  if (collection === 'Gȧrt')
    return codeCredit({
      ...source,
      original: source.original.filter(([name]) => name !== 'RetroColors.kt'),
    })
  return codeCredit(source, collection === 'Swirl')
}
