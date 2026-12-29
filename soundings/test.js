import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pictureFor, studyInfo, placardFor } from '../stray-signals.js'
import { raiseIsland } from '../upstream/ruby-trader/docs/js/utilities/island.js'
import { raiseIsland as recorded } from './island.js'
import { mapBuffers } from './relief.js'
import { score, period, seedAt } from './score.js'
import { soundings } from './index.js'

const first = 'Rosa 96419'
const info = studyInfo('Soundings')
const frame = (t, pulses = [], values = {}, reset = false) =>
  pictureFor(info, t, pulses, values, reset)

test('Soundings dates the Ruby experiment and identifies the executable generator separately', () => {
  const card = placardFor('Soundings')
  assert.equal(card.date.value, '2019-04-14')
  assert.equal(card.code.original.byLanguage.Ruby, 42)
  assert.ok(
    card.code.original.files.some((file) => file.name === 'island.js' && file.lines === 552),
  )
  assert.equal(
    card.code.adaptation.files.some((file) => file.name.endsWith('/island.js')),
    false,
  )
  assert.equal(card.collection, null)
  assert.deepEqual(frame(0, [], { seed: '  Isle  ', hold: true, position: 32, drift: 8 }).values, {
    seed: 'Isle',
    hold: true,
    position: 22,
    drift: 1.5,
  })
  assert.deepEqual(frame(0, [], { seed: () => {}, hold: 'true', position: NaN }).values, {
    drift: 1,
  })
  assert.equal(frame(0, [], { seed: 'A'.repeat(120) }).values.seed.length, 100)
})

test('recording a voyage preserves the original game’s land, mesh, rivers and biomes', () => {
  const { ripple, record, ...map } = recorded(first)
  const { ripple: original, ...expected } = raiseIsland(first)
  assert.deepEqual(map, expected)
  assert.equal(ripple(2, 7), original(2, 7))
  assert.equal(
    record.flood.length,
    map.regions.ocean.reduce((n, x) => n + x, 0),
  )
  assert.ok(record.flood.every((i) => map.regions.ocean[i]))
  assert.equal(new Set(record.flood).size, record.flood.length)
  assert.equal(record.plain.length, map.regionGrid.length)
  assert.notDeepEqual(record.plain, map.regionGrid)
  assert.ok(record.drain.length > 0)
  const index = new Map(Array.from(record.drain, (v, i) => [v, i]))
  for (const [cell, i] of index) {
    const down = record.downhill[cell]
    if (index.has(down)) assert.ok(index.get(down) > i)
  }
  const message = { levels: new Uint16Array(1), record }
  const copy = structuredClone(message, { transfer: mapBuffers(message) })
  assert.equal(record.drain.byteLength, 0)
  assert.equal(copy.record.drain.length, index.size)
})

test('only construction reverses, and the next island replaces the old river paths', () => {
  const read = score(false, first)
  assert.equal(read(frame(0)).position, 0)
  assert.equal(read(frame(14)).position, 14)
  assert.equal(read(frame(22)).position, 22)
  assert.equal(read(frame(23.5)).position, 22)
  const back = read(frame(period - 14, [{ name: 'melody', t: 31, pitch: -300 }]))
  assert.equal(back.position, 14)
  assert.equal(back.backwards, true)
  assert.equal(back.trails[0].pitch, 0.75)
  assert.equal(back.now - back.trails[0].t, 0.5)
  assert.notEqual(back.next, first)
  const next = read(frame(period, [{ name: 'pluck', t: 45 }]))
  assert.equal(next.position, 0)
  assert.equal(next.seed, back.next)
  assert.deepEqual(next.trails, [])
  const seek = read(frame(7 * period + 1))
  assert.equal(seek.seed, seedAt(first, 7))
  assert.equal(seek.position, 1)
  assert.deepEqual(read(frame(6)), score(false, first)(frame(6)))
})

test('tempo and timed impulses integrate identically across skipped paints', () => {
  const events = [
    { name: 'clock', t: 0 },
    { name: 'clock', t: 0.25 },
    { name: 'bass', t: 0.5 },
    { name: 'chord', pitch: 950, t: 0.55 },
    { name: 'drum', t: 0.6 },
    { name: 'pluck', t: 0.7 },
  ]
  const run = score(false, first)(frame(1, events))
  assert.equal(run.position, 1.75)
  assert.ok(run.waterline > 0 && run.surge > 0 && run.heightChange > 0)
  const read = score(false, first)
  for (const event of events) read(frame(event.t, [event]))
  assert.deepEqual(read(frame(1)), run)
  assert.equal(read(frame(1.25, [], { drift: 0 })).position, run.position)
  assert.equal(read(frame(1.5, [], { drift: 0.5 })).position, 2)
})

test('a held print keeps responding and releases on the return trip, reduced motion stays still', () => {
  const read = score(false, first)
  const hits = [
    { name: 'bass', t: 9.9 },
    { name: 'melody', t: 9.9 },
  ]
  const held = read(frame(10, hits, { hold: true }))
  assert.equal(held.position, 22)
  assert.ok(held.waterline > 0 && held.trails.length === 1)
  assert.equal(read(frame(11)).position, 21)
  assert.equal(read(frame(200, [], { position: 5 })).position, 5)
  assert.equal(read(frame(201)).position, 4)
  const still = score(true, first)
  assert.deepEqual(still(frame(10, hits, { position: 2 })), still(frame(190)))
  assert.equal(still(frame(250)).position, 22)
})

test('a stale map cannot overwrite a seek, and preloading hands off the next island once', (t) => {
  let job,
    disposed = 0
  const requests = [],
    prepared = [],
    drawn = []
  const old = globalThis.Worker
  t.after(() => {
    if (old) globalThis.Worker = old
    else delete globalThis.Worker
  })
  globalThis.Worker = class {
    constructor() {
      job = this
    }
    postMessage({ raise }) {
      requests.push(raise)
    }
    terminate() {
      disposed++
    }
  }
  const send = (seed) => job.onmessage({ data: { seed, levels: new Uint16Array(1), record: {} } })
  const root = { clientWidth: 720, clientHeight: 480 }
  const view = soundings(
    {
      canvas: { dataset: {} },
      prepare: (map) => prepared.push(map.seed),
      draw: (state) => drawn.push(state),
      dispose() {
        disposed++
      },
    },
    root,
    'worker',
    false,
    assert.fail,
  )
  view.draw(frame(0, [], { seed: 'Old' }))
  view.draw(frame(2, [], { seed: first }))
  send('Old')
  assert.deepEqual(prepared, [])
  send(first)
  assert.equal(drawn.at(-1).position, 2)
  root.clientWidth = 480
  view.resize()
  assert.equal(drawn.at(-1).width, 1024)
  view.draw(frame(28, [], { seed: first }))
  const next = seedAt(first, 1)
  assert.deepEqual(requests, ['Old', first, next])
  send(next)
  assert.deepEqual(prepared, [first])
  view.draw(frame(46, [], { seed: first }))
  assert.deepEqual(prepared, [first, next])
  assert.equal(drawn.at(-1).seed, next)
  view.dispose()
  view.dispose()
  assert.equal(disposed, 2)
  assert.equal(job.onmessage, null)
})
