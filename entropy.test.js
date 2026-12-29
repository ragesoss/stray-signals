import test from 'node:test'
import assert from 'node:assert/strict'
import { entropyScore, patterns, entropy, sheetWidth, sheetHeight } from './entropy.js'
import { combinePictures } from './surface.js'
import { studyInfo, pictureFor } from './stray-signals.js'

const info = studyInfo('Entropy')
const note = (name, t, pitch = 700) => ({ name, t, pitch, amount: 1 })
const frame = (t, pulses = [], values = {}, reset = false) =>
  pictureFor(info, t, pulses, values, reset)
const nameOf = (state) => patterns[state.id - 1]

test('Entropy exposes ten choices, a neutral cycle and one continuous control', () => {
  assert.ok(Object.isFrozen(info.patterns))
  assert.equal(new Set(info.patterns).size, 10)
  assert.equal(info.control.key, 'drift')
  for (const pattern of info.patterns) {
    const values = frame(8, [], { pattern, drift: 0 }).values
    assert.deepEqual(values, { pattern, drift: 0 })
    const score = entropyScore()
    assert.equal(nameOf(score(frame(0, [], values))), pattern)
    assert.equal(nameOf(score(frame(16, [note('chord', 16)], values))), pattern)
  }
  assert.deepEqual(frame(8, [], { pattern: 'not a pattern', drift: 2 }).values, { drift: 1.5 })
})

test('a phrase waits through a rest and visits all ten patterns on subsequent attacks', () => {
  const score = entropyScore()
  const first = score(frame(0))
  assert.equal(nameOf(first), 'Bloom')
  assert.equal(score(frame(5.9, [note('chord', 5.9)])).id, first.id)
  assert.equal(score(frame(45)).id, first.id)
  const seen = new Set()
  for (let i = 0; i < 10; i++) {
    const t = 46 + 12 * i
    const change = score(frame(t, [note('bass', t)]))
    assert.notEqual(change.from, change.id)
    assert.equal(change.progress, 0)
    const half = score(frame(t + 2.4))
    assert.ok(Math.abs(half.progress - 0.5) < 1e-10)
    assert.equal(score(frame(t + 5)).from, 0)
    seen.add(change.id)
  }
  assert.equal(seen.size, 10)
  assert.deepEqual(score(frame(0, [], {}, true)), first)
})

test('coalesced frames agree with real time, including beat, harmony and transition onset', () => {
  const scores = entropyScore()
  const frames = [frame(42, [], {}, true)]
  for (let i = 0; i < 34; i++) {
    const t = 42 + i * 0.24
    const pulses = [{ name: 'clock', beats: 0.25, t }]
    if (i % 16 === 0) pulses.push(note('chord', t, 100 + i * 20))
    pulses.push(note(i % 2 ? 'melody' : 'pluck', t))
    frames.push(frame(t, pulses))
  }
  const live = frames.map(scores).at(-1)
  assert.equal(nameOf(live), 'Mitosis')
  assert.ok(live.from && live.progress > 0)
  assert.deepEqual(entropyScore()(frames.reduce(combinePictures)), live)
})

test('drift edits preserve phase, and reduced motion keeps a single stationary pattern', () => {
  const score = entropyScore()
  score(frame(0))
  const moving = score(frame(2))
  assert.ok(moving.travel > 0)
  const held = score(frame(2, [], { drift: 0 }))
  assert.equal(held.travel, moving.travel)
  assert.equal(score(frame(14, [], { drift: 0 })).travel, held.travel)
  const still = entropyScore(true)
  const before = still(frame(0))
  const after = still(frame(35, [note('chord', 34.8), note('bass', 34.8)]))
  assert.ok(after.accent > 0)
  assert.deepEqual({ ...after, accent: 0 }, before)
  assert.equal(nameOf(still(frame(36, [], { pattern: 'Halo' }))), 'Halo')
})

test('all ten fields have unique opening pixels, respond to notes and reset exactly', () => {
  let pixels
  const draw = entropy({
    createImageData(w, h) {
      assert.deepEqual([w, h], [sheetWidth, sheetHeight])
      return { data: new Uint8ClampedArray(w * h * 4) }
    },
    putImageData(image) {
      pixels = Buffer.from(image.data)
    },
  })
  const samples = new Set()
  for (const pattern of patterns) {
    const values = { pattern, drift: 0 }
    assert.equal(draw(frame(0, [], values, true)), pattern)
    const initial = pixels
    samples.add(initial.subarray(41000, 41300).toString('hex'))
    draw(frame(0.2, [note('bass', 0)], values))
    assert.ok(!pixels.equals(initial), pattern)
    draw(frame(0, [], values, true))
    assert.ok(pixels.equals(initial), pattern)
  }
  assert.equal(samples.size, 10)
})

test('custom rotations wrap on musical attacks even when passed as fresh arrays', () => {
  const score = entropyScore()
  const order = Object.freeze(['Halo', 'Echoes', 'Bloom'])
  assert.deepEqual(new Set(info.rotation), new Set(patterns))
  assert.ok(Object.isFrozen(info.rotation))
  for (let i = 0; i < 5; i++) {
    const t = i * 12
    const picture = frame(t, [note('bass', t)], { pattern: [...order] })
    assert.equal(nameOf(score(picture)), order[i % order.length])
    assert.equal(nameOf(score(frame(t + 5, [], { pattern: order }))), order[i % order.length])
  }
  assert.equal(nameOf(score(frame(90, [], { pattern: ['Friction'] }))), 'Friction')
})

test('a host-driven morph joins both endpoints exactly and constructs new contours in between', () => {
  let pixels
  const paint = entropy({
    createImageData(w, h) {
      return { data: new Uint8ClampedArray(w * h * 4) }
    },
    putImageData(image) {
      pixels = Buffer.from(image.data)
    },
  })
  function at(pattern) {
    paint(frame(0, [], { pattern }, true))
    return pixels
  }
  const pair = { from: 'Bloom', to: 'Mitosis' }
  const start = at(pair.from),
    end = at(pair.to)
  assert.ok(start.equals(at({ ...pair, mix: 0 })))
  assert.ok(end.equals(at({ ...pair, mix: 1 })))
  const hybrid = at({ ...pair, mix: 0.5 })
  let outside = 0
  for (let i = 0; i < hybrid.length; i += 196) {
    if (hybrid[i] > Math.max(start[i], end[i]) + 20 || hybrid[i] < Math.min(start[i], end[i]) - 20)
      outside++
  }
  assert.ok(outside > 500, 'intermediate lines occupy new positions')
  assert.deepEqual(frame(0, [], { pattern: { ...pair, mix: 3 } }).values.pattern, {
    ...pair,
    mix: 1,
  })
  assert.equal(frame(0, [], { pattern: { ...pair, mix: NaN } }).values.pattern, undefined)
})

test('Bloom changes direction continuously and never jumps on the second clock tick', () => {
  const score = entropyScore()
  const outward = { pattern: 'Bloom' }
  const inward = { ...outward, direction: 'in' }
  score(frame(0, [{ t: 0, name: 'clock' }], outward))
  const before = score(frame(0.5, [], outward))
  assert.ok(before.flow > 0)
  const after = score(frame(0.5, [{ t: 0.5, name: 'clock' }], outward))
  assert.equal(after.flow, before.flow)
  assert.equal(score(frame(0.5, [], inward)).flow, before.flow)
  assert.ok(score(frame(0.7, [], inward)).flow < before.flow)
  const ring = score(frame(1, [note('bass', 0.8)], inward))
  assert.equal(ring.waves.length, 1)
  assert.ok(score(frame(1.2, [], inward)).waves[0].at < ring.waves[0].at)
  assert.equal(score(frame(0, [], outward, true)).flow, 0)
})

test('any pattern can lead directly into any other pattern or stay on itself', () => {
  for (const from of patterns)
    for (const to of patterns) {
      const score = entropyScore()
      for (const mix of [0, 0.3, 0.5, 1]) {
        const state = score(frame(mix, [], { pattern: { from, to, mix } }))
        assert.equal(nameOf(state), to)
        assert.equal(state.from, mix < 1 && from !== to ? patterns.indexOf(from) + 1 : 0)
        assert.equal(state.progress, from === to ? 1 : mix)
      }
    }
})
