import { sets } from './series.js'
export { sets }

const catalogue = new Map()
const inputs = Object.freeze(['bass', 'melody', 'chord', 'pluck', 'drum', 'clock'])
const control = Object.freeze({ key: 'drift', label: 'Drift', min: 0, max: 1.5, initial: 1 })
for (const [collection, entries] of sets) {
  for (const { paint, ...entry } of entries) {
    if (catalogue.has(entry.name)) throw Error('Duplicate study ' + entry.name)
    const credit = Object.freeze({ collection, artist: entry.artist, href: entry.href })
    const directions = entry.name === 'Licium Waves' ? Object.freeze(['up', 'down']) : undefined
    const info = Object.freeze({ inputs, ...entry, control, credit, directions })
    catalogue.set(info.name, { info, paint })
  }
}

export const studies = Object.freeze([...catalogue.keys()])

export function studyInfo(name) {
  return catalogue.get(name)?.info
}

export function render(ctx, name, reducedMotion) {
  return catalogue.get(name).paint(ctx, reducedMotion)
}

export const collections = Object.freeze([...sets.keys()])

export function collectionInfo(name) {
  const entries = sets.get(name)
  if (!entries) return
  return {
    name,
    artist: entries[0].artist,
    studies: entries.map(({ name }) => name),
    // Individual Harmongraph mounts are also exposed as patterns of the
    // same collection. Count each original print only once.
    pieces: entries
      .filter(
        ({ name }) =>
          !entries.some((entry) =>
            entry.patterns?.some((pattern) => entry.name + ' ' + pattern === name),
          ),
      )
      .flatMap(
        ({ name, patterns }) =>
          patterns?.map((pattern) => ({
            study: name,
            pattern,
            placard: placardFor(name, pattern),
          })) ?? [{ study: name, placard: placardFor(name) }],
      ),
  }
}

export function placardFor(name, pattern) {
  const info = studyInfo(name)
  if (!info) return
  if (pattern === undefined) return info
  if (!info.patterns?.includes(pattern)) return
  return { ...info, ...info.patternPlacards?.[pattern], pattern }
}

// Systems supports smaller drawing surfaces for the hundred-cell preview.
// Transfer the small pixel arrays, which can be reused for either ordering.
export const tileSize = 168
export function sampler(name, makeSheet) {
  const { width, height } = studyInfo(name)
  const w = name === 'Systems' ? 2 * tileSize : width
  const sheet = makeSheet(w, Math.round((w * height) / width))
  const paint = render(sheet.getContext('2d'), name, false)
  const h = Math.round((tileSize * height) / width)
  const tile = makeSheet(tileSize, h).getContext('2d', { willReadFrequently: true })
  tile.imageSmoothingQuality = 'high'
  return (frame) => {
    paint(frame)
    tile.drawImage(sheet, 0, 0, tileSize, h)
    return tile.getImageData(0, 0, tileSize, h)
  }
}
