// The local gallery includes studies still in development.
import { original, prints } from './gart.js'
import { studies, studyInfo } from './stray-signals.js'
export { mountPrint as mountGallery } from './gart.js'

export const catalogue = ['Tidal', 'Epicycle', ...Object.keys(prints), 'Substrate', 'Flow']
export const galleryControls = Object.fromEntries(
  studies.filter((name) => studyInfo(name).control).map((name) => [name, studyInfo(name).control]),
)

export function reference(name) {
  if (name === 'Substrate' || name === 'Flow') return studyInfo(name).credit
  if (Object.hasOwn(prints, name)) return { artist: 'Igor Spasić · Gȧrt', href: original(name) }
  return null
}
