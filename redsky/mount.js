import { combinePictures, createCanvasWorker } from '../canvas.js'
import { illustrator, span, strip, unmarked } from './landscape.js'
import { presets } from './palettes.js'
import { conductor } from './current.js'

const seekGap = 12

// All time and notes come from the host. Resolve the colour at each onset
// before worker backpressure can combine two different musical sections.
export function scrollScore(reduced) {
  let music, last, x, origin, color, pace
  return ({ t, pulses, values, reset }) => {
    const speed = reduced ? 0 : 32 * (values.drift ?? 1)
    const mode = values.colorBy ?? 'phrase'
    if (reset || !music) {
      music = conductor()
      // A host may attach at a late timestamp with notes from before the
      // seek. Do not queue an entire recording's worth of unseen paper.
      pulses = pulses.filter((p) => p.t >= t - seekGap)
      last = origin = Math.min(t, pulses[0]?.t ?? t)
      x = 0
      color = pace = undefined
    }
    const due = []
    function advance(at) {
      const dt = Math.max(0, at - last)
      x += speed * dt
      last += dt
    }
    function send(name, data) {
      due.push({ name, x, t: last - origin, ...data })
    }
    function choose() {
      const id = Number.isInteger(mode) ? mode : music.pick(mode)
      if (id === color) return
      color = id
      send('well', { id })
    }
    choose()
    if (pace !== speed) {
      send('speed', { stationary: !speed })
      pace = speed
    }
    for (const p of pulses) {
      if (p.name === 'clock') continue
      advance(p.t ?? t)
      music.hear(p)
      choose()
      if ((p.name === 'melody' || p.name === 'bass') && p.amount !== 0)
        send(p.name, { pitch: p.pitch, amount: p.amount })
    }
    advance(t)
    return { t: last - origin, x, pulses: due, stationary: !speed, reset, color }
  }
}

// Split the raster in the terrain worker, then transfer the buffers through
// the host unchanged. A painter never needs another band's strip.
export function splitTile({ washes, ...layers }, count) {
  return Array.from({ length: count }, (_, band) => {
    const part = (a) => a.slice((a.length * band) / count, (a.length * (band + 1)) / count)
    const tile = { washes: washes.map(part) }
    for (const [key, array] of Object.entries(layers)) tile[key] = part(array)
    return tile
  })
}

// All workers use the kit's one worker URL, including in the offline player.
export function stripPainter(post) {
  let make
  return ({ seed, offset, keys, bands }) => {
    if (seed != null) make = illustrator(seed)
    const tile = make(offset, keys)
    if (bands > 1) {
      const pieces = splitTile(tile, bands)
      post(pieces, pieces.flatMap(tileBuffers))
    } else post(tile, tileBuffers(tile))
  }
}
function tileBuffers({ washes, ...rest }) {
  return [...washes, ...Object.values(rest)].map((a) => a.buffer)
}

function generator(url, receive, fail) {
  if (typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined') {
    const worker = createCanvasWorker(url)
    worker.onmessage = ({ data }) => receive(data)
    worker.onerror = worker.onmessageerror = fail
    return { next: (scroll) => worker.postMessage({ scroll }), dispose: () => worker.terminate() }
  }
  const paint = stripPainter(receive)
  let timer
  return {
    next(data) {
      timer = setTimeout(() => {
        try {
          paint(data)
        } catch (error) {
          fail(error)
        }
      }, 0)
    },
    dispose: () => clearTimeout(timer),
  }
}

export function mountScroll(surface, url, reduced, fail) {
  const score = scrollScore(reduced)
  let source, identity, offset, keys, pending, ink, lastPosition, lastTime, dirty
  let take = 0,
    available = 0,
    requested = 0,
    column = 0,
    disposed = false
  function flush() {
    if (pending && available + unmarked >= column + span) {
      surface.draw(pending)
      pending = undefined
    }
    if (available === requested && available < column + span + strip) {
      requested += strip
      source.next({
        seed: available ? null : identity.seed,
        offset: offset + available,
        keys,
        bands: surface.bands,
      })
    }
  }

  function start(seed, colors) {
    source?.dispose()
    const id = ++take
    identity = { seed, colors: colors.join() }
    keys = colors
    offset = { 2018: 845, 61: 365, 221: 172 }[seed] ?? 0
    available = requested = column = 0
    lastPosition = pending = undefined
    dirty = false
    surface.canvas.dataset.scrollLoading = 'true'
    surface.prepare({ keys, take })
    source = generator(
      url,
      (tile) => {
        if (disposed || take !== id) return
        const pieces = Array.isArray(tile) ? tile : [tile]
        pieces.forEach((piece, band) =>
          surface.prepare({ tile: piece, start: available }, tileBuffers(piece), band),
        )
        available += strip
        flush()
      },
      fail,
    )
  }

  function draw(frame) {
    if (disposed) return
    const { seed = '2018', scrollPalettes = presets.mixed } = frame.values
    const held = Number.isInteger(frame.values.colorBy) ? frame.values.colorBy : 0
    const changed =
      identity?.seed !== seed ||
      identity.colors !== scrollPalettes.join() ||
      (!dirty && frame.t === lastTime && ink !== held)
    const reset = changed || frame.reset || frame.t < lastTime || frame.t - lastTime > seekGap
    // The stopped opening and the first play can share the same in-flight
    // paths. Discard old paint on a seek, a changed seed or a new deck.
    if (changed || (reset && dirty)) start(seed, scrollPalettes)
    const next = score({ ...frame, reset })
    lastTime = frame.t
    surface.move(next.x)
    column = Math.floor(next.x)
    // Keep fractional scrolling on the display clock. During sustained
    // touch playback, combine quiet brush updates but send every attack,
    // palette change and speed edit immediately, even on stationary paper.
    const position = surface.paintRate ? Math.floor(next.t * surface.paintRate) : next.x
    if (!reset && !next.pulses.length && (next.stationary || position === lastPosition)) return
    lastPosition = position
    dirty ||= next.x > 0 || next.pulses.some((p) => p.name === 'melody' || p.name === 'bass')
    next.take = take
    next.ink = ink = next.color
    pending = combinePictures(pending, next)
    flush()
  }
  return {
    canvas: surface.canvas,
    draw,
    resize: surface.resize,
    dispose() {
      disposed = true
      source?.dispose()
      pending = undefined
      surface.dispose()
    },
  }
}
