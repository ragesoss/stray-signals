layout(local_size_x = 8, local_size_y = 8) in;

#include <lib/shaders/noise.glsl>
#include <lib/shaders/utils.glsl>
#include <lib/shaders/sdf.glsl>
#include <art/kaleidoscope/base.glsl>

vec3 bg = vec3(0.86, 0.68, 0.40);
vec3 col1 = vec3(0.79, 0.59, 0.20);
vec3 col2 = vec3(0.79, 0.44, 0.22);
vec3 col3 = vec3(0.08, 0.36, 0.58);
vec3 col4 = vec3(0.08, 0.56, 0.38);

vec3 image(vec2 uv) {
  float t = time / 2;
  vec3 color = bg;
  vec2 p = uv;
  p = poincare_disc(p, ivec2(8, 3));

  {
    vec2 p1 = p * 68;
    float n1 = fbm(vec3(p1 + fbm(p1 * fbm(p1 / 202)), t), 2) - 0.2;
    vec3 shcol1 = mix(col2, col1, smoothstep(0, 0.38, n1));
    color = mix(color, col1, step(n1, 0.42));
    color = mix(color, col2, step(n1, 0.12));
  }

  {
    vec2 p2 = p * 40 + PI;
    float n2 = fbm(vec3(p2 + fbm(p2 / 100), t), 2) - 0.3;
    color = mix(color, col3, step(n2, 0.1));
    color = mix(color, col4, step(n2, -0.05));
  }

  return color;
}

void computemain() {
  vec2 resolution = vec2(imageSize(output_image).xy);
  vec2 uv = (gl_GlobalInvocationID.xy - resolution / 2) / min(resolution.x, resolution.y);
  uv *= 1.2;

  vec3 color = render(uv);
  imageStore(output_image, ivec2(gl_GlobalInvocationID.xy), vec4(clamp(color, 0, 1), 1));
}
