import assert from 'node:assert/strict'
import { studies, kaleidoblotScore, mirrorsFor, renderKaleidoblot } from './index.js'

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

// Without music, swapping the two inks at halfway preserves the whole sheet.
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

// Freeze the ink. A different route must be visible even when the
// pitches themselves aren't bending the ink and both votes are equal.
const G = [700, 1100, 200],
  D = [200, 600, 900]
const out = { chords: { p3: G, p2: D }, to: 'p2', mix: 0.5 }
const back = { chords: { p2: D, p3: G }, to: 'p3', mix: 0.5 }
const still = (pattern, mix) => frame(0, { ...pattern, mix }, [], 0, true).pixels
assert.ok(!still(out, 0.5).equals(still(back, 0.5)))
for (const mix of [0, 1]) assert.ok(still(out, mix).equals(still(back, 1 - mix)))
const snapshot = (pattern, pulses = [], t = 0, reduced = false) =>
  kaleidoblotScore(reduced)({ t, reset: true, resetAt: 0, values: { pattern }, pulses })
const geometry = (state) => mirrorsFor(state, width, height).shape
const gToD = snapshot(out)
const dToG = snapshot(back)
// p3 and p2 have eight spokes in common. The centre square must
// agree with its quarter-turn even as the rim winds around the pole.
const draw = renderKaleidoblot(width, height)
const pixels = new Uint32Array(width * height)
const margin = (width - height) / 2
for (const pattern of [out, back]) {
  for (const mix of [0.15, 0.36, 0.5, 0.84]) {
    draw(snapshot({ ...pattern, mix }), pixels, false)
    for (let y = 0; y < height; y++)
      for (let x = 0; x < height; x++)
        assert.equal(pixels[y * width + margin + x], pixels[x * width + margin + height - 1 - y])
  }
}
// A fractional mirror order and an off-axis circle can give a solo
// print a very different address. Check the limit as the other ink leaves.
for (const [i, from] of study.patterns.entries()) {
  const to = study.patterns[(i + 1) % study.patterns.length]
  draw({ ...snapshot(from), variation }, pixels, false)
  const solo = new Uint8Array(pixels.buffer).slice()
  draw({ ...snapshot({ from, to, mix: 1e-8 }), variation }, pixels, false)
  const difference = new Uint8Array(pixels.buffer).reduce((s, v, k) => s + Math.abs(v - solo[k]), 0)
  assert.ok(difference / solo.length < 0.01, from)
}
assert.ok(geometry(gToD).tilt * geometry(dToG).tilt < 0)
assert.ok(geometry(gToD).twist * geometry(dToG).twist < 0)
assert.deepEqual(
  geometry(gToD),
  geometry(
    snapshot({
      ...out,
      chords: { p3: [200, -500, 1100, 1900], p2: [900, 600, 200] },
    }),
  ),
)
assert.notDeepEqual(
  geometry(gToD),
  geometry(snapshot({ ...out, chords: { p3: G, p2: [700, 1000, 200] } })),
)
assert.notDeepEqual(geometry(gToD), geometry(snapshot(out, [pulse('melody')], 0.5)))
assert.equal(snapshot(out, [], 0, true).turn, undefined)

// The same turn also works in a host that only sends a pair and pulses.
const pairBack = { from: 'p2', to: 'p3', mix: 0.5 }
const attack = [pulse('chord', 0, 700)]
assert.notDeepEqual(
  geometry(snapshot(pair(0.5), attack, 2)),
  geometry(snapshot(pairBack, attack, 2)),
)
assert.deepEqual(
  geometry(snapshot(pair(0.5), attack, 2, true)),
  geometry(snapshot(pairBack, attack, 2, true)),
)

// A live chord map can change again before the previous fold has landed.
const strike = (pitches, t) => pitches.map((pitch) => pulse('chord', t, pitch))
const map = { chords: { p3: G, p2: D, p1: [0, 400, 700] } }
const first = strike(G, 0),
  second = strike(D, 2),
  third = strike(map.chords.p1, 2.9)
const half = snapshot(map, [...first, ...second], 2.9)
assert.deepEqual(geometry(half), geometry(gToD))
assert.deepEqual(geometry(snapshot(map, [...first, ...second, ...third], 2.9)), geometry(half))
const returning = geometry(snapshot(map, [...first, ...second, ...strike(G, 4)], 4.9))
for (const [key, value] of Object.entries(geometry(dToG)))
  assert.ok(Math.abs(returning[key] - value) < 1e-12, key)
const live = kaleidoblotScore()
const frames = [first, second, third].map((pulses, i) => ({
  t: pulses[0].t,
  reset: i === 0,
  pulses,
  values: { pattern: map },
}))
for (const f of frames) live(f)
const next = { t: 3.4, pulses: [], values: { pattern: map } }
const interrupted = live(next)
assert.equal(interrupted.layers.length, 3)
assert.deepEqual(interrupted, snapshot(map, [...first, ...second, ...third], 3.4))
assert.deepEqual(interrupted, kaleidoblotScore()({ ...next, before: frames }))
assert.equal(live({ ...next, t: 5 }).turn, undefined)
const held = strike([...G, ...D], 0)
assert.equal(snapshot(map, held, 2).turn, undefined)
console.log('Kaleidoblot · chord direction, voicings, interrupted turns and replay passed')

// A closed ring of folds can still lack a repeat. All active orders
// must have a common divisor, including when a third note intervenes.
const gcd = (a, b) => (b ? gcd(b, a % b) : a)
function repeats(state) {
  const { folds } = mirrorsFor(state, width, height)
  let order = 0,
    sum = 0
  assert.ok(folds.length <= 2 * 12) // WebGL uniform capacity
  for (let i = 0; i < folds.length; i += 2) {
    assert.ok(Number.isInteger(folds[i]) && folds[i] > 1 && folds[i + 1] > 0)
    order = gcd(order, folds[i])
    sum += folds[i + 1]
  }
  assert.ok(order >= 2 && Math.abs(sum - 1) < 1e-12, String(folds))
  return order
}
const native = [3, 8, 16, 6, 7, 8]
for (const [i, from] of study.patterns.entries()) {
  assert.equal(repeats(snapshot(from)), native[i])
  for (const to of study.patterns.slice(i + 1)) {
    for (const mix of [
      0, 0.1, 0.24999, 0.25, 0.25001, 0.49, 0.5, 0.51, 0.74999, 0.75, 0.75001, 0.9, 1,
    ]) {
      const state = snapshot({ from, to, mix })
      repeats(state)
      repeats({ ...state, variation })
    }
  }
}
// Check opposite pixels through a seven-to-eight handoff, even with
// a winding rim, a displaced inversion circle or all six inks present.
const seven = { chords: { p5: G, p2: D }, to: 'p2' }
for (const state of [
  ...[0.25, 0.31, 0.5, 0.88].map((mix) => snapshot({ ...seven, mix })),
  interrupted,
  { ...gToD, layers },
]) {
  for (const rules of [undefined, variation]) {
    const frame = { ...state, variation: rules }
    assert.equal(repeats(frame) % 2, 0)
    draw(frame, pixels, false)
    for (let i = 0; i < pixels.length / 2; ++i)
      assert.equal(pixels[i], pixels[pixels.length - 1 - i])
  }
}
console.log('Kaleidoblot · radial repeats through all pairs and interrupted blends passed')
