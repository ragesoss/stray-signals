"""Compare visual resemblances within a complete local Harmonium sheet."""
from pathlib import Path

import numpy as np
from PIL import Image


def measure(path):
    with Image.open(path) as image:
        pixels = np.asarray(image.convert("RGB").resize((128, 128)), dtype=float)
    # Ignore the paper. Give saturated colours more say than near neutrals.
    ink = pixels[pixels.mean(axis=2) > 46]
    r, g, b = ink.T
    hue = np.arctan2(np.sqrt(3) * (g - b), 2 * r - g - b)
    chroma = np.linalg.norm(ink - ink.mean(axis=1, keepdims=True), axis=1)
    palette = np.histogram(hue, bins=18, range=(-np.pi, np.pi), weights=chroma)[0]
    light = np.maximum(0, pixels.mean(axis=2) - 22)
    if not palette.sum() or not light.mean():
        raise ValueError(f"No coloured ink in {path}")
    blank = 1 - np.minimum(1, 1.9 * light / light.mean())
    return palette / palette.sum(), blank


def describe(prints):
    palettes, spaces = zip(*prints)
    paper = np.mean(spaces, axis=0)
    # Coarse spacing and direction of recurring gaps, regardless of position.
    spectrum = np.fft.fftshift(np.fft.fft2(paper - paper.mean()))
    return np.mean(palettes, axis=0), np.abs(spectrum[48:80, 48:80])


def matches(rows, axis):
    count = 0
    for key, features in rows.items():
        candidates = (k for k in rows if k[1 - axis] != key[1 - axis])
        nearest = min(candidates, key=lambda k: np.linalg.norm(features[axis] - rows[k][axis]))
        count += nearest[axis] == key[axis]
    return count


if __name__ == "__main__":
    full = Path("dist/harmonium/full")
    sheet = {}
    for tune in range(4):
        for genre in range(9):
            paths = sorted(full.glob(f"{tune}{genre}-*.webp"))
            if len(paths) != 7:
                raise SystemExit(f"Expected seven prints for row {tune}{genre} in {full}")
            sheet[tune, genre] = [measure(path) for path in paths]
    for length in (7, 3):
        rows = {key: describe(row[-length:]) for key, row in sheet.items()}
        print(f"Last {length} prints per row")
        print(f"  Same tune in a different genre by colour   {matches(rows, 0)}/{len(rows)}")
        print(f"  Same genre in a different tune by spacing  {matches(rows, 1)}/{len(rows)}")
