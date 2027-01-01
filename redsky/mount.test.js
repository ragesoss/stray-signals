import assert from 'node:assert/strict'
import test from 'node:test'
import { mountStudy, pictureFor, placardFor, studyInfo } from '../stray-signals.js'
import { scrollScore } from './mount.js'
import { paperSurface } from './display.js'
import { groups, palettes, presets } from './palettes.js'
import { libraries } from '../upstream/palettes/colors.js'

const name = 'The painted scroll'
const frame = (t, pulses = [], values = {}, reset = false) =>
  pictureFor(studyInfo(name), t, pulses, values, reset)

test('the placard credits the two works, noise, palette curators, prints and musical adaptation', () => {
  const card = placardFor(name)
  assert.equal(card.date.value, '2018-12-11')
  const links = card.sources
  assert.ok(Object.isFrozen(links))
  for (const link of links) {
    assert.ok(Object.isFrozen(link))
    assert.equal(new URL(link.href).protocol, 'https:')
  }
  for (const text of [
    'Lingdong Huang',
    'Adam Hyland (Protonk)',
    'p5.js',
    'Blake Robert Mills · MetBrewer',
    'Blake Robert Mills · MoMAColors',
    'Jake Lawlor · PNWColors',
    'Katsushika Hokusai',
    'Utagawa Hiroshige',
    'Stray Signals · Far afield',
  ])
    assert.ok(
      links.some((link) => link.name.includes(text)),
      text,
    )
})

test('the picker shows all three collections with exact swatches and four ranked brush targets', () => {
  assert.deepEqual(
    Object.values(libraries).map((table) => Object.keys(table).length),
    [56, 35, 14],
  )
  const keys = Object.values(groups).flat()
  assert.equal(keys.length, 105)
  assert.equal(new Set(keys).size, 105)
  const encoded = (rgb) => '#' + rgb.map((c) => c.toString(16).padStart(2, '0')).join('')
  for (const key of keys) {
    const { collection, hex, wash, brush } = palettes[key]
    const [source, ranks] = libraries[collection][key]
    assert.deepEqual(hex, source)
    const colors = source.map((c) => c.toLowerCase())
    assert.ok(
      Object.values(wash).every((rgb) => colors.includes(encoded(rgb))),
      key,
    )
    assert.equal(brush.length, 4)
    assert.deepEqual(brush.map(encoded).sort(), colors.filter((_, i) => ranks[i] <= 4).sort(), key)
  }
  assert.deepEqual(palettes.Hokusai2.brush.map(encoded).sort(), [
    '#0a3351',
    '#2f70a1',
    '#4692b0',
    '#72aeb6',
  ])
})

test('the browser input copies validated palette sets and normalises chord tones', () => {
  const scrollPalettes = [...presets.prints]
  const chord = { name: 'chord', tones: [-1200, 1600, 700], extra: () => {} }
  const good = frame(0, [chord], { scrollPalettes, seed: '221', colorBy: 2 })
  scrollPalettes[0] = 'constructor'
  assert.deepEqual(good.values, {
    drift: 1,
    scrollPalettes: presets.prints,
    seed: '221',
    colorBy: 2,
  })
  assert.deepEqual(good.pulses[0].tones, [0, 400, 700])
  assert.deepEqual(good, structuredClone(good))
  const bad = frame(0, [{ name: 'chord', tones: [NaN] }], {
    scrollPalettes,
    seed: '0.1',
    colorBy: 4,
  })
  assert.deepEqual(bad.values, { drift: 1 })
  assert.ok(!bad.pulses[0].tones)
  assert.ok(!frame(0, [{ name: 'chord', tones: Array(3) }]).pulses[0].tones)
})

test('attaching late does not queue strips or paint from before a seek', () => {
  const read = scrollScore(false)
  const events = [
    { name: 'bass', t: 0 },
    { name: 'melody', t: 3600 },
  ]
  const late = read(frame(3600.5, events, {}, true))
  assert.equal(late.x, 16)
  assert.deepEqual(
    late.pulses.map((p) => p.name),
    ['well', 'speed', 'melody'],
  )
})

test('motion starts at the host clock and resolves palette changes at their onsets', () => {
  const read = scrollScore(false)
  const values = { colorBy: 'chord' }
  const events = [
    { name: 'chord', tones: [0, 400, 700], t: 62 },
    { name: 'melody', pitch: 600, t: 62.5 },
    { name: 'chord', tones: [100, 400, 800], t: 63 },
    { name: 'chord', tones: [0, 700, 400], t: 64 },
  ]
  const start = read(frame(65, events, values, true))
  assert.equal(start.x, 96)
  assert.deepEqual(
    start.pulses.filter((p) => p.name === 'well').map((p) => [p.id, p.x]),
    [
      [0, 0],
      [1, 32],
      [0, 64],
    ],
  )
  assert.equal(start.pulses.find((p) => p.name === 'melody').x, 16)
  const hold = read(frame(65, [], { colorBy: 3 }))
  assert.equal(hold.x, start.x)
  assert.equal(hold.color, 3)
  assert.equal(read(frame(66, [], { drift: 0.5 })).x, 112)
  assert.equal(read(frame(185, [], {}, true)).x, 0)
  const still = scrollScore(true)
  assert.equal(still(frame(65, events, values, true)).x, 0)
  assert.ok(still(frame(69, [{ name: 'melody' }])).pulses.some((p) => p.name === 'melody'))
})

function mockWorkers(t, drawImage) {
  const workers = []
  for (const key of ['document', 'Worker', 'OffscreenCanvas']) {
    const old = Object.getOwnPropertyDescriptor(globalThis, key)
    t.after(() => {
      if (old) Object.defineProperty(globalThis, key, old)
      else delete globalThis[key]
    })
  }
  globalThis.OffscreenCanvas = class {
    transferToImageBitmap() {}
  }
  globalThis.document = {
    createElement: () => ({
      style: {},
      dataset: {},
      getContext: () => ({ drawImage }),
      remove() {
        this.removed = true
      },
    }),
  }
  globalThis.Worker = class {
    messages = []
    constructor() {
      workers.push(this)
    }
    postMessage(message) {
      this.messages.push(message)
    }
    terminate() {
      this.closed = true
    }
  }
  return workers
}

test('a pending strip cannot cross a seed change or revive a disposed player', (t) => {
  const workers = mockWorkers(t)
  const view = mountStudy({ append() {} }, name, { reducedMotion: false, onError: assert.fail })
  const [painter, first] = workers
  const tile = { washes: [] }
  assert.equal(first.messages[0].scroll.seed, '2018')
  view.frame(89, [{ name: 'melody', t: 89 }], { seed: '61' })
  assert.ok(first.closed)
  const second = workers[2]
  assert.equal(second.messages[0].scroll.seed, '61')
  const before = painter.messages.length
  first.onmessage({ data: tile })
  assert.equal(painter.messages.length, before)
  view.frame(89.25, [{ name: 'bass' }], { seed: '61' })
  for (let i = 0; i < 4; i++) second.onmessage({ data: tile })
  const draw = painter.messages.findLast((m) => m.pulses)
  assert.equal(draw.x, 8)
  assert.deepEqual(
    draw.pulses.slice(-2).map((p) => p.name),
    ['melody', 'bass'],
  )
  view.frame(89.25, [], { seed: '61', colorBy: 2 })
  assert.equal(workers.length, 3)
  view.frame(5, [], { seed: '61' })
  assert.equal(workers.length, 4)
  const pending = workers.at(-1)
  view.dispose()
  const size = painter.messages.length
  pending.onmessage({ data: tile })
  assert.ok(workers.every((w) => w.closed))
  assert.ok(view.canvas.removed)
  assert.equal(painter.messages.length, size)
})

test('tablet playback moves at display speed, batches quiet paints and sends every attack', (t) => {
  const workers = mockWorkers(t, () => {})
  const media = Object.getOwnPropertyDescriptor(globalThis, 'matchMedia')
  globalThis.matchMedia = (q) => ({ matches: q === '(any-pointer: coarse)' })
  t.after(() => {
    if (media) Object.defineProperty(globalThis, 'matchMedia', media)
    else delete globalThis.matchMedia
  })
  const view = mountStudy({ append() {} }, name, {
    quality: 'playback',
    reducedMotion: false,
    onError: assert.fail,
  })
  const source = workers.at(-1),
    painters = workers.slice(0, -1)
  for (let i = 0; i < 4; i++) source.onmessage({ data: painters.map(() => ({ washes: [] })) })
  function finish() {
    for (const w of painters) {
      const frame = w.messages.findLast((m) => m.pulses)
      w.onmessage({
        data: {
          bitmap: { close() {} },
          dataset: { take: String(frame.take), at: String(Math.floor(frame.x)), scrollInk: '0' },
        },
      })
    }
  }
  finish()
  view.frame(0)
  finish()
  const frames = () => painters[0].messages.filter((m) => m.pulses)
  const start = frames().length
  for (let i = 1; i <= 120; i++) {
    const before = frames().length
    view.frame(i / 120, i === 1 ? [{ name: 'melody', pitch: 300 }] : [])
    if (frames().length > before) finish()
    assert.ok(Math.abs(Number(view.canvas.dataset.at) - (32 * i) / 120) < 1e-7)
  }
  assert.equal(frames().length - start, 31)
  assert.equal(frames()[start].pulses[0].name, 'melody')
  view.dispose()
})

test('fractional travel continues during a brush pass and only complete paintings replace the paper', (t) => {
  const draws = []
  const workers = mockWorkers(t, (image, x, y) => draws.push([image.id, x, y]))
  const old = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { hardwareConcurrency: 4 },
  })
  t.after(() => {
    if (old) Object.defineProperty(globalThis, 'navigator', old)
    else delete globalThis.navigator
  })
  const paper = paperSurface({ append() {} }, 'worker', assert.fail, true)
  assert.equal(workers.length, 2)
  const closed = []
  function reply(band, id, at, take = '1') {
    const bitmap = { id, close: () => closed.push(id) }
    workers[band].onmessage({ data: { bitmap, dataset: { take, at: String(at), scrollInk: '0' } } })
  }
  paper.prepare({ keys: presets.mixed, take: 1 })
  paper.move(0)
  paper.draw({ x: 0, pulses: [], reset: true })
  reply(1, 'bottom', 0)
  assert.equal(draws.length, 0)
  reply(0, 'top', 0)
  paper.move(0.5)
  assert.deepEqual(draws.slice(-2), [
    ['top', -0.5, 0],
    ['bottom', -0.5, 210],
  ])
  paper.move(1)
  paper.draw({ x: 1, pulses: [{ name: 'bass' }] })
  reply(0, 'new top', 1)
  for (const x of [2, 3]) {
    paper.move(x)
    paper.draw({ x, pulses: [{ name: 'melody', x }] })
  }
  paper.move(3.25)
  assert.deepEqual(draws.slice(-2), [
    ['top', -3.25, 0],
    ['bottom', -3.25, 210],
  ])
  reply(1, 'new bottom', 1)
  assert.deepEqual(draws.slice(-2), [
    ['new top', -2.25, 0],
    ['new bottom', -2.25, 210],
  ])
  assert.deepEqual(closed, ['top', 'bottom'])
  for (const w of workers)
    assert.deepEqual(
      w.messages.at(-1).pulses.map((p) => p.x),
      [2, 3],
    )
  const count = draws.length
  paper.move(3.25)
  paper.prepare({ keys: presets.prints, take: 2 })
  paper.move(0)
  reply(0, 'stale top', 3)
  reply(1, 'stale bottom', 3)
  assert.equal(draws.length, count)
  assert.deepEqual(closed.slice(-2), ['stale top', 'stale bottom'])
  paper.draw({ x: 0, pulses: [], reset: true })
  reply(1, 'partial', 0, '2')
  paper.dispose()
  assert.equal(closed.at(-1), 'partial')
  assert.ok(workers.every((w) => w.closed))
})
