import assert from 'node:assert/strict'
import test from 'node:test'
import { conductor } from './current.js'
import { Oil } from '../upstream/redsky/site/lib/oil/oil.js'
import { noise } from '../upstream/redsky/site/lib/base/math.js'
import { splitTile } from './mount.js'
import { height, margin, span, stride, strip, unmarked } from './landscape.js'
import { river } from './river.js'
import { maxDelay, passWidth, washPath } from './strokes.js'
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
  ahead: fill(244, 230, 212).slice(0, 4 * (unmarked + margin) * height),
  opening: fill(143, 132, 118),
  layers: fill(120, 0, 0),
  lineAt: new Uint8Array(n).fill(80),
  paintAt: new Float32Array(n).fill(60),
  load: new Uint8Array(n).fill(204),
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

test('the brush keeps moving while the next drawing is still beyond the blank edge', () => {
  const r = river(keys)
  for (let start = 0; start < span; start += strip) r.append({ start, tile })
  r.advance({ t: 0, x: 0 })
  r.advance({ t: unmarked / 32, x: unmarked })
  const before = new Uint8ClampedArray(4 * (span + margin) * height)
  r.show(before)
  assert.deepEqual(rgb(before, span + margin - 1), [244, 230, 212])
  r.append({ start: span, tile })
  const after = new Uint8ClampedArray(before.length)
  r.show(after)
  assert.deepEqual(before, after)
})

test('the wash crosses the paper in both directions with fresh paint on every half-pixel of travel', () => {
  const width = span - strip
  const path = washPath(height, width, noise(2018))
  const start = width - 1 - maxDelay
  const length = maxDelay + 2 * passWidth
  const delay = new Float32Array(length)
  const load = new Uint8Array(length)
  const empty = new Uint8Array(length * 4)
  const counts = new Uint32Array(passWidth * 4)
  const sums = new Uint32Array(counts.length)
  for (let y = 0; y < height; y++) {
    path(y, start, start + length, delay, load, empty, empty, empty, 0)
    for (let i = 0; i < length; i++) {
      const bin = Math.floor(2 * (i - maxDelay + delay[i]))
      if (bin >= 0 && bin < counts.length) {
        counts[bin]++
        sums[bin] += y
      }
    }
  }
  assert.ok(counts.every((n) => n > 0 && n < height))
  const center = (bin) => sums[bin] / counts[bin]
  assert.ok(center(passWidth / 2) < height / 3)
  assert.ok(center(1.5 * passWidth) > (2 * height) / 3)
  assert.ok(center(2.5 * passWidth) > (2 * height) / 3)
  assert.ok(center(3.5 * passWidth) < height / 3)
  // A new terrain strip can begin in the middle of a stroke.
  const tail = delay.slice(100)
  path(height - 1, start + 100, start + length, delay, load, empty, empty, empty, 0)
  assert.deepEqual(delay.slice(0, tail.length), tail)
})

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
  const film = r.film
  const onset = film.picked
  r.advance({ t: 4.4, x: 176, pulses: [{ t: 4.4, x: 176, name: 'bass', pitch: 0 }] })
  assert.equal(film.picked, onset)
  r.advance({ t: 5.25, x: 210 })
  assert.ok(r.film.picked > 0)
  r.advance({ t: 19, x: 760 })
  assert.equal(r.distance, 760)
  const account = r.film.account()
  for (const [i, row] of account.rows.entries())
    assert.ok(Math.abs(row.error - r.retired[i]) < 1e-4, row.name)
  assert.equal(r.film.drySpots, r.film.dry.filter((m) => m > 0).length)
})

test('a melody leaves a growing trail, and holding the paper finishes the brush', () => {
  const r = setup()
  const before = read(r)
  const note = { t: 0, x: 0, name: 'melody', pitch: 300 }
  r.advance({ t: 0, x: 0, pulses: [note] })
  function changedRows() {
    const pic = read(r)
    let count = 0
    for (let y = 0; y < height; y++) {
      const start = (y * span + 70) * 4
      if (pic.subarray(start, start + 180 * 4).some((v, i) => before[start + i] !== v)) count++
    }
    return count
  }
  let touched = changedRows()
  assert.ok(touched <= 1)
  for (const t of [0.12, 0.24, 0.36, 0.48]) {
    r.advance({ t, x: 0 })
    const more = changedRows()
    assert.ok(more > touched && more - touched < height / 6)
    touched = more
  }
  const stop = { name: 'speed', t: 0.48, x: 0, stationary: true }
  r.advance({ t: 0.5, x: 0, pulses: [stop], stationary: true })
  assert.ok(changedRows() > touched)
  const fixed = read(r)
  r.advance({ t: 1, x: 0, stationary: true })
  assert.deepEqual(read(r), fixed)
  r.advance({ t: 1, x: 0, stationary: true, pulses: [{ ...note, t: 1 }] })
  const repaint = read(r)
  assert.notDeepEqual(repaint, fixed)
  r.advance({ t: 2, x: 0, stationary: true })
  assert.deepEqual(read(r), repaint)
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

test('independent bands match a full painting across the seam, including wet strokes and the paper margin', () => {
  const whole = setup()
  const rows = height / 3
  const pieces = splitTile(tile, 3)
  const bands = pieces.map((part, i) => {
    const r = river(keys, new Oil(span - strip, rows), i * rows)
    for (let start = 0; start < 5 * strip; start += strip) r.append({ start, tile: part })
    return r
  })
  const w = span + margin
  const full = new Uint8ClampedArray(w * height * 4)
  const output = full.slice()
  for (const [t, x, name] of [
    [0, 0, 'melody'],
    [0.08, 3, 'bass'],
    [0.1, 4, 'melody'],
    [0.2, 6, 'well'],
    [0.4, 13, 'bass'],
    [10, 320, 'melody'],
    [10.1, 323, 'bass'],
  ]) {
    const frame = { t, x, pulses: [{ t, x, name, id: 2, amount: 0.8 }] }
    whole.advance(frame)
    whole.show(full)
    for (const [i, band] of bands.entries()) {
      band.advance(frame)
      band.show(output.subarray(i * w * rows * 4, (i + 1) * w * rows * 4))
    }
    assert.deepEqual(output, full)
    assert.deepEqual(rgb(output, w - 1), [244, 230, 212])
  }
})
