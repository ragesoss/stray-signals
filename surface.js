import { plate } from './sf12.js'

export function mountPlate(root, reducedMotion, fail) {
  return mountSurface(
    root,
    'SF12',
    reducedMotion,
    fail,
    (context) => plate(context, reducedMotion),
    new URL('./stray-signals-worker.js', import.meta.url),
  )
}

// When the worker is behind, skip paints but preserve each collision and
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
) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = 1024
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
      if (busy) pending = name === 'SF12' ? combinePictures(pending, frame) : frame
      else {
        busy = true
        worker.postMessage(frame)
      }
    }
    worker.onmessage = () => {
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
    render = renderPrint(canvas.getContext('2d'), name, reducedMotion)
    canvas.dataset.ready = 'true'
  }
  root.append(canvas)
  return {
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
