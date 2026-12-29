import { readdirSync } from 'node:fs'

const tests = readdirSync(new URL('.', import.meta.url), { recursive: true })
  .filter((path) => path.endsWith('.test.js'))
  .sort()
for (const path of tests) await import('./' + path.replaceAll('\\', '/'))
