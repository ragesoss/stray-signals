"""Build the standalone player or the linked Pages site, independently of the kit."""
import base64
from html.parser import HTMLParser
import json
from pathlib import Path
import posixpath
import runpy
import subprocess
import sys
import tempfile
from urllib.parse import urlsplit


def player(release, site):
    version = json.loads(Path('package.json').read_text())['version']
    selection = json.loads(Path('release/selection.json').read_text())
    code, sources, notices = release['collect'](selection, version)
    worker = release['bundle'](code, notices)['web/stray-signals-worker.js'].decode()
    photos = {Path(name).name: base64.b64encode(sources[name]).decode('ascii')
              for name in selection['studies']['Autumn leaves composite']['assets']}
    prints = {path.name: 'data:image/webp;base64,' + base64.b64encode(path.read_bytes()).decode('ascii')
              for path in sorted(Path('audio-prints').glob('*.webp'))}
    expected = {name.lower().replace('&', 'and').replace(' ', '-') + '.webp' for name in selection['studies']}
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
    studio = 'unison/index.html' if site else 'https://ragesoss.github.io/stray-signals/unison/'
    html = html.replace('href="design/unison/index.html"', f'href="{studio}"')
    if not site:
        start = html.index('<nav id="melodies"')
        html = html[:start] + html[html.index('</nav>', start) + len('</nav>'):]
    css = Path('audio.css').read_text()
    script = '<script type="module" src="audio-player.js"></script>'
    link = '<link rel="stylesheet" href="audio.css">'
    if script not in html or link not in html or '</script' in js.lower():
        raise ValueError('Cannot inline the audio player')
    html = html.replace(link, '<style>\n' + css + '\n</style>')
    return html.replace(script, '<script type="module">\n' + js + '\n</script>')


class LocalLinks(HTMLParser):
    """Keep links usable from both a Pages subdirectory and an unpacked ZIP."""
    def __init__(self, name, files):
        super().__init__()
        self.name = name
        self.files = files

    def handle_starttag(self, tag, attrs):
        for key, value in attrs:
            if key not in ('href', 'src') or not value:
                continue
            url = urlsplit(value)
            if url.scheme or not url.path:
                continue
            path = posixpath.normpath(posixpath.join(posixpath.dirname(self.name), url.path))
            if path not in self.files:
                raise ValueError(f'{self.name} links to missing file {value}')


def main(site):
    release = runpy.run_path('release/build.py')
    if site:
        walk = runpy.run_path('walk/build.py')
        studio = runpy.run_path('design/unison/build.py')
        files = {
            'unison/index.html': studio['page'],
            '.nojekyll': '',
            'index.html': player(release, True),
            'walk/index.html': walk['build'](),
            'walk/gallery/index.html': walk['build_gallery'](site=True),
        }
        root = Path('dist/site')
        archive = Path('dist/site.zip')
    else:
        files = {'audio-player.html': player(release, False)}
        root = Path('dist')
        archive = root / 'audio-player.zip'
    for name, contents in files.items():
        LocalLinks(name, files).feed(contents)
        dest = root / name
        dest.parent.mkdir(exist_ok=True, parents=True)
        dest.write_text(contents)
        print(f'{dest} · {dest.stat().st_size:,} bytes')
    archive.write_bytes(release['archive'](files))


if __name__ == '__main__':
    main('--site' in sys.argv)
