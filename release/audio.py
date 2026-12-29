"""Build the Pages and offline player as one HTML document, independently of the kit."""
import base64
import json
from pathlib import Path
import runpy
import subprocess
import tempfile
import zipfile


def main():
    version = json.loads(Path('package.json').read_text())['version']
    selection = json.loads(Path('release/selection.json').read_text())
    release = runpy.run_path('release/build.py')
    code, sources, notices = release['collect'](selection, version)
    worker = release['bundle'](code, notices)['web/stray-signals-worker.js'].decode()
    photos = {Path(name).name: base64.b64encode(sources[name]).decode('ascii')
              for name in selection['studies']['Autumn leaves composite']['assets']}
    prints = {path.name: 'data:image/webp;base64,' + base64.b64encode(path.read_bytes()).decode('ascii')
              for path in sorted(Path('audio-prints').glob('*.webp'))}
    expected = {name.lower().replace(' ', '-') + '.webp' for name in selection['studies']}
    if expected != prints.keys():
        raise ValueError(f'Gallery does not match the release: {sorted(expected ^ prints.keys())}')
    root = f'https://github.com/ragesoss/stray-signals/blob/v{version}/'
    with tempfile.TemporaryDirectory() as tmp:
        output = Path(tmp, 'player.js')
        meta = Path(tmp, 'graph.json')
        subprocess.run([
            'node_modules/.bin/esbuild', 'audio-player.js', '--bundle', '--format=esm',
            '--target=es2022', '--charset=utf8', '--define:import.meta.autumnPhotos=embeddedPhotos',
            '--define:import.meta.prints=embeddedPrints',
            '--define:import.meta.sourceRoot=' + json.dumps(root),
            f'--outfile={output}', f'--metafile={meta}', '--log-level=warning',
        ], check=True)
        graph = json.loads(meta.read_text())
        allowed = code | {'audio-player.js', 'stray-signals-audio.js', 'code-links.js'}
        if set(graph['inputs']) - allowed or any(v['imports'] for v in graph['outputs'].values()):
            raise ValueError('Unexpected player dependencies')
        module = output.read_text()
    address = 'new URL("./stray-signals-worker.js", import.meta.url)'
    if module.count(address) != 1:
        raise ValueError('Missing drawing worker')
    js = ('/*!\n' + notices.rstrip() + '\n*/\n'
          'const embeddedPhotos = ' + json.dumps(photos) + '\n'
          'const embeddedPrints = ' + json.dumps(prints) + '\n'
          'const drawingWorker = URL.createObjectURL(new Blob([' + json.dumps(worker) +
          '], { type: "text/javascript" }))\n' + module.replace(address, 'drawingWorker'))
    html = Path('audio.html').read_text()
    css = Path('audio.css').read_text()
    script = '<script type="module" src="audio-player.js"></script>'
    link = '<link rel="stylesheet" href="audio.css">'
    if script not in html or link not in html or '</script' in js.lower():
        raise ValueError('Cannot inline the audio player')
    html = html.replace(link, '<style>\n' + css + '\n</style>')
    html = html.replace(script, '<script type="module">\n' + js + '\n</script>')
    dest = Path('dist/audio-player.html')
    dest.parent.mkdir(exist_ok=True)
    dest.write_text(html)
    with zipfile.ZipFile(dest.with_suffix('.zip'), 'w') as archive:
        archive.writestr(zipfile.ZipInfo(dest.name), dest.read_bytes(), zipfile.ZIP_DEFLATED)
    print(f'{dest} · {dest.stat().st_size:,} bytes')


if __name__ == '__main__':
    main()
