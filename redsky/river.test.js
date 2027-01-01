import assert from 'node:assert/strict'
import test from 'node:test'
import { conductor } from './current.js'
import { height, span, stride, strip } from './landscape.js'
import { river } from './river.js'
import { landscape } from '../upstream/shan-shui/landscape.js'

test('Huang’s generator has a private random stream and extends the original view', () => {
  const original = Math.random
  let count = 0
  const g = landscape('2018', () => '@' + count++ + ' ')
  g.chunkloader(0, g.MEM.windx)
  // The artist's first viewport, before the 257 x 257 paper samples.
  assert.equal(g.MEM.chunks.length, 144)
  assert.equal(count, 48942)
  const edge = g.MEM.xmax
  g.chunkloader(0, edge + 1500)
  assert.ok(g.MEM.xmax > edge + 1500)
  assert.ok(g.MEM.chunks.some((c) => c.x > edge))
  assert.equal(Math.random, original)
})

test('a returning chord revisits the same palette, including another voicing', () => {
  const director = conductor()
  const ids = [
    [0, 400, 700],
    [0, 400, 700, 1000],
    [0, 700, 400],
    [500, 900, 0],
  ].map((tones, t) => {
    director.hear({ name: 'chord', t, tones })
    return director.pick('chord')
  })
  assert.deepEqual(ids, [0, 1, 0, 2])
  assert.equal(director.pick('phrase'), 0)
})

test('the recording follows persistent changes and allows a stretch to establish itself', () => {
  const director = conductor()
  const ids = [
    [0, 100],
    [0.7, 400],
    [2.7, 400],
    [6, 1300],
  ].map(([t, pitch]) => {
    director.hear({ name: 'chord', t, pitch })
    return director.pick('chord')
  })
  assert.deepEqual(ids, [0, 0, 1, 0])
})

test('only sounding notes revise a phrase and the contour changes the choice', () => {
  const lead = (sign) => {
    const director = conductor()
    director.hear({ name: 'clock', t: 900 })
    for (let i = 0; i < 60; i++) director.hear({ name: 'melody', amount: 0, t: i })
    assert.equal(director.number, 1)
    for (let i = 0; i < 28; i++) director.hear({ name: 'melody', t: i / 4, pitch: sign * i * 100 })
    assert.equal(director.number, 2)
    const next = director.pick('phrase')
    assert.notEqual(next, 0)
    director.hear({ name: 'clock', t: 500 })
    assert.equal(director.pick('phrase'), next)
    return next
  }
  assert.notEqual(lead(1), lead(-1))
})

const keys = ['Hokusai2', 'Hokusai1', 'VanGogh', 'Sunset']
const n = stride * height
function fill(r, g, b) {
  const data = new Uint8ClampedArray(4 * n)
  for (let i = 0; i < n; i++) data.set([r, g, b, 255], i * 4)
  return data
}
const tile = {
  blank: fill(244, 230, 212),
  opening: fill(143, 132, 118),
  layers: fill(120, 0, 0),
  lineAt: new Uint8Array(n).fill(80),
  paintAt: new Uint8Array(n).fill(60),
  washes: [fill(65, 154, 182), fill(218, 97, 69), fill(70, 154, 95), fill(210, 148, 98)],
}
function setup(film) {
  film?.clear()
  const r = river(keys, film)
  for (let start = 0; start < 6 * strip; start += strip) r.append({ start, tile })
  r.advance({ t: 0, x: 0 })
  return r
}
function read(r, original = false) {
  const bytes = new Uint8ClampedArray(4 * span * height)
  r.show(bytes, original)
  return bytes
}
const rgb = (pic, x) => Array.from(pic.slice(x * 4, x * 4 + 3))

test('blank paper precedes ink, paint stays in place, and the next section takes new pigment', () => {
  const r = setup()
  const before = read(r)
  assert.deepEqual(rgb(before, span - 1), [244, 230, 212])
  assert.deepEqual(rgb(before, 735), [143, 132, 118])
  assert.deepEqual(rgb(read(r, true), 100), [143, 132, 118])
  assert.ok(before[2] > before[0])
  r.advance({ t: 0, x: 0, pulses: [{ t: 0, x: 0, name: 'well', id: 1 }] })
  assert.deepEqual(read(r), before)
  r.advance({ t: 3, x: 120 })
  const next = read(r)
  assert.deepEqual(rgb(next, 150), rgb(before, 270))
  const [red, , blue] = rgb(next, 544)
  assert.ok(red > blue)
  r.advance({ t: 4, x: 160, pulses: [{ t: 4, x: 160, name: 'melody', pitch: 300 }] })
  const wet = read(r)
  assert.notDeepEqual(rgb(wet, 165), rgb(before, 325))
  r.advance({ t: 4.1, x: 164, pulses: [{ t: 4.1, x: 164, name: 'bass', pitch: 0 }] })
  assert.ok(r.film.picked > 0)
  r.advance({ t: 19, x: 760 })
  assert.equal(r.distance, 760)
  const account = r.film.account()
  for (const [i, row] of account.rows.entries())
    assert.ok(Math.abs(row.error - r.retired[i]) < 1e-4, row.name)
  assert.equal(r.film.drySpots, r.film.dry.filter((m) => m > 0).length)
})

test('one batched frame and many fractional moves give the same visible painting', () => {
  let r = setup()
  const pulses = [
    { t: 0.25, x: 8, name: 'well', id: 2 },
    { t: 0.4375, x: 14, name: 'melody', pitch: 500 },
    { t: 1, x: 32, name: 'bass', pitch: 900 },
  ]
  r.advance({ t: 1.5, x: 48, pulses })
  const reference = read(r)
  r = setup(r.film)
  for (let i = 1; i <= 96; i++)
    r.advance({ t: i / 64, x: i / 2, pulses: pulses.filter((p) => p.t === i / 64) })
  assert.deepEqual(read(r), reference)
})
