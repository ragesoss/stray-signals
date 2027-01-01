// One section of moving paper. A site keeps its own pigment recipe until
// it leaves the frame, including while another chord owns the brush.
import { Oil } from '../upstream/redsky/site/lib/oil/oil.js'
import { recipe } from '../upstream/redsky/site/lib/oil/palette.js'
import { clamp, random } from '../upstream/redsky/site/lib/base/math.js'
import { brushAt, brushColors } from './wash.js'
import { strip, stride, margin, span, height } from './landscape.js'
import { dryingSpeed } from './studio.js'

const width = span - strip

const linear = Float64Array.from({ length: 256 }, (_, v) => (v / 255) ** 2.1)
const index = (x, y) => y * stride + (x % strip) + margin
const pitchClass = (p) => ((Math.round(p / 100) % 12) + 12) % 12
// The longest delay in landscape.js is 156 columns. A pending site is
// coated before its slot on either the scheduling wheel or paper is reused.
const lag = 160

export function river(keys, film = new Oil(width, height)) {
  const tiles = new Map()
  const accents = keys.map((key) => brushColors[key].map((color) => recipe(...color)))
  const incoming = Array.from({ length: lag }, () => [])
  const painted = new Uint8Array(film.n)
  const pigment = new Uint8Array(film.n)
  const nextMix = new Float64Array(8)
  const retired = new Float64Array(9)
  const rng = random(15383)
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

  // Retire a column, including its dry layers. Count everything carried
  // off the left edge separately so the pigment balance remains testable.
  function uncover(x, y, tile) {
    const site = y * width + (x % width),
      p = index(x, y)
    if (film.mobile[site]) film.setFilm(site)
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
    const due = x - width + 1 + tile.paintAt[p]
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
    film.contact(site, 128, 0.72, 0.85 * film.tooth[site])
    film.lift()
    if (first) {
      film.setFilm(site)
      film.drySpots++
      film.lastSet[site] = film.time
    }
    pigment[site] = share < 0.5 ? previous : well
    painted[site] = 1
  }

  function roll() {
    const x = width + distance,
      tile = get(x)
    distance++
    for (let y = 0; y < height; y++) uncover(x, y, tile)
    const row = incoming[distance % lag]
    const fraction = clamp((distance - change) / 32)
    const share = fraction * fraction * (3 - 2 * fraction)
    for (const site of row) {
      const wx = x - ((x - (site % width) + width) % width)
      coat(site, get(wx), index(wx, Math.floor(site / width)), share)
    }
    row.length = 0
    if (distance % strip === 0) tiles.delete(distance / strip - 1)
  }

  function mark(p, stationary) {
    const strength = clamp(p.amount ?? 1)
    const note = Number.isFinite(p.pitch) ? pitchClass(p.pitch) : Math.floor(rng() * 12)
    const center = ((note + 0.5) * (width - 70)) / 12 + distance
    const reach = 34 + 38 * strength
    const start = Math.max(distance, Math.floor(center - reach))
    const end = Math.min(distance + width, Math.ceil(center + reach))
    for (let y = 0; y < height; y++) {
      let left = 0,
        last
      for (let x = start; x < end; x++) {
        const site = y * width + (x % width)
        if (!painted[site]) continue
        const tile = get(x),
          k = index(x, y)
        const depth = clamp((tile.blank[4 * k] - tile.opening[4 * k] - 15) / 90)
        if (!depth) continue
        const color = accents[stationary ? well : pigment[site]][brushAt(tile.layers, k)]
        if (!left || last !== color) {
          film.dip(color, 5)
          last = color
          left = 7
        }
        film.contact(
          site,
          128,
          0.82,
          0.19 * strength * depth * clamp(1 - Math.abs(x - center) / reach),
        )
        left--
      }
      film.lift()
    }
  }

  function sweep(p) {
    const forward = pitchClass(p.pitch ?? 0) < 6
    const pressure = 0.36 + 0.27 * clamp(p.amount ?? 1)
    for (let y = 0; y < height; y++) {
      if (rng() < 0.14) continue
      const skip = 1 + Math.floor((0.3 + rng()) * (4 + (15 * y) / height))
      for (let j = 0; j < skip; j++) {
        for (let x = j; x < width; x += skip) {
          const site = y * width + ((distance + (forward ? x : width - 1 - x)) % width)
          if (painted[site] && (film.mobile[site] || film.loaded))
            film.contact(site, 128, pressure, film.loaded * 0.48, skip)
        }
        film.lift()
      }
    }
  }

  function advance({ t, x, pulses = [], stationary = false }) {
    if (first) {
      well = previous = pulses.find((p) => p.name === 'well' && p.x === 0)?.id ?? 0
      for (let wx = 0; wx < width; wx++) {
        const tile = get(wx)
        for (let y = 0; y < height; y++) uncover(wx, y, tile)
      }
      first = false
    }
    // Interpolate crossing times, including fractional advances. A whole
    // batch of columns then dries just as it would in single-pixel frames.
    function go(at, dx) {
      const period = dx > travel ? (at - time) / (dx - travel) : 0
      let last = time
      while (distance + 1 <= dx) {
        const contact = time + (distance + 1 - travel) * period
        if (contact > last) film.rest((contact - last) * dryingSpeed)
        roll()
        last = contact
      }
      if (at > last) film.rest((at - last) * dryingSpeed)
      time = at
      travel = dx
    }
    for (const p of pulses) {
      go(p.t, p.x)
      if (p.name === 'well' && p.id !== well) {
        previous = well
        well = p.id
        change = distance
      } else if (p.name === 'melody') mark(p, stationary)
      else if (p.name === 'bass') sweep(p)
    }
    go(t, x)
  }
  function show(data, original) {
    for (let sx = 0; sx < span; sx++) {
      const x = distance + sx,
        tile = get(x)
      const { blank, opening, lineAt } = tile
      let p = index(x, 0),
        site = x % width
      for (let j = 4 * sx; j < data.length; j += 4 * span, p += stride, site += width) {
        if (!original && sx < width) {
          for (let c = 0; c < 3; c++) data[j + c] = film.color[4 * site + c]
        } else {
          const blend = clamp((span - sx - lineAt[p]) / 18)
          for (let c = 0; c < 3; c++)
            data[j + c] = blank[4 * p + c] + (opening[4 * p + c] - blank[4 * p + c]) * blend
        }
        data[j + 3] = 255
      }
    }
  }
  return {
    append,
    advance,
    show,
    film,
    retired,
    get distance() {
      return distance
    },
  }
}

export function movingPaint(ctx) {
  let studio, take
  const pixels = ctx.createImageData(span, height)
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
      studio?.film.clear()
      if (studio) studio.film.time = 0
      studio = river(data.keys, studio?.film)
    } else studio.append(data)
  }
  return render
}
