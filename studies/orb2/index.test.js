import { test } from 'node:test'
import assert from 'node:assert/strict'
import { current, studies, waves } from './index.js'

const note = (name = 'melody', pitch = 0, t = 0) => ({ name, pitch, t, amount: 1 })
const frame = (t, pulses = [], drift = 1) => ({ t, pulses, resetAt: 0, values: { drift } })
const field = (t, pulse = note(), drift) => waves()(frame(t, [pulse], drift)).mesh
// The seven samples at each knot are displacement, travel, opacity and premultiplied RGB.
const knot = (mesh, x, y) => {
  const i = ((y / 16) * 65 + x / 16) * 7
  return mesh.slice(i, i + 7)
}

test('Orb2 uses clockwise flow from north, including the x times y term', () => {
  assert.ok(Math.abs(current(0, 0)[0]) < 1e-12)
  assert.equal(current(0, 0)[1], 0.6)
  const [x, y] = current(400, 123)
  assert.ok(Math.abs(x - 0.4363846913) < 1e-9)
  assert.ok(Math.abs(y - 0.9020629377) < 1e-9)
})

test('A crest reaches the next seam later. Pitch moves the source clockwise and out by octave', () => {
  const early = field(0.1)
  assert.ok(knot(early, 512, 304)[3] > 10)
  assert.equal(knot(early, 512, 496)[3], 0)
  const late = field(0.57)
  assert.ok(knot(late, 512, 496)[3] > 10)
  assert.equal(knot(late, 512, 800)[3], 0)
  assert.ok(knot(field(0.1, note('melody', 300)), 736, 512)[3] > 10)
  const octave = field(0.1, note('melody', 1200))
  assert.equal(knot(octave, 512, 304)[3], 0)
  assert.ok(knot(octave, 512, 240)[3] > 10)
  assert.notDeepEqual(knot(early, 512, 304), knot(field(0.1, note('melody', 25)), 512, 304))
})

test('The five voices turn, dye and advance grains independently. Reduced motion only dyes them', () => {
  const names = ['bass', 'melody', 'chord', 'pluck', 'drum']
  const samples = names.map((name) => knot(field(0.28, note(name)), 560, 304))
  assert.equal(new Set(samples.map((k) => k[0])).size, 5)
  assert.equal(new Set(samples.map((k) => Math.round(k[4] / k[3]))).size, 5)
  assert.ok(samples.every((k) => k[2] !== 0))
  const soft = knot(field(0.28, { ...note(), amount: 0.3 }), 560, 304)
  assert.ok(soft[3] < samples[1][3])
  const fixed = waves(true)(
    frame(
      0.3,
      names.map((name) => note(name)),
    ),
  ).mesh
  assert.ok(fixed.every((v, i) => i % 7 >= 3 || v === 0))
  assert.ok(knot(fixed, 512, 304)[3] > 20)
})

test('Attack time survives batching, changing Drift, resets and backwards seeks', () => {
  const draw = waves()
  const events = [note(), { name: 'drum', t: 0.13, amount: 0.8 }, note('bass', -500, 0.3)]
  const once = waves()(frame(0.6, events)).mesh
  for (const e of events) draw(frame(e.t, [e]))
  assert.deepEqual(draw(frame(0.6)).mesh, once)
  assert.deepEqual(draw(frame(0.6, [], 0)).mesh, once)
  assert.deepEqual(draw(frame(1, [], 0)).mesh, waves()(frame(0.8, events)).mesh)
  assert.deepEqual(draw(frame(0.6, events)).mesh, once)
  assert.deepEqual(draw({ ...frame(0.6, events), reset: true }).mesh, once)
  assert.deepEqual(field(0.6, note(), 0), field(0.3))
  assert.ok(
    draw(
      frame(7, [
        { name: 'clock', beats: 1 },
        { ...note(), amount: 0 },
      ]),
    ).resting,
  )
  assert.ok(field(2).every((x) => x === 0))
  assert.ok(knot(field(2, { ...note(), duration: 3 }), 512, 304)[3] > 20)
})

test('The raster has fine ink and untouched pearl, changes locally and returns exactly', () => {
  let pixels,
    strokes = 0
  const c = {
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    putImageData({ data }) {
      pixels = data
    },
    beginPath() {},
    moveTo() {},
    rect() {},
    fill() {},
    save() {},
    restore() {},
    arc(x, y, r) {
      assert.deepEqual([x, y, r], [512, 512, 400])
    },
    stroke() {
      strokes++
      assert.equal(this.lineWidth, 15)
      assert.equal(this.strokeStyle, '#33332d')
    },
  }
  const paint = studies[0].paint(c)
  paint(frame(0))
  const opening = pixels.slice()
  let pearl = 0,
    ink = 0
  for (let y = 256; y < 768; y += 4)
    for (let x = 256; x < 768; x += 4) {
      const i = 4 * (1024 * y + x)
      assert.equal(pixels[i + 3], 255)
      if (pixels[i] === 237 && pixels[i + 1] === 234 && pixels[i + 2] === 229) pearl++
      else ink++
    }
  assert.ok(pearl > 500 && ink > 12000)
  paint(frame(0.2, [note()]))
  assert.ok(pixels.some((v, i) => opening[i] !== v))
  assert.deepEqual(pixels.subarray(512 * 4096), opening.subarray(512 * 4096))
  paint(frame(3))
  assert.deepEqual(pixels, opening)
  paint(frame(4))
  assert.equal(strokes, 3)
})
