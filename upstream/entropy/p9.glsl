layout(local_size_x = 8, local_size_y = 8) in;

#include <lib/shaders/noise.glsl>
#include <lib/shaders/utils.glsl>
#include <lib/shaders/sdf.glsl>

uniform uint circles_count;
uniform float circles[1000 * 3];

layout(rgba8) uniform writeonly image2D output_image;

uniform float antialiasing = 0.28;
uniform bool enable_antialiasing;

vec3 image(vec2 uv) {
  vec3 bg = vec3(0.08, 0.2, 0.12);
  vec3 col1 = vec3(0.1, 0.8, 0.4);
  vec3 col2 = vec3(0.62, 0.26, 0.20);
  vec3 col3 = vec3(0.2, 0.29, 0.42);

  vec3 color = bg;

  float all = 1;
  for (int i = 0; i < circles_count; i++) {
    vec2 p = uv - (vec2(circles[i * 3], circles[i * 3 + 1]) - 0.5) * 0.6;
    float r = circles[i * 3 + 2] * 0.6;
    float v = sdf_circle(p, r);

    float n = fbm(vec2(v * 1000)) - 0.7 * fbm(vec2(uv * 3000));
    color = mix(color, col2, step(v, 0) * step(n, 0.06));
    color = mix(color, col1, step(v, 0) * step(n, 0));
    all = min(all, v);
  }

  float n = fbm(vec2(all * 800)) - 0.8 * fbm(vec2(uv * 3000));
  color = mix(color, col3, (1 - step(all, 0)) * step(n, 0.05));
  color = mix(color, col1, (1 - step(all, 0)) * step(n, -0.05));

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
