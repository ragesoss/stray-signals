import { test } from 'node:test'
import assert from 'node:assert/strict'
import { detector } from './stray-signals-audio.js'
import { pictureFor, studyInfo } from './stray-signals.js'

// Synthetic FFT bins only. 10 Hz per bin for tonal peaks, 40 Hz for attacks.
const rate = 40960
const quiet = (size) => new Float32Array(size).fill(-Infinity)
const short = quiet(512)
const long = quiet(2048)
function peaks(...bins) {
  const data = quiet(2048)
  for (const bin of bins) {
    data[bin - 1] = data[bin + 1] = -36
    data[bin] = -20
  }
  return data
}

test('a held peak has one onset in media time and no release attack', () => {
  const read = detector(rate)
  const tone = peaks(44)
  const pulses = []
  for (let i = 0; i < 100; i++) {
    const frame = read(i / 60, short, i >= 10 && i < 75 ? tone : long)
    assert.deepEqual(read(i / 60, short, tone).pulses, [])
    pulses.push(...frame.pulses)
  }
  assert.equal(pulses.length, 1)
  assert.equal(pulses[0].t, 10 / 60)
  assert.equal(pulses[0].name, 'melody')
  assert.equal(pulses[0].pitch, 900)
  assert.ok(pulses[0].amount > 0 && pulses[0].amount <= 1)
  assert.equal(pictureFor(studyInfo('SF12'), 2, pulses, {}, false).pulses.length, 1)
})

test('simultaneous peaks, sensitivity, and a bright short attack use independent voices', () => {
  function detect(gains) {
    const read = detector(rate)
    const burst = short.slice()
    burst[80] = -20
    const tones = peaks(9, 44)
    read(0, burst, tones, gains)
    return read(0.02, short, tones, gains).pulses
  }
  const pulses = detect({ bass: 0.4, melody: 2 })
  assert.deepEqual(
    pulses.map((p) => p.name),
    ['bass', 'melody', 'pluck'],
  )
  assert.ok(pulses[0].pitch < 0)
  assert.equal(pulses[0].amount, 0.4)
  assert.equal(pulses[1].amount, 1)
  assert.deepEqual(detect({ bass: 0, melody: 0, pluck: 0 }), [])
})

test('a shift in a sustained pitch class profile produces one new chord gesture', () => {
  const read = detector(rate)
  const changes = []
  for (let i = 0; i < 160; i++) {
    const frame = read(i / 60, short, i < 80 ? peaks(30, 47, 66) : peaks(35, 51, 77))
    changes.push(...frame.pulses.filter((p) => p.name === 'chord'))
  }
  assert.equal(changes.length, 2)
  assert.notEqual(changes[0].pitch, changes[1].pitch)
  assert.ok(changes[0].t > 0.14 && changes[1].t > 80 / 60 + 0.14)
})

test('repeated noise attacks establish a clock independent of the drum control, then coast to rest', () => {
  const burst = short.slice()
  burst.fill(-32, 5, 180)
  for (const gains of [{}, { drum: 0 }, { clock: 0 }]) {
    const read = detector(rate),
      events = []
    for (let i = 0; i < 330; i++) {
      const frame = read(i / 60, i % 30 === 0 && i < 240 ? burst : short, long, gains)
      events.push(...frame.pulses)
      if (i === 88 || i === 329) assert.equal(frame.bpm, null)
      if (i === 180) assert.equal(frame.bpm, 120)
      assert.ok(frame.pulses.every((p) => p.t <= frame.time))
    }
    assert.equal(events.filter((p) => p.name === 'drum').length, gains.drum === 0 ? 0 : 8)
    const beats = events.filter((p) => p.name === 'clock')
    assert.equal(beats.length, gains.clock === 0 ? 0 : 7)
    assert.ok(beats.every((p, i) => p.t === 1.5 + i * 0.5 && p.beats === 1))
    assert.ok(events.every((p) => ['clock', 'drum'].includes(p.name)))
  }
})
