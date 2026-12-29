// Soundings · Stray Signals. Geometry comes from The Ruby Trader.
import { duration } from './score.js'

function layer(side) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(side, side)
  return Object.assign(document.createElement('canvas'), { width: side, height: side })
}

const stages = [
  [0, 'Scatter the points'],
  [2, 'Join the neighbours'],
  [4.2, 'Find the coastline'],
  [6.5, 'Flood from the sea'],
  [9, 'Raise the mountains'],
  [12, 'Gather the rain'],
  [15.4, 'Grow the biomes'],
  [18, 'Roughen the shore'],
  [19.7, 'Draw the contours'],
  [22, 'The living print'],
]
const reverseLabels = [
  'Release the points',
  'Unweave the mesh',
  'Dissolve the coast',
  'Drain the sea',
  'Lower the mountains',
  'Retrace the rain',
  'Withdraw the biomes',
  'Smooth the shore',
  'Lift the contours',
  'The living print',
]
const clamp = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v))
const lerp = (a, b, q) => a + q * (b - a)
const rgb = (s) => [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16))
const blend = (a, b, q) => a.map((v, i) => lerp(v, b[i], clamp(q)))
const ramp = (colors) => {
  const inks = colors.split(' ').map(rgb)
  return (q) => {
    const i = clamp(q) * (inks.length - 1),
      k = Math.min(inks.length - 2, Math.floor(i))
    return blend(inks[k], inks[k + 1], i - k)
  }
}
const water = ramp('67b0a1 328988 1c6575 174c64 123b54 102e47 10293e')
const land = ramp('f7ebc5 e5cd8b deb165 df8953 c2593d 973e36 713538 502833 2c2731')
const chalk = rgb('fff6d9'),
  navy = rgb('152e3c'),
  foam = rgb('b8eee1')
const pack = ([r, g, b]) => 0xff000000 | r | (g << 8) | (b << 16)
// Follow the principal branch after a tributary joins it. Coordinates
// shared by successive reaches come straight from the game's triangle mesh.
function waterways(rivers) {
  const onward = new Map()
  for (const { points } of rivers)
    for (let i = 1; i < points.length; i++) onward.set(String(points[i - 1]), points[i])
  return rivers
    .map(({ points }) => {
      const path = points.slice()
      while (path.length < 2048) {
        const next = onward.get(String(path.at(-1)))
        if (!next || path.includes(next)) break
        path.push(next)
      }
      return route(path)
    })
    .sort((a, b) => a.points[0][0] - b.points[0][0])
}
function route(points, closed = false) {
  if (closed) points = points.concat([points[0]])
  const distances = [0]
  for (let i = 1; i < points.length; i++)
    distances[i] =
      distances[i - 1] +
      Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1])
  return { points, distances, length: distances.at(-1) }
}

function describe(sheet, position, backwards) {
  const stage = stages.findLastIndex(([start]) => position >= start)
  const r = sheet.record
  const labelOnRight = [
    [r.xs.length, 'points'],
    [r.edgeCount, 'edges'],
    [r.water.length, 'regions'],
    [r.flood.length, 'sea cells'],
    [r.xs.length - r.flood.length, 'inland cells'],
    [r.drain.length, 'drainage cells'],
  ][stage]
  const detail = labelOnRight
    ? labelOnRight[0].toLocaleString('en') + ' ' + labelOnRight[1]
    : [
        r.biomeCount + ' biomes',
        sheet.shores.length + ' shores',
        'Elevation and depth',
        sheet.rivers.length + ' rivers · ' + sheet.shores.length + ' shores',
      ][stage - 6]

  return {
    seed: sheet.seed,
    position: position.toFixed(3),
    stage: String(stage + 1),
    phase: backwards ? reverseLabels[stage] : stages[stage][1],
    count: detail,
  }
}

export function print(ctx) {
  const { canvas } = ctx
  const colours = new Uint32Array(65536)
  let sheet, image, pixels, terrain, offset, riverSheet, scale, formation, width
  let position, now, drift, waterline, heightChange, surge, accents, trails
  // The height of each pixel stays fixed. A moving colour table cuts new
  // tide lines and relief contours out of the height field each frame.
  // Precompute pigments and the spacing of the rings. One lookup in each
  // row replaces a colour interpolation and two logarithms per height.
  const ocean = new Uint32Array(43 * 256),
    mountain = new Uint32Array(48 * 256)
  for (let band = 0; band < 48; band++) {
    const sea = water(band / 42),
      landInk = land(band / 19)
    for (let i = 0; i < 256; i++) {
      if (band < 43) ocean[band * 256 + i] = pack(blend(sea, foam, i / 255))
      mountain[band * 256 + i] = pack(blend(landInk, band % 4 === 0 ? navy : chalk, i / 255))
    }
  }
  const phases = new Float32Array(25000),
    bands = new Uint16Array(phases.length)
  const rims = new Float32Array(phases.length),
    fade = new Float32Array(phases.length)
  for (let i = 0; i < phases.length; i++) {
    const d = i / 32
    phases[i] = 122 * Math.log1p(d / 105)
    bands[i] = Math.floor(Math.log1p(d / 55) * 12.32) * 256
    rims[i] = 0.89 * clamp(1 - Math.abs(d - 1.8) / 0.65)
    fade[i] = 255 / (1 + 0.009 * d)
  }

  function fitTerrain() {
    if (!image || canvas.height !== sheet.side || canvas.width !== width) {
      canvas.height = sheet.side
      canvas.width = width
      image = ctx.createImageData(canvas.width, canvas.height)
      pixels = new Uint32Array(image.data.buffer)
      terrain = new Uint16Array(pixels.length)
    }
    offset = (canvas.width - canvas.height) / 2
    scale = canvas.height / sheet.extent
    for (let y = 0; y < canvas.height; y++) {
      const start = y * sheet.side * 3 + sheet.side - offset
      terrain.set(sheet.levels.subarray(start, start + canvas.width), y * canvas.width)
    }
  }
  function prepare(map) {
    map.streams = waterways(map.rivers)
    map.coasts = map.shores.map((p) => route(p, true))
    const paper = layer(map.side)
    const ink = paper.getContext('2d')
    ink.scale(map.side / map.extent, map.side / map.extent)
    ink.lineCap = 'round'
    for (const { points, flows } of map.rivers) {
      ink.strokeStyle = '#184c60'
      for (let i = 1; i < points.length; i++) {
        ink.beginPath()
        ink.moveTo(...points[i - 1])
        ink.lineTo(...points[i])
        ink.lineWidth = clamp(Math.sqrt(flows[i]) * 0.45, 3.4, 12)
        ink.stroke()
      }
    }

    sheet = map
    riverSheet = paper
    formation = historyOf(map)
    width = undefined
  }
  function historyOf(map) {
    const r = map.record
    const N = map.side / 2,
      count = r.xs.length
    const speed = (a, b, t) => clamp((t - a) / (b - a))
    const ease = (x) => x * x * (3 - 2 * x)
    const sky = '#102e47',
      skyInk = pack(rgb(sky.slice(1)))
    const lake = pack(rgb('63b9af'))
    const biomass = r.biomeInks.map((hex) => pack(blend(rgb(hex.slice(1)), rgb('f6d99c'), 0.18)))
    const soil = new Uint32Array(count),
      rain = new Float32Array(count)
    const inland = Math.max(...r.inland),
      far = Math.max(1, ...r.damp)
    const values = new Uint32Array(count),
      flood = new Float32Array(count).fill(2)
    const sampled = layer(N)
    const plate = sampled.getContext('2d'),
      frame = plate.createImageData(N, N),
      ink = new Uint32Array(frame.data.buffer)
    const slopes = Uint32Array.from({ length: 256 }, (_, k) => pack(land(k / 255)))
    const interpolate = (a, b, t) => {
      if (t <= 0) return a
      if (t >= 1) return b
      const f = Math.floor(t * 256),
        q = 256 - f
      return (
        0xff000000 |
        ((((a & 0xff00ff) * q + (b & 0xff00ff) * f) & 0xff00ff00) >>> 8) |
        ((((a & 0xff00) * q + (b & 0xff00) * f) >>> 8) & 0xff00)
      )
    }
    const sequence = Array.from({ length: count }, (_, i) => i)
    // The jittered point set is revealed from the centre out for legibility.
    const radii = Float32Array.from(sequence, (i) =>
      Math.hypot(r.xs[i] / map.extent - 0.5, r.ys[i] / map.extent - 0.5),
    )
    for (let i = 0; i < r.flood.length; i++) flood[r.flood[i]] = i / r.flood.length
    for (const i of sequence) {
      const h = r.height[i] - r.level
      const margin =
        1 - 2 * Math.max(Math.abs(r.xs[i] / map.extent - 0.5), Math.abs(r.ys[i] / map.extent - 0.5))
      soil[i] = r.water[i]
        ? interpolate(skyInk, pack(water(0.22 - 0.42 * h)), clamp(margin * 6))
        : pack(land(0.07 + 0.91 * h))
      rain[i] = r.damp[i] < 0 ? 1 : r.damp[i] / far
    }
    // Store short groups of edges in the order returned by Delaunator.
    const mesh = [],
      edges = []
    for (let e = 0; e < r.triangles.length; e++) {
      if (r.halfedges[e] >= 0 && e > r.halfedges[e]) continue
      const a = r.triangles[e],
        b = r.triangles[e % 3 === 2 ? e - 2 : e + 1]
      edges.push([a, b])
    }
    r.edgeCount = edges.length
    r.biomeCount = new Set(r.biome).size
    function batch(array, length, segment) {
      const paths = []
      for (let i = 0; i < array.length; i += length) {
        const path = new Path2D()
        for (let j = i; j < Math.min(i + length, array.length); j++) segment(path, array[j])
        paths.push(path)
      }
      return paths
    }
    for (const p of batch(edges, 240, (path, [a, b]) => {
      path.moveTo(r.xs[a], r.ys[a])
      path.lineTo(r.xs[b], r.ys[b])
    }))
      mesh.push(p)
    const points = batch(
      sequence.sort((a, b) => radii[a] - radii[b]),
      80,
      (p, i) => p.rect(r.xs[i] - 4.5, r.ys[i] - 4.5, 9, 9),
    )
    const streams = batch(r.drain, 72, (path, i) => {
      const j = r.downhill[i]
      if (j < 0) return
      path.moveTo(r.cx[i], r.cy[i])
      path.lineTo(r.cx[j], r.cy[j])
    })
    const channels = batch(r.drain, 72, (path, i) => {
      const j = r.downhill[i]
      if (j < 0 || r.flow[i] < r.enough) return
      path.moveTo(r.cx[i], r.cy[i])
      path.lineTo(r.cx[j], r.cy[j])
    })
    // Index the hand-drawn marks by their place in the algorithm, not by
    // screen pixels. A note picks an ordered group of points, edges or
    // channels, then runs along the next few groups as the note decays.
    const accentsByOrder = new Float32Array(256)
    const xIndex = Uint8Array.from(r.xs, (x) => clamp(x / map.extent) * 255)
    let pressure, driftOfRain
    function listen() {
      accentsByOrder.fill(0)
      let bass = 0,
        drums = 0,
        harmony = 0
      for (const hit of accents) {
        const age = now - hit.t
        if (age < 0) continue
        const power = hit.amount * clamp(age / 0.085) * clamp(1 - age / 1.8) ** 2
        const { name, pitch } = hit
        if (name === 'bass') bass += power
        if (name === 'drum') drums += power
        if (name === 'chord') harmony += power * (pitch - 0.5)
        const radius = name === 'pluck' ? 7 : name === 'melody' ? 16 : name === 'chord' ? 25 : 37
        const center =
          256 *
          (name === 'bass'
            ? age * 0.66
            : name === 'drum'
              ? 1 - age * 0.98
              : pitch + age * (name === 'pluck' ? -0.31 : 0.17))
        for (let i = Math.floor(center - radius); i < center + radius; i++) {
          const u = (i - center) / radius
          if (Math.abs(u) < 1) accentsByOrder[i & 255] += power * (1 - u * u) ** 2
        }
      }
      pressure = Math.tanh(bass - 0.84 * drums + heightChange + 0.35 * harmony)
      driftOfRain = Math.tanh(drums + 0.55 * bass - 0.4 * harmony)
    }
    // At either end of a stage, return to the exact recorded value so the
    // next operation and its inverse meet without a jump.
    const push = (q, f) => q + q * (1 - q) * clamp(f, -0.9, 0.9)
    const band = (i, n) => clamp(accentsByOrder[Math.floor((255 * i) / Math.max(n, 1))])
    function lines(paths, q, color, thick, front) {
      ctx.strokeStyle = color
      const n = Math.round(q * paths.length)
      for (let i = 0; i < n; i++) {
        const fresh = n - i <= 4 && q < 1
        const charge = band(i, n)
        ctx.lineWidth = thick * ((fresh ? 1.8 : 1) + 2.2 * charge)
        ctx.strokeStyle = fresh || charge > 0.25 ? front : color
        ctx.stroke(paths[i])
      }
    }
    function surface(t) {
      const noise = ease(speed(4.2, 5.7, t))
      const lift = ease(speed(9, 11, t)),
        rank = ease(speed(10.8, 12, t))
      const ingress = push(speed(6.5, 8.7, t), 0.8 * pressure)
      const coast = ease(speed(4.25, 6.5, t))
      const crest = clamp(0.06 * waterline + 0.35 * heightChange, -0.32, 0.32)
      const green = speed(15.4, 17.95, t)
      for (let i = 0; i < count; i++) {
        const note = clamp(accentsByOrder[xIndex[i]])
        let c = soil[i]
        if (t < 6.5) {
          const level = 0.96 * (1 - push(coast, 0.65 * note - 0.75 * pressure - crest))
          const height = r.height[i] - r.level
          c = interpolate(c, skyInk, clamp((level - height) * 8) * (1 - speed(5.7, 6.5, t)))
        } else if (r.ocean[i]) {
          const front = push(ingress, 0.38 * note) - flood[i]
          c = front >= 0 ? interpolate(lake, skyInk, front * 17) : soil[i]
        } else if (r.lake[i]) {
          c = interpolate(c, lake, speed(8, 9, t))
        } else {
          const arrive = clamp(
            (push(lift, 0.6 * pressure + 0.42 * note) * 1.2 - r.inland[i] / inland) * 5,
          )
          const rough = clamp(0.07 + r.raw[i] * 1.22)
          const h = push(
            lerp(rough, r.elevation[i], rank),
            (0.52 * note + 0.22 * pressure + heightChange * 2.4) * clamp((18 - t) / 2),
          )
          c = interpolate(c, slopes[Math.floor(255 * h)], arrive)
          if (t > 15.4) {
            const reach = push(green, 0.6 * driftOfRain + 0.4 * note + 0.25 * pressure)
            c = interpolate(c, biomass[r.biome[i]], (reach * 1.23 - rain[i]) * 4.5)
          }
        }
        values[i] = interpolate(skyInk, c, noise)
      }
      const warp = push(ease(speed(18, 19.7, t)), 0.65 * pressure + 0.3 * driftOfRain + crest)
      if (warp > 0 && warp < 1) {
        for (let i = 0; i < ink.length; i++) {
          const x = clamp(Math.round((i % N) + r.dx[i] * warp), 0, N - 1)
          const y = clamp(Math.round(Math.floor(i / N) + r.dy[i] * warp), 0, N - 1)
          ink[i] = values[r.plain[x + y * N]]
        }
      } else {
        const regions = warp ? r.regionGrid : r.plain
        for (let i = 0; i < ink.length; i++) ink[i] = values[regions[i]]
      }
      plate.putImageData(frame, 0, 0)
      ctx.drawImage(sampled, offset, 0, map.side, map.side)
    }
    function contours(t) {
      // Develop the ink out from the actual waterline, in both directions.
      // Unfinished land still carries its biome, unfinished sea its deep blue.
      engrave()
      const q = speed(19.7, duration, t),
        reach = push(ease(q), 0.5 * pressure + 0.35 * driftOfRain) * 720
      const region = r.regionGrid
      const yEnd = canvas.height,
        w = canvas.width
      for (let y = 0, k = 0; y < yEnd; y++)
        for (let x = 0; x < w; x++, k++) {
          const h = ((terrain[k] & 32767) - 24576) / 32
          const d = h > 0 ? h * 2 : -h
          const j = x - offset
          const base = j >= 0 && j < map.side ? values[region[(j >> 1) + (y >> 1) * N]] : skyInk
          pixels[k] = interpolate(base, colours[terrain[k]], (reach - d) / (3 + 0.16 * reach))
        }
      ctx.putImageData(image, 0, 0)
    }
    return (t) => {
      listen()
      ctx.fillStyle = sky
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      if (t >= 4.2) surface(t)
      if (t >= 19.7) contours(t)
      if (t < 6.4) {
        ctx.save()
        ctx.setTransform(scale, 0, 0, scale, offset, 0)
        ctx.globalAlpha = 1 - speed(4.2, 6.4, t)
        const n = Math.round(
          push(speed(0, 2, t), 0.75 * pressure + 0.2 * driftOfRain) * points.length,
        )
        for (let i = 0; i < n; i++) {
          const charge = band(i, n)
          ctx.fillStyle = (i >= n - 4 && t < 2) || charge > 0.25 ? '#ffc463' : '#f6e5b1'
          ctx.fill(points[i])
          if (charge > 0.015) {
            ctx.strokeStyle = ctx.fillStyle
            ctx.lineWidth = charge * 12
            ctx.stroke(points[i])
          }
        }
        lines(
          mesh,
          push(speed(2, 4.2, t), 0.72 * driftOfRain + 0.16 * pressure),
          '#82bcbc',
          2.15,
          '#faba54',
        )
        ctx.restore()
      }
      if (t >= 12 && t < 19.6) {
        ctx.save()
        ctx.setTransform(scale, 0, 0, scale, offset, 0)
        ctx.lineCap = 'round'
        const runoff = push(speed(12, 15.35, t), 0.78 * driftOfRain + 0.12 * pressure)
        ctx.globalAlpha = 1 - speed(15.35, 16.9, t)
        lines(streams, runoff, '#fff3c6', 3.25, '#f6d043')
        ctx.globalAlpha = 1 - speed(18, 19.6, t)
        lines(channels, runoff, '#125c78', 7, '#ffffce')
        ctx.restore()
      }
      if (t >= 18) {
        ctx.save()
        ctx.globalAlpha = speed(18, 19.6, t)
        ctx.drawImage(riverSheet, offset, 0)
        ctx.restore()
      }
    }
  }
  function engrave() {
    const sea = 1.3 + 1.55 * Math.sin(drift * 0.38) + waterline
    const ridge = 1 + 0.06 * Math.sin(drift * 0.21) + heightChange
    const edge = Math.round(24576 + 32 * sea)
    const wave = drift * 1.7 + surge
    for (let k = 0; k < edge; k++) {
      const d = edge - k
      const stripe = Math.abs(((phases[d] + wave) % 6) - 3)
      const coverage = Math.min(255, fade[d] * (0.53 * clamp(1 - stripe / 0.51) + rims[d])) | 0
      colours[k] = ocean[bands[d] + coverage]
    }
    const turn = 1.2 * Math.sin(drift * 0.41)
    for (let k = edge; k < 28300; k++) {
      const height = (k - edge) / 32
      const h = height * ridge + turn * clamp(height / 10)
      const level = Math.floor(h / 4)
      const line = clamp(1 - Math.abs(((h + 0.15) % 4) - 0.15) / 0.48)
      const pigment = level % 4 === 0 ? 139 : 216
      colours[k] =
        height < 0.9
          ? pack(blend(land(0), navy, clamp(1 - height / 0.9)))
          : mountain[level * 256 + Math.floor(line * pigment)]
      colours[k + 32768] = mountain[level * 256 + Math.floor(pigment * (0.08 + 0.17 * line))]
    }
    for (let k = 24576; k < edge; k++) colours[k + 32768] = colours[k]
  }
  function follow(path, lo, hi) {
    const { points, distances } = path
    ctx.beginPath()
    for (let i = 1; i < points.length && distances[i - 1] < hi; i++) {
      const a = distances[i - 1],
        b = distances[i]
      if (b < lo || b === a) continue
      const [x, y] = points[i - 1],
        [u, v] = points[i]
      if (a <= lo) ctx.moveTo(lerp(x, u, (lo - a) / (b - a)), lerp(y, v, (lo - a) / (b - a)))
      const f = clamp((hi - a) / (b - a))
      ctx.lineTo(lerp(x, u, f), lerp(y, v, f))
    }
  }
  function thread(path, lo, hi, amount, colour) {
    const fragment = (a, b) => {
      follow(path, a, b)
      ctx.strokeStyle = '#122738'
      ctx.lineWidth = 9 + 5 * amount
      ctx.stroke()
      ctx.strokeStyle = colour
      ctx.lineWidth = 4 + 5 * amount
      ctx.stroke()
    }
    if (hi > path.length) {
      fragment(lo, path.length)
      fragment(0, hi - path.length)
    } else fragment(lo, hi)
  }
  function paint() {
    if (position < duration) formation(position)
    else {
      engrave()
      for (let i = 0; i < pixels.length; i++) pixels[i] = colours[terrain[i]]
      ctx.putImageData(image, 0, 0)
      ctx.drawImage(riverSheet, offset, 0)
    }
    if (position < 8) return
    ctx.save()
    ctx.setTransform(scale, 0, 0, scale, offset, 0)
    ctx.lineJoin = ctx.lineCap = 'round'
    for (const e of trails) {
      const age = now - e.t
      if (age < 0) continue
      const path =
        e.name === 'melody'
          ? sheet.streams[Math.floor(e.pitch * sheet.streams.length)]
          : sheet.coasts[0]
      if (!path || !path.length) continue
      if (e.name === 'melody') {
        const head = age * 680,
          end = path.length
        if (head >= end + 650) continue
        ctx.globalAlpha = e.amount * clamp((end + 650 - head) / 460) * clamp((position - 12) / 3)
        if (head < end + 420)
          thread(path, Math.max(0, head - 420), Math.min(end, head), e.amount, '#fffddd')
        if (head > end) {
          ctx.lineWidth = 6
          ctx.strokeStyle = '#f7df86'
          ctx.beginPath()
          ctx.arc(...path.points.at(-1), 0.29 * (head - end), 0, 2 * Math.PI)
          ctx.stroke()
        }
      } else {
        const distance = Math.min(path.length * 0.64, 1300)
        const a = (e.pitch * path.length + Math.max(0, age - 0.75) * 910) % path.length
        const l = Math.min(age * 910, distance)
        ctx.globalAlpha = e.amount * clamp((2.7 - age) / 1.25) * clamp((position - 8) / 1.25)
        thread(path, a, a + l, e.amount, '#ffb54b')
      }
    }
    ctx.restore()
  }

  function draw(state, details) {
    if (state.seed !== sheet.seed) throw Error('Unexpected island')
    if (width !== state.width) {
      width = state.width
      fitTerrain()
    }
    ;({ position, now, drift, waterline, heightChange, surge, accents, trails } = state)
    paint()
    details.dataset = describe(sheet, position, state.backwards)
  }
  draw.prepare = prepare
  return draw
}
