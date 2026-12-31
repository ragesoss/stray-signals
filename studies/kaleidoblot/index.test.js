import assert from 'node:assert/strict'
import { studies, kaleidoblotScore, mirrorsFor } from './index.js'

const [study] = studies
const width = 192,
  height = 144

// Check the actual pole and magnification, independently of the motion
// inside each wedge. Include p1 and p4 with their different native scales.
const variation = Array.from({ length: 4 }, () => ({
  weight: 0.75,
  x: 0.3,
  y: -0.4,
  reach: 0.8,
  pitch: 0.5,
  tilt: 0.32,
  curl: 0.8,
}))
const layers = study.patterns.map((_, i) => ({ id: i + 1, weight: 1 / 6 }))
for (const pattern of [...study.patterns, null]) {
  function mirrors(values) {
    const state = kaleidoblotScore()({
      t: 0,
      reset: true,
      pulses: [],
      variation,
      values: { pattern, ...values },
    })
    if (!pattern) state.layers = layers
    return mirrorsFor(state, width, height)
  }
  const { shape, inks } = mirrors()
  assert.equal(shape.dx, 0)
  assert.equal(shape.dy, 0)
  assert.notEqual(shape.scale, 1.2 / height)
  for (const movingCenter of [false, true]) {
    for (const zoom of [false, true]) {
      const result = mirrors({ movingCenter, zoom })
      assert.deepEqual(result.shape, {
        ...shape,
        dx: movingCenter ? 0.75 * 0.42 * 0.3 : 0,
        dy: movingCenter ? 0.75 * 0.36 * -0.4 : 0,
        scale: zoom ? shape.scale : 1.2 / height,
      })
      assert.deepEqual(
        result.inks.map((i) => i.ink),
        inks.map((i) => i.ink),
      )
    }
  }
}

function canvas(reduced = false) {
  let pixels
  const paint = study.paint(
    {
      canvas: { width, height },
      createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      putImageData: (image) => {
        pixels = Buffer.from(image.data)
      },
    },
    reduced,
  )
  return (t, pattern, pulses = [], drift = 1, reset = false) => {
    const name = paint({ t, reset, resetAt: 0, pulses, values: { pattern, drift } })
    return { name, pixels }
  }
}

const frame = canvas(),
  quiet = canvas(true)
const pulse = (name, t = 0, pitch = 800) => ({ name, t, pitch, amount: 0.9 })
for (const pattern of study.patterns) {
  const first = frame(0, pattern, [], 1, true)
  assert.equal(first.name, pattern)
  assert.ok(study.patternPlacards[pattern].source.includes(pattern + '.glsl'))
  assert.ok(first.pixels.every((v, i) => i % 4 !== 3 || v === 255))
  assert.notDeepEqual(first, frame(2, pattern))
  assert.deepEqual(first, frame(4, pattern, [], 0, true))
  assert.notDeepEqual(first, frame(5.15, pattern, [pulse('bass', 4)], 0))
  assert.deepEqual(first, frame(10, pattern, [], 0))
  assert.deepEqual(first, quiet(0, pattern, [], 1, true))
  assert.notDeepEqual(first, quiet(0.3, pattern, [pulse('pluck')]))
  assert.deepEqual(first, quiet(8, pattern))
}

const baseline = frame(0, 'p3', [], 0, true)
const voices = ['bass', 'melody', 'chord', 'pluck', 'drum']
const prints = voices.map((name) => frame(0.4, 'p3', [pulse(name)], 0, true))
for (const print of prints) {
  assert.notDeepEqual(print, baseline)
  assert.equal(prints.filter((p) => p.pixels.equals(print.pixels)).length, 1)
}
assert.notDeepEqual(prints[1], frame(0.4, 'p3', [pulse('melody', 0, 100)], 0, true))
const changed = frame(8, 'p3', [pulse('chord')], 0, true)
assert.notDeepEqual(changed, baseline)
assert.deepEqual(changed, frame(18, 'p3', [], 0))

const phrase = voices.map((name, i) => pulse(name, i * 0.2))
const together = frame(1, 'p2', phrase, 1, true)
frame(0, 'p2', [], 1, true)
for (const p of phrase) frame(p.t, 'p2', [p])
assert.deepEqual(together, frame(1, 'p2'))
assert.deepEqual(together, frame(1, 'p2', [], 0))
const suspended = frame(8, 'p2', [], 0)
assert.deepEqual(suspended, frame(10, 'p2'))
assert.notDeepEqual(suspended, frame(11, 'p2'))
const pair = (mix) => ({ from: 'p3', to: 'p2', mix })
assert.deepEqual(frame(0, pair(0), [], 1, true), baseline)
assert.deepEqual(frame(0, pair(1)), frame(0, 'p2', [], 1, true))
assert.equal(frame(0, undefined, [], 1, true).name, 'p3')
assert.equal(frame(30).name, 'p3')
assert.equal(frame(30, undefined, [pulse('chord', 30)]).name, 'p3')
assert.equal(frame(35).name, 'p2')
const ticks = [0, 0.5].map((t) => ({ name: 'clock', t, beats: 1 }))
assert.notDeepEqual(frame(2, 'p3', ticks, 1, true), frame(2, 'p3', [], 1, true))
console.log(
  'Kaleidoblot · six patterns, five voices, cycle, rest, timing and reduced motion passed',
)

// A halfway mirror is shared across the whole sheet, including the
// corners. Swapping the two inks cannot change its shape or its colour.
for (const [i, from] of study.patterns.entries()) {
  for (const to of study.patterns.slice(i + 1)) {
    const draw = (a, b, mix) => frame(0, { from: a, to: b, mix }, [], 0, true).pixels
    const middle = draw(from, to, 0.5)
    assert.ok(middle.equals(draw(to, from, 0.5)), from + ' and ' + to)
    assert.ok(middle.every((v, k) => k % 4 !== 3 || v === 255))
    assert.ok(!middle.equals(draw(from, to, 0.495)))
    const a = draw(from, to, 0),
      b = draw(from, to, 1)
    // Folding mixed ink changes where it lands, even between p2 and p6
    // which have identical orders. A plain dissolve cannot do that.
    assert.ok(middle.some((v, k) => Math.abs(v - (a[k] + b[k]) / 2) > 15))
  }
}
