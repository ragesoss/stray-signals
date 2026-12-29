import test from 'node:test'
import assert from 'node:assert/strict'
import { city, substrate } from './substrate.js'
import { sea, lagoon } from './lagoon.js'
import { combinePictures } from './surface.js'

const frame = (t, pulses = [], reset = false) => ({ t, pulses, reset })
const hit = (name, t = 0, pitch = 0) => ({ name, amount: 1, t, pitch })
const tick = (t) => ({ name: 'clock', beats: 0.25, t })

function burst(i) {
  const t = i * 0.24
  const parts = ['bass', 'melody', 'chord', 'drum', 'pluck']
  return [tick(t), hit(parts[i % parts.length], t, (i * 500) % 1200)]
}

test('Lagoon transports a disturbance across one crest before it reaches another', () => {
  const wave = sea()
  const still = wave(frame(0))
  const early = wave(frame(0.09, [hit('bass')]))
  const late = wave(frame(0.53))
  const row = 3
  function trough(scene) {
    const lift = scene.bands[row].edge.map((y, i) => still.bands[row].edge[i] - y)
    return lift.indexOf(Math.max(...lift))
  }
  assert.ok(trough(late) > trough(early) + 20)
  assert.deepEqual(early.bands[row + 1], still.bands[row + 1])
  assert.notDeepEqual(late.bands[row + 1], still.bands[row + 1])
  assert.deepEqual(wave(frame(4)), still)
})

test('Lagoon carries the foam between frames, keeps its layers ordered and resets', () => {
  const wave = sea()
  const still = wave(frame(0))
  const hits = ['drum', 'melody', 'pluck', 'bass', 'chord'].map((n) => hit(n))
  const first = wave(frame(0.24, hits))
  assert.equal(first.bands[3].spray.length, 3)
  const next = wave(frame(0.5, [tick(0.25), tick(0.375), tick(0.5)]))
  assert.equal(next.beat, 0.5)
  assert.equal(next.bands[3].spray[0].age, 0.5)
  for (let i = 1; i < next.bands.length; i++)
    assert.ok(next.bands[i].edge.every((v, j) => v > next.bands[i - 1].edge[j]))
  assert.deepEqual(wave(frame(0, [], true)), still)
  const fixed = sea(true)(frame(0.3, [...hits, tick(0), tick(0.125)]))
  assert.ok(fixed.bands[3].light > 0)
  assert.deepEqual(fixed.bands[3].edge, still.bands[3].edge)
  assert.deepEqual(fixed.bands[3].spray, [])
})

function note(i, rate = 2) {
  return { ...hit('melody', i / rate, (i * 500) % 1200), amount: [1, 0.6, 0.8, 0.6][i % 4] }
}

test('Substrate draws one line per simultaneous strike and none on clock ticks or rests', () => {
  const draw = city()
  assert.deepEqual(draw(frame(0, [tick(0)])), [])
  const first = structuredClone(draw(frame(0, [hit('bass')]))[0])
  const pair = [hit('melody'), hit('melody', 0, 700)]
  const paths = draw(frame(0, pair))
  assert.equal(paths.length, 3)
  assert.deepEqual(paths[0], first)
  assert.notDeepEqual(paths[1], paths[2])
  assert.equal(paths[1].parent, first.id)
  assert.ok(paths[0].back > 0 && paths[1].back === 0)
  const rest = structuredClone(paths)
  assert.deepEqual(draw(frame(2, [tick(1), { ...note(4), amount: 0 }])), rest)
  assert.deepEqual(draw(frame(40)), [])
  assert.deepEqual(draw(frame(0, [hit('bass')], true)), [first])
})

test('only a strong strike can pass through a seven-second-old seam', () => {
  const opening = Array.from({ length: 6 }, (_, i) => hit('melody', 0, i * 500))
  const length = (t, amount) =>
    city()(frame(t, [...opening, { ...hit('melody', t), amount }])).at(-1).length
  assert.ok(length(7, 1) > length(6.99, 1))
  assert.equal(length(7, 0.8), length(6.99, 0.8))
})

test('Substrate melody colours repeat by octave and pitch leans only pitched melody branches', () => {
  const draw = city()
  const paths = draw(
    frame(0, [
      hit('chord'),
      hit('melody', 0, 100),
      hit('melody', 0, 1300),
      hit('melody', 0, 500),
      hit('drum'),
      hit('pluck'),
    ]),
  )
  assert.equal(paths[1].colour, paths[2].colour)
  assert.notEqual(paths[1].colour, paths[3].colour)
  for (const path of paths.slice(1)) {
    const parent = paths.find((l) => l.id === path.parent)
    const tilt = Math.abs(Math.cos(path.angle - parent.angle))
    if (path.kind === 'melody') assert.ok(tilt > 0.01 && tilt < 0.22)
    else assert.ok(tilt < 1e-7)
  }
})

test('Substrate preserves rapid runs by age and still has room five minutes in', () => {
  const draw = city()
  const coverage = (lines) => lines.reduce((sum, l) => sum + l.length, 0)
  let first, paths
  const lengths = [0, 0],
    weights = [0, 0]
  for (let i = 0; i < 900; i++) {
    const p = note(i, 3)
    paths = draw(frame(p.t, [p]))
    assert.equal(paths.length, Math.min(120, i + 1))
    assert.equal(paths.at(-1).id, i + 1)
    if (i === 179) first = coverage(paths)
    if (i % 4 < 2) {
      lengths[i % 4] += paths.at(-1).length
      weights[i % 4] += paths.at(-1).weight
    }
  }
  const last = coverage(paths)
  assert.ok(last > 0.75 * first && last < 1.25 * first)
  assert.ok(lengths[0] > 2 * lengths[1] && weights[0] > 1.5 * weights[1])
  const fast = Array.from({ length: 240 }, (_, i) => ({
    ...note(i),
    t: 300 + Math.floor(i / 2) / 3,
  }))
  paths = draw(frame(fast.at(-1).t, fast))
  assert.equal(paths.length, 240)
  assert.equal(paths.at(-1).id, 1140)
  assert.ok(coverage(paths) > last)
})

function sheet(reduced = false) {
  let pixels
  const draw = substrate(
    {
      createImageData(w, h) {
        return { data: new Uint8ClampedArray(w * h * 4) }
      },
      putImageData(image) {
        pixels = new Uint8Array(image.data.buffer)
      },
    },
    reduced,
  )
  return (picture) => {
    draw(picture)
    return pixels
  }
}

test('Substrate pigment and collision history survive missed paints and resets', () => {
  const live = sheet(),
    batched = sheet()
  let pending, pixels
  for (let i = 0; i < 38; i++) {
    const f = frame(i * 0.24, burst(i), i === 0)
    pixels = live(f)
    pending = combinePictures(pending, f)
  }
  assert.ok(Buffer.from(pixels).equals(batched(pending)))
})

test('Substrate draws 95% in 130 ms and gives reduced motion the finished seam immediately', () => {
  const draw = sheet(),
    fixed = sheet(true)
  const start = { ...frame(0, [hit('melody')], true), values: { pigment: 0 } }
  const paper = draw(frame(0))[0]
  const extent = (pixels) => {
    let min = Infinity,
      max = 0
    for (let i = 0; i < pixels.length; i += 4)
      if (pixels[i] !== paper) {
        const x = (i / 4) % 1280
        min = Math.min(min, x)
        max = Math.max(max, x)
      }
    return max - min
  }
  const initial = extent(draw(start)),
    early = extent(draw(frame(0.13)))
  const rest = Buffer.from(draw(frame(1))),
    full = extent(rest)
  assert.ok(initial > 0 && initial < early)
  assert.ok(early > 0.93 * full && early < 0.98 * full)
  assert.ok(rest.equals(fixed(start)))
  const wet = Buffer.from(fixed(frame(0, [hit('melody')], true)))
  assert.ok(!rest.equals(wet))
  assert.ok(wet.equals(fixed(frame(2))))
})

test('Substrate still concentrates pixel changes on the attack after a minute', () => {
  const draw = sheet()
  const lead = Array.from({ length: 120 }, (_, i) => note(i))
  const before = draw({ ...frame(60 - 1 / 60, lead, true), resetAt: 0 }).slice()
  const sums = [0, 0],
    frames = [0, 0]
  for (let n = 0; n < 240; n++) {
    const t = 60 + n / 60,
      phase = n % 30,
      index = phase / 60 < 0.13 ? 0 : 1
    const pixels = draw(frame(t, phase === 0 ? [note(2 * t)] : []))
    // Sample a rotating channel and column, avoiding multiples of the
    // four RGBA bytes per cell and the 1280-pixel row width.
    for (let i = 0; i < pixels.length; i += 97) {
      sums[index] += Math.abs(pixels[i] - before[i])
      before[i] = pixels[i]
    }
    frames[index]++
  }
  assert.ok(sums[0] / frames[0] > (5 * sums[1]) / frames[1])
})

test('both renderers restore their exact opening pixels on Stop', () => {
  for (const paint of [substrate, lagoon]) {
    let pixels
    const draw = paint({
      createImageData(w, h) {
        return { data: new Uint8ClampedArray(w * h * 4) }
      },
      putImageData(image) {
        pixels = Buffer.from(image.data)
      },
    })
    draw(frame(0, [], true))
    const before = pixels
    draw(frame(0.42, [hit('bass'), hit('melody')]))
    assert.ok(!before.equals(pixels))
    draw(frame(0, [], true))
    assert.ok(before.equals(pixels))
  }
})
