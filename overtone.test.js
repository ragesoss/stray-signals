import test from 'node:test'
import assert from 'node:assert/strict'
import { beatClock, magnification, resonator } from './overtone.js'
import { bandVoices, demoVoices } from './voices.js'
import { modeFrames } from './stray-signals.js'
import { combinePictures } from './surface.js'

const sample = (t, pulses = [], lens = 1) => ({ t, pulses, values: { lens } })
const tick = (t) => ({ name: 'clock', beats: 0.25, t })
const hit = (name, pitch = 0) => ({ name, t: 0, source: name, pitch, amount: 1 })

test('five voices and the unswung clock share a read-only Mode Collapse queue', () => {
  const row = (seq, kind, data) => Object.freeze({ seq, kind, t: 2, ...data })
  const queue = Object.freeze([
    row(0, 'step', { k: 0 }),
    row(1, 'chord', { root: 4, dur: 2 }),
    row(2, 'bassheld', { at: 0, dur: 2 }),
    row(3, 'melody', { at: 375.1 }),
    row(4, 'arp', { at: 700 }),
    row(5, 'drum', { part: 'kick', v: 0.4 }),
    row(5, 'drum', { part: 'kick' }),
    row(6, 'glint', { ghost: 1 }),
    row(7, 'stab', { v: 0 }),
    row(8, 'glint', { t: 2.1 }),
  ])
  const frame = modeFrames('Overtone')
  const { pulses } = frame(2, queue)
  assert.deepEqual(
    pulses.map((p) => p.name),
    ['clock', 'chord', 'bass', 'melody', 'pluck', 'drum'],
  )
  assert.equal(pulses[1].pitch, 400)
  assert.equal(pulses[2].pitch, 0)
  assert.equal(pulses[2].duration, 2)
  assert.equal(pulses[3].pitch, 375.1)
  assert.equal(pulses[5].source, 'kick')
  assert.equal(pulses[5].amount, 0.4)
  assert.deepEqual(frame(2.05, queue).pulses, [])
  assert.equal(frame(2.1, queue).pulses[0].source, 'glint')
  assert.deepEqual(frame(null, queue).pulses, [])
  assert.deepEqual(frame(2, queue).pulses, pulses)
})

test('the band uses actual member attacks and its beat, without inferring pitch', () => {
  const cues = ['beat', 'bass', 'guitar', 'fiddle', 'banjo', 'mandolin', 'dobro', 'other'].map(
    (part) => ({ part, t: 1 }),
  )
  const pulses = bandVoices(cues)
  assert.deepEqual(
    pulses.map((p) => p.name),
    ['clock', 'bass', 'chord', 'melody', 'pluck', 'drum', 'melody'],
  )
  assert.ok(pulses.every((p) => p.pitch === undefined))
  assert.deepEqual(
    demoVoices('guitar', 16, 10).map((p) => p.name),
    ['clock'],
  )
  assert.deepEqual(
    demoVoices('melody', 48, 10).map((p) => p.name),
    ['clock'],
  )
})

test('tempo changes preserve accumulated beats, and missing ticks stop extrapolation', () => {
  const clock = beatClock()
  assert.equal(clock(0, []), 0)
  assert.equal(clock(0.5, [0, 0.125, 0.25, 0.375, 0.5].map(tick)), 1)
  assert.equal(clock(0.75, [tick(0.75)]), 1.5)
  assert.equal(clock(0.875, []), 1.625)
  assert.equal(clock(20, []), 3.5)
  const sunAt = (beat, duration) =>
    resonator()(
      sample(
        beat * duration,
        Array.from({ length: beat * 4 + 1 }, (_, i) => tick((i * duration) / 4)),
      ),
    ).sun
  assert.deepEqual(sunAt(6, 0.5), sunAt(6, 1))
  assert.equal(sunAt(6, 1).x, 622)
  assert.ok(Math.abs(sunAt(12, 1).y - 417.44) < 1e-8)
  assert.ok(Math.abs(sunAt(24, 1).x - 512) < 1e-8)
})

test('the five parts have separate gestures and decay to the original print', () => {
  const run = resonator()
  const initial = run(sample(0))
  assert.equal(initial.strings.length, 45)
  assert.equal(initial.strings[0].width, 2 * initial.strings[1].width)
  assert.equal(initial.sun.strength, 0)
  const gesture = (name, t = 0.08, pitch = 0) => resonator()(sample(t, [hit(name, pitch)]))
  assert.ok(gesture('bass').strings[0].mix > 0.5)
  assert.equal(gesture('bass').strings[10].mix, 0)
  assert.notDeepEqual(gesture('melody').strings, gesture('melody', 0.08, 700).strings)
  assert.ok(gesture('pluck', 0.55).strings[29].shift > gesture('pluck').strings[29].shift)
  assert.ok(gesture('drum').strikes[0].y < gesture('drum', 0.3).strikes[0].y)
  assert.ok(gesture('chord').sun.strength > 0)
  assert.ok(gesture('chord', 0.3, 600).sun.strength < 0)
  run(
    sample(
      0.1,
      ['bass', 'melody', 'chord', 'drum', 'pluck'].map((name) => hit(name)),
    ),
  )
  assert.deepEqual(run(sample(10)), initial)
})

test('refraction keeps the frame, lens rim and order of the strings intact', () => {
  const pulses = [hit('chord'), hit('bass'), tick(0), tick(0.125)]
  const plain = resonator()(sample(0.2, pulses, 0))
  const bent = resonator()(sample(0.2, pulses, 1.5))
  assert.equal(plain.sun.strength, 0)
  assert.equal(plain.sun.x, bent.sun.x)
  assert.notEqual(plain.strings[0].width, bent.strings[0].width)
  assert.ok(Math.abs(bent.strings.reduce((sum, s) => sum + s.width, 0) - 944) < 1e-8)
  for (const strength of [-0.68, 0.96]) {
    let previous = 0
    for (let r = 1; r <= 400; r++) {
      const moved = r * magnification({ strength }, r, 0)
      assert.ok(moved > previous)
      if (r >= 349) assert.equal(moved, r)
      previous = moved
    }
  }
})

test('skipping paints preserves timed hits, resetting and reduced motion pin the geometry', () => {
  const frames = [
    { ...sample(0, [tick(0), hit('bass')]), reset: true },
    sample(0.125, [tick(0.125), { ...hit('chord'), t: 0.125 }]),
    sample(0.25, [tick(0.25), { ...hit('pluck'), t: 0.23 }]),
  ]
  const grouped = frames.reduce(combinePictures)
  const run = resonator()
  const initial = run(sample(0))
  assert.deepEqual(frames.map(run).at(-1), resonator()(grouped))
  assert.deepEqual(run({ ...sample(0), reset: true }), initial)
  const still = resonator(true)(grouped)
  assert.deepEqual(still.sun, initial.sun)
  assert.ok(
    still.strings.every((s, i) => !s.mix && !s.shift && s.width === initial.strings[i].width),
  )
  assert.ok(still.strings.some((s) => s.pressure > 0))
})

test('a missing burst of sixteenths neither stalls nor retimes the orbit', () => {
  const clock = beatClock()
  clock(0.9696, [tick(0.8609), tick(0.9696)])
  const between = clock(1.4, [])
  assert.ok(between > 1)
  const before = clock(2.226, [])
  assert.equal(clock(2.226, [tick(2.226)]), before)
  assert.ok(Math.abs(clock(2.3347, [tick(2.3347)]) - before - 0.25) < 1e-8)
})
