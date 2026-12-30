import { createCanvasWorker } from '../canvas.js'
import { drawing, dimensions } from './drawings.js'
import { planFor } from './memory.js'

// Compile the same history on first play, on a seek and when changing
// canvases. A held rule can be played from the start against the same music.
export function view(canvas, { name, pulses, span, reduced, binding, plates }) {
  const plan = planFor(name, pulses, span, binding)
  const ctx = canvas.getContext('2d', { alpha: false })
  let previous,
    lock,
    held,
    cursor = 0
  const at = (t) => {
    const state = held ?? plan.at(t)
    return state.some((r) => r.weight > 0) ? state : undefined
  }
  const draw = drawing(ctx, name, at, reduced, pulses[0]?.score, plates)
  return ({ t, pin, rules }) => {
    const reset = previous == null || previous > t || pin !== lock
    if (reset) {
      cursor = 0
      lock = pin
      held = pin === 0 ? plan.home : rules
    }
    const start = cursor
    while (cursor < pulses.length && pulses[cursor].t <= t) ++cursor
    const layers = draw({ t, reset, resetAt: 0, pulses: pulses.slice(start, cursor) })
    previous = t
    return layers
  }
}

// Keep one outstanding paint. A missed frame loses neither the rule change
// nor the intervening performance. Switching studies discards the old worker.
export function mount(root, options, failed, onBlend) {
  const canvas = document.createElement('canvas')
  ;[canvas.width, canvas.height] = dimensions(options)
  canvas.setAttribute('aria-label', options.name + ' responding to the music')
  root.replaceChildren(canvas)
  let worker, paint, busy, latest, request, closed
  function ready() {
    if (closed) return
    busy = false
    root.removeAttribute('aria-busy')
    if (latest) send(latest)
  }
  function send(frame) {
    if (busy) {
      latest = frame
      return
    }
    busy = true
    latest = null
    if (worker) worker.postMessage(frame)
    else
      request = requestAnimationFrame(() => {
        try {
          const layers = paint(frame)
          if (layers) onBlend?.(layers)
        } catch (error) {
          failed(error)
        }
        ready()
      })
  }
  root.setAttribute('aria-busy', 'true')
  if (canvas.transferControlToOffscreen && typeof Worker !== 'undefined') {
    worker = createCanvasWorker(new URL('./paint.js', import.meta.url))
    const offscreen = canvas.transferControlToOffscreen()
    worker.onmessage = ({ data }) => {
      if (!closed && data) onBlend?.(data)
      ready()
    }
    worker.onerror = failed
    worker.postMessage({ canvas: offscreen, options }, [offscreen])
  } else paint = view(canvas, options)
  return {
    send,
    dispose() {
      closed = true
      cancelAnimationFrame(request)
      worker?.terminate()
    },
  }
}
