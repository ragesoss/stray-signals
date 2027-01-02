import test from 'node:test'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { listener, loopScore } from './listen.js'
import { edition, pulse, coverHost } from './mode-collapse.js'
import { bends } from './bends.js'
import { opening } from './opening.js'
import { openingPNG, mountStudy } from './study.js'

const asset = (name) => readFileSync(new URL('./spindle/' + name, import.meta.url))
const bank = JSON.parse(asset('profiles.json'))
const gains = JSON.parse(asset('bends.json'))
test('the vendored Spindle inputs and notices match the reviewed release', () => {
  const pins = readFileSync(new URL('./inputs.sha256', import.meta.url), 'utf8')
  for (const line of pins.trim().split('\n')) {
    const [hash, name] = line.split('  ')
    if (['model.json', 'weights.bin', 'conv.c', 'conv.wasm'].includes(name)) continue
    assert.equal(createHash('sha256').update(asset(name)).digest('hex'), hash, name)
  }
})
const score = {
  beats: 4,
  notes: [
    [0, 1, 0],
    [1, 1, 200],
    [3, 1, 700],
  ],
}
const at = (p, n, l = 1) => ({
  name: 'melody',
  position: p,
  pitch: n,
  length: l,
  t: p * 0.4,
  amount: 1,
})
const tick = (p) => ({ name: 'clock', position: p, t: p * 0.4 })
const play = (ps = [], written = score) => {
  const line = listener({ written, secondsPerBeat: 0.4 })
  line.hear(ps)
  return line
}
test('an exact repeat, 1 ms jitter, echoes, doubles, loud drums and elapsed time leave no marks', () => {
  const line = play()
  for (let k = 0; k < 3; k++) {
    const p = k * 4
    line.hear([
      at(p, 0),
      tick(p + 1),
      at(p + 1.0025, 200),
      tick(p + 2),
      { ...at(p + 2, 1800), ghost: true },
      { ...at(p + 2.1, 2000), double: true },
      { name: 'drum', amount: 1, t: (p + 2.3) * 0.4 },
      at(p + 3, 700),
      tick(p + 4),
    ])
    const s = line.at((p + 4) * 0.4)
    assert.equal(s.hit + s.amount, 0)
    assert.deepEqual(bends(s, {}), {})
  }
  assert.equal(line.at(500).amount, 0)
})
test('a missed note becomes knowable only after its slot. Written silence is different', () => {
  const line = play([at(0, 0), tick(1)])
  assert.equal(line.at(0.4).amount, 0)
  line.hear([tick(1.25)])
  assert.ok(line.at(0.58).hit > 0)
  assert.equal(line.at(1).marks[0].value, -1)
  const insert = play([at(0, 0), at(1, 200), at(2, 500)])
  assert.equal(insert.at(1).marks[0].value, 1)
  const late = play([at(0, 0), at(1.2, 200)])
  assert.ok(late.at(0.6).amount > 0)
})
test('shortening a held note first changes the image on release', () => {
  const line = play([at(0, 0, 0.5), tick(0.25)])
  assert.equal(line.at(0.19).amount, 0)
  line.hear([tick(0.5)])
  assert.ok(line.at(0.22).amount > 0)
})
test('a confirmed alteration does not accumulate and playing home clears it', () => {
  const line = play([at(0, 0), at(1, 300), at(3, 700)])
  const first = line.at(1.2)
  assert.ok(first.amount > 0)
  assert.ok(first.hit > 0)
  line.hear([at(4, 0), at(5, 300), at(7, 700)])
  const next = line.at(3)
  assert.equal(first.amount, next.amount)
  assert.deepEqual(first.marks, next.marks)
  assert.deepEqual(line.at(3), next)
  assert.equal(line.at(3.5).hit, 0)
  assert.ok(line.at(3.5).amount > 0)
  const other = play([at(0, 0), at(1, 100), at(3, 700)]).at(3)
  assert.equal(other.amount, next.amount)
  assert.notDeepEqual(other.marks, next.marks)
  line.hear([at(8, 0), at(9, 200), at(11, 700)])
  assert.equal(line.at(8).amount + line.at(8).hit, 0)
})
test('a canonical pickup stays first in the seed and moves to the end for playback', () => {
  const notes = [[-1, 1, 400], ...score.notes.slice(0, 2)]
  const song = { beats: 4, notes }
  assert.deepEqual(loopScore(song).notes, [
    [0, 1, 0],
    [1, 1, 200],
    [3, 1, 400],
  ])
  const { z, weights } = opening(bank, song)
  assert.equal(z.length, 128)
  assert.ok(z.every(Number.isFinite))
  assert.equal(weights.length, 16)
  assert.ok(Math.abs(weights.reduce((a, b) => a + b, 0) - 1) < 1e-12)
  assert.throws(() => opening(bank, { beats: 4, notes: [] }), RangeError)
  const moved = { beats: 4, notes: notes.map(([a, d, p]) => [a, d, p + 700]) }
  assert.deepEqual(opening(bank, song), opening(bank, moved))
  assert.notDeepEqual(opening(bank, song), opening(bank, loopScore(song)))
})

test('Spindle uses the calibrated turn and restores both layers without drift', () => {
  // The collection's first affected slot is 409 modulo 384.
  const marks = [{ start: 25 / 384, width: 1 / 384 }]
  const state = { marks, deep: { marks }, position: 26 / 384, hit: 1, bass: 0, chord: 0 }
  const both = bends(state, {}, gains)
  assert.equal(both.shape, 0.004214792240379512)
  assert.equal(both.ink, -0.08215215676948502)
  assert.deepEqual(bends(state, { mode: 'memory' }, gains), { shape: both.shape, ink: 0 })
  assert.deepEqual(bends(state, { mode: 'recent' }, gains), { shape: 0, ink: both.ink })
  const loud = { ...state, bass: 1, sound: new Int8Array(160).fill(80) }
  assert.notEqual(bends(loud, {}, gains).ink, both.ink)
  assert.deepEqual(bends(loud, { steer: false }, gains), both)
  assert.deepEqual(bends({ ...loud, marks: [] }, {}, gains), {})
  assert.deepEqual(bends(state, {}, gains), both)
})
test('changing tempo does not change the two bends at the same written position', () => {
  const start = play([at(0, 0), at(1, 400), tick(2)]).at(0.8)
  const slow = play([at(0, 0), at(1, 400), tick(2)].map((p) => ({ ...p, t: p.t * 4 }))).at(3.2)
  assert.deepEqual(bends(start, {}, gains), bends(slow, {}, gains))
})

test('a Mode Collapse take keeps its edition, ignores future notes and resets on seek and stop', () => {
  const current = {
    beats: 4,
    metre: 4,
    notes: [{ beat: 0, beats: 1, midi: 57 }, { how: 'double' }],
  }
  const s = edition({ current }, 9)
  const host = coverHost()
  host.setScore(s)
  host.play()
  const event = { kind: 'melody', t: 0, line: { bar: 0, k: 0, midi: 59, length: 4 } }
  assert.equal(pulse({ ...event, double: true }, s), undefined)
  host.frame(0, [event, { ...event, t: 1, line: { ...event.line, k: 4 } }])
  assert.deepEqual(host.melody.played.notes, [[0, 1, 200]])
  host.setScore({ ...s, written: score })
  assert.deepEqual(host.melody.written.notes, [[0, 1, 0]])
  host.frame(0, [], { seek: true })
  assert.deepEqual(host.melody.played.notes, [[0, 1, 0]])
  host.stop()
  assert.deepEqual(host.melody.written.notes, score.notes)
  host.dispose()
  assert.equal(host.melody, null)
  assert.equal(host.restore(null), false)
})

function browser(t) {
  t.after(() => {
    for (const key of ['document', 'Worker', 'ImageData']) delete globalThis[key]
  })
  const jobs = [],
    workers = []
  const root = {
    append() {},
    remove() {},
    setAttribute() {},
    getContext() {
      return { putImageData() {}, clearRect() {} }
    },
  }
  globalThis.document = { createElement: () => root }
  globalThis.ImageData = class {}
  globalThis.Worker = class {
    constructor() {
      workers.push(this)
    }
    postMessage(job) {
      jobs.push(job)
    }
    terminate() {
      this.dead = true
    }
    answer(data) {
      this.onmessage({ data })
    }
  }
  return { jobs, workers, root }
}

test('one outstanding draw, one pending update, a quiet repeat and no stale results', (t) => {
  const { jobs, workers, root } = browser(t)
  const prints = []
  const view = mountStudy(root, 'Evolving covers', {
    melody: { written: score },
    reducedMotion: false,
    onPaint: (_, m) => prints.push(m.t),
  })
  const [worker] = workers
  const clean = { opening: new Uint8ClampedArray(4) }
  worker.answer(clean)
  view.frame(0, [at(0, 100)])
  view.frame(1, [at(1, 300)])
  worker.answer({ pixels: clean.opening })
  assert.equal(jobs.length, 2)
  view.frame(7, [])
  assert.equal(jobs.at(-1).t, 7)
  view.frame(14, [at(3, 500)])
  view.frame(21, [at(4, 100), at(5, 300), at(7, 700)])
  assert.equal(jobs.length, 3)
  worker.answer({ pixels: clean.opening })
  assert.equal(jobs.at(-1).t, 21)
  worker.answer({ pixels: clean.opening })
  view.frame(29, [at(8, 100), at(9, 300), at(11, 700)])
  assert.equal(jobs.length, 4)
  view.frame(30, [at(12, 400)])
  view.setMelody({ written: score })
  worker.answer({ pixels: clean.opening })
  assert.deepEqual(prints, [undefined, 0, 7, 21])
  worker.answer(clean)
  view.dispose()
  assert.ok(worker.dead)
  assert.equal(view.melody, null)
})

test('export releases its worker on failure and a blocked worker rejects cleanly', async (t) => {
  const { workers } = browser(t)
  const pending = openingPNG(score)
  workers[0].answer({ error: 'offline' })
  await assert.rejects(pending, /offline/)
  assert.ok(workers[0].dead)
  globalThis.Worker = class {
    constructor() {
      throw Error('blocked')
    }
  }
  await assert.rejects(openingPNG(score), /blocked/)
  const host = coverHost({ reducedMotion: false, onError: () => host.dispose() })
  host.setScore({ written: score })
  host.restore(document.createElement('div'))
  await Promise.resolve()
  assert.equal(host.melody, null)
})
