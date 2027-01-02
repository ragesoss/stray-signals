// Compare the extracted Unravel add-on with the public Spindle reference
// cases. No collection checkout, source scores or training tools required.
import { strict as assert } from 'node:assert'
import { readFileSync as read } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const folder = pathToFileURL(resolve(process.argv[2]) + '/')
const reference = pathToFileURL(resolve(process.argv[3]) + '/')
const { engine } = await import(new URL('engine.js', folder))
const { opening } = await import(new URL('opening.js', folder))
const { opening: original } = await import(new URL('melody.mjs', reference))
const { noise } = await import(new URL('spindle/render.mjs', folder))
const cases = JSON.parse(read(new URL('cases.json', reference)))
assert.equal(cases.length, 10)
let tamper
globalThis.fetch = async (url) => {
  assert.ok(url.href.startsWith(new URL('spindle/', folder).href))
  const bytes = read(url)
  if (url.pathname.endsWith('/' + tamper)) bytes[0] ^= 1
  return new Response(bytes)
}
const { draw, profiles } = await engine()
const score = {
  beats: 8,
  notes: [
    [-0.5, 0.5, -200],
    [0, 1, 0],
    [3, 2, 300],
    [7, 0.5, 0],
  ],
}
assert.deepEqual(opening(profiles, score).z, original(score, profiles))
const prints = []
for (const { seed, z, shape, ink, file } of cases) {
  if (seed != null) assert.deepEqual([...noise(seed)], z)
  const pixels = draw(z, { shape, ink })
  const expected = read(new URL(file, reference))
  assert.equal(pixels.length, 256 * 256 * 4)
  let worst = 0,
    total = 0
  for (let j = 0, i = 0; j < pixels.length; j++) {
    if (j % 4 === 3) {
      assert.equal(pixels[j], 255)
      continue
    }
    const delta = Math.abs(pixels[j] - expected[i++])
    worst = Math.max(worst, delta)
    total += delta
  }
  const mean = total / expected.length
  console.log(file, { worst, mean })
  assert.ok(worst <= 1 && mean < 0.01)
  prints.push(pixels)
}
assert.deepEqual(prints[0], prints[4])
assert.deepEqual(prints[5], prints.at(-1))
for (tamper of ['model.json', 'weights.bin', 'profiles.json', 'bends.json', 'conv.wasm'])
  await assert.rejects(engine(), /Wrong Spindle file/)
console.log('All ten cases, both returns and five input mismatch checks passed.')
