import test from 'node:test'
import assert from 'node:assert/strict'
import { Flight, Sheets } from './swirl.js'
import { gliderClock, outsiders, pencilClock, quartetMove } from './art.js'
import { pictureFor, studies, studyInfo } from './stray-signals.js'

test('saved v0.2 names resolve to the replacement studies without duplicating the catalogue', () => {
  for (const [old, name] of [
    ['Tidal', 'Glider'],
    ['Epicycle', 'In Passing'],
  ]) {
    assert.equal(studyInfo(old), studyInfo(name))
    assert.equal(studyInfo(old).name, name)
    assert.ok(!studies.includes(old))
  }
})

test('Glider reproduces both queues, the table at 21 and the fifth call of 68', () => {
  for (const turned of [false, true]) {
    let field = Flight.opening(turned)
    const calls = []
    for (let i = 0; i < 4; i++) {
      const { word, after } = Flight.move(field)
      calls.push(word)
      field = after
    }
    assert.deepEqual(calls, [8n, 8n, 13n, 13n])
    assert.deepEqual(
      field,
      turned
        ? { table: null, seated: null, queue: [[39n, 29n]] }
        : {
            table: 21n,
            seated: null,
            queue: [
              [8n, 5n],
              [5n, 8n],
            ],
          },
    )
    calls.push(turned ? 68n : 13n)
    const at = gliderClock(turned)(7.8)
    assert.deepEqual(at.words, calls)
    assert.equal(at.frame.table, field.table)
    assert.ok(at.paths.length <= 4)
  }
})

const stable = Object.freeze([0, 400, 700])
const note = (pitch, t = 0, name = 'melody') => ({ pitch, t, name })
function changes(name, pulses, options = {}) {
  const frame = pictureFor(
    studyInfo(name),
    12,
    pulses,
    { stablePitches: stable, ...options },
    false,
  )
  return outsiders(frame)
}

test('only out-of-set pitched attacks break a rule, including across the octave boundary', () => {
  const inputs = [0, 25, 1200, -500, 1600, 1175, -26, 600, NaN].map((p) => note(p))
  inputs.push({ name: 'bass' }, note(600, 13), note(600, 0, 'drum'), { ...note(600), amount: 0 })
  for (const name of ['Glider', 'In Passing']) {
    const pitches = (options) => changes(name, inputs, options).map((p) => p.pitch)
    assert.deepEqual(pitches(), [-26, 600])
    assert.deepEqual(pitches({ tolerance: 0 }), [25, 1175, -26, 600])
    assert.deepEqual(pitches({ stablePitches: [] }), [])
    assert.deepEqual(pitches({ stablePitches: [NaN] }), [])
    assert.deepEqual(pitches({ stablePitches: undefined }), [])
    assert.deepEqual(pitches({ stablePitches: [...stable, 600], tolerance: 30 }), [])
  }
})

test('one outside cluster turns a guest, another mirrors a survivor and creates a different table', () => {
  const inKey = changes('Glider', [note(1200), note(400), note(700)])
  assert.equal(gliderClock()(7.8, inKey).frame.table, 21n)
  const first = changes('Glider', [note(600, 1), note(600, 2)])
  assert.equal(gliderClock(true)(7.8, first).frame.table, 21n)
  const second = changes('Glider', [note(600, 8.1)])
  const advance = gliderClock()
  const alone = advance(7.8, first, 7.8)
  assert.equal(alone.frame.table, null)
  assert.equal(alone.words.at(-1), 68n)
  const together = advance(3.2, second, 11)
  assert.equal(together.frame.table, 282n)
  const skipped = gliderClock()(11, [...first, ...second])
  assert.deepEqual(skipped.words, together.words)
  assert.deepEqual(skipped.frame, together.frame)
  assert.equal(advance(6).frame.table, 457n)
})

test('the four sheets have seven pencils, only Five rubs at 60 and all write again at 120', () => {
  for (const [n, count, length] of [
    [3, 1, 6],
    [4, 2, 6],
    [5, 1, 20],
    [6, 3, 10],
  ]) {
    const { map } = Sheets.model(n)
    assert.equal(map.faces.length, count)
    for (const walk of map.faces) {
      assert.equal(walk.length, length)
      assert.deepEqual(Sheets.state(length, 60), { distance: 0, rubbing: n === 5 })
      assert.deepEqual(Sheets.state(length, 120), { distance: 0, rubbing: false })
    }
  }
  for (const moves of [60, 120]) {
    const seconds = (moves - 8.43) * 1.45
    assert.ok(Math.abs(quartetMove(seconds) - moves) < 1e-10)
  }
})

test('one outside pitch changes exactly one pencil, with onset, memory and an opposite bass gesture', () => {
  const at = pencilClock()
  const ordinary = changes('In Passing', [note(400), note(-500)])
  const early = changes('In Passing', [note(600, 1)])
  const late = changes('In Passing', [note(1800, 4, 'bass')])
  assert.deepEqual(at(1, [...ordinary, ...early]), pencilClock()(1))
  const midway = at(1.6)
  assert.ok(midway[6] > midway[0] && midway[6] < quartetMove(1.6, 1.5))
  const separated = at(4)
  assert.ok(separated.slice(0, 6).every((m) => m === quartetMove(4)))
  assert.equal(separated[6], quartetMove(4, 1.5))
  assert.deepEqual(pencilClock()(4, early), separated)
  assert.deepEqual(at(6, late), pencilClock()(6))
})

test('focus, pencil selection and stable pitches are isolated from other studies', () => {
  const values = {
    turned: true,
    focus: 4,
    pencil: 3,
    stablePitches: [400, 'bad', 700],
    tolerance: -1,
  }
  const forStudy = (name) => pictureFor(studyInfo(name), 0, [], values, true).values
  assert.deepEqual(forStudy('SF12'), {})
  assert.deepEqual(forStudy('Glider'), { turned: true, stablePitches: [400, 700], tolerance: 0 })
  assert.deepEqual(forStudy('In Passing'), { focus: 4, stablePitches: [400, 700], tolerance: 0 })
  values.focus = 6
  assert.equal(forStudy('In Passing').pencil, 3)
})
