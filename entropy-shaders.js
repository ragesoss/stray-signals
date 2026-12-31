// Entropy after Akshay Nair (MIT, upstream/entropy/LICENSE). The ten rules
// correspond to trace() in entropy.js. A grid stores signed contour positions
// and tints, never colours. Integer attachments preserve both float bit patterns
// on WebGL 2 without an extension for floating-point render targets.
import { sheetWidth, sheetHeight, step, rows, patterns } from './entropy.js'

export const vertex = `#version 300 es
void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  gl_Position = vec4(corner * 4. - 1., 0., 1.);
}`

const header = `#version 300 es
precision highp float;
precision highp int;
const int rows = ${rows};
const int spacing = ${step};
const int height = ${sheetHeight};
const int width = ${sheetWidth};
const int capacity = ${patterns.length};
uniform int ids[capacity];
`

export const contours =
  header +
  `
uniform highp sampler2D noiseTable, pressure;
uniform float u, flow, h;
uniform vec2 modes[5];
uniform vec3 shape[5];
uniform vec3 discs[25];
uniform int discCount;
uniform float change;
uniform vec4 axes[capacity], bends[capacity], folds[capacity], fronts[4];
uniform vec3 split, shapes[4];
out uvec2 field;

float grain(int k) {
  return texelFetch(noiseTable, ivec2(k & 255, (k >> 8) & 15), 0).r;
}
float jitter(float x) {
  int i = int(floor(x));
  return mix(grain(i), grain(i+1), smoothstep(0., 1., fract(x)));
}
float fibre(float x) {
  return .5*jitter(x) + .25*jitter(2.*x) + .15*jitter(4.*x) + .1*jitter(8.*x);
}
float angle(float y, float x) {
  if (x == 0.) return sign(y) * 1.57079632679;
  return atan(y, x);
}
float wave(float d) {
  float p = d * 1024.;
  int i = int(floor(p));
  if (i < 0 || i+1 >= textureSize(pressure, 0).x) return 0.;
  return mix(texelFetch(pressure, ivec2(i,0), 0).r,
             texelFetch(pressure, ivec2(i+1,0), 0).r, fract(p));
}

void main() {
  ivec2 at = ivec2(gl_FragCoord.xy);
  int id = ids[at.y / rows];
  vec2 point = (vec2(at.x, at.y % rows)*float(spacing) - .5*vec2(width,height))/float(width);
  float X = point.x, Y = point.y;
  float radius = length(point), theta = angle(Y,X);
  float bass = shape[0].x, roll = shape[0].y, depth = shape[0].z;
  float lead = shape[1].x, lift = shape[1].y, song = shape[1].z;
  float chord = shape[2].x, tilt = shape[2].y, span = shape[2].z;
  float pluck = shape[3].x, flick = shape[3].y, tug = shape[3].z, beat = shape[4].z;
  float w = sin(u*.63), sway = sin(u*.46), bend = .18*w + .09*h;
  float slant = .16*lead + .11*tilt + .04*pluck;
  float stretch = .23*bass - .19*span + .11*lift;
  float axis = id == 7 ? 0. : (id == 2 || id == 4 || id == 9 ? .65 : .16);
  float turn = axis * (.035*sin(u*.53) + .026*h);
  vec2 delta = point - axis*vec2(.018*sin(u*.61) + .0025*modes[1].x + .002*modes[2].y,
                                  .014*sin(u*.84) + .002*modes[1].y);
  float strand = axis*(.003*sin(Y*15.+u) + modes[3].y*sin(Y*61.-u)*.00065);
  float weave = (lead*sin(Y*10.) + lift*cos(Y*10.))*.048 +
    .022*(pluck*sin(Y*24.) + flick*cos(Y*24.)) + .017*beat*sin(Y*39.);
  float x = delta.x*cos(turn) - delta.y*sin(turn) + strand;
  float y = delta.y*cos(turn) + delta.x*sin(turn);
  int layer = at.y / rows;
  float extent = change*change;
  if (change > 0. && id != 7) {
    vec4 a = axes[layer], b = bends[layer], f = folds[layer];
    float px = x*a.x-y*a.y, py = y*a.x+x*a.y;
    x = px + change*(.14*a.z+.34*b.x*py) + extent*.058*sin(py*(6.+12.*b.y)+b.z+5.*px);
    y = py + change*(.09*a.w+.32*b.w*px) + extent*.052*cos(px*(9.+9.*f.x)+f.y-4.*py);
  }
  float r = (id == 7 ? radius : length(vec2(x,y))) + 1e-6;
  float knot = 3.*theta + 9.*(radius+1e-6), comb = X*59.+Y*20.;
  float motion = (id == 7 ? 0. : .58*dot(modes[0], vec2(cos(19.*radius),sin(19.*radius)))) +
    .46*dot(modes[1], vec2(sin(knot),cos(knot))) + 1.3*dot(modes[2], vec2(x,y)) +
    .24*dot(modes[3], vec2(sin(comb),cos(comb))) +
    .19*dot(modes[4], vec2(sin(75.*radius),cos(75.*radius)));

  float s = 0., shade = 0.;
  switch (id) {
    case 1: { // Accretion
      float fold = .08 + .048*depth + .028*chord + .018*lead;
      float px = abs(x + .27*weave) - fold;
      float a = angle(y,px) + sin(y*(3.+bend+.48*roll+.22*lift))*(2.+.24*span+.085*beat);
      float den = cos(a);
      s = 89.*px*den/(den*den+.0005) - 1.65*jitter(y*13.) - .5*sin(y*65.);
      shade = -.66*radius;
      break;
    }
    case 2: { // Stains
      float warp = x + .01*sin(y*5.+u) + .01*h*sin(x*13.) + weave +
        .042*span*sin(x*8.+y*4.) + .04*bass*cos(y*9.);
      float weft = y + .008*cos(x*10.+u) + .048*roll*sin(x*12.) + x*slant;
      s = 239.*warp + 2.*jitter(warp*55.);
      shade = weft*130. + jitter(x*9.+y*5.)*.7;
      break;
    }
    case 3: { // Mitosis
      float py = y+.31+.009*sway;
      float f = py*(20.+.34*h) + .1*w + 2.9*stretch*y + .34*roll +
        .82*(lead*cos(x*9.)+lift*sin(x*9.)) + .31*pluck*cos(x*24.) + .19*beat*sin(x*16.);
      if (change > 0.) {
        vec2 offset = vec2(x,y)-vec2(.24,.2)*split.xy;
        f = mix(f, 5.+(16.+9.*bends[layer].y)*length(offset) +
          2.7*folds[layer].z*sin(10.*x+6.*y+split.z),.9*extent);
      }
      float den = cos(f);
      s = 70.*length(vec2(x+slant*y, py-.085*depth-.047*chord)) - 4.*fibre(abs(x)*8.) -
        2.4*sin(f)*den/(den*den+.004);
      break;
    }
    case 4: { // Halo
      float py = y-.16+.098*depth-.044*lift+.014*beat, px = x+slant*.57+.2*weave;
      float d = length(vec2(px*(1.+stretch*.55),py))+1e-5;
      s = 71.*(2.*d + (py+px*(.09*lead+.07*chord))/d *
        (1.+bend*.27+.11*roll+.033*tug)) - .57*jitter(py*37.);
      shade = radius;
      break;
    }
    case 5: { // Separation
      float th = angle(y,x);
      float ring = r-.238-.014*w-.051*bass-.005*cos(3.*th+u)*h -
        .042*(lead*cos(3.*th)+lift*sin(3.*th)) - .021*pluck*sin(7.*th+u) -
        .033*(tilt*cos(2.*th)+chord*sin(2.*th));
      shade = ring/(1.+.36*roll+.22*beat);
      float v = abs(shade) < .06 ? x : y;
      s = v*140. + 10.*fibre(x*37.+3.*jitter(y*49.)) + 4.*sin(y*88.+x*19.);
      break;
    }
    case 6: { // Butterfly
      float wing = .04+.055*span+.038*bass+.023*lift;
      float fx = x+.18*weave, px = abs(fx);
      if (change > 0.) {
        vec4 f = folds[layer];
        float crease = abs(fx+.25*f.z*y)-.14-.075*cos(y*(9.+7.*f.x)+f.w);
        px = mix(px,abs(crease)*1.5,extent);
      }
      px -= wing;
      float py = y+.1+.054*roll-.025*beat+.03*chord;
      float a = angle(py,px) + 1./cos(px*(3.+bend+.27*lead+.2*tilt));
      float den = cos(a);
      s = 56.*(px+.4)*den/(den*den+.0008) - .9*jitter(py*13.) - .44*sin(py*65.);
      shade = -.67*radius;
      break;
    }
    case 7: { // Bloom
      float lobes = clamp(.14*sin(u*.42)+.4*h+.38*tilt,-1.,1.);
      float open = r/(r+.1);
      float a = 8.*theta + u*.34 + .12*sin(3.*theta-u) + (2.3*lead+1.7*tilt)*open +
        1.38*lift*sin(r*13.) + .55*flick*sin(4.*theta);
      float petals = sin(a)*(1.-abs(lobes)) + max(lobes,0.)*sin(11.*theta-u) +
        max(-lobes,0.)*sin(5.*theta+u);
      float d = r-open*((.067+.029*bass+.018*song+.012*beat)*petals +
        .019*pluck*sin(16.*theta+u) + .028*roll*cos(3.*theta-r*12.));
      if (change > 0.) {
        float earliest = 2.;
        for (int j=0; j<4; j++) {
          vec4 p = fronts[j];
          vec3 s = shapes[j];
          vec2 v = vec2(x,y)-p.xy;
          float dx = v.x*p.z-v.y*p.w, dy = v.x*p.w+v.y*p.z;
          float q = dx + s.x*dy + .045*sin(s.z*dy);
          earliest = min(earliest,sqrt(q*q+.48*dy*dy)+s.y);
        }
        d = mix(d,earliest,.91*extent);
      }
      float push = wave(d);
      s = (d-flow*.155)*96. + open*((jitter(Y*170.)-.5)*.51*.48-.22*cos(y*107.)-1.55*push);
      shade = -.69*radius + .21*abs(push);
      break;
    }
    case 8: { // Friction
      float px = x*10., py = y*10.;
      float d = length(vec2(px-2.-sway*.34+1.15*lead+.88*span,py+1.+1.1*lift))
        -2.4-.14*h-.78*bass-.29*beat;
      float l = px-py*py*py*(.05+.036*tilt)+.8+roll;
      float m = py+exp(min(5.,px+3.+chord))*.1-sin(px*2.)*(.2+.46*tug)-.5;
      float n = py-px*px*(.1+.06*chord)+.4*pluck;
      s = (d < 0. ? d : l < 0. ? l : m < 0. ? m : n)*17.;
      shade = -.54*clamp(1.-min(abs(l),min(abs(m),abs(d)))*2.6,0.,1.);
      break;
    }
    case 9: { // Echoes
      float d = 2.;
      for (int i = 0; i < discCount; i++)
        d = min(d, length(vec2(x,y)-discs[i].xy)-discs[i].z);
      s = d*137.;
      shade = d;
      break;
    }
    case 10: { // Bubblegum
      float grid = sin((15.+bend+3.9*roll)*x+u*.27+1.1*lead+weave*9.) *
        sin((15.+4.2*chord)*y+lift+x*1.9*pluck) -
        cos((31.25+2.*h+14.*tilt)*x*y+u*.22+1.4*bass+.43*beat);
      s = (r*.25-grid)*12.+.2*jitter(x*37.+y*96.);
      break;
    }
  }
  float shift = id == 7 ? motion*min(1.,r*13.) : motion+u*.82;
  field = floatBitsToUint(vec2((s+shift)*64.,shade));
}`

// Print at native resolution. Match the CPU's integer ink mixing and its
// order of operations, including the per-cell filter and the four washes.
export const print =
  header +
  `
uniform highp usampler2D grid, inks, paper;
uniform highp sampler2D bows;
uniform bool hasBow;
uniform int count;
uniform float weights[capacity];
uniform int alphas[capacity];
uniform float roughness, baseLight, zoom;
out vec4 colour;

ivec3 dye(ivec3 a, ivec3 b, int amount) {
  return (a*(256-amount)+b*amount) >> 8;
}
ivec3 ink(int index, int row) {
  return ivec3(texelFetch(inks, ivec2(index,row), 0).rgb);
}
vec2 field(ivec2 at) {
  return uintBitsToFloat(texelFetch(grid, at, 0).rg);
}
float bow(ivec2 at) {
  return texelFetch(bows, at, 0).r;
}
ivec3 wash(ivec3 rgb, int id, float tint, int alpha, int grain) {
  const ivec3 cloth = ivec3(40,105,135), scarlet = ivec3(233,54,82);
  const ivec3 stone = ivec3(35,63,97);
  if (id == 2) {
    ivec3 weft = ink(int(tint*64.) & 2047, 3);
    ivec3 dyeColour = dye(cloth, dye(rgb,weft,125),110);
    if (weft.r > 85 && grain > 195) dyeColour = dye(dyeColour,scarlet,76);
    return dye(rgb,dyeColour,alpha);
  }
  if (id == 4)
    return dye(rgb,ivec3(212,177,226),int(clamp(tint*1.25,0.,1.)*float(alpha)*.515625));
  if (id == 5) {
    if (abs(tint) < .06) return dye(rgb,dye(stone,cloth,grain >> 2),alpha);
    if (tint < 0.) return dye(rgb,dye(stone,scarlet,min(256,rgb.r*2)),alpha);
  }
  if (id == 9) {
    if (tint > 0.) return dye(rgb,stone,alpha >> 2);
    if (tint < 0. && rgb.r > 32 && grain > 210)
      return dye(rgb,ivec3(163,76,50),int(float(alpha)*.40625));
  }
  return rgb;
}
void main() {
  vec2 at = vec2(gl_FragCoord.x, float(height)*zoom-gl_FragCoord.y);
  vec2 address = max(vec2(0.),at/zoom - .5);
  ivec2 pixel = ivec2(at) % ivec2(width,height);
  ivec2 cell = ivec2(address) / spacing;
  vec2 f = address / float(spacing) - vec2(cell);
  float level = 0., light = 0., rate = 0.;
  vec4 tints = vec4(0.);
  for (int i=0; i<count; i++) {
    int id = ids[i];
    float weight = weights[i];
    ivec2 a = cell + ivec2(0,i*rows), b = a + ivec2(1,0);
    vec2 left = mix(field(a),field(a+ivec2(0,1)),f.y);
    vec2 top = field(b), bottom = field(b+ivec2(0,1));
    vec2 right = mix(top,bottom,f.y);
    vec2 value = left + f.x*(right-left);
    float slope = max(abs(right.x-left.x),abs(bottom.x-top.x))/(zoom*float(spacing));
    rate += floor(min(255.,slope*5.))*weight;
    level += float(abs((int(value.x+32768.) & 2047)-1024))*weight;
    if (id == 2) tints.x = value.y;
    else if (id == 4) tints.y = value.y;
    else if (id == 5) {
      tints.z = value.y;
      light -= .36*clamp(1.-abs(abs(value.y)-.06)*15.,0.,1.)*weight;
    } else if (id == 9) tints.w = value.y;
    else light += value.y*weight;
  }
  if (hasBow) {
    float v = mix(mix(bow(cell),bow(cell+ivec2(0,1)),f.y),
                  mix(bow(cell+ivec2(1,0)),bow(cell+ivec2(1,1)),f.y), f.x);
    level = abs(level+v);
    light += v*.0012;
  }
  int grain = int(texelFetch(paper,pixel,0).r);
  float fleck = float(grain-128);
  int n = int(level+128.+fleck*roughness);
  ivec3 rgb = ink(n,rate>115. ? 2 : rate>30. ? 1 : 0);
  if (rate > 140.) rgb = dye(rgb,ink(n+65,2),int(rate-140.));
  for (int i=0; i<count; i++) {
    int id = ids[i];
    if (id==2 || id==4 || id==5 || id==9) {
      float tint = id==2 ? tints.x : id==4 ? tints.y : id==5 ? tints.z : tints.w;
      rgb = wash(rgb,id,tint,alphas[i],grain);
    }
  }
  int exposure = int(clamp(baseLight+light*235.+fleck*.28,0.,256.));
  colour = vec4(vec3(dye(ivec3(0),rgb,exposure))/255., 1.);
}`
