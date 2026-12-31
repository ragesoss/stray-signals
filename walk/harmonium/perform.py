"""Read one local Mode Collapse performance as conductor events. No audio output."""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(sys.argv[1]).resolve()))
from ambient import samples
from ambient.engine import Engine
from ambient.room import Room


def take(preset, seed):
    samples.LOADED.update(samples.SAMPLES)
    room = Room(Engine())
    room.rng.seed(seed)
    room.conductor.break_seed = seed
    room.preset(preset)
    room.change({"evolve": {"mix": "full", "size": 0.5}})
    room.play()
    events = []
    edits = 0
    for tick in range(540 * 20):
        t = tick / 20
        room.engine.clock(t)
        if t >= 60 + edits * 12 and room.conductor.step == 0:
            room.edit_melody()
            edits += 1
        room.tick()
        room.engine.take()
        if room.error or room.conductor.error:
            raise RuntimeError(room.error or room.conductor.error)
        events.extend(room.conductor.events)
        room.conductor.events.clear()
    return events


if __name__ == "__main__":
    json.dump(take(sys.argv[2], int(sys.argv[3])), sys.stdout, separators=(",", ":"))
