layout(local_size_x = 8, local_size_y = 8) in;

#include <lib/shaders/noise.glsl>
#include <lib/shaders/utils.glsl>
#include <lib/shaders/sdf.glsl>
#include <art/kaleidoscope/base.glsl>

vec3 bg = vec3(0.93, 0.90, 0.82);
vec3 col1 = vec3(0.70, 0.71, 0.69);
vec3 col2 = vec3(0.84, 0.67, 0.51);

vec3 image(vec2 uv) {
  float t = time / 4;
  vec3 color = bg;
  vec2 p = uv;
  p = poincare_disc(p, ivec2(7, 3));
  float r = 1 - smoothstep(0, 0.76, length(p));
  float thic = 0.002;

  for (int i = 0; i < 10; i++) {
    vec2 cp = p;
    float v = sdf_box(cp - vec2(0.2, 0.1), vec2(0.5, 0.02 * i + (sin(t) - 1) * 0.08), 0);
    vec3 col = mix(col1, col2, step(mod(i, 2.), 0));
    color = mix(color, col, step(abs(v) - thic, 0));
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
