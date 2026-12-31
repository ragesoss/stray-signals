"""Paired continuations of the seed-1 Harmonium sheet. No live audio."""
import json
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(sys.argv[1]).resolve()))
from ambient import alter, evolve, samples, variation
from ambient.engine import Engine
from ambient.room import Room
from ambient.state import Invalid

# Hold each checkpoint for listening. The first 40 edits have the original
# twelve-second spacing. Thereafter allow at most one edit per bar.
MARKS = (0, 40, 80, 120, 160, 240, 320)
DUE = [60 + i * 12 if i < 40 else
       564 + (i - 40) * 4 + 28 * sum(40 < m <= i for m in MARKS)
       for i in range(320)]
STARTS = [16, 534] + [DUE[m - 1] + 6 for m in MARKS[2:]]
SECONDS = STARTS[-1] + 135


def score(room):
    state = room.state
    return variation.scores(state, state["melody"]["line"] or variation.start(state))[0]


def chart(score):
    # Equal time weight for each half beat, even after a chord splits or joins.
    return [frozenset(c["pitches"]) for c in score["chords"]
            for _ in range(round(c["beats"] * 2))]


def measure(initial, current):
    same = alter.likeness(initial, current)
    changed = set(same["pitches"]["differ"]) | set(same["rhythm"]["differ"])
    n = same["pitches"]["of"]
    land = same["arrivals"]
    a, b = chart(initial), chart(current)
    assert len(a) == len(b) and len(a) == 2 * initial["beats"]
    return dict(notes=n, exact=n - len(changed), pitches=same["pitches"]["share"],
                rhythm=same["rhythm"]["share"], contour=same["contour"]["share"],
                landings=land["of"], retained=land["of"] - len(land["differ"]),
                chart=sum(x == y for x, y in zip(a, b)) / len(a))


def change_chart(room, rng):
    # Give the loop its own dice so harmony doesn't select the melody edits.
    state = {**room.state, "locks": [k for k in evolve.lockable() if k != "harmony.loop"]}
    for _ in range(32):
        try:
            new, _ = evolve.step(state, rng, 0.5)
        except Invalid:
            continue
        if new and new["melody"]["line"] == state["melody"]["line"]:
            room.change({"harmony": {"loop": new["harmony"]["loop"]}})
            return
    raise RuntimeError("No compatible chord edit")


def run(preset, release):
    samples.LOADED.update(samples.SAMPLES)
    room = Room(Engine())
    room.rng.seed(1)
    room.conductor.break_seed = 1
    room.preset(preset)
    room.change({"evolve": {"mix": "full", "size": 0.5}})
    room.play()
    chart_rng = random.Random(1)
    initial = score(room)
    events, notes, controls = [], [], []
    edits = retries = harmony = 0
    stages = []
    for tick in range(SECONDS * 20):
        t = tick / 20
        room.engine.clock(t)
        if edits < len(DUE) and t >= DUE[edits] and room.conductor.step == 0:
            if release:
                if edits == 40:
                    room.change({"evolve": {"linked": False}})
                if edits == 80:
                    room.change({"evolve": {"arrivals": False}})
                if edits >= 120 and edits % 4 == 0:
                    change_chart(room, chart_rng)
                    harmony += 1
                if edits >= 160:
                    room.change({"melody": {"pull": 0.75 * (319 - edits) / 160}})
            for attempt in range(32):
                try:
                    room.edit_melody()
                    break
                except Invalid:
                    if attempt == 31:
                        raise
                    retries += 1
            edits += 1
            assert room.state["melody"]["line"]["generation"] == edits
        room.tick()
        batch = room.engine.take()
        if batch:
            notes.extend(batch["notes"])
            controls.extend((t, k, v) for k, v in batch["set"].items())
        if room.error or room.conductor.error:
            raise RuntimeError((preset, edits, room.error, room.conductor.error))
        events.extend(room.conductor.events)
        room.conductor.events.clear()
        if len(stages) < len(MARKS) and t == STARTS[len(stages)]:
            assert edits == MARKS[len(stages)]
            stages.append(dict(edit=edits, start=t, fidelity=room.state["melody"]["pull"],
                               changes=harmony, **measure(initial, score(room))))
    assert edits == 320
    return dict(preset=preset, release=release, retries=retries, seconds=SECONDS,
                stages=stages, events=events, notes=notes, sets=controls)


if __name__ == "__main__":
    result = run(sys.argv[2], sys.argv[3] == "free")
    Path(sys.argv[4]).write_text(json.dumps(result, separators=(",", ":")))
    print(sys.argv[2], sys.argv[3], result["retries"], result["stages"][-1], flush=True)
