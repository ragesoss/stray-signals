// New growth rules for the eight Flow studies after Akshay Nair.
// Revise the field and the sources on each original plate independently,
// before the two plates are blended and the paths integrated in flow.js.
import { mix, packed } from './ink.js'

const { PI, sin, cos, sqrt, atan2, min, max, tanh, floor } = Math
const tau = 2 * PI
const lerp = (a, b, k) => a + (b - a) * k
const dye = (a, b, k) => mix(a, b, Math.round(256 * k))
const fract = (a) => a - floor(a)
const vermilion = packed('#d44430')
const leaf = packed('#75c955')
const forest = packed('#164538')
const palette = (inks) => inks.split(' ').map((s) => packed('#' + s))
// Paper, two strands and a highlight. Keep each study's value range.
const colours = [
  null,
  ['071c28 2bc8ad 1d6bac f7df91', '20152e c24e62 9452ba edd4fb'],
  ['ede8ce 186469 0a2545 b58e4a', 'f3d7ba 9d262c 472142 1f938d'],
  ['071828 3cecbf 1a72ca fdeca9', '260d23 ff536f e28b38 ffefa1'],
  ['102538 189697 80afe9 fff5ca', '3c1432 ff8665 c566ab ffedb4'],
  ['0a1526 84e6f1 5b6be1 fde7ae', '210d1b f58348 b93668 fff1ba'],
  ['a2c3d0 095479 1c7572 fce270', 'f9c9a1 4f3269 b4445d ffe986'],
  ['091725 34bbc6 1e45bd c7f494', '240c1b ff3662 8e43dd ffc449'],
  ['071115 af4cc8 3479cc f7e5ac', '1a0a15 f74139 ca1c6f ffbe54'],
  ['071115 124638 203355 329453', '1a0a15 363618 561828 838d41'],
].map((pair) => pair?.map(palette))
const twilight = palette('100c28 ff906e 7350e6 f9dce9')
const lakeside = palette('e4ebc9 14765e 3d2774 e69514')
const pollen = palette('110b1a f90074 9c62df ffc790')

// Use the physical aspect of the sheet for distances and angles. Each
// construction can spread or gather the same seeded particles continuously.
function design(id, [a, b, c, d], inks) {
  const [, one, two, light] = inks
  const turn = b.tilt + 1.4 * c.curl
  const ca = cos(turn),
    sa = sin(turn)
  const cx = 0.29 * a.x,
    cy = 0.135 * a.y
  const r1 = 0.21 + 0.1 * c.pitch,
    r2 = 0.21 + 0.18 * d.reach
  switch (id) {
    case 1: {
      // Turbulence. Competing eyes carve a watershed between them.
      const eyes = [a, b, c, d].map((r, i) => {
        const phi = (i * PI) / 2 + turn
        return {
          x: 0.49 * r.x + 0.26 * cos(phi),
          y: 0.25 * r.y + 0.16 * sin(phi),
          spin: (i % 2 ? -1 : 1) * (1 + 0.38 * r.curl),
          pull: 0.48 * r.pitch,
          size: 0.65 + 0.6 * r.reach,
        }
      })
      return {
        angle(x, y) {
          let u = 0,
            v = 0
          for (const e of eyes) {
            const dx = x - e.x,
              dy = y - e.y,
              f = e.size / (0.004 + dx * dx + dy * dy)
            u += (-dy * e.spin - dx * e.pull) * f
            v += (dx * e.spin - dy * e.pull) * f
          }
          return atan2(v, u) + 0.24 * sin(13 * (ca * x + sa * y) + c.tilt)
        },
        launch(p, i, u, v) {
          const e = eyes[i % 4],
            t = tau * u,
            r = (0.06 + 0.55 * v) * e.size
          p.x = e.x + r * cos(t)
          p.y = e.y + r * sin(t)
          p.a = i % 2 ? two : one
          p.b = i % 7 ? light : one
          p.width = 0.75 + 0.85 * (1 - v)
        },
      }
    }
    case 2: {
      // Journey. Gather the ribbons along the folds of a meander.
      const bend = 4 + 4 * b.reach,
        freq = 6 + 6 * d.reach
      return {
        angle(x, y) {
          const s = ca * x + sa * y,
            t = ca * y - sa * x
          return (
            turn +
            1.35 * sin(bend * s + c.tilt) +
            1.1 * cos(freq * t + 3 * b.curl * sin(5 * s)) +
            0.45 * a.pitch
          )
        },
        launch(p, i, u, v) {
          const band = ((i % 5) - 2) * 0.19
          p.x = 1.8 * (u - 0.5)
          p.y = band + 0.16 * sin(bend * p.x + c.tilt) + 0.14 * (v - 0.5)
          p.a = p.b = i % 7 === 0 ? light : i % 3 === 0 ? two : one
          p.width = 0.65 + 0.75 * v
        },
      }
    }
    case 3: {
      // Prominence. Long flares grow on the two rims of a folded arc.
      const lobe = 1.6 + 2.4 * d.reach
      return {
        angle(x, y) {
          x -= cx
          y -= cy
          const u = x * ca + y * sa,
            v = y * ca - x * sa
          return (
            turn +
            1.35 * sin(lobe * PI * v + 1.75 * sin(4 * u + c.tilt)) +
            1.42 * cos(4 * u - 3 * v + d.tilt) +
            2.3 * a.curl
          )
        },
        launch(p, i, u, v) {
          const t = (u - 0.5) * (3.2 + 2.7 * a.reach) + c.tilt
          const r = (0.19 + 0.7 * r2) * (1 + 0.46 * cos(3 * t + b.tilt)) + 0.12 * (v - 0.5)
          const f = i % 2 ? 1 : -1
          p.x = 0.45 * cx + f * (1.26 * r * cos(t) + 0.26 * ca)
          p.y = 0.45 * cy + f * (0.84 * r * sin(t) + 0.18 * sa)
          p.a = f > 0 ? one : two
          p.b = i % 6 < 2 ? light : f > 0 ? one : two
          p.width = 0.45 + v * 0.51
          p.length = 0.76 + 0.74 * v
        },
      }
    }
    case 4: {
      // Spill. A ragged aperture leaks several fans of pigment.
      return {
        angle(x, y, u, v) {
          const dx = x - cx,
            dy = y - cy,
            phi = atan2(dy, dx),
            r = sqrt(dx * dx + dy * dy)
          return (
            phi +
            turn +
            0.94 * sin(3 * phi + 9 * r * c.curl) +
            0.6 * sin(7 * phi + d.tilt) +
            0.45 * (u * sa + v * ca)
          )
        },
        launch(p, i, u, v) {
          const t = u * tau,
            r = (r1 + 0.15 * v) * (1 + 0.34 * sin(t * 5 + c.tilt) + 0.26 * cos(t * 3 + d.tilt))
          p.x = cx + 1.48 * r * cos(t)
          p.y = cy + r * sin(t)
          p.a = i % 2 ? one : two
          p.b = i % 5 ? two : light
          p.width = 0.55 + 0.53 * v
          p.length = 0.4 + 1.2 * v
        },
      }
    }
    case 5: {
      // Spiral. Wind several interleaved arms around a hollow core.
      const twist = 4 + 10 * c.reach
      return {
        angle(x, y) {
          const dx = x - cx,
            dy = y - cy,
            r = sqrt(dx * dx + dy * dy),
            t = atan2(dy, dx)
          return (
            t +
            PI / 2 +
            1.1 * d.curl +
            0.78 * sin(t * 3 + b.tilt + twist * r) +
            0.35 * sin(5 * t - turn)
          )
        },
        launch(p, i, u, v) {
          const f = i / 1150
          const t =
            turn +
            (tau * (i % 5)) / 5 +
            twist * f * (0.4 + a.curl) +
            0.6 * sin((tau * (i % 3)) / 3) * d.pitch
          const r = (0.055 + 0.63 * f) * (1 + 0.28 * cos(4 * t + d.tilt)) + 0.014 * (u - 0.5)
          p.x = cx + r * cos(t)
          p.y = cy + r * sin(t)
          p.a = i % 5 === 0 ? light : i % 2 ? one : two
          p.b = i % 5 === 0 ? one : light
          p.width = 1.1 + 1.7 * v
          p.length = 0.6 + 0.95 * v
        },
      }
    }
    case 6: {
      // Windblown. Move the sun, lift a tide and strain its reflection.
      const sunX = 0.54 * a.x,
        sunY = -0.215 + 0.086 * a.y
      const swell = 4 + 4 * c.reach
      const horizon = (x) => 0.11 + 0.12 * sin(swell * x + b.tilt) + 0.12 * d.x * x
      return {
        angle(x, y) {
          const dx = x - sunX,
            dy = y - sunY,
            r = sqrt(dx * dx + dy * dy)
          const waves = 0.6 * cos(swell * x + b.tilt + 1.7 * y) + 0.2 * sin(11 * x + d.tilt)
          const h = max(0, min(1, 0.5 + 10 * (horizon(x) - y)))
          const k = h * min(1, (0.065 + 0.18 * a.reach) / (r * r + 0.028))
          const wind = lerp(waves, 0.45 * sin(5 * x + c.tilt) + 0.32 * d.curl, h)
          return atan2(lerp(sin(wind), dx / (r + 0.01), k), lerp(cos(wind), -dy / (r + 0.01), k))
        },
        launch(p, i, u, v) {
          const sun = i < 319
          if (sun) {
            p.x = sunX + (u - 0.5) * 0.39
            p.y = sunY + (v - 0.5) * 0.31
          } else {
            p.x = 1.8 * (u - 0.5)
            p.y = horizon(p.x) + 0.4 * v
          }
          p.a = sun ? light : one
          p.b = sun ? vermilion : two
          p.width = 0.64 + 0.4 * v
        },
      }
    }
    case 7: {
      // Echoes. Pleat the tangent fans along a standing wave.
      const freq = 5 + 10 * c.reach
      return {
        angle(x, y) {
          const u = x * ca + y * sa,
            v = y * ca - x * sa
          return (
            turn +
            PI * sin(freq * u + 2.5 * sin(v * 7 + d.tilt)) +
            1.54 * cos(6 * v + 4 * u + b.tilt)
          )
        },
        launch(p, i, u, v) {
          p.x = (u - 0.5) * 1.68
          p.y = 0.27 * sin(5 * p.x + turn) + (v - 0.5) * 0.55
          p.a = i % 2 ? one : two
          p.b = light
          p.length = 0.64 + 0.78 * v
        },
      }
    }
    case 8: {
      // Flōra. The paired petals divide into concentric whorls.
      const axis = 0.64 * b.x
      return {
        angle(x, y) {
          const dx = x - cx,
            dy = y - cy,
            t = atan2(dy, dx),
            r = sqrt(dx * dx + dy * dy)
          return (
            t +
            0.86 * sin(5 * t + turn + 8 * r * c.curl) +
            0.55 * sin(3 * t + d.tilt) +
            0.77 * b.pitch
          )
        },
        launch(p, i, u, v) {
          if (i < 240) {
            p.x = cx + axis * v * 0.24 + 0.05 * sin(v * 5) + (u - 0.5) * 0.03
            p.y = cy + 0.44 * v
            p.a = leaf
            p.b = forest
          } else {
            const t = (tau * (i % 8)) / 8 + turn + (0.17 + 0.64 * d.reach) * (v - 0.5)
            const r = (0.015 + u * 0.19) * (1 + 0.44 * sin(3 * t + d.tilt))
            p.x = cx + r * cos(t)
            p.y = cy + r * sin(t)
            p.a = i % 7 === 0 ? light : i % 2 ? one : two
            p.b = i % 4 ? one : light
          }
          p.width = 0.8 + 0.67 * u
          p.length = i < 240 ? 0.46 : 0.62 + 0.58 * v
        },
      }
    }
    case 9: // Flōra's lower field carries the stems.
      return {
        angle(x, y) {
          return PI / 2 + 0.8 * sin(8 * x + turn + sin(5 * y)) + 0.55 * cos(11 * y + c.tilt)
        },
        launch(p, i) {
          p.a = i % 11 ? one : two
          p.b = inks[0]
        },
      }
  }
}

export function varyFlow(cols, rows, width, height) {
  // Scratch arrays belong to this renderer. Reuse the buffers, but issue a
  // fresh plate identity on each change so the integrator retraces the paths.
  const cache = new Map()
  return (base, rules) => {
    const { id, points, grid } = base
    let copy = cache.get(id)
    if (copy?.rules === rules) return copy
    const [a, b, c, d] = rules
    const apart = (a.weight + b.weight + c.weight + d.weight) / 4
    if (!apart) return base
    const k = 1 - max(0, 1 - apart) ** 1.7
    const tint =
      0.5 + 0.5 * tanh(1.55 * sin(a.tilt + b.curl + 2 * c.pitch - d.x + min(8, id) * 0.72))
    const [cool, warm] = colours[id]
    const middle = id === 2 || id === 6 ? lakeside : id === 8 ? pollen : id === 9 ? warm : twilight
    const inks = cool.map((ink, i) =>
      tint < 0.5 ? dye(ink, middle[i], tint * 2) : dye(middle[i], warm[i], tint * 2 - 1),
    )
    const { angle, launch } = design(id, rules, inks)
    const field = copy?.grid ?? new Float32Array(grid.length)
    for (let i = 0; i < grid.length; i += 2) {
      const x = (((i / 2) % cols) + 0.5 - cols / 2) / rows,
        y = (floor(i / (2 * cols)) + 0.5) / rows - 0.5
      const u = grid[i],
        v = grid[i + 1]
      const t = angle(x, y, u, v)
      field[i] = lerp(u, cos(t), k)
      field[i + 1] = lerp(v, sin(t), k)
    }
    const launches = copy?.points ?? []
    const p = {}
    for (let i = 0; i < points.length; i++) {
      const seed = points[i],
        q = (launches[i] ??= {})
      p.x = (seed.x - width / 2) / height
      p.y = seed.y / height - 0.5
      p.width = p.length = 1
      p.a = seed.a
      p.b = seed.b
      launch(p, i, fract((i + 1) * 0.61803399), fract((i + 1) * 0.75487767))
      q.x = lerp(seed.x, width / 2 + height * p.x, k)
      q.y = lerp(seed.y, height * (p.y + 0.5), k)
      q.limit = seed.limit * lerp(1, p.length, k)
      q.width = seed.width * lerp(1, p.width, k)
      q.a = dye(seed.a, p.a, k)
      q.b = dye(seed.b, p.b, k)
    }
    copy = { id, grid: field, points: launches, paper: dye(base.paper, inks[0], k), rules }
    cache.set(id, copy)
    return copy
  }
}
