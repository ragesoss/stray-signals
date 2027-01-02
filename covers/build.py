"""Build the optional Unravel archive from the public Spindle release."""
import io
import json
from pathlib import Path
import runpy
import sys
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
HERE = ROOT / 'covers'
release = runpy.run_path(str(ROOT / 'release/build.py'))
digest = release['digest']
MODULES = ('study', 'mode-collapse', 'listen', 'worker', 'engine', 'bends', 'opening')
EDITION = 'spindle-v1-8000'
ZIP_SHA256 = 'a5797dac3c5f90c9cfc1a67d2624bd2590559a95cacd249c97a680f4aea5b53e'


def default_input():
    name = EDITION + '.zip'
    local = ROOT / 'dist' / name
    if local.exists():
        return local
    return ROOT.parent / 'stray-signals-collection/.runtime/unravel/release-8000/downloaded' / name


def inputs(source):
    # Only these reviewed members may enter the player. In particular, the
    # collection's cases, sample images and training checkpoint stay out.
    pins = (HERE / 'inputs.sha256').read_bytes()
    names = [line.split('  ')[1] for line in pins.decode().splitlines()]
    if source.is_file():
        raw = source.read_bytes()
        if digest(raw) != ZIP_SHA256:
            raise ValueError(f'Expected the published {EDITION}.zip')
        with ZipFile(io.BytesIO(raw)) as package:
            files = {name: package.read(EDITION + '/' + name) for name in names}
    else:
        folder = source / 'spindle' if (source / 'spindle').is_dir() else source
        if not folder.is_dir():
            raise FileNotFoundError(f'Supply {EDITION}.zip or its extracted folder. See covers/README.md')
        files = {name: (folder / name).read_bytes() for name in names}
    if sums(files) != pins:
        raise ValueError('Unreviewed Spindle model, calibration, runtime or licence inputs')
    for path in (HERE / 'spindle').iterdir():
        if path.is_file() and path.name in files and path.read_bytes() != files[path.name]:
            raise ValueError('Spindle source does not match release: ' + path.name)
    files['inputs.sha256'] = pins
    return {'spindle/' + name: contents for name, contents in files.items()}


def sums(files):
    return ''.join(f'{digest(files[name])}  {name}\n' for name in sorted(files)).encode()


def collect(source):
    files = inputs(source)
    for name in MODULES:
        files[name + '.js'] = (HERE / (name + '.js')).read_bytes()
    if files['listen.js'].count(b"'../melody.js'") != 1:
        raise ValueError('Unexpected melody import')
    files['listen.js'] = files['listen.js'].replace(b"'../melody.js'", b"'./melody.js'")
    files['melody.js'] = (ROOT / 'melody.js').read_bytes()
    files['LICENSE'] = (ROOT / 'LICENSE').read_bytes()
    files['README.md'] = (HERE / 'README.md').read_bytes()
    files['SHA256SUMS'] = sums(files)
    return files


def main(source):
    files = collect(source)
    version = json.loads((ROOT / 'package.json').read_text())['version']
    path = ROOT / 'dist' / f'stray-signals-unravel-{version}.zip'
    path.parent.mkdir(exist_ok=True)
    contents = release['archive']({'unravel/' + name: data for name, data in files.items()})
    path.write_bytes(contents)
    checksum = f'{digest(contents)}  {path.name}'
    path.with_suffix('.zip.sha256').write_text(checksum + '\n')
    print(f'{len(contents):,} bytes\n{checksum}')


if __name__ == '__main__':
    main(Path(sys.argv[1]) if len(sys.argv) > 1 else default_input())
