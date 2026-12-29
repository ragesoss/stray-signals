// Stray Signals port of Akshay Nair's Systems (MIT, see LICENSE).
import { walk, moon, sun } from './walker.js'
import { mix } from '../../ink.js'

const { min, max, floor, ceil, abs, sqrt, round } = Math
const channels = new Uint8Array(4)
const packed = new Uint32Array(channels.buffer)
function rgb(r, g = r, b = r) {
  channels[0] = round(255 * r)
  channels[1] = round(255 * g)
  channels[2] = round(255 * b)
  channels[3] = 255
  return packed[0]
}
const color = (a, b, f) => mix(a, b, round(f * 256))
const dark = rgb(0)
const paper = [
  null,
  dark,
  rgb(0.09),
  rgb(0.06, 0.06, 0.09),
  rgb(0.04, 0.1, 0.16),
  rgb(0.14, 0.04, 0.08),
  rgb(0.14, 0.27, 0.47),
  rgb(0.89, 0.26, 0.2),
  rgb(0.1),
  null,
  rgb(0.82, 0.67, 0.51),
  rgb(0.07, 0.45, 0.27),
]
const light = [
  null,
  rgb(1, 1, 0.72),
  rgb(0.64, 0.8, 1),
  rgb(1, 0.66, 0.76),
  rgb(1, 0.78, 0.4),
  rgb(0.93, 0.81, 0.77),
  rgb(1),
  rgb(1, 0.91, 0.54),
  rgb(1, 0.3, 0.47),
  null,
  rgb(0.14, 0.02, 0),
  rgb(0.96, 0.96, 0.93),
]

// Coordinates are the artist's one-based cell indices. f includes the
// starting point, so even a single step can have the full weight of ink.
function pigment(id, x, y, sx, sy, trace, f, length) {
  const bg = paper[id],
    fifth = trace % 5 === 0
  switch (id) {
    case 1:
      return rgb(f * (trace % 2), f * f, 0.5 * f)
    case 2:
      return fifth
        ? color(rgb(0.64, 0.25, 0.28), rgb(0.34, 0.51, 0.78), f)
        : color(bg, rgb(0.64, 0.61, 0.68), f)
    case 3:
      if (moon(x, y) < 12.2) return rgb(trace % 7 ? 0.86 : 0.5)
      if (y > 112.8) return rgb(0.3, 0.32, 0.5)
      if (y > 102) return rgb(trace % 7 ? 0.2 : 0.28)
      if (trace % 11 === 2) return rgb(0.84, 0.43, 0.52)
      if (trace % 17 === 2) return rgb(0.43, 0.52, 0.84)
      return rgb(trace % 7 === 1 ? 0.2 : 0.3)
    case 4:
      if (sun(x, y) < 38.4) return color(rgb(0.96, 0.27, 0.39), rgb(0.96, 0.74, 0.39), f)
      if (sy + 4 - 0.1 * sx > 179.4 || (sy > 97.5 && sy <= 117))
        return color(rgb(0, 0.34, 0.45), rgb(0.2, 0.49, 0.74), f)
      return color(rgb(0.11, 0.62, 0.27), rgb(0.2, 0.38, 0.24), f)
    case 5:
      return fifth ? color(rgb(0.93, 0.81, 0.77), bg, f) : color(bg, rgb(0.65, 0.07, 0), f)
    case 6:
      return fifth
        ? color(rgb(1), color(bg, rgb(1), 0.3), f)
        : color(color(bg, rgb(1), 0.2), rgb(0.62), f)
    case 7:
      return rgb(0.94, 0.73, 0.22)
    case 8:
      return fifth ? color(rgb(0.92, 0.16, 0.3), bg, f * 0.5) : color(rgb(0.9), bg, f)
    case 10:
      return fifth ? color(dark, bg, f * 0.5) : color(dark, bg, 0.3)
    case 11:
      if (length > 6) return fifth ? bg : rgb(0.15, 0.66, 0.34)
      return y < 8 || !fifth ? rgb(0.79, 0.59, 0.38) : rgb(0.96, 0.96, 0.93)
  }
}

// Cache antialiased brush footprints. Each sample stores its pixel index
// and the proportion covered by ink. Changing a turn costs two short runs
// of pixels, without issuing tens of thousands of Canvas calls per frame.
function brush(id, width, height, cols, rows) {
  const dx = width / cols,
    dy = height / rows,
    scale = width / 3840
  // Artist's translations in 3840 × 2880 capture coordinates.
  const offsets = { 3: [20, 20], 4: [20, 20], 5: [20, 10], 6: [10, 5], 7: [20, 20] }
  const [leftInset, topInset] = offsets[id] ?? [0, 0]
  const ox = id >= 10 ? -dx / 2 : -leftInset * scale
  const oy = id >= 10 ? -dy / 2 : -topInset * scale
  const dotted = id === 8,
    rough = id === 6 || id === 7,
    flat = id === 2 || id === 11
  let seed = 1
  const jitter = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296

  let samples = new Uint32Array(2 * width * height)
  let used = 0

  function radius(f) {
    if (id === 1) return 0.2 * dx * f
    if (id === 2 || id === 10) return 0.25 * dx * f
    if (id === 6) return scale
    if (id === 7) return 0.12 * dx
    if (dotted) return 0.42 * dx
    return 0.25 * dx
  }

  function stroke(a, b, f) {
    const x0 = ((a % cols) + 1) * dx + ox,
      y0 = (floor(a / cols) + 1) * dy + oy
    const x1 = dotted ? x0 : ((b % cols) + 1) * dx + ox
    const y1 = dotted ? y0 : (floor(b / cols) + 1) * dy + oy
    const r = radius(f)
    const left = min(x0, x1),
      top = min(y0, y1),
      right = max(x0, x1),
      bottom = max(y0, y1)
    const extra = rough ? 3 * r : r
    const xlo = max(0, floor(left - r)),
      xhi = min(width, ceil(right + extra))
    const ylo = max(0, floor(top - r)),
      yhi = min(height, ceil(bottom + extra))
    const vertical = x0 === x1
    // Approximate the silhouette of the six overlaid lines with their
    // outermost offsets. Freeze the jitter so it cannot shimmer on replay.
    let lo0 = 2 * r,
      lo1 = 2 * r,
      hi0 = 0,
      hi1 = 0
    if (rough)
      for (let k = 0; k < 6; k++) {
        const u = 2 * r * jitter(),
          v = 2 * r * jitter()
        lo0 = min(lo0, u)
        hi0 = max(hi0, u)
        lo1 = min(lo1, v)
        hi1 = max(hi1, v)
      }
    if (used + (xhi - xlo) * (yhi - ylo) > samples.length) {
      const more = new Uint32Array(samples.length * 2)
      more.set(samples)
      samples = more
    }
    for (let j = ylo; j < yhi; j++)
      for (let i = xlo; i < xhi; i++) {
        const x = i + 0.5,
          y = j + 0.5
        const u = max(left - x, x - right),
          v = max(top - y, y - bottom)
        let cover
        if (rough) {
          const along = vertical ? y - top : x - left,
            span = vertical ? dy : dx
          const across = vertical ? x - left : y - top
          const t = min(1, max(0, along / span))
          const lo = lo0 + t * (lo1 - lo0) - r,
            hi = hi0 + t * (hi1 - hi0) + r
          cover = min(
            0.5 + across - lo,
            0.5 + hi - across,
            hi - lo,
            0.5 + along,
            0.5 + span + 2 * r - along,
          )
        } else if (flat) {
          const normal = vertical ? u : v,
            tangent = vertical ? v : u
          cover = min(1, 0.5 + r - normal, 2 * r) * min(1, 0.5 - tangent)
        } else {
          const d = u > 0 && v > 0 ? sqrt(u * u + v * v) : max(u, v)
          cover = min(0.5 + r - d, 2 * r)
        }
        if (cover > 0) samples[used++] = ((j * width + i) << 8) | min(255, round(cover * 255))
      }
    return used
  }
  return { stroke, finish: () => samples.slice(0, used) }
}

// The same path order is used for large prints and the small pair previews.
const routes = new Map()
export function plate(id, width, height) {
  if (!routes.has(id)) routes.set(id, walk(id))
  const { paths, cols, rows } = routes.get(id)
  const n = cols * rows
  const brushwork = brush(id, width, height, cols, rows)
  const line = new Uint32Array(n),
    point = new Uint32Array(n + 1)
  const x = new Float32Array(n),
    y = new Float32Array(n),
    step = new Float32Array(n)
  const start = new Float32Array(n),
    bend = new Float32Array(n)
  const horizontal = new Uint16Array(n),
    vertical = new Uint16Array(n)
  const fraction = new Float32Array(n)
  let count = 0
  for (let trace = 1; trace <= paths.length; trace++) {
    const path = paths[trace - 1],
      sx = (path[0] % cols) + 1,
      sy = floor(path[0] / cols) + 1
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        b = path[i],
        px = (b % cols) + 1,
        py = floor(b / cols) + 1
      const f = (i + 1) / path.length
      const edge = abs(a - b) === 1 ? horizontal : vertical
      edge[min(a, b)] = count + 1
      const ink = pigment(id, px, py, sx, sy, trace, f, path.length)
      line[count] = id === 6 && trace % 5 ? color(paper[id], ink, 1 - f ** 6) : ink
      point[count + 1] = brushwork.stroke(a, b, f)
      fraction[count] = f
      x[count] = px / cols
      y[count] = py / rows
      start[count] = sx / cols
      step[count] = i
      bend[count] = i === 1 ? 0 : b - a !== a - path[i - 2] ? 1 : 0
      count++
    }
  }

  // Two opposite edges of a vacant square can trade partners. Only allow
  // disjoint exchanges, preserving every vertex's degree at either setting.
  const busy = new Uint8Array(n)
  const switches = []
  // A prime stride through the grid avoids regular rows of switches.
  for (let i = 0, p = 0; i < n; i++, p = (p + 7919) % n) {
    if (
      p >= n - cols ||
      p % cols === cols - 1 ||
      busy[p] ||
      busy[p + 1] ||
      busy[p + cols] ||
      busy[p + cols + 1]
    )
      continue
    const a = horizontal[p],
      b = horizontal[p + cols],
      c = vertical[p],
      d = vertical[p + 1]
    if (!(a && b && !c && !d) && !(c && d && !a && !b)) continue
    const u = (a || c) - 1,
      v = (b || d) - 1,
      jump = a ? cols : 1
    const stop = brushwork.stroke(p, p + jump, fraction[u])
    const end = brushwork.stroke(p + 1 + cols - jump, p + 1 + cols, fraction[v])
    switches.push(u, v, stop, end)
    busy[p] = busy[p + 1] = busy[p + cols] = busy[p + cols + 1] = 1
  }
  return {
    id,
    count,
    line,
    point,
    x,
    y,
    step,
    start,
    bend,
    bg: paper[id],
    accent: light[id],
    samples: brushwork.finish(),
    switches: new Uint32Array(switches),
  }
}
