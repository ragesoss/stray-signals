layout(local_size_x = 8, local_size_y = 8) in;

#include <lib/shaders/noise.glsl>
#include <lib/shaders/utils.glsl>
#include <lib/shaders/sdf.glsl>

layout(rgba8) uniform writeonly image2D output_image;

uniform float antialiasing = 0.28;
uniform bool enable_antialiasing;

vec3 image(vec2 uv) {
  vec3 bg = vec3(0);
  vec3 col1 = vec3(0.96, 0.02, 0.42);
  vec3 col2 = vec3(1, 0.65, 0.07);

  vec3 color = bg;

  vec2 p = uv;
  p *= 2;
  float theta = atan(p.y, p.x);
  float v = p.x / cos(theta) - 0.1 * sin(theta * 8);
  v -= noise(vec2(p.y * 2000)) * 0.02;
  v -= cos(p.y * 60) * 0.008;
  float offset = 0.42;
  float n = fbm(vec2(v * 20000)) - offset;

  vec3 shade = col1;
  shade = mix(shade, col2, step(n, 0.31 - offset));
  color = mix(color, shade, step(n, 0));
  color = mix(color, vec3(0), 0.5 * smoothstep(0, 0.5, length(uv)));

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
