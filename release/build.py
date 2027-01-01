"""Build the browser library from local, reviewed files only."""
import base64
import hashlib
import io
import json
from pathlib import Path
import runpy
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
            '--define:import.meta.sourceRoot="./source/"',
            '--define:import.meta.photoRoot="./autumn-leaves/"',
            '--target=es2022', '--charset=utf8', '--format=esm', '--log-level=warning',
            f'--outdir={temp}', f'--banner:js={banner}', f'--metafile={meta}',
        ], check=True)
        build = json.loads(meta.read_text())
        diff = set(build['inputs']) ^ (files | {'package.json'})
        if diff or any(item['imports'] for item in build['outputs'].values()):
            raise ValueError(f'Unexpected dependencies or missing source files: {sorted(diff)}')
        return {'web/' + p.name: p.read_bytes() for p in Path(temp).glob('*.js')}


def logo_module(selection, source, version):
    """A host using just the marks needs no gallery, worker or sound input."""
    notice = f'Stray Signals {version} · Light & Ink\n\n' + source['LICENSE'].decode().rstrip()
    with tempfile.TemporaryDirectory() as temp:
        meta = Path(temp, 'meta.json')
        output = Path(temp, 'logo.js')
        subprocess.run([
            'node_modules/.bin/esbuild', 'design/unison/logo.js', '--bundle',
            '--charset=utf8', '--format=esm', '--target=es2022', '--log-level=warning',
            '--banner:js=/*!\n' + notice + '\n*/', f'--metafile={meta}', f'--outfile={output}',
        ], check=True)
        if set(json.loads(meta.read_text())['inputs']) != set(selection['studies']['Light & Ink']['files']):
            raise ValueError('Unexpected dependencies in the standalone logo')
        return output.read_bytes()


def audio_adapter(source, version):
    """Keep sound input separate, so hosts that send their own notes never load it."""
    names = 'analyseAudio, analyseMicrophone'
    notice = f'Stray Signals {version} · Sound input\n\n' + source['LICENSE'].decode().rstrip()
    with tempfile.TemporaryDirectory() as temp:
        meta = Path(temp, 'meta.json')
        output = Path(temp, 'audio.js')
        subprocess.run([
            'node_modules/.bin/esbuild', '--bundle', '--charset=utf8', '--format=esm',
            '--target=es2022', '--log-level=warning', '--banner:js=/*!\n' + notice + '\n*/',
            f'--metafile={meta}', f'--outfile={output}',
        ], input=f"export {{ {names} }} from './stray-signals-audio.js'".encode(), check=True)
        if set(json.loads(meta.read_text())['inputs']) != {'<stdin>', 'stray-signals-audio.js'}:
            raise ValueError('Unexpected module in the audio adapter')
        return output.read_bytes()


def licium_demo(source):
    """Keep the study room's pitch and strum controls in the one-page demo."""
    template = source['licium.html'].decode()
    entry = "import { playThreads } from './studies/waves.js'"
    if template.count(entry) != 1:
        raise ValueError('Missing Licium controls')
    with tempfile.TemporaryDirectory() as temp:
        meta = Path(temp, 'meta.json')
        subprocess.run([
            'node_modules/.bin/esbuild', 'studies/waves.js', '--bundle', '--charset=utf8',
            '--format=iife', '--global-name=ThreadControls', '--target=es2022',
            f'--metafile={meta}', f'--outfile={temp}/controls.js', '--log-level=warning',
        ], check=True)
        if set(json.loads(meta.read_text())['inputs']) != {'studies/waves.js', 'studies/licium/index.js'}:
            raise ValueError('Unexpected module in Licium controls')
        controls = Path(temp, 'controls.js').read_text()
    if '</script' in controls.lower():
        raise ValueError('Cannot inline Licium controls')
    template = template.replace(entry, controls + '\nconst { playThreads } = ThreadControls')
    return template.replace('./studies/?study=', '../study-room.html?study=').encode()


def offline_preview(files, version, name, link_text, source):
    """Embed the browser kit and worker so each demo also runs on its own."""
    template = files['web/' + name].decode()
    module = files['web/stray-signals.js'].decode()
    worker = files['web/stray-signals-worker.js'].decode()
    address = 'new URL("./stray-signals-worker.js", import.meta.url)'
    entry = "import { mountStudy } from './stray-signals.js'"
    if module.count(address) != 1 or template.count(entry) != 1 or template.count(link_text) != 1:
        raise ValueError(f'Missing preview entry point in {name}')
    blob = 'URL.createObjectURL(new Blob([' + json.dumps(worker) + '], {type:"text/javascript"}))'
    module = module.replace(address, blob)
    if '</script' in module.lower() or template.count('</script>') != 1:
        raise ValueError(f'Cannot inline {name}')
    # Scope the demo separately from the module's own top-level declarations.
    template = template.replace('</script>', '}\n</script>').replace(entry, module + '\n{')
    if source is None:
        payload = base64.b64encode(files['licences/stray-signals-source.zip']).decode()
        link = (f'<a href="data:application/zip;base64,{payload}" '
                'download="stray-signals-source.zip">Download source</a>')
    elif '-' in version:
        # A prerelease can circulate as a single HTML file before there is a tag.
        payload = base64.b64encode(files['web/source/' + source]).decode()
        link = (f'<a href="data:text/plain;base64,{payload}" '
                f'download="{Path(source).name}">Download the code</a>')
    else:
        address = f'https://github.com/ragesoss/stray-signals/blob/v{version}/{source}'
        link = f'<a href="{address}">Read the code ↗</a>'
    return template.replace(link_text, link).encode()


def renderer_check(source, code, version, study):
    """Compare both collection painters from disk, without a server or workers."""
    html = source[f'docs/{study}-check.html'].decode()
    css = source['docs/renderer-check.css'].decode()
    html = html.replace('<link rel="stylesheet" href="renderer-check.css">', f'<style>{css}</style>')
    before, script = html.split('<script type="module">')
    script, after = script.split('</script>')
    with tempfile.TemporaryDirectory() as temp:
        meta = Path(temp, 'meta.json')
        output = Path(temp, 'check.js')
        subprocess.run([
            '../node_modules/.bin/esbuild', '--bundle', '--charset=utf8',
            '--format=esm', '--target=es2022', '--log-level=warning',
            f'--metafile={meta}', f'--outfile={output}',
        ], cwd='docs', input=script.encode(), check=True)
        graph = json.loads(meta.read_text())
        allowed = {'<stdin>', 'renderer-check.js', *('../' + path for path in code)}
        if set(graph['inputs']) - allowed or any(row['imports'] for row in graph['outputs'].values()):
            raise ValueError('Unexpected renderer comparison dependency')
        js = output.read_text()
    folder = 'studies' if study == 'kaleidoblot' else 'upstream'
    notice = source[f'{folder}/{study}/LICENSE'].decode() + '\n' + source['LICENSE'].decode()
    if '</script' in js.lower():
        raise ValueError('Cannot inline the renderer comparison')
    if study == 'entropy' and '-' in version:
        before = before.replace('../entropy.html?renderer=webgl2', './entropy.html')
    elif study == 'entropy':
        url = f'https://github.com/ragesoss/stray-signals/releases/download/v{version}/entropy.html'
        before = before.replace('../entropy.html?renderer=webgl2', url).replace(
            'Play the WebGL 2 study ↗', 'Download the player ↗')
    else:
        name = study.title()
        before = before.replace(f'../example.html?study={name}&blend&renderer=webgl2',
                                f'https://ediblemonad.dev/creative-coding/{study}').replace(
            'Play the WebGL 2 study ↗', 'Visit the original collection ↗')
    return (before + '<script type="module">\n/*!\n' + notice + '\n*/\n' + js +
            '</script>' + after).encode()


def swirl_preview(source):
    """One file that can be opened directly from disk for the artist's review."""
    template = source['release/swirl-preview.html']
    notice = b'/*!\n' + source['upstream/swirl/LICENSE'] + b'\n' + source['LICENSE'] + b'\n*/\n'
    with tempfile.TemporaryDirectory() as temp:
        meta = Path(temp, 'meta.json')
        subprocess.run([
            'node_modules/.bin/esbuild', '--bundle', '--charset=utf8',
            '--format=iife', '--global-name=SwirlStudy', '--target=es2022',
            f'--metafile={meta}', f'--outfile={temp}/art.js', '--log-level=warning',
        ], input=b"export {study} from './art.js'; export {showCode} from './code-links.js'", check=True)
        if set(json.loads(meta.read_text())['inputs']) != {
                '<stdin>', 'art.js', 'timing.js', 'swirl.js', 'code-links.js'}:
            raise ValueError('Unexpected module in Swirl preview')
        script = notice + Path(temp, 'art.js').read_bytes()
    # Use the public catalogue at build time. Never embed build-machine URLs.
    group = subprocess.check_output(['node', '--input-type=module', '-e', """
        import { collectionInfo } from './stray-signals.js'
        const group = collectionInfo('Swirl')
        process.stdout.write(JSON.stringify(group, (key, value) =>
          key === 'href' && value.startsWith('file:') ? undefined : value))
    """])
    if b'file://' in group:
        raise ValueError('Unexpected local link in Swirl preview')
    script += b'\nconst swirlGroup = ' + group + b';\n'
    script += b'const adapterText = ' + json.dumps(source['art.js'].decode()).encode() + b';\n'
    if b'</script' in script.lower() or template.count(b'/* SWIRL_BUNDLE */') != 1:
        raise ValueError('Cannot inline Swirl preview')
    return template.replace(b'/* SWIRL_BUNDLE */', script)


def collect(selection, version):
    code = set(selection['shared'])
    sources = {'package.json', 'package-lock.json', 'release/build.py', *TESTS,
               'design/unison/print.js', 'release/stray-signals-logo.d.ts',
               'release/selection.json', 'release/README.md', 'release/credits.py', 'example.html', 'code-links.js',
               'docs/flow-check.html', 'docs/kaleidoblot-check.html', 'docs/renderer-check.js', 'docs/renderer-check.css',
               'docs/phrase.html', 'docs/entropy-check.html', 'voices.js', 'harmonium.html', 'licium.html', 'entropy.html',
               'release/stray-signals.d.ts', 'release/stray-signals-audio.d.ts', 'stray-signals-audio.js', 'release/swirl.py', 'upstream/swirl/README.md',
               'upstream/entropy/README.md', 'upstream/flow/README.md',
               'upstream/reflections/README.md', 'release/swirl-preview.html'}
    if Path('swirl.js').read_text() != runpy.run_path('release/swirl.py')['module']():
        raise ValueError('Swirl module differs from its sources. Run python3 release/swirl.py')
    if Path('soundings/island.js').read_text() != runpy.run_path('soundings/generate.py')['module']():
        raise ValueError('Island generator differs from its sources. Run python3 soundings/generate.py')
    sources.update(['upstream/shan-shui/README.md', 'upstream/palettes/README.md',
                    'redsky/river.test.js', 'redsky/mount.test.js'])
    sources.update(['upstream/ruby-trader/README.md', 'soundings.html', 'soundings/test.js'])
    sources.update('studies/' + path for path in (
        'README.md', 'atlas.js', 'build.py', 'catalogue.js', 'index.html', 'index.js',
        'room.js', 'score.js', 'style.css', 'test.js', 'waves.js', 'keys.js', 'worker.js',
    ))
    sources.update(str(p) for p in Path('studies').rglob('*.test.js'))
    sources.update(str(p) for p in Path('studies').glob('*/README.md'))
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
    notes = [f'Stray Signals {version}', f'Original project code · {terms(default)}']
    for name, study in selection['studies'].items():
        code.update(study['files'])
        sources.update(study.get('generators', []))
        license_id = terms(study.get('newCodeLicense', default))
        byline = study['artist']
        if 'collection' in study:
            byline += ' · ' + study['collection']
        notes.extend(['', f'{name} · {byline}', f'Stray Signals code · {license_id}'])
        if study['kind'] == 'original':
            continue
        if study['kind'] == 'interpretation':
            notes.extend([study['inspiration'], study['changes']])
            continue
        original = study['upstream']
        sums = original['checksums']
        expected = {name: value for value, name in
                    (line.split() for line in Path(sums).read_text().splitlines())}
        dependencies = original.get('dependencies', [])
        for file in [*original['references'], *original.get('data', []), *study['assets'],
                     original['notice'],
                     *(dep['notice'] for dep in dependencies)]:
            path = Path(file)
            relative = str(path.relative_to(Path(sums).parent))
            if digest(path.read_bytes()) != expected[relative]:
                raise ValueError(f'Upstream file changed: {file}')
            checksums.setdefault(sums, set()).add(f'{expected[relative]}  {relative}\n')
            sources.add(file)
        upstream_terms = terms(original)
        if not upstream_terms:
            raise ValueError(f'Missing upstream licence record for {name}')
        notes.extend([f'Upstream · {upstream_terms}', original['source'],
                      f"Adaptation · {study['adapter']}", study['changes']])
        for dep in dependencies:
            notes.append(f"Dependencies · {terms(dep)} · {dep['notice']}")
            if 'source' in dep:
                notes.extend([dep['artist'], dep['source']])

    source = {file: Path(file).read_bytes() for file in sources | code}
    # Keep the source archive runnable on its own, without the gallery or preview servers.
    package = json.loads(source['package.json'])
    package['scripts'] = {
        'start': package['scripts']['start'],
        'test': 'node release/test.js',
        'release': 'python3 release/build.py',
    }
    source['package.json'] = (json.dumps(package, indent=2) + '\n').encode()
    for file, lines in checksums.items():
        source[file] = ''.join(sorted(lines)).encode()
    for file, text in notices.items():
        notes.extend(['', file, text])
    return code, source, '\n'.join(notes) + '\n'


TESTS = ['release/test.js', 'design/unison/marks.test.js', 'design/unison/logo.test.js', 'audio.test.js', 'chamber.test.js', 'overtone.test.js', 'studies.test.js', 'harmonium.test.js', 'entropy.test.js', 'flow.test.js', 'reflections.test.js', 'swirl.test.js', 'placards.test.js']


def main():
    subprocess.run(['python3', 'release/credits.py', '--check'], check=True)
    subprocess.run(['node', 'release/test.js'], check=True)
    version = json.loads(Path('package.json').read_text())['version']
    selection = json.loads(Path('release/selection.json').read_text())
    code, source, notice = collect(selection, version)
    files = bundle(code, notice)
    adapters = runpy.run_path('release/credits.py')['adapters']
    for study in selection['studies'].values():
        for asset in study['assets']:
            files['web/autumn-leaves/' + Path(asset).name] = source[asset]
        for module in [*adapters(study), *study.get('generated', [])]:
            files['web/source/' + module] = source[module]
    files['licences/stray-signals.txt'] = notice.encode()
    files['licences/stray-signals-source.zip'] = archive(source)
    files['web/stray-signals.d.ts'] = source['release/stray-signals.d.ts']
    files['web/stray-signals-logo.js'] = logo_module(selection, source, version)
    files['web/stray-signals-logo.d.ts'] = source['release/stray-signals-logo.d.ts']
    files['web/stray-signals-audio.js'] = audio_adapter(source, version)
    files['web/stray-signals-audio.d.ts'] = source['release/stray-signals-audio.d.ts']
    files['web/harmonium.html'] = source['harmonium.html']
    files['web/soundings.html'] = source['soundings.html'].replace(
        b'./soundings/print.js', b'./source/soundings/print.js')
    files['soundings.html'] = offline_preview(
        files, version, 'soundings.html',
        '<a href="./source/soundings/print.js">Read the print code ↗</a> · '
        '<a href="./example.html?study=Soundings">Play the parts ↗</a>', None)
    files['web/entropy.html'] = source['entropy.html']
    files['web/licium.html'] = licium_demo(source)
    files['web/example.html'] = source['example.html']
    files['web/docs/phrase.html'] = source['docs/phrase.html']
    files['web/code-links.js'] = source['code-links.js']
    files['harmonium.html'] = offline_preview(
        files, version, 'harmonium.html',
        '<a href="./example.html?study=Harmonium">Play the parts ↗</a>', 'harmonium.js')
    files['entropy.html'] = offline_preview(
        files, version, 'entropy.html',
        '<a href="./example.html?study=Entropy&blend">Mix two prints ↗</a>', 'entropy.js')
    files['licium.html'] = offline_preview(
        files, version, 'licium.html',
        '<a href="../study-room.html?study=Licium+Waves&compare=Licium">Compare with Licium ↗</a>',
        'studies/licium/index.js')
    for study in ('entropy', 'flow', 'kaleidoblot'):
        files[f'{study}-check.html'] = renderer_check(source, code, version, study)
    files['swirl-preview.html'] = swirl_preview(source)
    subprocess.run(['python3', 'studies/build.py'], check=True)
    # The room has its own entry points. Keep its complete build inputs in the
    # release source archive even when an import is only used by its controls.
    with zipfile.ZipFile('dist/study-room.zip') as room:
        inputs = {name.removeprefix('source/') for name in room.namelist()
                  if name.startswith('source/')}
        if missing := inputs - source.keys():
            raise ValueError(f'Missing study room sources: {sorted(missing)}')
        files['study-room.html'] = room.read('study-room.html')
    # The focused programme uses the same offline worker, sources and notices.
    if files['study-room.html'].count(b'<body>') != 1:
        raise ValueError('Missing study room body')
    files['gart.html'] = Path('dist/gart.html').read_bytes()
    files['autumn-leaves.html'] = files['study-room.html'].replace(
        b'<body>', b'<body data-study="Autumn leaves composite" data-pattern="Surfacing">')
    files['LICENSE'] = source['LICENSE']
    files['README.md'] = source['release/README.md']
    manifest = dict(version=version, **selection)
    files['manifest.json'] = (json.dumps(manifest, ensure_ascii=False, indent=2) + '\n').encode()
    files['SHA256SUMS'] = ''.join(f'{digest(files[k])}  {k}\n' for k in sorted(files)).encode()
    output = Path('dist', f'stray-signals-{version}.zip')
    output.parent.mkdir(exist_ok=True)
    output.write_bytes(archive(files))
    (output.parent / 'stray-signals-logo.js').write_bytes(files['web/stray-signals-logo.js'])
    for name in ('harmonium.html', 'licium.html', 'entropy.html', 'soundings.html', 'swirl-preview.html', 'autumn-leaves.html', 'entropy-check.html', 'flow-check.html', 'kaleidoblot-check.html'):
        (output.parent / name).write_bytes(files[name])
    checksum = f'{digest(output.read_bytes())}  {output.name}'
    output.with_suffix('.zip.sha256').write_text(checksum + '\n')
    print(f'{output} · {output.stat().st_size:,} bytes\n{checksum}')


if __name__ == '__main__':
    main()
