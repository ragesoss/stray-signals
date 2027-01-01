// Optional research and evaluation add-on. See README.md before mounting.
// One active worker cost about 550–620 MiB of browser RSS on desktop.
import { listener, loopScore } from './listen.js'

export const studyInfo = (name) =>
  name === 'Evolving covers' ? { name, supportsMelody: true } : null

// For a build-time browser. Keep pickups in their original order for the
// initial drawing, even when they sound at the end of a repeating score.
export async function openingPNG(score) {
  let view
  try {
    return await new Promise((resolve, reject) => {
      view = mountStudy(document.createElement('div'), 'Evolving covers', {
        melody: { written: loopScore(score), canonical: score },
        reducedMotion: true,
        onError: reject,
        onOpening(canvas) {
          canvas.toBlob((blob) =>
            blob ? resolve(blob) : reject(Error('Could not encode the cover')),
          )
        },
      })
    })
  } finally {
    view?.dispose()
  }
}

export function mountStudy(
  root,
  name,
  {
    melody,
    onError = console.error,
    reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches,
    onOpening = () => {},
    onPaint = () => {},
    onState = () => {},
    createListener = listener,
    values: defaults = {},
    isPlaying = () => false,
  } = {},
) {
  if (!studyInfo(name)) throw RangeError('Unknown experimental study')
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  canvas.setAttribute('aria-label', 'Evolving cover')
  const ctx = canvas.getContext('2d')
  root.append(canvas)
  let worker,
    disposed = false,
    version = 0,
    input,
    line,
    opening,
    previous,
    queued,
    waiting,
    active
  let lastKey = '',
    previousSample = -Infinity,
    printed = -Infinity,
    previousMarks
  // The next inference can take longer when the remembered turn changes.
  // Crossfade only two finished prints. Seeking and exporting are exact.
  let veil, fade
  function settle() {
    fade?.cancel()
    fade = null
  }
  function present(pixels, meta) {
    if (meta.t != null && !meta.still && opening && !reducedMotion && isPlaying()) {
      if (!veil) {
        veil = canvas.cloneNode()
        veil.removeAttribute('aria-label')
        veil.setAttribute('aria-hidden', 'true')
        veil.style.opacity = '0'
        veil.style.pointerEvents = 'none'
        root.append(veil)
      }
      const over = veil.getContext('2d')
      over.globalAlpha = 1 - Number(getComputedStyle(veil).opacity)
      over.drawImage(canvas, 0, 0)
      settle()
      fade = veil.animate([{ opacity: 1 }, { opacity: 0 }], 210)
    } else settle()
    ctx.putImageData(new ImageData(pixels, 256, 256), 0, 0)
    onPaint(canvas, meta)
  }
  function fail(e) {
    if (disposed) return
    worker?.terminate()
    worker = null
    active = queued = waiting = null
    if (opening) present(opening, { still: true })
    onError(e)
  }
  function flush() {
    if (disposed || active || (!waiting && !queued)) return
    if (!worker) {
      try {
        worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' })
      } catch (error) {
        // Let the caller retain its mount before onError can dispose it.
        queueMicrotask(() => fail(error))
        return
      }
      worker.onmessageerror = fail
      worker.onerror = fail
      worker.onmessage = ({ data }) => {
        if (disposed || !active) return
        const job = active
        active = null
        if (job.id === version) {
          if (data.error) {
            fail(Error(data.error))
            return
          }
          if (data.opening) {
            opening = data.opening
            present(opening, data)
            onOpening(canvas, data.weights, data.ms)
          } else present(data.pixels, { ms: data.ms, reuse: data.reuse, t: job.t })
        }
        flush()
      }
    }
    // Loading an opening always precedes its newest pending performance.
    if (waiting) {
      active = waiting
      waiting = null
    } else {
      active = queued
      queued = null
    }
    worker.postMessage(active)
  }
  function reset() {
    settle()
    version++
    queued = waiting = null
    previous = undefined
    previousSample = printed = -Infinity
    previousMarks = null
    lastKey = ''
    line = input ? createListener(input) : null
    if (!input) {
      ctx.clearRect(0, 0, 256, 256)
      return
    }
    if (opening) present(opening, { still: true })
    else waiting = { id: version, score: input.canonical ?? input.written }
    flush()
  }
  function setMelody(next) {
    if (disposed) return
    input = next ? structuredClone(next) : null
    opening = null
    ctx.clearRect(0, 0, 256, 256)
    reset()
  }
  function frame(t, pulses = [], values = {}) {
    if (disposed || !line) return
    if (t === null) {
      reset()
      return
    }
    if (!Number.isFinite(t)) throw TypeError('Pass seconds or null')
    if (t < previous) reset()
    previous = t
    // Every due event reaches the listener, even while inference is busy.
    line.hear(pulses)
    const state = line.at(t)
    onState(state)
    const {
      mode = 'both',
      effect = 'drift',
      strength = 1,
      steer = true,
    } = { ...defaults, ...values }
    const opts = { mode, effect, strength, steer }
    const still =
      reducedMotion ||
      mode === 'clean' ||
      (!state.hit && !state.amount) ||
      (mode === 'recent' && !state.hit) ||
      (mode === 'memory' && !state.deep.amount)
    if (still) {
      if (lastKey !== 'still') {
        queued = null
        if (active?.state) version++
        if (opening) present(opening, { still: true, t })
        lastKey = 'still'
        printed = -Infinity
        previousMarks = null
      }
      return
    }
    if (!worker) return
    // The default sleeve is a sequence of occasional prints. During a
    // faithful repeat the same marks stay up, even if the band changes.
    const interval = values.interval ?? defaults.interval ?? 6
    if (interval > 0 && !values.force && (t - printed < interval || state.marks === previousMarks))
      return
    const sample = Math.floor(t * 10 + 1e-6)
    if (previousSample === sample && !pulses.length && !values.force) return
    previousSample = sample
    const key =
      mode === 'memory'
        ? JSON.stringify(state.deep.marks)
        : [sample, state.hit, state.amount, mode, effect, steer, strength].join('/')
    if (lastKey === key && !values.force) return
    lastKey = key
    previousMarks = state.marks
    printed = t
    if (steer && values.sound)
      state.sound = typeof values.sound === 'function' ? values.sound() : values.sound
    if (values.delta) state.delta = values.delta
    queued = { id: version, state, options: opts, t }
    flush()
  }
  function dispose() {
    disposed = true
    worker?.terminate()
    queued = waiting = active = null
    worker = input = line = opening = previousMarks = null
    settle()
    veil?.remove()
    canvas.remove()
  }
  if (melody) setMelody(melody)
  return {
    frame,
    setMelody,
    settle,
    get melody() {
      return line?.read() ?? null
    },
    dispose,
    get busy() {
      return Boolean(active || waiting || queued)
    },
  }
}
