layout(local_size_x = 8, local_size_y = 8) in;

#include <lib/shaders/noise.glsl>
#include <lib/shaders/utils.glsl>
#include <lib/shaders/sdf.glsl>
#include <lib/shaders/complex.glsl>

layout(rgba8) uniform writeonly image2D output_image;

uniform float antialiasing = 0.28;
uniform bool enable_antialiasing;

const int max_iterations = 600;
const int threshold = 100;

const vec3 c1 = vec3(1, 0.3, 0.38);
const vec3 c2 = vec3(1, 0.8, 0.4);
const vec3 c3 = vec3(0.3, 0.56, 0.6);
const vec3 c4 = vec3(0);
const vec3 c5 = vec3(0, 0.7, 0.7);
const vec3 bg = vec3(0, 0.14, 0.14);

vec3 image(vec2 uv) {
  vec2 p = uv;
  p -= vec2(0, 0.24);
  float tilt = 3 * PI / 4;
  p *= mat2x2(cos(tilt), -sin(tilt), sin(tilt), cos(tilt));
  p *= 7.7;

  vec2 c = p;
  c = cdiv(vec2(1), c);
  vec2 z = vec2(0);
  vec2 last_z;
  int iterations;
  float last_dist;
  for (iterations = 0; iterations < max_iterations; iterations++) {
    last_z = z;
    z = cmul(z, z) + c;
    last_dist = length(z - last_z);
    if (last_dist > threshold)
      break;
  }

  float f = float(iterations) / max_iterations;

  vec3 color = bg;
  color = mix(color, c5, step(f, 0.9));
  color = mix(color, c4, 1 - smoothstep(0.08, 0.1, f));
  color = mix(color, c3, 1 - smoothstep(0.03, 0.08, f));
  color = mix(color, c2, 1 - smoothstep(0.016, 0.03, f));
  color = mix(color, c1, 1 - smoothstep(0.006, 0.016, f));
  color = mix(color, mix(c1, vec3(0), 0.12), step(f, 0.006));
  color = mix(color, c1, 1 - smoothstep(0.0, 0.006, f));

  return color;
}

vec3 antialiased_image(vec2 uv) {
  vec2 resolution = vec2(imageSize(output_image).xy);
  float s = antialiasing / max(resolution.x, resolution.y);
  vec3 sum = vec3(0);
  int count = 0;
  for (int i = -2; i < 2; i++)
    for (int j = -2; j < 2; j++, count++)
      sum += image(uv + vec2(i, j) * s);
  return sum / count;
}

void computemain() {
  vec2 resolution = vec2(imageSize(output_image).xy);
  float aspect_ratio = resolution.y / resolution.x;
  vec2 uv = (gl_GlobalInvocationID.xy - resolution / 2) * vec2(1.0, aspect_ratio) / resolution;

  vec3 color = enable_antialiasing ? antialiased_image(uv) : image(uv);

  color = clamp(color, 0, 1);
  imageStore(output_image, ivec2(gl_GlobalInvocationID.xy), vec4(color, 1));
}
