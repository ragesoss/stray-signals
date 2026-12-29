// Optional WebGL 2 path for Entropy. Both passes stay on the same canvas.
// The only uploads during play are the score, ink table and active bends.
import { patternDisplay } from './canvas.js'
import {
  entropyScore,
  entropyMaterials,
  sheetWidth,
  sheetHeight,
  cols,
  rows,
  patterns,
} from './entropy.js'
import { vertex, contours, print } from './entropy-shaders.js'

function program(gl, fragment, bindings) {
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

function printer(gl, materials) {
  const { grain, samples, prepare, pressure, movingDiscs } = materials
  const trace = program(gl, contours, { noiseTable: 0, pressure: 1 })
  const page = program(gl, print, { grid: 2, inks: 3, paper: 4, bows: 5 })
  gl.disable(gl.DITHER)
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
  function texture(unit, kind, w, h) {
    const tex = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.texStorage2D(gl.TEXTURE_2D, 1, kind, w, h)
    for (const key of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
      gl.texParameteri(gl.TEXTURE_2D, key, gl.NEAREST)
    return tex
  }
  function upload(unit, data, w, h, format, type, y = 0) {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, w, h, format, type, data)
  }
  texture(0, gl.R32F, 256, 16)
  upload(0, samples, 256, 16, gl.RED, gl.FLOAT)
  texture(1, gl.R32F, 768, 1)
  const fields = texture(2, gl.RG32UI, cols, rows * patterns.length)
  texture(3, gl.RGBA8UI, 2048, 4)
  texture(4, gl.R8UI, sheetWidth, sheetHeight)
  upload(4, grain, sheetWidth, sheetHeight, gl.RED_INTEGER, gl.UNSIGNED_BYTE)
  texture(5, gl.R32F, cols, rows)
  const target = gl.createFramebuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER, target)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, fields, 0)
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
    throw Error('Incomplete Entropy contour buffer')
  const modes = new Float32Array(10)
  const shape = new Float32Array(15)
  const inkRow = (row, values) =>
    upload(3, new Uint8Array(values.buffer), 2048, 1, gl.RGBA_INTEGER, gl.UNSIGNED_BYTE, row)
  let lastInk, weft
  return (state, details) => {
    const { pattern, active, palette, baseLight, roughness, bow } = prepare(state, details)
    const ids = active.map((l) => l.id)
    gl.bindFramebuffer(gl.FRAMEBUFFER, target)
    gl.useProgram(trace.handle)
    gl.viewport(0, 0, cols, rows * active.length)
    gl.uniform1iv(trace.ids, ids)
    gl.uniform1f(trace.u, state.travel)
    gl.uniform1f(trace.flow, state.flow)
    gl.uniform1f(trace.h, state.harmony)
    for (let j = 0; j < 5; j++) {
      modes[2 * j] = state.force[j]
      modes[2 * j + 1] = state.phase[j]
    }
    shape.set(state.shape)
    gl.uniform2fv(trace.modes, modes)
    gl.uniform3fv(trace.shape, shape)
    if (ids.includes(7)) upload(1, pressure(state.waves), 768, 1, gl.RED, gl.FLOAT)
    if (ids.includes(9)) {
      const circles = movingDiscs(state.shape, state.travel)
      gl.uniform1i(trace.discCount, circles.length)
      gl.uniform3fv(
        trace.discs,
        circles.flatMap(({ x, y, r }) => [x, y, r]),
      )
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3)

    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.useProgram(page.handle)
    gl.viewport(0, 0, sheetWidth, sheetHeight)
    gl.uniform1i(page.count, active.length)
    gl.uniform1iv(page.ids, ids)
    gl.uniform1fv(
      page.weights,
      active.map((l) => l.weight),
    )
    gl.uniform1iv(
      page.alphas,
      active.map((l) => l.alpha),
    )
    gl.uniform1f(page.roughness, roughness)
    gl.uniform1f(page.baseLight, baseLight)
    gl.uniform1i(page.hasBow, Boolean(bow))
    if (bow) upload(5, bow, cols, rows, gl.RED, gl.FLOAT)
    // Only blends change their palette over time.
    if (active.length > 1 || lastInk !== palette) {
      inkRow(0, palette.table)
      inkRow(1, palette.soft)
      inkRow(2, palette.haze)
      lastInk = palette
    }
    if (!weft && ids.includes(2)) {
      inkRow(3, active[ids.indexOf(2)].ink.soft)
      weft = true
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    return pattern
  }
}

export function mountEntropyGL(root, reduced, fail) {
  const canvas = document.createElement('canvas')
  canvas.width = sheetWidth
  canvas.height = sheetHeight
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
  const materials = entropyMaterials()
  const score = entropyScore(reduced)
  const display = patternDisplay(canvas)
  const release = () => gl.getExtension('WEBGL_lose_context')?.loseContext()
  let paint, last
  try {
    paint = printer(gl, materials)
  } catch (error) {
    release()
    console.warn('Could not initialise Entropy WebGL 2, using Canvas.', error)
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
      paint = printer(gl, materials)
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
