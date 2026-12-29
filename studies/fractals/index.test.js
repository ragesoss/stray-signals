import test from 'node:test'
import assert from 'node:assert/strict'
import { studies } from './index.js'
import { orbit } from './orbit.js'

const [study] = studies
const [flame, crown, scars] = study.patterns

function painter(reduced = false) {
  let pixels
  const context = {
    canvas: { width: 160, height: 160 },
    createImageData(width, height) {
      return { data: new Uint8ClampedArray(width * height * 4) }
    },
    putImageData({ data }) {
      pixels = Buffer.from(data)
    },
  }
  const draw = study.paint(context, reduced)
  return (pattern, t = 0, pulses = [], drift = 0, reset = true) => {
    const title = draw({ t, pulses, reset, resetAt: 0, values: { pattern, drift } })
    return { title, pixels }
  }
}

const attack = (name, t = 0, pitch = 800) => ({ name, t, amount: 0.9, pitch })

test('orbit matches the shader’s distance between successive iterates', () => {
  function shader(x, y) {
    let a = 0,
      b = 0
    for (let i = 0; i < 600; i++) {
      const u = a * a - b * b + x,
        v = 2 * a * b + y
      if (Math.hypot(u - a, v - b) > 100) return i > 540 ? 121 : Math.min(i, 120)
      a = u
      b = v
    }
    return 121
  }
  for (let j = 0; j < 33; j++)
    for (let i = 0; i < 49; i++) {
      const x = i / 17 - 2.02,
        y = j / 30
      assert.equal(orbit(x, y), shader(x, y))
      assert.equal(orbit(x, -y), shader(x, y))
    }
})

test('a pair meets both prints exactly and the shared bud moves between them', () => {
  const draw = painter()
  for (const from of study.patterns)
    for (const to of study.patterns) {
      if (from === to) continue
      const a = draw(from),
        b = draw(to)
      assert.deepEqual(draw({ from, to, mix: 0 }), a)
      assert.deepEqual(draw({ from, to, mix: 1 }), b)
      const mid = draw({ from, to, mix: 0.5 })
      assert.notDeepEqual(mid.pixels, a.pixels)
      assert.notDeepEqual(mid.pixels, b.pixels)
      assert.ok(mid.pixels.every((value, i) => i % 4 !== 3 || value === 255))
    }
})

test('each voice changes every print. A chord leaves a new view through a rest', () => {
  const draw = painter()
  for (const name of study.patterns) {
    const quiet = draw(name)
    const voices = ['bass', 'melody', 'chord', 'drum', 'pluck']
    const views = voices.map((voice) => draw(name, 0.28, [attack(voice)]))
    for (const view of views) assert.notDeepEqual(view, quiet)
    assert.notDeepEqual(views[1], draw(name, 0.28, [attack('melody', 0, 300)]))
    assert.deepEqual(
      draw(
        name,
        9,
        voices.filter((v) => v !== 'chord').map((v) => attack(v)),
      ),
      quiet,
    )
    assert.notDeepEqual(draw(name, 9, [attack('chord')]), quiet)
    assert.deepEqual(draw(name, 9, [], 0), quiet)
    assert.notDeepEqual(draw(name, 9, [], 1), quiet)
  }
})

test('batched notes, tempo ticks, a pause and a reset preserve the same print', () => {
  const draw = painter(),
    batched = painter()
  const pulses = []
  const start = draw(scars)
  for (let i = 0; i < 13; i++) {
    const t = i / 8
    const events = [
      { name: 'clock', t, beats: 0.25 },
      attack(['bass', 'melody', 'drum', 'pluck', 'chord'][i % 5], t, i * 240),
    ]
    pulses.push(...events)
    draw(scars, t, events, 1, false)
  }
  const end = draw(scars, 1.6, [], 1, false)
  assert.deepEqual(batched(scars, 1.6, pulses, 1), end)
  assert.deepEqual(draw(scars, 1.6, [], 1, false), end)
  assert.notDeepEqual(
    batched(
      scars,
      1.6,
      pulses.filter((p) => p.name !== 'clock'),
      1,
    ),
    end,
  )
  assert.deepEqual(draw(scars), start)
})

test('the rotation waits for an attack and reduced motion keeps the first print', () => {
  const draw = painter(),
    fixed = painter(true)
  for (const paint of [draw, fixed]) {
    const start = paint(undefined)
    assert.equal(start.title, flame)
    assert.deepEqual(paint(undefined, 16, [], 0, false), start)
    assert.notDeepEqual(paint(undefined, 16.3, [attack('chord', 16)], 1, false), start)
    const rest = paint(undefined, 24, [], 1, false)
    if (paint === fixed) assert.deepEqual(rest, start)
    else assert.equal(rest.title, crown)
  }
})
