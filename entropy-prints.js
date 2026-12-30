import { mix } from './ink.js'
const { PI, abs, min, max, cos, sin, sqrt, round } = Math
const lerp = (a, b, x) => a + (b - a) * x

// Rotate each print's own inks around the grey axis. The highlights,
// shadows and washes still belong to that print when two overlap.
function tint(colour, angle) {
  const c = cos(angle),
    s = sin(angle) / sqrt(3)
  const r = colour & 255,
    g = (colour >> 8) & 255,
    b = (colour >> 16) & 255
  const white = ((1 - c) * (r + g + b)) / 3
  const channel = (v, d) => min(255, max(0, round(white + c * v + s * d)))
  return (
    (0xff000000 | channel(r, b - g) | (channel(g, r - b) << 8) | (channel(b, g - r) << 16)) >>> 0
  )
}

// Recut each parent *before* its lines and inks enter the chord blend.
// The four regions of the tune move different parts of each construction.
// The overall distance opens up space for a change in the rules themselves.
export function recut(rules, cycle) {
  const cuts = new Map()
  const distance = rules.reduce((s, r) => s + r.weight, 0) / 4
  const amount = min(1, 1.35 * distance)
  return (id, palette) => {
    if (cuts.has(id)) return cuts.get(id)
    const i = cycle.indexOf(id)
    const a = rules[i % 4],
      b = rules[(i + 1) % 4],
      c = rules[(i + 2) % 4],
      d = rules[(i + 3) % 4]
    const angle = amount * (0.6 * a.tilt + 0.56 * b.curl + 0.4 * d.y)
    const ca = cos(angle),
      sa = sin(angle)
    const point = {}
    const depth = amount * amount
    const fronts = rules.map((r, j) => {
      const phi = r.tilt + (j * PI) / 2
      return {
        x: 0.31 * r.x + 0.12 * cos(phi),
        y: 0.23 * r.y + 0.12 * sin(phi),
        ca: cos(phi),
        sa: sin(phi),
        shear: 0.72 * r.curl,
        bias: 0.075 * r.pitch,
        frequency: 7 + 15 * r.reach,
      }
    })
    const cut = {
      // WebGL's contour pass uses the same local frames and fronts.
      amount,
      fronts,
      ca,
      sa,
      a,
      b,
      c,
      d,
      palette: palette.map((ink, j) => {
        // As Butterfly acquires extra folds let more of its orange ink
        // into the shadows, so the tight curves still read at a distance.
        if (id === 6 && j === 1) ink = mix(ink, palette[2], round(124 * depth))
        return tint(
          ink,
          amount * (1.7 * a.curl + 1.15 * b.pitch + 0.5 * c.y + 0.17 * (j - 1) * d.tilt),
        )
      }),
      // The original coordinates grow oblique and acquire local folds.
      axes:
        id === 7
          ? null
          : (x, y) => {
              const u = x * ca - y * sa,
                v = y * ca + x * sa
              point.x =
                u +
                amount * (0.14 * a.x + 0.34 * b.curl * v) +
                depth * 0.058 * sin(v * (6 + 12 * c.reach) + d.tilt + 5 * u)
              point.y =
                v +
                amount * (0.09 * b.y + 0.32 * c.pitch * u) +
                depth * 0.052 * cos(u * (9 + 9 * d.reach) + a.tilt - 4 * v)
              return point
            },
      // Bloom's bass waves can break around several anisotropic sources.
      bloom(x, y, original) {
        let earliest = 2
        for (const p of fronts) {
          const dx = x - p.x,
            dy = y - p.y,
            u = dx * p.ca - dy * p.sa,
            v = dx * p.sa + dy * p.ca
          const q = u + p.shear * v + 0.045 * sin(p.frequency * v)
          earliest = min(earliest, sqrt(q * q + 0.48 * v * v) + p.bias)
        }
        return lerp(original, earliest, 0.91 * depth)
      },
      // The poles of Mitosis no longer split along parallel lines.
      split(x, y, f) {
        const dx = x - 0.24 * b.x,
          dy = y - 0.2 * d.y
        return lerp(
          f,
          5 +
            (16 + 9 * c.reach) * sqrt(dx * dx + dy * dy) +
            2.7 * a.curl * sin(10 * x + 6 * y + b.tilt),
          0.9 * depth,
        )
      },
      // Echoes leaves its square packing for a chain of discs.
      discs(circles) {
        return circles.map(({ x, y, r }, j) => {
          const t = (2 * PI * j) / circles.length
          return {
            x: lerp(x, 0.35 * cos(t) + 0.13 * b.pitch * sin(3 * t), depth),
            y: lerp(y, 0.17 * sin(2 * t + a.tilt) + 0.06 * c.y, depth),
            r: r * (1 + amount * 0.56 * sin(3 * t + d.tilt)),
          }
        })
      },
      // New creases cut through Butterfly's bilateral fold.
      fold(x, y) {
        const crease =
          abs(x + 0.25 * a.curl * y) - 0.14 - 0.075 * cos(y * (9 + 7 * d.reach) + c.tilt)
        return lerp(abs(x), abs(crease) * 1.5, depth)
      },
    }
    cuts.set(id, cut)
    return cut
  }
}
