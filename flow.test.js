import test from 'node:test'
import assert from 'node:assert/strict'
import { flow, flowScore, flowWidth, flowHeight, patterns } from './flow.js'
import { combinePictures } from './surface.js'
import { studyInfo, pictureFor } from './stray-signals.js'

const info = studyInfo('Flow')
const frame = (t, pattern, pulses = [], reset = false, drift = 1) =>
  pictureFor(info, t, pulses, { pattern, drift }, reset)
const note = (name, t, pitch = 700) => ({ name, t, pitch, amount: 1 })
function painter(reduced = false) {
  let data
  const paint = flow(
    {
      createImageData(w, h) {
        assert.deepEqual([w, h], [flowWidth, flowHeight])
        return { data: new Uint8ClampedArray(w * h * 4) }
      },
      putImageData(image) {
        data = Buffer.from(image.data.buffer)
      },
    },
    reduced,
  )
  return (picture) => {
    const active = paint(picture)
    // Sample the sheet at a stride relatively prime to the pixel count.
    const sample = Buffer.alloc(4096 * 3)
    for (let i = 0; i < 4096; i++) data.copy(sample, i * 3, i * 181 * 4, i * 181 * 4 + 3)
    return { active, sample }
  }
}
test('Flow and Entropy own their pattern lists, including two different Echoes', () => {
  assert.equal(info.credit.artist, 'Akshay Nair')
  assert.equal(info.credit.href, 'https://ediblemonad.dev/creative-coding/flow')
  assert.equal(info.control.key, 'drift')
  assert.ok(Object.isFrozen(info.patterns) && Object.isFrozen(info.rotation))
  assert.deepEqual(info.patterns, [
    'Turbulence',
    'Journey',
    'Prominence',
    'Spill',
    'Spiral',
    'Windblown',
    'Echoes',
    'Flōra',
  ])
  assert.deepEqual(info.rotation.slice(0, 3), ['Prominence', 'Spiral', 'Turbulence'])
  assert.deepEqual(new Set(info.rotation), new Set(info.patterns))
  const order = ['Journey', 'Bloom', 'Echoes', 'Spiral']
  const selected = frame(0, order)
  order.length = 0
  assert.deepEqual(selected.values, { pattern: ['Journey', 'Echoes', 'Spiral'], drift: 1 })
  const values = { pattern: ['Echoes', 'Journey'], direction: 'in' }
  assert.deepEqual(pictureFor(info, 0, [], values).values, { pattern: values.pattern, drift: 1 })
  assert.equal(pictureFor(studyInfo('Entropy'), 0, [], values).values.pattern, 'Echoes')
  assert.equal(frame(0, { from: 'Bloom', to: 'Echoes', mix: 0.3 }).values.pattern, undefined)
})

test('Flow waits for phrases, honours a custom order and preserves coalesced attacks', () => {
  const order = ['Spiral', 'Turbulence', 'Journey']
  const states = [
    frame(0, order, [], true),
    frame(0.5, order, [
      { name: 'clock', t: 0 },
      { name: 'clock', t: 0.5 },
    ]),
    frame(22, order),
    frame(24.4, order, [note('chord', 22), note('bass', 23), note('melody', 24)]),
  ]
  const score = flowScore()
  const live = states.map(score)
  assert.equal(patterns[live[2].id - 1], 'Spiral')
  assert.equal(patterns[live[3].id - 1], 'Turbulence')
  assert.ok(Math.abs(live[3].progress - 0.5) < 1e-9)
  assert.deepEqual(flowScore()(states.reduce(combinePictures)), live[3])
  assert.equal(patterns[score(frame(38, order, [note('bass', 38)])).id - 1], 'Journey')
  assert.equal(flowScore(true)(states.reduce(combinePictures)).id, live[0].id)
})

test('all eight launch fields move, reset, and match the endpoints of manual transitions', () => {
  const paint = painter()
  const prints = patterns.map((title) => paint(frame(0, title, [], true)).sample)
  assert.equal(new Set(prints.map((p) => p.toString('base64'))).size, 8)
  for (const [i, from] of patterns.entries()) {
    const j = (i + 1) % patterns.length,
      to = patterns[j]
    const open = paint(frame(0, from, [], true))
    assert.equal(open.active, from)
    assert.ok(!paint(frame(3, from)).sample.equals(open.sample), from)
    assert.ok(paint(frame(0, { from, to, mix: 0 }, [], true)).sample.equals(prints[i]), from)
    assert.ok(paint(frame(0, { from, to, mix: 1 }, [], true)).sample.equals(prints[j]), to)
  }
})

test('all 56 directed morphs integrate new paths, with both choices still selectable', () => {
  const paint = painter()
  const openings = new Map(patterns.map((name) => [name, paint(frame(0, name, [], true)).sample]))
  for (const from of patterns)
    for (const to of patterns) {
      if (from === to) continue
      const { active, sample } = paint(frame(0, { from, to, mix: 0.375 }, [], true))
      assert.equal(active, from)
      const a = openings.get(from),
        b = openings.get(to)
      let changed = 0
      for (let i = 0; i < sample.length; i++) {
        if (Math.abs(sample[i] - (a[i] * 0.625 + b[i] * 0.375)) > 8) changed++
      }
      assert.ok(changed > 50, from + ' to ' + to + ' should draw new geometry')
    }
})
test('Drift can hold the current while all voices play and pitch locates new sources', () => {
  const paint = painter()
  const name = 'Prominence'
  const before = paint(frame(0, name, [], true, 0)).sample
  assert.ok(paint(frame(3, name, [], false, 0)).sample.equals(before))
  function hit(voice, pitch) {
    paint(frame(0, name, [], true, 0))
    return paint(frame(0.6, name, [note(voice, 0, pitch)], false, 0)).sample
  }
  const responses = ['bass', 'melody', 'chord', 'pluck', 'drum'].map((voice) => hit(voice))
  assert.ok(responses.every((sample) => !sample.equals(before)))
  assert.equal(new Set(responses.map((s) => s.toString('base64'))).size, 5)
  assert.ok(hit('bass', 1900).equals(responses[0]))
  assert.ok(!hit('bass', 400).equals(responses[0]))
  const still = painter(true)
  const opening = still(frame(0, name, [], true)).sample
  assert.ok(opening.equals(still(frame(5, name)).sample))
  assert.ok(!opening.equals(still(frame(10, name, [note('bass', 9.6)])).sample))
  assert.ok(opening.equals(still(frame(16, name)).sample))
})
