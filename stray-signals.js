// Browser API. Each mount owns a single canvas, its drawing state and any worker.
// The caller owns time, event selection, controls and layout.
import { mountLogo, marks, palettes } from './design/unison/logo.js'
import { inputs as logoInputs } from './design/unison/input.js'
import { patterns, rotation } from './entropy.js'
import { bindMelody } from './melody.js'
import { printMelody } from './print-melody.js'
import { patterns as flowPatterns, rotation as flowRotation } from './flow.js'
import { gartPrints, series } from './studies/series.js'
import { pictureFor } from './frames.js'
import { collectionIndex, labelsFor } from './placards.js'
import { study } from './art.js'
import { isDynamic, mountDynamic } from './surface.js'

const gart = 'https://github.com/igr/gart/blob/b1d72bb12787bf58975272a1e7d43d32d7f31dc3/arts/'
const publishedLicense = (spdx) => Object.freeze({ status: 'published', spdx })
const print = (path) => ({
  artist: 'Igor Spasić · Gȧrt',
  collection: 'Gȧrt',
  href: gart + path + '.png',
  sourceLicense: publishedLicense('BSD-2-Clause'),
})
const swirl = (work, path = '') => ({
  artist: 'Protonk',
  work,
  collection: 'Swirl',
  href: 'https://protonk.github.io/swirl/' + path,
  text: 'After Protonk · Swirl',
  sourceLicense: publishedLicense('MIT'),
})
const pair = ['bass', 'melody']
const full = [...pair, 'chord', 'pluck', 'drum', 'clock']
const melodyInputs = new Map([
  ['Entropy', printMelody],
  ['Flow', printMelody],
  ['Kaleidoblot', printMelody],
])
const catalogue = new Map()
const slider = (key, label) => Object.freeze({ key, label, min: 0, max: 1.5, initial: 1 })
function register(name, inputs, credit, key, label, choices, extra = []) {
  const control = key ? slider(key, label) : null
  catalogue.set(
    name,
    Object.freeze({
      name,
      ...choices,
      ...labelsFor(name, credit, choices?.patterns),
      inputs: Object.freeze(inputs),
      supportsMelody: melodyInputs.has(name),
      credit: Object.freeze({
        work: name,
        relation: 'adaptation',
        text: 'After ' + credit.artist,
        implementation: 'Stray Signals',
        sourceLicense: null,
        ...credit,
      }),
      control,
      controls: Object.freeze(control ? [control, ...extra] : []),
    }),
  )
}
register('SF12', [...pair, 'pluck'], print('sf/sf12'))
register('Glider', pair, swirl('Glider', 'glider/'))
register('In Passing', pair, swirl('In Passing'))
register('Overtone', full, print('retro/overtone'), 'lens', 'Refraction')
register(
  'Substrate',
  full,
  {
    artist: 'Jared S Tarbell',
    relation: 'interpretation',
    text: 'After Jared S Tarbell’s Substrate',
    href: 'https://www.jaredstarbell.com/algorithms/substrate/',
  },
  'pigment',
  'Pigment',
)
register('Aestus Lagoon', full, print('pixelmania/aestus-lagoon'), 'swell', 'Swell')

register(
  'Entropy',
  full,
  {
    artist: 'Akshay Nair',
    sourceLicense: publishedLicense('MIT'),
    href: 'https://ediblemonad.dev/creative-coding/entropy',
  },
  'drift',
  'Drift',
  { patterns, rotation },
  [slider('response', 'Response'), slider('melodyDepth', 'Melody bend')],
)
register(
  'Harmonium',
  full,
  {
    artist: 'Jeff Palmer',
    relation: 'interpretation',
    text: 'After Jeff Palmer’s Harmonium',
    href: 'https://jpalmer.dev/2022/07/harmonium/',
  },
  'breadth',
  'Breadth',
)
register(
  'Flow',
  full,
  {
    artist: 'Akshay Nair',
    sourceLicense: publishedLicense('MIT'),
    href: 'https://ediblemonad.dev/creative-coding/flow',
  },
  'drift',
  'Drift',
  { patterns: flowPatterns, rotation: flowRotation },
)

register(
  'Reflections',
  full,
  {
    artist: 'Akshay Nair',
    collection: 'Circles',
    sourceLicense: publishedLicense('MIT'),
    href: 'https://ediblemonad.dev/creative-coding/circles',
  },
  'drift',
  'Drift',
)

for (const entry of series) {
  const { name, artist, href, patterns, rotation = patterns } = entry
  const credit = { artist, href, sourceLicense: publishedLicense(entry.license) }
  if (gartPrints.includes(entry)) credit.collection = 'Gȧrt'
  else if (!patterns) Object.assign(credit, { collection: 'Licium', work: 'Licium' })
  const choices = patterns
    ? { patterns: Object.freeze([...patterns]), rotation: Object.freeze([...rotation]) }
    : name === 'Licium Waves'
      ? { directions: Object.freeze(['up', 'down']) }
      : {}
  if (entry.tuning) choices.tuning = entry.tuning
  if (entry.photos) {
    credit.text = 'Photographs by Sage Ross · CC BY-SA 2.0'
    credit.photographs = Object.freeze({
      album: entry.source,
      sources: Object.freeze(
        entry.photos.map((id) => 'https://www.flickr.com/photos/ragesoss/' + id),
      ),
    })
    credit.sourceLicense = Object.freeze({
      ...credit.sourceLicense,
      href: 'https://creativecommons.org/licenses/by-sa/2.0/',
    })
  }
  register(name, entry.inputs ?? full, credit, 'drift', 'Drift', choices)
}

register(
  'Soundings',
  full,
  {
    artist: 'Sage Ross',
    work: 'The Ruby Trader',
    href: 'https://github.com/ragesoss/therubytrader',
    text: 'After Sage Ross’s The Ruby Trader',
    sourceLicense: publishedLicense('MIT'),
  },
  'drift',
  'Pace',
)

register(
  'Light & Ink',
  logoInputs,
  {
    artist: 'Sage Ross',
    relation: 'original',
    text: 'Light & Ink by Sage Ross',
    href: 'https://github.com/ragesoss/stray-signals/tree/main/design/unison',
    sourceLicense: publishedLicense('BSD-2-Clause'),
  },
  null,
  null,
  { marks, palettes },
)

register(
  'The painted scroll',
  full,
  {
    artist: 'Lingdong Huang and Adam Hyland',
    work: '{Shan, Shui}* and Red Sky',
    href: 'https://lingdong-.github.io/shan-shui-inf/',
    text: 'After Lingdong Huang and Adam Hyland (Protonk)',
    sourceLicense: publishedLicense('MIT'),
  },
  'drift',
  'Pace',
)

export const studies = Object.freeze([...catalogue.keys()])
// Accept saved v0.2 selections without listing those experiments as Swirl titles.
const replacements = new Map([
  ['Tidal', 'Glider'],
  ['Epicycle', 'In Passing'],
])
export function studyInfo(name) {
  return catalogue.get(replacements.get(name) ?? name)
}

const groups = collectionIndex([...catalogue.values()])
export const collections = Object.freeze([...groups.keys()])
export function collectionInfo(name) {
  return groups.get(name)
}

export function placardFor(name, pattern) {
  const info = studyInfo(name)
  if (pattern === undefined) return info?.placard
  if (info?.patterns?.includes(pattern)) return info.patternPlacards[pattern]
}

export { pictureFor } from './frames.js'

const noBlend = Object.freeze([])

export function mountStudy(
  root,
  name,
  {
    reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches,
    onError = (error) => console.error(error),
    values: defaults = {},
    melody,
    quality = 'full',
    renderer = quality === 'playback' ? 'webgl2' : 'canvas',
  } = {},
) {
  const info = studyInfo(name)
  if (!info) throw new RangeError('Unknown study ' + name)
  name = info.name
  if (name === 'Light & Ink') {
    const logo = mountLogo(root, { values: defaults, reducedMotion, onError })
    return { ...logo, blend: noBlend, melody: null, setMelody() {} }
  }
  let work,
    observer,
    last,
    disposed = false
  const interpret = melodyInputs.get(name)
  const bind = (input) => (input && interpret ? bindMelody(input, interpret, reducedMotion) : null)
  let line = bind(melody)
  function setMelody(input) {
    if (disposed || !interpret) return
    line = bind(input)
    // Repaint a paused view without striking its last notes twice.
    if (last) {
      const picture = { ...last }
      delete picture.variation
      line?.apply(picture)
      last = picture
      try {
        work.draw(picture)
      } catch (error) {
        failed(error)
      }
    }
  }
  function dispose() {
    if (disposed) return
    disposed = true
    observer?.disconnect()
    work?.dispose()
  }
  function failed(error) {
    if (disposed) return
    dispose()
    onError(error)
  }
  function frame(t, pulses = [], values = {}) {
    if (disposed) return
    if (t !== null && !Number.isFinite(t)) throw new TypeError('Expected seconds or null')
    const stopped = t === null
    if (stopped && last?.stopped) return
    const reset = stopped || !last || last.stopped || t < last.t
    const picture = pictureFor(
      info,
      t ?? 0,
      stopped ? [] : pulses,
      stopped && last ? last.values : { ...defaults, ...values },
      reset,
    )
    line?.apply(picture)
    if (name === 'Soundings' && stopped) picture.stopped = true
    last = { ...picture, stopped, pulses: [], reset: false }
    try {
      work.draw(picture)
    } catch (error) {
      failed(error)
    }
  }
  try {
    work = isDynamic(name)
      ? mountDynamic(root, name, reducedMotion, failed, quality, renderer)
      : study(name).mount(root, { reducedMotion })
    const { canvas } = work
    canvas.style.cssText = 'display:block;width:100%;height:100%;object-fit:contain'
    // The print surfaces handle their own size. The two Swirl drawings
    // need a fresh backing store and repaint here even while paused.
    if (!isDynamic(name)) {
      const resize = () => work.resize(root.clientWidth, root.clientHeight, devicePixelRatio || 1)
      resize()
      observer = new ResizeObserver(() => {
        if (disposed) return
        try {
          resize()
          work.draw(last)
        } catch (error) {
          failed(error)
        }
      })
      observer.observe(root)
    }
    frame(null)
    return {
      canvas,
      get melody() {
        return line?.read() ?? null
      },
      setMelody,
      get blend() {
        return work.display?.blend ?? noBlend
      },
      frame,
      dispose,
    }
  } catch (error) {
    dispose()
    throw error
  }
}
