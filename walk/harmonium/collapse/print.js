import { createRequire } from 'node:module'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { build } from 'esbuild'
import { translator } from '../pulses.js'
const { chromium } = createRequire(import.meta.url)('playwright')
const [mc, cache, ...keys] = process.argv.slice(2)
const dest = resolve('dist/harmonium-collapse')
const translate = await translator(mc)
const bundle = await build({
  stdin: {
    contents: `
import {view} from './walk/view.js'
let draw, paper
window.start=pulses=>{
 paper=document.createElement('canvas')
 paper.width=paper.height=1280
 draw=view(paper,{name:'Harmonium',pulses,span:1})
}
window.printAt=t=>{draw({t});return paper.toDataURL('image/webp',0.94)}
`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  logOverride: { 'empty-import-meta': 'silent' },
})
mkdirSync(dest + '/prints', { recursive: true })
const browser = await chromium.launch({ args: ['--mute-audio'] })
try {
  async function run() {
    const page = await browser.newPage()
    await page.addScriptTag({ content: bundle.outputFiles[0].text })
    while (keys.length) {
      const key = keys.shift()
      const { events, seconds, stages } = JSON.parse(readFileSync(resolve(cache, key + '.json')))
      const pulses = translate(events, seconds)
      const start = Date.now()
      await page.evaluate((p) => window.start(p), pulses)
      for (const { edit, start } of stages) {
        if (key.endsWith('held') && edit <= 40) continue
        for (let offset = 0; offset < (edit === 320 ? 120 : 24); offset += 6) {
          const url = await page.evaluate((t) => window.printAt(t), start + offset)
          const file = key + '-' + edit + '-' + offset + '.webp'
          writeFileSync(dest + '/prints/' + file, Buffer.from(url.split(',')[1], 'base64'))
        }
      }
      console.log(key, Math.round((Date.now() - start) / 1000))
    }
  }
  await Promise.all(Array.from({ length: Math.min(6, keys.length) }, run))
} finally {
  await browser.close()
}
