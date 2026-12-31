// After Akshay Nair's Flow (MIT, upstream/flow/LICENSE). One row of launch
// records serves both passes. The seed, velocity and timing come from flow.js.
import { flowGrid } from './flow.js'

const { scale, mesh, segments } = flowGrid
export const perRow = 32
export const pathSize = segments + 4 // Two halves, each with the last sample and a pad.
const header = `#version 300 es
precision highp float;
precision highp int;
uniform highp sampler2D launches;
const int perRow = ${perRow};
const int steps = ${segments};
const int halfSteps = steps / 2;
const float scale = ${scale};
vec4 recordAt(int strand, int slot) {
  return texelFetch(launches, ivec2((strand % perRow) * 4 + slot, strand / perRow), 0);
}
float unit(float v) { return clamp(v, 0., 1.); }
`

// Two invocations per strand. Each captures 25 points, including the shared
// midpoint. This fits WebGL 2's 64-component minimum for interleaved feedback.
// The second invocation integrates from the same seed to keep the join exact.
export const outputs = Array.from({ length: segments / 4 + 1 }, (_, i) => 'route' + i)
export const trace =
  header +
  `
uniform highp sampler2D field;
uniform highp sampler2D currentMap;
${outputs.map((n) => 'out vec4 ' + n + ';').join('\n')}

vec2 sampleGrid(highp sampler2D grid, vec2 uv) {
  vec2 loc = clamp(uv, vec2(0.), vec2(textureSize(grid, 0)) - 1.001);
  ivec2 p = ivec2(loc);
  vec2 f = fract(loc);
  vec2 lo = mix(texelFetch(grid, p, 0).xy, texelFetch(grid, p + ivec2(1,0), 0).xy, f.x);
  vec2 hi = mix(texelFetch(grid, p + ivec2(0,1), 0).xy, texelFetch(grid, p + ivec2(1), 0).xy, f.x);
  return mix(lo, hi, f.y);
}

void main() {
  int strand = gl_VertexID / 2;
  int start = (gl_VertexID % 2) * halfSteps;
  vec4 seed = recordAt(strand, 0);
  vec4 style = recordAt(strand, 1);
  vec2 limits = recordAt(strand, 3).zw;
  vec2 position = seed.xy, velocity = seed.zw;
  gl_Position = vec4(0., 0., 0., 1.);
  gl_PointSize = 1.;
  vec2 prev = vec2(0.);
  for (int k = 0; k <= start + halfSteps; ++k) {
    if (k >= start) {
      vec2 p = position * scale;
      p += sampleGrid(currentMap, p / ${mesh}.0);
      int i = k - start;
      if (i == halfSteps) ${outputs.at(-1)} = vec4(p, 0., 0.);
      else if ((i % 2) == 0) prev = p;
      ${outputs
        .slice(0, -1)
        .map((name, i) => `else if (i == ${i * 2 + 1}) ${name} = vec4(prev, p);`)
        .join('\n      ')}
    }
    if (k == start + halfSteps) break;
    for (float left = style.x; left > 0.; left -= 12.) {
      float dt = min(12., left);
      velocity += limits.y * dt * sampleGrid(field, position / 20. - .5);
      float m = dot(velocity, velocity);
      if (m > limits.x * limits.x) velocity *= limits.x / sqrt(m);
      position += velocity * dt;
    }
  }
}
`

export const discard = `#version 300 es
precision highp float;
void main() {}
`

// An instance paints one strand. Keep the original order of the main stroke,
// percussion fork and Echoes hairs at every step, including during a morph.
export const stroke =
  header +
  `
uniform highp sampler2D paths;
uniform vec2 size;
uniform float zoom;
uniform vec4 weights;  // spiral, thick, echo, mid-colour
uniform vec2 light;    // saturation, accent
uniform int first, copies, branches, dots;
flat out vec4 edge;
flat out vec4 ink;
flat out int axis;

vec2 pointAt(int strand, int k) {
  // Transform feedback packs each half into 13 vec4s viewed as 26 RG texels.
  int index = k < halfSteps ? k : k + 2;
  return texelFetch(paths, ivec2((strand % perRow) * ${pathSize} + index, strand / perRow), 0).xy;
}
vec2 tangent(vec2 v) { float d = length(v); return d > 0. ? v / d : vec2(0.); }
vec3 unpackInk(float rgb) {
  return vec3((ivec3(int(rgb)) >> ivec3(0, 8, 16)) & 255);
}
vec3 blend(vec3 a, vec3 b, float f) {
  return floor(mix(a, b, floor(unit(f) * 256. + .5) / 256.));
}
void place(vec2 p) {
  gl_Position = vec4((p / size * 2. - 1.) * vec2(1., -1.), 0., 1.);
}
void main() {
  int strand = first + gl_InstanceID;
  vec4 style = recordAt(strand, 1); // step length, width, alpha, phase
  vec4 hits = recordAt(strand, 2);  // burst, front, fork, jet front or -1
  vec2 pigment = recordAt(strand, 3).xy;
  int q = gl_VertexID / 4 - dots;
  vec2 side = vec2(gl_VertexID & 1, (gl_VertexID >> 1) & 1);
  gl_Position = vec4(-2., -2., 0., 1.);
  if (style.z < 1.) return;
  if (q < 0) {
    vec2 p = pointAt(strand, 0);
    ink = vec4(unpackInk(pigment.x), style.z * weights.x * (.85 + .15 * cos(style.w * 6.2831853)));
    axis = 2;
    p *= zoom;
    float reach = 1.3 * zoom + .5;
    edge = vec4(p, reach, 0.);
    place(p + .5 + (side * 2. - 1.) * (reach + .01));
    return;
  }
  int k = q / copies, kind = q % copies;
  bool branch = kind == 1 && branches == 1;
  if ((branch && hits.z == 0.) || (kind > branches && k == 0)) return;
  float u = (float(k) + .5) / float(steps);
  float width = style.y;
  if (hits.w >= 0.) {
    float d = hits.w - u;
    ink = vec4(unpackInk(pigment.x), style.z * unit(d * 60.) * (1. - d / .55));
  } else {
    float mid = 1. - abs(2. * u - 1.);
    float crest = unit(1. - abs(u - hits.y) * 4.) * hits.x;
    float wave = unit(1.25 - abs(fract(style.w - u * .68 + .5) - .5) * 2.5);
    vec3 colour = blend(unpackInk(pigment.x), unpackInk(pigment.y), mix(u, mid, weights.w));
    float taper = mid * (1. - weights.x - weights.y - weights.z)
                + weights.x * (1. - u) * .65 + weights.y + weights.z * .85;
    ink = vec4(blend(colour, vec3(255, 248, 220), light.y + .4 * crest),
               style.z * min(1., taper * light.x * (.2 + wave + crest + weights.y * .36)));
  }
  if (ink.a < 1.) return;
  vec2 p = pointAt(strand, k), end = pointAt(strand, k + 1);
  if (branch) {
    vec2 offset = vec2(10., -7.) * hits.z * (strand % 2 == 0 ? -1. : 1.);
    if (k > 0) p += sin((u - 1. / float(steps)) * 3.14159265) * offset;
    end += sin(u * 3.14159265) * offset;
    width = .84;
    ink.a *= hits.z * .7;
  } else if (kind > branches) {
    float h = float(kind - branches);
    float d = .13 * (h * 4.7) * (h * 4.7) * scale;
    end += tangent(end - p) * d;
    p += tangent(p - pointAt(strand, k - 1)) * d;
    width = .86;
    ink.a *= weights.z * (1. - h / 11.) * .93;
  }
  if (ink.a < 1.) return;
  // Integration and collision limits stay in the original coordinates.
  // Rasterize each segment, fork and fan directly on the display grid.
  p *= zoom;
  end *= zoom;
  width *= zoom;
  // The major axis covers the half-open interval [ceil(start), ceil(end)).
  // Put integer brush samples at pixel centres, including on steep lines.
  axis = abs(end.x - p.x) < abs(end.y - p.y) ? 1 : 0;
  if (axis == 1) { p = p.yx; end = end.yx; }
  if (p.x > end.x) { vec2 tmp = p; p = end; end = tmp; }
  if (end.x - p.x < .001 || ceil(p.x) == ceil(end.x)) return;
  float slope = (end.y - p.y) / (end.x - p.x);
  float radius = .5 * width * sqrt(1. + slope * slope);
  edge = vec4(p, slope, radius);
  float j = ceil(side.x == 0. ? p.x : end.x);
  float centre = p.y + .5 + slope * (j - .5 - p.x);
  vec2 pos = vec2(j, centre + (side.y * 2. - 1.) * max(1.01, radius + .51));
  place(axis == 1 ? pos.yx : pos);
}
`

export const brush = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 size;
flat in vec4 edge;
flat in vec4 ink;
flat in int axis;
out vec4 colour;

void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) - .5;
  float coverage;
  if (axis == 2) {
    coverage = clamp(edge.z - length(p - edge.xy), 0., 1.);
  } else {
    if (axis == 1) p = p.yx;
    float centre = edge.y + edge.z * (p.x - edge.x);
    float d = abs(p.y - centre), r = edge.w;
    if (r < .5) {
      if (centre < 0. || centre >= (axis == 1 ? size.x : size.y) - 1.) discard;
      coverage = 2. * r * (1. - d);
    } else coverage = min(1., r + .5 - d);
  }
  float alpha = floor(ink.a * coverage);
  if (alpha < 1.) discard;
  // Canvas truncates each 8-bit mix. Bias premultiplied ink down by
  // just under half a byte to approximate that on a rounding framebuffer.
  float a = alpha / 256.;
  colour = vec4((ink.rgb * a - (alpha < 256. ? .499 : 0.)) / 255., a);
}
`
