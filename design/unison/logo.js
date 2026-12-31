import { layout, score, segments } from './marks.js'
import { colours, historySeconds, logoWaves, pigments } from './inks.js'
import { grounds, medium, seam } from './palette.js'
import { logoPicture } from './input.js'

export { marks, palettes } from './input.js'

// Geometry depends only on the mark. Cache the very same cubic paths as
// the vector exports, including the small overlap at each bend in the S.
function drawing(which) {
  const { pens, bounds, sw, radius } = layout({ which })
  const lines = []
  for (const { side, i, point } of pens) {
    for (const { from, to, start, end, d, tip } of segments(side, point))
      lines.push({ side, i, from, to, start, end, tip, path: new Path2D(d) })
  }
  return { which, lines, bounds, sw, radius }
}

function paintFrame(g, shape, values) {
  const { which, lines, bounds, sw, radius } = shape
  const { medium: model, palette, tonic, holdVoices, transparent } = values
  const split = which === 'pair' && model === 'both'
  const { width, height } = g.canvas
  const [l, top, r, b] = bounds
  const scale = Math.min(width / (r - l), height / (b - top)) * (transparent ? 1 : 0.82)
  const x = width / 2 - ((l + r) * scale) / 2
  const y = height / 2 - ((top + b) * scale) / 2
  const compact = (b - top) * scale < 100
  const options = {
    tonic,
    model,
    voices: holdVoices,
    solo: which !== 'pair',
    style: typeof palette === 'string' ? palette : 'triad',
    custom: typeof palette === 'string' ? undefined : palette,
    accent: compact ? 0.42 : 0.23,
  }
  const paint = pigments(options, score(options))
  const { dot, other } = colours(options)
  function divide(a, b) {
    const field = g.createLinearGradient(-1, seam, 1, -seam)
    field.addColorStop(0.5, a)
    field.addColorStop(0.5, b)
    return field
  }
  const ground = split ? divide(grounds.rgb, grounds.cmyk) : grounds[medium(model, which)]
  const join = split ? divide(dot, other) : which === 's' ? other : dot
  return (waves) => {
    g.resetTransform()
    g.clearRect(0, 0, width, height)
    g.setTransform(scale, 0, 0, scale, x, y)
    if (!transparent) {
      g.fillStyle = ground
      g.fillRect(-x / scale - 1, -y / scale - 1, width / scale + 2, height / scale + 2)
    }
    g.lineWidth = sw
    g.lineJoin = 'round'
    function circle(x, y, size, fill) {
      g.beginPath()
      g.arc(x, y, size, 0, Math.PI * 2)
      g.fillStyle = fill
      g.fill()
    }
    for (const { side, i, from, to, start, end, path, tip } of lines) {
      const gradient = g.createLinearGradient(...from, ...to)
      const steps = side === 'm' ? (compact ? 32 : 80) : compact ? 2 : 5
      for (let k = 0; k <= steps; k++) {
        const f = k / steps
        const t = start + (end - start) * f
        gradient.addColorStop(f, paint(i, t, side, waves))
      }
      g.lineCap = side === 'm' ? 'round' : 'butt'
      g.strokeStyle = gradient
      g.stroke(path)
      if (tip) circle(...to, sw / 2, gradient)
    }
    circle(0, 0, radius, join)
  }
}

// No animation loop, audio source, worker or page-global state. A header
// and a full drawing can both consume the same batch without modifying it.
export function mountLogo(
  root,
  {
    values: defaults = {},
    reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches,
    onError = (error) => console.error(error),
  } = {},
) {
  const canvas = document.createElement('canvas')
  const g = canvas.getContext('2d')
  if (!g) throw Error('Canvas unavailable')
  canvas.style.cssText = 'display:block;width:100%;height:100%'
  let disposed = false,
    history = [],
    last,
    shape,
    key,
    render,
    active = false
  const observer = new ResizeObserver(resize)
  function dispose() {
    if (disposed) return
    disposed = true
    observer.disconnect()
    canvas.remove()
    canvas.width = 0
    history = []
    shape = render = last = null
  }
  function draw() {
    try {
      const { t, values } = last
      const next = JSON.stringify(values)
      if (!render || key !== next) {
        if (shape?.which !== values.mark) shape = drawing(values.mark)
        render = paintFrame(g, shape, values)
        key = next
      } else if (!active && !history.length) return
      active = history.length > 0
      render(logoWaves(history, t))
    } catch (error) {
      dispose()
      onError(error)
    }
  }
  function resize() {
    if (disposed) return
    const w = root.clientWidth,
      h = root.clientHeight
    const d = Math.min(devicePixelRatio || 1, 4096 / Math.max(1, w, h))
    const width = Math.max(1, Math.round(w * d)),
      height = Math.max(1, Math.round(h * d))
    if (width === canvas.width && height === canvas.height) return
    canvas.width = width
    canvas.height = height
    render = null
    if (last) draw()
  }
  function frame(t, pulses = [], values = {}) {
    if (disposed) return
    if (t !== null && !Number.isFinite(t)) throw new TypeError('Expected seconds or null')
    const stopped = t === null
    const reset = stopped || !last || t < last.t
    const picture = logoPicture(
      t ?? 0,
      stopped ? [] : pulses,
      stopped && last ? last.values : { ...defaults, ...values },
      reset,
    )
    if (reset) history = []
    if (!reducedMotion) {
      if (picture.pulses.length) history = history.concat(picture.pulses).sort((a, b) => a.t - b.t)
      if (history.length && history[0].t <= t - historySeconds)
        history = history.filter((p) => p.t > t - historySeconds)
    }
    last = { t: picture.t, values: picture.values }
    draw()
  }
  root.append(canvas)
  resize()
  observer.observe(root)
  frame(null)
  return { canvas, frame, dispose }
}
