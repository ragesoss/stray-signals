import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { studies } from './index.js'

// Capture the live pen positions separately from the retained layer.
class Paper {
  getContext() {
    return this
  }
  translate() {}
  save() {}
  restore() {}
  beginPath() {}
  drawImage() {}
  stroke() {}
  fillRect() {
    this.trace = []
  }
  moveTo(x, y) {
    this.lineTo(x, y)
  }
  lineTo(x, y) {
    assert.ok(Math.abs(x) <= 288 && Math.abs(y) <= 288)
    this.trace?.push(Math.round(x * 1000), Math.round(y * 1000))
  }
}
const previous = globalThis.OffscreenCanvas
globalThis.OffscreenCanvas = Paper

const [study] = studies
const c = new Paper()
const run = study.paint(c)
const shot = (t, pulses = [], pattern = 'p5', drift = 1) => {
  run({ t, pulses, values: { pattern, drift }, reset: t === 0 })
  return c.trace
}
const hit = (name, t, pitch = 7100) => ({ name, t, pitch, amount: 0.8 })
const lines = (name) =>
  readFileSync(new URL('./upstream/' + name + '.fnl', import.meta.url), 'utf8')
    .trimEnd()
    .split('\n').length
let total = lines('constraints')
for (const pattern of study.patterns) {
  const n = lines(pattern)
  assert.equal(study.patternPlacards[pattern].code, n + ' lines of Fennel')
  total += n
  const initial = shot(0, [], pattern)
  assert.ok(initial.length > 1000)
  assert.notDeepEqual(shot(2, [], pattern), initial)
  assert.deepEqual(shot(0, [], pattern), initial)
}
assert.equal(study.code, total + ' lines of Fennel')

const still = shot(0, [], 'p5', 0)
assert.deepEqual(shot(10, [], 'p5', 0), still)
const reduced = study.paint(c, true)
reduced({ t: 0, reset: true })
const fixed = c.trace
reduced({ t: 26, pulses: [hit('chord', 12)] })
assert.deepEqual(c.trace, fixed)

const played = (pulses) => {
  shot(0)
  return shot(2, pulses)
}
const voices = ['bass', 'chord', 'pluck', 'melody', 'drum']
const quiet = played([])
for (const voice of voices) {
  const trace = played([hit(voice, 1)])
  assert.notDeepEqual(trace, quiet)
  assert.notDeepEqual(trace, played([hit(voice, 1, 7310)]))
  assert.notDeepEqual(trace, played([hit(voice, 1.25)]))
}
assert.notDeepEqual(
  played([
    { name: 'clock', t: 0, beats: 1 },
    { name: 'clock', t: 0.5, beats: 1 },
  ]),
  quiet,
)

const pair = ['p2', 'p8']
const phrase = [hit('chord', 10.25), hit('melody', 11), hit('bass', 12), hit('drum', 12.4)]
shot(0, [], pair)
const batched = shot(14, phrase, pair)
shot(0, [], pair)
for (let i = 1; i <= 140; i++)
  shot(
    i / 10,
    phrase.filter((p) => p.t > (i - 1) / 10 && p.t <= i / 10),
    pair,
  )
assert.deepEqual(c.trace, batched)
assert.equal(run({ t: 19, values: { pattern: pair } }), 'p8')
assert.deepEqual(shot(0, [], { from: 'p2', to: 'p8', mix: 1 }), shot(0, [], 'p8'))

if (previous === undefined) delete globalThis.OffscreenCanvas
else globalThis.OffscreenCanvas = previous
