import { createCanvasWorker } from '../canvas.js'
import { score, duration } from './score.js'
import { mapBuffers, relief } from './relief.js'

// The main thread scores every attack. The drawing worker may skip snapshots,
// and a second worker raises the next island while this one recedes.
export function soundings(surface, root, url, reduced, fail) {
  const read = score(reduced)
  let latest,
    current,
    requested,
    ready,
    worker,
    observer,
    disposed = false
  const size = () => {
    const aspect = root.clientHeight ? root.clientWidth / root.clientHeight : 1
    return Math.round(512 * Math.min(3, Math.max(0.94, aspect))) * 2
  }
  let width = size()
  function request(seed) {
    if (!worker || requested || !seed || ready?.seed === seed) return
    requested = seed
    worker.postMessage({ raise: seed })
  }
  function show() {
    if (!latest || disposed) return
    if (current !== latest.seed) {
      if (!worker) ready = relief(latest.seed)
      if (ready?.seed !== latest.seed) {
        // A large seek can jump past the whole return trip. Leave an empty
        // sea on screen until the new terrain catches up to the score.
        if (!surface.canvas.dataset.loading) {
          surface.canvas.dataset.loading = 'true'
          if (current) surface.draw({ ...latest, seed: current, position: 0, width })
        }
        request(latest.seed)
        return
      }
      surface.prepare(ready, mapBuffers(ready))
      current = ready.seed
      ready = null
    }
    if (surface.canvas.dataset.loading) delete surface.canvas.dataset.loading
    surface.draw({ ...latest, width })
    request(latest.next)
  }
  function resize() {
    const next = size()
    if (width === next) return
    width = next
    try {
      show()
    } catch (error) {
      fail(error)
    }
  }
  function dispose() {
    if (disposed) return
    disposed = true
    observer?.disconnect()
    if (worker) {
      worker.onmessage = worker.onmessageerror = worker.onerror = null
      worker.terminate()
    }
    ready = latest = null
    surface.dispose()
  }
  try {
    if (typeof Worker !== 'undefined') {
      worker = createCanvasWorker(url)
      worker.onerror = worker.onmessageerror = fail
      worker.onmessage = ({ data }) => {
        requested = null
        ready = data
        // During a seek the requested island can change before the reply.
        // Only install the map matching the latest host frame.
        if (current !== latest.seed) {
          try {
            show()
          } catch (error) {
            fail(error)
          }
        } else request(latest.next)
      }
    }
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(resize)
      observer.observe(root)
    }
  } catch (error) {
    dispose()
    throw error
  }
  return {
    canvas: surface.canvas,
    resize,
    dispose,
    draw(frame) {
      const state = read(frame)
      if (reduced && latest?.seed === state.seed) return
      if (frame.stopped || (!frame.t && ['paused', 'stopped'].includes(frame.state))) {
        state.position = duration
      }
      latest = state
      show()
    },
  }
}
