import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { timeline, band, synth, twoLights } from './signals.js'
import { envelope } from './timing.js'
import { entries } from './gallery.js'

test('both clocks produce the same glow at different frame rates', () => {
  for (const cues of [
    band(1, [['bass', 42.125, 0.8]], 40),
    synth([{ kind: 'bass', seq: 17, t: 2.125, v: 0.8 }]),
  ]) {
    for (const hz of [15, 60, 120]) {
      const frame = timeline('run'),
        mapping = twoLights('melody'),
        light = envelope()
      const draw = (t) => light(mapping.map(frame(t, cues)), 'flare')
      assert.equal(draw(2.1), 0)
      for (let j = 1; j / hz < 0.45; j++) draw(2.1 + j / hz)
      assert.ok(Math.abs(draw(2.55) - 0.8 * Math.exp(-0.425 / 0.4)) < 1e-10)
      assert.ok(draw(8) < 0.000001)
    }
  }
})

test('ordered, simultaneous, duplicate and late attacks', () => {
  const frame = timeline('run')
  const cues = band(2, [
    ['bass', 3, 1],
    ['guitar', 2, 0],
    ['bass', 2, 1],
  ])
  frame(0, cues)
  assert.deepEqual(frame(2, cues).cues, cues.slice(1))
  assert.deepEqual(frame(2, cues).cues, [])
  assert.deepEqual(frame(3).cues, [cues[0]])
  assert.equal(frame(4, band(3, [['bass', 3.8, 1]])).cues[0].t, 3.8)
})

test('pause holds pending cues, jump and stop discard them', () => {
  const frame = timeline('run')
  const cues = band(2, [
    ['bass', 1, 1],
    ['bass', 2, 1],
  ])
  assert.equal(frame(1, cues, 'paused').cues.length, 0)
  assert.equal(frame(1).cues.length, 1)
  assert.equal(frame(5, cues, 'running', true).cues.length, 0)
  assert.equal(frame(0, cues).reset, true)
  frame(0, [], 'stopped')
  assert.equal(frame(2).cues.length, 0)
})

test('mapping distinguishes missing velocity, zero velocity and unrelated parts', () => {
  const cues = synth([
    { seq: 1, t: 1, kind: 'melody' },
    { seq: 2, t: 1, kind: 'bass', v: 0 },
    { seq: 3, t: 1, kind: 'step' },
  ])
  assert.deepEqual(twoLights('melody').map({ cues }).pulses, [
    { name: 'reply', t: 1, amount: 0.5 },
    { name: 'flare', t: 1, amount: 0 },
  ])
})

test('programme headings stay out of the gallery', async () => {
  const programmes = JSON.parse(await readFile('collection/index.json'))
  const works = []
  for (const programme of programmes) {
    works.push(...entries(await readFile('collection/' + programme.file, 'utf8'), programme))
  }
  assert.deepEqual(
    works.slice(0, 11).map((w) => w.title),
    [
      'Glider',
      'In Passing',
      'One ant',
      'Unrolled',
      'Borealis',
      'Ferrofluid',
      'Overtone',
      'Lira',
      'Ansa',
      'Unda',
      'Mora',
    ],
  )
  assert.ok(!works.some((w) => w.title === 'Where to begin'))
})

import { liveClock } from './live.js'
import { prints, original } from './gart.js'
import { gartPrints } from './studies/series.js'
import { integrate } from './integrate.js'
import { mkdtemp, writeFile, mkdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { Script } from 'node:vm'

test('all Gȧrt studies have a playable catalogue entry and matching original', async () => {
  const programmes = JSON.parse(await readFile('collection/index.json'))
  const works = []
  for (const programme of programmes)
    works.push(...entries(await readFile('collection/' + programme.file, 'utf8'), programme))
  assert.equal(Object.keys(prints).length, 8)
  const entriesByTitle = [
    ...Object.keys(prints).map((name) => ({ name, href: original(name) })),
    ...gartPrints,
  ]
  for (const { name: title, href } of entriesByTitle) {
    const matches = works.filter((w) => w.title === title)
    assert.equal(matches.length, 1, title)
    const [entry] = matches
    assert.match(entry.artist, /Igor Spasić/)
    assert.ok(entry.body[0].includes(href))
  }
})

for (const host of ['ud', 'mc']) {
  test(
    host +
      ' live snapshots keep simultaneous attacks, discard replay, reset across stops and jumps',
    () => {
      const clock = liveClock(host)
      let frame = timeline('1')
      const events =
        host === 'ud'
          ? [
              ['bass', 42.125, 0.8],
              ['guitar', 42.125, 0.3],
            ]
          : [
              { seq: 17, t: 42.125, kind: 'bass', v: 0.8 },
              { seq: 18, t: 42.125, kind: 'melody', v: 0.3 },
            ]
      const sample = (now, running = true) => {
        const packet = clock({ now, running, events })
        if (packet.reset) frame = timeline('2')
        return frame(packet.time, packet.cues, running ? 'running' : 'stopped', packet.reset)
      }
      assert.equal(sample(42).cues.length, 0)
      assert.equal(sample(42.1).cues.length, 0)
      assert.equal(sample(42.125).cues.length, 2)
      assert.equal(sample(42.13).cues.length, 0)
      assert.equal(sample(48).cues.length, 0)
      assert.equal(sample(49, false).state, 'stopped')
      assert.equal(sample(42).reset, true)
      assert.equal(sample(42.125).cues.length, 2)
    },
  )

  test(host + ' build wires a separate copy and refuses to overwrite', async (t) => {
    const temp = await mkdtemp(join(tmpdir(), 'signals-'))
    t.after(() => rm(temp, { recursive: true, force: true }))
    const input = join(temp, 'input'),
      out = join(temp, 'out')
    const file = host === 'ud' ? 'band-stream.js' : 'app-123abc/page.js'
    const script =
      host === 'ud'
        ? 'function pulse() { return [lastTick,engineId,notes,clock()] }'
        : 'function frame() { const now = heardNow(); return [clockOffset,queue,now] }'
    await mkdir(input)
    if (host === 'mc') await mkdir(join(input, 'app-123abc'))
    await writeFile(join(input, 'index.html'), '<script type="module" src="' + file + '"></script>')
    await writeFile(join(input, file), script)
    await integrate(host, input, out)
    assert.equal(await readFile(join(input, file), 'utf8'), script)
    // Load the staged module graph. A missing study import breaks the whole preview.
    const staged = (file) => import(pathToFileURL(join(out, 'stray-signals', file)).href)
    const { catalogue } = await staged('catalogue.js')
    assert.ok(catalogue.includes('Soundings'))
    assert.ok(catalogue.includes('The painted scroll'))
    if (host === 'mc') await staged('mode-stage.js')
    for (const asset of [
      'example.html',
      'soundings.html',
      'upstream/ruby-trader/LICENSE',
      'upstream/ruby-trader/docs/js/vendor/LICENSES.txt',
      'upstream/shan-shui/LICENSE',
      'upstream/redsky/LICENSE',
      'upstream/palettes/MoMAColors-LICENSE.md',
      'upstream/palettes/CC0.txt',
      'chamber.js',
      'timing.js',
      'sf12.js',
      'print-worker.js',
      'catalogue.js',
      'ink.js',
      'entropy.js',
      'flow.js',
      'reflections.js',
      'patterns.js',
      'placards.js',
      'code-links.js',
      'code-credits.js',
      'source-files.js',
      'preview-files.js',
      'upstream/flow/LICENSE',
      'upstream/reflections/LICENSE',
      'substrate.js',
      'lagoon.js',
      'overtone.js',
      'voices.js',
      'voice-controls.js',
      'stray-signals-worker.js',
    ]) {
      assert.deepEqual(await readFile(join(out, 'stray-signals', asset)), await readFile(asset))
    }
    const linked = await readFile(join(out, file), 'utf8')
    // Parse the one-line host fixture without running it.
    assert.doesNotThrow(() => new Script(linked))
    assert.match(linked, /sendSignals\(/)
    if (host === 'mc') {
      assert.match(linked, /import\('\.\.\/stray-signals\/mode-stage.js'\)/)
      assert.equal(linked.match(/heardNow\(\)/g).length, 1)
    }
    assert.deepEqual(await readFile(join(out, 'stray-signals/LICENSE')), await readFile('LICENSE'))
    assert.match(
      await readFile(join(out, 'stray-signals/upstream/gart/LICENSE'), 'utf8'),
      /Igor Spasić/,
    )
    await assert.rejects(integrate(host, input, out), { code: 'EEXIST' })
  })
}
