// After Igor Spasić's Pale Circles. See upstream/LICENSE.
// One instanced quad per ring, in the original two-pass order. Resolve
// subpixel ink and outline coverage with the same brush at rest and in motion.
import { mountCollectionGL, program } from '../../collection-gl.js'
import { circleScore, circles, voiceInks } from './index.js'

const vertex = `#version 300 es
precision highp float;
layout(location=0) in vec4 disc;
layout(location=1) in vec4 base;
layout(location=2) in vec4 dye;
uniform float zoom;
out vec2 local;
flat out vec2 radii;
flat out vec4 ink, wash;
void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.;
  radii = disc.zw * zoom;
  local = corner * (radii.x + radii.y * .5 + 1.);
  vec2 p = disc.xy + local / zoom;
  gl_Position = vec4((p / 400. - 1.) * vec2(1., -1.), 0., 1.);
  ink = base;
  wash = dye;
}`

const fragment = `#version 300 es
precision highp float;
in vec2 local;
flat in vec2 radii;
flat in vec4 ink, wash;
uniform vec3 melody;
out vec4 colour;
void main() {
  float d = length(local) - radii.x;
  float fill = clamp(.5 - d, 0., 1.);
  float edge = clamp(.5 + .5*radii.y - d, 0., 1.) - clamp(.5 - .5*radii.y - d, 0., 1.);
  vec4 c = vec4(ink.rgb,1.) * (fill/3.);
  c = mix(c,vec4(wash.rgb,1.),wash.a * fill);
  c = mix(c,vec4(melody,1.),ink.a * fill);
  colour = mix(c,vec4(0.,0.,0.,1.),edge);
}`

function brush(gl) {
  const pass = program(gl, vertex, fragment, {})
  const data = new Float32Array(144 * 17 * 12)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW)
  for (let i = 0; i < 3; i++) {
    gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, 16 * i)
    gl.vertexAttribDivisor(i, 1)
  }
  const colours = new Map()
  function rgb(hex) {
    if (!colours.has(hex))
      colours.set(
        hex,
        hex
          .slice(1)
          .match(/../g)
          .map((s) => parseInt(s, 16) / 255),
      )
    return colours.get(hex)
  }
  gl.uniform3fv(pass.melody, rgb(voiceInks.melody))
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  gl.disable(gl.DITHER)
  let i
  function mark(x, y, r, line, hex, opacity, red, green, blue, lead) {
    data[i++] = x
    data[i++] = y
    data[i++] = r
    data[i++] = line
    data.set(rgb(hex), i)
    i += 3
    data[i++] = lead
    data[i++] = red / 255
    data[i++] = green / 255
    data[i++] = blue / 255
    data[i++] = opacity
  }
  return (state) => {
    i = 0
    circles(state, mark)
    const w = gl.drawingBufferWidth
    const margin = Math.round(w / 32)
    gl.clearColor(26 / 255, 26 / 255, 26 / 255, 1)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.enable(gl.SCISSOR_TEST)
    gl.scissor(margin, margin, w - 2 * margin, w - 2 * margin)
    gl.clearColor(1, 1, 1, 1)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.uniform1f(pass.zoom, w / 800)
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data)
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, i / 12)
    gl.disable(gl.SCISSOR_TEST)
  }
}

export function mountCirclesGL(root, reduced, fail, fit = false) {
  return mountCollectionGL(root, reduced, fail, 800, 800, circleScore(reduced), brush, fit)
}
