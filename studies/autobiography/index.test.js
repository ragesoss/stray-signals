import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { studies } from './index.js'
import { growth, bins } from './growth.js'
import { commits } from './history.js'
import { movement } from './movement.js'

const tree = growth()
const voices = ['bass', 'chord', 'drum', 'melody', 'pluck']
const note = (name = 'melody', pitch = 0, t = 0) => ({ name, pitch, t, amount: 1 })
const peak = (band) => band.indexOf(Math.max(...band))
const scene = (t, pulses, drift = 1, reduced = false) =>
  movement(tree, reduced)({ t, pulses, values: { drift } })

test('All packed rows match the history in Belgrade wall time, including multiple births', () => {
  const table = readFileSync(new URL('upstream/history.tsv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
  const rows = table.slice(1).flatMap((row) => {
    const [when, , adds, dels, names] = row.split('\t')
    const local = Date.parse(when.slice(0, 19) + 'Z') - Date.UTC(2022, 0)
    return [local / 1000, +adds, +dels, names === '-' ? 0 : names.split(',').length]
  })
  assert.deepEqual(rows, commits)
  const years = tree.years.slice(1)
  assert.deepEqual(
    years.map((y) => y.count),
    [29, 53, 162, 293, 399],
  )
  assert.deepEqual(
    years.map((y) => y.lines),
    [7, 5, 26, 45, 45],
  )
  assert.deepEqual(
    years.map((_, i) => tree.marks.filter((m) => m.k === i + 1 && m.gold).length),
    [9, 6, 13, 17, 8],
  )
  assert.equal(tree.marks.length, 939)
  const first = tree.marks.filter((m) => m.gold).slice(0, 4)
  assert.equal(new Set(first.map((m) => m.turn)).size, 1)
  assert.ok(first.every((m, i) => !i || m.u > first[i - 1].u))
  assert.ok(tree.marks.some((m) => m.deleted && !m.gold))
})

test('Pitch knows the length of February, cents between keys and the December seam', () => {
  for (const [name, k, days] of [
    ['drum', 3, 366],
    ['melody', 4, 365],
  ]) {
    for (const [pitch, day] of [
      [0, 15.5],
      [50, 31],
      [150, days - 306],
      [-50, 0],
      [1150, 0],
      [-100, days - 15.5],
    ]) {
      const f = scene(0.2, [note(name, pitch)], 1, true)
      assert.ok(Math.abs(peak(f.light[k]) - (day * bins) / days) < 1)
    }
  }
  assert.ok(peak(scene(0.6, [note('melody', 1200)]).light[4]) > peak(scene(0.6, [note()]).light[4]))
})

test('Each gesture travels clockwise, lifts younger bands and leaves older ones still', () => {
  for (const [j, name] of voices.entries()) {
    const k = j + 1,
      first = scene(0.1, [note(name)]),
      late = scene(0.36, [note(name)])
    const a = peak(late.light[k])
    assert.ok(a > peak(first.light[k]))
    for (let n = 1; n <= 5; n++) {
      assert.equal(late.light[n][a] > 0, n === k)
      assert.equal(late.edge[n][a] > Math.fround(tree.years[n].edge[a]), n >= k)
    }
    const f = scene(0.36, [{ ...note(name), amount: 0.25 }])
    assert.ok(f.edge[k][a] < late.edge[k][a])
  }
  const chord = Array.from({ length: 25 }, () => voices.map((name) => note(name))).flat()
  const { edge } = scene(0.19, chord)
  for (let n = 1; n <= 5; n++)
    for (let i = 0; i < bins; i++) assert.ok(edge[n][i] - edge[n - 1][i] > 22)
})

test('A long note keeps travelling. Changing drift is continuous. A rest clears it.', () => {
  const hit = note()
  assert.equal(scene(2, [hit]), undefined)
  assert.ok(scene(2, [{ ...hit, duration: 3 }]))
  assert.deepEqual(scene(0.5, [hit], 0), scene(0.25, [hit]))
  assert.deepEqual(scene(0.2, [hit], 1.5), scene(0.25, [hit]))
  const draw = movement(tree)
  draw({ t: 0, pulses: [hit] })
  assert.deepEqual(draw({ t: 0.25, values: { drift: 0 } }), scene(0.25, [hit]))
  assert.deepEqual(draw({ t: 0.75, values: { drift: 0 } }), scene(0.5, [hit]))
  assert.equal(
    draw({
      t: 6,
      pulses: [
        { name: 'clock', t: 6 },
        { ...note(), amount: 0 },
      ],
    }),
    undefined,
  )
})

test('Unpitched notes visit real gold. Reduced motion leaves every boundary stationary.', () => {
  const draw = movement(tree, true)
  for (const [j, m] of tree.marks.filter((m) => m.k === 4 && m.gold).entries()) {
    const t = 3 * j
    const f = draw({ t: t + 0.2, pulses: [{ name: 'melody', amount: 1, t }] })
    assert.ok(Math.abs(peak(f.light[4]) - m.turn * bins) < 1)
    for (const [k, row] of f.edge.entries())
      assert.deepEqual(row, new Float32Array(tree.years[k].edge))
  }
})

test('The pixels survive dropped frames and restore on reset, seek and release', () => {
  let image
  const draw = studies[0].paint({
    createImageData(w, h) {
      return { data: new Uint8ClampedArray(w * h * 4) }
    },
    putImageData(im) {
      image = im.data
    },
  })
  draw({ t: 0 })
  const still = image.slice()
  const pulses = voices.map((name, i) => note(name, i * 200, i * 0.1))
  for (const p of pulses) draw({ t: p.t, pulses: [p] })
  draw({ t: 0.5 })
  const sounding = image.slice()
  assert.notDeepEqual(sounding, still)
  draw({ t: 0 })
  assert.deepEqual(image, still)
  draw({ t: 0.5, reset: true, resetAt: 0, pulses })
  assert.deepEqual(image, sounding)
  draw({ t: 5 })
  assert.deepEqual(image, still)
})
