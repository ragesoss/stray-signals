import assert from 'node:assert/strict'
import { test } from 'node:test'
import { studies } from './index.js'

function page(reduced = false) {
  let pixels
  const draw = studies[0].paint(
    {
      createImageData(w, h) {
        assert.deepEqual([w, h], [1024, 1024])
        return { data: new Uint8ClampedArray(4 * w * h) }
      },
      putImageData(image) {
        pixels = Buffer.from(image.data.buffer)
      },
    },
    reduced,
  )
  return (t, pulses = [], drift = 1, reset = false) => {
    draw({ t, pulses, values: { drift }, resetAt: 0, reset })
    return pixels
  }
}
const hit = (name = 'bass', t = 0, pitch = 0) => ({ name, pitch, t, amount: 1 })
const rest = page()(0)
const snapshot = (pulses, t = 0.4, drift = 1) => page()(t, pulses, drift)

// Count pixels of ink and measure how far from the point the threads reach.
function marks(pixels) {
  let count = 0,
    radius = 0
  for (let i = 0; i < 1024 * 1024; i++) {
    if (pixels[i * 4] === 51 && pixels[i * 4 + 1] === 51 && pixels[i * 4 + 2] === 45) continue
    count++
    const x = (i % 1024) - 511.5,
      y = Math.floor(i / 1024) - 511.5
    radius = Math.max(radius, x * x + y * y)
  }
  return { count, radius: Math.sqrt(radius) }
}

test('The silent point survives a clock and returns after release, reset and rewind', () => {
  const draw = page()
  assert.deepEqual([...rest.subarray(0, 4)], [51, 51, 45, 255])
  const centre = (512 * 1024 + 512) * 4
  assert.deepEqual([...rest.subarray(centre, centre + 4)], [248, 249, 250, 255])
  assert.ok(marks(rest).radius < 3.25)
  assert.ok(draw(0.1, [hit('clock'), { ...hit(), amount: 0 }, hit('pluck', 0.2)]).equals(rest))
  assert.ok(!draw(0.4, [hit()]).equals(rest))
  assert.ok(draw(3).equals(rest))
  assert.ok(!draw(4, [hit('chord', 3.5)]).equals(rest))
  assert.ok(draw(4, [], 1, true).equals(rest))
  draw(5, [hit('chord', 4.6)])
  assert.ok(draw(0).equals(rest))
})

test('A bass attack opens at the centre and reaches the rim before folding back', () => {
  const draw = page()
  const a = marks(draw(0.07, [hit()]))
  const b = marks(draw(0.18))
  const c = marks(draw(0.53))
  const d = marks(draw(1.6))
  assert.ok(a.radius > 10 && a.radius < b.radius && b.radius < c.radius)
  assert.ok(c.radius > 560 && c.count > 140000)
  assert.ok(d.radius < b.radius && d.count < b.count)
  const quiet = marks(snapshot([{ ...hit(), amount: 0.22 }], 0.53))
  assert.ok(quiet.radius < c.radius * 0.6)
  assert.ok(draw(2.2).equals(rest))
  assert.ok(!snapshot([{ ...hit(), duration: 3 }], 2.2).equals(rest))
})

test('Five distinct waves respond to cents, octave, overlap and drift', () => {
  const voices = ['melody', 'chord', 'pluck', 'bass', 'drum']
  const images = voices.map((name) => snapshot([hit(name)]))
  for (const [i, image] of images.entries()) {
    assert.ok(!image.equals(rest))
    assert.ok(images.slice(i + 1).every((other) => !image.equals(other)))
  }
  const melody = images[0]
  for (const pitch of [-1200, -31, 31, 700, 1200]) {
    assert.ok(!melody.equals(snapshot([hit('melody', 0, pitch)])))
  }
  assert.ok(!melody.equals(snapshot([hit('melody'), hit('drum', 0.2)])))
  assert.ok(melody.equals(snapshot([hit('melody')], 0.8, 0)))
  assert.ok(melody.equals(snapshot([hit('melody')], 0.32, 1.5)))
})

test('A batch of attacks replays the same picture after skipped frames', () => {
  const events = [hit(), hit('pluck', 0.12), { ...hit('chord', 0.33), pitch: undefined }]
  const draw = page()
  for (const p of events) draw(p.t, [p])
  const frame = Buffer.from(draw(0.87))
  assert.ok(frame.equals(snapshot(events, 0.87)))
  assert.ok(frame.equals(draw(0.87, events, 1, true)))
  assert.ok(frame.equals(draw(0.87, [], 0)))
})

test('Reduced motion fades in the stationary print and holds it through a sustain', () => {
  const draw = page(true)
  const rise = Buffer.from(draw(0.08, [{ ...hit(), duration: 3 }]))
  const full = Buffer.from(draw(0.8))
  assert.ok(!rise.equals(full))
  assert.ok(marks(rise).radius > 650)
  assert.ok(full.equals(draw(2.1)))
  assert.ok(rest.equals(draw(6)))
})

test('A second strike sends a new flash through a sustain and the outer threads keep moving', () => {
  const held = { ...hit(), duration: 4 }
  const base = snapshot([held], 1.6)
  const later = snapshot([held], 1.69)
  const repeat = snapshot([held, hit('bass', 1.54)], 1.6)
  let rim = 0,
    hub = 0
  for (let i = 0; i < base.length; i += 4) {
    const r2 = (((i / 4) % 1024) - 512) ** 2 + (Math.floor(i / 4096) - 512) ** 2
    if (r2 > 390 ** 2 && Math.abs(base[i] - later[i]) > 50) rim++
    if (r2 < 110 ** 2 && Math.abs(base[i] - repeat[i]) > 50) hub++
  }
  assert.ok(rim > 5000 && hub > 2000, JSON.stringify({ rim, hub }))
})
