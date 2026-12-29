// Canvas studies after Igor Spasić's Gȧrt. BSD-2-Clause, see upstream/gart/LICENSE.
import { envelope } from './signals.js'
import { mountSurface, mountPlate } from './surface.js'
export { combinePictures } from './surface.js'

const { sin, cos, PI, atan2, hypot, floor, max, min } = Math
const tau = 2 * PI,
  paper = '#cac4a2',
  ink = '#33332d',
  red = '#ca4d23'
const cool = ['#00505d', '#149598', '#95cec2', '#eed69b', '#edac35', '#d9610b', '#951e0c']
const source = 'https://github.com/igr/gart/blob/b1d72bb12787bf58975272a1e7d43d32d7f31dc3/arts/'

export const prints = {
  TapesB: 'lines/tapesB',
  'Aestus Lagoon': 'pixelmania/aestus-lagoon',
  Flight: 'pixelmania/flight',
  Butterfly: 'rects/butterfly',
  'Rects Over': 'rects/rects-over',
  Overtone: 'retro/overtone',
  Fractions: 'retro/fractions',
  'SF11 A': 'sf/sf11-a',
  SF12: 'sf/sf12',
}
export function original(name) {
  return source + prints[name] + '.png'
}

function random(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
function polygon(c, points, fill, stroke, width = 1) {
  c.beginPath()
  for (const [x, y] of points) c.lineTo(x, y)
  c.closePath()
  c.fillStyle = fill
  c.fill()
  if (stroke) {
    c.strokeStyle = stroke
    c.lineWidth = width
    c.stroke()
  }
}
function dot(c, x, y, r, color) {
  c.fillStyle = color
  c.beginPath()
  c.arc(x, y, r, 0, tau)
  c.fill()
}
function field(c, color) {
  c.fillStyle = color
  c.fillRect(0, 0, c.canvas.width, 1024)
}
function layer(width = 1024) {
  const canvas =
    typeof document === 'undefined'
      ? new OffscreenCanvas(width, 1024)
      : document.createElement('canvas')
  canvas.width = width
  canvas.height = 1024
  return canvas.getContext('2d')
}

// Static ink plus two transparent plates. Only the opacity changes during playback.
function tapes([c, white, rust], rnd) {
  field(c, ink)
  for (const [plate, cy, order, color] of [
    [white, 312, [0, 4, 6, 3, 2, 5, 1], paper],
    [rust, 712, [0, 3, 6, 7, 2, 5, 1, 4], red],
  ]) {
    const n = order.length
    const points = order.map((i) => {
      const r = 260 + 140 * rnd()
      return [512 + r * cos((tau * i) / n), cy + r * sin((tau * i) / n)]
    })
    const ends = points.map(([x, y], i) => {
      const angle = ([u, v]) => atan2(v - y, u - x)
      const a = PI / 2 + (angle(points[(i + n - 1) % n]) + angle(points[(i + 1) % n])) / 2
      return [-60, 60].map((d) => [x + d * cos(a), y + d * sin(a)])
    })
    ends.forEach(([a, b], i) => {
      let [d, e] = ends[(i + 1) % n]
      if ((a[0] - b[0]) * (d[0] - e[0]) + (a[1] - b[1]) * (d[1] - e[1]) > 0) [d, e] = [e, d]
      const quad = [a, b, d, e]
      polygon(plate, quad, color + '88')
      c.save()
      polygon(c, quad, color + '33', color)
      c.clip()
      c.strokeStyle = color + '66'
      c.lineWidth = 0.45
      const edge = () => {
        const k = floor(rnd() * 4),
          t = rnd()
        return quad[k].map((v, j) => v * (1 - t) + quad[(k + 1) % 4][j] * t)
      }
      for (let j = 0; j < 1400; j++) {
        const [x, y] = edge(),
          [u, v] = edge()
        c.beginPath()
        c.moveTo(x, y)
        c.lineTo((x + u) / 2 + rnd() * 20 - 10, (y + v) / 2 + rnd() * 20 - 10)
        c.lineTo(u, v)
        c.stroke()
      }
      c.restore()
    })
  }
}

function lagoon([c, deep, foam], rnd) {
  const palette = ['#0f3550', '#1f7a86', '#8fd0b4', '#f2e6b8', '#f5c49a', '#f2a183', '#e97c6a']
  field(c, palette[6])
  for (let i = -1; i < 6; i++) {
    const wave = (x) =>
      i * 281.6 -
      (130 * x * (0.7 - x)) / 0.1225 +
      58 * sin(16 * x + i * 4) +
      30 * sin(29 * x + i * 2) +
      13 * cos(39 * x + i * 3)
    const edge = Array.from({ length: 415 }, (_, j) => [j * 4, wave(j / 414)])
    const below = (dy) => [...edge.map(([x, y]) => [x, y + dy]), [1656, 2000], [0, 2000]]
    polygon(c, below(0), palette[0])
    polygon(c, below(172), palette[6])
    for (let j = 0; j < 32; j++)
      for (let k = 0; k < 140; k++) {
        const x = k * 12 + rnd() * 10,
          depth = j * 12 + 12 + rnd() * 10
        const y = wave(x / 1656) + depth
        const r = max(0.4, 8 - Math.abs(depth - 172) / 23 + rnd() * 2)
        const color = palette[min(5, max(0, floor((depth + 125 * rnd() - 62) / 56)))]
        dot(c, x, y, r, color)
        dot(depth < 130 ? deep : foam, x, y, r, depth < 130 ? '#5ed8ca99' : '#fff0c49a')
      }
  }
}

function flight([c, inner, outer], rnd) {
  const grid = layer()
  const palette = ['#ffebae', '#f9d195', '#ffab70', '#fa7655', '#ec475c']
  for (let i = 0; i < 40; i++)
    for (let j = 0; j < 44; j++) {
      const x = (i * 1024) / 40,
        y = (j * 1024) / 44
      grid.fillStyle = palette[floor(2.49 + 2.49 * cos(((j * 5 + i) * tau) / 40))]
      grid.fillRect(x - 20, y - 40 + rnd() * 40, 66, 64)
      grid.beginPath()
      grid.moveTo(x / 4, x + 13)
      grid.lineTo(x + 26, (y + 12) / 1.9)
      grid.lineWidth = 1.5
      grid.strokeStyle = '#ffffff66'
      grid.stroke()
    }
  const src = grid.getImageData(0, 0, 1024, 1024).data
  const out = c.createImageData(1024, 1024)
  for (let y = 0; y < 1024; y++)
    for (let x = 0; x < 1024; x++) {
      const u = floor((1024 * atan2(512 - y, x - 512)) / tau) & 1023
      const v = floor((1024 * Math.log(hypot(x - 512, y - 512) / 2.56)) / Math.log(800)) & 1023
      const p = (v * 1024 + u) * 4
      out.data.set(src.subarray(p, p + 4), (y * 1024 + x) * 4)
    }
  c.putImageData(out, 0, 0)
  for (const [plate, r] of [
    [inner, 150],
    [outer, 430],
  ]) {
    const g = plate.createRadialGradient(512, 512, 0, 512, 512, 740)
    for (const distance of [0, r - 135, r, r + 160, 740])
      g.addColorStop(distance / 740, distance === r ? '#fff6c9cc' : '#fff6c900')
    field(plate, g)
  }
}

function rects([c, left, right], rnd) {
  const colors = ['#263950', '#425779', '#635171', '#95617a', '#c16b81', '#f48481', '#f8ad92']
  const jitter = () => 40 * rnd() - 20
  const boxes = []
  for (let i = 0; i < 14; i++)
    for (let j = 0; j < 14; j++) {
      const r = 60 + 90 * rnd(),
        x = (i * 1024) / 12 + jitter(),
        y = (j * 1024) / 12 + jitter()
      const points = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([a, b]) => [x + a * r + jitter(), y + b * r + jitter()])
      boxes.push({ x, y, r, points, z: rnd() })
    }
  boxes.sort((a, b) => a.z - b.z)
  const color = (x) => colors[min(6, max(0, floor(x / 150 + 4 * rnd() - 2)))]
  field(c, 'antiquewhite')
  for (const box of boxes) {
    const { x, y, r, points } = box
    polygon(c, points, color(x - r), 'black', 3)
    c.save()
    c.clip()
    for (const b of boxes) {
      if (b === box || max(Math.abs(b.x - x), Math.abs(b.y - y)) > b.r + r - 10) continue
      polygon(c, b.points, color(max(x - r, b.x - b.r)), 'black', 3)
    }
    c.restore()
    for (const plate of [left, right]) {
      plate.save()
      polygon(plate, points, plate === (x < 512 ? left : right) ? '#ffe8b655' : '#00000000')
      plate.clip()
      if (plate !== (x < 512 ? left : right)) plate.clearRect(0, 0, 1024, 1024)
      plate.restore()
    }
  }
  c.strokeStyle = ink
  c.lineWidth = 40
  c.strokeRect(0, 0, 1024, 1024)
}

function rays([c, a, b], rnd) {
  field(c, ink)
  for (let r = 960; r >= 110; r -= 50)
    for (let i = 0; i < r; i++) {
      const angle = (tau * i) / r,
        x = cos(angle),
        y = sin(angle)
      const pos = (l, w) => [512 + l * x - y * w, 312 + l * y + x * w]
      const noise =
        sin(0.014 * r * x + 1.2 * sin(0.013 * r * y)) +
        cos(0.012 * r * y + 0.65 * sin(0.017 * r * x) + 1.7)
      const color = cool[min(6, floor(3.5 + 1.74 * noise))]
      const points = [
        [512, 312],
        pos(r, -5 - rnd() * 5),
        pos(r + 5 + rnd() * 5, 0),
        pos(r, 5 + rnd() * 5),
      ]
      polygon(c, points, color + '66', ink, 0.8)
      polygon(noise > 0 ? a : b, points, color + '23')
    }
}

// Clip a Voronoi cell by the half plane closer to its site than to a neighbour.
function clip(points, dx, dy) {
  const dist = ([x, y]) => x * dx + y * dy - (dx * dx + dy * dy) / 2
  const out = []
  let a = points.at(-1)
  for (const b of points) {
    const d = dist(a),
      e = dist(b)
    if (d < 0 !== e < 0) out.push(a.map((v, i) => v + ((b[i] - v) * d) / (d - e)))
    if (e <= 0) out.push(b)
    a = b
  }
  return out
}

function butterfly([c, eyes, wings], rnd) {
  field(c, ink)
  const sites = []
  for (let y = -80; y < 1150; y += 40)
    for (let x = -80; x < 1150; x += 40) {
      if (rnd() > 0.25 + 0.2 * cos(x / 93 + y / 78)) sites.push([x + rnd() * 34, y + rnd() * 34])
    }
  sites.sort(([x, y], [u, v]) => u + v - x - y)
  for (const [x, y] of sites) {
    let points = [
      [-100, -100],
      [100, -100],
      [100, 100],
      [-100, 100],
    ]
    for (const [u, v] of sites) {
      if (Math.abs(x - u) < 140 && Math.abs(y - v) < 140) points = clip(points, u - x, v - y)
    }
    const color = cool[floor(3.49 + 3.49 * sin(x / 197 + y / 287 + sin(y / 130 + x / 260) - 2))]
    const size = max(...points.map((p) => hypot(...p)))
    const pupil = 0.22 + 0.065 * (sin((x + y) * 0.004) + sin((x - y) * 0.005))
    const g = c.createRadialGradient(x - 4, y - 4, 0, x - 4, y - 4, size * 1.45)
    g.addColorStop(0, '#111')
    g.addColorStop(pupil, '#111')
    g.addColorStop(pupil + 0.09, color)
    g.addColorStop(0.66, color)
    g.addColorStop(1, '#161212')
    const shape = points.map(([u, v]) => [
      x + u + 0.58 * max(0, u + v),
      y + v + 0.58 * max(0, u + v),
    ])
    polygon(c, shape, g, '#111', 2)
    c.save()
    c.clip()
    c.fillStyle = '#0002'
    for (let j = -80; j < 100; j += 4) c.fillRect(x + j, y - 100, 1, 200)
    c.restore()
    polygon(wings, shape, color + '55')
    dot(eyes, x - 4, y - 4, pupil * size, '#fff3a7aa')
  }
}

function gcd(a, b) {
  return b ? gcd(b, a % b) : a
}

function retro(c, strings, bass, reply) {
  field(c, paper)
  const room = 944 / Array.from({ length: 45 }, (_, i) => 1 / (i + 1)).reduce((a, b) => a + b)
  const path = new Path2D()
  if (strings) {
    let x = 40
    for (let k = 1; k <= 45; k++) {
      const width = room / k
      const r = width * (0.46 + (0.038 * bass) / k - 0.15 * reply * (1 - 1 / k))
      for (let j = 0; j < k; j++) {
        const y = 40 + (j * 944) / k,
          mid = x + width / 2
        path.moveTo(mid, y)
        for (const side of [1, -1])
          for (let i = 1; i <= 24; i++) {
            const t = side === 1 ? i / 24 : 1 - i / 24
            path.lineTo(mid + side * r * sin(PI * t), y + (944 * t) / k)
          }
        path.closePath()
      }
      x += width
    }
  } else {
    for (let q = 1; 472 / q ** 2 > 1.2; q++)
      for (let p = 0; p <= q; p++) {
        if (gcd(p, q) !== 1) continue
        const x = 40 + (p * 944) / q,
          r = 472 / q ** 2
        const radius = (r - 1.2) * (1 - (q === 1 ? 0.09 * bass : 0.29 * reply))
        for (const y of q === 1 ? [984 - r] : [984 - r, 40 + r]) {
          path.moveTo(x + radius, y)
          path.arc(x, y, radius, 0, tau)
        }
      }
  }
  c.save()
  c.beginPath()
  c.rect(40, 40, 944, 944)
  c.clip()
  c.fillStyle = ink
  c.fill(path)
  c.beginPath()
  c.arc(...(strings ? [512, 573.44, 348.16] : [634.88, 593.92, 286.72]), 0, tau)
  c.clip()
  c.fillStyle = red
  c.fill(path)
  c.restore()
}

const painters = {
  TapesB: tapes,
  'Aestus Lagoon': lagoon,
  Flight: flight,
  Butterfly: butterfly,
  'Rects Over': rects,
  'SF11 A': rays,
}

export function renderPrint(c, name) {
  const paint = painters[name]
  if (!paint) return (levels) => retro(c, name === 'Overtone', ...levels)
  const plates = Array.from({ length: 3 }, () => layer(c.canvas.width))
  paint(plates, random(11))
  return (levels) =>
    plates.forEach((plate, i) => {
      c.globalAlpha = i ? levels[i - 1] : 1
      c.drawImage(plate.canvas, 0, 0)
    })
}

export function mountPrint(root, name, reducedMotion, fail) {
  if (name === 'SF12') return mountPlate(root, reducedMotion, fail)
  const surface = mountSurface(
    root,
    name,
    reducedMotion,
    fail,
    renderPrint,
    new URL('./print-worker.js', import.meta.url),
    name === 'Aestus Lagoon' ? 1656 : 1024,
  )
  const bass = envelope(),
    reply = envelope()
  let last
  return {
    ...surface,
    draw(picture) {
      const levels = [bass(picture, 'flare'), reply(picture, 'reply')].map(
        (v) => Math.round(v * (reducedMotion ? 25 : 100)) / 100,
      )
      if (String(levels) === last) return
      last = String(levels)
      surface.draw(levels)
    },
  }
}
