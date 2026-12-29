layout(local_size_x = 8, local_size_y = 8) in;

#include <lib/shaders/noise.glsl>
#include <lib/shaders/utils.glsl>
#include <lib/shaders/sdf.glsl>

layout(rgba8) uniform writeonly image2D output_image;

uniform float antialiasing = 0.28;
uniform bool enable_antialiasing;

vec3 image(vec2 uv) {
  vec3 bg = vec3(0.1, 0.3, 0.5);
  vec3 col1 = mix(bg, vec3(1), 0.2);
  vec3 col2 = vec3(0.99, 0.20, 0.32);
  vec3 col3 = vec3(0.46, 0.72, 0.54);

  vec3 color = bg;

  float cut1 = length(uv) - 0.3;
  float cut2 = length(uv) - 0.18;
  float vert = 1 - step(max(cut1, -cut2), 0);

  {
    vec2 p = mix(uv, vec2(uv.y, uv.x), vert);
    float v = p.x + sin(p.y * 100) * 0.01;
    v -= noise(p * 100) * 0.1;
    float n = fbm(vec2(v * 5000)) - 0.8 * fbm(vec2(v.x * 40));
    vec3 shade = col3;
    shade = mix(shade, col1, step(cut1, 0));
    shade = mix(shade, col2, step(cut2, 0));
    color = mix(color, shade, step(n, 0));
  }

  color = mix(color, vec3(0), step(cut2, 0) * smoothstep(-0.10, 0.1, cut2));
  color = mix(color, vec3(0), (1 - step(cut1, 0)) * (1 - smoothstep(0.18, 0.4, length(uv))));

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
  color += random(uv) * 0.12;

  color = clamp(color, 0, 1);
  imageStore(output_image, ivec2(gl_GlobalInvocationID.xy), vec4(color, 1));
}
