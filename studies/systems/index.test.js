import test from 'node:test'
import assert from 'node:assert/strict'
import { studies } from './index.js'
import { walk } from './walker.js'

const [{ paint, patterns, patternPlacards }] = studies
const note = (name, t = 0, pitch = 200) => ({ name, t, amount: 1, pitch })
function canvas(reduced = false) {
  let pixels
  const draw = paint(
    {
      canvas: { width: 224, height: 168 },
      createImageData(w, h) {
        return { data: new Uint8ClampedArray(w * h * 4) }
      },
      putImageData(image) {
        pixels = Buffer.from(image.data)
      },
    },
    reduced,
  )
  return (t, pattern, pulses = [], drift = 0, reset = t === 0) => {
    const title = draw({
      t,
      reset,
      resetAt: reset ? 0 : undefined,
      pulses,
      values: { drift, pattern },
    })
    return { title, pixels }
  }
}

test('All ten walks fill their grid once in cardinal steps, including isolated starts', () => {
  const files = [4, 1, 10, 3, 11, 2, 6, 8, 5, 7]
  assert.equal(patterns.length, 10)
  files.forEach((file, i) => {
    const { paths, cols, rows } = walk(file)
    assert.ok(patternPlacards[patterns[i]].source.includes('/p' + file + '.fnl?'))
    const seen = new Uint8Array(cols * rows)
    for (const path of paths) {
      for (const [index, cell] of path.entries()) {
        assert.equal(seen[cell], 0)
        seen[cell] = 1
        if (index === 0) continue
        const prev = path[index - 1]
        const dx = Math.abs((cell % cols) - (prev % cols))
        const dy = Math.abs(Math.floor(cell / cols) - Math.floor(prev / cols))
        assert.equal(dx + dy, 1)
      }
    }
    assert.ok(!seen.includes(0))
    // The first seed and path counts distinguish both the shuffle and
    // the priority rules from a plain uniformly random walk.
    if (file === 4) assert.deepEqual([paths[0][0], paths.length], [10963, 20436])
    if (file === 10) assert.deepEqual([paths[0][0], paths.length], [3363, 2741])
  })
})

test('All ten first frames are opaque. Manual pairs meet each original at both ends', () => {
  const draw = canvas()
  const originals = patterns.map((name) => draw(0, name).pixels)
  for (const [i, from] of patterns.entries()) {
    const j = (i + 1) % patterns.length
    const pair = (mix) => draw(0, { from, to: patterns[j], mix }).pixels
    assert.ok(pair(0).equals(originals[i]))
    assert.ok(pair(1).equals(originals[j]))
    const middle = pair(0.5)
    assert.ok(!middle.equals(originals[i]) && !middle.equals(originals[j]))
    const busy = draw(0.38, from, [note('bass'), note('melody'), note('drum')]).pixels
    assert.ok(!busy.equals(originals[i]))
    for (let k = 3; k < busy.length; k += 4) assert.equal(busy[k], 255)
  }
})

test('A chord leaves a changed route. With drift stopped the other gestures settle', () => {
  const draw = canvas(),
    pattern = 'Theology'
  const still = draw(0, pattern).pixels
  for (const name of ['bass', 'melody', 'pluck', 'drum']) {
    const hit = draw(0.29, pattern, [note(name)], 0, true).pixels
    assert.ok(!hit.equals(still))
    assert.ok(draw(6, pattern).pixels.equals(still))
  }
  const held = draw(6, pattern, [note('chord', 0, 0)], 0, true).pixels
  assert.ok(!held.equals(still))
  assert.ok(held.equals(draw(12, pattern).pixels))
  assert.ok(draw(0, pattern).pixels.equals(still))
})

test('Pitch selects starts by octave. Missing paints preserve a phrase and the beat', () => {
  const draw = canvas(),
    pattern = 'Electronics'
  const play = (pitch) => draw(0.21, pattern, [note('melody', 0, pitch)], 0, true).pixels
  assert.ok(play(200).equals(play(1400)))
  assert.ok(!play(200).equals(play(700)))
  const tick = (t) => ({ name: 'clock', t, beats: 0.25 })
  const first = [note('bass'), tick(0)]
  const second = [tick(0.125), note('chord', 0.25), note('melody', 0.4)]
  draw(0, pattern, first, 1)
  draw(0.5, pattern, second, 1)
  const early = draw(0.75, pattern, [], 1).pixels
  const late = draw(0.75, pattern, first.concat(second), 1, true).pixels
  assert.ok(early.equals(late))
  assert.ok(!late.equals(draw(0.75, pattern, [], 0, true).pixels))
})

test('Cycle waits through a rest. Reduced motion keeps the first walk and a gentle tint', () => {
  const list = ['Urbanism', 'Papyrology']
  for (const reduced of [false, true]) {
    const draw = canvas(reduced)
    const first = draw(0, list, [], 1).pixels
    const rest = draw(10, list, [], 1)
    assert.equal(rest.title, list[0])
    assert.equal(rest.pixels.equals(first), reduced)
    const struck = draw(10.3, list, [note('chord', 10)], 1)
    assert.ok(!struck.pixels.equals(first))
    const after = draw(16, list, [], 1)
    assert.equal(after.title, reduced ? list[0] : list[1])
    assert.equal(after.pixels.equals(first), reduced)
  }
})
