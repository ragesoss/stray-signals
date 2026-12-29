layout(local_size_x = 8, local_size_y = 8) in;

#include <lib/shaders/noise.glsl>
#include <lib/shaders/utils.glsl>
#include <lib/shaders/sdf.glsl>

layout(rgba8) uniform writeonly image2D output_image;

uniform float antialiasing = 0.28;
uniform bool enable_antialiasing;

vec3 image(vec2 uv) {
  vec3 color = vec3(0);

  vec2 p = (uv - vec2(0, -0.31)) * 0.2;
  float v = p.y / sin(atan(p.y, p.x));
  v -= fbm(vec2(abs(p.x) * 40)) * 0.01;
  v -= tan(p.y * 100) * 0.006;
  float n = fbm(vec2(v * 400)) - 0.42;

  vec3 col1 = vec3(0.36, 0.06, 0.72);
  col1 = mix(col1, vec3(0.2, 0.86, 0.6), step(n, -0.08));
  col1 = mix(col1, vec3(0.96, 0.16, 0.52), step(n, -0.16));
  color = mix(color, col1, step(n, 0));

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
  // color += random(uv) * 0.12;

  color = clamp(color, 0, 1);
  imageStore(output_image, ivec2(gl_GlobalInvocationID.xy), vec4(color, 1));
}
