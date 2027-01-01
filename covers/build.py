"""Build the optional Unravel archive from pinned evaluation assets only."""
import json
from pathlib import Path
import runpy
import sys

ROOT = Path(__file__).resolve().parents[1]
HERE = ROOT / 'covers'
release = runpy.run_path(str(ROOT / 'release/build.py'))
digest = release['digest']
MODULES = ('study', 'mode-collapse', 'listen', 'worker', 'engine', 'bends', 'opening')
CALIBRATION = ('version', 'seeds', 'center', 'scale', 'width', 'contour',
               'profile', 'references', 'vectors')


def inputs(folder):
    # The local replay also contains written lines, performances and audio.
    # The add-on needs only the identities of the seeds and the fixed map.
    data = json.loads((folder / 'openings.json').read_bytes())
    bank = {key: data[key] for key in CALIBRATION}
    assets = {'openings.json': json.dumps(bank, separators=(',', ':'), allow_nan=False).encode()}
    for name in ('field.onnx', 'ink.onnx', 'brushes.bin', 'kernels.json',
                 'runtime/nvidia-license.txt', 'runtime/LICENSE', 'runtime/ThirdPartyNotices.txt',
                 'runtime/ort.wasm.min.mjs', 'runtime/ort-wasm-simd-threaded.mjs',
                 'runtime/ort-wasm-simd-threaded.wasm'):
        assets[name] = (folder / name).read_bytes()
    return assets


def sums(files):
    return ''.join(f'{digest(files[name])}  {name}\n' for name in sorted(files)).encode()


def main(folder):
    files = inputs(folder)
    if sums(files) != (HERE / 'inputs.sha256').read_bytes():
        raise ValueError('Unreviewed model, calibration, runtime or licence inputs')
    for name in MODULES:
        files[name + '.js'] = (HERE / (name + '.js')).read_bytes()
    if files['listen.js'].count(b"'../melody.js'") != 1:
        raise ValueError('Unexpected melody import')
    files['listen.js'] = files['listen.js'].replace(b"'../melody.js'", b"'./melody.js'")
    files['melody.js'] = (ROOT / 'melody.js').read_bytes()
    files['LICENSE'] = (ROOT / 'LICENSE').read_bytes()
    files['README.md'] = (HERE / 'README.md').read_bytes()
    files['SHA256SUMS'] = sums(files)
    version = json.loads((ROOT / 'package.json').read_text())['version']
    path = ROOT / 'dist' / f'stray-signals-unravel-{version}.zip'
    path.parent.mkdir(exist_ok=True)
    contents = release['archive']({'unravel/' + name: data for name, data in files.items()})
    path.write_bytes(contents)
    checksum = f'{digest(contents)}  {path.name}'
    path.with_suffix('.zip.sha256').write_text(checksum + '\n')
    print(f'{len(contents):,} bytes\n{checksum}')


if __name__ == '__main__':
    main(Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / 'dist/covers')
