// Browser API. Each mount owns a single canvas, its drawing state and any worker.
// The caller owns time, event selection, controls and layout.
import { patterns, rotation } from './flow.js'
import { patternChoice } from './patterns.js'
import { study } from './art.js'
import { isDynamic, mountDynamic } from './surface.js'

const gart = 'https://github.com/igr/gart/blob/b1d72bb12787bf58975272a1e7d43d32d7f31dc3/arts/'
const print = (path) => ({ artist: 'Igor Spasić · Gȧrt', href: gart + path + '.png' })
const pair = ['bass', 'melody']
const full = [...pair, 'chord', 'pluck', 'drum', 'clock']
const catalogue = new Map()
function register(name, inputs, credit = null, key, label, choices) {
  catalogue.set(
    name,
    Object.freeze({
      name,
      ...choices,
      inputs: Object.freeze(inputs),
      credit: credit && Object.freeze(credit),
      control: key ? Object.freeze({ key, label, min: 0, max: 1.5, initial: 1 }) : null,
    }),
  )
}
register('SF12', [...pair, 'pluck'], print('sf/sf12'))
register('Tidal', pair)
register('Epicycle', pair)
register('Overtone', full, print('retro/overtone'), 'lens', 'Refraction')
register(
  'Substrate',
  full,
  {
    artist: 'Jared S Tarbell',
    href: 'https://www.jaredstarbell.com/algorithms/substrate/',
  },
  'pigment',
  'Pigment',
)
register('Aestus Lagoon', full, print('pixelmania/aestus-lagoon'), 'swell', 'Swell')

register(
  'Flow',
  full,
  {
    artist: 'Akshay Nair',
    text: 'After Akshay Nair',
    work: 'Flow',
    relation: 'adaptation',
    implementation: 'Stray Signals',
    sourceLicense: Object.freeze({ status: 'published', spdx: 'MIT' }),
    href: 'https://ediblemonad.dev/creative-coding/flow',
  },
  'drift',
  'Drift',
  { patterns, rotation },
)

export const studies = Object.freeze([...catalogue.keys()])
export function studyInfo(name) {
  return catalogue.get(name)
}

// Copy only defined signal fields. A host event may carry arbitrary non-cloneable
// data, and the renderer may be running in a worker.
const localNames = { bass: 'flare', melody: 'reply', pluck: 'knock' }
const legacyInputs = new Set(['Tidal', 'Epicycle', 'SF12'])
export function pictureFor(info, t, pulses, values, reset) {
  const due = []
  for (const pulse of pulses) {
    if (!info.inputs.includes(pulse?.name)) continue
    const { name, t: at = t, amount = 1, beats = 1, pitch, duration, source } = pulse
    if (!Number.isFinite(at) || at > t) continue
    if (name === 'clock') {
      if (Number.isFinite(beats) && beats > 0) due.push({ name, t: at, beats })
      continue
    }
    if (!Number.isFinite(amount) || amount <= 0) continue
    const hit = {
      name: legacyInputs.has(info.name) ? localNames[name] : name,
      t: at,
      amount: Math.min(amount, 1),
      source: typeof source === 'string' ? source : name,
    }
    if (Number.isFinite(pitch)) hit.pitch = pitch
    if (Number.isFinite(duration) && duration >= 0) hit.duration = duration
    due.push(hit)
  }
  due.sort((a, b) => a.t - b.t)
  const picture = { t, reset, pulses: due, values: {} }
  if (info.control) {
    const { key, min, max, initial } = info.control
    const value = values[key]
    picture.values[key] = Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : initial
  }
  if (info.patterns) {
    const selected = patternChoice(values.pattern, info.patterns)
    if (selected) picture.values.pattern = selected
  }
  return picture
}

export function mountStudy(
  root,
  name,
  {
    reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches,
    onError = (error) => console.error(error),
    values: defaults = {},
  } = {},
) {
  const info = studyInfo(name)
  if (!info) throw new RangeError('Unknown study ' + name)
  let work,
    observer,
    last,
    disposed = false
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
    last = { ...picture, stopped, pulses: [], reset: false }
    try {
      work.draw(picture)
    } catch (error) {
      failed(error)
    }
  }
  try {
    work = isDynamic(name)
      ? mountDynamic(root, name, reducedMotion, failed)
      : study(name).mount(root, { reducedMotion })
    const { canvas } = work
    canvas.style.cssText = 'display:block;width:100%;height:100%;object-fit:contain'
    // The fixed-resolution studies resize with CSS alone. The two responsive
    // drawings need a fresh backing store and a repaint, even while paused.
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
    return { canvas, frame, dispose }
  } catch (error) {
    dispose()
    throw error
  }
}
