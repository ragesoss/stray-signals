"""Standalone study room with editable source and notices."""
import base64
import io
import json
from pathlib import Path
import subprocess
import tempfile
import zipfile


def bundle(entry, temp, files):
    out = temp / entry
    meta = out.with_suffix('.json')
    subprocess.run([
        'node_modules/.bin/esbuild', f'studies/{entry}', '--bundle', '--target=es2022',
        '--charset=utf8', '--format=iife' if entry == 'worker.js' else '--format=esm',
        '--log-level=warning',
        '--define:import.meta.studyWorker=roomWorker',
        '--define:import.meta.autumnPhotos=roomPhotos',
        f'--outfile={out}', f'--metafile={meta}',
    ], check=True)
    graph = json.loads(meta.read_text())
    if any(result['imports'] for result in graph['outputs'].values()):
        raise ValueError('Unbundled dependencies')
    files.update(Path(name) for name in graph['inputs'])
    return out.read_text()


def main():
    source = Path('studies')
    files = {p for p in source.rglob('*') if p.is_file() and '__pycache__' not in p.parts}
    files.update([Path('LICENSE'), Path('package.json'), Path('package-lock.json')])
    with tempfile.TemporaryDirectory() as folder:
        room = bundle('room.js', Path(folder), files)
        worker = bundle('worker.js', Path(folder), files)
    notices = {}
    for p in sorted(files):
        if p.name.startswith(('LICENSE', 'NOTICE')):
            notices.setdefault(p.read_text().strip(), []).append(str(p))
    notice = '\n\n'.join(', '.join(paths) + '\n' + text for text, paths in notices.items())
    js = ('/*!\n' + notice + '\n*/\n'
          'const roomPhotos = __PHOTOGRAPHS__\n'
          'const roomWorker = URL.createObjectURL(new Blob([' + json.dumps(worker)
          + '],{type:"text/javascript"}))\n' + room)
    if '</script' in js.lower():
        raise ValueError('Unexpected script tag')
    html = (source / 'index.html').read_text()
    html = html.replace('<link rel="stylesheet" href="./style.css">',
                        '<style>\n' + (source / 'style.css').read_text() + '\n</style>')
    tag = '<script type="module" src="./room.js"></script>'
    if tag not in html:
        raise ValueError('Missing room entry point')
    html = html.replace(tag, '<script type="module">\n' + js + '\n</script>')
    output = Path('dist')
    output.mkdir(exist_ok=True)
    # The six Gȧrt prints need no photographic payload.
    gart = html.replace('<body>', '<body data-gart>').replace('__PHOTOGRAPHS__', '{}')
    (output / 'gart.html').write_text(gart)
    photos = {p.name: base64.b64encode(p.read_bytes()).decode('ascii')
              for p in sorted((source / 'autumn-leaves/photos').glob('*.webp'))}
    html = html.replace('__PHOTOGRAPHS__', json.dumps(photos))
    (output / 'study-room.html').write_text(html)
    contents = {'source/' + str(path): path.read_bytes() for path in files}
    # The trimmed checkout has no release harness or Mode Collapse host.
    package = json.loads(contents['source/package.json'])
    package['scripts'] = {
        'start': package['scripts']['start'],
        'build': 'python3 studies/build.py',
        'test': 'node studies/test.js',
    }
    contents['source/package.json'] = (json.dumps(package, indent=2) + '\n').encode()
    contents['study-room.html'] = html.encode()
    contents['NOTICES.txt'] = notice.encode()
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, 'w') as archive:
        for path, data in sorted(contents.items()):
            archive.writestr(zipfile.ZipInfo(path), data, compress_type=zipfile.ZIP_DEFLATED)
    (output / 'study-room.zip').write_bytes(buffer.getvalue())
    print(f'Built local study room with {len(files)} source files')


if __name__ == '__main__':
    main()
