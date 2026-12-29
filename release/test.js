import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { studies, modeFrames } from '../stray-signals.js'

test('the host selection has a rights record for every study', async () => {
  const selection = JSON.parse(await readFile('release/selection.json'))
  assert.deepEqual(selection.projectLicense, { license: 'BSD-2-Clause', notice: 'LICENSE' })
  assert.equal(JSON.parse(await readFile('package.json')).license, selection.projectLicense.license)
  assert.match(
    await readFile(selection.projectLicense.notice, 'utf8'),
    /Stray Signals contributors/,
  )
  assert.equal(selection.host.license, 'GPL-3.0-or-later')
  assert.deepEqual(studies, ['SF12', 'Tidal', 'Epicycle', 'Overtone'])
  assert.deepEqual(Object.keys(selection.studies), studies)
  for (const file of [selection.host.patch, selection.host.upgrade]) {
    const patch = await readFile(file, 'utf8')
    assert.ok(patch.includes(JSON.stringify(studies).replaceAll(',', ', ')))
    assert.ok(patch.includes('SF12 and Overtone'))
  }
  for (const [id, record] of Object.entries(selection.studies)) {
    assert.ok(record.files.length && record.artist)
    assert.deepEqual(record.assets, [])
    if (record.kind === 'original') {
      assert.equal(record.artist, 'Stray Signals')
      assert.equal(record.upstream, undefined)
      continue
    }
    assert.equal(record.kind, 'adaptation')
    assert.ok(['SF12', 'Overtone'].includes(id))
    assert.ok(record.upstream.source.endsWith('/' + id + '.kt'))
    assert.ok(record.upstream.references.includes('upstream/gart/' + id + '.kt'))
    assert.ok(record.adapter && record.changes)
    assert.equal(record.upstream.license, 'BSD-2-Clause')
    assert.match(record.upstream.source, /\/blob\/[a-f0-9]{40}\//)
    assert.match(
      await readFile(record.upstream.notice, 'utf8'),
      /Copyright \(c\) 2022, Igor Spasić/,
    )
    assert.ok(
      (await readFile('stray-signals.js', 'utf8')).includes(
        record.upstream.source.split('/arts/')[0],
      ),
    )
  }
})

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

for (const name of ['Tidal', 'Epicycle']) {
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
