import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pitchAtEdge, strum, studies } from './index.js'

const column = (i) => 70 + (i + 0.5) * (884 / 56)
const x = (i) => column(i) / 1024
const note = (i, direction, t = 0, amount = 1) => ({
  pitch: pitchAtEdge(x(i)),
  direction,
  t,
  amount,
  name: 'melody',
})
const all = (t) => Array.from({ length: 56 }, (_, i) => note(i, 'up', t))

// Record each coloured stroke in painting order, omitting its dark outline.
function page(reduced = false, index = 1) {
  let threads, path
  const draw = studies[index].paint(
    {
      fillRect() {
        threads = []
      },
      save() {},
      restore() {},
      clip() {},
      rect() {},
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
        if (this.lineWidth < 12) threads.push({ ink: this.strokeStyle, path })
      },
    },
    reduced,
  )
  return (t, pulses = [], reset = false, drift = 1) => {
    draw({ t, pulses, reset, values: { drift } })
    return threads
  }
}
const rest = page()(0)
const print = page(false, 0)(0)
const paths = (sheet) => sheet.map((thread) => thread.path)
const lane = (sheet, i) => sheet.find((thread) => thread.ink === rest[i].ink).path
const turns = (sheet, i) => lane(sheet, i).filter((command) => command.length === 6)
const width = (sheet, i) =>
  Math.max(...lane(sheet, i).map((command) => Math.abs(command.at(-2) - column(i))))

test('The same 56 pitches hang straight at either edge, in the order a strum visits them', () => {
  const pitches = []
  assert.equal(rest.length, 56)
  for (let i = 0; i < 56; i++) {
    assert.deepEqual(rest[i].path, [
      [column(i), 70],
      [column(i), 954],
    ])
    assert.equal(rest[i].ink, print[i].ink)
    pitches.push(pitchAtEdge(x(i)))
  }
  assert.deepEqual(strum(null, x(2)), [0])
  assert.deepEqual(strum(x(2), x(2)), [])
  assert.deepEqual(strum(x(0), 1), pitches.slice(1))
  assert.deepEqual(strum(x(55), -1), pitches.slice(0, 55).reverse())
  assert.deepEqual(
    pitches.sort((a, b) => a - b),
    Array.from({ length: 56 }, (_, i) => 100 * i - 2400),
  )
})

test('Every pitch moves its own thread, including the one that never swaps in the sort', () => {
  const draw = page()
  for (let i = 0; i < 56; i++) {
    for (const direction of ['up', 'down']) {
      const sheet = draw(0.14, [note(i, direction)], true)
      assert.equal(sheet.length, 56)
      assert.ok(width(sheet, i) > 8 * (884 / 56))
      const others = sheet.filter(({ ink }) => ink !== rest[i].ink)
      assert.deepEqual(
        others,
        rest.filter((_, index) => index !== i),
      )
    }
  }
})

test('The comb print occurs in flight without a separate drawing or a switch of mode', () => {
  const draw = page()
  draw(0, all(0))
  const before = draw(1.62)
  const sheet = draw(1.7)
  const after = draw(1.78)
  // Compare every handle, endpoint and overpass to the original Licium.
  const rounded = (frame) =>
    frame.map(({ ink, path }) => [
      ink,
      path.map((command) => command.map((v) => Math.round(v * 1e7))),
    ])
  assert.deepEqual(rounded(sheet), rounded(print))
  assert.deepEqual(sheet, page()(11.7, all(10), true))
  assert.notDeepEqual(paths(before), paths(print))
  assert.notDeepEqual(paths(after), paths(print))
  assert.deepEqual(draw(3.2), rest)
})

test('The front travels steadily while a single strike reshapes its folds without further input', () => {
  const draw = page()
  const i = 2
  for (const direction of ['down', 'up']) {
    const early = draw(0.43, [note(i, direction)], true)
    const late = draw(0.73)
    const advance = lane(late, i)[1][1] - lane(early, i)[1][1]
    assert.ok(Math.abs(advance - (direction === 'up' ? -186 : 186)) < 1e-6)
    const [a, b] = turns(early, i)
    const [c, d] = turns(late, i)
    // The crest moves sideways, and the spacing of its first two turns
    // changes too. A rigid translation or a simple gain pulse fails here.
    assert.ok(Math.abs(c[4] - a[4]) > 20)
    assert.ok(Math.abs(d[5] - c[5] - (b[5] - a[5])) > 1)
    const soft = draw(0.73, [note(i, direction, 0, 0.25)], true)
    assert.ok(width(late, i) > 3 * width(soft, i))
  }
})

test('Voice, duration, strength and tempo each change the shape on a fixed pitch', () => {
  const i = 22
  const shape = (options = {}, beat = 0.5) => {
    const pulse = { ...note(i, 'down', 1, 0.87), ...options }
    const frame = page()(1.79, [
      { name: 'clock', beats: 1, t: 0 },
      { name: 'clock', beats: 1, t: beat },
      pulse,
    ])
    const offsets = turns(frame, i).map((cmd) => cmd[4] - column(i))
    const peak = Math.max(...offsets.map(Math.abs))
    return offsets
      .slice(0, 3)
      .map((x) => Math.round((100 * x) / peak))
      .join(',')
  }
  const variants = ['bass', 'melody', 'chord', 'drum', 'pluck'].map((name) => shape({ name }))
  variants.push(
    shape({ duration: 0.08 }),
    shape({ duration: 1.4 }),
    shape({ amount: 0.3 }),
    shape({}, 0.32),
  )
  assert.equal(new Set(variants).size, variants.length)
})

test('A close repeat takes a different phase and produces the same folds across frame batches', () => {
  const i = 14
  const hit = (t) => ({ ...note(i, 'down', t, 0.78), name: 'drum', duration: 0.12 })
  const first = hit(0),
    next = hit(0.93)
  const draw = page()
  draw(0, [first])
  draw(0.93, [next])
  const late = draw(2.35)
  assert.deepEqual(late, page()(2.35, [first, next]))
  assert.notDeepEqual(late, page()(2.35, [next]))
})

test('Two opposite pulses combine along one thread, then pass through each other', () => {
  const draw = page()
  const i = 46
  const peaks = (sheet) =>
    lane(sheet, i)
      .filter(([x]) => Math.abs(x - column(i)) > 150)
      .map(([, y]) => y)
  const send = [note(i, 'down'), note(i, 'up')]
  const first = peaks(draw(0.32, send))
  assert.ok(first.some((y) => y < 210) && first.some((y) => y > 810))
  const middle = peaks(draw((442 + 80) / 620))
  assert.ok(middle.length && middle.every((y) => Math.abs(y - 512) < 75))
  const after = peaks(draw(1.38))
  assert.ok(after.some((y) => y < 210) && after.some((y) => y > 810))
  assert.deepEqual(draw(4), rest)
})

test('Repeated attacks stay on the page, strengthen a wave and clear with it', () => {
  const chord = all(0).flatMap((p) => Array.from({ length: 6 }, () => ({ ...p, amount: 0.4 })))
  const sheet = page()(0.61, chord)
  assert.equal(sheet.length, 56)
  const one = page()(0.61, [note(2, 'up', 0, 0.4)])
  assert.ok(width(sheet, 2) > width(one, 2))
  for (const { path } of sheet)
    for (const [x, y] of path) {
      assert.ok(x >= 70 && x <= 954 && y >= 70 && y <= 954)
    }
})

test('Clock, drift changes, batched attacks, pause, reset and reduced motion preserve the resting warp', () => {
  const draw = page()
  assert.deepEqual(draw(0), rest)
  assert.deepEqual(draw(0.2, [{ name: 'clock', beats: 1, t: 0.1 }]), rest)
  const hits = [note(10, 'down', 0.25), note(32, 'up', 0.5)]
  draw(0.4, [hits[0]])
  const busy = draw(0.9, [hits[1]])
  assert.deepEqual(busy, page()(0.9, hits, true))
  assert.deepEqual(busy, draw(0.9, [], false, 0))
  assert.notDeepEqual(draw(1.02, [], false, 0), busy)
  assert.deepEqual(draw(12), rest)
  assert.deepEqual(draw(0), rest)
  const fixed = page(true)(0.9, hits)
    .slice()
    .sort((a, b) => a.path[0][0] - b.path[0][0])
  assert.deepEqual(paths(fixed), paths(rest))
  assert.deepEqual(
    fixed.flatMap(({ ink }, i) => (ink === rest[i].ink ? [] : [i])),
    [10, 32],
  )
})
