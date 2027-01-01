import { clamp, mix, noise } from '../upstream/redsky/site/lib/base/math.js'
import { palettes } from './palettes.js'

// The inks for the trees and architecture get their own paper and shadow.
const mineral = {
  sky: [250, 220, 164],
  water: [157, 200, 199],
  far: [172, 188, 193],
  foot: [231, 205, 151],
  slope: [78, 171, 144],
  summit: [28, 88, 137],
  line: [23, 45, 63],
  tree: [163, 163, 77],
  leaf: [19, 60, 53],
  detail: [247, 188, 113],
  wood: [131, 40, 24],
}
const autumn = {
  sky: [251, 219, 183],
  water: [151, 181, 184],
  far: [195, 171, 170],
  foot: [236, 209, 165],
  slope: [200, 147, 90],
  summit: [86, 99, 125],
  line: [50, 48, 60],
  tree: [229, 151, 64],
  leaf: [146, 46, 19],
  detail: [242, 203, 132],
  wood: [61, 57, 75],
}

// RGB targets for Red Sky's pigment solver, in order of the plain ink,
// mountain hatching, trees, and the buildings and boats.
export const brushColors = {
  ...Object.fromEntries(Object.entries(palettes).map(([key, print]) => [key, print.brush])),
  indigo: [[42, 62, 100]],
  mineral: [
    [56, 87, 114],
    [51, 91, 116],
    [45, 81, 62],
    [151, 53, 44],
  ],
  autumn: [
    [54, 69, 86],
    [109, 77, 58],
    [161, 51, 44],
    [56, 59, 99],
  ],
}

export function brushAt(layers, site) {
  const p = site * 4
  if (layers[p + 2] > 32) return 3
  if (layers[p + 1] > 32) return 2
  return layers[p] > 55 ? 1 : 0
}

// A small quantity of colour seeps out from the marks in the original.
// Summed areas let thin branches contribute to both a narrow and a wide wash.
function average(bytes, w, channel) {
  const h = bytes.length / (w * 4)
  const stride = w + 1
  const sum = new Uint32Array(stride * (h + 1))
  for (let y = 0; y < h; y++) {
    let row = 0
    for (let x = 0; x < w; x++) {
      row += bytes[(y * w + x) * 4 + channel]
      const p = (y + 1) * stride + x + 1
      sum[p] = row + sum[p - stride]
    }
  }
  return (x, y, r) => {
    const a = Math.max(0, x - r),
      b = Math.min(w, x + r + 1)
    const c = Math.max(0, y - r),
      d = Math.min(h, y + r + 1)
    return (
      (sum[d * stride + b] - sum[d * stride + a] - sum[c * stride + b] + sum[c * stride + a]) /
      ((b - a) * (d - c))
    )
  }
}

// All three channels come from a second exposure of Huang's own paths.
// R is the ridge gradient, G the trees, B the buildings, boats and people.
export function wash(paper, layers, width, palette, offset = 0) {
  const result = new Uint8ClampedArray(paper)
  if (palette === 'ink') return result
  if (palette === 'indigo') {
    for (let i = 0; i < paper.length; i += 4) {
      const ink = clamp((240 - paper[i]) / 155)
      for (let c = 0; c < 3; c++) {
        const pale = mix([242, 238, 216][c], [82, 140, 167][c], clamp(ink * 2.4))
        result[i + c] =
          mix(pale, [12, 32, 71][c], clamp((ink - 0.3) / 0.7)) + (paper[i] - 240) * 0.12
      }
    }
    return result
  }
  if (paper.length !== layers?.length) throw Error('Missing scroll layers')
  const book = palettes[palette]
  const pal = book?.wash ?? (palette === 'mineral' ? mineral : autumn)
  const shade = average(paper, width, 0)
  const ridges = average(layers, width, 0)
  const trees = average(layers, width, 1)
  const speckle = noise(2018)
  for (let i = 0; i < paper.length; i += 4) {
    const x = (i / 4) % width,
      y = Math.floor(i / 4 / width)
    const r = layers[i],
      g = layers[i + 1] / 255,
      b = layers[i + 2] / 255
    const ink = clamp((236 - paper[i]) / 150)
    const grain = (paper[i] - shade(x, y, 2)) * 0.44
    const density = clamp((240 - shade(x, y, 7)) / 80)
    // Vary the amount of pigment along the fibres. Anchor it to the scroll
    // so a different crop doesn't move the colour underneath the drawing.
    const u = x + offset
    const pool = speckle(u / 42, y / 25) * 0.108 + speckle(u / 6, y / 4) * 0.043
    const ridge = mix(r, ridges(x, y, 3), 0.28)
    const height = clamp((ridge - 72) / 184 + pool * 0.5)
    const peak = clamp((height - 0.58) * 2 + density * 0.85 + pool)
    const leaf = clamp(g * 1.25 + trees(x, y, 3) / 360 + trees(x, y, 9) / 520)
    const distance = clamp(r / 45) * 0.86 + clamp(ridges(x, y, 4) / 50) * 0.14
    const near = clamp((ridge - 46) / 31)
    const tint = clamp(0.22 + 0.47 * height + 0.45 * density + pool + (y - 140) / 1300)
    const treeInk = clamp(ink + pool * 1.6 + (density - 0.5) * 0.35)
    // Keep the high ridges pale and concentrate colour on the near slopes.
    // Use the hue of the original paper where the wash runs out.
    const depth = clamp((y + 160 * height - 130) / 300)
    const strength = book ? clamp((0.28 + depth) * 0.84 * tint + 0.42 * density) : tint
    const fade = book
      ? clamp(y < 155 ? (104 - y) / 113 : (y - 162) / 308)
      : clamp(Math.abs(y - 155) / 280 + pool * 0.45)
    for (let c = 0; c < 3; c++) {
      const stock = book ? (240 * paper[i + c]) / Math.max(1, paper[i]) : 240 - 12 * c
      let base = mix(stock, y < 155 ? pal.sky[c] : pal.water[c], fade)
      const rock = mix(mix(pal.foot[c], pal.slope[c], clamp(height * 2)), pal.summit[c], peak)
      const far = book ? mix(stock, pal.far[c], 0.54) : pal.far[c]
      base = mix(base, mix(far, mix(book ? stock : 240 - 10 * c, rock, strength), near), distance)
      let color = mix(base, pal.line[c], book ? clamp(ink * 1.16) : ink * 0.94)
      color = mix(color, mix(pal.tree[c], pal.leaf[c], treeInk), leaf * 0.86)
      color = mix(color, mix(pal.detail[c], pal.wood[c], ink), clamp(b * 1.5) * 0.92)
      result[i + c] = color + grain - pool * 14
    }
  }
  return result
}
