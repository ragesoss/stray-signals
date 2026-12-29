import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import { test } from 'node:test'
import { score } from '../score.js'
import { performance, patterns, ways, knobs, tuned, photos, voices, placeOf, centsAt, photoOf } from './mix.js'
import { breadth, count, shares } from './motion.js'

const hit = (name, t, pitch = 0, amount = 0.8, more) => ({ name, t, pitch, amount, ...more })
const phrase = [hit('chord', 1, 700), hit('bass', 1, -1200), hit('melody', 1.3, 400, 0.95), hit('drum', 1.5), hit('pluck', 1.6, 900)]
const play = (notes, reduced) => {
  const p = performance(reduced)
  for (const n of notes) p.strike(n)
  return p
}
const places = ({ poses }) => poses.flatMap((p) => [p.x, p.y, p.turn, p.zoom, p.ripple, p.stretch])
const level = ({ weights }) => weights.every((w) => w === 1)
const home = (m) => m.resting && level(m) && !m.focused.length && places(m).every((v) => v === 0)
// The room's phrase, with the loudness of each moment set by gain.
function* room(way, seconds, gain = () => 1, fps = 10) {
  const p = performance(), next = score()
  for (let k = 0; k < seconds * fps; k++) {
    const { t, pulses } = next(1 / fps, 88)
    for (const u of pulses) p.strike({ ...u, amount: Math.min(1, u.amount * gain(t)) })
    yield { t, ...p.mix(t, 1, way) }
  }
}

test('the study carries exactly the sixteen photographs of the print', () => {
  const files = readdirSync(new URL('./photos', import.meta.url)).sort()
  assert.deepEqual(files, photos.map((id, i) => `${String(i).padStart(2, '0')}-${id}.webp`))
  assert.deepEqual(Object.values(voices).flat().sort((a, b) => a - b), photos.map((_, i) => i))
})

test('silence is the 2008 composite: sixteen equal exposures in their places', () => {
  for (const way of [...patterns, undefined]) {
    assert.ok(home(performance().mix(0, 1, way)))
    const p = play(phrase)
    assert.ok(!p.mix(3, 1, way).resting)
    assert.ok(home(p.mix(1.6 + 6 + 20.01, 1, way)), way)
  }
})

test('skipped frames do not change a later picture', () => {
  for (const way of patterns) {
    const often = performance()
    let next = 0
    for (let t = 0; t < 9; t += 1 / 60) {
      while (phrase[next]?.t <= t) often.strike(phrase[next++])
      often.mix(t, 1, way)
    }
    assert.deepEqual(often.mix(9, 1, way), play(phrase).mix(9, 1, way))
  }
})

test('photographs glide: no drum, note, chord or return can shake them', () => {
  for (const way of patterns) {
    const p = performance(), dt = 1 / 60
    let before, speeds
    for (let k = 0; k < 60 * 60; k++) {
      const t = k * dt, sounding = t < 20 || t > 34 // a rest long enough to turn back in
      if (sounding && k % 10 === 0) p.strike(hit('drum', t, 0, 0.6))
      if (sounding && k % 20 === 0) p.strike(hit(['melody', 'pluck', 'bass'][(k / 20) % 3], t, (k * 35) % 2400))
      if (sounding && k % 160 === 0) p.strike(hit('chord', t, k * 5))
      const now = places(p.mix(t, 1, way))
      const speed = before && now.map((v, i) => (v - before[i]) / dt)
      if (speeds)
        speed.forEach((v, i) => {
          assert.ok(Math.abs(v) < 0.15, `${way} too fast ${v} at ${t}`)
          assert.ok(Math.abs(v - speeds[i]) < 0.006, `${way} jolt ${v - speeds[i]} at ${t}`)
        })
      before = now
      speeds = speed
    }
  }
})

test('drums move nothing', () => {
  const quiet = play([hit('melody', 0, 400)]), loud = play([hit('melody', 0, 400)])
  for (let t = 0; t < 4; t += 0.25) loud.strike(hit('drum', t, 0, 1))
  assert.deepEqual(places(quiet.mix(4, 1, 'Equal parts')), places(loud.mix(4, 1, 'Equal parts')))
})

test('Equal parts never changes the recipe, only where the photographs are', () => {
  const far = new Float64Array(count)
  for (const m of room('Equal parts', 120)) {
    assert.ok(level(m) && !m.focused.length)
    m.poses.forEach((p, i) => (far[i] = Math.max(far[i], Math.hypot(p.x, p.y))))
  }
  assert.ok(far.every((d) => d > 0.05), 'every photograph travels')
})

test('one photograph stands alone only at the height of a swell', () => {
  const least = (gain) => Math.min(...[...room('Ensemble', 150, gain)].filter((m) => m.t > 60).map((m) => breadth(m.thin)))
  assert.ok(least(() => 1) > 9, 'the usual phrase stays crowded')
  assert.ok(least((t) => (t > 90 && t < 112 ? 1 : 0.5)) < 1.5, 'a swell clears the sheet')
})

test('shares always add up, stay level in a crowd and change hands slowly', () => {
  for (let s = 0; s < 600; s += 7)
    for (const thin of [0.2, 0.5, 0.7, 0.9, 1]) {
      const w = shares(s, thin, 3, 1)
      assert.ok(Math.abs(w.reduce((a, b) => a + b) - count) < 1e-9)
      if (thin <= 0.7) assert.ok(Math.max(...w) < 0.18 * count, 'nobody leads')
      if (thin === 1) assert.ok(w[3] > 0.999 * count, 'the last one is alone')
    }
  let before, stood
  for (const m of room('Ensemble', 160, (t) => (t > 90 && t < 112 ? 1 : 0.5), 60)) {
    if (before) m.weights.forEach((w, i) => assert.ok(Math.abs(w - before[i]) < 0.006 * count, 'at ' + m.t))
    if (stood) places(m).forEach((v, i) => assert.ok(Math.abs(v - stood[i]) < 0.15 / 60, 'too fast at ' + m.t))
    before = m.weights
    stood = places(m)
  }
})

test('a strong melody note focuses its own photograph where it falls', () => {
  const seen = (note, way = 'Ensemble') => play([note]).mix(1.4, 1, way).focused
  const [spot] = seen(hit('melody', 1, 500, 0.95))
  assert.equal(spot.photo, photoOf('melody', 500))
  assert.deepEqual([spot.x, spot.y], Object.values(placeOf(500)))
  assert.ok(spot.share > 0.8 && spot.soft < 0.5)
  assert.equal(seen(hit('melody', 1, 500, 0.6)).length, 0)
  assert.equal(seen(hit('pluck', 1, 500, 0.95)).length, 0)
  assert.equal(seen(hit('melody', 1, 500, 0.95), 'Equal parts').length, 0)
  assert.equal(seen(hit('pluck', 1, 500, 0.6, { source: 'hand' })).length, 1)
})

test('at the abstract end every pattern only moves the sixteen', () => {
  for (const way of patterns) {
    const p = performance(), next = score()
    for (let k = 0; k < 300; k++) {
      const { t, pulses } = next(0.2, 88)
      for (const u of pulses) p.strike(u)
      const m = p.mix(t, 1, way, { photos: 0 })
      assert.ok(level(m) && !m.focused.length && m.key.every((v) => !v), way)
    }
  }
})

test('the dial shows more of the photographs all the way along', () => {
  for (const way of patterns) {
    let before = -1
    for (const photos of [0, 0.25, 0.5, 0.75, 1]) {
      const v = tuned(ways[way], { photos })
      const shown = v.thin + v.focus * (1 + v.every) * (1.5 - v.soft)
      assert.ok(shown >= before, way)
      before = shown
    }
    assert.deepEqual([before], [3 + 1], way)
  }
  const p = play([hit('pluck', 1, 500, 0.5)])
  assert.equal(p.mix(1.5, 1, 'Equal parts').focused.length, 0)
  assert.ok(p.mix(1.5, 1, 'Equal parts', { photos: 1 }).focused[0].share > 0.4)
})

test('any setting of a pattern can be changed on its own', () => {
  for (const way of patterns) {
    assert.deepEqual(Object.keys(ways[way]), Object.keys(knobs))
    const plain = tuned(ways[way])
    for (const k in knobs) {
      assert.equal(plain[k], ways[way][k])
      assert.deepEqual(tuned(ways[way], { [k]: 0.35 }), { ...plain, [k]: 0.35 })
    }
  }
  assert.equal(tuned(ways.Focus, { focus: 9, thin: NaN }).focus, 1)
})

test('every spot on the sheet has its own note', () => {
  for (let n = -24; n < 36; n++) {
    const { x, y } = placeOf(n * 100)
    assert.equal(centsAt(x, y), n * 100)
  }
  assert.equal(centsAt(-0.1, 0.5), null)
})

test('reduced motion keeps every photograph in place', () => {
  for (const way of patterns) assert.ok(places(play(phrase, true).mix(8, 1, way)).every((v) => v === 0))
})

test('chords turn the selected playlist and report both contributions during the turn', () => {
  const playlist = ['Embers', 'Surfacing', 'Focus']
  const p = play([hit('chord', 0), hit('chord', 35)])
  assert.equal(p.mix(40, 1, playlist).name, 'Embers')
  p.strike(hit('chord', 43))
  const details = {}
  const midway = p.aim(49, 1, playlist, {}, details)
  assert.deepEqual(details.blend, [{ pattern: 'Embers', weight: 0.5 }, { pattern: 'Surfacing', weight: 0.5 }])
  assert.equal(midway.focus, 0.5)
  assert.equal(p.mix(60, 1, playlist).name, 'Surfacing')
  p.strike(hit('chord', 84))
  assert.equal(p.mix(96, 1, playlist).name, 'Focus')
  p.reset()
  assert.equal(p.mix(0, 1, playlist).name, 'Embers')
})
