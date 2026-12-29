// Add up the exposures on the GPU. With equal shares and every photograph at
// home this is the 2008 composite: the mean of sixteen sRGB images.
import { count } from './motion.js'

export const width = 1280, height = 1024
const levels = 7, spots = 16

const vertex = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0, 1); }`

const fragment = `#version 300 es
precision highp float;
precision highp sampler2DArray;
uniform sampler2DArray photos;
uniform vec4 place[${count}], bend[${count}];
uniform float weight[${count}];
uniform vec4 spot[${spots}];    // x, y, reach, share
uniform vec2 subject[${spots}]; // photograph, softness
uniform vec3 tint[${spots}];    // a colour asked for there
uniform vec3 key;               // a colour asked for everywhere
uniform int spotCount, tintCount;
out vec4 ink;

vec3 look(int i, vec2 at, float soft) {
  vec4 p = place[i], b = bend[i];
  vec2 q = (at - .5) * vec2(1.25, 1);
  // Two crossing ripples slide the paper sideways without crowding it, then
  // a stretch along one axis. Each photograph has its own directions.
  float k = float(i) * 2.399963;
  vec2 u = vec2(cos(k), sin(k)), v = vec2(cos(k + 2.1), sin(k + 2.1));
  q += b.x * vec2(-u.y, u.x) * sin(dot(u, q) * 5.2 + b.y);
  q += .6 * b.x * vec2(-v.y, v.x) * sin(dot(v, q) * 8.7 + b.z);
  q += b.w * (u * dot(u, q) - .5 * q);
  float c = cos(p.z), s = sin(p.z);
  q = mat2(c, s, -s, c) * q / (1. + p.w) / vec2(1.25, 1) + .5 + p.xy;
  return textureLod(photos, vec3(q, i), max(0., -log2(1. + p.w)) + soft).rgb;
}

// A patch usually asks for either colour or focus. Evaluate its falloff
// where needed instead of keeping sixteen values live across the whole mix.
float falloff(vec2 at, vec4 region) {
  vec2 d = (at - region.xy) * vec2(1.25, 1);
  return exp(-dot(d, d) / (.36 * region.z * region.z));
}

void main() {
  vec2 at = vec2(gl_FragCoord.x, ${height}. - gl_FragCoord.y) / vec2(${width}, ${height});
  vec3 asked = key;
  for (int n = 0; n < tintCount; n++)
    asked += falloff(at, spot[n]) * tint[n];
  // However many ask at once, no colour takes over completely.
  asked /= 1. + length(asked) / 9.;
  bool colored = any(notEqual(asked, vec3(0)));
  vec3 all = vec3(0);
  float total = 0.;
  for (int i = 0; i < ${count}; i++) {
    if (weight[i] <= 0.) continue;
    vec3 c = look(i, at, 0.);
    float w = colored ? weight[i] * exp(dot(asked, c - .35)) : weight[i];
    all += w * c;
    total += w;
  }
  all /= total;
  for (int n = 0; n < spotCount; n++) {
    float up = spot[n].w * falloff(at, spot[n]);
    if (up < .003) continue;
    vec3 c = look(int(subject[n].x), at, subject[n].y);
    // Leaves come up before the sky and shade behind them.
    float m = max(c.r, max(c.g, c.b));
    float leaf = smoothstep(.1, .55, (c.r - c.b) / max(m, .15)) * smoothstep(.06, .34, m);
    float g = up / (1. - up) * mix(.12, 1., leaf);
    all = (all + g * c) / (1. + g);
  }
  // The print is about two levels darker than a true average.
  ink = vec4(all - vec3(2.5, 1.29, 2.1) / 255., 1);
}`

export function lightTable(surface) {
  const gl = surface.getContext('webgl2', { alpha: false, antialias: false })
  if (!gl) throw Error('Autumn leaves composite needs WebGL 2.')
  const program = gl.createProgram()
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  const at = Object.fromEntries(
    ['place', 'bend', 'weight', 'spot', 'subject', 'tint', 'key', 'spotCount', 'tintCount'].map((name) => [name, gl.getUniformLocation(program, name)]),
  )
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, gl.createTexture())
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY, levels, gl.RGBA8, width, height, count)
  for (const [key, value] of [
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT],
    [gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT],
  ])
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, key, value)

  function add(i, image) {
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, width, height, 1, gl.RGBA, gl.UNSIGNED_BYTE, image)
    image.close()
  }
  const finish = () => gl.generateMipmap(gl.TEXTURE_2D_ARRAY)
  function expose({ poses, weights, key, focused }) {
    gl.viewport(0, 0, width, height)
    gl.uniform4fv(at.place, poses.flatMap((p) => [p.x, p.y, p.turn, p.zoom]))
    gl.uniform4fv(at.bend, poses.flatMap((p) => [p.ripple, ...p.phase, p.stretch]))
    gl.uniform1fv(at.weight, weights)
    gl.uniform3fv(at.key, key)
    // If there are ever too many, the faintest go first.
    const loud = (s) => s.share + Math.hypot(...s.tint) / 9
    const list = focused.length > spots ? [...focused].sort((a, b) => loud(b) - loud(a)).slice(0, spots) : focused
    // Keep the same order when a transition asks for both effects.
    gl.uniform1i(at.spotCount, list.some((s) => s.share > 0) ? list.length : 0)
    gl.uniform1i(at.tintCount, list.some((s) => s.tint.some(Boolean)) ? list.length : 0)
    if (list.length) {
      gl.uniform4fv(at.spot, list.flatMap((s) => [s.x, s.y, s.reach, s.share]))
      gl.uniform2fv(at.subject, list.flatMap((s) => [s.photo, s.soft]))
      gl.uniform3fv(at.tint, list.flatMap((s) => s.tint))
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  function dispose() {
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
  return { add, finish, expose, dispose }
}
