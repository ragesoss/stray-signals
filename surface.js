import { flow, flowWidth, flowHeight } from './flow.js'
import { plate } from './sf12.js'
import { overtone } from './overtone.js'
import { lagoon } from './lagoon.js'
import { substrate, paperWidth } from './substrate.js'

const paintings = {
  Flow: { paint: flow, width: flowWidth, height: flowHeight },
  SF12: { paint: plate, width: 1024 },
  Overtone: { paint: overtone, width: 1024 },
  Substrate: { paint: substrate, width: paperWidth },
  'Aestus Lagoon': { paint: lagoon, width: 1656 },
}

export function isDynamic(name) {
  return Object.hasOwn(paintings, name)
}

export function renderDynamic(context, name, reducedMotion) {
  if (!isDynamic(name)) throw Error('Unknown study ' + name)
  return paintings[name].paint(context, reducedMotion)
}

export function mountDynamic(root, name, reducedMotion, fail) {
  return mountSurface(
    root,
    name,
    reducedMotion,
    fail,
    renderDynamic,
    new URL('./stray-signals-worker.js', import.meta.url),
    paintings[name].width,
    paintings[name].height,
  )
}

// When the worker is behind, skip paints but preserve each pulse and
// its audible time. A reset discards everything from the previous run.
export function combinePictures(pending, frame) {
  if (!pending || frame.reset) return frame
  return {
    ...frame,
    reset: pending.reset,
    resetAt: pending.resetAt ?? (pending.reset ? pending.t : undefined),
    pulses: pending.pulses.concat(frame.pulses),
  }
}

export function mountSurface(
  root,
  name,
  reducedMotion,
  fail,
  renderPrint,
  workerURL,
  width = 1024,
  height = 1024,
) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  function showPattern(pattern) {
    if (typeof pattern === 'string' && pattern && canvas.dataset.pattern !== pattern)
      canvas.dataset.pattern = pattern
  }
  let worker,
    render,
    pending,
    busy = false
  if (canvas.transferControlToOffscreen && typeof Worker !== 'undefined') {
    worker = new Worker(workerURL, { type: 'module' })
    try {
      const surface = canvas.transferControlToOffscreen()
      worker.postMessage({ canvas: surface, name, reducedMotion }, [surface])
    } catch (error) {
      worker.terminate()
      throw error
    }
    worker.onmessageerror = worker.onerror = fail
    render = (frame) => {
      if (busy) pending = Array.isArray(frame.pulses) ? combinePictures(pending, frame) : frame
      else {
        busy = true
        worker.postMessage(frame)
      }
    }
    worker.onmessage = ({ data } = {}) => {
      showPattern(data)
      busy = false
      if (!canvas.dataset.ready) canvas.dataset.ready = 'true'
      if (pending) {
        const next = pending
        pending = null
        try {
          render(next)
        } catch (error) {
          fail(error)
        }
      }
    }
  } else {
    const paint = renderPrint(canvas.getContext('2d'), name, reducedMotion)
    render = (frame) => showPattern(paint(frame))
    canvas.dataset.ready = 'true'
  }
  root.append(canvas)
  return {
    canvas,
    resize() {},
    draw: render,
    dispose() {
      if (worker) {
        worker.onmessage = worker.onmessageerror = worker.onerror = null
        worker.terminate()
      }
      canvas.remove()
    },
  }
}
