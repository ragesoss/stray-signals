"""Build the Mode Collapse kit from local, reviewed files only."""
import hashlib
import io
import json
from pathlib import Path
import subprocess
import tempfile
import zipfile


def digest(data):
    return hashlib.sha256(data).hexdigest()


def archive(files):
    # Fixed metadata and order keep paths and local timestamps out of releases.
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, 'w') as output:
        for name, contents in sorted(files.items()):
            entry = zipfile.ZipInfo(name)
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            output.writestr(entry, contents, compress_type=zipfile.ZIP_DEFLATED)
    return buffer.getvalue()


def bundle(files, notice):
    # Check what esbuild actually traversed, including transitively imported code.
    with tempfile.TemporaryDirectory() as temp:
        meta = Path(temp, 'meta.json')
        banner = '/*!\n' + notice.rstrip() + '\n*/'
        subprocess.run([
            'node_modules/.bin/esbuild', 'stray-signals=release/index.js',
            'stray-signals-worker=stray-signals-worker.js', '--bundle',
            '--target=es2022', '--charset=utf8', '--format=esm', '--log-level=warning',
            f'--outdir={temp}', f'--banner:js={banner}', f'--metafile={meta}',
        ], check=True)
        build = json.loads(meta.read_text())
        diff = set(build['inputs']) ^ (files | {'package.json'})
        if diff or any(item['imports'] for item in build['outputs'].values()):
            raise ValueError(f'Unexpected dependencies or missing source files: {sorted(diff)}')
        return {'web/' + p.name: p.read_bytes() for p in Path(temp).glob('*.js')}


def collect(selection, version):
    host = selection['host']
    code = set(selection['shared'])
    sources = {'package.json', 'package-lock.json', 'release/build.py', 'release/test.js',
               'release/selection.json', 'release/README.md', 'release/GPL-3.0.txt', host['patch']}
    sources.update([host['upgrade'], 'overtone.test.js'])
    notices = {}
    checksums = {}

    def terms(record):
        if record is None:
            raise ValueError('Missing licence for release input')
        file = record['notice']
        sources.add(file)
        notices[file] = Path(file).read_text().rstrip()
        return record['license']

    default = selection['projectLicense']
    notes = [f'Stray Signals {version}', f'Original project code · {terms(default)}',
             f"Host patch · Mode Collapse ({host['license']})", host['source'], host['changes']]
    for name, study in selection['studies'].items():
        code.update(study['files'])
        license_id = terms(study.get('newCodeLicense', default))
        notes.extend(['', f"{name} · {study['artist']}", f'Stray Signals code · {license_id}'])
        if study['kind'] == 'original':
            continue
        original = study['upstream']
        sums = original['checksums']
        expected = {name: value for value, name in
                    (line.split() for line in Path(sums).read_text().splitlines())}
        for file in [*original['references'], original['notice']]:
            path = Path(file)
            relative = str(path.relative_to(Path(sums).parent))
            if digest(path.read_bytes()) != expected[relative]:
                raise ValueError(f'Upstream file changed: {file}')
            checksums.setdefault(sums, set()).add(f'{expected[relative]}  {relative}\n')
            sources.add(file)
        notes.extend([f'Upstream · {terms(original)}', original['source'],
                      f"Adaptation · {study['adapter']}", study['changes']])

    source = {file: Path(file).read_bytes() for file in sources | code}
    for file, lines in checksums.items():
        source[file] = ''.join(sorted(lines)).encode()
    for file, text in notices.items():
        notes.extend(['', file, text])
    return code, source, '\n'.join(notes) + '\n'


def main():
    for test in ['release/test.js', 'overtone.test.js']:
        subprocess.run(['node', test], check=True)
    version = json.loads(Path('package.json').read_text())['version']
    selection = json.loads(Path('release/selection.json').read_text())
    code, source, notice = collect(selection, version)
    files = bundle(code, notice)
    files['licences/stray-signals.txt'] = notice.encode()
    files['licences/stray-signals-source.zip'] = archive(source)
    files['mode-collapse.patch'] = source[selection['host']['patch']]
    files['upgrade-rc.1.patch'] = source[selection['host']['upgrade']]
    files['LICENSE'] = source['LICENSE']
    files['GPL-3.0.txt'] = source['release/GPL-3.0.txt']
    files['README.md'] = source['release/README.md']
    manifest = dict(version=version, **selection)
    files['manifest.json'] = (json.dumps(manifest, ensure_ascii=False, indent=2) + '\n').encode()
    files['SHA256SUMS'] = ''.join(f'{digest(files[k])}  {k}\n' for k in sorted(files)).encode()
    output = Path('dist', f'stray-signals-{version}.zip')
    output.parent.mkdir(exist_ok=True)
    output.write_bytes(archive(files))
    checksum = f'{digest(output.read_bytes())}  {output.name}'
    output.with_suffix('.zip.sha256').write_text(checksum + '\n')
    print(f'{output} · {output.stat().st_size:,} bytes\n{checksum}')


if __name__ == '__main__':
    main()
