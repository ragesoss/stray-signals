// Orb2 after Igor Spasić. See upstream/LICENSE. Keep every retained grain
// in its original drawing order. Only the two 65 × 65 wave maps change.
import { mountCollectionGL, program, texture, triangle } from '../../collection-gl.js'
import { runs, count, waves } from './index.js'

const vertex = `#version 300 es
precision highp float;
precision highp int;
layout(location=0) in int grain;
uniform highp sampler2D paths, motion, pigment, palette;
uniform float zoom;
flat out vec3 ink;
flat out vec2 centre;
const int seeds = ${count};
ivec2 at(int i) {return ivec2(i & 2047,i >> 11);}
vec2 point(int i) { return texelFetch(paths,at(i),0).xy; }
vec4 sampleGrid(highp sampler2D grid, vec2 p) {
  ivec2 k = ivec2(p);
  vec2 f = fract(p);
  return mix(mix(texelFetch(grid,k,0),texelFetch(grid,k+ivec2(1,0),0),f.x),
             mix(texelFetch(grid,k+ivec2(0,1),0),texelFetch(grid,k+ivec2(1),0),f.x),f.y);
}
void main(){
  int seed = grain % seeds;
  vec2 p = point(grain)/16.;
  vec4 v = sampleGrid(motion,p);
  ink = texelFetch(palette,at(seed),0).rgb * 255.;
  if (v.w>=1.) ink = floor(mix(ink,floor(sampleGrid(pigment,p).rgb/v.w),floor(v.w)/256.));
  float stepAt = max(0.,float(grain/seeds)+v.z*(.4+.6*float(seed%17)/16.));
  int lo = int(stepAt)*seeds + seed;
  vec2 xy = mix(point(lo),point(lo+seeds),fract(stepAt))+v.xy;
  gl_Position = vec4((xy/512.-1.)*vec2(1.,-1.),0.,1.);
  centre = xy*zoom;
  gl_PointSize = ceil(4.*zoom+2.);
}`
const fragment = `#version 300 es
precision highp float;
uniform float zoom;
flat in vec3 ink;
flat in vec2 centre;
out vec4 colour;
void main() {
  vec2 p = vec2(gl_FragCoord.x,1024.*zoom-gl_FragCoord.y);
  float a = floor(169.*clamp(1.98*zoom+.5-length(p-centre),0.,1.))/256.;
  if(a<=0.) discard;
  colour = vec4(max(vec3(0.),ink*a-.49)/255.,a);
}`
const border = `#version 300 es
precision highp float;
uniform float zoom;
out vec4 colour;
void main(){
  float d = length(gl_FragCoord.xy/zoom-512.)-392.5;
  // A 15-unit charcoal stroke casts a soft shadow on both sides.
  float shade = .292*exp(-.5*pow(abs(d-7.)/20.5,2.));
  float outside = step(15.,d) * shade;
  float edge = clamp(d*zoom+.5,0.,1.);
  colour = vec4(vec3(51.,51.,45.)/255.*edge*(1.-outside),mix(shade,1.,edge));
}`

function brush(gl) {
  const frame = program(gl, triangle, border, {})
  const draw = program(gl, vertex, fragment, { paths: 0, palette: 1, motion: 2, pigment: 3 })
  const { xx, yy, paths, colours } = runs()
  const rows = Math.ceil(xx.length / 2048)
  const coords = new Float32Array(rows * 2048 * 2)
  for (let i = 0; i < xx.length; i++) {
    coords[2 * i] = xx[i]
    coords[2 * i + 1] = yy[i]
  }
  texture(gl, 0, gl.RG32F, 2048, rows)
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 2048, rows, gl.RG, gl.FLOAT, coords)
  const h = Math.ceil(count / 2048)
  const ink = new Uint8Array(2048 * h * 4)
  ink.set(new Uint8Array(colours.buffer))
  texture(gl, 1, gl.RGBA8, 2048, h)
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 2048, h, gl.RGBA, gl.UNSIGNED_BYTE, ink)
  texture(gl, 2, gl.RGBA32F, 65, 65)
  texture(gl, 3, gl.RGB32F, 65, 65)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, paths, gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribIPointer(0, 1, gl.INT, 0, 0)
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  gl.disable(gl.DITHER)
  gl.clearColor(237 / 255, 234 / 255, 229 / 255, 1)
  const motion = new Float32Array(65 * 65 * 4)
  const dye = new Float32Array(65 * 65 * 3)
  const n = paths.length
  return ({ mesh }) => {
    for (let i = 0, j = 0, k = 0; i < mesh.length; ) {
      for (let l = 0; l < 4; l++) motion[j++] = mesh[i++]
      for (let l = 0; l < 3; l++) dye[k++] = mesh[i++]
    }
    gl.activeTexture(gl.TEXTURE2)
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 65, 65, gl.RGBA, gl.FLOAT, motion)
    gl.activeTexture(gl.TEXTURE3)
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 65, 65, gl.RGB, gl.FLOAT, dye)
    const zoom = gl.drawingBufferWidth / 1024
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.useProgram(draw.handle)
    gl.uniform1f(draw.zoom, zoom)
    gl.drawArrays(gl.POINTS, 0, n)
    gl.useProgram(frame.handle)
    gl.uniform1f(frame.zoom, zoom)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
}

export function mountOrbGL(root, reduced, fail, fit = false) {
  return mountCollectionGL(root, reduced, fail, 1024, 1024, waves(reduced), brush, fit)
}
