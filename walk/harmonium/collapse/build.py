"""Rebuild the paired listening study from a local Mode Collapse checkout."""
import argparse
import json
import os
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory

SOURCE = Path(__file__).resolve().parent
DEST = Path("dist/harmonium-collapse")
TUNES = ("Mode Collapse", "Cognitive Surrender")
GENRES = ("dub", "tango", "math rock")


def run(*args):
    subprocess.run(args, check=True)


def check():
    rows = json.loads((DEST / "results.json").read_text())
    passages = prints = 0
    for key, data in rows.items():
        for stage in data["stages"]:
            if key.endswith("held") and stage["edit"] <= 40:
                continue
            prefix = f"{key}-{stage['edit']}"
            audio = DEST / "audio" / (prefix + ".mp3")
            seconds = subprocess.check_output(
                ["ffprobe", "-v", "error", "-show_entries", "format=duration",
                 "-of", "csv=p=0", audio], text=True)
            if abs(float(seconds) - stage["duration"]) > 0.1:
                raise ValueError(f"Wrong duration for {audio}")
            passages += 1
            for offset in range(0, stage["duration"], 6):
                for directory in ("prints", "thumb"):
                    image = DEST / directory / f"{prefix}-{offset}.webp"
                    if not image.stat().st_size:
                        raise ValueError(f"Empty image {image}")
                prints += 1
    if (passages, prints) != (72, 480):
        raise ValueError((passages, prints))
    print(f"Checked {passages} passages and {prints} prints with thumbnails")


def build(mc, cache):
    keys = {f"{i}{j}{path}": f"{tune}, {genre}"
            for i, tune in enumerate(TUNES) for j, genre in enumerate(GENRES)
            for path in ("free", "held")}

    def perform(key):
        run(sys.executable, "-B", SOURCE / "perform.py", mc, keys[key], key[2:], cache / (key + ".json"))

    def sound(key):
        run(sys.executable, "-B", SOURCE / "sound.py", mc, cache / (key + ".json"), DEST / "audio")

    def thumbnail(p):
        run("convert", p, "-resize", "400x400", "-quality", "86", DEST / "thumb" / p.name)

    (DEST / "thumb").mkdir(parents=True, exist_ok=True)
    os.environ["OPENBLAS_NUM_THREADS"] = "1"
    with ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(perform, keys))
        run(sys.executable, "-B", SOURCE / "results.py", cache, DEST)
        list(pool.map(sound, keys))
        run("node", SOURCE / "print.js", mc, cache, *keys)
        list(pool.map(thumbnail, (DEST / "prints").glob("*.webp")))
    for name in ("index.html", "style.css", "study.js"):
        shutil.copyfile(SOURCE / name, DEST / name)
    shutil.copyfile(mc / "recordings/FluidR3-LICENSE.txt", DEST / "FluidR3-LICENSE.txt")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mc", type=Path, nargs="?", default=Path("../ambient-synth"))
    parser.add_argument("--check", action="store_true", help="Check the existing build only")
    args = parser.parse_args()
    if not args.check:
        with TemporaryDirectory() as tmp:
            build(args.mc.resolve(), Path(tmp))
    check()
