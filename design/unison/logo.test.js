import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mountStudy, studyInfo, pictureFor } from '../../stray-signals.js'
import { mountLogo, marks, palettes } from './logo.js'
import { pigments, paintAt, logoWaves } from './inks.js'
import { score } from './marks.js'

const info = studyInfo('Light & Ink')
const rgb = ['#fa3355', '#bbbbbb', '#00ffff']
const cmyk = ['#113355', '#224466', '#778866']

test('the host can discover all marks, override inks and send a chord without a root event', () => {
  assert.equal(info.marks, marks)
  assert.equal(info.palettes, palettes)
  assert.deepEqual(marks, ['pair', 'm', 's'])
  assert.deepEqual(palettes, ['triad', 'complement', 'quarter', 'split', 'fifths', 'tonal'])
  const tones = [0, 400, 700, 1100]
  const custom = { rgb: [...rgb], cmyk }
  const frame = pictureFor(
    info,
    1,
    [
      { name: 'chord', tones, callback() {} },
      { name: 'melody', pitch: 0, amount: 1.4, t: 0 },
      { name: 'chord', tones: [0, NaN, 500] },
      { name: 'drum', pitch: 0 },
      { name: 'pluck', pitch: 0, t: 2 },
      { name: 'melody', pitch: 0, amount: 0 },
    ],
    { palette: custom, tonic: -3 },
    true,
  )
  tones[1] = 1
  custom.rgb[0] = '#000000'
  assert.deepEqual(frame.values.palette, { rgb, cmyk })
  assert.equal(frame.values.tonic, 9)
  assert.deepEqual(frame.pulses, [
    { name: 'melody', t: 0, pitch: 0, amount: 1 },
    { name: 'chord', t: 1, pitch: 0, amount: 1, tones: [0, 400, 700] },
  ])
  const relative = pictureFor(
    info,
    1,
    [{ name: 'chord', pitch: 0, tones: [0, 300, 700] }],
    { tonic: 9, relativePitch: true },
    true,
  )
  assert.deepEqual(relative.pulses, [
    { name: 'chord', t: 1, pitch: 900, amount: 1, tones: [900, 1200, 1600] },
  ])
  for (const palette of [[], Array(3), 'constructor', { rgb }, ['red', '#333', '#444']]) {
    const p = pictureFor(info, 0, [], { palette, mark: 'wrong', medium: 'wrong' }, true)
    assert.equal(p.values.palette, 'triad')
    assert.equal(p.values.mark, 'pair')
    assert.equal(p.values.medium, 'both')
  }
  assert.deepEqual(pictureFor(info, 0, [], { palette: ['#000', '#abc', '#fff'] }).values.palette, [
    '#000000',
    '#aabbcc',
    '#ffffff',
  ])
})

test('custom colours remain exact in both media and the tonic survives every attack', () => {
  const waves = paintAt([{ name: 'chord', t: 0, pitch: 0, tones: [0, 400, 700], amount: 1 }], 1.975)
  for (const custom of [rgb, { rgb, cmyk }]) {
    for (const side of ['m', 's']) {
      const paint = pigments({ model: 'both', custom, voices: true, accent: 0.4 }, score())
      const pens = side === 's' && custom.cmyk ? cmyk : rgb
      for (const i of [0, 1, 2]) {
        assert.equal(paint(i, 0, side), pens[i])
        assert.equal(paint(i, 4, side, waves), pens[0])
      }
    }
  }
})

test('the same three chord-map pulses drive both marks and the main drawing', () => {
  const strikes = [900, 1200, 1600].map((pitch) => ({ name: 'chord', t: 1, pitch, amount: 1 }))
  const grouped = [{ ...strikes[0], tones: strikes.map((p) => p.pitch) }]
  const paint = pigments({ voices: true }, score())
  for (const [side, time] of [['m', 1.8], ['s', 3.8]]) {
    const separate = logoWaves(strikes, time)
    const together = logoWaves(grouped, time)
    assert.deepEqual(separate.map((w) => w.voice), [0, 1, 2])
    for (const i of [0, 1, 2])
      assert.equal(paint(i, 1, side, separate), paint(i, 1, side, together))
  }
})

test('two mounts share a clock, replay, resize and reset independently', (t) => {
  const global = (key, value) => {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { configurable: true, value })
    t.after(() =>
      previous ? Object.defineProperty(globalThis, key, previous) : delete globalThis[key],
    )
  }
  const observers = []
  global(
    'ResizeObserver',
    class {
      constructor(resize) {
        this.resize = resize
      }
      observe() {
        observers.push(this)
      }
      disconnect() {
        this.done = true
      }
    },
  )
  global('devicePixelRatio', 2)
  global('Path2D', class {})
  global('document', {
    createElement() {
      const canvas = {
        style: {},
        remove() {
          this.removed = true
        },
      }
      const g = {
        canvas,
        setTransform() {},
        resetTransform() {},
        beginPath() {},
        arc() {},
        fillRect() {},
        clearRect() {
          canvas.colors = []
        },
        stroke() {
          canvas.colors.push(this.strokeStyle.stops)
        },
        fill() {
          canvas.colors.push(this.fillStyle.stops ?? this.fillStyle)
        },
        createLinearGradient() {
          return {
            stops: [],
            addColorStop(_, c) {
              this.stops.push(c)
            },
          }
        },
      }
      canvas.getContext = () => g
      return canvas
    },
  })
  const root = { clientWidth: 90, clientHeight: 40, append() {} }
  const opts = { reducedMotion: false, onError: assert.fail }
  const m = mountStudy(root, info.name, { ...opts, values: { mark: 'm', palette: rgb } })
  const s = mountLogo(root, { ...opts, values: { mark: 's', palette: cmyk } })
  assert.deepEqual([s.canvas.width, s.canvas.height], [180, 80])
  const hit = Object.freeze([Object.freeze({ name: 'bass', pitch: 900, t: 1 })])
  for (const v of [m, s]) {
    const opening = v.canvas.colors
    v.frame(1, hit)
    v.frame(1.7)
    const played = v.canvas.colors
    assert.notDeepEqual(played, opening)
    assert.equal(played.at(-1), v === m ? rgb[0] : cmyk[0])
    v.frame(0)
    assert.deepEqual(v.canvas.colors, opening)
    v.frame(1.7, hit)
    assert.deepEqual(v.canvas.colors, played)
    v.frame(1.7, [], { palette: 'quarter' })
    assert.notDeepEqual(v.canvas.colors, played)
    v.frame(1.7)
    assert.deepEqual(v.canvas.colors, played)
    v.frame(5)
    assert.deepEqual(v.canvas.colors, opening)
    v.frame(0)
    v.frame(1.7, hit)
  }
  const played = s.canvas.colors
  root.clientWidth = 96
  observers[1].resize()
  assert.equal(s.canvas.width, 192)
  assert.deepEqual(s.canvas.colors, played)
  m.frame(null)
  m.dispose()
  m.frame(1.7, hit)
  assert.ok(m.canvas.removed && observers[0].done)
  assert.deepEqual(s.canvas.colors, played)
  s.dispose()
  const still = mountLogo(root, { ...opts, reducedMotion: true })
  const atRest = still.canvas.colors
  still.frame(1.7, hit)
  assert.equal(still.canvas.colors, atRest)
  still.dispose()
})
