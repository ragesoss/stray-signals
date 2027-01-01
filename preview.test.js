import test from 'node:test'
import assert from 'node:assert/strict'
import { chamber } from './chamber.js'
import { chamberPulses, modeFrames } from './mode-stage.js'
import { bandVoices, demoVoices } from './voices.js'
import { catalogue, galleryControls, galleryPlacard, reference } from './catalogue.js'

const row = (kind, t, seq, extra) => Object.freeze({ kind, t, seq, ...extra })
test('the adapter reads a frozen due prefix once and leaves the wheel its queue', () => {
  const queue = Object.freeze([
    row('bass', 2, 1),
    row('bass', 2.5, 2, { ghost: 1 }),
    row('bassheld', 2.5, 3, { at: 200 }),
    row('glint', 2.5, 4),
    row('melody', 2.6, 5),
  ])
  const frame = modeFrames('SF12')
  const first = frame(2.5, queue)
  assert.equal(first.reset, true)
  assert.deepEqual(
    first.pulses.map((p) => p.name),
    ['flare', 'knock'],
  )
  assert.equal(first.pulses[0].pitch, 200)
  assert.deepEqual(frame(2.51, queue).pulses, [])
  assert.deepEqual(
    frame(2.6, queue).pulses.map((p) => p.name),
    ['reply'],
  )
  assert.equal(frame(null, queue).state, 'stopped')
  assert.deepEqual(frame(2.5, queue), first)
  assert.deepEqual(frame(24, queue).pulses, [])
  assert.deepEqual(frame(2.5, queue), first)
})

for (const name of ['Glider', 'In Passing']) {
  test(name + ' follows bass and melody only and drops backlog on return', () => {
    const frame = modeFrames(name)
    frame(0)
    const rows = [row('arp', 1.9, 2), row('bass', 1.91, 3), row('melody', 2, 4)]
    assert.deepEqual(
      frame(2, rows).pulses.map((p) => p.name),
      ['reply'],
    )
    assert.deepEqual(frame(2.1, [row('bass', 2.1, 5, { v: 0.3 })]).pulses, [
      { name: 'flare', t: 2.1, amount: 0.3 },
    ])
  })
}

test('five voices and the unswung clock share a read-only Mode Collapse queue', () => {
  const row = (seq, kind, data) => Object.freeze({ seq, kind, t: 2, ...data })
  const queue = Object.freeze([
    row(0, 'step', { k: 0 }),
    row(1, 'chord', { root: 4, dur: 2 }),
    row(2, 'bassheld', { at: 0, dur: 2 }),
    row(3, 'melody', { at: 375.1 }),
    row(4, 'arp', { at: 700 }),
    row(5, 'drum', { part: 'kick', v: 0.4 }),
    row(5, 'drum', { part: 'kick' }),
    row(6, 'glint', { ghost: 1 }),
    row(7, 'stab', { v: 0 }),
    row(8, 'glint', { t: 2.1 }),
  ])
  const frame = modeFrames('Overtone')
  const { pulses } = frame(2, queue)
  assert.deepEqual(
    pulses.map((p) => p.name),
    ['clock', 'chord', 'bass', 'melody', 'pluck', 'drum'],
  )
  assert.equal(pulses[1].pitch, 400)
  assert.equal(pulses[2].pitch, 0)
  assert.equal(pulses[2].duration, 2)
  assert.equal(pulses[3].pitch, 375.1)
  assert.equal(pulses[5].source, 'kick')
  assert.equal(pulses[5].amount, 0.4)
  assert.deepEqual(frame(2.05, queue).pulses, [])
  assert.equal(frame(2.1, queue).pulses[0].source, 'glint')
  assert.deepEqual(frame(null, queue).pulses, [])
  assert.deepEqual(frame(2, queue).pulses, pulses)
})

test('the band uses actual member attacks and its beat, without inferring pitch', () => {
  const cues = ['beat', 'bass', 'guitar', 'fiddle', 'banjo', 'mandolin', 'dobro', 'other'].map(
    (part) => ({ part, t: 1 }),
  )
  const pulses = bandVoices(cues)
  assert.deepEqual(
    pulses.map((p) => p.name),
    ['clock', 'bass', 'chord', 'melody', 'pluck', 'drum', 'melody'],
  )
  assert.ok(pulses.every((p) => p.pitch === undefined))
  assert.deepEqual(
    demoVoices('guitar', 16, 10).map((p) => p.name),
    ['clock'],
  )
  assert.deepEqual(
    demoVoices('melody', 48, 10).map((p) => p.name),
    ['clock'],
  )
})

const events = Object.freeze(
  ['step', 'bassheld', 'chord', 'melody', 'arp', 'drum'].map((kind, seq) =>
    Object.freeze({ kind, t: 1, seq, root: 2, at: 310 }),
  ),
)

test('multi-voice studies use the full queue, with separate credits and controls', () => {
  assert.equal(catalogue.length, 31)
  assert.equal(galleryControls['The painted scroll'].key, 'drift')
  assert.match(reference('The painted scroll').artist, /Huang and Adam Hyland/)
  assert.equal(galleryControls.Soundings.key, 'drift')
  assert.equal(reference('Soundings').artist, 'Sage Ross')
  assert.equal(galleryControls.Substrate.key, 'pigment')
  assert.equal(galleryControls['Aestus Lagoon'].key, 'swell')
  assert.match(reference('Substrate').artist, /Tarbell/)
  assert.match(reference('Aestus Lagoon').artist, /Spasić/)
  for (const name of Object.keys(galleryControls)) {
    const read = modeFrames(name)
    assert.deepEqual(
      read(1, events).pulses.map((p) => p.name),
      ['clock', 'bass', 'chord', 'melody', 'pluck', 'drum'],
    )
    assert.deepEqual(read(1.1, events).pulses, [])
  }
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

test('the gallery credits the two playable Swirl adaptations by title', async () => {
  const { onPaper } = await import('./catalogue.js')
  for (const name of ['Glider', 'In Passing']) {
    assert.equal(reference(name).artist, 'Protonk')
    assert.equal(reference(name).relation, 'adaptation')
    assert.equal(reference(name).work, name)
    assert.ok(catalogue.includes(name))
    assert.equal(onPaper(name), false)
  }
})

test('all gallery previews have placards, including the five prints outside the kit', () => {
  for (const name of catalogue) {
    const work = galleryPlacard(name)
    assert.equal(work.title, name)
    assert.equal(work.href, reference(name).href)
    assert.ok(work.date && work.description && work.response)
    assert.ok(work.code.adaptation.lines)
    if (name === 'Harmonium' || name === 'Autumn leaves composite') assert.equal(work.code.original.files.length, 0)
    else assert.ok(work.code.original.lines)
    if (work.collection === 'Gȧrt') {
      const [file] = work.code.original.files
      assert.equal(file.language, 'Kotlin')
      assert.ok(file.href.endsWith('/' + file.name) && file.name.endsWith('.kt'))
    }
  }
  assert.equal(galleryPlacard('Butterfly').collection, 'Gȧrt')
  assert.equal(galleryPlacard('Entropy', 'Butterfly').collection, 'Entropy')
})
