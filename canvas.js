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

// A self-contained file opened from disk has an opaque origin. Chromium
// accepts a classic blob worker there. Normal module URLs still use imports.
export function createCanvasWorker(url, Painter = Worker) {
  const bundled = typeof url === 'string' && url.startsWith('blob:')
  return new Painter(url, { type: bundled ? 'classic' : 'module' })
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
    worker = createCanvasWorker(workerURL)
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
