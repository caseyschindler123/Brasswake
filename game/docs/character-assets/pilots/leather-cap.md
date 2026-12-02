# Leather Cap fit pilot

**Decision, 2026-12-01.** Casey preferred the shape of the historical cap on the dark man’s paper doll. The previously accepted refit narrowed the temples but its lower band read as covering the ears. Preserve that preference with the known examples. The prior width pass does not confer current visual approval. The local ear-clearance candidate is awaiting review for that single view.

| Packed reference | Views passing the original fit test | Dark man, doll row 37, left/right overhang | Dark man, protected ear pixels overlapped |
| --- | --- | --- | --- |
| Historical release `ff9a53bd36a6d56db5b472cd2fd5d9cded814ddd` | 1/36, light man rear quarter | 5 / 5 px | 107/112 |
| Earlier six-view refit | 36/36 | 3 / 3 px | 84/112 |
| Ear-clearance candidate | 1/1 revised view | 2 / 1 px | 0/112 |

Both older paintings overlap ear interiors. The wearer can still prefer a broader crown. Ear-pixel count measures obstruction only. The candidate preserves the historical crown above head row 25, shortens the lower side bands, and tapers their tips. The other views retain their previous art. Ear clearance in the remaining 35 projections is unverified.

## Reproduce the pilot

1. Select `gear/head-0`, one of six body/profile combinations, and a projection. The frontal paper doll, elevated front, front quarter, side, rear quarter and back have independent registrations. The opposite three gameplay headings mirror their corresponding projections.
2. Extract the isolated cap from the packed page using its source rectangle. Resize to its registered destination size and paste at its destination offset in a transparent 192 × 176 cell. Add (14,16) to map a point from the 164 × 160 head crop into the cell. Measure the alpha channel before adding hair or compositing skin. [Bare head register](../body.md) · [Cap fit](../measurements/fit-cap.md)
3. At the front, test the four rows ending at the lower of the visible skull bottom and the top brow in image coordinates. Solid paint starts at alpha 128. Per side, the allowed overhang is the ceiling of the larger of 2.4 px and 5.7% of that row’s skull span. Check the crown and the eyes, nose and lips. For the other projections, test the three rows at 45%, 60% and 75% of the crown-to-rim height, the inner skull, and the visible protected landmarks. Keep the pre-existing fit limits.
4. Trace the **visible ear interior** on the registered bare painting for each applicable view. Record the polygon, coordinate space and why the ear should remain exposed for the particular headwear. For the dark man's doll, the two conservative traced patches contain 112 pixels. Count those reached by cap paint at alpha 25 or above. The candidate target is zero for these patches. Hidden ears and intentionally ear-covering equipment need their own visibility decision. [Stored masks and source hashes](leather-cap-fixtures.md)
5. Feed both packs into the same game renderer with identical face, hair, outfit and lighting. Capture `Scene.drawDoll` and `Scene.debug().npcFrame` at the same walk phase for the eight actual headings. Inspect the original-resolution fit, enlarged game crop and full figure at the 41 px woman or 43 px man town reference height. This pilot used the local renderer at `b949690`, desktop Chromium and 390 × 720 WebKit. Only the affected paper doll changed in the final candidate’s comparison against the previous refit in each browser.
6. Record the exact failed rows, ear visibility and reviewer decision separately. When either side of this fit changes, remeasure the packed artwork and compare its worn silhouette with the preferred example. Apply the ear-exposure question to sibling caps or hair layers, with their own visibility guides. Submit a new visual proof before recording a new approval.

## Portable replay

Save the Python block below as `replay.py`. Run `python replay.py game/docs/character-assets` from a repository checkout. It verifies the expected historical failure set, refit passes and the new ear probe using the stored alpha pixels and the register's head and rim guides. The historical control is intentionally expected to fail individual fits. The command exits successfully only when the controls behave as recorded.

For a new pack run `python replay.py game/docs/character-assets --atlas path/to/atlas.json` with Pillow installed. The manifest supplies `pages` keyed by profile and `items` keyed by profile-view-head-0, with each rectangle ordered as source x, y, width, height, destination x, y, width, height. A candidate exits unsuccessfully if a numeric fit fails. Its ear check currently covers only the dark man’s paper doll.


```python
"""Replay the historical and approved Leather Cap threshold masks or check a new atlas."""
import argparse
import base64
import hashlib
import json
import math
from pathlib import Path
import zlib


def document(path):
    return json.loads(path.read_text(encoding="utf-8").split("```json\n", 1)[1].split("\n```", 1)[0])


def check(frame, guide, pixels):
    # All returned measurements use the 164 x 160 head coordinate system.
    def alpha(x, y):
        return pixels[(y + 16) * 192 + x + 14]

    points = frame["points"]
    crown_x, crown_y = points["crown"]
    edges = {}
    for x, y in frame["skullOutline"]:
        edges.setdefault(y, []).append(x)
    front = frame["view"] in ("doll", "south")
    limit = math.ceil(guide["shellClearance"])
    if front:
        bottom = min(max(edges), points["browL"][1], points["browR"][1])
        rows = range(bottom - 3, bottom + 1)
    else:
        rows = [round(crown_y + f * (guide["rimLevel"] - crown_y)) for f in (.45, .60, .75)]
    problems = []
    for y in rows:
        left, right = min(edges[y]), max(edges[y])
        if front:
            limit = math.ceil(max(2.4, (right - left) * .057))
        solid = [x for x in range(-14, 178) if alpha(x, y) >= 128]
        if not solid:
            problems.append(f"row {y}: no shell")
            continue
        margins = [left - solid[0], solid[-1] - right]
        if not all((-limit if front else -1) <= margin <= limit for margin in margins):
            problems.append(f"row {y}: left/right {margins} px, upper allowance {limit}")
    top = next((i // 192 - 16 for i, value in enumerate(pixels) if value >= 128), None)
    if top is None or not 0 <= crown_y - top <= limit or alpha(crown_x, crown_y) < 128:
        problems.append("crown coverage or rise")
    if not front:
        for y in range(crown_y + 2, rows[1] + 1):
            if y in edges and any(alpha(x, y) < 128 for x in range(min(edges[y])+2, max(edges[y])-1)):
                problems.append(f"exposed core at row {y}")
    safe = ("eyeL", "eyeR", "nose", "lips") if front else [
        k for k in points if k.startswith("eye") or k in ("nose", "lips", "chin", "collar")]
    problems.extend(f"covers {k}" for k in safe if alpha(*points[k]) >= 25)
    return problems


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("register", type=Path, help="game/docs/character-assets directory")
    parser.add_argument("--atlas", type=Path, help="candidate JSON with pages and items; page paths relative to this file")
    args = parser.parse_args()
    root = args.register
    data = document(root / "pilots/leather-cap-fixtures.md")
    guides = document(root / "measurements/fit-helm.md")
    atlas = json.loads(args.atlas.read_text()) if args.atlas else None
    failures = {"old": set(), "approved": set(), "candidate": set()}
    ear_counts = {}
    for profile in data["profiles"]:
        frames = document(root / f"measurements/head-{profile}.md")
        if atlas:
            from PIL import Image
            page = Image.open(args.atlas.parent / atlas["pages"][profile]).convert("RGBA")
        for frame in frames:
            key = frame["name"]
            for variant in (["candidate"] if atlas else ["old", "approved"]):
                if atlas:
                    x,y,w,h,dx,dy,dw,dh = atlas["items"][key+"-head-0"]
                    if not (0 <= x <= page.width-w and 0 <= y <= page.height-h and min(w,h,dw,dh)>0):
                        raise ValueError(f"Invalid atlas rectangle for {key}")
                    part = page.crop((x,y,x+w,y+h)).resize((dw,dh), Image.Resampling.BICUBIC)
                    cell = Image.new("RGBA", (192,176))
                    cell.alpha_composite(part,(dx,dy))
                    pixels = cell.getchannel("A").tobytes()
                else:
                    fixture = data["cases"][key][variant]
                    pixels = zlib.decompress(base64.b64decode(fixture["zlibAlpha"]))
                    if hashlib.sha256(pixels).hexdigest() != fixture["alphaSha256"]:
                        raise ValueError(f"Damaged fixture for {key}")
                if len(pixels) != 192 * 176:
                    raise ValueError(f"Unexpected alpha cell for {key}")
                problems = check(frame, guides[key], pixels)
                if key == data["earProbe"]["view"]:
                    covered = sum(pixels[i] >= 25 for i in data["earProbe"]["cellIndices"])
                    ear_counts[variant] = covered
                    print(variant, "ear-interior pixels with alpha >=25:", covered)
                    if atlas and covered:
                        problems.append(f"cap overlaps {covered} protected ear pixels")
                if problems:
                    failures[variant].add(key)
                    print(variant, key, *problems, sep=" | ")
    total = len(data["cases"])
    for variant in (["candidate"] if atlas else ["old", "approved"]):
        print(f"{variant}: {total-len(failures[variant])}/{total} pass")
    if atlas:
        return bool(failures["candidate"])
    probe = data["earProbe"]
    key = probe["view"]
    candidate = zlib.decompress(base64.b64decode(probe["candidateAlpha"]))
    if hashlib.sha256(candidate).hexdigest() != probe["candidateSha256"]:
        raise ValueError("Damaged ear-clearance candidate")
    frames = document(root / "measurements/head-man-dark.md")
    frame = next(f for f in frames if f["name"] == key)
    ear_candidate = sum(candidate[i] >= 25 for i in probe["cellIndices"])
    print("ear candidate:", ear_candidate, "protected pixels covered")
    expected = set(data["cases"]) - {"man-light-northeast"}
    return (total != 36 or failures["old"] != expected or bool(failures["approved"])
            or ear_counts != {"old":107, "approved":84}
            or ear_candidate or bool(check(frame,guides[key],candidate)))


if __name__ == "__main__":
    raise SystemExit(main())
```
