layout(local_size_x = 8, local_size_y = 8) in;

#include <lib/shaders/noise.glsl>
#include <lib/shaders/utils.glsl>
#include <lib/shaders/sdf.glsl>

layout(rgba8) uniform writeonly image2D output_image;

// uniform float time;
uniform float antialiasing = 0.28;
uniform bool enable_antialiasing;

vec3 image(vec2 uv) {
  vec3 bg = vec3(0.81, 0.71, 0.74);
  vec3 col1 = vec3(0.72, 0.14, 0.28);

  vec3 color = bg;

  vec2 p = uv * 0.25;
  float f = sin(60 * p.x) * sin(60 * p.y) - cos((500) * p.x * p.y);
  float theta = atan(p.y, p.x);
  float v = p.x / cos(theta) - f;
  v -= noise(p * 100) * 0.02;
  float offset = 0.42;
  float n = fbm(vec2(v * 300)) - 0.32 - offset * fbm(p * 8000);

  vec3 shade = col1;
  color = mix(color, shade, step(n, 0));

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
