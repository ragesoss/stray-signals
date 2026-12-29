import test from 'node:test'
import assert from 'node:assert/strict'
import { reflect, reflections, reflectionScore, size } from './reflections.js'
import { studyInfo, pictureFor } from './stray-signals.js'
import { combinePictures } from './surface.js'

test('the six reflections stay on the wall and preserve the tangential velocity', () => {
  const path = new Float64Array(14)
  for (const r of [1, 0.8, 0.2]) {
    for (let i = 0; i < 2000; i += 13) {
      const angle = Math.PI * (0.5 + (i + 0.5) / 2000)
      reflect(path, r, 0, Math.cos(angle), Math.sin(angle))
      const tangent = r * Math.sin(angle)
      for (let k = 2; k < path.length; k += 2) {
        const x = path[k],
          y = path[k + 1]
        const dx = x - path[k - 2],
          dy = y - path[k - 1]
        assert.ok(Math.abs(Math.hypot(x, y) - 1) < 1e-8)
        assert.ok(Math.abs((x * dy - y * dx) / Math.hypot(dx, dy) - tangent) < 1e-8)
      }
    }
  }
})

const info = studyInfo('Reflections')
const frame = (t, pulses = [], reset = false, drift = 1) =>
  pictureFor(info, t, pulses, { drift }, reset)
function sketch(reduced = false) {
  let sheet
  const paint = reflections(
    {
      createImageData(w, h) {
        assert.deepEqual([w, h], [size, size])
        return { data: new Uint8ClampedArray(w * h * 4) }
      },
      putImageData(image) {
        sheet = Buffer.from(image.data.buffer)
      },
    },
    reduced,
  )
  return (picture) => {
    paint(picture)
    return Buffer.from(sheet)
  }
}

test('Reflections is a single Circles study with a moving, beat-driven light', () => {
  assert.equal(info.patterns, undefined)
  assert.equal(info.credit.collection, 'Circles')
  assert.equal(info.credit.work, 'Reflections')
  assert.equal(info.credit.artist, 'Akshay Nair')
  const draw = sketch()
  const opening = draw(frame(0, [], true))
  const moved = draw(frame(3))
  assert.ok(!opening.equals(moved))
  assert.ok(draw(frame(0, [], true)).equals(opening))
  const frames = [
    frame(0, [{ name: 'clock', t: 0 }], true),
    frame(0.5, [{ name: 'clock', t: 0.5 }]),
    frame(3),
  ]
  const clocked = frames.map(draw).at(-1)
  assert.ok(!clocked.equals(moved))
  assert.ok(draw(frames.reduce(combinePictures)).equals(clocked))
  assert.ok(draw(frame(0, [], true, 0)).equals(opening))
  assert.ok(draw(frame(3, [], false, 0)).equals(opening))
  for (const name of info.inputs.slice(0, 5)) {
    const hit = draw(frame(1, [{ name, t: 0.6, pitch: 700 }], true, 0))
    assert.ok(!opening.equals(hit), name)
  }
  const still = sketch(true)
  assert.ok(still(frame(0, [], true)).equals(opening))
  assert.ok(!still(frame(2, [{ name: 'bass', t: 1.5 }])).equals(opening))
  assert.ok(still(frame(7)).equals(opening))
})

test('launched light stays on its original path through bass motion and skipped paints', () => {
  const frames = [
    frame(20, [{ name: 'clock', t: 20 }], true),
    frame(20.5, [
      { name: 'clock', t: 20.5 },
      { name: 'melody', t: 20.5, pitch: 200 },
    ]),
    frame(20.7, [
      { name: 'drum', t: 20.7 },
      { name: 'pluck', t: 20.7, pitch: 400 },
    ]),
    frame(20.9, [{ name: 'bass', t: 20.9 }]),
    frame(21.5),
  ]
  const score = reflectionScore()
  const played = frames.map(score)
  const atLaunch = played[2],
    after = played.at(-1)
  assert.equal(after.packets.length, 2)
  for (const p of after.packets) assert.deepEqual(p.source, atLaunch.source)
  assert.notDeepEqual(after.source, atLaunch.source)
  assert.deepEqual(reflectionScore()(frames.reduce(combinePictures)), after)
  assert.equal(score(frame(23)).packets.length, 0)
  assert.equal(reflectionScore(true)(frames.reduce(combinePictures)).packets.length, 0)
  const draw = sketch()
  const pixels = frames.map(draw).at(-1)
  assert.ok(draw(frames.reduce(combinePictures)).equals(pixels))
})

test('a pluck crosses the sheet, repeats by octave and fades without shifting a held lamp', () => {
  const draw = sketch()
  const resting = draw(frame(0, [], true, 0))
  function send(pitch) {
    const start = draw(frame(0, [{ name: 'pluck', pitch, t: 0 }], true, 0))
    assert.ok(resting.equals(start))
    return draw(frame(0.22, [], false, 0))
  }
  const first = send(400)
  assert.ok(first.equals(send(1600)))
  assert.ok(!first.equals(send(800)))
  assert.ok(!first.equals(draw(frame(0.65, [], false, 0))))
  assert.ok(resting.equals(draw(frame(2.2, [], false, 0))))
  send(200)
  assert.ok(resting.equals(draw(frame(0, [], true, 0))))
})
