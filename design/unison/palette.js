// The rows of a local Tonnetz. A step right is a fifth, the two
// diagonals above/below a fifth's midpoint are its major/minor thirds.
export const names = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']
export const pc = (n) => ((n % 12) + 12) % 12
export const fifths = Array.from({ length: 12 }, (_, i) => pc(7 * i))
export const lattice = []
for (let row = -1; row <= 1; row++)
  for (let column = -1; column <= 2; column++) {
    lattice[pc(column * 7 + row * 4)] = { x: column + row / 2, y: row }
  }

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n))
export const hex = (channels) =>
  '#' + channels.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('')
export const mix = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f)

// Convert OKLCH to sRGB. At the edge of the display gamut reduce chroma
// while preserving hue and lightness. Only runs when building a palette.
function display(lightness, chroma, hue) {
  const x = Math.cos((hue * Math.PI) / 180),
    y = Math.sin((hue * Math.PI) / 180)
  function linear(c) {
    const a = c * x,
      b = c * y
    const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3
    const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3
    const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3
    return [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    ]
  }
  const fits = (rgb) => rgb.every((x) => x >= 0 && x <= 1)
  let lo = 0,
    hi = chroma
  if (fits(linear(hi))) lo = hi
  else
    for (let i = 0; i < 13; i++) {
      const mid = (lo + hi) / 2
      if (fits(linear(mid))) lo = mid
      else hi = mid
    }
  return linear(lo).map((v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055))
}
function process(rgb) {
  const light = Math.max(...rgb)
  return [...rgb.map((v) => 1 - v / light), 1 - light]
}
export const screen = (values) => {
  if (values.length === 3) return hex(values)
  const [c, m, y, k] = values
  return hex([249, 246, 236].map((v, i) => v * (1 - 0.91 * k) * (1 - [c, m, y][i])))
}

// A triangle of the Tonnetz contains three successive half-steps along
// the horizontal axis. Repeating three inks colours every such triangle.
// At the tritone seam use the local copies of its thirds on this face.
export const spacing = { triad: 120, complement: 150, quarter: 90 }
export function families(leap = 7) {
  const role = lattice.map(({ x }) => (((2 * x) % 3) + 3) % 3)
  if (leap === 6) {
    // The local triangle at x=2.5 continues at x=3 and x=3.5.
    role[9] = role[10] = 0
    role[1] = 1
  }
  return role
}

export function medium(model, side) {
  return model === 'both' ? (side === 's' ? 'cmyk' : 'rgb') : model
}
export const grounds = { rgb: '#0e1218', cmyk: '#f9f6ec' }
export const seam = 0.15

export function harmony({
  tonic = 9,
  hue = 78,
  style = 'triad',
  model = 'rgb',
  leap = 7,
  custom,
} = {}) {
  const paper = model === 'cmyk'
  // A starts gold. Each clockwise fifth rotates the palette by -30°.
  const root = hue - pc((tonic - 9) * 7) * 30
  // The central fifth (x=1) anchors the two complementary accents.
  const roles = families(leap)
  // Host colours are already display values, including the proof on paper.
  // Preserve every channel exactly, even for pure white and black.
  if (custom) {
    const trio = Array.isArray(custom) ? custom : custom[paper ? 'cmyk' : 'rgb']
    const pens = trio.map((hex) =>
      hex
        .slice(1)
        .match(/../g)
        .map((x) => parseInt(x, 16)),
    )
    const at = (interval) => pens[roles[pc(Math.round(interval))]]
    return { meeting: pens[0], at, swatch: (interval) => screen(at(interval)) }
  }
  const step = spacing[style]
  const tones = lattice.map(({ x, y }, i) => {
    const third = y !== 0
    let h = root - 30 * x
    let l = third ? 0.8 + 0.074 * y : clamp(0.86 - 0.1 * x, 0.64, 0.91)
    let c = third ? 0.135 : 0.162
    if (style === 'split' && third) {
      h = root - 30 + 180 + 30 * y
      l = 0.8 - 0.05 * y - 0.025 * (x - 1)
    }
    if (style === 'tonal') {
      h = root - 8 * x
      l = third ? 0.76 + 0.105 * y : clamp(0.81 - 0.117 * x, 0.57, 0.92)
      c = third ? 0.083 + 0.036 * y : 0.157
    }
    if (step) {
      const role = roles[i]
      h = root + step * [0, 1, -1][role]
      l = [0.853, 0.762, 0.705][role]
      c = [0.186, 0.125, 0.148][role]
    }
    const rgb = display(paper ? clamp(1.31 - l, 0.4, 0.62) : l, c, h)
    return { h, l, c, values: paper ? process(rgb) : rgb.map((x) => 255 * x) }
  })
  const meeting = tones[0].values
  const at = (interval) => tones[pc(Math.round(interval))].values
  return { tones, meeting, at, swatch: (interval) => screen(at(interval)) }
}
