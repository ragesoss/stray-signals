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

// A touch screen can have several device pixels per CSS pixel. Budget
// sustained playback separately from a still print or a full-size export.
export function touchDisplay() {
  return globalThis.matchMedia?.('(any-pointer: coarse)').matches === true
}

// A study can show the construction of its opening print while it grows.
// Keep the first frame pending so the host still batches notes in order.
export function paintWorkerFrame(paint, frame) {
  if (paint.opening) {
    const until = performance.now() + 24
    while (!paint.opening.next().done) {
      if (performance.now() >= until) {
        setTimeout(paintWorkerFrame, 0, paint, frame)
        return
      }
    }
    delete paint.opening
  }
  const details = {}
  const pattern = paint(frame, details)
  self.postMessage(
    details.dataset
      ? { dataset: details.dataset }
      : typeof pattern === 'string'
        ? { pattern, blend: details.blend }
        : null,
  )
}

function publish(canvas, fields) {
  if (!fields) return
  for (const [key, value] of Object.entries(fields)) {
    if (canvas.dataset[key] !== value) canvas.dataset[key] = value
  }
}

// Publish an immutable snapshot only when the corresponding pixels arrive.
// A skipped paint (e.g. a reduced-motion hold) leaves the last label intact.
export function patternDisplay(canvas) {
  let blend = Object.freeze([])
  return {
    get blend() {
      return blend
    },
    show(pattern, layers) {
      if (typeof pattern !== 'string' || !pattern) return
      if (canvas.dataset.pattern === pattern) {
        if (!layers && blend.length === 1) return
        if (
          layers?.length === blend.length &&
          layers.every(
            ({ pattern, weight }, i) => pattern === blend[i].pattern && weight === blend[i].weight,
          )
        )
          return
      }
      blend = Object.freeze((layers ?? [{ pattern, weight: 1 }]).map(Object.freeze))
      if (canvas.dataset.pattern !== pattern) canvas.dataset.pattern = pattern
    },
  }
}

// These drawings use vector coordinates throughout. Size the paper once
// for full screen, so moving into it preserves accumulated ink and doesn't
// require replaying the performance in the worker.
const vectorPrints = new Set([
  'Harmonium',
  'Overtone',
  'Licium',
  'Licium Waves',
  'Rects Over',
  'Constraints',
  'Pale Circles',
])

export function paperSize(root, name, width, height) {
  if (!vectorPrints.has(name)) return [width, height]
  const screen = globalThis.screen
  const side = Math.max(
    Math.min(root.clientWidth || 0, root.clientHeight || 0),
    Math.min(screen?.width || 0, screen?.height || 0),
  )
  const pixels = Math.ceil(side * (touchDisplay() ? 1 : globalThis.devicePixelRatio || 1))
  const size = Math.max(width, Math.min(2160, pixels))
  return [size, size]
}

export function drawingContext(canvas, scale = 1) {
  const ctx = canvas.getContext('2d')
  if (scale !== 1) ctx.scale(scale, scale)
  return ctx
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
  combine = combinePictures,
  playback = false,
) {
  const canvas = document.createElement('canvas')
  const size = playback ? paperSize(root, name, width, height) : [width, height]
  canvas.width = size[0]
  canvas.height = size[1]
  const scale = canvas.width / width
  const display = patternDisplay(canvas)
  let worker,
    render,
    prepare,
    release,
    pending,
    busy = false
  if (canvas.transferControlToOffscreen && typeof Worker !== 'undefined') {
    worker = createCanvasWorker(workerURL)
    try {
      const surface = canvas.transferControlToOffscreen()
      worker.postMessage({ canvas: surface, name, reducedMotion, scale }, [surface])
    } catch (error) {
      worker.terminate()
      throw error
    }
    worker.onmessageerror = worker.onerror = fail
    prepare = (data, transfer) => worker.postMessage({ prepare: data }, transfer)
    render = (frame) => {
      if (busy) pending = Array.isArray(frame.pulses) ? combine(pending, frame) : frame
      else {
        busy = true
        worker.postMessage(frame)
      }
    }
    worker.onmessage = ({ data } = {}) => {
      display.show(typeof data === 'string' ? data : data?.pattern, data?.blend)
      publish(canvas, data?.dataset)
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
    const paint = renderPrint(drawingContext(canvas, scale), name, reducedMotion)
    release = paint.dispose
    prepare = (data) => paint.prepare(data)
    render = (frame) => {
      const details = {}
      const pattern = paint(frame, details)
      display.show(pattern, details.blend)
      publish(canvas, details.dataset)
      if (!canvas.dataset.ready) canvas.dataset.ready = 'true'
    }
    if (!paint.prepare) canvas.dataset.ready = 'true'
  }
  root.append(canvas)
  return {
    canvas,
    display,
    prepare,
    resize() {},
    draw: render,
    dispose() {
      if (worker) {
        worker.onmessage = worker.onmessageerror = worker.onerror = null
        worker.terminate()
      }
      release?.()
      canvas.remove()
    },
  }
}
