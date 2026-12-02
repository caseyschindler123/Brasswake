# Leather Cap fit pilot

**Decision, 2026-12-01.** The historical cap is the visual reference for the dark man's frontal paper doll. The leather should cover the ears and leave room around them so their outline stays inside the cap. Casey rejected the cut-away version that exposes the ears. Use the original registered piece for this view. On other profiles and projections, judge the same wearing intent against their own anatomy.

| Packed reference | Views passing the original fit test | Dark man, doll row 37, left/right overhang | Dark man, protected ear pixels overlapped |
| --- | --- | --- | --- |
| Historical release `ff9a53bd36a6d56db5b472cd2fd5d9cded814ddd` | 1/36, light man rear quarter | 5 / 5 px | 107/112 |
| Earlier six-view refit | 36/36 | 3 / 3 px | 84/112 |
| Rejected exposed-ear candidate | 1/1 revised view | 2 / 1 px | 0/112 |

The historical cap's 5 px overhang at row 37 belongs to this fit. The earlier 3 px maximum incorrectly penalized it. For this single projection the replay now compares the registered silhouette with the historical cap at alpha thresholds 25 (faint edge) and 128 (solid paint), including the inner edge of the band. This preserves room at the temples as well as the shape over each ear. The 107/112 reading describes the source and cannot establish fit on its own. Other projections retain their existing technical checks and need separate visual evidence for ear coverage.

## Reproduce the pilot

1. Select `gear/head-0`, one of six body/profile combinations, and a projection. The frontal paper doll, elevated front, front quarter, side, rear quarter and back have independent registrations. The opposite three gameplay headings mirror their corresponding projections.
2. Extract the isolated cap from the packed page using its source rectangle. Resize to its registered destination size and paste at its destination offset in a transparent 192 × 176 cell. Add (14,16) to map a point from the 164 × 160 head crop into the cell. Measure the alpha channel before adding hair or compositing skin. [Bare head register](../body.md) · [Cap fit](../measurements/fit-cap.md)
3. At the front, test the four rows ending at the lower of the visible skull bottom and the top brow in image coordinates. Solid paint starts at alpha 128. Per side, the allowed overhang is the ceiling of the larger of 2.4 px and 5.7% of that row’s skull span. Check the crown and the eyes, nose and lips. For the other projections, test the three rows at 45%, 60% and 75% of the crown-to-rim height, the inner skull, and the visible protected landmarks. Keep the pre-existing fit limits.
4. For the dark man's frontal doll use the selected historical silhouette in place of the generic front width gate. Compare in the registered coordinate system. Keep the 112 sampled pixels as a diagnostic. At the worn-art review inspect both outer ear rims, the side bands and the temples with hair in place. Record each angle's intended coverage before assigning a numeric target. [Stored masks and source hashes](leather-cap-fixtures.md)
5. Feed both packs into the same game renderer with identical face, hair, outfit and lighting. Capture `Scene.drawDoll` and `Scene.debug().npcFrame` at the same walk phase for the eight actual headings. Inspect the original-resolution fit, enlarged game crop and full figure at the 41 px woman or 43 px man town reference height. This pilot used the local renderer at `b949690`, desktop Chromium and 390 × 720 WebKit. Only the affected paper doll changed in the final candidate’s comparison against the previous refit in each browser.
6. Record the exact failed rows, intended coverage and reviewer decision separately. When the fit changes, remeasure the packed art and compare its worn silhouette to the selected reference. Check sibling caps and hair layers against their own guides.

## Integrated worn comparison

The December 2 integration restored the selected 56 × 54 dark man's cap tile at registered offset (68,22). Its shaggy compressed hair in the preceding packet had detached locks beside both ears. The selected comparison's 60 × 68 lock layer sits at (66,22). These two historical pieces resolve together only for that cap, wearer, hairstyle and paper-doll view. Comparing all 36 packed caps to the stored silhouettes produced 36 matches, with 107 of 112 ear samples covered on the selected doll. The other 35 caps exactly reproduce the registered six-view reference masks.

The integrated renderer was checked at 390 × 720 and 1280 × 800 in Chromium. Each viewport included six paper dolls and eight walk headings per character. The selected doll changed visibly. Among the other 53 captures per viewport there were four single-unit color differences across the two dark-man rear diagonals. The chosen frontal cap and both attached locks were also inspected against the historical worn painting. [Production replay](../../../../character-studies/production/README.md)

## Portable replay

Save the Python block below as `replay.py`. Run `python replay.py game/docs/character-assets` from a repository checkout. Replay checks the current reference, both rejected alternatives in the corrected projection, and the established independent checks in the other 35 projections. Fixture keys retain their original generation names.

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
    probe = data["earProbe"]
    preferred = data["cases"][probe["view"]]["old"]
    reference = zlib.decompress(base64.b64decode(preferred["zlibAlpha"]))
    if hashlib.sha256(reference).hexdigest() != preferred["alphaSha256"]:
        raise ValueError("Damaged historical silhouette")
    def silhouette_errors(pixels):
        errors = []
        for threshold in (25, 128):
            changed = sum((a >= threshold) != (b >= threshold) for a, b in zip(reference, pixels))
            if changed:
                errors.append(f"{changed} silhouette pixels differ at alpha {threshold}")
        return errors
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
                    problems = silhouette_errors(pixels)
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
    ear_candidate = sum(candidate[i] >= 25 for i in probe["cellIndices"])
    print("rejected exposed-ear candidate:", *silhouette_errors(candidate), sep=" | ")
    expected = set(data["cases"]) - {"man-light-northeast", key}
    return (total != 36 or failures["old"] != expected or failures["approved"] != {key}
            or ear_counts != {"old":107, "approved":84}
            or ear_candidate or not silhouette_errors(candidate))


if __name__ == "__main__":
    raise SystemExit(main())
```
