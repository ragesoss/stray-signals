// One section of moving paper. A site keeps its own pigment recipe until
// it leaves the frame, including while another chord owns the brush.
import { Oil } from '../upstream/redsky/site/lib/oil/oil.js'
import { recipe } from '../upstream/redsky/site/lib/oil/palette.js'
import { clamp, noise, random } from '../upstream/redsky/site/lib/base/math.js'
import { brushAt, brushColors } from './wash.js'
import { strip, stride, margin, span, height } from './landscape.js'
import { dryingSpeed } from './studio.js'
import { divisions, gestures, maxDelay } from './strokes.js'

const width = span - strip
const opaque = new Uint32Array(Uint8Array.of(0, 0, 0, 255).buffer)[0]

const linear = Float64Array.from({ length: 256 }, (_, v) => (v / 255) ** 2.1)
const index = (x, y) => y * stride + (x % strip) + margin
// A site is coated before either its queue slot or paper column is reused.
const lag = (maxDelay + 1) * divisions
const bristles = noise(15383)

export function river(keys, film = new Oil(width, height), top = 0) {
  const rows = film.h
  if (top) {
    // Match the full sheet's tooth sequence in Red Sky's Film constructor.
    const tooth = random(513)
    for (let i = 0; i < top * width; i++) tooth()
    for (let i = 0; i < film.n; i++) film.tooth[i] = 0.83 + 0.34 * tooth()
  }
  const tiles = new Map()
  const accents = keys.map((key) => brushColors[key].map((color) => recipe(...color)))
  const incoming = Array.from({ length: lag }, () => [])
  const painted = new Uint8Array(film.n)
  const pigment = new Uint8Array(film.n)
  const sheen = new Uint8Array(film.n)
  const checked = new Float64Array(film.n)
  const startTime = film.time
  const nextMix = new Float64Array(8)
  const retired = new Float64Array(9)
  const strike = gestures(height, width, random(15383))
  const strokes = []
  let tick = 0,
    still = false
  let distance = 0,
    travel = 0,
    time = 0,
    first = true,
    well = 0,
    previous = 0,
    change = -Infinity
  function append({ tile, start }) {
    tiles.set(Math.floor(start / strip), tile)
  }
  function get(x) {
    return tiles.get(Math.floor(x / strip))
  }

  // Binding changes how much paint the next brush can lift, but leaves
  // its visible colour alone. Red Sky measures decay from the last mixture
  // change. Settle a site at contact time instead of scanning 268,800
  // sites on every fractional movement and every column crossing.
  function settle(site) {
    if (film.mobile[site] && film.time > checked[site])
      film.bindSite(site, film.time - checked[site])
    checked[site] = film.time
  }

  // Retire a column, including its dry layers. Count everything carried
  // off the left edge separately so the pigment balance remains testable.
  function uncover(x, y, tile) {
    const site = y * width + (x % width),
      p = index(x, y)
    if (film.mobile[site]) {
      if (!film.dry[site]) film.drySpots++
      film.setFilm(site)
    }
    if (film.dry[site]) {
      for (let j = 9 * site; j < 9 * site + 9; j++) {
        retired[j % 9] += film.setMass[j]
        film.setMass[j] = 0
      }
      film.drySpots--
    }
    film.height[site] = film.dry[site] = film.rate[site] = 0
    film.direction[site] = film.under[site] = 128
    film.lastSet[site] = film.lastMove[site] = -Infinity
    for (let c = 0; c < 3; c++) {
      const v = tile.opening[4 * p + c]
      film.color[4 * site + c] = v
      film.base[3 * site + c] = film.linear[3 * site + c] = linear[v]
    }
    film.color[4 * site + 3] = painted[site] = 0
    const due = (x - width + 1) * divisions + Math.round(tile.paintAt[p] * divisions)
    if (due <= 0) coat(site, tile, p, 1)
    else incoming[due % lag].push(site)
  }

  // A short overlap at the edge of two sections. Blend pigment volumes
  // before touching the film. RGB never fades between two finished frames.
  function coat(site, tile, p, share) {
    const j = 4 * p,
      wash = tile.washes[well]
    const mix = recipe(wash[j], wash[j + 1], wash[j + 2], film.mix)
    if (share < 1 && previous !== well) {
      const from = tile.washes[previous]
      recipe(from[j], from[j + 1], from[j + 2], nextMix)
      for (let i = 0; i < mix.length; i++) mix[i] = nextMix[i] * (1 - share) + mix[i] * share
    }
    film.dip(mix, 1.3)
    checked[site] = film.time
    const load = tile.load[p]
    film.contact(site, 128, 0.72, (load / 204) * 0.85 * film.tooth[site])
    film.lift()
    sheen[site] = load
    if (first) {
      film.setFilm(site)
      film.drySpots++
      film.lastSet[site] = film.time
      film.lastMove[site] = -Infinity
    }
    pigment[site] = share < 0.5 ? previous : well
    painted[site] = 1
  }

  function roll() {
    const x = width + distance,
      tile = get(x)
    distance++
    for (let y = 0; y < rows; y++) uncover(x, y, tile)
    if (distance % strip === 0) tiles.delete(distance / strip - 1)
  }

  function layWash() {
    const x = width + distance - 1
    const row = incoming[tick % lag]
    const fraction = clamp((tick / divisions - change) / 32)
    const share = fraction * fraction * (3 - 2 * fraction)
    for (const site of row) {
      const wx = x - ((x - (site % width) + width) % width)
      coat(site, get(wx), index(wx, Math.floor(site / width)), share)
    }
    row.length = 0
  }

  // One angled slice of a moving tuft. Pitch places the melody on the
  // paper. The returning dry brush grazes the recent stroke or the wash.
  function touch(s) {
    const u = s.pass / (s.length - 1)
    const y = s.y + (s.sign > 0 ? s.pass : s.length - 1 - s.pass) - top
    if (y < 0 || y >= rows) return
    const arch = Math.sin(Math.PI * u)
    const center = s.cx + s.dx * (u - 0.5) + arch * s.bow + Math.sin(s.phase + 10 * u) * 2
    const reach = Math.max(1, s.reach * (0.13 + 0.87 * Math.sqrt(arch)) * (1.03 - 0.23 * u))
    const left = Math.max(distance, Math.ceil(center - reach))
    const right = Math.min(distance + width, Math.floor(center + reach) + 1)
    let remaining = 0,
      last
    const pressure = (0.44 + 0.36 * s.amount) * (0.32 + 0.68 * arch)
    const skip = s.melody ? 1 : 2 + Math.floor(5 * (0.5 + 0.5 * Math.sin(s.pass * 43.7)))
    for (let j = 0; j < skip; j++) {
      for (let col = j; col < right - left; col += skip) {
        const x = s.direction > 0 ? left + col : right - 1 - col
        const site = y * width + (x % width)
        if (!painted[site]) continue
        const across = (x - center) / reach
        const hair = bristles(s.phase * 18 + across * 13, u * 2)
        const edge = clamp((1 - across * across) * (0.75 + 0.55 * hair))
        const weight = edge * (0.32 + 0.68 * arch)
        if (!s.melody) {
          settle(site)
          if (film.mobile[site] || film.loaded) {
            if (film.contact(site, 128, pressure * edge, film.loaded * 0.44, skip))
              sheen[site] = 200 * weight
          }
          continue
        }
        const tile = get(x),
          k = index(x, y)
        // Catch the hatching and treetops. Ease off on bare paper and
        // in the sky, where a dark stripe would obscure the silhouette.
        const depth = clamp((tile.blank[4 * k] - tile.opening[4 * k] - 9) / 94)
        const layer = brushAt(tile.layers, k)
        if (!depth && !layer) continue
        const load = ((layer ? 0.014 : 0) + 0.25 * depth) * s.amount * weight
        const color = accents[still ? well : pigment[site]][layer]
        if (!remaining || last !== color) {
          film.dip(color, 5)
          last = color
          remaining = 7
        }
        settle(site)
        if (film.contact(site, 128, 0.82 * weight, load)) sheen[site] = 245 * weight
        remaining--
      }
      film.lift()
    }
  }

  function step(s) {
    touch(s)
    s.pass++
    const u = s.pass / s.length
    s.next = s.onset + s.duration * (u + 0.04 * Math.sin(2 * Math.PI * u))
    return s.pass === s.length
  }

  function finish(s) {
    while (s.pass < s.length) {
      touch(s)
      s.pass++
    }
  }

  function hold(stationary) {
    if (stationary && !still) {
      for (const stroke of strokes) finish(stroke)
      strokes.length = 0
    }
    still = stationary
  }

  function advance({ t, x, pulses = [], stationary = false }) {
    if (first) {
      well = previous = pulses.find((p) => p.name === 'well' && p.x === 0)?.id ?? 0
      for (let wx = 0; wx < width; wx++) {
        const tile = get(wx)
        for (let y = 0; y < rows; y++) uncover(wx, y, tile)
      }
      first = false
    }
    // Merge bristle contact, column recycling and overlapping musical
    // strokes on the same timeline. A skipped frame skips no paint.
    function go(at, dx) {
      const period = dx > travel ? (at - time) / (dx - travel) : 0
      const until = Math.floor(dx * divisions)
      while (tick < until || strokes.length) {
        const crossing = tick < until ? time + ((tick + 1) / divisions - travel) * period : Infinity
        let first = 0
        for (let i = 1; i < strokes.length; i++)
          if (strokes[i].next < strokes[first].next) first = i
        const stroke = strokes[first]
        if (stroke && stroke.next <= at && stroke.next < crossing) {
          film.time = startTime + stroke.next * dryingSpeed
          if (step(stroke)) strokes.splice(first, 1)
        } else if (tick < until) {
          film.time = startTime + crossing * dryingSpeed
          tick++
          if (tick % divisions === 0) roll()
          layWash()
        } else break
      }
      film.time = startTime + at * dryingSpeed
      time = at
      travel = dx
    }
    // A combined worker frame can contain both moving and held passages.
    if (!pulses.some((p) => p.name === 'speed')) hold(stationary)
    for (const p of pulses) {
      go(p.t, p.x)
      if (p.name === 'speed') hold(p.stationary ?? stationary)
      else if (p.name === 'well' && p.id !== well) {
        previous = well
        well = p.id
        change = tick / divisions
      } else if (p.name === 'melody' || p.name === 'bass') {
        const s = strike(p, distance)
        if (still) finish(s)
        else strokes.push(s)
      }
    }
    go(t, x)
  }
  const colors = new Uint32Array(film.color.buffer)
  function show(data, original) {
    const pitch = data.length / (4 * rows)
    const out = new Uint32Array(data.buffer, data.byteOffset, data.length / 4)
    if (!original) {
      // The wet film wraps once per scanline. Oil stores thickness in
      // the alpha byte, while the paper on display is always opaque.
      const offset = distance % width
      for (let y = 0; y < rows; y++) {
        const row = y * width
        let j = y * pitch
        for (let i = row + offset; i < row + width; i++) out[j++] = colors[i] | opaque
        for (let i = row; i < row + offset; i++) out[j++] = colors[i] | opaque
      }
    }
    // The crest of a wet stroke briefly catches the light. Only actual
    // Red Sky transfers have a lastMove. Leave the pigment itself alone.
    if (!original && !still) {
      const life = 0.21 * dryingSpeed
      for (let y = 0; y < rows; y++) {
        let col = width - (distance % width)
        for (let i = y * width; i < (y + 1) * width; i++, col++) {
          if (col === width) col = 0
          const age = film.time - film.lastMove[i]
          if (age >= life) continue
          const crest = 1 - age / life
          const glint = crest * crest * (sheen[i] / 204) * (0.2 + (film.tooth[i] - 1) * 0.64)
          const j = 4 * (y * pitch + col)
          for (let c = 0; c < 3; c++) data[j + c] += (255 - data[j + c]) * glint
        }
      }
    }
    // Copy whole pixels except at the short, advancing edge of the ink.
    // The final tile already includes a margin of unmarked paper.
    for (let sx = original ? 0 : width; sx < span; ) {
      const x = distance + sx
      const tile = get(x)
      if (!tile) {
        // The next drawing is still being made. Its bare paper is
        // already in the preceding strip, including the display margin.
        const paper = new Uint32Array(get(x - strip).ahead.buffer)
        const cols = paper.length / rows
        for (let y = 0; y < rows; y++)
          out.set(paper.subarray(y * cols, y * cols + pitch - sx), y * pitch + sx)
        break
      }
      const { blank, opening, lineAt } = tile
      const paper = new Uint32Array(blank.buffer)
      const ink = new Uint32Array(opening.buffer)
      const end = sx + strip - (x % strip)
      const stop = end >= span ? pitch : end
      for (let y = 0; y < rows; y++) {
        let p = index(x, y)
        for (let col = sx, j = y * pitch + sx; col < stop; col++, j++, p++) {
          const age = span - col - lineAt[p]
          if (age <= 0) out[j] = paper[p] | opaque
          else if (age >= 18) out[j] = ink[p] | opaque
          else {
            const blend = age / 18
            for (let c = 0; c < 3; c++) {
              const k = 4 * p + c
              data[4 * j + c] = blank[k] + (opening[k] - blank[k]) * blend
            }
            data[4 * j + 3] = 255
          }
        }
      }
      sx = end
    }
  }
  return {
    append,
    advance,
    show,
    get film() {
      // An inspection or pigment audit needs the entire film up to date.
      for (let i = 0; i < film.n; i++) settle(i)
      return film
    },
    retired,
    get distance() {
      return distance
    },
  }
}

export function movingPaint(ctx, { top = 0 } = {}) {
  let studio, take, film
  const pixels = ctx.createImageData(ctx.canvas.width, ctx.canvas.height)
  function render(frame, details) {
    if (frame.take !== take) return
    studio.advance(frame)
    studio.show(pixels.data, frame.original)
    ctx.putImageData(pixels, 0, 0)
    details.dataset = {
      at: String(studio.distance),
      take: String(frame.take),
      scrollInk: String(frame.ink ?? ''),
      scrollLoading: '',
    }
  }
  render.prepare = (data) => {
    if (data.keys) {
      take = data.take
      if (film) {
        film.clear()
        film.time = 0
      } else film = new Oil(width, ctx.canvas.height)
      studio = river(data.keys, film, top)
    } else studio.append(data)
  }
  return render
}
