// Autobiography after Igor Spasić. Kotlin, history and BSD notice in upstream/.
import { growth, bins } from './growth.js'
import { mineral, side, cx, cy, unit, tall, smooth } from './mineral.js'
import { movement } from './movement.js'
import { hash } from './noise.js'
const { sin, cos, max, min, sqrt, floor, round } = Math

// Interpolate a pair of channels together in a little-endian RGBA pixel.
function blend(a, b, t) {
  const redBlue = 0xff00ff
  const rb = (a & redBlue) * (256 - t) + (b & redBlue) * t
  const g = (a & 0xff00) * (256 - t) + (b & 0xff00) * t
  return ((rb >> 8) & redBlue) | ((g >> 8) & 0xff00) | 0xff000000
}

// Bilinear sampling in sixteenths of a pixel. The four weights sum to 256.
function sample(data, x, y) {
  const i = (y | 0) * side + (x | 0)
  const t = ((x - (x | 0)) * 16 + 0.5) | 0,
    u = ((y - (y | 0)) * 16 + 0.5) | 0
  const a = data[i],
    b = data[i + 1],
    c = data[i + side],
    d = data[i + side + 1]
  const w = t * u,
    v = (u << 4) - w,
    q = (t << 4) - w,
    p = 256 - q - v - w
  const mask = 0xff00ff
  const rb = (a & mask) * p + (b & mask) * q + (c & mask) * v + (d & mask) * w
  const g = (a & 0xff00) * p + (b & 0xff00) * q + (c & 0xff00) * v + (d & 0xff00) * w
  return ((rb >> 8) & mask) | ((g >> 8) & 0xff00) | 0xff000000
}
// First solve each ray once. Record the new edges, reciprocal widths,
// displacement at each edge, and how much light enters each band.
function printer({ radius, ray, years }) {
  // One block per angle, stride 32. Each run of seven reserves its
  // zero slot for the heart. Slot 28 skips all the untouched wood.
  const rays = new Float32Array(32 * bins)
  return (dest, src, { edge, light }) => {
    for (let a = 0; a < bins; a++) {
      const t = a << 5
      rays[t + 28] = 0
      rays[t] = edge[0][a]
      for (let k = 1; k <= 5; k++) {
        const u = t + k,
          li = light[k][a]
        rays[u] = edge[k][a]
        rays[u + 7] = 1 / (edge[k][a] - edge[k - 1][a])
        rays[u + 14] = years[k].edge[a] - edge[k][a]
        rays[u + 21] = li
        if (li > 0 && !rays[t + 28]) rays[t + 28] = edge[k - 1][a]
      }
    }
    for (let j = 0; j < side; j++) {
      const y = j - cy
      let n = j * side
      for (let i = 0; i < side; i++, n++) {
        const t = ray[n] << 5
        const r = radius[n]
        if (!rays[t + 28] || r < rays[t + 28] || r > rays[t + 5] + 10) continue
        const k =
          r < rays[t + 1] ? 1 : r < rays[t + 2] ? 2 : r < rays[t + 3] ? 3 : r < rays[t + 4] ? 4 : 5
        const a = t + k
        const u = (r - rays[a - 1]) * rays[a + 7]
        const shift = (rays[a + 13] * (1 - u) + rays[a + 14] * u) / r
        let pixel = shift < -0.00002 ? sample(src, i + shift * (i - cx), j + shift * y) : src[n]
        const glow = rays[a + 21]
        if (glow && u < 1) {
          const strength = glow * smooth(0, 0.12, u) * smooth(1, 0.79, u)
          const v = (pixel >> 8) & 255
          pixel = blend(pixel, fire[k][v], (strength * 216 + 0.5) | 0)
        }
        dest[n] = pixel
      }
    }
  }
}

// Preserve the ink-to-paper range of the fine lines as each vein lights.
const fire = [0, 0x1862fa, 0x92ac10, 0x1032dc, 0x199cff, 0x77eaff].map((pigment) => {
  const shades = new Uint32Array(256)
  for (let i = 0; i < 256; i++) {
    shades[i] =
      i < 98
        ? blend(0x201120, pigment, round(((i + 26) * 256) / 124))
        : blend(pigment, 0xd8f9ff, round(((i - 98) * 256) / 157))
  }
  return shades
})

// Register the cuts at their original fractional depth in the moving
// year. As they catch the light, redraw their lips and flakes of leaf.
function stamp(out, m, field, reduced) {
  const { k, turn, phi, size, gold, deleted } = m
  const a = floor(turn * bins)
  const power = field?.light[k][a] ?? 0
  if (field && power < 0.02) return
  const low = field?.edge[k - 1][a]
  const r = field ? low + m.u * (field.edge[k][a] - low) : sqrt(m.x * m.x + m.y * m.y)
  const x = cx + (r * sin(phi)) / unit,
    y = cy - ((r * cos(phi)) / unit) * tall
  const scale = (1 + (reduced ? 0 : power * (gold ? 0.5 : 0.72))) / unit
  const w = scale * (gold ? (4.4 + 6.2 * size) * (k === 1 ? 0.72 : 1) : 1.22 + 1.6 * size)
  const h = scale * (gold ? (3.75 + 2.55 * size) * (k === 1 ? 0.69 : 1) : 2.05 + 4.56 * size)
  const b = Math.ceil(max(w, h) * 1.8 * tall)
  const s = sin(phi + m.tilt),
    c = cos(phi + m.tilt),
    blur = 0.51 / w
  for (let j = round(y) - b; j <= round(y) + b; j++) {
    for (let i = round(x) - b; i <= round(x) + b; i++) {
      const dx = i - x,
        dy = (j - y) / tall
      const u = (dx * c + dy * s) / w,
        v = (dx * s - dy * c) / h
      const d2 = u * u + v * v
      if (d2 > 3) continue
      const rnd = hash(round(dx), round(dy))
      const d = sqrt(d2) + 0.13 * rnd
      const n = j * side + i
      let p = out[n]
      if (gold) {
        p = blend(p, 0xb0dcef, round(171 * smooth(1.63, 1.43, d)))
        p = blend(p, 0x271706, round(215 * smooth(1.5 + blur, 1.07 - blur, d)))
        const f = min(1, max(0, 0.53 + 0.37 * rnd + 0.16 * u - 0.22 * v + 0.48 * power))
        const ink =
          f < 0.5
            ? blend(0x0b4a96, 0x32a2e7, round(512 * f))
            : blend(0x32a2e7, 0xadf1ff, round(512 * (f - 0.5)))
        p = blend(p, ink, round(256 * smooth(1 + blur, 1 - blur, d)))
      } else {
        p = blend(
          p,
          deleted ? 0x15309d : 0x271706,
          round(225 * smooth(1.14 + blur, 0.75 - blur, d)),
        )
        const ink = blend(deleted ? 0x4988f6 : 0xccf1fe, 0x74eeff, round(256 * power))
        p = blend(p, ink, round(215 * smooth(0.62 + blur, 0.43 - blur, d + 0.16 * u)))
      }
      out[n] = field ? blend(out[n], p, round(power * 256)) : p
    }
  }
}

let original
function* opening(c) {
  const tree = growth()
  for (const [id, m] of tree.marks.entries())
    m.tilt = m.gold ? 0.45 * hash(id, 13) : 0.21 * hash(id, 93)
  const layer = yield* mineral(c, tree)
  const ink = new Uint32Array(layer.image.data.buffer)
  for (const m of tree.marks) stamp(ink, m)
  original = { ...tree, ...layer }
}
function paint(c, reduced = false) {
  let play,
    frame,
    src,
    printerFrame,
    dest,
    still = false
  function draw(time) {
    if (!play) {
      if (!original) {
        const steps = draw.opening ?? opening(c)
        while (!steps.next().done) {}
      }
      printerFrame = printer(original)
      play = movement(original, reduced)
      frame = c.createImageData(side, side)
      dest = new Uint32Array(frame.data.buffer)
      src = new Uint32Array(original.image.data.buffer)
    }
    const field = play(time)
    if (still && !field) return
    still = !field
    dest.set(src)
    if (field) {
      printerFrame(dest, src, field)
      for (const m of original.marks) stamp(dest, m, field, reduced)
    }
    c.putImageData(frame, 0, 0)
  }
  if (!original && !reduced) draw.opening = opening(c)
  return draw
}

export const studies = [
  {
    name: 'Autobiography',
    artist: 'Igor Spasić',
    href: 'https://github.com/igr/gart/blob/main/arts/igor/autobiography.png',
    source:
      'https://github.com/igr/gart/blob/5ce5e32c4b71554bc7caf7dec7965dd1b4e0d7b5/arts/igor/src/autobiography/Autobiography.kt',
    code: '584 lines of Kotlin',
    license: 'BSD-2-Clause',
    date: '2026-12-14',
    description:
      'Five rings trace Gȧrt from 2022 at the heart to 2026 at the rim. January begins at the top. Each cut records a commit. Orange marks a loss of code. Gold marks the first Kotlin file in a new arts folder.',
    response:
      'Read outwards from bass through chords, drums and melody to plucks. A note swells its year and lifts the younger rings. Follow the cuts as they catch the light clockwise. C lands in January. Each semitone advances a month.',
    width: side,
    height: side,
    paint,
  },
]
