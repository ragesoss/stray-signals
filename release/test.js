import '../chamber.test.js'
import '../overtone.test.js'
import '../studies.test.js'
import '../flow.test.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { studies, studyInfo, pictureFor, mountStudy } from '../stray-signals.js'

test('the release has a rights record for every study', async () => {
  const selection = JSON.parse(await readFile('release/selection.json'))
  assert.deepEqual(selection.projectLicense, { license: 'BSD-2-Clause', notice: 'LICENSE' })
  assert.equal(JSON.parse(await readFile('package.json')).license, selection.projectLicense.license)
  assert.match(
    await readFile(selection.projectLicense.notice, 'utf8'),
    /Stray Signals contributors/,
  )
  assert.equal(selection.host, undefined)
  assert.deepEqual(studies, [
    'SF12',
    'Tidal',
    'Epicycle',
    'Overtone',
    'Substrate',
    'Aestus Lagoon',
    'Flow',
  ])
  assert.deepEqual(Object.keys(selection.studies), studies)
  const types = await readFile('release/stray-signals.d.ts', 'utf8')
  const names = types.match(/const studies: readonly \[([^\]]+)\]/)[1]
  assert.deepEqual(
    [...names.matchAll(/'([^']+)'/g)].map((m) => m[1]),
    studies,
  )
  for (const [id, record] of Object.entries(selection.studies)) {
    assert.ok(record.files.length && record.artist)
    assert.deepEqual(record.assets, [])
    if (record.kind === 'original') {
      assert.equal(record.artist, 'Stray Signals')
      assert.equal(record.upstream, undefined)
      continue
    }
    if (record.kind === 'interpretation') {
      assert.equal(id, 'Substrate')
      assert.equal(record.inspiration, studyInfo(id).credit.href)
      assert.match(record.artist, /Jared S Tarbell/)
      assert.ok(record.changes && !record.upstream)
      continue
    }
    assert.equal(record.kind, 'adaptation')
    if (id === 'Flow') {
      assert.equal(record.upstream.license, 'MIT')
      const { credit } = studyInfo(id)
      assert.equal(credit.work, id)
      assert.equal(credit.implementation, 'Stray Signals')
      assert.deepEqual(credit.sourceLicense, { status: 'published', spdx: 'MIT' })
      assert.match(record.upstream.source, /art-playground-love\/tree\/art\/flow\?id=[a-f0-9]{40}$/)
      assert.match(await readFile(record.upstream.notice, 'utf8'), /Copyright 2026 Akshay Nair/)
      for (const file of [
        'flow',
        'flow-config',
        'flow-field',
        'flora',
        'p3',
        'p4',
        'p5',
        'p6',
        'p7',
        'p8',
        'p9',
      ])
        assert.ok(record.upstream.references.includes('upstream/flow/' + file + '.fnl'))
      continue
    }
    assert.ok(['SF12', 'Overtone', 'Aestus Lagoon'].includes(id))
    const file = id === 'Aestus Lagoon' ? 'Aestus' : id
    assert.ok(record.upstream.source.endsWith('/' + file + '.kt'))
    assert.ok(record.upstream.references.includes('upstream/gart/' + file + '.kt'))
    assert.ok(record.adapter && record.changes)
    assert.equal(record.upstream.license, 'BSD-2-Clause')
    assert.match(record.upstream.source, /\/blob\/[a-f0-9]{40}\//)
    assert.match(
      await readFile(record.upstream.notice, 'utf8'),
      /Copyright \(c\) 2022, Igor Spasić/,
    )
    assert.ok(studyInfo(id).credit.href.startsWith(record.upstream.source.split('/arts/')[0]))
  }
})

test('hosts can discover each input and send the same pulses to independent studies', () => {
  assert.equal(studyInfo('unknown'), undefined)
  const pulses = Object.freeze(
    ['bass', 'melody', 'chord', 'pluck', 'drum', 'clock'].map((name) =>
      Object.freeze({ name, pitch: 0, duration: 1, callback: () => {} }),
    ),
  )
  for (const name of studies) {
    const info = studyInfo(name)
    assert.equal(info.name, name)
    assert.ok(Object.isFrozen(info) && Object.isFrozen(info.inputs))
    const picture = pictureFor(info, 1, pulses, {}, true)
    assert.deepEqual(structuredClone(picture), picture)
    const names = picture.pulses.map((p) => p.name)
    if (name === 'SF12') assert.deepEqual(names, ['flare', 'reply', 'knock'])
    else if (name === 'Tidal' || name === 'Epicycle') assert.deepEqual(names, ['flare', 'reply'])
    else {
      assert.deepEqual(
        names,
        pulses.map((p) => p.name),
      )
      assert.equal(picture.pulses.at(-1).beats, 1)
      assert.equal(picture.values[info.control.key], 1)
    }
    assert.equal(info.inputs.length, names.length)
    assert.equal(picture.pulses[0].pitch, 0)
    assert.equal(picture.pulses[0].amount, 1)
    assert.equal(picture.pulses[0].t, 1)
  }
})

test('a frame preserves simultaneous hits, drops unusable pulses and bounds controls', () => {
  const input = [
    { name: 'bass', t: 3 },
    { name: 'bass', amount: 0 },
    { name: 'clock', beats: 0 },
    { name: 'melody', t: NaN },
    { name: 'unknown' },
    { name: 'drum', source: 'kick', amount: 2 },
    { name: 'pluck', t: 1.9, amount: 0.25 },
    { name: 'clock', t: 1.9, beats: 0.25 },
  ]
  const info = studyInfo('Aestus Lagoon')
  const picture = pictureFor(info, 2, input, { swell: 3, pigment: 0 }, false)
  assert.deepEqual(picture.pulses, [
    { name: 'pluck', source: 'pluck', t: 1.9, amount: 0.25 },
    { name: 'clock', t: 1.9, beats: 0.25 },
    { name: 'drum', source: 'kick', t: 2, amount: 1 },
  ])
  assert.deepEqual(picture.values, { swell: 1.5 })
  assert.deepEqual(pictureFor(info, 2, [], { swell: 0 }, false).values, { swell: 0 })
})

// Run the public lifecycle against a slow worker. This also checks that the
// package needs no global player, toolbar, media element or transport.
test('a mount appends only its canvas and owns its worker until disposal', (t) => {
  const sent = []
  let worker,
    terminated = 0,
    removed = 0
  const canvas = {
    style: {},
    dataset: {},
    transferControlToOffscreen: () => ({}),
    remove() {
      removed++
    },
  }
  const root = {
    append(child) {
      assert.equal(child, canvas)
    },
  }
  const saved = new Map()
  function replace(name, value) {
    saved.set(name, Object.getOwnPropertyDescriptor(globalThis, name))
    Object.defineProperty(globalThis, name, { configurable: true, value })
  }
  t.after(() => {
    for (const [name, desc] of saved) {
      if (desc) Object.defineProperty(globalThis, name, desc)
      else delete globalThis[name]
    }
  })
  replace('document', {
    createElement(tag) {
      assert.equal(tag, 'canvas')
      return canvas
    },
  })
  replace(
    'Worker',
    class {
      constructor(url) {
        assert.ok(url.pathname.endsWith('/stray-signals-worker.js'))
        worker = this
      }
      postMessage(frame) {
        sent.push(structuredClone(frame))
      }
      terminate() {
        terminated++
      }
    },
  )
  const options = { reducedMotion: false, onError: assert.fail }
  assert.throws(() => mountStudy(root, 'unknown', options), RangeError)
  const view = mountStudy(root, 'Substrate', options)
  assert.equal(view.canvas, canvas)
  assert.equal(sent[0].name, 'Substrate')
  assert.equal(sent[1].reset, true)
  view.frame(4, [{ name: 'bass' }])
  view.frame(4.2, [{ name: 'melody' }], { pigment: 0 })
  assert.equal(sent.length, 2)
  worker.onmessage()
  assert.deepEqual(
    sent.at(-1).pulses.map((p) => p.t),
    [4, 4.2],
  )
  assert.equal(sent.at(-1).resetAt, 4)
  assert.equal(sent.at(-1).values.pigment, 0)
  view.frame(5, [{ name: 'drum' }])
  view.frame(1, [{ name: 'pluck' }])
  worker.onmessage()
  assert.equal(sent.at(-1).reset, true)
  assert.deepEqual(
    sent.at(-1).pulses.map((p) => p.name),
    ['pluck'],
  )
  view.frame(null)
  worker.onmessage()
  assert.deepEqual(sent.at(-1).pulses, [])
  assert.equal(sent.at(-1).t, 0)
  assert.throws(() => view.frame(NaN), TypeError)
  view.dispose()
  view.dispose()
  view.frame(6)
  assert.equal(sent.length, 5)
  assert.equal(terminated, 1)
  assert.equal(removed, 1)
  assert.equal(worker.onmessage, null)
})
