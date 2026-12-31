import { test } from 'node:test'
import assert from 'node:assert/strict'
import { analyse } from './analyse.js'
import { memory, planFor } from './memory.js'
import { listen, restore } from './listen.js'
import { performanceOf, readTune, scoreOf, versions } from './score.js'
import { prints, harmony, flowHarmony, outside } from './prints.js'
import { view } from './view.js'
import { reviser, sizes } from './drawings.js'
import { plate } from '../harmonium.js'
import piece from './slipway.js'

const main = performanceOf(piece, 'main')
const alternate = performanceOf(piece, 'fork')
const pulses = main.events.map(({ midi, ...pulse }) => pulse)
const plan = listen(pulses)

test('the same audible prefix has the same rules across a fork, including fractional turns', () => {
  assert.equal(versions(piece).length, 65)
  assert.equal(main.passes.at(-1).step, 64)
  const shared = main.passes.find((p) => p.step > piece.split).t
  assert.deepEqual(
    main.events.filter((p) => p.t < shared),
    alternate.events.filter((p) => p.t < shared),
  )
  const other = listen(alternate.events)
  const live = listen()
  for (let i = 0; i < pulses.length; i += 11) live.hear(pulses.slice(i, i + 11))
  assert.deepEqual(plan.changes, live.changes)
  for (let t = 0; t < shared; t += 0.323) {
    assert.deepEqual(plan.at(t), other.at(t))
    assert.deepEqual(plan.at(t), listen(pulses.filter((p) => p.t <= t)).at(t))
  }
  assert.notDeepEqual(plan.at(main.duration), other.at(main.duration))
  const repeat = performanceOf(piece, 'repeat')
  const backing = (track) => track.events.filter((p) => p.name !== 'melody')
  assert.deepEqual(backing(main), backing(repeat))
  assert.notDeepEqual(plan.at(main.duration), listen(repeat.events).at(main.duration))
})

test('rest, silent notes and a clock alone cannot write a new rule', () => {
  const silent = pulses.map((p) => (p.name === 'clock' ? p : { ...p, amount: 0 }))
  assert.equal(listen(silent).changes.length, 0)
  const first = plan.changes[0]
  assert.deepEqual(plan.at(first.t), plan.home)
  assert.notDeepEqual(plan.at(first.t + 1.5), plan.home)
  assert.deepEqual(plan.at(main.duration + 10), plan.at(1e6))
  const changed = (fn) => listen(pulses.map((p) => (p.name === 'melody' ? fn(p) : p)))
  assert.notDeepEqual(changed((p) => ({ ...p, pitch: p.pitch + 300 })).at(100), plan.at(100))
  assert.notDeepEqual(listen(pulses.map((p) => ({ ...p, t: p.t * 1.25 }))).at(125), plan.at(100))
  const saved = JSON.parse(JSON.stringify(plan.at(57)))
  assert.deepEqual(restore(saved), plan.at(57))
  saved[0].weight = -1
  assert.throws(() => restore(saved))
})

test('fixed analysis of the same audio gives identical attacks independent of paints', () => {
  const samples = new Float32Array(44100 * 3)
  assert.deepEqual(analyse(samples, 44100), [])
  for (let i = 0; i < samples.length; ++i) {
    const t = i / 44100
    samples[i] = 0.3 * Math.sin(2 * Math.PI * 370 * t) * Math.exp(-10 * (t % 0.5))
  }
  const attacks = analyse(samples, 44100)
  assert.ok(attacks.filter((p) => p.name === 'melody').length >= 5)
  assert.deepEqual(analyse(samples, 44100), attacks)
})

for (const name of ['Kaleidoblot', 'Entropy', 'Flow']) {
  test(name + ' replays identical pixels after skipped paints, comparison and rewind', () => {
    const [width, height] = name === 'Kaleidoblot' ? [240, 180] : sizes[name]
    let pixels
    const ctx = {
      canvas: { width, height },
      createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      putImageData: (img) => {
        pixels = Buffer.from(img.data)
      },
    }
    const paint = view({ getContext: () => ctx }, { name, pulses, span: 1, reduced: false })
    const t = 87.123
    paint({ t })
    const final = pixels
    for (const at of [0, 2.01, 4, 12.51, 31.1, 85.8, t]) paint({ t: at })
    assert.ok(final.equals(pixels))
    paint({ t, pin: 0 })
    assert.ok(!final.equals(pixels))
    paint({ t, pin: 1, rules: restore(planFor(name, pulses, 1).at(t)) })
    assert.ok(final.equals(pixels))
    if (name === 'Kaleidoblot') {
      for (const values of [{ movingCenter: true }, { zoom: false }]) {
        paint({ t, pin: 1, values })
        assert.ok(!final.equals(pixels))
      }
      paint({ t, pin: 1, values: { movingCenter: false, zoom: true } })
      assert.ok(final.equals(pixels))
    }
    paint({ t })
    assert.ok(final.equals(pixels))
  })
}

test('a returning pitch can erase a group from the middle of a Harmonium sheet', () => {
  const sheet = plate(reviser(() => plan.at(main.duration)))
  const hit = (pitch, t) => sheet.strike({ name: 'melody', amount: 1, pitch, t })
  const first = hit(700, 0),
    second = hit(100, 0.2)
  assert.deepEqual(hit(100, 2).retired, [second.group])
  assert.deepEqual(hit(700, 3).retired, [first.group])
})

test('the melody overwrites only the played part of a pass, even on the first take', () => {
  const chart = {
    beats: 4,
    seconds: 1,
    notes: [
      [0, 1, 0],
      [1, 1, 200],
      [2, 1, 300],
      [3, 1, 500],
    ],
  }
  const note = (t, pitch, duration = 1) => ({ name: 'melody', t, duration, pitch, amount: 1 })
  const clock = (t) => ({ name: 'clock', t })
  const plan = memory(chart)
  const take = [
    note(0, 0),
    note(1, 100),
    note(1.5, 150, 0.25),
    clock(2),
    clock(2.25),
    note(3, 500, 0.5),
  ]
  plan.hear(take)
  assert.deepEqual(
    plan.changes.map((c) => c.t),
    [1, 1.5, 2.25, 3],
  )
  assert.deepEqual(plan.at(1), plan.home)
  assert.deepEqual(
    plan.at(1.8).map((r) => !!r.weight),
    [false, true, false, false],
  )
  assert.deepEqual(
    plan.at(3.9).map((r) => !!r.weight),
    [false, true, true, true],
  )
  plan.hear(take.map((p) => ({ ...p, t: p.t + 4 })))
  assert.equal(plan.changes.length, 4)
  assert.deepEqual(plan.at(7.9), plan.at(3.9))
  plan.hear(chart.notes.map(([at, length, pitch]) => note(8 + at, pitch, length)))
  assert.deepEqual(plan.at(12), plan.home)
  // A late note costs less than a rest. A host can instead declare beat
  // positions to keep expressive swing and ringing out of the comparison.
  const late = memory(chart)
  late.hear([note(0, 0), note(1.02, 200)])
  assert.ok(late.at(2)[1].weight > 0 && late.at(2)[1].weight < 0.1)
  const swung = memory(chart)
  swung.hear([note(0, 0), { ...note(1.15, 200, 0.82), position: 1, length: 1 }])
  assert.equal(swung.changes.length, 0)
})

test('binding is independent of performance, tempo, melody length and edit history', () => {
  const tune = readTune({
    name: 'Study',
    metre: 4,
    bpm: 120,
    chart: ['| Am | / | E E7 | Dm |'],
    melody: [
      [0, 1, 58],
      [4, 2, 62],
      [10, 1, 66],
      [13, 3, 65],
    ],
  })
  const track = performanceOf(tune, 'main')
  assert.equal(track.period, 8)
  const score = scoreOf(tune)
  const own = planFor('Entropy', track.events, 1)
  assert.equal(own.changes.length, 0)
  assert.deepEqual(own.at(0), own.home)
  const scaled = {
    ...score,
    beats: 32,
    seconds: 0.36,
    notes: score.notes.map(([a, l, p]) => [2 * a, 2 * l, p]),
  }
  assert.deepEqual(memory(score, 1, scaled).at(0), own.home)
  const a = planFor('Entropy', track.events, 1, scoreOf(piece))
  const b = planFor('Entropy', performanceOf(piece, 'repeat').events, 1, score)
  assert.notDeepEqual(a.at(0), own.home)
  assert.notDeepEqual(a.at(0), b.at(0))
  assert.deepEqual(a.at(0), a.at(track.duration))
  assert.equal(b.changes.length, 0)
  const walk = planFor('Entropy', pulses, 1, score)
  const live = memory(scoreOf(piece), 1, score)
  for (let i = 0; i < pulses.length; i += 13) {
    const batch = pulses.slice(i, i + 13)
    live.hear(batch)
    const t = batch.at(-1).t
    assert.deepEqual(live.at(t), walk.at(t))
  }
  assert.deepEqual(live.changes, walk.changes)
  assert.deepEqual(restore(walk.at(73.2)), walk.at(73.2))
  assert.notDeepEqual(
    walk.at(main.duration),
    planFor('Entropy', alternate.events, 1, score).at(main.duration),
  )
})

test('chords, passing tones and anticipation conduct the same prints throughout', () => {
  const chart = {
    chords: [
      [900, 0, 400],
      [400, 800, 1100],
      [200, 500, 900],
      [400, 800, 1100, 200],
    ],
  }
  const book = [...prints(chart).values()]
  assert.deepEqual(
    book.map((p) => [p.chord, p.name]),
    [
      ['Am', 'Bloom'],
      ['E', 'Mitosis'],
      ['Dm', 'Echoes'],
      ['E7', 'Butterfly'],
    ],
  )
  const chord = (t, i, next) => ({
    name: 'chord',
    t,
    tones: chart.chords[i],
    next: chart.chords[next],
    duration: 6,
    amount: 1,
  })
  const play = harmony(chart)
  const start = chord(0, 0, 1)
  const layers = (t, pulses, reset = false) => play({ reset, resetAt: 0, t, pulses }).layers
  assert.deepEqual(layers(0, [start], true), [{ id: 7, weight: 1 }])
  const passing = { name: 'melody', pitch: 500, t: 0.25, duration: 2.5, amount: 1 }
  const pulled = layers(2.2, [passing])
  assert.ok(pulled.some((l) => l.id === 9 && l.weight > 0))
  assert.equal(pulled.length, 2)
  const middle = layers(4.8, [])
  assert.deepEqual(
    middle.map((l) => l.id),
    [7, 3],
  )
  assert.ok(middle.every((l) => Math.abs(l.weight - 0.5) < 1e-6))
  const e = chord(6, 1, 3),
    e7 = chord(12, 3, 0)
  assert.deepEqual(layers(6, [e]), [{ id: 3, weight: 1 }])
  assert.deepEqual(layers(14, [e7]), [{ id: 6, weight: 1 }])
  assert.deepEqual(layers(14, [start, passing, e, e7], true), [{ id: 6, weight: 1 }])
})

for (const name of ['Entropy', 'Flow', 'Kaleidoblot'])
  test(name + ' prints hold for exact repeats and return home after a take', () => {
    const track = performanceOf(piece, 'takes')
    const plates = [...prints(track.events[0].score, name).values()].map((p) => p.name)
    const sheet = new Map()
    const ctx = {
      createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      putImageData: ({ data }, x, y) => sheet.set([x, y].join(), Buffer.from(data)),
    }
    const draw = view({ getContext: () => ctx }, { name, pulses: track.events, span: 1, plates })
    const capture = (t, pin) => {
      draw({ t, pin })
      assert.equal(sheet.size, plates.length)
      return [...sheet.values()]
    }
    const home = capture(0)
    const take = capture(track.period * 6 + 1)
    const again = capture(track.period * 7)
    const written = capture(track.period * 8 + 1)
    for (const [i, image] of home.entries()) {
      assert.ok(!image.equals(take[i]), plates[i])
      assert.ok(take[i].equals(again[i]))
      assert.ok(image.equals(written[i]))
      assert.ok(image.equals(capture(track.period * 6 + 1, 0)[i]))
    }
  })

test('the gallery covers both directions for all eight shipped tunes and Slipway', async () => {
  const { default: rows } = await import('./gallery/pairs.js')
  assert.equal(rows.length, 9)
  assert.equal(rows[0].name, 'Mode Collapse')
  assert.equal(rows.at(-1).name, 'Slipway')
  const variants = new Set()
  for (const [i, row] of rows.entries()) {
    assert.equal(row.cells.length, 9)
    assert.ok(row.chords.length >= 4)
    for (const [j, cell] of row.cells.entries()) {
      assert.deepEqual(restore(cell), cell)
      assert.equal(
        cell.every((r) => r.weight === 0),
        i === j,
      )
      if (i !== j) variants.add(JSON.stringify(cell))
    }
  }
  assert.equal(variants.size, 72)
  const local = await import('./mode.js').catch(() => null)
  if (local) {
    const a = scoreOf(local.default),
      b = scoreOf(piece)
    assert.deepEqual(rows[0].cells[8], memory(a, 1, b).at(0))
    assert.deepEqual(rows[8].cells[0], memory(b, 1, a).at(0))
  }
})

test('Flow follows the same chord route with any binding, with an independent cycle and Eddies', () => {
  const chart = main.events[0].score
  const book = [...prints(chart, 'Flow').values()]
  assert.deepEqual(
    book.map((p) => p.name),
    ['Prominence', 'Spiral', 'Turbulence', 'Journey'],
  )
  const chord = main.events.find((p) => p.name === 'chord')
  const play = flowHarmony(chart)
  const frame = (t, pulses, reset = false) => ({ t, pulses, reset, resetAt: 0 })
  const first = play(frame(0, [chord], true))
  assert.equal(first.from, 3)
  assert.equal(first.progress, 0)
  const time = chord.duration * 0.625
  const half = play(frame(time, []))
  assert.deepEqual(
    half.layers.map((p) => p.id),
    [3, 5],
  )
  assert.ok(half.layers.every((layer) => Math.abs(layer.weight - 0.5) < 1e-8))
  const all = frame(
    time,
    main.events.filter((e) => e.t <= time),
    true,
  )
  assert.deepEqual(flowHarmony(chart)(all).layers, half.layers)
  const next = frame(
    chord.duration,
    main.events.filter((e) => e.t <= chord.duration),
    true,
  )
  assert.equal(play(next).layers[0].id, 5)
  assert.equal(flowHarmony(chart, true)(next).id, 3)
  assert.equal(flowHarmony(chart, false, 'cycle')(next).id, 3)
  assert.equal(flowHarmony(chart, false, 'Flōra')(next).id, 8)
  const repeat = performanceOf(piece, 'repeat').events
  assert.equal(planFor('Flow', repeat, 1).changes.length, 0)
  assert.ok(planFor('Flow', repeat, 1, undefined, 'eddies').changes.length > 0)
  assert.deepEqual(
    planFor('Flow', repeat, 1, undefined, 'eddies').changes,
    listen(repeat, 1).changes,
  )
})

test('Kaleidoblot folds the chart and unclaimed pitches through the same mirrors', () => {
  const chart = {
    chords: [
      [900, 0, 400],
      [400, 800, 1100],
      [200, 500, 900],
      [400, 800, 1100, 200],
    ],
  }
  const book = prints(chart, 'Kaleidoblot')
  assert.deepEqual(
    [...book.values()].map((p) => p.name),
    ['p3', 'p2', 'p6', 'p1'],
  )
  assert.deepEqual(
    outside(book).map(({ name, tones }) => [name, tones]),
    [
      ['p4', [1000, 300, 700]],
      ['p5', [100, 600]],
    ],
  )
  const play = () => harmony(chart, false, 'Kaleidoblot')
  const first = {
    name: 'chord',
    t: 0,
    tones: chart.chords[0],
    next: chart.chords[1],
    duration: 6,
    amount: 1,
  }
  const lead = [500, 1000, 600].map((pitch) => ({
    name: 'melody',
    t: 1,
    pitch,
    duration: 5,
    amount: 1,
  }))
  const live = play()
  assert.deepEqual(live({ t: 0, pulses: [first], reset: true }).layers, [{ id: 3, weight: 1 }])
  live({ t: 1, pulses: lead })
  const at = live({ t: 4.8, pulses: [] }).layers
  const direct = play()({ t: 4.8, reset: true, resetAt: 0, pulses: [first, ...lead] }).layers
  assert.deepEqual(at, direct)
  assert.ok(Math.abs(at.reduce((sum, layer) => sum + layer.weight, 0) - 1) < 1e-8)
  for (const id of [2, 3, 4, 5, 6])
    assert.ok(at.some((layer) => layer.id === id && layer.weight > 0))
  const next = { ...first, t: 6, tones: chart.chords[1], next: chart.chords[3] }
  assert.deepEqual(live({ t: 6, pulses: [next] }).layers, [{ id: 2, weight: 1 }])
  assert.equal(
    harmony(chart, false, 'Kaleidoblot', 'p5')({ t: 0, reset: true, pulses: [first] }).id,
    5,
  )
})

test('Kaleidoblot anticipates a different return and lands on each chord, even a subset', () => {
  const G = [700, 1100, 200],
    D = [200, 600, 900],
    D7 = [...D, 0]
  const play = () => harmony({ chords: [G, D, D7] }, false, 'Kaleidoblot')
  const chord = (tones, next, t) => ({ name: 'chord', t, tones, next, duration: 4, amount: 0.6 })
  const first = chord(G, D, 0),
    second = chord(D, G, 4)
  const live = play()
  const out = live({ t: 3, pulses: [first], reset: true, resetAt: 0 })
  const landing = live({ t: 4, pulses: [second] })
  assert.deepEqual(landing.layers, [{ id: 2, weight: 1 }])
  assert.equal(landing.turn, undefined)
  const back = live({ t: 7, pulses: [] })
  assert.deepEqual(back.layers, out.layers.slice().reverse())
  assert.ok(out.turn.x * back.turn.x < 0 && out.turn.y * back.turn.y < 0)
  assert.deepEqual(back, play()({ t: 7, pulses: [first, second], reset: true, resetAt: 0 }))
  const seventh = play()({ t: 3, pulses: [chord(D7, D, 0)], reset: true })
  assert.ok(seventh.turn)
  assert.deepEqual(seventh.layers, [
    { id: 6, weight: 0.5 },
    { id: 2, weight: 0.5 },
  ])
})

test('Kaleidoblot can rewrite the same six prints by phrase or by melody', () => {
  const repeat = performanceOf(piece, 'repeat').events
  assert.equal(planFor('Kaleidoblot', repeat, 1).changes.length, 0)
  const phrases = planFor('Kaleidoblot', repeat, 1, undefined, 'p3', true)
  assert.deepEqual(phrases.changes, listen(repeat).changes)
  assert.ok(phrases.changes.length)
  const recording = repeat.map(({ score, ...pulse }) => pulse)
  assert.deepEqual(planFor('Kaleidoblot', recording, 1).changes, phrases.changes)
})
