import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pictureFor } from '../frames.js'
import { paintWorkerFrame } from '../canvas.js'
import { sets } from './catalogue.js'
import { studyInfo, studies, collections, collectionInfo, placardFor } from './index.js'
import { length, score } from './score.js'

test('the worker acknowledges the first frame only after the drawing has grown', (t) => {
  const saved = Object.getOwnPropertyDescriptor(globalThis, 'self')
  t.after(() => {
    if (saved) Object.defineProperty(globalThis, 'self', saved)
    else delete globalThis.self
  })
  const seen = []
  globalThis.self = { postMessage: (msg) => seen.push(msg) }
  let ms = 0,
    resume
  t.mock.method(performance, 'now', () => ms)
  t.mock.method(globalThis, 'setTimeout', (fn, delay, ...args) => {
    resume = () => fn(...args)
  })
  function* grow() {
    seen.push('start')
    ms += 30
    yield
    seen.push('finish')
  }
  const draw = ({ t }) => {
    seen.push(t)
  }
  draw.opening = grow()
  paintWorkerFrame(draw, { t: 0.1 })
  assert.deepEqual(seen, ['start'])
  resume()
  paintWorkerFrame(draw, { t: 0.4 })
  assert.deepEqual(seen, ['start', 'finish', 0.1, null, 0.4, null])
})

test('every selectable study has a drawing, references and playing instructions', () => {
  assert.ok(sets.size)
  assert.equal(studies.length, new Set(studies).size)
  for (const [collection, entries] of sets) {
    assert.ok(entries.length)
    for (const { name, paint } of entries) {
      const info = studyInfo(name)
      assert.doesNotThrow(() => structuredClone(info))
      assert.equal(info.credit.collection, collection)
      assert.equal(typeof paint, 'function')
      assert.ok(info.height > 0 && info.width > 0)
      for (const field of ['artist', 'license', 'code', 'description', 'response'])
        assert.ok(info[field]?.trim(), name + ' ' + field)
      for (const field of ['href', 'source']) assert.equal(new URL(info[field]).protocol, 'https:')
      if (info.patterns) {
        assert.equal(info.patterns.length, new Set(info.patterns).size)
        const [from, to] = info.patterns
        const pattern = { from, to, mix: 0.37 }
        assert.deepEqual(pictureFor(info, 0, [], { pattern }).values.pattern, pattern)
      }
    }
  }
})
test('the room credits each source print and both performances of Licium', () => {
  const counts = {
    Harmongraph: 8,
    Licium: 2,
    Constraints: 8,
    Kaleidoblot: 6,
    Fractals: 3,
    Systems: 10,
    Gȧrt: 6,
    'Autumn leaves composite': 7,
  }
  assert.deepEqual(collections, Object.keys(counts))
  for (const name of collections) {
    const { pieces } = collectionInfo(name)
    assert.equal(pieces.length, counts[name], name)
    const sources = new Set()
    for (const { study, pattern, placard } of pieces) {
      assert.equal(placard.credit.collection, name)
      assert.equal(placard.pattern, pattern)
      assert.match(placard.date, /^\d{4}-\d{2}-\d{2}$/, study)
      assert.match(placard.code, /^\d+ (lines of \w+|photographs)/, study)
      sources.add(new URL(placard.source).href)
    }
    const shared = ['Licium', 'Autumn leaves composite'].includes(name)
    assert.equal(sources.size, shared ? 1 : counts[name], name)
  }
})

test('the shared phrase plays five parts and keeps time for a two-bar rest', () => {
  const bpm = 120
  const advance = score()
  const beats = advance(((length - 0.125) * 60) / bpm, bpm).pulses
  const tick = beats.filter((p) => p.name === 'clock')
  assert.equal(
    tick.reduce((n, p) => n + p.beats, 0),
    length,
  )
  const notes = beats.filter((p) => p.name !== 'clock')
  assert.equal(new Set(notes.map((p) => p.name)).size, 5)
  assert.ok(notes.every((p) => Number.isFinite(p.pitch) && p.t < 12))
  const result = advance((0.125 * 60) / bpm, bpm)
  assert.equal(result.beat, 0)
  assert.equal(result.pulses[0].t, 16)
  assert.ok(result.pulses.some((p) => p.name === 'bass'))
})
test('tempo edits change future spacing without dropping or repeating a tick', () => {
  const play = score()
  const clicks = (seconds, bpm) =>
    play(seconds, bpm)
      .pulses.filter((p) => p.name === 'clock')
      .map((p) => p.t)
  assert.deepEqual(clicks(0, 60), [0])
  assert.deepEqual(clicks(0.125, 60), [])
  assert.deepEqual(clicks(0.25, 120), [0.1875, 0.3125])
  assert.deepEqual(clicks(0, 90), [])
})

test('the host can send a direction to a thread and discard unrelated event data', () => {
  const up = { name: 'melody', pitch: 0, direction: 'up', callback: () => {} }
  const down = { name: 'bass', pitch: -800, direction: 'down' }
  const other = { name: 'chord', direction: 'around' }
  const hits = pictureFor(studyInfo('Licium Waves'), 1, [up, down, other], {}).pulses
  assert.deepEqual(
    hits.map((p) => p.direction),
    ['up', 'down', undefined],
  )
  assert.equal(hits[0].pitch, 0)
  assert.doesNotThrow(() => structuredClone(hits))
  assert.equal(pictureFor(studyInfo('Licium'), 1, [up], {}).pulses[0].direction, undefined)
})

test('the eight Harmongraph placards serve both the single works and the cycle', () => {
  const group = collectionInfo('Harmongraph')
  assert.equal(group.pieces.length, 8)
  for (const { pattern, placard } of group.pieces) {
    assert.equal(placard.source, studyInfo('Harmongraph ' + pattern).source)
    assert.equal(placard.code, studyInfo('Harmongraph ' + pattern).code)
  }
  assert.equal(placardFor('Constraints', 'p0'), undefined)
  assert.equal(placardFor('Constraints', 'p2').code, '19 lines of Fennel')
})
