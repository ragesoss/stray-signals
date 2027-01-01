// After Akshay Nair's six shaders. See README.md and LICENSE. First draw
// the small moving cells, then fold once for all the inks in a chord.
const header = `#version 300 es
precision highp float;
precision highp int;
out vec4 colour;
`

// Cache p6's escape classes in the plane of the argument. Camera, ink,
// musical bends and mirror changes can all reuse this one calculation.
export const orbit =
  header +
  `
void main() {
  vec2 z = floor(gl_FragCoord.xy)/800. - vec2(1.8,0.);
  vec2 add = vec2(z.x,-z.y)/(3.*dot(z,z));
  vec2 p = vec2(0.);
  float key = 0.;
  for(int i=1;i<=90;i++){
    float s=sin(p.x), c=cos(p.x), h=exp(p.y);
    float sh=(h-1./h)*.5, ch=(h+1./h)*.5;
    vec2 q=vec2(c*ch,-s*sh)+vec2(s*c, sh*ch)/(c*c+sh*sh)+add;
    if(dot(q-p,q-p)>2500.){
      key=i<=6 ? (i==4?1.:0.) : i<=30?2.:1.;
      break;
    }
    p=q;
  }
  colour=vec4(key/255.,0.,0.,1.);
}`

const grainField = `
uniform highp sampler2D randomTable;
const float pi=3.14159265359;
float grain(ivec2 at){
  return texelFetch(randomTable,at % textureSize(randomTable,0),0).r;
}
float fbm(vec2 p){
  float sum=0., weight=.5;
  for(int i=0;i<5;i++){
    ivec2 a=ivec2(p);
    vec2 u=smoothstep(0.,1.,fract(p));
    sum+=weight*mix(mix(grain(a),grain(a+ivec2(1,0)),u.x),
                    mix(grain(a+ivec2(0,1)),grain(a+ivec2(1)),u.x),u.y);
    p*=2.;
    weight*=.5;
  }
  return sum;
}
float crease(vec2 p,float scale) {return fbm(p*fbm(p/scale));}
// These coordinates belong to the paper. All musical displacement
// happens after sampling them, even when a chord moves the mirrors.
vec3 field(int id, vec2 at) {
  if(id==1) return vec3(crease(at*60.+100.,5.),crease(at*40.+11.,5.),crease(at*20.,5.));
  if(id==2) return vec3(crease(at*68.,202.),fbm((at*40.+pi)/100.),0.);
  return vec3(1./max(.05,fbm(16.*at)),0.,0.);
}`

export const prepareGrain =
  header +
  grainField +
  `
uniform int id;
uniform float density;
void main() {
  colour=vec4(field(id,floor(gl_FragCoord.xy)/density),1.);
}`

const storedField = `
uniform highp sampler2D randomTable;
const float pi=3.14159265359;
vec3 field(int id, vec2 at) {
  return texelFetch(randomTable,ivec2(gl_FragCoord.xy),0).rgb;
}`

export const cell = (stored) =>
  header +
  (stored ? storedField : grainField) +
  `
uniform int id;
uniform bool changed;
uniform float density, time, accent;
uniform vec4 voice; // melody curl in quadrature, kick, chord tilt
uniform vec4 detail; // harmonic, curl, weft, crossed
uniform vec4 print; // spread, phase, lean, lift
uniform float twist;
uniform vec3 palette[6];
uniform highp sampler2D currents, lights, escape;
ivec4 perm(ivec4 i) { i=(i+289)%289; return ((34*i+1)*i)%289; }
float noise3(vec2 p,float t) {
  ivec2 q=ivec2(floor(p));
  vec3 f=smoothstep(0.,1.,fract(vec3(p,t)));
  ivec4 xy=perm(perm(q.xxxx+ivec4(0,1,0,1))+q.yyyy+ivec4(0,0,1,1));
  ivec4 k=xy+int(floor(t));
  vec4 a=mix(vec4(perm(k)%41),vec4(perm(k+1)%41),f.z)/41.;
  return mix(mix(a.x,a.y,f.x),mix(a.z,a.w,f.x),f.y);
}
float cloud(vec2 p, float t) {
  float n=noise3(p,t)*.5+noise3(p*2.+100.,t*2.+100.)*.25;
  if(id==1) n+=noise3(p*4.+300.,t*4.+300.)*.125;
  return n;
}
vec3 dye(vec3 a, vec3 b, float t) {
  return floor(mix(a,b,floor(t*256.+.5)/256.));
}
vec3 stains(vec2 p,vec2 at){
  vec3 fixedInk=field(id,at);
  if(id==1){
    float t=time/2.2;
    float b=fixedInk.y, c=fixedInk.z;
    p.x+=.09*print.x*sin(17.*p.y+print.y+detail.y*c);
    p.y+=.06*detail.z*cos(27.*p.x+3.*b);
    float red=cloud(p*20.+c,t);
    if(abs(red-.39-.07*print.z)<.029*print.x) return palette[4];
    if(red<.3) return red<.25?palette[5]:palette[4];
    float green=cloud(p*40.+11.+b,t+1.1);
    if(green<.34) return green<.24?palette[3]:palette[2];
    vec2 q=(p-.2)*20.;
    float spread=2.5-abs(mod(time,20.)-10.)*.25;
    if(sin(q.x*q.x)-sin(q.y*q.y)<cos(spread*q.x*q.y)*sin(q.y)) return palette[1];
    return cloud(p*60.+100.+fixedInk.x,t)<.3?palette[1]:palette[0];
  }
  float cool=cloud(p*(40.-30.*print.x)+pi+fixedInk.y,time*.5);
  float warm=cloud(p*68.+fixedInk.x,time*.5);
  vec3 ochre=dye(dye(palette[2],palette[1],smoothstep(.29,.35,warm)),palette[0],smoothstep(.59,.65,warm));
  vec3 blue=dye(palette[4],palette[3],smoothstep(.23,.27,cool));
  float band=.26*print.x*sin(38.*cool+print.y+12.*dot(p,detail.yz));
  return dye(blue,ochre,smoothstep(.38,.42,cool+band));
}
vec3 lace(vec2 p,vec2 at){
  float rough=field(id,at).x;
  float t=time*.5;
  float u=p.x*16., v=p.y*16.;
  u+=detail.y*sin(v+t*.35);
  v+=detail.z*sin(.5*u-t*.27);
  float r=1.-smoothstep(0.,.76,length(p));
  float net=abs(sin(u*u)-sin(v*v)-sin(t-10.+u*v*rough));
  float rays=abs(sin(u-1.57)-cos(v-t)-sin(detail.x*(u-1.57))+cos(detail.x*v*rough));
  rays+=detail.w*1.6*(1.-smoothstep(0.,.46,net));
  vec3 c=dye(palette[0],palette[3],r*(1.-smoothstep(-.3,1.,net)));
  c=dye(c,palette[4],r*(1.-smoothstep(-.2,.4,net)));
  c=dye(c,palette[2],1.-smoothstep(-1.6,2.4,rays));
  return dye(c,palette[1],1.-smoothstep(-.2,.4,rays));
}
vec3 boxes(vec2 p){
  float offset=.08*(sin(time*.25)-1.);
  float phase=p.x*(19.+detail.x*5.)+print.y;
  float centre=p.y-.1+print.x*.057*sin(phase);
  float line=(abs(centre)-offset)*50.;
  if(!changed){
    int i=int(floor(line+.5));
    return i>9?palette[0]:dye(palette[2-i%2],palette[0],smoothstep(.05,.15,abs(line-float(i))));
  }
  float bow=print.x*1.8*cos(phase+13.*centre*detail.y);
  vec2 d=vec2(line-bow,line+bow-1.);
  d=abs(d-2.*round(d*.5));
  float t=(1.-smoothstep(.05,.15+.16*print.x,min(d.x,d.y)))*(1.-smoothstep(9.2,9.5,line));
  return dye(palette[0],d.x<d.y?palette[2]:palette[1],t);
}
vec3 point(ivec2 p){
  int k=int(texelFetch(escape,clamp(p,ivec2(0),ivec2(1599,799)),0).r*255.+.5);
  return palette[k];
}
vec3 fractal(vec2 p){
  float angle=1.7+1.1*sin(time*.125-.96);
  p.x+=.08*print.x*cos(17.*p.y+print.y)+.07*print.z;
  p.y+=.08*detail.y*sin(p.x*3.*detail.x)-.06*print.w;
  vec2 a=vec2(cos(angle),sin(angle));
  vec2 q=mat2(a,vec2(-a.y,a.x))*(p+vec2(.4,0.));
  q=vec2(1.+q.x,abs(q.y))*800.;
  ivec2 i=ivec2(floor(q));
  vec2 f=fract(q);
  return mix(mix(point(i),point(i+ivec2(1,0)),f.x),
             mix(point(i+ivec2(0,1)),point(i+ivec2(1)),f.x),f.y);
}
void main() {
  vec2 at=floor(gl_FragCoord.xy)/density;
  float r=length(at);
  float bow=.034*tanh(texelFetch(currents,ivec2(min(1023,int(r*1024.)),0),0).r);
  float ripple=.006*tanh(texelFetch(currents,ivec2(min(1023,int(at.x*1024.)),1),0).r);
  float curl=.012*dot(voice.xy,vec2(sin(20.*at.x),cos(20.*at.x)));
  vec2 displacement=vec2(bow+curl*sin(at.y*26.)-at.y*voice.w+voice.z*.006*sin(76.*r),
     .5*bow+curl+ripple+(at.x-.09)*voice.w+twist*sin(12.*at.x)+.006*voice.z*cos(69.*at.x));
  vec2 p=at+displacement*(id==3?.55:1.);
  vec3 c;
  if(id<3) c=stains(p,at);
  else if(id==3) c=lace(p,at);
  else if(id==4) c=texture(lights,(min(vec2(190.),abs(p+.1)*300.)+.5)/192.).rgb*255.;
  else if(id==5) c=boxes(p);
  else c=fractal(p);
  colour=vec4(dye(c,vec3(255,206,141),accent)/255.,1.);
}`

// Trace a single reflected address even during six-way changes. Increasing
// output resolution adds samples across the folds and the inversion rim.
export const reflect =
  header +
  `
uniform highp sampler2DArray cells;
uniform vec2 size, shift, centre, normal;
uniform float scale, twist, tilt, angle;
uniform int count, foldCount;
uniform vec2 layers[6];
uniform vec2 spokes[12];
void main(){
  vec2 p=(vec2(gl_FragCoord.x,size.y-gl_FragCoord.y)-size*.5)*scale-shift;
  float radius=length(p);
  float theta=radius==0. ? 0. : (atan(p.y,p.x)+tilt+twist*dot(p,p))/6.28318530718;
  float mean=0., square=0.;
  for(int i=0;i<12;i++){
    if(i>=foldCount) break;
    float sector=theta*spokes[i].x;
    float d=2.*abs(sector-round(sector));
    mean+=d*spokes[i].y;
    square+=d*d*spokes[i].y;
  }
  float phi=angle*(mean+.85*(square-mean*mean));
  p=radius*vec2(cos(phi),sin(phi));
  float radius2=centre.x*centre.x-1.;
  for(int i=0;i<16;i++){
    p.y=abs(p.y);
    float d=dot(p,normal);
    if(d>0.) p-=2.*d*normal;
    vec2 v=p-centre;
    float r2=dot(v,v);
    if(r2<radius2 && r2>1.e-12) p=centre+v*(radius2/r2);
    else if(d<=0.) break;
  }
  p=min(vec2(1.),abs(p));
  vec3 c=vec3(0.);
  for(int k=0;k<6;k++){
    if(k>=count) break;
    vec2 uv=(p*layers[k].x+.5)/vec2(textureSize(cells,0).xy);
    c=mix(c,texture(cells,vec3(uv,float(k))).rgb,layers[k].y);
    // The packed Canvas blend drops the fractional channel after
    // adding each new ink. Keep the original single-print sampling.
    if(k>0) c=floor(c*255.)/255.;
  }
  colour=vec4(c,1.);
}`

// p4 has a different set of 160 moving spots for each exposure. Draw
// all sixteen in order in one pass, clipping each quad to its own tile.
export const lantern = `#version 300 es
precision highp float;
layout(location=0) in vec4 seed;
layout(location=1) in vec4 shape;
uniform float time;
uniform vec4 detail; // harmonic, curl, phase, spread
flat out vec2 centre, axis;
flat out float radius;
flat out int ink;
void main(){
  vec2 t=seed.xy*time*.3;
  vec2 p=(seed.zw+.2*vec2(sin(t.x),cos(t.y)))*300.;
  float a=6.28318530718*seed.x+detail.z+time*.12;
  float r=23.+shape.w*14.+15.*detail.y*cos(3.*a);
  vec2 chain=vec2(75.,50.)+r*vec2(cos(a),.57*sin(a*detail.x+shape.w));
  p=mix(p,chain,1.-pow(1.-detail.w,3.))+.5;
  radius=shape.x*300.*(1.-.66*detail.w);
  axis=shape.yz;
  ink=int(shape.w);
  int tile=gl_InstanceID/160;
  vec2 offset=vec2(tile%4,tile/4)*192.;
  centre=p+offset;
  vec2 side=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  vec2 corner=p+side*(radius/max(axis,.001)+1.);
  gl_Position=vec4((offset+clamp(corner,0.,192.))/384.-1.,0.,1.);
}`
export const spot =
  header +
  `
flat in vec2 centre, axis;
flat in float radius;
flat in int ink;
uniform vec3 palette[7];
void main(){
  float d=radius-length((gl_FragCoord.xy-centre)*axis);
  if(d<=0.) discard;
  const ivec4 edges=ivec4(4,1,5,2);
  const ivec4 cores=ivec4(5,2,6,3);
  float t=smoothstep(-6.,3.,-.1*min(31.,floor(d*10.)));
  vec3 c=mix(palette[cores[ink]],palette[edges[ink]],floor(t*256.+.5)/256.);
  colour=vec4(floor(c)/255.,1.);
}`
export const expose =
  header +
  `
uniform highp sampler2D spots;
void main(){
  vec3 c=vec3(0.);
  for(int k=0;k<16;k++){
    ivec2 at=ivec2(gl_FragCoord.xy)+ivec2(k%4,k/4)*192;
    vec3 next=floor(texelFetch(spots,at,0).rgb*255.+.5);
    c=floor(mix(c,next,floor(256./float(k+1)+.5)/256.));
  }
  colour=vec4(c/255.,1.);
}`
