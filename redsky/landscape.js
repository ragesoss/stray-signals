// Rasterise Huang's paths in their original drawing order. The generator
// concatenates little path indices in place of concatenating SVG strings.
import { landscape } from '../upstream/shan-shui/landscape.js'
import { noise, clamp } from '../upstream/redsky/site/lib/base/math.js'
import { wash } from './wash.js'
import { washPath } from './strokes.js'

export const strip = 320
export const height = 420
export const span = 3 * strip
const scale = (1.142 * height) / 800
// The widest average in wash() has a nine-site radius.
export const margin = 12
export const stride = strip + 2 * margin
// No line can appear in the first thirty columns of new paper.
export const unmarked = 30

function surface(w, h) {
  const canvas =
    typeof OffscreenCanvas === 'function'
      ? new OffscreenCanvas(w, h)
      : document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas.getContext('2d', { willReadFrequently: true })
}

// The artist draws a mirrored 512-square paper texture immediately after
// loading the first viewport. Its random draws matter to every later hill.
function stock({ Noise, Prng }) {
  const ctx = surface(512, 512)
  for (let i = 0; i <= 256; i++) {
    for (let j = 0; j <= 256; j++) {
      const c = 245 + Noise.noise(i * 0.1, j * 0.1) * 10 - Prng.next() * 20
      ctx.fillStyle = 'rgb(' + [c, c * 0.95, c * 0.85].map(Math.round).join() + ')'
      ctx.fillRect(i, j, 1, 1)
      ctx.fillRect(512 - i, j, 1, 1)
      ctx.fillRect(i, 512 - j, 1, 1)
      ctx.fillRect(512 - i, 512 - j, 1, 1)
    }
  }
  return ctx.canvas
}

const colors = { bank: '#630000', far: '#2a0000', tree: '#00ff00', detail: '#0000ff' }
function opacity(value) {
  return value.startsWith('rgba(') ? clamp(Number(value.split(',')[3].slice(0, -1))) : 1
}

// Attach a family to each polyline without changing its points or asking
// Huang's generator to draw a second (different) version for the masks.
export function illustrator(seed) {
  if (!/^\d{1,9}$/.test(seed)) throw Error('Use a seed of one to nine digits.')
  let group,
    records = []
  function record(points, dx, dy, fill, stroke, width) {
    const path = new Path2D()
    let left = Infinity,
      right = -Infinity
    for (const point of points) {
      const x = Math.round((point[0] + dx) * 10) / 10
      const y = Math.round((point[1] + dy) * 10) / 10
      if (!Number.isFinite(x + y)) continue
      path.lineTo(x, y)
      left = Math.min(left, x)
      right = Math.max(right, x)
      if (group?.peak) {
        group.peak.top = Math.min(group.peak.top, y)
        group.peak.bottom = Math.max(group.peak.bottom, y)
      }
    }
    const id = records.push({ path, left, right, group, fill, stroke, width })
    return '@' + (id - 1) + ' '
  }
  record.label = (x, y, degrees, size, text) => {
    const extent = size * text.length
    const id = records.push({ left: x - extent, right: x + extent, x, y, degrees, size, text })
    return '@' + (id - 1) + ' '
  }
  const artist = landscape(seed, record)
  const { MEM, Mount, Tree, Arch } = artist
  function tag(object, name, role) {
    const f = object[name]
    object[name] = function (...args) {
      const outer = group
      const peak = role === 'peak' ? { top: Infinity, bottom: -Infinity } : outer?.peak
      group = { role, peak }
      const result = f.apply(this, args)
      group = outer
      return result
    }
  }
  tag(Mount, 'mountain', 'peak')
  tag(Mount, 'distMount', 'far')
  tag(Mount, 'flatMount', 'bank')
  tag(Mount, 'rock', 'bank')
  for (const key in Tree) if (/^tree\d+$/.test(key)) tag(Tree, key, 'tree')
  for (const key in Arch)
    if (/^(arch|boat|transmissionTower)\d+$/.test(key)) tag(Arch, key, 'detail')

  function extend(end) {
    artist.chunkloader(0, end)
    for (const chunk of MEM.chunks) {
      if (chunk.lines) continue
      chunk.lines = []
      chunk.end = -Infinity
      for (const [, index] of chunk.canv.matchAll(/@(\d+)/g)) {
        const line = records[index]
        chunk.lines.push(line)
        chunk.end = Math.max(chunk.end, line.right)
      }
      delete chunk.canv
    }
    records = []
  }
  extend(MEM.windx)
  const paper = stock(artist)
  const grain = noise(2018)
  const brush = washPath(height, span - strip, grain)
  const ink = surface(stride, height)
  const mask = surface(stride, height)
  const timing = surface(stride, height)
  const texture = surface(stride + unmarked, height)
  const pattern = texture.createPattern(paper, 'repeat')

  function draw(offset, keys) {
    const start = offset - margin
    const left = (start - 4) / scale,
      right = (start + stride + 4) / scale
    // Leave room ahead for the artist's jittered anchors and wide banks.
    extend(right + 1152)
    MEM.chunks = MEM.chunks.filter((c) => c.end >= left)
    for (const k of Object.keys(MEM.planmtx)) if (+k * 5 < left - 800) delete MEM.planmtx[k]

    texture.setTransform(height / 800, 0, 0, height / 800, -start, 0)
    texture.fillStyle = pattern
    texture.fillRect((start * 800) / height, 0, ((stride + unmarked) * 800) / height, 800)
    for (const ctx of [ink, mask, timing]) {
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.globalAlpha = 1
      ctx.fillStyle = ctx === mask ? 'black' : ctx === timing ? '#727272' : 'white'
      ctx.fillRect(0, 0, stride, height)
      ctx.setTransform(scale, 0, 0, scale, -start, 0)
    }

    for (const chunk of MEM.chunks) {
      for (const line of chunk.lines) {
        if (line.left > right || line.right < left) continue
        if (line.text) {
          ink.save()
          ink.translate(line.x, line.y)
          ink.rotate((line.degrees * Math.PI) / 180)
          ink.font = line.size + 'px Verdana'
          ink.textAlign = 'center'
          ink.fillStyle = 'rgba(100,100,100,0.9)'
          ink.fillText(line.text, 0, 0)
          ink.restore()
          continue
        }
        const { path, fill, stroke, width, group } = line
        // A third exposure records when to reveal each of the actual
        // paths. Long contours lead the shorter hatches and small details.
        const at =
          group?.role === 'detail'
            ? 157
            : group?.role === 'tree'
              ? 130
              : Math.round(110 - Math.min(75, (line.right - line.left) * 0.9))
        const delay = 'rgb(' + at + ',0,0)'
        if (group?.role === 'peak' && !group.color) {
          const ramp = mask.createLinearGradient(0, group.peak.top, 0, group.peak.bottom)
          ramp.addColorStop(0, '#ff0000')
          ramp.addColorStop(1, '#420000')
          group.color = ramp
        }
        const color = group?.color ?? colors[group?.role] ?? 'black'
        if (fill !== 'none' && opacity(fill)) {
          ink.fillStyle = fill
          ink.fill(path)
          mask.globalAlpha = opacity(fill)
          mask.fillStyle = color
          mask.fill(path)
          timing.globalAlpha = mask.globalAlpha
          timing.fillStyle = delay
          timing.fill(path)
        }
        if (width > 0 && stroke !== 'none' && opacity(stroke)) {
          ink.lineWidth = mask.lineWidth = width
          ink.strokeStyle = stroke
          ink.stroke(path)
          mask.strokeStyle = color
          mask.globalAlpha = opacity(stroke)
          mask.stroke(path)
          timing.globalAlpha = mask.globalAlpha
          timing.lineWidth = width
          timing.strokeStyle = delay
          timing.stroke(path)
        }
      }
    }
    const order = timing.getImageData(0, 0, stride, height).data
    const blank = texture.getImageData(0, 0, stride, height).data
    const ahead = texture.getImageData(margin + strip, 0, unmarked + margin, height).data
    ink.setTransform(1, 0, 0, 1, 0, 0)
    ink.globalCompositeOperation = 'multiply'
    ink.drawImage(texture.canvas, 0, 0)
    ink.globalCompositeOperation = 'source-over'
    const opening = ink.getImageData(0, 0, stride, height).data
    const layers = mask.getImageData(0, 0, stride, height).data
    const washes = keys.map((key) => wash(opening, layers, stride, key, start))
    const lineAt = new Uint8Array(stride * height)
    const paintAt = new Float32Array(stride * height)
    const load = new Uint8Array(stride * height)
    for (let i = 0; i < lineAt.length; i++) {
      const x = start + (i % stride),
        y = Math.floor(i / stride)
      const rough = grain(x / 45, y / 42),
        bristle = grain(x / 22, y / 4)
      const density = clamp((blank[4 * i] - opening[4 * i]) / 75)
      // Dark contours arrive first. Hatching, foliage and pale hills take
      // longer. The next hand tracks the same slopes with a broader brush.
      lineAt[i] = clamp(order[4 * i] + 25 - density * 30 + rough * 16 + bristle * 4, unmarked, 187)
    }
    for (let y = 0; y < height; y++)
      brush(y, start, start + stride, paintAt, load, layers, blank, opening, y * stride)
    return { blank, ahead, opening, layers, washes, lineAt, paintAt, load }
  }
  return draw
}
