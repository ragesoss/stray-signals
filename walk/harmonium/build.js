// Local proof sheet. Store only the drawings, never the conductor events.
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { build } from 'esbuild'
import { translator } from './pulses.js'
import { tunes, genres, times } from './series.js'

const { chromium } = createRequire(import.meta.url)('playwright')
const mc = resolve(process.argv[2] ?? '../ambient-synth')
const dest = resolve('dist/harmonium')
const keys = process.argv.slice(3)
const source = 'walk/harmonium'
const translate = await translator(mc)

function perform(i, j) {
  const preset =
    tunes[i] +
    ', ' +
    genres[j].replace(/^[A-Z]/, (c) => (genres[j] === 'New Orleans jazz' ? c : c.toLowerCase()))
  // The local melody editor rejected seed 1 part way through this take.
  const seed = i === 0 && j === 8 ? 9 : 1
  const events = JSON.parse(
    execFileSync('python3', ['-B', source + '/perform.py', mc, preset, seed], {
      maxBuffer: 16 * 1024 * 1024,
    }),
  )
  return translate(events, 540)
}

const bundle = await build({
  stdin: {
    contents: `
  import {view} from './walk/view.js'
  const paper = document.createElement('canvas')
  paper.width = paper.height = 1280
  let draw
  window.prepare=pulses=>{draw=view(paper,{name:'Harmonium',pulses,span:1})}
  window.printAt=t=>{draw({t});return paper.toDataURL('image/webp',0.94)}
`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  format: 'iife',
  write: false,
  logOverride: { 'empty-import-meta': 'silent' },
})
for (const sub of ['full', 'thumb']) mkdirSync(resolve(dest, sub), { recursive: true })
for (const file of ['index.html', 'gallery.js', 'style.css', 'series.js'])
  copyFileSync(resolve(source, file), resolve(dest, file))
const browser = await chromium.launch({ args: ['--mute-audio'] })
try {
  const page = await browser.newPage()
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  for (const [i, tune] of tunes.entries())
    for (const [j, genre] of genres.entries()) {
      const key = String(i) + j
      if (keys.length && !keys.includes(key)) continue
      console.log(key, tune, genre)
      await page.evaluate((pulses) => window.prepare(pulses), perform(i, j))
      for (const t of times) {
        const file = key + '-' + String(t).padStart(3, '0') + '.webp'
        const path = resolve(dest, 'full', file)
        const url = await page.evaluate((t) => window.printAt(t), t)
        writeFileSync(path, Buffer.from(url.split(',')[1], 'base64'))
        execFileSync('convert', [
          path,
          '-resize',
          '420x420',
          '-quality',
          '85',
          resolve(dest, 'thumb', file),
        ])
      }
    }
} finally {
  await browser.close()
}
