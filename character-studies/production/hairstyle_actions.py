"""Register complete painted action figures to the current pose and equipment slots."""
import json

import numpy as np
from PIL import Image, ImageFilter

from movement import preview

ACTORS = {"short": "man", "shoulder": "man", "ponytail": "woman", "long": "woman"}
DIRECTIONS = ("S", "SW", "W", "NW", "N", "NE", "E", "SE")
STATES = ("swing", "swingtwo", "thrust", "thrusttwo", "bow", "crossbow",
          "cast", "book", "block", "hit", "fall")
PHASES = 12


def cell(image, i, columns, rows):
    width, height = image.size
    x, y = i % columns, i // columns
    return image.crop((round(x * width / columns), round(y * height / rows),
                       round((x + 1) * width / columns), round((y + 1) * height / rows)))


def clear_haze(image):
    alpha = image.getchannel("A")
    solid = alpha.point(lambda n: 255 if n > 124 else 0)
    area = solid.filter(ImageFilter.MaxFilter(5))
    data = np.asarray(image).copy()
    data[..., 3] = np.where(np.asarray(area), data[..., 3], 0)
    return Image.fromarray(data)


def align(candidate, reference, head, keep_ground=False):
    """Preserve foot and hand position while allowing longer hair at the skull."""
    box = preview.alpha_box(candidate)
    goal = preview.alpha_box(reference)
    if box is None or goal is None:
        raise ValueError("Action pose has no visible figure")
    subject = candidate.crop(box)
    width, height = reference.size
    reference_mask = np.asarray(reference.getchannel("A")) > 110
    yy, xx = np.ogrid[:height, :width]
    weight = np.where((xx - head[0]) ** 2 + (yy - head[1] - 3) ** 2 < (head[2] * 1.4) ** 2, .2, 1.)
    weighted_reference = weight * reference_mask
    reference_mass = weighted_reference.sum()
    centroid = np.argwhere(reference_mask).mean(axis=0)
    nominal = (goal[3] - goal[1]) / subject.height
    best = None
    for scale in (.91, .96, 1., 1.04, 1.09):
        target = subject.resize((round(subject.width * nominal * scale), round(subject.height * nominal * scale)),
                                Image.Resampling.LANCZOS)
        mask = np.asarray(target.getchannel("A")) > 110
        center = np.argwhere(mask).mean(axis=0)
        y0, x0 = np.rint(centroid - center).astype(int)
        if keep_ground:
            y0 = goal[3] - preview.alpha_box(target)[3]
        for dy in (0,) if keep_ground else range(-4, 5, 2):
            for dx in range(-4, 5, 2):
                x, y = x0 + dx, y0 + dy
                if x < 0 or y < 0 or x + target.width > width or y + target.height > height:
                    continue
                view = np.s_[y:y + target.height, x:x + target.width]
                overlap = np.sum(weighted_reference[view] * mask)
                union = reference_mass + np.sum(weight[view] * mask) - overlap
                score = overlap / union
                if best is None or score > best[0]:
                    best = (score, x, y, target)
    if best is None:
        raise ValueError("Action pose exceeds registered frame bounds")
    score, x, y, target = best
    output = Image.new("RGBA", reference.size)
    output.alpha_composite(target, (x, y))
    return output, score


def actions(style, catalog_paths, references, motion, output, strict):
    actor = ACTORS[style]
    body = int(actor == "woman")
    bank = {state: {} for state in STATES}
    scores = {}
    for source, heading in enumerate(DIRECTIONS):
        for group in range(4):
            key = f"{actor}-{source}-{group}"
            guide_path = catalog_paths.get(f"guide-{key}")
            receipt = catalog_paths.get(f"guide-{key}-coordinates")
            if references and not strict:
                guide_path = guide_path or references / f"{key}.png"
                receipt = receipt or references / f"{key}.json"
            path = catalog_paths.get(f"action-{key}") if style in ("shoulder", "long") else guide_path
            if not (path and path.is_file() and guide_path and guide_path.is_file() and receipt and receipt.is_file()):
                if strict:
                    raise ValueError(f"Missing full action sheet for {style}/{key}")
                continue
            record = json.loads(receipt.read_text(encoding="utf8"))
            guide = Image.open(guide_path).convert("RGBA")
            paint = preview.clean_sheet(path) if path != guide_path else guide
            size = record["size"]
            dims = (size, size)
            root = (record["rootX"], record["rootY"])
            rows, columns = record["rows"], record["columns"]
            for i, frame in enumerate(record["frames"]):
                reference = cell(guide, i, columns, rows).resize(dims, Image.Resampling.LANCZOS)
                head = (root[0] - frame["origin"][0] + frame["anchor"][1],
                        root[1] - frame["origin"][1] + frame["anchor"][0], frame["anchor"][2])
                if path == guide_path:
                    image, score = reference, 1.
                else:
                    candidate = clear_haze(cell(paint, i, columns, rows))
                    image, score = align(candidate, reference, head)
                index = source * PHASES + frame["frame"]
                scouts = bank[frame["state"]]
                if index in scouts:
                    raise ValueError(f"Duplicate action pose: {style}/{frame['state']}/{index}")
                # Use the registered skull point for overhead swings and prone poses.
                mask = motion.shade_mask(image, "tunic", body, [], height=head[2] / .12,
                                         rear=heading in ("NE", "N", "NW"), haircut=style,
                                         heading=heading,
                                         crown_point=head[:2])
                bounds = image.getchannel("A").getbbox()
                offset = [128 - root[0] + bounds[0], 128 - root[1] + bounds[1]]
                scouts[index] = (image.crop(bounds), mask.crop(bounds), offset)
                scores[f"{frame['state']}/{source}/{frame['frame']}"] = round(score, 3)
    records = {}
    for state, frames in bank.items():
        if not frames:
            continue
        if strict and len(frames) != 8 * PHASES:
            raise ValueError(f"Missing action phases for {style}/{state}")
        items = [(i, *value) for i, value in sorted(frames.items())]
        index = records.setdefault(state, {})
        for page, (packed, height) in enumerate(motion.shelf(items)):
            atlas = Image.new("RGBA", (832, height * 2))
            name = f"action-{state}-{page}.webp"
            for i, x, y, color, mask, offset in packed:
                atlas.paste(color, (x, y))
                atlas.paste(mask, (x, y + height))
                index[i] = {"file": f"painted-cuts/{style}/{name}", "r": [x, y, *color.size],
                            "m": [x, y + height, *color.size], "offset": offset}
            atlas.save(output / name, lossless=True, method=3)
    (output / "action-fit.json").write_text(json.dumps(scores, indent=2) + "\n", encoding="utf8", newline="\n")
    return records
