import { test } from 'node:test'
import assert from 'node:assert/strict'
import { analyseMicrophone, detector, roomDetector } from './stray-signals-audio.js'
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

test('a live input ignores room tone and hears quiet notes above it', () => {
  // Noise bins vary by tens of dB from frame to frame, even in a steady room.
  let seed = 1
  const random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32
  const tone = (size, db) =>
    new Float32Array(size).map(() => db + 10 * Math.log10(-Math.log(random() + 1e-9)))
  for (const db of [-110, -90, -75]) {
    const read = roomDetector(rate),
      events = []
    for (let i = 0; i < 600; i++) {
      // Digital silence, then a partly filled window, then the room.
      const level = i < 10 ? -Infinity : i < 15 ? db - 40 : db
      const fast = tone(512, level + 6),
        slow = tone(2048, level)
      const note = i >= 360 && i % 60 < 30
      if (note) for (const bin of [43, 44, 45]) slow[bin] = db + (bin === 44 ? 44 : 28)
      const frame = read(i / 60, fast, slow)
      events.push(...frame.pulses)
      if (i < 10) assert.equal(frame.level, 0)
      if (i > 20) assert.ok(frame.level > 0 && frame.level < 1)
    }
    assert.deepEqual(
      events.filter((p) => p.t < 5.9),
      [],
    )
    const notes = events.filter((p) => p.name === 'melody')
    assert.deepEqual(
      notes.map((p) => p.t),
      [6, 7, 8, 9],
    )
    assert.ok(notes.every((p) => p.pitch === 900 && p.amount > 0.3))
  }
})

test('a microphone is released on every path and its clock holds while stopped', async (t) => {
  const saved = ['AudioContext', 'navigator'].map((name) => [
    name,
    Object.getOwnPropertyDescriptor(globalThis, name),
  ])
  t.after(() => {
    for (const [name, desc] of saved) {
      if (desc) Object.defineProperty(globalThis, name, desc)
      else delete globalThis[name]
    }
  })
  let context,
    deny,
    blocked,
    asked = []
  const tracks = []
  const node = (more) => ({ connect: (to) => to, disconnect() {}, ...more })
  class AudioContext {
    sampleRate = rate
    currentTime = 5
    constructor() {
      context = this
    }
    createGain = () => node()
    createMediaStreamSource = () => node()
    createAnalyser = () =>
      node({
        get frequencyBinCount() {
          return this.fftSize / 2
        },
        getFloatFrequencyData: (data) => data.fill(-Infinity),
      })
    async suspend() {}
    async resume() {
      if (blocked) throw new Error('blocked')
    }
    async close() {}
  }
  const getUserMedia = async ({ audio }) => {
    asked.push(audio)
    if (deny) throw new DOMException('', 'NotAllowedError')
    const track = { label: 'Room', on: true, stop: () => (track.on = false) }
    tracks.push(track)
    return { getTracks: () => [track], getAudioTracks: () => [track] }
  }
  for (const [name, value] of Object.entries({
    AudioContext,
    navigator: { mediaDevices: { getUserMedia } },
  }))
    Object.defineProperty(globalThis, name, { configurable: true, value })

  let ended = 0
  const mic = analyseMicrophone(() => ended++)
  const on = () => tracks.filter((track) => track.on).length
  assert.equal(asked.length, 0)
  assert.equal(await mic.start({ deviceId: 'desk' }), 'Room')
  assert.deepEqual(asked[0], {
    echoCancellation: false,
    noiseSuppression: false,
    autoGainControl: false,
    deviceId: 'desk',
  })
  context.currentTime = 7
  assert.deepEqual(mic.read(), { time: 2, pulses: [], bpm: null, level: 0 })
  await mic.stop()
  context.currentTime = 20
  assert.deepEqual([mic.time, mic.active, on()], [2, false, 0])
  await mic.start()
  context.currentTime = 21
  assert.deepEqual([mic.time, mic.active, on()], [3, true, 1])

  // Only the latest of two overlapping requests keeps a device open.
  const names = await Promise.all([mic.start(), mic.start()])
  assert.deepEqual([names, on()], [[undefined, 'Room'], 1])
  tracks.at(-1).onended()
  assert.deepEqual([ended, mic.active, on()], [1, false, 0])

  deny = true
  await assert.rejects(mic.start(), { name: 'NotAllowedError' })
  deny = false
  blocked = true
  await assert.rejects(mic.start(), /blocked/)
  blocked = false
  assert.deepEqual([mic.active, on()], [false, 0])

  const waiting = mic.start()
  await mic.dispose()
  await mic.dispose()
  assert.deepEqual([await waiting, on()], [undefined, 0])
  const requests = asked.length
  await assert.rejects(mic.start(), { name: 'InvalidStateError' })
  assert.equal(asked.length, requests)
})
