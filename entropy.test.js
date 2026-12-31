import test from 'node:test'
import assert from 'node:assert/strict'
import {
  entropyScore,
  patterns,
  entropy,
  renderEntropy,
  sheetWidth,
  sheetHeight,
} from './entropy.js'
import { combineCollection } from './patterns.js'
import { combinePictures } from './surface.js'
import { studyInfo, pictureFor } from './stray-signals.js'

const info = studyInfo('Entropy')
const note = (name, t, pitch = 700) => ({ name, t, pitch, amount: 1 })
const frame = (t, pulses = [], values = {}, reset = false) =>
  pictureFor(info, t, pulses, values, reset)
const nameOf = (state) => patterns[state.id - 1]

test('Entropy exposes ten choices, a neutral cycle and a primary drift control', () => {
  assert.ok(Object.isFrozen(info.patterns))
  assert.equal(new Set(info.patterns).size, 10)
  assert.equal(info.control.key, 'drift')
  for (const pattern of info.patterns) {
    const values = frame(8, [], { pattern, drift: 0 }).values
    assert.deepEqual(values, { pattern, drift: 0 })
    const score = entropyScore()
    assert.equal(nameOf(score(frame(0, [], values))), pattern)
    assert.equal(nameOf(score(frame(16, [note('chord', 16)], values))), pattern)
  }
  assert.deepEqual(frame(8, [], { pattern: 'not a pattern', drift: 2 }).values, { drift: 1.5 })
})

test('a phrase waits through a rest and visits all ten patterns on subsequent attacks', () => {
  const score = entropyScore()
  const first = score(frame(0))
  assert.equal(nameOf(first), 'Bloom')
  assert.equal(score(frame(5.9, [note('chord', 5.9)])).id, first.id)
  assert.equal(score(frame(45)).id, first.id)
  const seen = new Set()
  for (let i = 0; i < 10; i++) {
    const t = 46 + 12 * i
    const change = score(frame(t, [note('bass', t)]))
    assert.notEqual(change.from, change.id)
    assert.equal(change.progress, 0)
    const half = score(frame(t + 2.4))
    assert.ok(Math.abs(half.progress - 0.5) < 1e-10)
    assert.equal(score(frame(t + 5)).from, 0)
    seen.add(change.id)
  }
  assert.equal(seen.size, 10)
  assert.deepEqual(score(frame(0, [], {}, true)), first)
})

test('coalesced frames agree with real time, including beat, harmony and transition onset', () => {
  const scores = entropyScore()
  const frames = [frame(42, [], {}, true)]
  for (let i = 0; i < 34; i++) {
    const t = 42 + i * 0.24
    const pulses = [{ name: 'clock', beats: 0.25, t }]
    if (i % 16 === 0) pulses.push(note('chord', t, 100 + i * 20))
    pulses.push(note(i % 2 ? 'melody' : 'pluck', t))
    frames.push(frame(t, pulses))
  }
  const live = frames.map(scores).at(-1)
  assert.equal(nameOf(live), 'Mitosis')
  assert.ok(live.from && live.progress > 0)
  assert.deepEqual(entropyScore()(frames.reduce(combinePictures)), live)
})

test('drift edits preserve phase, and reduced motion keeps a single stationary pattern', () => {
  const score = entropyScore()
  score(frame(0))
  const moving = score(frame(2))
  assert.ok(moving.travel > 0)
  const held = score(frame(2, [], { drift: 0 }))
  assert.equal(held.travel, moving.travel)
  assert.equal(score(frame(14, [], { drift: 0 })).travel, held.travel)
  const still = entropyScore(true)
  const before = still(frame(0))
  const after = still(frame(35, [note('chord', 34.8), note('bass', 34.8)]))
  assert.ok(after.accent > 0)
  assert.deepEqual({ ...after, accent: 0 }, before)
  assert.equal(nameOf(still(frame(36, [], { pattern: 'Halo' }))), 'Halo')
})

test('all ten fields have unique opening pixels, respond to notes and reset exactly', () => {
  let pixels
  const draw = entropy({
    createImageData(w, h) {
      assert.deepEqual([w, h], [sheetWidth, sheetHeight])
      return { data: new Uint8ClampedArray(w * h * 4) }
    },
    putImageData(image) {
      pixels = Buffer.from(image.data)
    },
  })
  const samples = new Set()
  for (const pattern of patterns) {
    const values = { pattern, drift: 0 }
    assert.equal(draw(frame(0, [], values, true)), pattern)
    const initial = pixels
    samples.add(initial.subarray(41000, 41300).toString('hex'))
    draw(frame(0.2, [note('bass', 0)], values))
    assert.ok(!pixels.equals(initial), pattern)
    draw(frame(0, [], values, true))
    assert.ok(pixels.equals(initial), pattern)
  }
  assert.equal(samples.size, 10)
})

test('custom rotations wrap on musical attacks even when passed as fresh arrays', () => {
  const score = entropyScore()
  const order = Object.freeze(['Halo', 'Echoes', 'Bloom'])
  assert.deepEqual(new Set(info.rotation), new Set(patterns))
  assert.ok(Object.isFrozen(info.rotation))
  for (let i = 0; i < 5; i++) {
    const t = i * 12
    const picture = frame(t, [note('bass', t)], { pattern: [...order] })
    assert.equal(nameOf(score(picture)), order[i % order.length])
    assert.equal(nameOf(score(frame(t + 5, [], { pattern: order }))), order[i % order.length])
  }
  assert.equal(nameOf(score(frame(90, [], { pattern: ['Friction'] }))), 'Friction')
})

test('a host-driven morph joins both endpoints exactly and constructs new contours in between', () => {
  let pixels
  const paint = entropy({
    createImageData(w, h) {
      return { data: new Uint8ClampedArray(w * h * 4) }
    },
    putImageData(image) {
      pixels = Buffer.from(image.data)
    },
  })
  function at(pattern) {
    paint(frame(0, [], { pattern }, true))
    return pixels
  }
  const pair = { from: 'Bloom', to: 'Mitosis' }
  const start = at(pair.from),
    end = at(pair.to)
  assert.ok(start.equals(at({ ...pair, mix: 0 })))
  assert.ok(end.equals(at({ ...pair, mix: 1 })))
  const hybrid = at({ ...pair, mix: 0.5 })
  let outside = 0
  for (let i = 0; i < hybrid.length; i += 196) {
    if (hybrid[i] > Math.max(start[i], end[i]) + 20 || hybrid[i] < Math.min(start[i], end[i]) - 20)
      outside++
  }
  assert.ok(outside > 500, 'intermediate lines occupy new positions')
  assert.deepEqual(frame(0, [], { pattern: { ...pair, mix: 3 } }).values.pattern, {
    ...pair,
    mix: 1,
  })
  assert.equal(frame(0, [], { pattern: { ...pair, mix: NaN } }).values.pattern, undefined)
})

test('Bloom changes direction continuously and never jumps on the second clock tick', () => {
  const score = entropyScore()
  const outward = { pattern: 'Bloom' }
  const inward = { ...outward, direction: 'in' }
  score(frame(0, [{ t: 0, name: 'clock' }], outward))
  const before = score(frame(0.5, [], outward))
  assert.ok(before.flow > 0)
  const after = score(frame(0.5, [{ t: 0.5, name: 'clock' }], outward))
  assert.equal(after.flow, before.flow)
  assert.equal(score(frame(0.5, [], inward)).flow, before.flow)
  assert.ok(score(frame(0.7, [], inward)).flow < before.flow)
  const ring = score(frame(1, [note('bass', 0.8)], inward))
  assert.equal(ring.waves.length, 1)
  assert.ok(score(frame(1.2, [], inward)).waves[0].at < ring.waves[0].at)
  assert.equal(score(frame(0, [], outward, true)).flow, 0)
})

test('any pattern can lead directly into any other pattern or stay on itself', () => {
  for (const from of patterns)
    for (const to of patterns) {
      const score = entropyScore()
      for (const mix of [0, 0.3, 0.5, 1]) {
        const state = score(frame(mix, [], { pattern: { from, to, mix } }))
        assert.equal(nameOf(state), to)
        assert.equal(state.from, mix < 1 && from !== to ? patterns.indexOf(from) + 1 : 0)
        assert.equal(state.progress, from === to ? 1 : mix)
      }
    }
})

const chords = Object.freeze({
  Bloom: [0, 400, 700],
  Mitosis: [400, 700, 1100],
  Echoes: [700, 1100, 1400],
})
const mapped = { pattern: { chords }, drift: 0 }
const chord = (t, ...pitches) => pitches.map((pitch) => note('chord', t, pitch))
const weights = (state) =>
  Object.fromEntries(state.layers.map(({ id, weight }) => [patterns[id - 1], weight]))

test('Entropy copies the chord map, bounds response and retains the original primary control', () => {
  assert.deepEqual(
    info.controls.map((c) => c.key),
    ['drift', 'response', 'melodyDepth'],
  )
  assert.equal(info.control, info.controls[0])
  assert.ok(Object.isFrozen(info.controls) && info.controls.every(Object.isFrozen))
  const data = { Bloom: [-500, 0, 1200, NaN, () => {}], Other: [0, 600], Echoes: [1, 1201] }
  const values = frame(0, [], { pattern: { chords: data }, response: 100 }).values
  data.Bloom[0] = 200
  assert.deepEqual(structuredClone(values), {
    pattern: { chords: { Bloom: [0, 700] } },
    drift: 1,
    response: 1.5,
  })
  assert.equal(frame(0, [], { response: -0.1 }).values.response, 0)
  assert.equal(
    frame(0, [], { response: NaN, pattern: { chords: { bad: [0, 400] } } }).values.pattern,
    undefined,
  )
  assert.deepEqual(
    pictureFor(studyInfo('Flow'), 0, [], { ...mapped, response: 0.5 }, true).values,
    { drift: 0 },
  )
})

test('each pitch supports the best matching triads, including shared tones and octave doublings', () => {
  const play = entropyScore()
  const at = (t, ...held) => weights(play(frame(t, chord(t, ...held), mapped)))
  assert.deepEqual(at(0, 1200, 394, -498), { Bloom: 1 })
  assert.deepEqual(at(3, 0, 400, 700, 1100), { Bloom: 1 })
  assert.deepEqual(at(5), { Bloom: 0.5, Mitosis: 0.5 })
  at(6, 0, 400, 700, -100, 1400, 200)
  const three = at(8)
  assert.deepEqual(Object.keys(three), Object.keys(chords))
  assert.ok(Math.abs(three.Bloom - 11 / 30) < 1e-10)
  assert.ok(Math.abs(three.Echoes - three.Bloom) < 1e-10)
  assert.ok(Math.abs(three.Mitosis - 8 / 30) < 1e-10)
  at(10, 700, 1100, 200)
  assert.deepEqual(at(20), { Echoes: 1 })
  assert.deepEqual(at(1), { Bloom: 1 })
  assert.deepEqual(weights(play(frame(3, chord(0, 400, 700, 1100), mapped, true))), { Mitosis: 1 })
  assert.deepEqual(weights(entropyScore(true)(frame(3, chord(0, 400, 700, 1100), mapped, true))), {
    Bloom: 1,
  })
})

test('extra tones pull according to strength and duration, then let the held chord return', () => {
  function added(amount) {
    const play = entropyScore()
    play(frame(0, chord(0, 0, 400, 700), mapped))
    const pulse = { ...note('melody', 1, 1100), duration: 3, amount }
    const full = weights(play(frame(3, [pulse], mapped)))
    const release = weights(play(frame(4.9, [], mapped)))
    assert.ok(Math.abs(release.Mitosis - full.Mitosis * 0.5) < 1e-10)
    assert.deepEqual(weights(play(frame(6, [], mapped))), { Bloom: 1 })
    return full.Mitosis
  }
  assert.equal(added(1), 0.5)
  assert.ok(added(0.01) < 0.011)
  assert.ok(added(0.1) < added(0.6))
  const fifths = { pattern: { chords: { Bloom: [0, 700], Echoes: [700, 1400] } } }
  assert.deepEqual(weights(entropyScore()(frame(3, chord(0, 0, 700, 200), fifths))), {
    Bloom: 0.5,
    Echoes: 0.5,
  })
})

test('overlapping turns follow event time through skipped frames and arbitrary pauses', () => {
  const frames = [
    frame(5, chord(5, 0, 400, 700), mapped, true),
    frame(5.2, [{ ...note('pluck', 5.2, -100), duration: 0.5 }], mapped),
    frame(5.4, chord(5.4, 200, 700, 1100), mapped),
    frame(5.83, [note('bass', 5.8, 400), note('drum', 5.83, 0)], mapped),
    frame(6.1, [], mapped),
  ]
  const score = entropyScore()
  const live = frames.map(score).at(-1)
  assert.equal(live.layers.length, 3)
  assert.deepEqual(score(frame(6.1, [], mapped)), live)
  assert.deepEqual(entropyScore()(frames.reduce(combinePictures)), live)
  assert.deepEqual(score(frames[0]), entropyScore()(frames[0]))
})

test('all ten prints have a quiet to dramatic range with no movement at zero response and drift', () => {
  const paint = renderEntropy()
  const notes = [
    note('bass', 0, -700),
    note('melody', 0.2, 1000),
    note('chord', 0, 500),
    note('pluck', 0.6, 200),
    note('drum', 0.8),
  ]
  const pixels = new Uint32Array(sheetWidth * sheetHeight)
  for (const pattern of patterns) {
    const play = entropyScore()
    const render = (t, pulses, response) => {
      paint(play(frame(t, pulses, { pattern, drift: 0, response })), pixels)
      return Buffer.from(new Uint8ClampedArray(pixels.buffer))
    }
    const still = render(0, [], 1)
    assert.ok(render(1.2, notes, 0).equals(still), pattern)
    function change(response) {
      const next = render(1.2, [], response)
      let total = 0
      for (let i = 0; i < next.length; i += 128) total += Math.abs(next[i] - still[i])
      return total
    }
    const quiet = change(0.01)
    assert.ok(quiet > 0 && change(1.5) > quiet * 3, pattern)
    assert.ok(render(1.2, [], 0).equals(still), pattern)
  }
})

test('a settled chord reaches the named print and a third field changes the contour drawing', () => {
  const paint = renderEntropy()
  const draw = (values, pitches) => {
    const pixels = new Uint32Array(sheetWidth * sheetHeight)
    const state = entropyScore()(frame(5, chord(0, ...pitches), { ...values, response: 0 }, true))
    const name = paint(structuredClone(state), pixels)
    return { name, pixels: Buffer.from(pixels.buffer) }
  }
  const pinned = draw({ pattern: 'Mitosis', drift: 0 }, [])
  const match = draw(mapped, chords.Mitosis)
  assert.equal(match.name, 'Mitosis')
  assert.ok(match.pixels.equals(pinned.pixels))
  const pair = draw(mapped, [0, 400, 700, 1100])
  const three = draw(mapped, [0, 400, 700, 1100, 200])
  assert.ok(!three.pixels.equals(pair.pixels))
  assert.ok(!three.pixels.equals(pinned.pixels))
})

test('a host can resolve to one print while shared tones keep tracking new harmony', () => {
  const play = entropyScore(),
    live = entropyScore()
  const route = (to, mix) => ({ pattern: { chords, to, mix }, drift: 0 })
  const both = chord(0, 0, 400, 700, 1100)
  const start = frame(2, both, mapped, true)
  assert.deepEqual(play(start), live(start))
  const mid = play(frame(2, [], route('Bloom', 0.5)))
  assert.deepEqual(weights(mid), { Bloom: 0.75, Mitosis: 0.25 })
  assert.deepEqual(weights(play(frame(2, [], route('Stains', 0.5)))), {
    Bloom: 0.25,
    Mitosis: 0.25,
    Stains: 0.5,
  })
  const next = [...chord(2.3, 700, 1100, 200), note('melody', 2.45, 200)]
  const resolved = play(frame(2.6, next, route('Bloom', 1)))
  const continuing = live(frame(2.6, next, mapped))
  assert.deepEqual(weights(resolved), { Bloom: 1 })
  assert.deepEqual(resolved.bows, continuing.bows)
  assert.ok(resolved.bows[0].power > 0)
  assert.deepEqual(play(frame(2.6, [], route('Bloom', 0))), continuing)
  assert.deepEqual(weights(play(frame(5, [], route('Bloom', 1)))), { Bloom: 1 })
  assert.deepEqual(weights(play(frame(5, [], mapped))), { Echoes: 1 })
  assert.deepEqual(frame(1, [], route('bad', 1)).values, frame(1, [], mapped).values)
  assert.equal(frame(1, [], route('Mitosis', 2)).values.pattern.mix, 1)
})

test('melody bends begin on the note and separate by height, strength and duration', () => {
  const play = entropyScore()
  const notes = [
    { ...note('melody', 0, 600), duration: 0.3 },
    { ...note('melody', 0, 1800), duration: 0.06, amount: 0.5 },
    note('bass', 0, 900),
  ]
  assert.ok(play(frame(0, notes, mapped)).bows.every((b) => b.power === 0))
  const state = play(frame(0.11, [], mapped))
  const [low, high] = state.bows
  assert.equal(state.bows.length, 2)
  assert.ok(low.power > 0.7 && high.power > 0 && high.power < low.power * 0.51)
  assert.ok(high.height < low.height && high.progress > low.progress)
  assert.deepEqual(play(frame(0.11, [], { ...mapped, melodyDepth: 0 })).bows, [])
  assert.deepEqual(play(frame(0.11, [], mapped)), state)
  assert.deepEqual(play(frame(0.11, [], { ...mapped, response: 0 })).bows, [])
  assert.deepEqual(entropyScore(true)(frame(0.11, notes, mapped)).bows, [])
  assert.equal(play(frame(0.8, [], mapped)).bows.length, 1)
  assert.deepEqual(play(frame(1, [], mapped)).bows, [])
  assert.deepEqual(play(frame(0, [], mapped)).bows, [])
})

test('melody attacks bend the combined drawing before a short note has ended', () => {
  const play = entropyScore()
  const start = frame(0, chord(0, 0, 400, 700, 1100, 200), mapped, true)
  play(start)
  const attack = frame(2, [note('melody', 2, 500)], mapped)
  play(attack)
  const hit = frame(2.1, [], mapped)
  const state = play(hit)
  assert.deepEqual(entropyScore()([start, attack, hit].reduce(combinePictures)), state)
  const quiet = play(frame(2.1, [], { ...mapped, melodyDepth: 0 }))
  assert.deepEqual(quiet.layers, state.layers)
  const paint = renderEntropy()
  const draw = (s) => {
    const px = new Uint32Array(sheetWidth * sheetHeight)
    paint(s, px)
    return px
  }
  const a = draw(quiet),
    b = draw(state)
  let changed = 0
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) changed++
  assert.ok(changed > a.length * 0.035 && changed < a.length * 0.55)
  assert.ok(draw(quiet).every((v, i) => v === a[i]))
})

test('an Entropy worker keeps control changes and chord maps across skipped paints', () => {
  const start = frame(0, [], { pattern: 'Bloom' }, true)
  const shifted = {
    pattern: { chords: { Echoes: [200, 500, 900], Bloom: [0, 400, 700] } },
    drift: 0.2,
    direction: 'in',
  }
  const frames = [
    start,
    frame(1, chord(1, 0, 400, 700), mapped),
    frame(2, [note('melody', 2, 1100)], mapped),
    frame(3, chord(3, 200, 500, 900), shifted),
    frame(4, [], shifted),
    frame(5, [note('bass', 5, 900)], { ...shifted, drift: 0 }),
    frame(6, [], { ...shifted, drift: 0 }),
  ]
  const live = frames.map(entropyScore()).at(-1)
  const batch = frames.reduce(combineCollection)
  assert.deepEqual(entropyScore()(structuredClone(batch)), live)
  assert.equal(combineCollection(batch, start), start)
})
