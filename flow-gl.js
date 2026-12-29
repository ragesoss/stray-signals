// Full-resolution GPU brush for Akshay Nair's Flow. Transform feedback
// keeps the integrated trajectories on the device between the two passes.
import { mountCollectionGL, program } from './collection-gl.js'
import { flowMaterials, bassTrails, flowScore, flowWidth, flowHeight, flowGrid } from './flow.js'
import { perRow, pathSize, outputs, trace, discard, stroke, brush } from './flow-shaders.js'

const { cols, rows, segments, stride, mesh, echoes } = flowGrid
const capacity = 4096
const pathWidth = pathSize * perRow

function printer(gl, prepare, reduced) {
  const integrate = program(gl, trace, discard, { launches: 0, field: 1, currentMap: 2 }, outputs)
  const paint = program(gl, stroke, brush, { launches: 0, paths: 3 })
  gl.uniform2f(paint.size, flowWidth, flowHeight)
  gl.disable(gl.DITHER)
  gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE)
  function texture(unit, width, height, format = gl.RG32F) {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texStorage2D(gl.TEXTURE_2D, 1, format, width, height)
    for (const key of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
      gl.texParameteri(gl.TEXTURE_2D, key, gl.NEAREST)
  }
  function upload(unit, width, height, data, format = gl.RG) {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, width, height, format, gl.FLOAT, data)
  }
  texture(0, perRow * 4, capacity / perRow, gl.RGBA32F)
  texture(1, cols, rows)
  texture(2, stride, flowHeight / mesh + 1)
  texture(3, pathWidth, capacity / perRow)
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER, buffer)
  gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER, capacity * pathSize * 8, gl.DYNAMIC_COPY)
  gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER, null)
  // A strand can have a launch dot, a fork and ten Echoes hairs per segment.
  const indices = new Uint16Array((1 + 12 * segments) * 6)
  for (let i = 0, q = 0; i < indices.length; i += 6, q += 4)
    indices.set([q, q + 1, q + 2, q + 2, q + 1, q + 3], i)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW)
  if (gl.getError() !== gl.NO_ERROR) throw Error('Could not create the Flow brush buffers')

  const data = new Float32Array(capacity * 16)
  let count = 0
  // Four RGBA texels per launch. Pack the opaque RGB values into the
  // 24 exactly representable integer bits of a float.
  function launch(s, speed, force, jet = -1) {
    let i = count++ * 16
    data[i++] = s.x
    data[i++] = s.y
    data[i++] = s.vx
    data[i++] = s.vy
    data[i++] = s.length / segments
    data[i++] = s.width
    data[i++] = s.alpha
    data[i++] = s.t
    data[i++] = s.burst
    data[i++] = s.front
    data[i++] = s.split
    data[i++] = jet
    data[i++] = s.a & 0xffffff
    data[i++] = s.b & 0xffffff
    data[i++] = speed
    data[i] = force
  }
  function traceBatch() {
    const height = Math.ceil(count / perRow)
    upload(0, perRow * 4, height, data, gl.RGBA)
    gl.useProgram(integrate.handle)
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, buffer)
    gl.enable(gl.RASTERIZER_DISCARD)
    gl.beginTransformFeedback(gl.POINTS)
    gl.drawArrays(gl.POINTS, 0, 2 * count)
    gl.endTransformFeedback()
    gl.disable(gl.RASTERIZER_DISCARD)
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null)
    gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, buffer)
    upload(3, pathWidth, height, 0)
    gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null)
    gl.useProgram(paint.handle)
  }
  function strokes(first, n, branches, hairs, dots) {
    if (!n) return
    const copies = 1 + branches + hairs
    gl.uniform1i(paint.first, first)
    gl.uniform1i(paint.branches, branches)
    gl.uniform1i(paint.copies, copies)
    gl.uniform1i(paint.dots, dots)
    gl.drawElementsInstanced(gl.TRIANGLES, (dots + segments * copies) * 6, gl.UNSIGNED_SHORT, 0, n)
  }
  function draw(layer) {
    const { grid, strands, speed, force, spiral, thick, echo, midColour, saturation, light } = layer
    let branches = 0,
      total = strands.length
    const dots = spiral ? 1 : 0
    upload(1, cols, rows, grid)
    for (const s of strands) {
      if (!s.strength) {
        data.fill(0, count * 16, (count + 1) * 16)
        count++
        continue
      }
      if (s.split > 0) branches = 1
      launch(s, speed, force)
    }
    function flush() {
      traceBatch()
      gl.uniform4f(paint.weights, spiral, thick, echo, midColour)
      gl.uniform2f(paint.light, saturation, light)
      const fan = echo && total ? echoes : 0
      strokes(0, fan, branches, 10, dots)
      strokes(fan, total - fan, branches, 0, dots)
      strokes(total, count - total, 0, 0, 0)
      total = count = 0
    }
    bassTrails(layer, (x, y, vx, vy, colour, front, power) => {
      if (count === capacity) flush()
      launch(
        {
          x,
          y,
          vx,
          vy,
          length: 820,
          width: 1.1,
          alpha: 256 * power,
          a: colour,
          b: colour,
          t: 0,
          burst: 0,
          front: 0,
          split: 0,
        },
        speed,
        0.06,
        front,
      )
    })
    flush()
  }
  return (state, details) => {
    const { layers, paperColour, title } = prepare(state, reduced, details)
    const c = paperColour
    gl.clearColor((c & 255) / 255, ((c >> 8) & 255) / 255, ((c >> 16) & 255) / 255, 1)
    gl.clear(gl.COLOR_BUFFER_BIT)
    upload(2, stride, flowHeight / mesh + 1, layers[0].map)
    gl.enable(gl.BLEND)
    for (const layer of layers) draw(layer)
    return title
  }
}

export function mountFlowGL(root, reduced, fail) {
  let prepare
  return mountCollectionGL(root, reduced, fail, flowWidth, flowHeight, flowScore(reduced), (gl) =>
    printer(gl, (prepare ??= flowMaterials(false)), reduced),
  )
}
