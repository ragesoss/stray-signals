layout(local_size_x = 8, local_size_y = 8) in;

#include <lib/shaders/noise.glsl>
#include <lib/shaders/utils.glsl>
#include <lib/shaders/sdf.glsl>
#include <lib/shaders/complex.glsl>
#include <art/kaleidoscope/base.glsl>

vec3 bg = vec3(0.96, 0.90, 0.86);
vec3 col1 = vec3(0.07, 0.01, 0.03);
vec3 col1_acc = vec3(0.9, 0.35, 0.47);
vec3 col2 = bg;

const int max_iter = 300;
const float infin = 50.;

vec3 image(vec2 uv) {
  float t = (time + 8) / 10;
  vec3 color = bg;
  vec2 p = uv;
  p = poincare_disc(p, ivec2(8, 3));

  p += vec2(0.4, 0);
  p *= mat2x2(cos(t), -sin(t), sin(t), cos(t));
  p -= vec2(0.8, 0);

  vec2 c = cdiv(vec2(1, 0), p * 3);
  vec2 z = vec2(0);
  vec2 prev_z = vec2(0);
  int i = 0;
  for (i = 0; i < max_iter && length(z - prev_z) <= infin; i++) {
    prev_z = z;
    z = ccos(z) + ctan(z) + c;
  }

  float f = float(i) / max_iter;
  color = mix(color, col2, step(f, 0.9));
  color = mix(color, col1_acc, step(f, 0.3));
  color = mix(color, col1, step(f, 0.1));
  color = mix(color, col2, step(f, 0.02));
  color = mix(color, col1_acc, step(f, 0.016));
  color = mix(color, col2, step(f, 0.01));

  return color;
}

void computemain() {
  vec2 resolution = vec2(imageSize(output_image).xy);
  vec2 uv = (gl_GlobalInvocationID.xy - resolution / 2) / min(resolution.x, resolution.y);
  uv *= 1.2;

  vec3 color = render(uv);
  imageStore(output_image, ivec2(gl_GlobalInvocationID.xy), vec4(clamp(color, 0, 1), 1));
}
