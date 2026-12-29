import test from 'node:test'
import assert from 'node:assert/strict'
import { plate, harmonium, side } from './harmonium.js'
import { combinePictures } from './canvas.js'
import { pictureFor, studyInfo, placardFor } from './stray-signals.js'

const hit = (name, t = 0, pitch = 0) => ({ name, t, pitch, amount: 1 })
const seed = (line) => line.points[line.seed]
const frame = (t, pulses = [], reset = false) =>
  pictureFor(studyInfo('Harmonium'), t, pulses, {}, reset)
function phrase(late) {
  const sheet = plate()
  const send = (...args) => sheet.strike(hit(...args))?.group
  send('chord')
  const bass = send('bass')
  const before = JSON.stringify(bass.lines)
  if (!late) send('drum', 0.9)
  const d = send('melody', 1, 200)
  if (late) send('drum', 1.1)
  const a = send('melody', 2, 900)
  const arp = send('pluck', 2.5, 200)
  assert.equal(JSON.stringify(bass.lines), before)
  return { bass, d, a, arp }
}

test('moving a drum across D turns exactly one group, from D to A, and keeps prior ink', () => {
  const first = phrase(false),
    second = phrase(true)
  assert.deepEqual(first.bass, second.bass)
  assert.deepEqual([first.d.turn, first.a.turn, first.arp.turn], [true, false, false])
  assert.deepEqual([second.d.turn, second.a.turn, second.arp.turn], [false, true, false])
  const left = seed(first.d.spine),
    right = seed(second.d.spine)
  assert.deepEqual([left.x, left.y], [right.x, right.y])
  assert.ok(Math.abs(left.dx * right.dx + left.dy * right.dy) < 1e-9)
  assert.notEqual(first.d.spine.ink, first.bass.spine.ink)
  assert.notEqual(first.d.spine.ink, first.arp.spine.ink)
})

test('a chord restores a field, including octave equivalents, without removing earlier lines', () => {
  const sheet = plate()
  const bass = () => sheet.strike(hit('bass')).group
  const opening = bass()
  sheet.strike(hit('chord', 1, 500))
  const away = bass()
  sheet.strike(hit('chord', 2, -1200))
  const home = bass()
  assert.equal(away.root, 5)
  assert.equal(home.root, opening.root)
  assert.notDeepEqual(seed(home.spine), seed(opening.spine))
  assert.equal(sheet.count, 3)
  const fresh = plate()
  fresh.strike(hit('chord', 0, 500))
  fresh.strike(hit('chord', 1, 1200))
  assert.deepEqual(fresh.strike(hit('bass')).group, opening)
})

test('pitch locates different stations on the same bass contour and all lines taper', () => {
  const draw = (pitch) => {
    const sheet = plate()
    sheet.strike(hit('bass'))
    return sheet.strike(hit('melody', 1, pitch)).group
  }
  const d = draw(200)
  const a = draw(900)
  assert.deepEqual(d, draw(1400))
  const s = seed(d.spine),
    t = seed(a.spine)
  assert.ok(Math.hypot(s.x - t.x, s.y - t.y) > side / 5)
  for (const { points } of d.lines) {
    const radius = (p) => Math.hypot(p.nx, p.ny)
    assert.ok(radius(points[0]) < 1e-6 && radius(points.at(-1)) < 1e-6)
    assert.ok(radius(points[Math.floor(points.length / 2)]) > 0.2)
  }
})

test('open strokes reach both edges and a closed path stops at its own ink', () => {
  const stroke = (name) => plate().strike(hit(name), 0).group.spine.points
  const open = stroke('pluck')
  for (const { x, y } of [open[0], open.at(-1)]) {
    const edge = Math.min(x, y, side - x, side - y)
    assert.ok(edge > 0 && edge < 6)
  }
  const loop = stroke('bass')
  const first = loop[0],
    last = loop.at(-1)
  assert.ok(Math.hypot(first.x - last.x, first.y - last.y) < 8)
  assert.ok(loop.some((p) => Math.hypot(first.x - p.x, first.y - p.y) > side / 4))
})

test('drums wait across chord and clock changes, and breadth only affects new neighbours', () => {
  const p = plate()
  p.strike({ name: 'clock', t: 0 })
  p.strike(hit('drum'))
  p.strike(hit('drum'))
  p.strike(hit('chord', 0.1, 500))
  p.strike({ name: 'clock', t: 0.125, beats: 0.25 })
  const { group: one } = p.strike(hit('bass', 0.2), 0)
  const { group: many } = p.strike(hit('pluck', 0.4), 1.5)
  assert.equal(one.root, 5)
  assert.equal(one.turn, true)
  assert.equal(one.beat, 0.5)
  assert.equal(one.lines.length, 1)
  assert.equal(many.turn, false)
  assert.ok(many.lines.length > 1)
})

// Hash the actual filled polygons. A worker may receive several frames as
// one batch. The order of disjoint pieces of ink can differ between paints.
function page(reduced = false) {
  let strokes = [],
    path
  const ctx = {
    fillRect() {
      strokes = []
    },
    beginPath() {
      path = 0
    },
    moveTo(x, y) {
      this.lineTo(x, y)
    },
    lineTo(x, y) {
      path =
        (Math.imul(path, 31) + Math.round(1000 * x) + Math.imul(7919, Math.round(1000 * y))) | 0
    },
    fill() {
      strokes.push(this.fillStyle + path)
    },
  }
  const draw = harmonium(ctx, reduced)
  return (picture) => {
    draw(picture)
    return strokes.slice().sort()
  }
}

test('pauses hold, rests finish, and batched attacks produce the same ink as reduced motion', () => {
  const start = frame(0, [hit('chord'), hit('bass')], true)
  const middle = frame(0.25, [hit('drum', 0.1), hit('melody', 0.2, 200)])
  const end = frame(0.45, [hit('melody', 0.4, 900)])
  const draw = page()
  draw(start)
  draw(middle)
  const moving = draw(end)
  assert.deepEqual(draw(frame(0.45)), moving)
  const finished = draw(frame(4))
  assert.ok(finished.length > moving.length)
  assert.deepEqual(draw(frame(40)), finished)
  const merged = [start, middle, end].reduce(combinePictures)
  const batched = page()
  assert.deepEqual(batched(merged), moving)
  assert.deepEqual(batched(frame(4)), finished)
  const still = page(true)
  assert.deepEqual(still(merged), finished)
  assert.deepEqual(still(frame(42)), finished)
  assert.equal(draw(frame(0, [], true)).length, 0)
})

test('a busy sheet makes room in order, keeps responding and bounds its working set', () => {
  const sheet = plate()
  let lifted = 0
  for (let i = 0; i < 420; i++) {
    if (i % 24 === 0) sheet.strike(hit('chord', i, 100 * ((i / 24) % 12)))
    if (i % 7 === 0) sheet.strike(hit('drum', i))
    const part = ['bass', 'melody', 'pluck'][i % 3]
    const { group, retired } = sheet.strike(hit(part, i, 100 * ((i * 7) % 12)))
    assert.ok(group.lines.length)
    for (const old of retired) assert.equal(old.index, lifted++)
    assert.ok(sheet.count <= 240 && sheet.coverage < 1)
  }
  assert.ok(lifted > 0)
  assert.equal(sheet.count, 420 - lifted)
})

test('the placard distinguishes Palmer’s method from the JavaScript interpretation', () => {
  const card = placardFor('Harmonium')
  assert.equal(card.artist, 'Jeff Palmer')
  assert.equal(card.date.value, '2022-06-30')
  assert.equal(card.href, 'https://jpalmer.dev/2022/07/harmonium/')
  assert.equal(card.code.original.files.length, 0)
  assert.ok(card.code.adaptation.byLanguage.JavaScript > 0)
  assert.equal(studyInfo('Harmonium').credit.relation, 'interpretation')
})
