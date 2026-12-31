"""Make an offline study from the local playback files, including their notices."""
import base64
import json
from pathlib import Path
import subprocess
import sys


def bundle(entry, *flags):
    kind = 'esm' if entry == 'player' else 'iife'
    return subprocess.check_output([
        'node_modules/.bin/esbuild', f'walk/{entry}.js', '--bundle', f'--format={kind}', '--log-override:empty-import-meta=silent',
        '--target=es2022', '--charset=utf8', *flags,
    ], text=True)


PROJECT = 'https://github.com/ragesoss/stray-signals'


def build_gallery(site=False):
    script = '<script type="module" src="gallery.js"></script>'
    html = Path('walk/gallery/index.html').read_text()
    code = bundle('gallery/gallery')
    notices = '\n'.join(Path(file).read_text() for file in ['LICENSE', 'upstream/entropy/LICENSE', 'upstream/flow/LICENSE', 'studies/kaleidoblot/LICENSE'])
    if script not in html or '</script' in code.lower():
        raise ValueError('Unexpected gallery HTML')
    if not site:
        html = ''.join(line for line in html.splitlines(True) if 'id="listen"' not in line)
    html = html.replace('../../audio.html', '../../index.html' if site else PROJECT)
    return html.replace(script, '<script>/*!\n' + notices + '\n*/\n' + code + '</script>')


def build(gallery=None):
    prints = {}
    for name in ['Kaleidoblot', 'Entropy', 'Flow', 'Harmonium']:
        data = Path('audio-prints', name.lower() + '.webp').read_bytes()
        prints[name] = 'data:image/webp;base64,' + base64.b64encode(data).decode()
    extended = Path('walk/mode.js').is_file()
    print('Performance:', 'Mode Collapse and Slipway' if extended else 'Slipway only')
    player = bundle('player', '--define:import.meta.prints=embeddedPrints',
                    '--define:import.meta.extended=' + json.dumps(extended))
    notices = ['LICENSE', 'upstream/entropy/LICENSE', 'upstream/flow/LICENSE',
               'studies/kaleidoblot/LICENSE']
    js = '/*!\n' + '\n'.join(Path(p).read_text() for p in notices) + '\n*/\n'
    if gallery is not None:
        source = json.dumps(gallery).replace('</', r'<\/')
        js += f'document.getElementById("gallery").href = URL.createObjectURL(new Blob([{source}], {{type:"text/html"}}))\n'
    js += 'const embeddedPrints = ' + json.dumps(prints) + '\n'
    for entry in ['paint', 'analyse']:
        address = f'new URL("./{entry}.js", import.meta.url)'
        if player.count(address) != 1:
            raise ValueError('Missing ' + address)
        source = json.dumps(bundle(entry))
        js += f'const {entry}URL = URL.createObjectURL(new Blob([{source}], {{type:"text/javascript"}}))\n'
        player = player.replace(address, entry + 'URL')
    js += player
    html = Path('walk/index.html').read_text()
    css = Path('walk/style.css').read_text()
    link = '<link rel="stylesheet" href="style.css">'
    script = '<script type="module" src="player.js"></script>'
    if link not in html or script not in html or '</script' in js.lower():
        raise ValueError('Unexpected HTML')
    html = html.replace('../audio.html', PROJECT if gallery is not None else '../index.html')
    html = html.replace(link, '<style>\n' + css + '</style>')
    return html.replace(script, '<script type="module">\n' + js + '\n</script>')


def write(name, html):
    dest = Path('dist', name)
    dest.parent.mkdir(exist_ok=True)
    dest.write_text(html)
    print(f'{dest} · {dest.stat().st_size:,} bytes')


if __name__ == '__main__':
    gallery = build_gallery()
    write('entropy-gallery.html', gallery)
    for name in ['Flow', 'Kaleidoblot']:
        write(f'{name.lower()}-gallery.html', gallery.replace('<header>', f'<body data-study="{name}">\n<header>', 1))
    if '--gallery' not in sys.argv:
        write('far-afield.html', build(gallery))
