import { test } from 'node:test'
import assert from 'node:assert/strict'
import { studies, opening, intersect } from './index.js'

const voices = ['bass', 'melody', 'chord', 'pluck', 'drum']
const note = (name = 'melody', pitch = 500, t = 0) => ({ name, pitch, t, amount: 1 })
const inks = new Set([
  '#283c55',
  '#355070',
  '#6d597a',
  '#915f78',
  '#b56576',
  '#e56b6f',
  '#e77c76',
  '#e88c7d',
  '#eaac8b',
  '#eebba0',
])

function sheet(reduced = false) {
  let marks, path
  const c = {
    globalAlpha: 1,
    fillRect() {
      marks = []
    },
    beginPath() {
      path = []
    },
    moveTo(x, y) {
      path.push([x, y])
    },
    lineTo(x, y) {
      path.push([x, y])
    },
    closePath() {},
    fill() {
      marks.push({ path, ink: this.fillStyle, alpha: this.globalAlpha })
    },
    stroke() {
      assert.equal(this.lineWidth, 3)
    },
    strokeRect(x, y, w, h) {
      assert.deepEqual(
        [x, y, w, h, this.lineWidth, this.strokeStyle],
        [10, 10, 1004, 1004, 20, '#2a2727'],
      )
    },
  }
  const paint = studies[0].paint(c, reduced)
  return (t, pulses = [], drift = 1, reset = false) => {
    paint({ t, pulses, values: { drift }, resetAt: 0, reset })
    return marks
  }
}
const still = sheet()(0)
const scene = (p, t = 0.24, drift = 1) => sheet()(t, [p], drift)
const extent = (path, i) => {
  const values = path.map((q) => q[i])
  return Math.max(...values) - Math.min(...values)
}

test('Every grid position holds one jittered square and the pile is shuffled', () => {
  const cells = opening().map(({ x, y, r, points, ink, pairs }) => {
    const i = Math.round((x * 12) / 1024),
      j = Math.round((y * 12) / 1024)
    assert.ok(Math.abs(x - (i * 1024) / 12) <= 20 && Math.abs(y - (j * 1024) / 12) <= 20)
    assert.ok(r >= 60 && r < 150 && inks.has(ink))
    assert.ok(pairs.every((k) => inks.has(k)))
    points.forEach((p, k) => {
      assert.ok(Math.abs(p.x - x - (k === 1 || k === 2 ? r : -r)) <= 20)
      assert.ok(Math.abs(p.y - y - (k < 2 ? -r : r)) <= 20)
    })
    return i * 14 + j
  })
  const sorted = Array.from({ length: 196 }, (_, i) => i)
  assert.notDeepEqual(cells, sorted)
  assert.deepEqual(
    cells.sort((a, b) => a - b),
    sorted,
  )
})

test('A square and a diamond make an octagon with four edges from each', () => {
  const polygon = (points) => points.map(([x, y]) => ({ x, y }))
  const square = polygon([
    [0, 0],
    [40, 0],
    [40, 40],
    [0, 40],
  ])
  const diamond = polygon([
    [20, -10],
    [50, 20],
    [20, 50],
    [-10, 20],
  ])
  const { points } = intersect(square, diamond)
  assert.equal(points.length, 8)
  assert.equal(points.filter((p) => p.seam).length, 4)
  assert.equal(
    intersect(
      square,
      diamond.map(({ x, y }) => ({ x: x + 100, y })),
    ),
    undefined,
  )
  assert.deepEqual(new Set(points.map((p) => p.x)), new Set([0, 10, 30, 40]))
})

test('A moving sliver keeps its ink and fades in above the ten-pixel cutoff', () => {
  for (const frame of [still, scene(note('bass'))]) {
    assert.ok(frame.some(({ path }) => path.length > 4))
    assert.ok(frame.some(({ alpha }) => alpha > 0 && alpha < 1))
    for (const { path, ink, alpha } of frame) {
      const size = Math.min(extent(path, 0), extent(path, 1))
      assert.ok(size > 10 && inks.has(ink))
      const u = Math.min(1, (size - 10) / 10)
      assert.equal(alpha, u * u * (3 - 2 * u))
    }
  }
  const before = scene(note(), 0.23)
  const after = scene(note(), 0.23000001)
  assert.deepEqual(
    before.map((m) => m.ink),
    after.map((m) => m.ink),
  )
  assert.ok(
    before.some(({ path }, i) => path.length > 4 && extent(path, 0) !== extent(after[i].path, 0)),
  )
})

test('Each voice reshapes a different set of overlaps at the same pitch', () => {
  const changes = new Set(
    [still, ...voices.map((name) => scene(note(name)))].map((frame) =>
      JSON.stringify(frame.filter((m) => m.path.length > 4).map((m) => m.path)),
    ),
  )
  assert.equal(changes.size, 6)
  assert.notDeepEqual(scene(note()), scene(note('melody', 1700)))
  assert.notDeepEqual(scene(note()), scene(note('melody', -300)))
  assert.notDeepEqual(scene(note()), scene({ ...note(), amount: 0.2 }))
  assert.deepEqual(scene(note(), 2), still)
  assert.notDeepEqual(scene({ ...note(), duration: 3 }, 2), still)
  assert.deepEqual(scene(note(), 0.48, 0), scene(note()))
  assert.deepEqual(scene(note(), 0.2, 1.5), scene(note(), 0.25))
})

test('Changing drift preserves the current position and retimes the release', () => {
  const play = sheet()
  const first = play(0.25, [note()])
  assert.deepEqual(play(0.25, [], 0), first)
  assert.deepEqual(play(0.75, [], 0), scene(note(), 0.5))
  assert.deepEqual(play(0.75, [], 1.5), scene(note(), 0.5))
  assert.deepEqual(play(0.95, [], 1.5), scene(note(), 0.75))
})

test('Batches, seeks, silent clocks and unpitched strikes are repeatable', () => {
  const play = sheet()
  const pulses = voices.map((name, i) => note(name, i * 200, i * 0.1))
  delete pulses.at(-1).pitch
  for (const p of pulses) play(p.t, [p])
  const mixed = play(0.5)
  assert.deepEqual(mixed, sheet()(0.5, pulses))
  assert.deepEqual(play(0), still)
  assert.deepEqual(play(0.5, pulses, 1, true), mixed)
  assert.deepEqual(play(5), still)
  assert.deepEqual(play(6, [note('clock', 0, 6), { ...note(), amount: 0 }]), still)
})

test('Reduced motion lights the same polygons without moving any edges', () => {
  const play = sheet(true)
  const active = play(0.32, [note()])
  assert.ok(active.some((m) => m.ink === '#faebd7' && m.alpha > 0.1))
  assert.deepEqual(
    active.filter((m) => m.ink !== '#faebd7'),
    still,
  )
  assert.deepEqual(play(5), still)
})
