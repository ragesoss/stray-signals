// After Akshay Nair's art/fractal/p1, p3 and p4 (MIT, see LICENSE).
// Keep the projection, musical ripples and palette on the same score
// as Canvas. Evaluate the actual orbits at four positions per pixel.
import { mountCollectionGL, program, texture, triangle } from '../../collection-gl.js'
import { pairLabel } from '../../patterns.js'
import { fractalScore, studies, projection, ripples } from './index.js'
import { inside, palette } from './orbit.js'

const fragment = `#version 300 es
precision highp float;
precision highp int;
uniform highp sampler2D ink, stretch;
uniform vec2 pole, a, b;
uniform float size, tiles;
out vec4 colour;
const int inside = ${inside};

int orbit(vec2 c) {
  float y2=c.y*c.y;
  float q=(c.x-.25)*(c.x-.25)+y2;
  if(q*(q+c.x-.25)<.25*y2 || (c.x+1.)*(c.x+1.)+y2<.0625) return inside;
  if(dot(c,c)>10000.) return 0;
  vec2 z=c;
  for(int n=1;n<=540;n++) {
    vec2 next=vec2(z.x*z.x-z.y*z.y,2.*z.x*z.y)+c;
    vec2 step=next-z;
    if(dot(step,step)>10000.) return min(n,inside-1);
    if(next==z) return inside;
    z=next;
  }
  return inside;
}
vec3 point(vec2 p) {
  vec2 z=p/size-pole;
  vec2 c=b+vec2(dot(a,z),a.y*z.x-a.x*z.y)/max(1.e-20,dot(z,z));
  if(tiles>0.) c-=floor((c+vec2(.46,.08))*tiles+.5)/tiles;
  float d=dot(c,c)*1024.;
  if(d<4096.) {
    int i=int(d);
    c*=texelFetch(stretch,ivec2(i&2047,i>>11),0).r;
  }
  return texelFetch(ink,ivec2(orbit(c),0),0).rgb;
}
void main() {
  vec2 p=(gl_FragCoord.xy-size*.5)*vec2(1.,-1.);
  vec2 d=vec2(.125,.375);
  vec2 e=vec2(d.y,-d.x);
  colour=vec4(.25*(point(p+d)+point(p-d)+point(p+e)+point(p-e)),1.);
}`

function printer(gl, reduced) {
  const pass = program(gl, triangle, fragment, { ink: 0, stretch: 1 })
  const ink = new Uint32Array(inside + 1)
  const colours = new Uint8Array(ink.buffer)
  const stretch = new Float32Array(4096)
  texture(gl, 0, gl.RGBA8, ink.length, 1)
  texture(gl, 1, gl.R32F, 2048, 2)
  gl.disable(gl.DITHER)
  const [{ patterns }] = studies
  return (state, details) => {
    const { px, py, ax, ay, bx, by, tiles } = projection(state)
    palette(state, reduced, ink)
    ripples(state, stretch)
    gl.activeTexture(gl.TEXTURE0)
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, ink.length, 1, gl.RGBA, gl.UNSIGNED_BYTE, colours)
    gl.activeTexture(gl.TEXTURE1)
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 2048, 2, gl.RED, gl.FLOAT, stretch)
    gl.uniform1f(pass.size, gl.drawingBufferWidth)
    gl.uniform1f(pass.tiles, tiles)
    gl.uniform2f(pass.pole, px, py)
    gl.uniform2f(pass.a, ax, ay)
    gl.uniform2f(pass.b, bx, by)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    return pairLabel(patterns[state.from - 1], patterns[state.id - 1], state.progress, details)
  }
}

export function mountFractalsGL(root, reduced, fail, fit = false) {
  const [{ width, height }] = studies
  return mountCollectionGL(
    root,
    reduced,
    fail,
    width,
    height,
    fractalScore(reduced),
    (gl) => printer(gl, reduced),
    fit,
  )
}
