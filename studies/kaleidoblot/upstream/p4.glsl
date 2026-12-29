layout(local_size_x = 8, local_size_y = 8) in;

#include <lib/shaders/noise.glsl>
#include <lib/shaders/utils.glsl>
#include <lib/shaders/sdf.glsl>
#include <art/kaleidoscope/base.glsl>

vec3 bg = vec3(0);
vec3 col1 = vec3(0.42, 0.15, 0.62);
vec3 col2 = vec3(0.22, 0.02, 0.78);
vec3 col3 = vec3(0.15, 0.37, 0.56);
vec3 col4 = vec3(0.98, 0.67, 0.05);
vec3 col5 = vec3(0.98, 0.35, 0.05);
vec3 col6 = vec3(0.75, 0.18, 0.00);

vec3 image(vec2 uv) {
  float t = time * 0.3;
  vec3 color = bg;
  vec2 p = uv;
  p = poincare_disc(p, ivec2(6, 4));

  for (int i = 0; i < 160; i++) {
    vec2 vel = (vec2(sin(random() * t), cos(random() * t)) - 0.5) * 0.2;
    vec2 o = vel + vec2(random(), random()) * 0.5;
    float r = mix(random() * 0.03, random() * 0.1, step(i, 20));
    vec2 oval = mix(vec2(1), vec2(random(), random()), step(mod(i, 17.), 1));
    float v = sdf_circle((p - o) * oval, r);
    float ring = 1 - smoothstep(-0.01, 0.02, v);
    vec3 c1 = mix(col4, col5, ring);
    vec3 c2 = mix(col1, col2, ring);
    vec3 c3 = mix(col5, col6, ring);
    vec3 c4 = mix(col2, col3, ring);
    vec3 col = vec3(0);
    col = mix(col, c4, step(mod(i, 4.), 3));
    col = mix(col, c3, step(mod(i, 4.), 2));
    col = mix(col, c2, step(mod(i, 4.), 1));
    col = mix(col, c1, step(mod(i, 4.), 0));
    color = mix(color, col, step(v, 0));
  }

  return color;
}

void computemain() {
  vec2 resolution = vec2(imageSize(output_image).xy);
  vec2 uv = (gl_GlobalInvocationID.xy - resolution / 2) / min(resolution.x, resolution.y);

  vec3 color = render(uv);
  imageStore(output_image, ivec2(gl_GlobalInvocationID.xy), vec4(clamp(color, 0, 1), 1));
}
