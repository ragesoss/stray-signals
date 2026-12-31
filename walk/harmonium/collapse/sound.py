"""Render the room's actual controls and notes with the Mode Collapse orchestra."""
from pathlib import Path
import sys
import json
import subprocess

import numpy as np

mc, take, dest = map(Path, sys.argv[1:])
sys.path.insert(0, str(mc.resolve() / "tools"))
import hear


def extract(data, start, duration, path):
    # Let the samples and reverb settle before the excerpt. Carry in each
    # control at its most recent value, including the current pad generation.
    begin = start - 8
    end = start + duration
    controls, updates = {}, []
    for time, name, value in data["sets"]:
        if time <= begin:
            controls[name] = value
        elif time < end:
            updates.append((time - begin, name, value))
    notes = [[t - begin, *args] for t, *args in data["notes"] if begin <= t < end]
    sets = [(0, name, value) for name, value in controls.items()] + updates
    audio = hear.render({"notes": notes, "sets": sets}, duration + 8)[8 * hear.RATE:]
    assert len(audio) == duration * hear.RATE and np.isfinite(audio).all()
    f = np.linspace(0, 1, int(hear.RATE * 0.12))[:, None]
    audio[:len(f)] *= f
    audio[-len(f):] *= f[::-1]
    peak, rms = np.abs(audio).max(), np.sqrt((audio ** 2).mean())
    if rms < 0.0001:
        raise ValueError(f"Silent clip {path}")
    audio *= min(0.88 / peak, 0.115 / rms)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(hear.RATE),
                    "-ac", "2", "-i", "-", "-b:a", "160k", str(path)],
                   input=audio.astype("<f4").tobytes(), check=True)
    print(path.name, round(peak, 3), round(rms, 4), flush=True)


data = json.loads(take.read_text())
dest.mkdir(parents=True, exist_ok=True)
for stage in data["stages"]:
    if not data["release"] and stage["edit"] <= 40:
        continue
    name = f"{take.stem}-{stage['edit']}"
    extract(data, stage["start"], 120 if stage["edit"] == 320 else 24, dest / (name + ".mp3"))
