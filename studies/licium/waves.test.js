import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pitchAtEdge, studies } from './index.js'

const x = (i) => (70 + ((i + 0.5) * 884) / 56) / 1024
const note = (i, direction, t = 0) => ({
  pitch: pitchAtEdge(x(i), 'up'),
  direction,
  t,
  amount: 1,
  name: 'melody',
})

// Retain the full-width ink paths and the fine illuminated crests separately.
function page(reduced = false, index = 1) {
  let threads, light, path
  const draw = studies[index].paint(
    {
      fillRect() {
        threads = []
        light = []
      },
      beginPath() {
        path = []
      },
      moveTo(...p) {
        path.push(p)
      },
      lineTo(...p) {
        path.push(p)
      },
      bezierCurveTo(...p) {
        path.push(p)
      },
      stroke() {
        if (this.lineWidth === (884 / 56) * 0.72) threads.push([this.strokeStyle, path])
        if (this.strokeStyle === '#ffffed') light.push(...path)
      },
    },
    reduced,
  )
  return (t, pulses = [], reset = false, drift = 1) => {
    draw({ t, pulses, reset, resetAt: 0, values: { drift } })
    return { threads, light }
  }
}
const still = page(false, 0)(0)
const changed = (frame) =>
  frame.threads.flatMap((thread, i) =>
    JSON.stringify(thread) === JSON.stringify(still.threads[i]) ? [] : [i],
  )

test('All 56 pitches select a single strand at either end, independent of voice', () => {
  const draw = page()
  const keys = []
  for (let i = 0; i < 56; i++) {
    const up = note(i, 'up')
    const shuffled = still.threads[i][1][0][0] / 1024
    assert.equal(pitchAtEdge(shuffled, 'down'), up.pitch)
    keys.push(up.pitch)
    assert.deepEqual(changed(draw(0.16, [up], true)), [i])
    const down = { ...up, direction: 'down', name: 'bass' }
    assert.deepEqual(changed(draw(0.16, [down], true)), [i])
  }
  assert.deepEqual(
    keys.sort((a, b) => a - b),
    Array.from({ length: 56 }, (_, i) => 100 * i - 2400),
  )
  assert.equal(pitchAtEdge(-1, 'up'), -2400)
  assert.equal(pitchAtEdge(1, 'down'), note(34).pitch)
})

test('A crest measures distance around a long bend, including the horizontal stretch', () => {
  const draw = page()
  const a = draw(0.3, [note(26, 'down')]).light
  const b = draw(0.6).light
  const center = (points, axis) => points[Math.floor(points.length / 2)][axis]
  assert.ok(Math.abs(center(a, 0) - center(b, 0) - 0.3 * 620) < 5)
  assert.ok(Math.abs(center(a, 1) - center(b, 1)) < 25)
  assert.ok(center(b, 1) < 150)
})

test('Two opposed waves pass through one another on the straight thread', () => {
  const up = note(46, 'up'),
    down = note(46, 'down')
  const draw = page()
  const t = 442 / 620
  const peaks = (frame) => frame.light.map((p) => p[1])
  const start = peaks(draw(0.2, [up, down]))
  assert.ok(Math.min(...start) < 210 && Math.max(...start) > 810)
  const middle = peaks(draw(t))
  assert.ok(middle.length && middle.every((y) => Math.abs(y - 512) < 72))
  const end = peaks(draw(2 * t - 0.2))
  assert.ok(Math.min(...end) < 210 && Math.max(...end) > 810)
  assert.deepEqual(draw(2), still)
})

test('The print survives the clock, drift changes, missed frames and reduced motion', () => {
  const draw = page()
  assert.deepEqual(draw(0), still)
  assert.deepEqual(draw(0.2, [{ name: 'clock', beats: 1, t: 0.1 }]), still)
  const hits = [note(10, 'down', 0.25), note(32, 'up', 0.5)]
  draw(0.4, [hits[0]])
  const busy = draw(0.9, [hits[1]])
  assert.deepEqual(busy, page()(0.9, hits, true))
  assert.deepEqual(busy, draw(0.9, [], false, 0))
  assert.deepEqual(draw(12), still)
  assert.deepEqual(draw(0), still)
  const fixed = page(true)(0.9, hits)
  assert.deepEqual(changed(fixed), [10, 32])
  assert.deepEqual(
    fixed.threads.map((l) => l[1]),
    still.threads.map((l) => l[1]),
  )
  assert.deepEqual(fixed.light, [])
})
