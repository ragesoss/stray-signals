import { readFile, writeFile, cp, mkdir } from 'node:fs/promises'
import { resolve, join, dirname, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(fileURLToPath(import.meta.url))
const hosts = {
  ud: ['band-stream.js', 'function pulse() {'],
  mc: ['page.js', 'function frame() {'],
}

// Stage a fresh static build. No edits to the input checkout.
export async function integrate(host, input, output) {
  if (!Object.hasOwn(hosts, host) || !input || !output)
    throw Error('Usage: node integrate.js ud|mc BUILT_WEB_DIRECTORY NEW_DIRECTORY')
  const src = resolve(input),
    dest = resolve(output)
  if (!relative(src, dest).startsWith('..'))
    throw Error('Output must be outside the input directory')
  let [file, hook] = hosts[host]
  const index = await readFile(join(src, 'index.html'), 'utf8')
  if (host === 'mc') {
    const match = index.match(/src=["'](?:\.\/)?(app-[a-f0-9]+\/page\.js)["']/)
    if (match) file = match[1]
  }
  const script = await readFile(join(src, file), 'utf8')
  const bridge = await readFile(join(root, 'host-bridge.js'), 'utf8')
  if (
    host === 'ud' &&
    !['lastTick', 'engineId', 'notes', 'clock()'].every((key) => script.includes(key))
  )
    throw Error('Unexpected band stream version')
  if (
    host === 'mc' &&
    !['clockOffset', 'queue', 'const now = heardNow();'].every((key) => script.includes(key))
  )
    throw Error('Unexpected synth page version')
  if (
    script.split(hook).length !== 2 ||
    script.includes('attachSignals(') ||
    script.includes('stray-signals/mode-stage.js')
  )
    throw Error('Unexpected host script. Check its version.')

  await mkdir(dest)
  await cp(src, dest, {
    recursive: true,
    verbatimSymlinks: true,
    filter: (path) => path !== join(src, file),
  })
  const dir = join(dest, 'stray-signals')
  await mkdir(dir)
  const manifest = JSON.parse(await readFile(join(root, 'release/selection.json'), 'utf8'))
  const scroll = manifest.studies['The painted scroll']
  for (const name of [
    'index.html',
    'example.html',
    'style.css',
    'art.js',
    'swirl.js',
    'signals.js',
    'timing.js',
    'gart.js',
    'catalogue.js',
    'ink.js',
    'entropy.js',
    'melody.js',
    'print-melody.js',
    'entropy-prints.js',
    'entropy-gl.js',
    'entropy-shaders.js',
    'entropy.html',
    'chords.js',
    'collection-gl.js',
    'flow.js',
    'flow-prints.js',
    'flow-gl.js',
    'flow-shaders.js',
    'reflections.js',
    'patterns.js',
    'placards.js',
    'code-links.js',
    'code-credits.js',
    'source-files.js',
    'preview-files.js',
    'substrate.js',
    'harmonium.js',
    'harmonium-fields.js',
    'harmonium-opening.js',
    'walk/listen.js',
    'harmonium.html',
    'soundings.html',
    'soundings',
    'licium.html',
    'overtone.js',
    'lagoon.js',
    'voices.js',
    'voice-controls.js',
    'chamber.js',
    'sf12.js',
    'print-worker.js',
    'player.js',
    'live.js',
    'mode-stage.js',
    'stray-signals.js',
    'stray-signals-worker.js',
    'parallel.js',
    'surface.js',
    'canvas.js',
    'frames.js',
    'design/unison/logo.js',
    'design/unison/input.js',
    'design/unison/marks.js',
    'design/unison/inks.js',
    'design/unison/palette.js',
    'gallery.js',
    'collection',
    'studies',
    'LICENSE',
    'upstream/gart/LICENSE',
    'upstream/entropy/LICENSE',
    'upstream/flow/LICENSE',
    'upstream/reflections/LICENSE',
    'upstream/ruby-trader',
    'upstream/swirl/LICENSE',
    ...scroll.files,
    scroll.upstream.notice,
    ...new Set(scroll.upstream.dependencies.map((dep) => dep.notice)),
  ]) {
    await cp(join(root, name), join(dir, name), { recursive: true })
  }
  let linked
  if (host === 'mc') {
    const path = file.includes('/')
      ? '../stray-signals/mode-stage.js'
      : './stray-signals/mode-stage.js'
    linked = script
      .replace(
        hook,
        () => `
      let sendSignals
      import('${path}').then(({installStage})=>{
        sendSignals=installStage()
      }).catch(error=>console.error('Stray Signals unavailable',error))
      ${hook}
    `,
      )
      .replace(
        'const now = heardNow();',
        `const now = heardNow();
        if(sendSignals) sendSignals(status?.playing && clockOffset!=null ? now : null,queue);`,
      )
      .replace(
        'ids.includes(wanted) ? wanted : ids[0]',
        'ids.includes(wanted) ? wanted : ids.includes("stage") ? "stage" : ids[0]',
      )
  } else {
    linked = script.replace(
      hook,
      () => bridge + '\nconst sendSignals=attachSignals("ud")\n' + hook + '\n  sendSignals();',
    )
  }
  await writeFile(join(dest, file), linked, { flag: 'wx' })
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await integrate(...process.argv.slice(2))
