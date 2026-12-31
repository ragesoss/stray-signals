import { createCanvasWorker, patternDisplay } from './canvas.js'

// The musical clock advances once. Each snapshot contains everything needed to
// draw that instant, including all earlier attacks that are still travelling.
// Keep at most one job per painter and one waiting snapshot for the whole view.
export function parallel(root, { width, height, score }, name, url, fail, presented) {
  // Hosts can pin a worker URL to a cached copy during mount. Later
  // painters need the same constructor even after that scope has ended.
  const Painter = Worker
  const count = navigator.hardwareConcurrency >= 8 ? 4 : 2
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const screen = canvas.getContext('2d')
  if (!screen) return
  const advance = score()
  const display = patternDisplay(canvas)
  const pool = []
  let serial = 0,
    shown = 0,
    pending
  // Several workers can finish in one display interval. Present one drawing
  // per refresh and hold at most one successor. Return pixel buffers to any
  // free worker once the canvas has taken a copy.
  const ready = []
  const buffers = []
  let request
  function present() {
    request = undefined
    if (!ready.length) return
    const { bitmap, id, pattern, blend } = ready.shift()
    shown = id
    try {
      screen.putImageData(bitmap, 0, 0)
    } catch (error) {
      fail(error)
      return
    }
    buffers.push(bitmap.data.buffer)
    display.show(pattern, blend)
    presented?.(display.blend)
    if (!canvas.dataset.ready) canvas.dataset.ready = 'true'
    if (ready.length) request = requestAnimationFrame(present)
  }
  function start() {
    const worker = createCanvasWorker(url, Painter)
    const lane = { worker, busy: false }
    pool.push(lane)
    worker.onerror = worker.onmessageerror = fail
    worker.onmessage = ({ data }) => {
      const { id, bitmap } = data
      lane.busy = false
      if (id > shown) {
        ready.push(data)
        ready.sort((a, b) => a.id - b.id)
        if (ready.length > 2) buffers.push(ready.shift().bitmap.data.buffer)
        request ??= requestAnimationFrame(present)
      } else buffers.push(bitmap.data.buffer)
      if (pending) {
        try {
          send(lane, pending)
        } catch (error) {
          fail(error)
        }
      }
    }
    worker.postMessage({ name, width, height })
    return lane
  }
  function send(lane, job) {
    pending = null
    lane.busy = true
    const buffer = buffers.pop()
    lane.worker.postMessage({ ...job, buffer }, buffer ? [buffer] : [])
  }
  function draw(frame) {
    const job = { id: ++serial, state: advance(frame) }
    if (frame.reset) {
      // Ignore in-flight work from the old timeline, including a late opening.
      shown = serial - 1
      for (const { bitmap } of ready) buffers.push(bitmap.data.buffer)
      ready.length = 0
    }
    const lane = pool.find((p) => !p.busy) ?? (pool.length < count ? start() : null)
    if (lane) send(lane, job)
    else pending = job
  }
  function dispose() {
    if (request != null) cancelAnimationFrame(request)
    for (const { worker } of pool) {
      worker.onmessage = worker.onerror = worker.onmessageerror = null
      worker.terminate()
    }
    pool.length = ready.length = buffers.length = 0
    pending = null
    canvas.remove()
  }
  root.append(canvas)
  return { canvas, display, draw, dispose }
}

// Both the browser API and Far afield can send a fully scored frame.
// The worker only needs the painter and a reusable output buffer.
export function snapshotFrame(paint, width, height, data) {
  const pixels = data.buffer ? new Uint32Array(data.buffer) : new Uint32Array(width * height)
  const details = {}
  const pattern = paint(data.state, pixels, false, details)
  const bitmap = new ImageData(new Uint8ClampedArray(pixels.buffer), width, height)
  self.postMessage({ id: data.id, pattern, blend: details.blend, bitmap }, [pixels.buffer])
}
