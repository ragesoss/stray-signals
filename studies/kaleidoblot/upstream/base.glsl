layout(rgba8) uniform writeonly image2D output_image;

uniform float time = 0;
uniform float antialiasing = 0.28;
uniform bool enable_antialiasing;

vec2 poincare_disc(in vec2 uv, in ivec2 tiling) {
  vec2 p = uv;

  float theta1 = PI / tiling.x;
  vec2 mnorm = vec2(-sin(theta1), cos(theta1));

  float theta2 = PI / tiling.y;

  float c = cos(theta2) / sqrt(cos(theta2) * cos(theta2) - sin(theta1) * sin(theta1));
  vec2 ccenter = vec2(c, 0.0);
  float radiussq = c * c - 1.0;

  int reflections = 16;
  for (int i = 0; i < reflections; i++) {
    bool ch = false;

    if (p.y < 0.) {
      p.y = -p.y;
      ch = true;
    }

    float d = dot(p, mnorm);
    if (d > 0.) {
      p -= 2. * d * mnorm;
      ch = true;
    }

    vec2 pp = p - ccenter;
    float lensq = dot(pp, pp);
    if (lensq < radiussq) {
      p = ccenter + pp * (radiussq / lensq);
      ch = true;
    }

    if (!ch) break;
  }

  return p;
}

// void kaleidoscope_section(in vec2 p, inout vec3 color);

// bool is_kaleidoscope_section_cut(in vec2 p, in int sections) {
//   float tilt = PI / float(sections);
//   vec2 pp1 = p * mat2x2(cos(tilt), -sin(tilt), sin(tilt), cos(tilt));
//   vec2 pp2 = p * mat2x2(cos(-tilt), -sin(-tilt), sin(-tilt), cos(-tilt));
//   float cutoff = 1 - step(min(-pp2.y, pp1.y), 0);

//   return cutoff <= 0.;
// }

// void kaleidoscope(in vec2 p, in int sections, inout vec3 color) {
//   float del = 2. * PI / sections;
//   float theta = atan(p.y, p.x);
//   float id1 = floor(theta / del);
//   float id2 = id1 + 1.;
//   vec2 p1 = mat2(cos(del * id1), -sin(del * id1), sin(del * id1), cos(del * id1)) * p;
//   vec2 p2 = mat2(cos(del * id2), -sin(del * id2), sin(del * id2), cos(del * id2)) * p;
//   bool inverted = int(id1) % 2 == 0;
//   if (inverted)
//     p1.y = -p1.y;
//   else
//     p2.y = -p2.y;

//   if (is_kaleidoscope_section_cut(p1, sections))
//     kaleidoscope_section(p1, color);
//   if (is_kaleidoscope_section_cut(p2, sections))
//     kaleidoscope_section(p2, color);
// }

vec3 image(vec2 uv);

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

vec3 render(vec2 uv) {
  return enable_antialiasing ? antialiased_image(uv) : image(uv);
}
