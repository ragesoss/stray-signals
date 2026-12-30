// Shared WebGL 2 setup for full-resolution collection playback.
import { patternDisplay } from './canvas.js'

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

export function mountCollectionGL(root, reduced, fail, width, height, score, printer) {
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
  const display = patternDisplay(canvas)
  const release = () => gl.getExtension('WEBGL_lose_context')?.loseContext()
  let paint, last
  try {
    paint = printer(gl)
  } catch (error) {
    release()
    console.warn('Could not initialise WebGL 2, using Canvas.', error)
    return null
  }
  function show() {
    if (!paint || !last || gl.isContextLost()) return
    const details = {}
    const pattern = paint(last, details)
    display.show(pattern, details.blend)
    if (!canvas.dataset.ready) canvas.dataset.ready = 'true'
  }
  function lost(event) {
    event.preventDefault()
    paint = null
    delete canvas.dataset.ready
  }
  function restore() {
    try {
      paint = printer(gl)
      show()
    } catch (error) {
      fail(error)
    }
  }
  canvas.addEventListener('webglcontextlost', lost)
  canvas.addEventListener('webglcontextrestored', restore)
  canvas.dataset.renderer = 'webgl2'
  root.append(canvas)
  return {
    canvas,
    display,
    resize() {},
    draw(frame) {
      const state = score(frame)
      if (
        reduced &&
        !frame.reset &&
        last &&
        state.id === last.id &&
        state.from === last.from &&
        state.progress === last.progress &&
        state.variation === last.variation &&
        state.accent === last.accent
      )
        return
      last = state
      show()
    },
    dispose() {
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', restore)
      release()
      canvas.remove()
    },
  }
}
