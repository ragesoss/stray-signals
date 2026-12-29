import { test } from 'node:test'
import assert from 'node:assert/strict'
import { contours } from './growth.js'
import { colour, motion, pathOf } from './index.js'

test('The seed folds and spreads with reproducible ages and two cool85 cycles', () => {
  const grow = (n) => Array.from(contours(n), ({ x, y }) => ({ x: x.slice(), y: y.slice() }))
  const rings = grow(121)
  assert.equal(rings.length, 25)
  assert.deepEqual(grow(121), rings)
  const start = rings[0]
  for (let i = 0; i < start.x.length; i++) {
    const r = Math.hypot(start.x[i] - 600, start.y[i] - 624)
    assert.ok(r > 43 && r < 53)
  }
  const end = rings.at(-1)
  assert.ok(end.x.length > 5 * start.x.length)
  assert.ok(Math.max(...end.x) - Math.min(...end.x) > 300)
  assert.equal(colour(0), 'rgb(0,160,176)')
  assert.equal(colour(60), 'rgb(204,51,63)')
  assert.equal(colour(120), 'rgb(237,201,81)')
  assert.equal(colour(121), 'rgb(2,159,174)')
  assert.equal(colour(240), 'rgb(237,198,80)')
})

// Unevenly spaced vertices make a known track. Middle C strikes (600, 290).
const path = pathOf({ x: [100, 145, 650, 1100, 1100, 100], y: [290, 290, 290, 290, 910, 910] })
const note = (name = 'bass', pitch = 0, t = 0) => ({ name, pitch, t, amount: 1 })
const tick = { name: 'clock', t: 0, beats: 2 }
const sample = (t, pulses, drift, reduced) =>
  motion(path, reduced)({ t, resetAt: 0, pulses, values: { drift } })
const peak = (field) => {
  const k = field.light.indexOf(Math.max(...field.light))
  return [(k % 121) * 10, Math.floor(k / 121) * 10]
}

test('Both fronts bend a local fold and move by arc length across uneven vertices', () => {
  assert.equal(path.length, 324)
  const first = sample(0.18, [note()])
  const second = sample(0.74, [note()])
  assert.ok(first.light[29 * 121 + 60] > 40)
  assert.ok(peak(second)[0] > 950)
  assert.ok(second.y[29 * 121 + 100] < -5)
  assert.ok(second.y[29 * 121 + 20] < -3)
  assert.ok(second.light[29 * 121 + 60] < 4)
  assert.equal(second.light[91 * 121 + 60], 0)
  assert.deepEqual(peak(sample(1.48, [note()], 0)), peak(second))
})

test('Voices choose different speeds and directions, with power, pitch and duration', () => {
  const targets = ['bass', 'melody', 'pluck', 'chord', 'drum'].map((name) =>
    peak(sample(0.35, [note(name)])).join(','),
  )
  assert.equal(new Set(targets).size, 5)
  const near = sample(0.25, [note()])
  const quiet = sample(0.25, [{ ...note(), amount: 0.25 }])
  assert.ok(Math.max(...quiet.light) < Math.max(...near.light))
  assert.equal(peak(sample(0.25, [note('bass', 600)]))[1], 910)
  assert.equal(sample(2, [note()]), undefined)
  assert.ok(sample(2, [{ ...note(), duration: 2 }]).light.some(Boolean))
})

test('Batched and live attacks agree, including a clocked unpitched hit and a reset', () => {
  const play = motion(path)
  const events = [
    tick,
    note(),
    note('melody', 600, 0.15),
    { ...note('drum', 0, 0.33), pitch: undefined },
  ]
  const frame = sample(0.48, events)
  for (const p of events) play({ t: p.t, pulses: [p] })
  assert.deepEqual(play({ t: 0.48 }), frame)
  assert.equal(play({ t: 0, pulses: [tick, { ...note(), amount: 0 }] }), undefined)
  assert.deepEqual(play({ t: 0.48, reset: true, resetAt: 0, pulses: events }), frame)
  assert.equal(play({ t: 4 }), undefined)
  assert.notDeepEqual(
    peak(sample(0.48, events.slice(-1))),
    peak(sample(0.48, [tick, events.at(-1)])),
  )
})

test('Reduced motion holds the lit bend still. A drift change preserves phase.', () => {
  const a = sample(0.24, [note()], 1, true)
  const b = sample(0.8, [note()], 1, true)
  assert.deepEqual(peak(a), [600, 290])
  assert.deepEqual(peak(a), peak(b))
  assert.ok(a.light.some(Boolean))
  assert.ok(!a.x.some(Boolean) && !a.y.some(Boolean))
  const play = motion(path)
  play({ t: 0, pulses: [note()] })
  play({ t: 0.25, values: { drift: 0 } })
  assert.deepEqual(play({ t: 0.75, values: { drift: 0 } }), sample(0.5, [note()]))
})
