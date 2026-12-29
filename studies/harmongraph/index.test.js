import test from 'node:test'
import assert from 'node:assert/strict'
import { studies as entries } from './index.js'
const [collection, ...studies] = entries

const voices = ['bass', 'melody', 'chord', 'drum', 'pluck']
const hit = (name, t = 0, pitch = 0) => ({ name, t, pitch, amount: 0.9 })
const tick = (t) => ({ name: 'clock', t, beats: 1 })

function sheet(study, reduced = false, drift = 0) {
  let pixels
  const draw = study.paint(
    {
      createImageData(w, h) {
        assert.equal(w, study.width)
        assert.equal(h, study.height)
        return { data: new Uint8ClampedArray(w * h * 4) }
      },
      putImageData({ data }) {
        pixels = Buffer.from(data)
      },
    },
    reduced,
  )
  const render = (t, pulses = [], reset = false, pattern) => {
    render.pattern = draw({ t, pulses, reset, values: { drift, pattern } })
    return pixels
  }
  return render
}

test('All eight prints keep the diagonal, play, rest and reset', () => {
  const openings = new Set()
  for (const study of studies) {
    const render = sheet(study)
    const still = render(0)
    assert.equal(still.subarray(0, 4).toString('hex'), 'cac4a2ff')
    assert.equal(still.subarray(-8, -4).toString('hex'), 'cac4a2ff')
    assert.equal(still.subarray(4 * study.width - 4, 4 * study.width).toString('hex'), '33332dff')
    openings.add(
      still.subarray(study.width ** 2, study.width ** 2 + study.width * 4).toString('hex'),
    )
    const busy = render(
      0.35,
      voices.map((name, i) => hit(name, 0.04 * i, 100 * i)),
    )
    assert.ok(!busy.equals(still))
    assert.ok(render(10).equals(still))
    assert.ok(render(0.2, [hit('bass')]).equals(render(0.2, [hit('bass')], true)))
    assert.ok(render(0, [], true).equals(still))
  }
  assert.equal(openings.size, 8)
})

test('HH distinguishes parts and sectors, with octave equivalence and a stationary reduced mode', () => {
  const draw = sheet(studies[7])
  const images = [draw(0)]
  for (const voice of voices) {
    const image = draw(0.25, [hit(voice)], true)
    assert.ok(images.every((other) => !image.equals(other)))
    images.push(image)
  }
  assert.ok(
    draw(0.25, [hit('melody', 0, -500)], true).equals(draw(0.25, [hit('melody', 0, 700)], true)),
  )
  assert.ok(!draw(0.25, [hit('melody', 0, 600)], true).equals(images[2]))
  const fixed = sheet(studies[7], true, 1)
  const still = fixed(0)
  assert.ok(fixed(2, [tick(0)]).equals(still))
  const accent = fixed(2.25, [hit('bass', 2)])
  assert.ok(!accent.equals(still))
  for (let i = 0; i < still.length; i += 4) {
    const red = (i / 4) % studies[7].width > Math.floor(i / 4 / studies[7].width) ? 51 : 202
    if (Math.abs(accent[i] - red) > Math.abs(still[i] - red))
      assert.fail('new mark in reduced mode')
  }
})

test('A missed paint preserves attacks, beat drift and elapsed time', () => {
  const live = sheet(studies[0], false, 1),
    skipped = sheet(studies[0], false, 1)
  const start = live(0)
  skipped(0)
  const unclocked = live(1)
  assert.ok(!unclocked.equals(start))
  live(0, [tick(0)], true)
  live(0.5, [hit('melody', 0.44)])
  const end = live(1)
  assert.ok(skipped(1, [tick(0), hit('melody', 0.44)]).equals(end))
  assert.ok(!live(1, [tick(0)], true).equals(end))
  assert.ok(!skipped(0).equals(unclocked))
  assert.ok(!skipped(1, [tick(0)]).equals(unclocked))
})

test('Harmongraph keeps each print at both ends, including held notes', () => {
  const draw = sheet(collection)
  const cards = structuredClone(collection.patternPlacards)
  assert.deepEqual(collection.patterns, ['HA', 'HB', 'HC', 'HD', 'HE', 'HF', 'HG', 'HH'])
  const pulses = [hit('chord'), hit('pluck', 0.19, 300)]
  for (const [i, study] of studies.entries()) {
    const name = collection.patterns[i]
    assert.equal(cards[name].href, study.href)
    const original = sheet(study)(0.45, pulses, true)
    for (const pattern of [
      name,
      { from: name, to: 'HD', mix: 0 },
      { from: 'HB', to: name, mix: 1 },
    ]) {
      assert.ok(draw(0.45, pulses, true, pattern).equals(original))
      assert.equal(draw.pattern, name)
    }
  }
})

test('Each pair produces a new curve, and a pluck can bend a transition in place', () => {
  const draw = sheet(collection)
  const prints = collection.patterns.map((name) => draw(0, [], false, name))
  for (let i = 0; i < 8; i++)
    for (let j = i + 1; j < 8; j++) {
      const halfway = draw(0, [], false, {
        from: collection.patterns[i],
        to: collection.patterns[j],
        mix: 0.5,
      })
      // Look for ink outside the range of both endpoint images.
      let changed = 0
      for (let k = 0; k < halfway.length; k += 16) {
        const a = prints[i][k],
          b = prints[j][k]
        if (halfway[k] < Math.min(a, b) - 8 || halfway[k] > Math.max(a, b) + 8) changed++
      }
      assert.ok(changed > 100)
    }
  const pattern = { from: 'HG', to: 'HC', mix: 0.4 }
  const still = draw(0, [], false, pattern)
  assert.ok(!draw(0.2, [hit('pluck')], false, pattern).equals(still))
  assert.ok(draw(2, [], false, pattern).equals(still))
})

test('The cycle and playlists share phrase timing, wait in rests and hold in reduced motion', () => {
  for (const pattern of [undefined, ['HH', 'HF', 'HG']]) {
    const [from, to] = pattern ?? collection.patterns
    const draw = sheet(collection)
    const first = draw(0, [], true, pattern)
    assert.ok(draw(20, [tick(16)], false, pattern).equals(first))
    const chord = [hit('chord', 20)]
    draw(20, chord, false, pattern)
    assert.equal(draw.pattern, from)
    const mid = draw(22.4, [], false, pattern)
    const forced = sheet(collection)(22.4, chord, true, { from, to, mix: 0.5 })
    assert.ok(mid.equals(forced))
    assert.ok(draw(26, [], false, pattern).equals(sheet(collection)(26, [], true, to)))
    const fixed = sheet(collection, true)
    fixed(0, [], true, pattern)
    assert.ok(fixed(26, chord, false, pattern).equals(first))
    assert.ok(!fixed(26, [], false, { from, to, mix: 0.5 }).equals(first))
  }
})
