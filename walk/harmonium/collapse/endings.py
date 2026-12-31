"""Compare endings with other endings using the original Harmonium sheet measures."""
import json
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from compare import describe, matches, measure

dest = Path("dist/harmonium-collapse")
rows = json.loads((dest / "results.json").read_text())
for path in ("free", "held"):
    endings = {}
    for key, row in rows.items():
        if not key.endswith(path):
            continue
        i, j = map(int, key[:2])
        last = row["stages"][-1]
        prints = [dest / "prints" / f"{key}-{last['edit']}-{t}.webp"
                  for t in range(0, last["duration"], 6)]
        endings[i, j] = describe(map(measure, prints))
        print(key, f"{last['exact']}/{last['notes']} notes intact",
              f"{last['chart']:.1%} of chart intact",
              f"{last['matched']/last['hits']:.1%} played vs {last['shuffled']:.1%} shuffled")
    print(path, "same tune by colour", matches(endings, 0), "of", len(endings))
    print(path, "same genre by spacing", matches(endings, 1), "of", len(endings))
