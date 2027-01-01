// WebGL 2 mirrors after Akshay Nair. See README.md and LICENSE.
import { mountCollectionGL, program, texture, triangle } from '../../collection-gl.js'
import { mirrorsFor, gestures, densities, kaleidoblotScore } from './index.js'
import { palettes, grainRows, lanternDots } from './motifs.js'
import { orbit, cell, prepareGrain, reflect, lantern, spot, expose } from './shaders.js'

function palette(id, ink, colours) {
  let j = 0
  for (const c of palettes[id](ink)) {
    colours[j++] = c & 255
    colours[j++] = (c >> 8) & 255
    colours[j++] = (c >> 16) & 255
  }
  return colours
}

function illuminations(gl) {
  const draw = program(gl, lantern, spot, {})
  const combine = program(gl, triangle, expose, { spots: 5 })
  const layers = texture(gl, 5, gl.RGBA8, 768, 768)
  const lights = texture(gl, 2, gl.RGBA8, 192, 192, true)
  const colours = new Float32Array(21)
  const dots = lanternDots()
  const data = new Float32Array(dots.length * 8)
  dots.forEach(({ a, b, x, y, r, sx, sy, color }, i) =>
    data.set([a, b, x, y, r, sx, sy, color], i * 8),
  )
  const vao = gl.createVertexArray()
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
  for (let i = 0; i < 2; i++) {
    gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, 16 * i)
    gl.vertexAttribDivisor(i, 1)
  }
  gl.bindVertexArray(null)
  return (time, ink) => {
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, layers, 0)
    gl.viewport(0, 0, 768, 768)
    gl.useProgram(draw.handle)
    gl.uniform1f(draw.time, time)
    gl.uniform4f(draw.detail, ink?.harmonic ?? 3, ink?.curl ?? 0, ink?.phase ?? 0, ink?.spread ?? 0)
    gl.uniform3fv(draw.palette, palette(4, ink, colours))
    gl.clearColor(colours[0] / 255, colours[1] / 255, colours[2] / 255, 1)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.bindVertexArray(vao)
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, dots.length)
    gl.bindVertexArray(null)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, lights, 0)
    gl.viewport(0, 0, 192, 192)
    gl.useProgram(combine.handle)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
}

// At a fixed lattice density the noise in p1–p3 is identical for the
// lifetime of a print. Keep just the sampled fields, releasing the large
// source table. The moving ink uses the same coordinates and precision.
function storeGrain(gl, table) {
  const pass = program(gl, triangle, prepareGrain, { randomTable: 0 })
  const fields = []
  for (const [id, format] of [
    [1, gl.RGBA32F],
    [2, gl.RG32F],
    [3, gl.R32F],
  ]) {
    const size = densities[id] + 2
    const field = texture(gl, 6, format, size, size)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, field, 0)
    gl.viewport(0, 0, size, size)
    gl.uniform1i(pass.id, id)
    gl.uniform1f(pass.density, densities[id])
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    fields[id] = field
  }
  gl.deleteProgram(pass.handle)
  gl.deleteTexture(table)
  // Keep the sampler complete even when the first frame uses only p4–p6.
  gl.activeTexture(gl.TEXTURE0)
  gl.bindTexture(gl.TEXTURE_2D, fields[1])
  return fields
}

function printer(gl, reduced, compact) {
  const stored = compact && gl.getExtension('EXT_color_buffer_float')
  const escape = program(gl, triangle, orbit, {})
  const print = program(gl, triangle, cell(stored), {
    randomTable: 0,
    currents: 1,
    lights: 2,
    escape: 3,
  })
  const fold = program(gl, triangle, reflect, { cells: 4 })
  const target = gl.createFramebuffer()
  gl.disable(gl.DITHER)
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
  // The noise hash depends on double-precision sine. Generate the lattice
  // once with Canvas's hash instead of choosing new stains on every GPU.
  const limit = Math.min(2496, gl.getParameter(gl.MAX_TEXTURE_SIZE))
  const table = texture(gl, 0, gl.R32F, limit, limit)
  const rows = new Float32Array(limit * 32)
  const fill = grainRows(limit)
  for (let y = 0; y < limit; y += 32) {
    fill(rows, y)
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, limit, Math.min(limit - y, 32), gl.RED, gl.FLOAT, rows)
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, target)
  const fields = stored && storeGrain(gl, table)
  texture(gl, 1, gl.R32F, 1024, 2)
  const light = illuminations(gl)
  const classes = texture(gl, 3, gl.R8, 1600, 800)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, classes, 0)
  gl.useProgram(escape.handle)
  gl.viewport(0, 0, 1600, 800)
  gl.drawArrays(gl.TRIANGLES, 0, 3)
  const side = Math.max(...densities) * (compact ? 1 : 1.5) + 2
  gl.activeTexture(gl.TEXTURE4)
  const sheets = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, sheets)
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, side, side, 6)
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, sheets, 0, 0)
  if (
    gl.getError() !== gl.NO_ERROR ||
    gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE
  )
    throw Error('Could not allocate the Kaleidoblot cells')
  const layers = new Float32Array(12)
  const colours = new Float32Array(18)
  return (state, details) => {
    const w = gl.drawingBufferWidth,
      h = gl.drawingBufferHeight
    const { inks, shape, folds, title } = mirrorsFor(state, w, h, details)
    const time = state.flow * 3.8
    gl.bindFramebuffer(gl.FRAMEBUFFER, target)
    const lanterns = inks.find((layer) => layer.id === 4)
    if (lanterns) light(time, lanterns.ink)
    gl.useProgram(print.handle)
    gl.uniform1f(print.time, time)
    gl.uniform1f(print.accent, reduced ? Math.round(180 * state.accent) / 256 : 0)
    for (let k = 0; k < inks.length; k++) {
      const { id, ink, alpha } = inks[k]
      const density = compact ? densities[id] : Math.round(densities[id] * Math.min(1.5, h / 720))
      layers[k * 2] = density
      layers[k * 2 + 1] = alpha / 256
      gl.viewport(0, 0, density + 2, density + 2)
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, sheets, 0, k)
      gl.uniform1i(print.id, id)
      gl.uniform1f(print.density, density)
      gl.uniform1i(print.changed, !!ink)
      if (ink) {
        gl.uniform4f(print.detail, ink.harmonic, ink.curl, ink.weft, ink.colour)
        gl.uniform4f(print.print, ink.spread, ink.phase, ink.lean, ink.lift)
      } else {
        gl.uniform4f(print.detail, 3, 0, 0, 0)
        gl.uniform4f(print.print, 0, 0, 0, 0)
      }
      const { bass, plucks, a, b, kick, tilt, twist } = gestures(state, id)
      gl.uniform4f(print.voice, a, b, kick, tilt)
      gl.uniform1f(print.twist, twist)
      if (fields && id <= 3) {
        gl.activeTexture(gl.TEXTURE0)
        gl.bindTexture(gl.TEXTURE_2D, fields[id])
      }
      gl.activeTexture(gl.TEXTURE1)
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 1024, 1, gl.RED, gl.FLOAT, bass)
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 1, 1024, 1, gl.RED, gl.FLOAT, plucks)
      if (id !== 4) gl.uniform3fv(print.palette, palette(id, ink, colours))
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.useProgram(fold.handle)
    gl.viewport(0, 0, w, h)
    gl.uniform2f(fold.size, w, h)
    gl.uniform1i(fold.count, inks.length)
    gl.uniform1i(fold.foldCount, folds.length / 2)
    gl.uniform2fv(fold.spokes, folds)
    gl.uniform1f(fold.angle, shape.angle)
    gl.uniform2fv(fold.layers, layers)
    gl.uniform1f(fold.scale, shape.scale)
    gl.uniform1f(fold.twist, shape.twist)
    gl.uniform2f(fold.shift, shape.dx, shape.dy)
    gl.uniform2f(fold.centre, shape.centre, shape.offset)
    gl.uniform2f(fold.normal, -Math.sin(shape.angle), Math.cos(shape.angle))
    gl.uniform1f(fold.tilt, shape.tilt)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    return title
  }
}

export function mountKaleidoblotGL(
  root,
  reduced,
  fail,
  fit = false,
  advance = kaleidoblotScore(reduced),
) {
  return mountCollectionGL(
    root,
    reduced,
    fail,
    960,
    720,
    advance,
    (gl, compact) => printer(gl, reduced, compact),
    fit,
  )
}
