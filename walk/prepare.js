// Run the local Mode Collapse editor on the supplied score. Only the
// compact tape of note edits goes to the player. See README.md.
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { readWalk, versions } from './score.js'

const root = resolve(process.argv[2] ?? '../ambient-synth')
const short = process.argv[3] === 'slipway'
const source = short ? resolve('walk/slipway.json') : 'Mode Collapse'
const script = `
from tools.melody_walk import load, walk
import sys, json
print(json.dumps(walk(load(sys.argv[1]), int(sys.argv[2]), every=1,
                      seed="1", mix="full", fork=int(sys.argv[3]), size=0.5)))
`
const raw = JSON.parse(
  execFileSync('python3', ['-B', '-c', script, source, short ? 64 : 160, short ? 20 : 80], {
    cwd: root,
    maxBuffer: 16 * 1024 * 1024,
  }),
)
const piece = readWalk(raw)
for (const alternate of [false, true]) {
  const route = versions(piece, alternate)
  for (const [i, score] of Object.entries((alternate ? raw.fork : raw).checkpoints)) {
    const actual = route[i].notes.map((n) => [n.id, n.at, n.length, n.midi])
    const expected = score.notes
      .filter((n) => n.how !== 'double')
      .map((n) => [n.id, n.beat, n.beats, n.midi])
    if (JSON.stringify(actual) !== JSON.stringify(expected)) throw Error('Changed checkpoint ' + i)
  }
}
const file = short ? 'walk/slipway.js' : 'walk/mode.js'
const credit = short
  ? 'Slipway by Stray Signals.'
  : 'Mode Collapse by Sage Ross, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/).'
const data = JSON.stringify(piece).replaceAll('],["', '],\n["')
writeFileSync(
  file,
  '// ' +
    credit +
    ' Variations by Mode Collapse. See walk/README.md.\nexport default ' +
    data +
    '\n',
)
console.log('Verified each checkpoint and wrote ' + file)
