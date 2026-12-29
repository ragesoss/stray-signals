layout(local_size_x = 8, local_size_y = 8) in;

#include <lib/shaders/noise.glsl>
#include <lib/shaders/utils.glsl>
#include <lib/shaders/sdf.glsl>

layout(rgba8) uniform writeonly image2D output_image;

uniform float antialiasing = 0.28;
uniform bool enable_antialiasing;

vec3 image(vec2 uv) {
  vec3 bg = vec3(0.06, 0.11, 0.16);
  vec3 col1 = vec3(0.02, 0.42, 0.92);
  vec3 col2 = vec3(1, 0.55, 0.27);

  vec3 color = bg;

  vec2 p = uv;
  p *= 10;
  vec2 pp = (p - vec2(2, -1)) * 1;
  float theta = atan(pp.y, pp.x);
  float r = pp.x / cos(theta) - 2.4;

  float f1 = pow(p.y, 3) * 0.05 - 0.8;
  float f2 = exp(p.x + 3) * 0.1 - sin(p.x * 2) * 0.2 - 0.5;
  float f3 = p.x * p.x * 0.1;

  float v = p.x;
  float v1 = v - f1;
  float v2 = p.y + f2;
  float v3 = p.y - f3;
  v = mix(v1, mix(v2, v3, 1 - step(p.y + f2, 0)), step(v, f1));
  v = mix(v, r, step(r, 0));
  float offset = 0.48;
  float n = fbm(vec2(v * 200)) - offset * (0.1 + fbm(vec2(v * 1000 + 5.6)));

  vec3 shade = col1;
  shade = mix(shade, col2, step(n, 0.42 - offset));
  color = mix(color, shade, step(n, 0));

  color = mix(color, mix(color, vec3(0), 0.8), step(max(v1, -v2), 0) * (1 - smoothstep(-0.4, 0.4, v2)));
  color = mix(color, mix(color, vec3(0), 0.8), step(v1, 0) * smoothstep(-0.4, 0.4, v1));
  color = mix(color, mix(color, vec3(0), 0.8), (1 - step(r, 0)) * (1 - smoothstep(-0.4, 0.4, r)));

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
  color += random(uv) * 0.1;

  color = clamp(color, 0, 1);
  imageStore(output_image, ivec2(gl_GlobalInvocationID.xy), vec4(color, 1));
}
