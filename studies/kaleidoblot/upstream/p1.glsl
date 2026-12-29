layout(local_size_x = 8, local_size_y = 8) in;

#include <lib/shaders/noise.glsl>
#include <lib/shaders/utils.glsl>
#include <lib/shaders/sdf.glsl>
#include <art/kaleidoscope/base.glsl>

float noisepattern(vec2 p, float t) {
  return fbm(vec3(p + fbm(p * fbm(p / 5)), t), 3) - 0.30;
}

vec3 bg_color = vec3(0.13, 0.15, 0.17);
vec3 patbg_color = vec3(0.11, 0.18, 0.20);
vec3 pat1_color = patbg_color;
vec3 pat2_color = vec3(0.06, 0.28, 0.28);
vec3 pat3_color = vec3(0.30, 0.15, 0.23);

vec3 image(vec2 uv) {
  vec3 color = bg_color;
  vec2 p = uv;

  float tilt = -PI / 6;
  p *= mat2x2(cos(tilt), -sin(tilt), sin(tilt), cos(tilt));

  p = poincare_disc(p, ivec2(3, 3));

  { // background pat
    float speed = 0.25;
    float dur = 20.;
    float t = mod(time, dur);
    int dir = int((t / dur) * 2.);
    t = (dir == 0 ? t : dur - t) * speed;
    vec2 patp = (p - vec2(0.2)) * 20;
    float pat = sin(patp.x * patp.x) - sin(patp.y * patp.y) - cos(t * patp.x * patp.y) * sin(patp.y);
    color = mix(color, patbg_color, step(pat, 0));
  }
  { // specs
    float t = time / 2.2;
    color = mix(color, pat1_color, step(noisepattern(p * 60 + 100, t), 0));
    float pat2 = noisepattern(p * 40 + 11, t + 1.1) - 0.04;
    color = mix(color, pat2_color, step(pat2, 0));
    color = mix(color, mix(pat2_color, vec3(0), 0.1), step(pat2, -0.1));
    float pat3 = noisepattern(p * 20, t);
    color = mix(color, pat3_color, step(pat3, 0));
    color = mix(color, mix(pat3_color, vec3(0), 0.08), step(pat3, -0.05));
  }

  return color;
}

void computemain() {
  vec2 resolution = vec2(imageSize(output_image).xy);
  float aspect_ratio = resolution.y / resolution.x;
  vec2 uv = (gl_GlobalInvocationID.xy - resolution / 2) * vec2(1.0, aspect_ratio) / resolution;

  float t = time / 3;
  vec2 offset = vec2(mod(t * sin(t * 8), 0.02), 0);

  float tilt = 0, scale = 1.0;
  float div1 = mod(t * 10, 17);
  int s1 = 7, s2 = 15;
  bool gshake = int(div1) == s1; // || int(div1) == s2
  // tilt = mix(tilt, PI / 3, ease_in_out_quart(smoothstep(s1 + 1, s1 + 2, div1)));
  // scale = mix(scale, 1.3, ease_in_out_quart(smoothstep(s1 + 1, s1 + 1.5, div1)));
  // scale = mix(scale, 1, ease_in_out_quart(smoothstep(s1 + 1.5, s1 + 2, div1)));
  // tilt = mix(tilt, PI / 2, step(div1, s2 + 2) * smoothstep(s1 + 1, 30, div1));
  // tilt = mix(tilt, 0, ease_in_out_quart(smoothstep(s2 + 1, s2 + 2, div1)));
  // scale = mix(scale, 1.3, ease_in_out_quart(smoothstep(s2 + 1, s2 + 1.5, div1)));
  // scale = mix(scale, 1, ease_in_out_quart(smoothstep(s2 + 1.5, s2 + 2, div1)));

  // float redify = smoothstep(s1 + 2, s2, div1);
  // float bluify = smoothstep(s1 - 2, s1 + 1, mod(t * 10, s1 + 1));

  // uv *= mat2x2(cos(tilt), -sin(tilt), sin(tilt), cos(tilt));
  // uv *= scale;

  vec3 color = render(uv);

  if (int(t * 5) % 20 == 5) {
    color.r = (color.r + image(uv + offset).r / 2 + image(uv - offset).r / 2) / 2.;
    color.b = (color.b + image(uv + vec2(0, offset.y)).b + image(uv - vec2(0, offset.y)).b) / 3.;
  } else if (gshake) {
    color.g = (color.g + image(uv + offset).g / 2 + image(uv - offset).g / 2) / 2.;
    color.b = (color.b + image(uv + vec2(0, offset.y)).b + image(uv - vec2(0, offset.y)).b) / 3.;
  }
  // color.r *= (1 + redify);
  // color.b *= (1 + bluify);

  imageStore(output_image, ivec2(gl_GlobalInvocationID.xy), vec4(color, 1));
}
