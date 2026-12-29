layout(local_size_x = 8, local_size_y = 8) in;

#include <lib/shaders/noise.glsl>
#include <lib/shaders/utils.glsl>
#include <lib/shaders/sdf.glsl>

layout(rgba8) uniform writeonly image2D output_image;

uniform float antialiasing = 0.28;
uniform bool enable_antialiasing;

vec3 image(vec2 uv) {
  vec3 bg = vec3(0.1, 0.3, 0.5);
  vec3 col1 = mix(bg, vec3(0), 0.1);
  vec3 col2 = mix(bg, vec3(1, 0.7, 0.7), 0.2);
  vec3 col3 = vec3(0.1, 0.41, 0.51);
  vec3 col4 = vec3(1, 0.18, 0.36);

  vec3 color = bg;

  {
    vec2 p = uv;
    float v = p.x;
    float n = fbm(vec2(v * 4000)) - 0.6 * noise(vec2(v.x * 2000));
    color = mix(color, col1, step(n, 0));
  }

  {
    vec2 p = uv + 0.2;
    float v = p.y;
    v -= noise(p * 100) * 0.001;
    float n = fbm(vec2(v * 6000)) - 0.5 * noise(vec2(v * 4));
    color = mix(color, col3, step(n, 0));
  }

  {
    vec2 p = uv;
    float v = p.x;
    float n = fbm(vec2(v * 5000)) - 0.6 * noise(vec2(v.x * 2000));
    vec3 shade = bg;
    shade = mix(shade, col2, 1 - smoothstep(0.1, 0.4, fbm((uv - vec2(0.24, -0.3)) * 3)));
    color = mix(color, shade, step(n, 0));
  }

  {
    vec2 p = uv - 0.3;
    float v = p.y;
    v -= noise(p * 100) * 0.001;
    float n = fbm(vec2(v * 6000)) - 0.3 * fbm((p - vec2(-0.8, 0)) * 3);
    color = mix(color, col4, step(n, 0));
  }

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
