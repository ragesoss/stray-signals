"""Build an interactive study for the phone and a self-contained offline ZIP."""
from pathlib import Path
import json
import subprocess
import runpy

root = Path(__file__).resolve().parent
repo = root.parents[1]
out = repo / 'dist' / 'unison-three'
out.mkdir(parents=True, exist_ok=True)


def bundle(entry, *flags):
    return subprocess.check_output([
        'node_modules/.bin/esbuild', str(entry), '--bundle', '--target=es2022',
        '--charset=utf8', '--format=iife', *flags,
    ], cwd=repo, text=True)


mode = repo / 'walk' / 'mode.js'
worker = bundle('walk/analyse.js')
# The tune is an optional, local Mode Collapse export. The rest of the
# study also runs from a checkout without a performance.
song = mode.read_text().split('export default ', 1)[1] if mode.exists() else 'false'
prefix = 'const tune = ' + song + '\nconst listener = URL.createObjectURL(new Blob([' + json.dumps(worker) + '], {type:"text/javascript"}));\n'
code = bundle(root / 'study.js', '--define:import.meta.detector=listener',
              '--define:import.meta.song=tune', '--external:../../walk/mode.js')
if '</script' in (code + prefix).lower():
    raise ValueError('Cannot inline the study')
html = (root / 'index.html').read_text().replace(
    '<script type="module" src="study.js"></script>', '<script>/*!\n' + (repo / 'LICENSE').read_text() + '\n*/\n' + prefix + code + '\n</script>')
kit = '<a href="../../dist/unison-three/unison.zip" id="kit" hidden>Study files ↓</a>'
html = html.replace(kit, '')
version = json.loads((repo / 'package.json').read_text())['version']
project = 'https://github.com/ragesoss/stray-signals'
page = html.replace('href="palette.js"', f'href="{project}/blob/v{version}/design/unison/palette.js"')
page = page.replace('<span class="eyebrow">One score, two marks</span>',
                    '<a href="../index.html#study=Light+%26+Ink">Try custom inks ↗</a>')
(out / 'index.html').write_text(html)
for name in ['marks.js', 'inks.js', 'palette.js', 'print.js']:
    (out / name).write_bytes((root / name).read_bytes())

subprocess.run(['node', '--input-type=module', '-e', """
import {writeFileSync} from 'node:fs'
import {svg} from './marks.js'
import {pdf} from './print.js'
const names = {pair:'mode-collapse-stray-signals', m:'mode-collapse', s:'stray-signals'}
for(const style of ['triad','complement','quarter']){
  const options={model:'both',voices:true,style}
  const base='../../dist/unison-three/'+names.pair+'-'+style
  writeFileSync(base+'.pdf',pdf(options))
  writeFileSync(base+'.svg',svg(options))
}
for (const [which,name] of Object.entries(names)) {
  writeFileSync('../../dist/unison-three/'+name+'-cmyk.pdf',pdf({which,voices:true}))
  for (const model of ['rgb','cmyk']) for (const small of [true,false]) {
    writeFileSync('../../dist/unison-three/'+name+'-'+model+(small?'-small':'')+'.svg',svg({which,small,model,voices:true}))
  }
}
"""], check=True, cwd=root)
# The browser kit, linked site and print archive all use fixed ZIP metadata.
archive = runpy.run_path(str(repo / 'release/build.py'))['archive']
files = {'index.html': html, 'LICENSE': (repo / 'LICENSE').read_bytes(),
         'package.json': '{"type":"module","private":true}\n'}
for name in ['inks.js', 'marks.js', 'palette.js', 'print.js', 'input.js', 'logo.js',
             'README.md', 'marks.test.js']:
    files[name] = (root / name).read_bytes()
for name in ['mode-collapse', 'stray-signals', 'mode-collapse-stray-signals']:
    for suffix in ['rgb.svg', 'rgb-small.svg', 'cmyk.svg', 'cmyk-small.svg', 'cmyk.pdf']:
        path = out / f'{name}-{suffix}'
        files[path.name] = path.read_bytes()
for style in ['triad', 'complement', 'quarter']:
    for ext in ['pdf', 'svg']:
        path = out / f'mode-collapse-stray-signals-{style}.{ext}'
        files[path.name] = path.read_bytes()
kit = archive(files)
(out / 'unison.zip').write_bytes(kit)
(out.parent / 'light-and-ink.zip').write_bytes(kit)
