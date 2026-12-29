layout(local_size_x = 8, local_size_y = 8) in;

#include <lib/shaders/noise.glsl>
#include <lib/shaders/utils.glsl>
#include <lib/shaders/sdf.glsl>
#include <art/kaleidoscope/base.glsl>

vec3 bg = vec3(0);
vec3 col1 = vec3(0.79, 0.59, 0.20);
vec3 col2 = vec3(0.79, 0.44, 0.22);
vec3 col3 = vec3(0.53, 0.35, 0.57);
vec3 col4 = vec3(0.38, 0.79, 0.67);

vec3 image(vec2 uv) {
  float t = time / 2;
  vec3 color = bg;
  vec2 p = uv;
  p = poincare_disc(p, ivec2(16, 3));
  float r = 1 - smoothstep(0, 0.76, length(p));

  {
    float t1 = mod(t, 20) - 10;
    vec2 cp = p * 16;
    float v = sin(cp.x * cp.x) - sin(cp.y * cp.y) - sin(t1 + cp.x * cp.y / fbm(cp));
    color = mix(color, col3, r * (1 - smoothstep(-0.3, 1, abs(v))));
    color = mix(color, col4, r * (1 - smoothstep(-0.2, 0.4, abs(v))));
  }
  {
    float t1 = mod(t, 20) - 10;
    vec2 cp = p * 16;
    float v = sin(cp.x - 1.57) - cos(cp.y - t) - sin(3 * (cp.x - 1.57)) + cos(3 * cp.y / fbm(cp));
    color = mix(color, col2, 1 - smoothstep(-1.6, 2.4, abs(v)));
    color = mix(color, col1, 1 - smoothstep(-0.2, 0.4, abs(v)));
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
