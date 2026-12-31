// The comparison room shares its pulse filter, clock and worker queue with the browser API.
import { brushes } from './playback.js'
import { mountSurface } from '../canvas.js'
import { pictureFor } from '../frames.js'
import { render, studyInfo } from './catalogue.js'
import { withPhotos } from './autumn-leaves/photos.js'
export { studies, studyInfo, collections, collectionInfo, placardFor } from './catalogue.js'

export function mountStudy(
  root,
  name,
  {
    reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches,
    values: initial = {},
    onError = console.error,
  } = {},
) {
  const info = studyInfo(name)
  if (!info) throw new RangeError('Unknown study ' + name)
  const workerURL = workerAddress()
  let last,
    disposed = false
  const surface =
    brushes[name]?.(root, reducedMotion, fail, true) ||
    mountSurface(
      root,
      name,
      reducedMotion,
      fail,
      render,
      workerURL,
      info.width,
      info.height,
      undefined,
      true,
    )
  const work = info.photos ? withPhotos(surface, info.photos, fail) : surface
  const { canvas } = work
  canvas.setAttribute('aria-label', name + ' after ' + info.artist)
  canvas.style.cssText = 'display:block;width:100%;height:100%;object-fit:contain'

  function dispose() {
    if (disposed) return
    disposed = true
    work.dispose()
  }

  function fail(error) {
    if (disposed) return
    dispose()
    onError(error)
  }

  function frame(t, pulses = [], values = {}) {
    if (disposed) return
    if (t !== null && !Number.isFinite(t)) throw new TypeError('Expected seconds or null')
    const reset = t === null || last == null || t < last
    const picture = pictureFor(
      info,
      t ?? 0,
      t === null ? [] : pulses,
      { ...initial, ...values },
      reset,
    )
    last = t
    try {
      work.draw(picture)
    } catch (error) {
      fail(error)
    }
  }

  frame(null)
  return { canvas, frame, dispose }
}

export function workerAddress() {
  return import.meta.studyWorker ?? new URL('./worker.js', import.meta.url)
}
