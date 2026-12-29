import { test } from 'node:test'
import assert from 'node:assert/strict'
import { contours, bed, tissue } from './growth.js'
import { colour, motion, palette, pathOf } from './index.js'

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
  const first = sample(0.18, [note('bass', 1200)])
  const second = sample(0.74, [note('bass', 1200)])
  assert.ok(first.light[29 * 121 + 60] > 40)
  assert.ok(peak(second)[0] > 950)
  assert.ok(second.y[29 * 121 + 100] < -5)
  assert.ok(second.y[29 * 121 + 20] < -3)
  assert.ok(second.light[29 * 121 + 60] < 4)
  assert.equal(second.light[91 * 121 + 60], 0)
  assert.deepEqual(peak(sample(1.48, [note('bass', 1200)], 0)), peak(second))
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

test('Pressure starts deep at the bass pitch, rises to the lip and crosses the folds', () => {
  const low = note('bass', -2400)
  const south = note('bass', -1800)
  const ring = { x: path.map((p) => p.x), y: path.map((p) => p.y) }
  const material = bed(ring, ring)
  const solve = tissue(material)
  const impact = (age, height, source = low) => {
    const frame = motion(path, false, material)({ t: age, pulses: [source], resetAt: 0 })
    return solve(frame.bass, height)
  }
  // At ninety milliseconds the buried ring is under pressure. Nothing
  // has reached the crest. F sharp starts on the opposite lip.
  const first = path.findIndex((p) => p.x === 600 && p.y === 290)
  const opposite = path.findIndex((p) => p.x === 600 && p.y === 910)
  assert.ok(impact(0.094, 0).food[first] > 0.95)
  assert.ok(!impact(0.094, 1).food.some(Boolean))
  assert.ok(impact(0.094, 0, south).food[opposite] > 0.95)
  assert.ok(impact(0.251, 1).food[first] > 0.95)
  assert.equal(impact(0.251, 1).food[opposite], 0)
  assert.ok(impact(0.42, 1).food[first] < -0.4)
  const arrival = 0.251 + 620 / 1410
  assert.ok(impact(arrival, 1).y[opposite] > 20)
  assert.equal(impact(arrival, 1).food[first], 0)
  assert.equal(impact(arrival, 1, { ...low, amount: 0.3 }).food[opposite], 0)
  assert.equal(impact(arrival, 1, note('bass', 1200)).food[opposite], 0)
  assert.deepEqual(motion(path, true, material)({ t: 0.1, pulses: [low] }).bass, [])
})

test('Chord roots shift all the inks, cross the seam smoothly and hold through an accent', () => {
  const roots = Array.from({ length: 12 }, (_, i) => note('chord', 100 * i))
  assert.equal(new Set(roots.map((r) => sample(0.4, [r]).hue)).size, 12)
  const c = { ...roots[0], duration: 3 }
  const start = sample(0.5, [c]).hue
  assert.equal(start, sample(0.5, [note('chord', 1200)]).hue)
  assert.equal(start, sample(2, [c, { ...note('chord', 0, 0.7), amount: 0.4 }]).hue)
  const events = [c, note('chord', 500, 0.9)]
  const play = motion(path)
  for (const pulse of events) play({ t: pulse.t, pulses: [pulse] })
  assert.deepEqual(play({ t: 1.05 }), sample(1.05, events))
  assert.ok(Math.abs(Math.sin(sample(0.901, events).hue) - Math.sin(start)) < 0.001)
  assert.equal(sample(2.5, events).hue, 0)
  assert.equal(sample(0.5, [roots[0], roots[6]]).hue, sample(0.5, [roots[6], roots[0]]).hue)
  const raw = Uint8ClampedArray.of(255, 255, 255, 255, 180, 40, 30, 255, 180, 40, 30, 255)
  const ink = palette(raw)
  const turned = ink(start)
  assert.deepEqual(turned.slice(0, 4), raw.slice(0, 4))
  assert.notDeepEqual(turned.slice(4), raw.slice(4))
  assert.deepEqual(turned.slice(4, 8), turned.slice(8, 12))
  assert.equal(ink(0), raw)
})
