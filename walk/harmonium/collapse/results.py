"""Check the comparison and measure the sounding lead separately from the score."""
import json
from collections import Counter
from pathlib import Path
import statistics
import sys

cache, dest = map(Path, sys.argv[1:])
rows = {}
for i in range(2):
    for j in range(3):
        pair = f"{i}{j}"
        for route in ("free", "held"):
            key = pair + route
            data = json.loads((cache / f"{key}.json").read_text())
            events = sorted(data["events"], key=lambda e: e["t"])
            # The first two excerpts are shared. Check even the backing parts.
            opening = [e for e in events if e["t"] < 558]
            if route == "free":
                common = opening
            else:
                assert opening == common
            stages = data["stages"]
            for s in stages:
                s["duration"] = 120 if s["edit"] == 320 else 24
                a, b = s["start"], s["start"] + s["duration"]
                # Count lead attacks against the chord in force at their onset.
                # Exclude echoes shown only on the wheel and distinguish rests.
                chord, hits, matched, editions = None, 0, 0, set()
                pitches, available = Counter(), Counter()
                for e in events:
                    if e["t"] >= b:
                        break
                    if e["kind"] == "chord":
                        chord = e["tones"][e["pos"]]
                    if e["t"] < a:
                        continue
                    if e["kind"] == "step":
                        editions.add(e["edition"])
                    if e["kind"] == "melody" and not e.get("ghost"):
                        hits += 1
                        matched += e["slot"] in chord
                        pitches[e["slot"]] += 1
                        available.update(set(chord))
                assert len(editions) == 1, (key, s["edit"], editions)
                # Exact expectation if the same pitches are randomly permuted
                # among the same attack times. No simulated music is needed.
                expected = sum(n * available[p] for p, n in pitches.items()) / hits**2 if hits else None
                s.update(hits=hits, matched=matched, shuffled=expected)
                if route == "held":
                    assert s["chart"] == 1 and s["retained"] == s["landings"]
            if route == "held":
                assert stages[:2] == rows[pair + "free"]["stages"][:2]
            rows[key] = dict(preset=data["preset"], retries=data["retries"], stages=stages)
            print(key, *(f"{s['exact']}/{s['notes']}" for s in stages), stages[-1]["matched"], stages[-1]["hits"])

for route in ("free", "held"):
    for group in ("0", "1", ""):
        ends = [d["stages"][-1] for k, d in rows.items() if k.startswith(group) and k.endswith(route)]
        exact = statistics.median(s["exact"]/s["notes"] for s in ends)
        chart = statistics.median(s["chart"] for s in ends)
        lead = statistics.median(s["matched"]/s["hits"] for s in ends if s["hits"])
        lift = statistics.median(s["matched"]/s["hits"] - s["shuffled"] for s in ends if s["hits"])
        print(route, group or "both", f"median exact {exact:.1%}, chart {chart:.1%}, "
              f"played on chord {lead:.1%}, over shuffled {100*lift:.1f} points")
(dest / "results.json").write_text(json.dumps(rows, indent=2) + "\n")
