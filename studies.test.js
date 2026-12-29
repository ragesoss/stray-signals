import test from 'node:test'
import assert from 'node:assert/strict'
import { city, substrate } from './substrate.js'
import { sea, lagoon } from './lagoon.js'
import { combinePictures } from './surface.js'

const frame = (t, pulses = [], reset = false) => ({ t, pulses, reset })
const hit = (name, t = 0, pitch = 0) => ({ name, amount: 1, t, pitch })
const tick = (t) => ({ name: 'clock', beats: 0.25, t })

function burst(i) {
  const t = i * 0.24
  const parts = ['bass', 'melody', 'chord', 'drum', 'pluck']
  return [tick(t), hit(parts[i % parts.length], t, (i * 500) % 1200)]
}

test('Lagoon transports a disturbance across one crest before it reaches another', () => {
  const wave = sea()
  const still = wave(frame(0))
  const early = wave(frame(0.09, [hit('bass')]))
  const late = wave(frame(0.53))
  const row = 3
  function trough(scene) {
    const lift = scene.bands[row].edge.map((y, i) => still.bands[row].edge[i] - y)
    return lift.indexOf(Math.max(...lift))
  }
  assert.ok(trough(late) > trough(early) + 20)
  assert.deepEqual(early.bands[row + 1], still.bands[row + 1])
  assert.notDeepEqual(late.bands[row + 1], still.bands[row + 1])
  assert.deepEqual(wave(frame(4)), still)
})

test('Lagoon carries the foam between frames, keeps its layers ordered and resets', () => {
  const wave = sea()
  const still = wave(frame(0))
  const hits = ['drum', 'melody', 'pluck', 'bass', 'chord'].map((n) => hit(n))
  const first = wave(frame(0.24, hits))
  assert.equal(first.bands[3].spray.length, 3)
  const next = wave(frame(0.5, [tick(0.25), tick(0.375), tick(0.5)]))
  assert.equal(next.beat, 0.5)
  assert.equal(next.bands[3].spray[0].age, 0.5)
  for (let i = 1; i < next.bands.length; i++)
    assert.ok(next.bands[i].edge.every((v, j) => v > next.bands[i - 1].edge[j]))
  assert.deepEqual(wave(frame(0, [], true)), still)
  const fixed = sea(true)(frame(0.3, [...hits, tick(0), tick(0.125)]))
  assert.ok(fixed.bands[3].light > 0)
  assert.deepEqual(fixed.bands[3].edge, still.bands[3].edge)
  assert.deepEqual(fixed.bands[3].spray, [])
})

function network(reduced = false) {
  const paths = new Map()
  let washed = 0
  const draw = city(
    {
      clear() {
        paths.clear()
      },
      wash() {
        washed++
      },
      mark(line) {
        paths.set(line.id, line)
      },
    },
    reduced,
  )
  return { paths, draw, coats: () => washed }
}

test('Substrate starts blank, forks at right angles and grows through a rest', () => {
  const { paths, draw } = network()
  assert.equal(draw(frame(0)).steps, 0)
  assert.equal(draw(frame(0, [hit('bass')])).active, 2)
  draw(frame(0.5, [hit('melody', 0.3, 700)]))
  const branch = paths.get(3)
  assert.ok(branch.parent)
  assert.ok(Math.abs(Math.cos(paths.get(branch.parent).angle - branch.angle)) < 1e-7)
  const rest = draw(frame(24))
  assert.equal(rest.active, 0)
  assert.ok(paths.size > 3)
  assert.deepEqual(draw(frame(25)), rest)
  assert.equal(draw(frame(0, [], true)).steps, 0)
  assert.equal(paths.size, 0)
})

test('Substrate arrival order survives missed worker frames, including a reset', () => {
  const a = network(),
    b = network()
  let pending, state
  for (let i = 0; i < 38; i++) {
    const f = frame(i * 0.24, burst(i), i === 0)
    state = a.draw(f)
    pending = combinePictures(pending, f)
  }
  assert.deepEqual(b.draw(pending), state)
  assert.deepEqual(a.paths, b.paths)
})

test('Substrate evolves past a full sheet and reduced motion settles each hit immediately', () => {
  const active = network()
  let state
  for (let i = 0; i < 620; i++) state = active.draw(frame(i * 0.24, burst(i)))
  assert.ok(state.page >= 1 && state.steps > 0 && active.coats() > 0)
  const fixed = network(true)
  const first = fixed.draw(frame(0, [hit('bass')]))
  assert.ok(first.steps > 0)
  assert.equal(first.active, 0)
  assert.deepEqual(fixed.draw(frame(5)), first)
})

test('both renderers restore their exact opening pixels on Stop', () => {
  for (const paint of [substrate, lagoon]) {
    let pixels
    const draw = paint({
      createImageData(w, h) {
        return { data: new Uint8ClampedArray(w * h * 4) }
      },
      putImageData(image) {
        pixels = Buffer.from(image.data)
      },
    })
    draw(frame(0, [], true))
    const before = pixels
    draw(frame(0.42, [hit('bass'), hit('melody')]))
    assert.ok(!before.equals(pixels))
    draw(frame(0, [], true))
    assert.ok(before.equals(pixels))
  }
})
