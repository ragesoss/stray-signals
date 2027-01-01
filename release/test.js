import '../design/unison/marks.test.js'
import '../design/unison/logo.test.js'
import '../audio.test.js'
import '../chamber.test.js'
import '../overtone.test.js'
import '../studies.test.js'
import '../harmonium.test.js'
import '../entropy.test.js'
import '../flow.test.js'
import '../reflections.test.js'
import '../swirl.test.js'
import '../soundings/test.js'
import '../placards.test.js'
import '../redsky/river.test.js'
import '../redsky/mount.test.js'
import '../studies/test.js'
import { test } from 'node:test'
import { fitPrint, mountCollectionGL } from '../collection-gl.js'
import { paperSize } from '../canvas.js'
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
    'Glider',
    'In Passing',
    'Overtone',
    'Substrate',
    'Aestus Lagoon',
    'Entropy',
    'Harmonium',
    'Flow',
    'Reflections',
    'Harmongraph',
    'Licium',
    'Licium Waves',
    'Constraints',
    'Kaleidoblot',
    'Fractals',
    'Systems',
    'Pale Circles',
    'Rugae',
    'Awaking',
    'Orb2',
    'Rects Over',
    'Autobiography',
    'Autumn leaves composite',
    'Soundings',
    'Light & Ink',
    'The painted scroll',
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
    if (id !== 'Autumn leaves composite') assert.deepEqual(record.assets, [])
    const { credit } = studyInfo(id)
    assert.ok(Object.isFrozen(credit))
    assert.equal(record.kind, credit.relation)
    assert.equal(record.work, credit.work)
    assert.ok(record.artist.startsWith(credit.artist))
    assert.ok(credit.text.includes(credit.artist))
    assert.equal(credit.implementation, 'Stray Signals')
    if (record.artist === 'Protonk') {
      assert.ok(['Glider', 'In Passing'].includes(id))
      assert.equal(record.kind, 'adaptation')
      assert.deepEqual(credit.sourceLicense, {
        status: 'published',
        spdx: 'MIT',
      })
      assert.equal(record.work, id)
      assert.equal(record.collection, 'Swirl')
      assert.equal(credit.collection, record.collection)
      assert.equal(
        credit.href,
        'https://protonk.github.io/swirl/' + (id === 'Glider' ? 'glider/' : ''),
      )
      assert.match(record.upstream.source, /Protonk\/swirl\/tree\/[a-f0-9]{40}\/site/)
      assert.equal(record.upstream.license, 'MIT')
      assert.match(
        await readFile(record.upstream.notice, 'utf8'),
        /Copyright \(c\) 2026 Adam Hyland/,
      )
      continue
    }
    if (record.kind === 'original') {
      assert.equal(id, 'Light & Ink')
      assert.equal(record.upstream, undefined)
      assert.equal(credit.sourceLicense.spdx, selection.projectLicense.license)
      continue
    }
    if (record.kind === 'interpretation') {
      assert.ok(['Substrate', 'Harmonium'].includes(id))
      assert.equal(record.inspiration, studyInfo(id).credit.href)
      assert.match(record.artist, id === 'Harmonium' ? /Jeff Palmer/ : /Jared S Tarbell/)
      assert.equal(credit.sourceLicense, null)
      assert.ok(record.changes && !record.upstream)
      continue
    }
    assert.equal(record.kind, 'adaptation')
    if (id === 'Autumn leaves composite') {
      const { photos } = await import('../studies/autumn-leaves/mix.js')
      assert.equal(credit.artist, 'Sage Ross')
      assert.equal(record.upstream.source, credit.href)
      assert.equal(record.upstream.license, 'CC-BY-SA-2.0')
      assert.deepEqual(credit.sourceLicense, {
        status: 'published',
        spdx: record.upstream.license,
        href: 'https://creativecommons.org/licenses/by-sa/2.0/',
      })
      assert.equal(record.assets.length, 16)
      assert.equal(credit.photographs.sources.length, 16)
      assert.ok(Object.isFrozen(credit.photographs.sources))
      const notice = await readFile(record.upstream.notice, 'utf8')
      assert.ok(notice.includes(credit.href) && notice.includes(credit.sourceLicense.href))
      for (const [i, photo] of photos.entries()) {
        const file = String(i).padStart(2, '0') + '-' + photo + '.webp'
        assert.equal(record.assets[i], 'studies/autumn-leaves/photos/' + file)
        assert.equal(
          credit.photographs.sources[i],
          'https://www.flickr.com/photos/ragesoss/' + photo,
        )
        assert.ok(notice.includes(file + '  ' + credit.photographs.sources[i]))
      }
      continue
    }
    assert.deepEqual(credit.sourceLicense, { status: 'published', spdx: record.upstream.license })
    if (id === 'The painted scroll') {
      assert.equal(record.upstream.license, 'MIT')
      assert.match(record.upstream.source, /LingDong-\/shan-shui-inf\/blob\/[a-f0-9]{40}\/index.html/)
      assert.match(await readFile(record.upstream.notice, 'utf8'), /2018 Lingdong Huang/)
      const deps = record.upstream.dependencies
      assert.deepEqual(deps.map(d => d.license), ['MIT', 'MIT', 'CC0-1.0', 'CC0-1.0'])
      assert.match(await readFile(deps[0].notice, 'utf8'), /2026 Adam Hyland/)
      assert.match(await readFile(deps[1].notice, 'utf8'), /MoMAColors authors/)
      assert.equal(record.upstream.linked.length, 4)
      assert.ok(record.files.every(f => !/slipway|audio|brush|beach|study|scrolls\//i.test(f)))
      continue
    }
    if (id === 'Soundings') {
      assert.equal(credit.work, 'The Ruby Trader')
      assert.equal(credit.artist, 'Sage Ross')
      assert.equal(record.upstream.license, 'MIT')
      assert.match(record.upstream.source, /therubytrader\/tree\/[a-f0-9]{40}\/docs\/js$/)
      assert.match(await readFile(record.upstream.notice, 'utf8'), /2026 Sage Ross/)
      const [thirdParty] = record.upstream.dependencies
      assert.equal(thirdParty.license, 'ISC AND Unlicense')
      const terms = await readFile(thirdParty.notice, 'utf8')
      assert.match(terms, /2026, Mapbox/)
      assert.match(terms, /robust-predicates/)
      continue
    }
    if (record.files[0].startsWith('studies/')) {
      const gart =
        credit.collection === 'Gȧrt' || ['Harmongraph', 'Licium', 'Licium Waves'].includes(id)
      const original = record.upstream
      assert.equal(original.license, gart ? 'BSD-2-Clause' : 'MIT')
      assert.match(
        original.source,
        gart
          ? /github\.com\/igr\/gart\/(?:blob|tree)\/[a-f0-9]{40}\//
          : /art-playground-love\/tree\/art\/\w+\?id=[a-f0-9]{40}$/,
      )
      assert.match(
        await readFile(original.notice, 'utf8'),
        gart ? /2022, Igor Spasić/ : /2026 Akshay Nair/,
      )
      assert.ok(record.changes && original.references.length)
      assert.equal(record.collection, credit.collection)
      continue
    }
    if (id === 'Reflections') {
      assert.equal(record.upstream.license, 'MIT')
      assert.equal(credit.collection, 'Circles')
      assert.equal(record.collection, credit.collection)
      assert.match(
        record.upstream.source,
        /art-playground-love\/tree\/art\/circles\/p6\.fnl\?id=[a-f0-9]{40}$/,
      )
      assert.match(await readFile(record.upstream.notice, 'utf8'), /Copyright 2026 Akshay Nair/)
      assert.deepEqual(record.upstream.references, ['upstream/reflections/p6.fnl'])
      continue
    }
    if (id === 'Flow') {
      assert.equal(record.upstream.license, 'MIT')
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
    if (id === 'Entropy') {
      assert.equal(record.upstream.license, 'MIT')
      assert.match(
        record.upstream.source,
        /art-playground-love\/tree\/art\/entropy\?id=[a-f0-9]{40}$/,
      )
      assert.match(await readFile(record.upstream.notice, 'utf8'), /Copyright 2026 Akshay Nair/)
      for (let i = 1; i <= 10; i++)
        assert.ok(record.upstream.references.includes('upstream/entropy/p' + i + '.glsl'))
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
    else if (name === 'Glider' || name === 'In Passing') assert.deepEqual(names, ['flare', 'reply'])
    else if (name === 'Light & Ink')
      assert.deepEqual(names, ['bass', 'melody', 'chord', 'pluck'])
    else if (name === 'Autumn leaves composite')
      assert.deepEqual(names, ['bass', 'melody', 'chord', 'pluck', 'drum'])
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

  const animated = mountStudy(root, 'Entropy', options)
  assert.deepEqual(animated.blend, [])
  worker.onmessage({ data: 'Bloom' }) // Single-name workers still work.
  assert.deepEqual(animated.blend, [{ pattern: 'Bloom', weight: 1 }])
  const blend = [
    { pattern: 'Bloom', weight: 0.75 },
    { pattern: 'Mitosis', weight: 0.25 },
  ]
  worker.onmessage({ data: { pattern: 'Bloom', blend } })
  assert.deepEqual(animated.blend, blend)
  const held = animated.blend
  worker.onmessage({ data: null }) // A hold without a repaint.
  assert.equal(animated.blend, held)
  animated.dispose()
})

function withCanvas(t) {
  const saved = Object.getOwnPropertyDescriptor(globalThis, 'document')
  const offscreen = Object.getOwnPropertyDescriptor(globalThis, 'OffscreenCanvas')
  t.after(() => {
    if (saved) Object.defineProperty(globalThis, 'document', saved)
    else delete globalThis.document
    if (offscreen) Object.defineProperty(globalThis, 'OffscreenCanvas', offscreen)
    else delete globalThis.OffscreenCanvas
  })
  globalThis.document = {
    createElement() {
      const canvas = { style: {}, dataset: {}, remove() {} }
      const context = {
        canvas,
        // The vector studies draw directly onto the canvas.
        scale(x, y) {
          canvas.drawingScale = [x, y]
        },
        arc() {},
        rect() {},
        strokeRect() {},
        fill() {
          canvas.fills = (canvas.fills || 0) + 1
        },
        fillRect() {},
        save() {},
        restore() {},
        translate() {},
        drawImage(sheet, ...rect) {
          if (sheet.fills) (canvas.stamps ??= []).push(rect)
        },
        beginPath() {},
        moveTo() {},
        lineTo() {},
        stroke() {},
        createImageData(w, h) {
          assert.deepEqual([w, h], [canvas.width, canvas.height])
          return { data: new Uint8ClampedArray(4 * w * h) }
        },
        putImageData(image) {
          canvas.pixels = Buffer.from(image.data)
        },
      }
      const gl = new Proxy(
        { getExtension: () => null },
        { get: (target, key) => target[key] ?? (() => true) },
      )
      canvas.getContext = (kind) => (kind === 'webgl2' ? gl : context)
      return canvas
    },
  }
  globalThis.OffscreenCanvas = class {
    constructor(width, height) {
      return Object.assign(document.createElement('canvas'), { width, height })
    }
  }
  return { append() {} }
}

test('a view reports every contributing print with its weight after easing and resolution', (t) => {
  const root = withCanvas(t)
  const chords = { Bloom: [0, 400, 700], Mitosis: [400, 700, 1100], Echoes: [700, 1100, 1400] }
  const view = mountStudy(root, 'Entropy', {
    values: { pattern: { chords } },
    reducedMotion: false,
    onError: assert.fail,
  })
  const bloom = [{ pattern: 'Bloom', weight: 1 }]
  const notes = [0, 400, 700, 1100, 1400].map((pitch) => ({ name: 'chord', pitch }))
  view.frame(0, notes)
  assert.deepEqual(view.blend, bloom)
  view.frame(0.9)
  assert.ok(Math.abs(view.blend[0].weight - (1 + 11 / 30) / 2) < 1e-10)
  view.frame(2)
  const held = view.blend
  assert.ok(Object.isFrozen(held) && held.every(Object.isFrozen))
  assert.deepEqual(
    held.map((part) => part.pattern),
    Object.keys(chords),
  )
  assert.deepEqual(
    held.map((part) => Math.round(30 * part.weight)),
    [11, 8, 11],
  )
  view.frame(2.5)
  assert.equal(view.blend, held)
  view.frame(3, [], { pattern: { chords, to: 'Bloom', mix: 1 } })
  assert.deepEqual(view.blend, bloom)
  view.frame(4)
  assert.deepEqual(view.blend, held)
  view.frame(null)
  assert.deepEqual(view.blend, bloom)
  view.dispose()
})

test('every patterned study reports both ends of a morph and omits zero weights', async (t) => {
  mockPhotographs(t)
  const root = withCanvas(t)
  for (const name of studies) {
    const patterns = studyInfo(name).patterns
    if (!patterns) continue
    const [from, to] = patterns
    const view = mountStudy(root, name, { reducedMotion: true, onError: assert.fail })
    if (studyInfo(name).tuning) await new Promise(setImmediate)
    for (const mix of [0, 0.25, 0.5, 1]) {
      view.frame(mix, [], { pattern: { from, to, mix } })
      assert.equal(view.canvas.dataset.pattern, mix < 0.5 ? from : to, name)
      const pair = [
        { pattern: from, weight: 1 - mix },
        { pattern: to, weight: mix },
      ]
      assert.deepEqual(
        view.blend,
        pair.filter((part) => part.weight > 0),
        name,
      )
    }
    view.dispose()
  }
})

test('Canvas playback retains every pixel at the opening, during a morph and on reset', (t) => {
  const root = withCanvas(t)
  const opts = { reducedMotion: false, onError: assert.fail }
  for (const [name, full] of [
    ['Flow', [1152, 648]],
    ['Entropy', [960, 720]],
    ['Reflections', [800, 800]],
  ]) {
    const a = mountStudy(root, name, opts)
    const b = mountStudy(root, name, { ...opts, quality: 'playback', renderer: 'canvas' })
    const dimensions = ({ canvas }) => [canvas.width, canvas.height]
    assert.deepEqual(dimensions(a), full)
    assert.deepEqual(dimensions(b), full)
    assert.ok(a.canvas.pixels.equals(b.canvas.pixels), name)
    const opening = b.canvas.pixels
    const notes = [
      { name: 'drum', t: 0.1 },
      { name: 'pluck', t: 0.2, pitch: 700 },
    ]
    const patterns = studyInfo(name).patterns
    const values = patterns ? { pattern: { from: patterns[0], to: 'Echoes', mix: 0.7 } } : {}
    for (const view of [a, b]) {
      view.frame(0)
      view.frame(0.4, notes, values)
      assert.equal(view.canvas.dataset.pattern, patterns && 'Echoes')
      if (!patterns) assert.deepEqual(view.blend, [])
    }
    assert.ok(a.canvas.pixels.equals(b.canvas.pixels), name)
    assert.ok(!b.canvas.pixels.equals(opening))
    b.frame(null)
    // A reset keeps the last selection. Restore the opening selection too.
    b.frame(0)
    assert.ok(b.canvas.pixels.equals(opening))
    a.dispose()
    b.dispose()
  }
})

test('display size contains the whole print, respects device pixels and caps at 4K', () => {
  assert.deepEqual(fitPrint(960, 720, 2560, 1440), [1920, 1440])
  assert.deepEqual(fitPrint(1152, 648, 1280, 720, 2), [2560, 1440])
  assert.deepEqual(fitPrint(1152, 648, 5120, 2880, 2), [3840, 2160])
  assert.deepEqual(fitPrint(800, 800, 0, 0), [800, 800])
  assert.deepEqual(fitPrint(1024, 1024, 1600, 900, 1.5), [1350, 1350])
  assert.deepEqual(fitPrint(720, 720, 960, 1280, 3), [2160, 2160])
})

test('resizing and restoring a paused print reuse its state without replaying any pulses', (t) => {
  const root = withCanvas(t)
  root.clientWidth = 1920
  root.clientHeight = 1080
  const canvas = document.createElement('canvas')
  const events = new Map()
  let paints = 0,
    advances = 0,
    starts = 0
  const state = { id: 1, reset: true }
  const gl = {
    NO_ERROR: 0,
    getError: () => 0,
    isContextLost: () => false,
    getExtension: () => null,
    viewport() {},
  }
  canvas.addEventListener = (name, cb) => events.set(name, cb)
  canvas.removeEventListener = (name) => events.delete(name)
  canvas.getContext = () => gl
  t.mock.method(document, 'createElement', () => canvas)
  const work = mountCollectionGL(
    root,
    false,
    assert.fail,
    960,
    720,
    () => {
      advances++
      return state
    },
    () => {
      starts++
      return (snapshot) => {
        assert.equal(snapshot, state)
        paints++
        return 'p3'
      }
    },
    true,
  )
  work.draw({ reset: true })
  assert.deepEqual([canvas.width, canvas.height], [1440, 1080])
  root.clientHeight = 1440
  work.resize()
  work.resize()
  assert.deepEqual([canvas.width, canvas.height], [1920, 1440])
  assert.equal(paints, 2)
  events.get('webglcontextlost')({ preventDefault() {} })
  assert.equal(canvas.dataset.ready, undefined)
  events.get('webglcontextrestored')()
  assert.equal(canvas.dataset.ready, 'true')
  assert.deepEqual([starts, advances, paints], [2, 1, 3])
  assert.deepEqual(work.display.blend, [{ pattern: 'p3', weight: 1 }])
  work.dispose()
  assert.equal(events.size, 0)
})

test('scaled vector playback keeps the original coordinates and leaves pixel studies alone', (t) => {
  const root = withCanvas(t)
  root.clientWidth = 2560
  root.clientHeight = 1440
  assert.deepEqual(paperSize(root, 'Orb2', 1024, 1024), [1024, 1024])
  const opts = { renderer: 'canvas', reducedMotion: false, onError: assert.fail }
  for (const name of ['Pale Circles', 'Harmonium', 'Constraints']) {
    const full = mountStudy(root, name, opts)
    const live = mountStudy(root, name, { ...opts, quality: 'playback' })
    const scale = 1440 / full.canvas.width
    assert.deepEqual([live.canvas.width, live.canvas.height], [1440, 1440])
    assert.deepEqual(live.canvas.drawingScale, [scale, scale])
    assert.equal(full.canvas.drawingScale, undefined)
    full.dispose()
    live.dispose()
  }
})

test('tablet playback keeps the whole print and scales only the moving Canvas fallback', (t) => {
  const root = withCanvas(t)
  root.clientWidth = 1194
  root.clientHeight = 834
  const saved = Object.getOwnPropertyDescriptor(globalThis, 'matchMedia')
  globalThis.matchMedia = (q) => ({ matches: q === '(any-pointer: coarse)' })
  t.after(() => {
    if (saved) Object.defineProperty(globalThis, 'matchMedia', saved)
    else delete globalThis.matchMedia
  })
  const options = { renderer: 'canvas', reducedMotion: false, onError: assert.fail }
  const full = mountStudy(root, 'Kaleidoblot', options)
  const live = mountStudy(root, 'Kaleidoblot', { ...options, quality: 'playback' })
  const still = mountStudy(root, 'Kaleidoblot', {
    ...options,
    quality: 'playback',
    reducedMotion: true,
  })
  for (const view of [full, live, still]) {
    const { width, height } = view.canvas
    assert.deepEqual([width, height], view === live ? [480, 360] : [960, 720])
    assert.equal(view.canvas.pixels.length, width * height * 4)
    view.frame(1, [{ name: 'melody', t: 0.7, pitch: 500 }], {
      pattern: { from: 'p3', to: 'p6', mix: 0.6 },
    })
  }
  assert.deepEqual(live.blend, full.blend)
  assert.equal(live.canvas.dataset.pattern, full.canvas.dataset.pattern)
  for (const view of [full, live, still]) view.dispose()
})

for (const [name, from, to = 'Echoes'] of [
  ['Entropy', 'Bloom'],
  ['Flow', 'Windblown'],
  ['Kaleidoblot', 'p2', 'p3'],
  ['Fractals', 'Scars', 'Ornaments'],
  ['Orb2'],
  ['Pale Circles'],
]) {
  test(name + ' falls back to the same Canvas print and blend when WebGL is blocked', (t) => {
    const root = withCanvas(t)
    const create = document.createElement
    let attempts = 0
    t.mock.method(document, 'createElement', () => {
      const canvas = create()
      const context = canvas.getContext
      canvas.getContext = (kind) => {
        if (kind !== 'webgl2') return context(kind)
        if (++attempts === 1) return null
        throw new Error('WebGL disabled')
      }
      return canvas
    })
    const options = {
      quality: 'playback',
      reducedMotion: false,
      onError: assert.fail,
      values: from ? { pattern: { from, to, mix: 0.25 } } : {},
    }
    const reference = mountStudy(root, name, { ...options, renderer: 'canvas' })
    const standard = mountStudy(root, name, { ...options, quality: 'full' })
    assert.equal(attempts, 0)
    standard.dispose()
    for (const mode of [{}, { quality: 'full', renderer: 'webgl2' }]) {
      const view = mountStudy(root, name, { ...options, ...mode })
      assert.equal(view.canvas.dataset.renderer, undefined)
      assert.deepEqual(view.blend, reference.blend)
      if (name === 'Pale Circles') {
        assert.equal(view.canvas.stamps.length, 144)
        assert.deepEqual(view.canvas.stamps, reference.canvas.stamps)
      } else assert.ok(view.canvas.pixels.equals(reference.canvas.pixels))
      view.dispose()
    }
    assert.equal(attempts, 2)
    reference.dispose()
  })
}

test('parallel playback preserves the phrase, ignores old frames and recycles the pixels', (t) => {
  const workers = []
  const refreshes = new Set()
  const displayed = []
  const canvas = {
    style: {},
    dataset: {},
    remove() {},
    getContext: (kind) =>
      kind === 'webgl2' ? null : { putImageData: (image) => displayed.push(image.id) },
  }
  function replace(name, value) {
    const old = Object.getOwnPropertyDescriptor(globalThis, name)
    Object.defineProperty(globalThis, name, { configurable: true, value })
    t.after(() => {
      if (old) Object.defineProperty(globalThis, name, old)
      else delete globalThis[name]
    })
  }
  replace('document', { createElement: () => canvas })
  replace('navigator', { hardwareConcurrency: 4 })
  replace('requestAnimationFrame', (fn) => {
    refreshes.add(fn)
    return fn
  })
  replace('cancelAnimationFrame', (fn) => refreshes.delete(fn))
  replace('ImageData', class {})
  replace(
    'Worker',
    class {
      constructor() {
        workers.push(this)
      }
      postMessage(job) {
        this.job = job
      }
      finish() {
        const { id, state } = this.job
        this.onmessage({
          data: {
            id,
            bitmap: { id, data: new Uint8Array(16) },
            pattern: 'p' + state.id,
            blend: [
              { pattern: 'p' + state.id, weight: 1 - id / 100 },
              { pattern: 'other', weight: id / 100 },
            ],
          },
        })
      }
      terminate() {
        this.stopped = true
      }
    },
  )
  function show() {
    assert.equal(refreshes.size, 1)
    const [fn] = refreshes
    refreshes.clear()
    fn()
  }
  const view = mountStudy({ append() {} }, 'Flow', {
    quality: 'playback',
    reducedMotion: false,
    onError: assert.fail,
  })
  // The host only installs its worker constructor for the mount.
  Object.defineProperty(globalThis, 'Worker', { configurable: true, value: undefined })
  view.frame(0)
  view.frame(0.1, [{ name: 'bass' }])
  view.frame(0.2, [{ name: 'pluck' }])
  view.frame(0.3)
  assert.equal(workers.length, 2)
  const [a, b] = workers
  b.finish()
  assert.deepEqual(view.blend, [])
  assert.equal(b.job.id, 5)
  assert.deepEqual(
    b.job.state.currents.map((h) => h.part),
    [0, 3],
  )
  show()
  a.finish() // opening from before the reset
  assert.equal(view.blend[1].weight, 0.02)
  assert.equal(refreshes.size, 0)
  view.frame(0.4)
  assert.ok(a.job.buffer instanceof ArrayBuffer)
  a.finish()
  b.finish()
  show()
  assert.equal(view.blend[1].weight, 0.05)
  show()
  assert.equal(view.blend[1].weight, 0.06)
  assert.deepEqual(displayed, [2, 5, 6])
  view.frame(0.5)
  view.frame(0.6)
  b.finish()
  show()
  a.finish() // 7 arrived after 8 was displayed
  assert.equal(view.blend[1].weight, 0.08)
  assert.deepEqual(displayed, [2, 5, 6, 8])
  assert.equal(refreshes.size, 0)
  view.frame(0.7)
  a.finish()
  view.frame(null)
  show()
  assert.equal(view.blend[1].weight, 0.08)
  assert.deepEqual(displayed, [2, 5, 6, 8])
  a.finish()
  view.dispose()
  assert.equal(refreshes.size, 0)
  assert.ok(workers.every((worker) => worker.stopped))
})

function mockPhotographs(t) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'createImageBitmap')
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'createImageBitmap', previous)
    else delete globalThis.createImageBitmap
  })
  const closed = []
  globalThis.createImageBitmap = async (url) => ({
    width: 1280,
    height: 1024,
    close: () => closed.push(url),
  })
  const fetch = t.mock.method(globalThis, 'fetch', async (url) => ({ ok: true, blob: () => url }))
  return { closed, fetch }
}

test('only a mounted photo study loads images and a seek discards the pending phrase', async (t) => {
  const { withPhotos } = await import('../studies/autumn-leaves/photos.js')
  const { closed, fetch } = mockPhotographs(t)
  const info = studyInfo('Autumn leaves composite')
  const tune = { photos: 2, hang: -1, key: 0.4, every: NaN, rogue: () => {} }
  const values = pictureFor(info, 0, [], { tune }, true).values
  assert.deepEqual(values.tune, { photos: 1, hang: 0, key: 0.4 })
  assert.ok(Object.isFrozen(info.tuning.knobs.key) && Object.isFrozen(info.tuning.presets.Embers))
  assert.equal(fetch.mock.callCount(), 0)
  const drawn = []
  const surface = {
    prepare(images) {
      for (const image of images) image.close()
    },
    draw(frame) {
      drawn.push(frame)
    },
    dispose() {},
  }
  const view = withPhotos(surface, ['111', '222'], assert.fail)
  view.draw({ t: 12, reset: true, pulses: ['old'] })
  view.draw({ t: 2, reset: true, pulses: ['new'] })
  view.draw({ t: 3, pulses: ['next'] })
  assert.equal(drawn.length, 0)
  await new Promise(setImmediate)
  assert.deepEqual(drawn, [{ t: 3, reset: true, resetAt: 2, pulses: ['new', 'next'] }])
  assert.equal(closed.length, 2)
  view.dispose()
  const stale = withPhotos(surface, ['333'], assert.fail)
  stale.draw({ t: 4, pulses: [] })
  stale.dispose()
  await new Promise(setImmediate)
  assert.equal(closed.length, 3)
  assert.equal(drawn.length, 1)
  assert.ok(fetch.mock.calls.at(-1).arguments[1].signal.aborted)
  fetch.mock.mockImplementationOnce(async () => ({ ok: false }))
  const errors = []
  withPhotos(surface, ['444', '555'], (error) => errors.push(error.message))
  await new Promise(setImmediate)
  assert.equal(errors.length, 1)
  assert.match(errors[0], /Missing photograph .*00-444.webp/)
  assert.equal(closed.length, 4)
})

test('a mounted melody remembers the last pass and resets on rewind, stop or replacement', (t) => {
  const root = withCanvas(t)
  const written = {
    beats: 4,
    notes: [
      [0, 1, 0],
      [1, 0.5, 200],
      [2, 1, 300],
      [3, 1, 500],
    ],
  }
  const options = {
    reducedMotion: false,
    onError: assert.fail,
    values: { pattern: 'Bloom', drift: 0, response: 0, melodyDepth: 0 },
  }
  assert.equal(studyInfo('Entropy').supportsMelody, true)
  assert.equal(studyInfo('Flow').supportsMelody, true)
  assert.equal(studyInfo('Kaleidoblot').supportsMelody, true)
  assert.equal(studyInfo('Harmonium').supportsMelody, false)
  const view = mountStudy(root, 'Entropy', { ...options, melody: { written, secondsPerBeat: 1 } })
  const original = view.canvas.pixels
  const line = view.melody
  assert.deepEqual(line.played, written)
  assert.ok(Object.isFrozen(line.played.notes[0]))
  const straight = written.notes.map(([t, duration, pitch]) => ({
    name: 'melody',
    t,
    duration,
    pitch,
  }))
  written.notes[0][2] = 900
  assert.equal(line.written.notes[0][2], 0)
  const take = [
    straight[0],
    { ...straight[1], pitch: 400 },
    { name: 'melody', t: 1.5, duration: 0.25, pitch: 200 },
    straight[3],
  ]
  view.frame(4, [...take, { name: 'clock', t: 4 }, { name: 'melody', t: 5, pitch: 900 }])
  const after = view.melody
  assert.deepEqual(after.played.notes, [
    [0, 1, 0],
    [1, 0.5, 400],
    [1.5, 0.25, 200],
    [3, 1, 500],
  ])
  view.frame(
    8,
    take.map((p) => ({ ...p, t: p.t + 4 })),
  )
  assert.equal(view.melody, after)
  const changed = view.canvas.pixels
  assert.ok(!changed.equals(original))
  view.frame(
    15,
    straight.map((p) => ({ ...p, t: p.t + 8 })),
  )
  assert.deepEqual(view.melody, line)
  assert.ok(view.canvas.pixels.equals(original))
  view.frame(8, take)
  assert.ok(view.canvas.pixels.equals(changed))
  view.frame(null)
  assert.deepEqual(view.melody, line)
  view.setMelody(after)
  assert.ok(view.canvas.pixels.equals(changed))
  assert.throws(() => view.setMelody({ written: { beats: 0, notes: [] } }))
  assert.throws(() => view.setMelody({ written, played: { beats: 3, notes: [] } }))
  assert.deepEqual(view.melody, after)
  view.setMelody(null)
  assert.equal(view.melody, null)
  assert.ok(view.canvas.pixels.equals(original))
  view.dispose()
})

test('clock position and musical length drive a bound view independently of tempo, voicing and paint rate', (t) => {
  const root = withCanvas(t)
  const written = {
    beats: 4,
    notes: [
      [0, 1, 100],
      [1, 1, 200],
      [2, 2, 300],
    ],
  }
  const binding = {
    beats: 8,
    notes: [
      [0, 2, 1100],
      [2, 2, 200],
      [4, 4, 500],
    ],
  }
  const chords = { Bloom: [0, 400, 700], Mitosis: [400, 700, 1100] }
  const options = { values: { pattern: { chords } }, reducedMotion: false, onError: assert.fail }
  const live = mountStudy(root, 'Entropy', { ...options, melody: { written, binding } })
  const direct = mountStudy(root, 'Entropy', options)
  const normal = mountStudy(root, 'Entropy', options)
  const opening = normal.canvas.pixels
  direct.setMelody({ written, binding })
  direct.frame(0)
  normal.frame(0)
  assert.ok(!opening.equals(direct.canvas.pixels))
  const batches = [
    [
      0,
      [
        ...[0, 400, 700].map((pitch) => ({ name: 'chord', t: 0, pitch })),
        { name: 'melody', pitch: 100, t: 0, length: 1, position: 0 },
      ],
    ],
    [0.65, [{ name: 'melody', t: 0.65, position: 1, pitch: 200, duration: 0.2, length: 1 }]],
    [
      1.5,
      [
        { name: 'clock', t: 1.4, position: 2 },
        { name: 'melody', t: 1.5, position: 2, length: 2, pitch: 300 },
      ],
    ],
    [
      2.6,
      [
        { name: 'clock', t: 2.6, position: 4 },
        { name: 'melody', pitch: 1100, t: 2.6, length: 1, position: 4 },
      ],
    ],
    [3.7, []],
  ]
  for (const [time, pulses] of batches) {
    live.frame(time, pulses)
    if (time <= 1.5) assert.deepEqual(live.melody.played, written)
  }
  const pulses = batches.flatMap(([, notes]) => notes)
  direct.frame(3.7, pulses)
  normal.frame(3.7, pulses)
  assert.deepEqual(live.melody, direct.melody)
  assert.equal(live.melody.played.notes[0][2], 1100)
  assert.ok(live.canvas.pixels.equals(direct.canvas.pixels))
  assert.ok(!normal.canvas.pixels.equals(direct.canvas.pixels))
  assert.deepEqual(normal.blend, live.blend)
  for (const v of [live, direct, normal]) v.dispose()
})

for (const name of ['Flow', 'Kaleidoblot'])
  test(name + ' prints remember a melody, swap bindings and recover the original', (t) => {
    const root = withCanvas(t)
    const written = {
      beats: 4,
      notes: [
        [0, 1, 0],
        [1, 1, 700],
        [2, 2, 500],
      ],
    }
    const binding = {
      beats: 6,
      notes: [
        [0, 3, 400],
        [3, 3, 900],
      ],
    }
    const view = mountStudy(root, name, { reducedMotion: false, onError: assert.fail })
    const show = (pattern) => {
      view.frame(0, [], { pattern, drift: 0 })
      return view.canvas.pixels
    }
    const prints = studyInfo(name).patterns
    for (const [i, pattern] of prints.entries()) {
      const original = show(pattern)
      view.setMelody({ written })
      assert.ok(view.canvas.pixels.equals(original), pattern)
      view.setMelody({ written, binding })
      const variation = view.canvas.pixels
      assert.ok(!variation.equals(original), pattern)
      const to = prints[(i + 1) % prints.length]
      const other = show(to)
      assert.ok(variation.equals(show({ from: pattern, to, mix: 0 })))
      assert.ok(other.equals(show({ from: pattern, to, mix: 1 })))
      const halfway = show({ from: pattern, to, mix: 0.5 })
      assert.ok(!halfway.equals(variation) && !halfway.equals(other))
      assert.ok(variation.equals(show(pattern)))
      view.setMelody({ written: binding, binding: written })
      assert.ok(!variation.equals(view.canvas.pixels), pattern)
      view.setMelody(null)
      assert.ok(view.canvas.pixels.equals(original), pattern)
    }
    view.dispose()
  })

test('Flow draws the last take using note positions even when paints are skipped', (t) => {
  const root = withCanvas(t)
  const written = {
    beats: 4,
    notes: [
      [0, 1, 0],
      [1, 1, 300],
      [2, 1, 400],
      [3, 1, 700],
    ],
  }
  const options = {
    reducedMotion: false,
    onError: assert.fail,
    values: { pattern: 'Flōra', drift: 0 },
    melody: { written },
  }
  const live = mountStudy(root, 'Flow', options)
  const skipped = mountStudy(root, 'Flow', options)
  const take = [
    { t: 0, name: 'melody', pitch: 0, position: 0, length: 1 },
    { t: 0.5, name: 'melody', pitch: 700, position: 1, length: 0.5 },
    { t: 0.75, name: 'melody', pitch: 500, position: 1.5, length: 0.5 },
    { t: 1.5, name: 'melody', pitch: 700, position: 3, length: 1 },
    { t: 2, name: 'clock', position: 4 },
  ]
  const home = live.canvas.pixels
  for (const p of take) live.frame(p.t, [p])
  skipped.frame(0)
  skipped.frame(2, take)
  assert.deepEqual(live.melody, skipped.melody)
  assert.ok(live.canvas.pixels.equals(skipped.canvas.pixels))
  assert.ok(!home.equals(live.canvas.pixels))
  live.frame(6)
  skipped.setMelody(live.melody)
  skipped.frame(6)
  assert.ok(live.canvas.pixels.equals(skipped.canvas.pixels))
  live.frame(null)
  assert.ok(home.equals(live.canvas.pixels))
  live.dispose()
  skipped.dispose()
})

test('Kaleidoblot framing can be overridden for one frame without changing the melody', (t) => {
  const root = withCanvas(t)
  // For p3 the second section sets the zoom and the fourth sets the pole.
  const line = (pitch) => ({
    beats: 4,
    notes: [
      [1, 1, pitch],
      [3, 1, pitch],
    ],
  })
  const melody = { written: line(0), binding: line(900) }
  const options = { melody, reducedMotion: true, onError: assert.fail }
  const pattern = 'p3'
  const normal = mountStudy(root, 'Kaleidoblot', { ...options, values: { pattern } })
  const view = mountStudy(root, 'Kaleidoblot', {
    ...options,
    values: { pattern, movingCenter: true, zoom: false },
  })
  const show = (values) => {
    view.frame(0, [], values)
    return view.canvas.pixels
  }
  const mounted = show()
  const centered = show({ movingCenter: false })
  const moving = show({ zoom: true })
  const defaults = show({ movingCenter: false, zoom: true })
  assert.ok(normal.canvas.pixels.equals(defaults))
  const frames = [mounted, centered, moving, defaults]
  for (const [i, pixels] of frames.entries()) {
    for (const other of frames.slice(i + 1)) assert.ok(!pixels.equals(other))
  }
  assert.ok(mounted.equals(show()))
  assert.deepEqual(view.melody, normal.melody)
  normal.dispose()
  view.dispose()
})

test('Kaleidoblot scores a chord map and a melody together, including skipped paints', (t) => {
  const root = withCanvas(t)
  const written = {
    beats: 2,
    notes: [
      [0, 1, 0],
      [1, 1, 400],
    ],
  }
  const chords = { p3: [0, 400, 700], p2: [400, 700, 1100], p6: [700, 1100, 1400] }
  const options = { reducedMotion: false, onError: assert.fail, values: { pattern: { chords } } }
  const make = (melody) => mountStudy(root, 'Kaleidoblot', { ...options, melody })
  const live = make({ written }),
    direct = make({ written }),
    reference = make()
  const chord = [0, 400, 700, 1100, 1400].map((pitch) => ({ name: 'chord', t: 0, pitch }))
  const lead = { name: 'melody', t: 0.5, pitch: 1100, length: 1, position: 1 }
  for (const v of [direct, reference, live]) v.frame(0)
  live.frame(0, chord)
  live.frame(0.5, [lead])
  live.frame(2.5)
  for (const v of [direct, reference]) v.frame(2.5, [...chord, lead])
  assert.deepEqual(
    live.blend.map((layer) => layer.pattern),
    ['p3', 'p2', 'p6'],
  )
  assert.deepEqual(live.blend, reference.blend)
  assert.deepEqual(direct.melody, live.melody)
  assert.ok(live.canvas.pixels.equals(direct.canvas.pixels))
  assert.ok(!live.canvas.pixels.equals(reference.canvas.pixels))
  const pattern = { chords, to: 'p5', mix: 0.25 }
  live.frame(2.5, [], { pattern })
  assert.deepEqual(live.blend.at(-1), { pattern: 'p5', weight: 0.25 })
  live.frame(2.5)
  assert.ok(live.canvas.pixels.equals(direct.canvas.pixels))
  live.setMelody(null)
  assert.ok(live.canvas.pixels.equals(reference.canvas.pixels))
  for (const v of [direct, reference, live]) v.dispose()
})
