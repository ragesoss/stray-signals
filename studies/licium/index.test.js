import { test } from 'node:test'
import assert from 'node:assert/strict'
import { studies } from './index.js'

function loom(reduced, drift = 0) {
  let lines, path
  const draw = studies[0].paint(
    {
      fillRect() {
        lines = []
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
        if (this.lineWidth < 12) lines.push({ path, ink: this.strokeStyle })
      },
    },
    reduced,
  )
  return (t, pulses = [], reset = false) => {
    draw({ t, pulses, reset, resetAt: 0, values: { drift } })
    return lines
  }
}
const hit = (name, t = 0, pitch = 700) => ({ name, t, pitch, amount: 1 })
const paths = (lines) => lines.map((l) => l.path)
const first = loom()(0)

test('Seed 2 starts out of order and reaches the sorted hem even mid-trade', () => {
  assert.equal(first.length, 56)
  assert.equal(first[39].path[0][0], first[0].path.at(-1)[0])
  assert.equal(first[37].ink, 'rgb(255,166,28)')
  const draw = loom()
  const notes = Array.from({ length: 60 }, (_, i) =>
    hit(['melody', 'chord', 'pluck'][i % 3], i / 36, 73 * i),
  )
  const busy = draw(1.7, notes, true)
  for (const [i, { path }] of busy.entries()) {
    assert.deepEqual(path.at(-1), [70 + (i + 0.5) * (884 / 56), 954])
    assert.deepEqual(path[0], first[i].path[0])
    for (const p of path) assert.ok(p.every((x) => x >= 70 && x <= 954))
  }
  assert.deepEqual(draw(12), first)
  assert.deepEqual(draw(0, [], true), first)
})

test('The same tie twice undoes a trade. Pitch repeats at the octave.', () => {
  const melody = hit('melody')
  const a = paths(loom()(0.6, [melody]))
  assert.notDeepEqual(a, paths(first))
  assert.deepEqual(a, paths(loom()(0.6, [hit('melody', 0, -500)])))
  assert.notDeepEqual(a, paths(loom()(0.6, [hit('melody', 0, 400)])))
  assert.deepEqual(paths(loom()(1, [melody, hit('melody', 0.5)])), paths(first))
})

test('Every voice changes geometry. Reduced motion keeps the paths and gently colours the ink.', () => {
  for (const voice of ['chord', 'melody', 'pluck', 'bass', 'drum']) {
    const note = [hit(voice)]
    assert.notDeepEqual(paths(loom()(0.3, note)), paths(first))
    const held = loom(true, 1.5)(0.3, note)
    assert.deepEqual(paths(held), paths(first))
    assert.notDeepEqual(held, first)
  }
})

test('Skipped frames keep the time of ties, releases and clock ticks', () => {
  const batch = loom(false, 1),
    live = loom(false, 1)
  const pulses = [
    hit('chord'),
    { name: 'clock', beats: 0.25, t: 0.25 },
    hit('melody', 0.95),
    hit('bass', 1.4),
    hit('pluck', 2.5),
    hit('drum', 2.56),
  ]
  for (const pulse of pulses) live(pulse.t, [pulse])
  assert.deepEqual(live(3), batch(3, pulses, true))
  assert.notDeepEqual(live(10), first)
  assert.deepEqual(live(0), first)
})
