import test from 'node:test'
import assert from 'node:assert/strict'
import { chamber, positionAt, distanceAt } from './chamber.js'
import { combinePictures } from './gart.js'
import { chamberPulses } from './mode-stage.js'

const bass = (t) => ({ name: 'flare', amount: 0.95, t })
const melody = (t) => ({ name: 'reply', amount: 0.95, t })

test('an attack cuts an existing arc at the audible time and launches all daughters there', () => {
  const run = chamber()
  const at = 0.41
  const before = run(at - 0.01)
  const predictions = before.tracks.map((track) => ({ track, pos: positionAt(track, at) }))
  assert.equal(before.vertices.length, 0)
  const { vertices, tracks } = run(at + 0.03, [bass(at)])
  const [{ track, pos }] = predictions.filter(({ track }) => track.end === at)
  assert.equal(vertices.length, 1)
  assert.equal(vertices[0].t, at)
  assert.deepEqual(positionAt(track, at + 0.03), pos)
  assert.equal(distanceAt(track, at + 1), distanceAt(track, at))
  const children = tracks.filter((p) => p.start === at)
  assert.ok(children.length > 0)
  for (const child of children) {
    assert.equal(child.points[0].x, pos.x)
    assert.equal(child.points[0].y, pos.y)
    assert.notEqual(child.points[0].h, pos.h)
    assert.ok(distanceAt(child, at + 0.03) > 0)
  }
})

test('melody can split the previous outgoing branch and wind to a stop', () => {
  const run = chamber()
  const first = run(0, [bass(0)])
  const daughters = first.tracks.filter((track) => track.start === 0)
  const t = 0.46
  const reply = run(t, [melody(t)])
  assert.ok(daughters.some((p) => p.end === t))
  const curl = reply.tracks.find((p) => p.start === t && p.light)
  assert.ok(curl)
  const { points } = curl
  const firstTurn = Math.abs(points[1].h - points[0].h)
  const lastTurn = Math.abs(points.at(-1).h - points.at(-2).h)
  assert.ok(lastTurn > firstTurn * 3)
  assert.ok(Math.abs(points.at(-1).h - points[0].h) > Math.PI * 2)
})

test('MC sends held bass and pitch classes, ignoring unrelated events and zero strength', () => {
  const queue = [
    { kind: 'bassheld', t: 0.1, at: 320 },
    { kind: 'melody', t: 0.1, at: 740 },
    { kind: 'arp', t: 0.2, at: 95 },
    { kind: 'step', t: 0.3 },
    { kind: 'drum', t: 0.3 },
    { kind: 'bass', t: 0.3, v: 0 },
  ]
  const pulses = chamberPulses(queue)
  assert.deepEqual(
    pulses.map((p) => p.name),
    ['flare', 'reply', 'knock', 'flare'],
  )
  assert.equal(pulses[1].pitch, 740)
  const shot = chamber()(0.32, pulses)
  assert.deepEqual(
    shot.vertices.map((v) => v.t),
    [0.1, 0.2],
  )
  assert.ok(shot.tracks.some((p) => p.start === 0.2 && p.kind === 'delta'))
  assert.equal(shot.tracks.filter((p) => p.end === 0.2).length, 0)
})

test('coalescing frames preserves exact onset times and drops pre-reset attacks', () => {
  const start = { t: 40, reset: true, pulses: [bass(40)] }
  const next = { t: 40.5, reset: false, pulses: [melody(40.45)] }
  const end = { t: 40.6, reset: false, pulses: [] }
  const merged = combinePictures(combinePictures(start, next), end)
  assert.equal(merged.resetAt, 40)
  assert.equal(merged.t, 40.6)
  assert.deepEqual(merged.pulses, [bass(40), melody(40.45)])
  assert.equal(combinePictures(merged, start), start)
})

test('same collision geometry across frame rates and pauses', () => {
  function replay(hz) {
    const run = chamber()
    const cues = Array.from({ length: 42 }, (_, i) => (i % 3 ? melody : bass)(i * 0.23))
    let shot
    for (let i = 0; i <= 10 * hz; i++) {
      const t = i / hz,
        due = []
      while (cues.length && cues[0].t <= t) due.push(cues.shift())
      shot = run(t, due)
      run(t)
    }
    return shot.tracks.map((p) => [p.start, p.end, p.kind, p.red, positionAt(p, 10)])
  }
  assert.deepEqual(replay(12), replay(60))
})

test('three minutes of attacks give way to new beams, without permanent marks', () => {
  const run = chamber()
  const seen = new Set()
  let shot
  for (let i = 0; i < 1800; i++) {
    const t = i / 10
    shot = run(t, [i % 2 ? bass(t) : melody(t)])
    assert.equal(shot.vertices.at(-1).t, t)
    assert.ok(shot.tracks.length < 220)
    if (shot.vertices.at(-1).red) seen.add(Math.floor(t / 10))
  }
  assert.ok(seen.size >= 15)
  const rest = run(205)
  assert.equal(rest.vertices.length, 0)
  assert.ok(rest.tracks.every((track) => track.start > 180 && !track.red && !track.light))
  assert.ok(rest.tracks.some((track) => track.end > 205))
})
