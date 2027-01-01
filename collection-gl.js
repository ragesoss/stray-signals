// Shared WebGL 2 setup for full-resolution collection playback.
import { patternDisplay, touchDisplay } from './canvas.js'

export const triangle = `#version 300 es
void main() {
  gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1)*4.-1.,0.,1.);
}`

export function texture(gl, unit, format, w, h, linear = false) {
  const handle = gl.createTexture()
  gl.activeTexture(gl.TEXTURE0 + unit)
  gl.bindTexture(gl.TEXTURE_2D, handle)
  gl.texStorage2D(gl.TEXTURE_2D, 1, format, w, h)
  for (const key of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
    gl.texParameteri(gl.TEXTURE_2D, key, linear ? gl.LINEAR : gl.NEAREST)
  return handle
}

export function program(gl, vertex, fragment, bindings, feedback) {
  const handle = gl.createProgram()
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ]) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
    gl.attachShader(handle, shader)
    gl.deleteShader(shader)
  }
  if (feedback) gl.transformFeedbackVaryings(handle, feedback, gl.INTERLEAVED_ATTRIBS)
  gl.linkProgram(handle)
  if (!gl.getProgramParameter(handle, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(handle))
  gl.useProgram(handle)
  const uniforms = {}
  const count = gl.getProgramParameter(handle, gl.ACTIVE_UNIFORMS)
  for (let i = 0; i < count; i++) {
    const { name } = gl.getActiveUniform(handle, i)
    uniforms[name.replace('[0]', '')] = gl.getUniformLocation(handle, name)
  }
  for (const [name, unit] of Object.entries(bindings)) gl.uniform1i(uniforms[name], unit)
  return { handle, ...uniforms }
}

// Size the *drawing* in device pixels, excluding the bars around it.
// Keep the design aspect exact and bound memory on high-DPI desktops.
export function fitPrint(width, height, w, h, dpr = 1) {
  const gcd = (a, b) => (b ? gcd(b, a % b) : a)
  const unit = gcd(width, height)
  const scale = Math.min((w * dpr) / width, (h * dpr) / height, 3840 / width, 2160 / height)
  const n = scale > 1 ? Math.ceil(unit * scale) : unit
  return [(width / unit) * n, (height / unit) * n]
}

export function mountCollectionGL(root, reduced, fail, width, height, score, printer, fit = false) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  let gl
  try {
    gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      failIfMajorPerformanceCaveat: true,
    })
  } catch {
    // A browser policy can block WebGL even when Canvas 2D is available.
    return null
  }
  if (!gl) return null
  const compact = fit && touchDisplay()
  const display = patternDisplay(canvas)
  const release = () => gl.getExtension('WEBGL_lose_context')?.loseContext()
  let paint, last, observer
  try {
    paint = printer(gl, compact)
    if (gl.getError() !== gl.NO_ERROR) throw Error('Could not create the drawing buffers')
  } catch (error) {
    release()
    console.warn('Could not initialise WebGL 2, using Canvas.', error)
    return null
  }
  function show() {
    if (!paint || !last || gl.isContextLost()) return
    gl.viewport(0, 0, canvas.width, canvas.height)
    const details = {}
    const pattern = paint(last, details)
    display.show(pattern, details.blend)
    if (!canvas.dataset.ready) canvas.dataset.ready = 'true'
  }
  function resize() {
    if (!fit) return
    const [w, h] = fitPrint(
      width,
      height,
      root.clientWidth,
      root.clientHeight,
      compact ? 1 : globalThis.devicePixelRatio || 1,
    )
    if (canvas.width === w && canvas.height === h) return
    canvas.width = w
    canvas.height = h
    show()
  }
  function lost(event) {
    event.preventDefault()
    paint = null
    delete canvas.dataset.ready
  }
  function restore() {
    try {
      paint = printer(gl, compact)
      show()
    } catch (error) {
      fail(error)
    }
  }
  canvas.addEventListener('webglcontextlost', lost)
  canvas.addEventListener('webglcontextrestored', restore)
  canvas.dataset.renderer = 'webgl2'
  root.append(canvas)
  resize()
  if (fit && typeof ResizeObserver !== 'undefined' && root.nodeType === 1) {
    observer = new ResizeObserver(resize)
    observer.observe(root)
    globalThis.addEventListener('resize', resize)
  }
  return {
    canvas,
    display,
    resize,
    repaint: show,
    draw(frame) {
      const state = score(frame)
      if (!frame.reset && state.resting && last?.resting) return
      if (
        reduced &&
        state.id != null &&
        !frame.reset &&
        last &&
        state.id === last.id &&
        state.from === last.from &&
        state.progress === last.progress &&
        state.variation === last.variation &&
        state.movingCenter === last.movingCenter &&
        state.zoom === last.zoom &&
        state.accent === last.accent
      )
        return
      last = state
      show()
    },
    dispose() {
      observer?.disconnect()
      if (observer) globalThis.removeEventListener('resize', resize)
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', restore)
      release()
      canvas.remove()
    },
  }
}
