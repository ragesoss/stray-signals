import { combinePictures, createCanvasWorker, touchDisplay } from '../canvas.js'
import { span, height, margin } from './landscape.js'
import { movingPaint } from './river.js'

// The painter works in whole columns. Keep a little extra blank paper at
// the right so the view can follow the clock even during a long brush pass.
export function paperWorker({ top, rows }, post) {
  const paper = new OffscreenCanvas(span + margin, rows)
  const paint = movingPaint(paper.getContext('2d'), { top })
  return (data) => {
    if (data.prepare) return paint.prepare(data.prepare)
    const details = {}
    paint(data, details)
    const bitmap = paper.transferToImageBitmap()
    post({ bitmap, dataset: details.dataset }, [bitmap])
  }
}

function close(images) {
  for (const image of images) image?.close?.()
}

export function paperSurface(root, url, fail, playback) {
  const canvas = document.createElement('canvas')
  canvas.width = span
  canvas.height = height
  const cores = playback ? (globalThis.navigator?.hardwareConcurrency ?? 1) : 1
  const threaded =
    typeof Worker !== 'undefined' &&
    typeof globalThis.OffscreenCanvas?.prototype.transferToImageBitmap === 'function'
  const bands = !threaded || cores < 4 ? 1 : cores >= 8 ? 3 : 2
  const rows = height / bands
  const workers = []
  let images = [],
    incoming = [],
    waiting = 0
  let paper, paint, pending, context, take, left, target, shown

  function present() {
    if (!images.length) return
    const x = Math.min(target, left + margin)
    if (x === shown) return
    // Sample the last complete painting directly each time. Repeatedly
    // shifting the previously displayed canvas would soften the ink.
    context ??= canvas.getContext('2d', { alpha: false })
    for (let i = 0; i < images.length; i++) context.drawImage(images[i], left - x, i * rows)
    shown = x
    canvas.dataset.at = String(x)
  }

  function accept(next, dataset) {
    if (dataset?.take !== take) {
      close(next)
      return
    }
    close(images)
    images = next
    left = Number(dataset.at)
    shown = undefined
    present()
    if (canvas.dataset.scrollInk !== dataset.scrollInk) canvas.dataset.scrollInk = dataset.scrollInk
    if (canvas.dataset.scrollLoading) canvas.dataset.scrollLoading = ''
    if (!canvas.dataset.ready) canvas.dataset.ready = 'true'
  }

  function draw(frame) {
    if (!workers.length) {
      const details = {}
      paint(frame, details)
      accept([paper], details.dataset)
    } else if (waiting) {
      pending = combinePictures(pending, frame)
    } else {
      waiting = bands
      for (const worker of workers) worker.postMessage(frame)
    }
  }

  function dispose() {
    for (const worker of workers) {
      worker.onmessage = worker.onerror = worker.onmessageerror = null
      worker.terminate()
    }
    close(images)
    close(incoming)
    images = incoming = []
    pending = undefined
    canvas.remove()
  }

  // A brush lifts at the end of each scanline, so horizontal bands can
  // run independently. Only publish a frame when all bands have arrived.
  function start(i) {
    const worker = createCanvasWorker(url)
    workers.push(worker)
    worker.onerror = worker.onmessageerror = fail
    worker.onmessage = ({ data }) => {
      try {
        incoming[i] = data.bitmap
        if (--waiting) return
        accept(incoming, data.dataset)
        incoming = []
        if (pending) {
          const next = pending
          pending = undefined
          draw(next)
        }
      } catch (error) {
        fail(error)
      }
    }
    worker.postMessage({ paper: { top: i * rows, rows } })
  }
  if (threaded) {
    try {
      for (let i = 0; i < bands; i++) start(i)
    } catch (error) {
      dispose()
      throw error
    }
  } else {
    paper = document.createElement('canvas')
    paper.width = span + margin
    paper.height = height
    paint = movingPaint(paper.getContext('2d'))
  }

  root.append(canvas)
  return {
    canvas,
    bands,
    // Moving the view costs a blit. Rendering a new wash also has to
    // transfer a complete set of bitmaps from the painting workers.
    paintRate: playback && touchDisplay() ? 30 : undefined,
    draw,
    move(x) {
      target = x
      present()
    },
    prepare(data, transfer, band) {
      if (data.keys) {
        close(images)
        images = []
        pending = undefined
        take = String(data.take)
      }
      if (paint) paint.prepare(data)
      else if (data.keys) for (const worker of workers) worker.postMessage({ prepare: data })
      else workers[band].postMessage({ prepare: data }, transfer)
    },
    dispose,
  }
}
