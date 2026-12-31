import { createCanvasWorker, paperSize } from '../canvas.js'
import { mountEntropyGL } from '../entropy-gl.js'
import { mountFlowGL } from '../flow-gl.js'
import { mountKaleidoblotGL } from '../studies/kaleidoblot/gl.js'
import { layersOf } from '../patterns.js'
import { parallel } from '../parallel.js'
import { papers } from './paper.js'
import { drawing, dimensions, printScore } from './drawings.js'
import { planFor } from './memory.js'

// Compile the same history on first play, on a seek and when changing
// canvases. A held rule can be played from the start against the same music.
function timeline({ name, pulses, span, binding, mode, phrases }, makeDraw) {
  const plan = planFor(name, pulses, span, binding, mode, phrases)
  let previous,
    lock,
    held,
    cursor = 0
  const at = (t) => {
    const state = held ?? plan.at(t)
    return state.some((r) => r.weight > 0) ? state : undefined
  }
  const draw = makeDraw(at, pulses[0]?.score)
  return ({ t, pin, rules, values }) => {
    const reset = previous == null || previous > t || pin !== lock
    if (reset) {
      cursor = 0
      lock = pin
      held = pin === 0 ? plan.home : rules
    }
    const start = cursor
    while (cursor < pulses.length && pulses[cursor].t <= t) ++cursor
    const layers = draw({ t, reset, resetAt: 0, values, pulses: pulses.slice(start, cursor) })
    previous = t
    return layers
  }
}

export function view(canvas, options) {
  const { name, reduced, plates, mode, phrases } = options
  const ctx = canvas.getContext('2d', { alpha: false })
  return timeline(options, (at, chart) =>
    drawing(ctx, name, at, reduced, chart, plates, mode, phrases),
  )
}

// Share the musical timeline with the Canvas renderer. A change of
// resolution (or a PNG export) can reprint the last state without a seek.
const printers = { Kaleidoblot: mountKaleidoblotGL, Flow: mountFlowGL, Entropy: mountEntropyGL }
function playPrint(root, options, url, failed, onBlend) {
  const { name, reduced, mode, phrases, pulses } = options
  if (!printers[name] || options.plates?.length) return
  // The experimental eddies use a custom launch and field function.
  if (name === 'Flow' && (!pulses[0]?.score || mode === 'eddies')) return
  const score = () => (frame) => frame.state
  let work = printers[name](root, reduced, failed, true, score())
  if (
    !work &&
    name === 'Kaleidoblot' &&
    !reduced &&
    typeof Worker !== 'undefined' &&
    typeof ImageData !== 'undefined' &&
    navigator.hardwareConcurrency >= 4
  ) {
    const [width, height] = dimensions(options)
    const { patterns } = papers[name]
    work = parallel(root, { width, height, score }, name, url, failed, (blend) => {
      root.removeAttribute('aria-busy')
      onBlend?.(blend.map(({ pattern, weight }) => ({ id: patterns.indexOf(pattern) + 1, weight })))
    })
  }
  if (!work) return
  work.canvas.setAttribute('aria-label', name + ' responding to the music')
  const send = timeline(options, (at, chart) => {
    const advance = printScore(name, at, reduced, chart, mode, phrases)
    return (frame) => {
      const state = advance(frame)
      work.draw({ state, reset: frame.reset })
      if (work.repaint) {
        root.removeAttribute('aria-busy')
        onBlend?.(layersOf(state))
      }
    }
  })
  return { send, dispose: work.dispose, repaint: work.repaint }
}

// Keep one outstanding paint. A missed frame loses neither the rule change
// nor the intervening performance. Switching studies discards the old worker.
export function mount(root, options, failed, onBlend) {
  root.replaceChildren()
  root.setAttribute('aria-busy', 'true')
  const url = new URL('./paint.js', import.meta.url)
  const print = playPrint(root, options, url, failed, onBlend)
  if (print) return print
  const canvas = document.createElement('canvas')
  ;[canvas.width, canvas.height] = paperSize(root, options.name, ...dimensions(options))
  canvas.setAttribute('aria-label', options.name + ' responding to the music')
  root.append(canvas)
  let worker, paint, busy, latest, request, closed
  function ready() {
    if (closed) return
    busy = false
    if (latest) send(latest)
    root.removeAttribute('aria-busy')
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
  if (canvas.transferControlToOffscreen && typeof Worker !== 'undefined') {
    worker = createCanvasWorker(url)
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
