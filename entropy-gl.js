// Optional WebGL 2 path for Entropy. Both passes stay on the same canvas.
// The only uploads during play are the score, ink table and active bends.
import { mountCollectionGL, program, texture } from './collection-gl.js'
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

function printer(gl, materials) {
  const { grain, samples, prepare, pressure, movingDiscs } = materials
  const trace = program(gl, vertex, contours, { noiseTable: 0, pressure: 1 })
  const page = program(gl, vertex, print, { grid: 2, inks: 3, paper: 4, bows: 5 })
  gl.disable(gl.DITHER)
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
  function upload(unit, data, w, h, format, type, y = 0) {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, w, h, format, type, data)
  }
  texture(gl, 0, gl.R32F, 256, 16)
  upload(0, samples, 256, 16, gl.RED, gl.FLOAT)
  texture(gl, 1, gl.R32F, 768, 1)
  const fields = texture(gl, 2, gl.RG32UI, cols, rows * patterns.length)
  texture(gl, 3, gl.RGBA8UI, 2048, 4)
  texture(gl, 4, gl.R8UI, sheetWidth, sheetHeight)
  upload(4, grain, sheetWidth, sheetHeight, gl.RED_INTEGER, gl.UNSIGNED_BYTE)
  texture(gl, 5, gl.R32F, cols, rows)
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
    const cut = active[0].cut
    gl.uniform1f(trace.change, cut?.amount ?? 0)
    if (cut) {
      gl.uniform4fv(
        trace.axes,
        active.flatMap(({ cut: { ca, sa, a, b } }) => [ca, sa, a.x, b.y]),
      )
      gl.uniform4fv(
        trace.bends,
        active.flatMap(({ cut: { b, c, d } }) => [b.curl, c.reach, d.tilt, c.pitch]),
      )
      gl.uniform4fv(
        trace.folds,
        active.flatMap(({ cut: { a, c, d } }) => [d.reach, a.tilt, a.curl, c.tilt]),
      )
      const split = active.find((l) => l.id === 3)?.cut
      if (split) gl.uniform3f(trace.split, split.b.x, split.d.y, split.b.tilt)
      if (ids.includes(7)) {
        gl.uniform4fv(
          trace.fronts,
          cut.fronts.flatMap((p) => [p.x, p.y, p.ca, p.sa]),
        )
        gl.uniform3fv(
          trace.shapes,
          cut.fronts.flatMap((p) => [p.shear, p.bias, p.frequency]),
        )
      }
    }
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
      let circles = movingDiscs(state.shape, state.travel)
      const echo = active[ids.indexOf(9)].cut
      if (echo) circles = echo.discs(circles)
      gl.uniform1i(trace.discCount, circles.length)
      gl.uniform3fv(
        trace.discs,
        circles.flatMap(({ x, y, r }) => [x, y, r]),
      )
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3)

    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.useProgram(page.handle)
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight)
    gl.uniform1f(page.zoom, gl.drawingBufferWidth / sheetWidth)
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
    // Both blends and a rewritten melody can change the palette.
    if (active.length > 1 || lastInk !== palette) {
      inkRow(0, palette.table)
      inkRow(1, palette.soft)
      inkRow(2, palette.haze)
      lastInk = palette
    }
    const stains = active[ids.indexOf(2)]?.ink
    if (stains && stains !== weft) {
      inkRow(3, stains.soft)
      weft = stains
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    return pattern
  }
}

export function mountEntropyGL(root, reduced, fail, fit = false, advance = entropyScore(reduced)) {
  let materials
  return mountCollectionGL(
    root,
    reduced,
    fail,
    sheetWidth,
    sheetHeight,
    advance,
    (gl) => printer(gl, (materials ??= entropyMaterials())),
    fit,
  )
}
