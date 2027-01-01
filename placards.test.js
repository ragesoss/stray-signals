import { test } from 'node:test'
import assert from 'node:assert/strict'
import { collections, collectionInfo, studies, studyInfo, placardFor } from './stray-signals.js'

function checkCard(card) {
  assert.ok(Object.isFrozen(card))
  for (const field of ['title', 'artist', 'description', 'response']) assert.ok(card[field].trim())
  assert.equal(new URL(card.href).protocol, 'https:')
  const { date } = card
  if (!date) return
  assert.ok(Object.isFrozen(date))
  assert.equal(new URL(date.href).protocol, 'https:')
  if (date.kind === 'artwork') assert.match(date.value, /^\d{4}(-\d{2}){0,2}$/)
  else {
    assert.equal(date.kind, 'source')
    assert.match(date.value, /^\d{4}-\d{2}-\d{2}$/)
    assert.match(date.href, /\/commit\/(?:\?id=)?[a-f0-9]{40}$/)
  }
}

test('every selection has a dated placard and keeps its artist and primary link', () => {
  for (const study of studies) {
    const info = studyInfo(study)
    const card = placardFor(study)
    checkCard(card)
    assert.strictEqual(card, info.placard)
    assert.equal(card.title, study)
    assert.equal(card.href, info.credit.href)
    assert.ok(info.credit.artist.startsWith(card.artist))
    assert.equal(card.collection, info.credit.collection ?? null)
    if (info.patterns) {
      assert.ok(Object.isFrozen(info.patternPlacards))
      assert.deepEqual(Object.keys(info.patternPlacards), info.patterns)
      assert.strictEqual(collectionInfo(study).placard, card)
    }
  }
  assert.deepEqual(placardFor('Substrate').date, {
    kind: 'artwork',
    value: '2003-06',
    href: studyInfo('Substrate').credit.href,
  })
  assert.equal(placardFor('Glider').artist, 'Protonk')
  assert.strictEqual(placardFor('Tidal'), placardFor('Glider'))
  assert.strictEqual(placardFor('Epicycle'), placardFor('In Passing'))
})

test('each collection lists exactly its bundled works with their mount selections', () => {
  assert.ok(Object.isFrozen(collections))
  assert.deepEqual(collections, [
    'Gȧrt',
    'Swirl',
    'Entropy',
    'Flow',
    'Circles',
    'Harmongraph',
    'Licium',
    'Constraints',
    'Kaleidoblot',
    'Fractals',
    'Systems',
    'Autumn leaves composite',
  ])
  const members = []
  for (const name of collections) {
    const group = collectionInfo(name)
    assert.ok(Object.isFrozen(group) && Object.isFrozen(group.pieces))
    assert.equal(group.name, name)
    assert.equal(group.placard.title, name)
    assert.equal(group.placard.collection, null)
    checkCard(group.placard)
    assert.ok(group.pieces.length)
    for (const entry of group.pieces) {
      const { study, pattern, placard } = entry
      assert.ok(Object.isFrozen(entry))
      checkCard(placard)
      assert.equal(placard.collection, name)
      assert.equal(placard.artist, group.placard.artist)
      assert.strictEqual(placardFor(study, pattern), placard)
      assert.equal(placard.title, pattern ?? study)
      assert.equal(placard.date.kind, name === 'Autumn leaves composite' ? 'artwork' : 'source')
      members.push(placard)
    }
  }
  const expected = studies.flatMap((study) => {
    const info = studyInfo(study)
    return (
      info.patterns?.map((pattern) => info.patternPlacards[pattern]) ??
      (info.placard.collection ? [info.placard] : [])
    )
  })
  assert.equal(members.length, expected.length)
  assert.deepEqual(new Set(members), new Set(expected))
  assert.deepEqual(
    collectionInfo('Circles').pieces.map((p) => p.study),
    ['Reflections'],
  )
})

test('pattern lookups are scoped to a study and reject missing or inherited names', () => {
  const threads = placardFor('Flow', 'Echoes')
  const circles = placardFor('Entropy', 'Echoes')
  assert.match(threads.href, /flow\/p9\.fnl/)
  assert.match(circles.href, /entropy\/p9\.glsl/)
  assert.notEqual(threads.description, circles.description)
  for (const name of ['Echoes', 'constructor', '__proto__', '']) {
    assert.equal(placardFor(name), undefined)
    assert.equal(placardFor('Reflections', name), undefined)
    assert.equal(collectionInfo(name), undefined)
  }
  assert.equal(placardFor('Entropy', 'Turbulence'), undefined)
  assert.equal(placardFor('Flow', 'Bloom'), undefined)
  assert.equal(placardFor('Flow', 'toString'), undefined)
})

test('code credits are immutable and count exactly the linked files', async () => {
  const { readFile } = await import('node:fs/promises')
  const { studies: manifest } = JSON.parse(await readFile('release/selection.json'))
  const originals = Object.values(manifest).flatMap((record) => record.upstream?.references ?? [])
  const linked = Object.values(manifest).flatMap((record) => record.upstream?.linked ?? [])
  function localPath({ name, href }) {
    // Flow and Entropy both have p9.fnl, and Flow and Circles both have p6.fnl.
    const group = href.match(/\/tree\/art\/(\w+)\//)?.[1]
    const dir =
      {
        circles: 'reflections',
        walker: 'systems',
        kaleidoscope: 'kaleidoblot',
        fractal: 'fractals',
      }[group] ?? group
    const candidates = originals.filter(
      (path) => path.endsWith('/' + name) && (!dir || path.split('/')[1] === dir),
    )
    assert.equal(new Set(candidates).size, 1, href)
    return candidates[0]
  }
  async function lineCount(path) {
    const text = await readFile(path, 'utf8')
    return text.replace(/\r?\n$/, '').split(/\r\n?|\n/).length
  }
  const cards = new Set(studies.map((name) => placardFor(name)))
  for (const name of collections) {
    const group = collectionInfo(name)
    cards.add(group.placard)
    for (const entry of group.pieces) cards.add(entry.placard)
  }
  for (const { code, href } of cards) {
    assert.ok(Object.isFrozen(code))
    for (const summary of [code.original, code.adaptation]) {
      assert.ok(Object.isFrozen(summary) && Object.isFrozen(summary.files))
      assert.ok(Object.isFrozen(summary.byLanguage))
      if (
        summary === code.original &&
        (code === placardFor('Harmonium').code ||
          code === placardFor('Light & Ink').code ||
          href === placardFor('Autumn leaves composite').href)
      ) {
        assert.equal(summary.files.length, 0)
      } else assert.ok(summary.files.length)
      assert.equal(new Set(summary.files.map((file) => file.href)).size, summary.files.length)
      const byLanguage = {}
      for (const file of summary.files) {
        const { name, language, lines, href } = file
        assert.ok(Object.isFrozen(file))
        assert.ok(lines > 0)
        assert.ok(new URL(href).pathname.endsWith('/' + name))
        if (summary === code.adaptation) {
          assert.equal(href, new URL('./' + name, import.meta.url).href)
          assert.equal(lines, await lineCount(name))
        } else if (linked.some((f) => f.source === href)) {
          const entry = linked.find((f) => f.source === href)
          assert.match(href, /\/blob\/[0-9a-f]{40}\//)
          assert.match(entry.sha256, /^[0-9a-f]{64}$/)
          assert.equal(lines, entry.lines)
          assert.equal(language, entry.language)
        } else if (language === 'Ruby') {
          assert.equal(
            href,
            'https://github.com/ragesoss/therubytrader/blob/1115cf5d52c6b97abdadfc1bd257fab5dc0f195f/utilities/map_fetcher.rb',
          )
          assert.equal(lines, 42)
        } else if (language === 'Processing') {
          assert.equal(
            href,
            'https://www.complexification.net/gallery/machines/substrate/appletl/substrate_l.pde',
          )
          assert.equal(lines, 273)
        } else {
          assert.match(href, /^https:\/\/.*(?:\/blob\/|\?id=)[a-f0-9]{40}/)
          assert.equal(lines, await lineCount(localPath(file)), href)
        }
        byLanguage[language] = (byLanguage[language] ?? 0) + lines
      }
      assert.deepEqual(summary.byLanguage, byLanguage)
      assert.equal(
        summary.lines,
        Object.values(byLanguage).reduce((a, b) => a + b, 0),
      )
    }
  }
})

test('sketch, shared module and collection counts keep their scopes', () => {
  const history = placardFor('Autobiography').code
  assert.deepEqual(history.original.byLanguage, { Kotlin: 584 })
  assert.ok(history.adaptation.byLanguage.Python > 0)
  assert.ok(!history.adaptation.files.some((file) => file.name.endsWith('/history.js')))
  const bloom = placardFor('Entropy', 'Bloom').code
  assert.deepEqual(bloom.original.byLanguage, { GLSL: 56 })
  assert.equal(bloom.shared, true)
  assert.deepEqual(placardFor('Entropy', 'Echoes').code.original.byLanguage, {
    GLSL: 63,
    Fennel: 51,
  })
  assert.deepEqual(placardFor('Flow', 'Echoes').code.original.byLanguage, { Fennel: 67 })
  assert.deepEqual(placardFor('Reflections').code.original.byLanguage, { Fennel: 70 })
  assert.equal(collectionInfo('Flow').placard.code.original.files.length, 11)
  assert.equal(collectionInfo('Swirl').placard.code.adaptation.files.length, 1)
  assert.equal(
    collectionInfo('Gȧrt').placard.code.original.files.filter((f) => f.name === 'RetroColors.kt')
      .length,
    1,
  )
  for (const name of collections) {
    const { pieces, placard } = collectionInfo(name)
    for (const { placard: member } of pieces) {
      for (const role of ['original', 'adaptation']) {
        const urls = new Set(placard.code[role].files.map((file) => file.href))
        for (const file of member.code[role].files) assert.ok(urls.has(file.href))
      }
    }
  }
})

test('the study room and host API agree on every shared selection', async () => {
  const room = await import('./studies/index.js')
  let count = 0
  for (const name of room.collections) {
    const published = collectionInfo(name)
    const preview = room.collectionInfo(name)
    // SF12, Overtone and Aestus Lagoon predate the comparison room.
    const outside = name === 'Gȧrt' ? ['SF12', 'Overtone', 'Aestus Lagoon'] : []
    assert.deepEqual(
      published.pieces.filter((p) => !outside.includes(p.study)).map((p) => [p.study, p.pattern]),
      preview.pieces.map((p) => [p.study, p.pattern]),
    )
    for (const { study, pattern, placard } of preview.pieces) {
      const info = studyInfo(study)
      const card = placardFor(study, pattern)
      assert.equal(card.date.value, placard.date)
      assert.equal(card.description, placard.description)
      assert.equal(card.response, placard.response)
      if (placard.photos) {
        assert.equal(placard.photos.length, 16)
        assert.equal(card.href, placard.href)
        assert.equal(card.code.original.files.length, 0)
        assert.equal(info.tuning, placard.tuning)
      } else assert.ok(card.code.original.files.some((file) => file.href === placard.source))
      assert.equal(
        card.code.original.lines,
        [...placard.code.matchAll(/(\d+) (?:lines )?of /g)].reduce(
          (sum, match) => sum + Number(match[1]),
          0,
        ),
      )
      if (pattern) {
        assert.deepEqual([...info.rotation].sort(), [...info.patterns].sort())
        assert.ok(Object.isFrozen(info.patterns) && Object.isFrozen(info.rotation))
      }
      count++
    }
  }
  assert.equal(count, 50)
})
