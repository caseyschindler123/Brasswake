"""Register the painted hairstyles to a common skull and short neck attachment."""
import argparse
import hashlib
import io
import json
from pathlib import Path

import numpy as np
from PIL import Image

from movement import HERE, STUDIES, preview

ROOT = STUDIES.parent
SOURCES = {
    "m-neat": ("exec-6a8cb89a-c088-4a5e-b007-70728d3da032.png", [244, 653, 1063, 1517, 1947], 467),
    "m-long": ("exec-e87c12ca-a1b5-44c3-993e-aa8cc5eda1de.png", [229, 668, 1073, 1538, 1961], 451),
    "m-shaggy": ("exec-ae1118b9-6643-41bf-b1cc-c651eee6d1e3.png", [225, 666, 1060, 1522, 1966], 452),
    "m-bearded": ("exec-bad6e381-6b5e-438e-ab13-16e224757b14.png", [243, 653, 1062, 1516, 1951], 470),
    "f-cropped": ("exec-bb493681-5344-43da-aecc-c3bd0bdb91be.png", [223, 655, 1071, 1521, 1961], 486),
    "f-wavy": ("exec-d3f3cdec-78b4-4b64-807f-f88723aeedd8.png", [235, 665, 1073, 1519, 1951], 445),
    "f-bun": ("exec-0d2c626b-f922-4b3e-8677-0530b25c775c.png", [246, 663, 1066, 1532, 1950], 483),
}
DELIVERY = "painted-fitted-heads"
MANIFEST = ROOT / "arttools/packed_manifest.json"


def isolated_neck(image, fade, fringe):
    p = np.array(image)
    y = np.arange(image.height)[:, None]
    smooth = np.clip((1 - y / image.height) / fade, 0, 1)
    if fringe:
        # Long painted strands remain in front of fabric. Feather only skin.
        skin = np.clip((p[:, :, 0].astype(float) - 109) / 40, 0, 1)
        smooth = 1 - skin * (1 - smooth)
    p[:, :, 3] = np.rint(p[:, :, 3] * smooth).astype(np.uint8)
    return Image.fromarray(p)


def generated(raw, style, centers, height):
    image = Image.open(raw).convert("RGBA")
    p = np.array(image, dtype=np.int16)
    if p[:, :, 3].min() > 10:
        # One source has a warm brown subject on a neutral matte. Derive
        # coverage from chroma and keep the actual painted RGB of each strand.
        delta = p[:, :, 0] - p[:, :, 2]
        a = np.clip((delta - 10) / 16, 0, 1)
        a[a < .10] = 0
        p[:, :, 3] = np.rint(a * 255)
        image = Image.fromarray(p.astype(np.uint8))
    bounds = [0, 444, 868, 1320, 1741, image.width]
    for view, center in enumerate(centers):
        start, end = bounds[view:view + 2]
        cell = image.crop((start, 0, end, image.height))
        core = cell.getchannel("A").point(lambda a: 255 if a > 150 else 0).getbbox()
        assert core and core[0] > 3 and core[2] < cell.width - 3, (style, view, core)
        left, top, right, bottom = core[0] - 3, core[1] - 3, core[2] + 3, core[3] + 2
        patch = cell.crop((left, top, right, bottom))
        patch.putalpha(patch.getchannel("A").point(lambda a: a if a > 18 else 0))
        long = style in {"m-long", "f-wavy"}
        patch = isolated_neck(patch, .23, long)
        yield patch, (center - start - left, 3, height * .61, height * .61)


def originals(actor):
    sources = json.loads((HERE / "sources.json").read_text(encoding="utf8"))
    raw = HERE / "paintings" / sources[f"{actor}-tunic-everyday"]["file"]
    stream = io.BytesIO()
    preview.clean_sheet(raw).save(stream, "PNG")
    stream.seek(0)
    rows, _, _ = preview.figures(stream, columns=5)
    for view, (part, _, _) in enumerate(rows[0]):
        l, t, r, b = preview.alpha_box(part)
        h = b - t
        pixels = np.asarray(part)
        y, x = np.ogrid[:part.height, :part.width]
        alpha = pixels[:, :, 3]
        top_cols = np.where(alpha[t + 3:t + 12] > 120)[1]
        center = (top_cols.min() + top_cols.max()) / 2
        distance = (y - t) / h
        normal = (distance < .188) & (abs(x - center) < h * .102)
        tail = np.zeros_like(alpha, dtype=bool)
        if actor == "woman" and view > 0:
            warm = pixels[:, :, 0].astype(float) - pixels[:, :, 2]
            tail = (distance < .31) & (abs(x - center) < h * .14) & (warm > 22) & (pixels[:, :, 0] < 125)
        keep = np.where(tail, 1, np.clip((.189 - distance) / .034, 0, 1)) * (normal | tail)
        cut = part.copy()
        cut.putalpha(Image.fromarray(np.uint8(alpha * keep)))
        box = cut.getbbox()
        assert box
        yield cut.crop(box), (center - box[0], t - box[1], h * .125, h * .112)


def pack(target, groups):
    atlas = Image.new("RGBA", (640, 1536))
    records = {}
    x = y = 2
    height = 0
    for style, views in groups.items():
        directions = []
        for image, (center, top, width, unit) in views:
            factor = 76 / unit
            dims = tuple(round(n * factor) for n in image.size)
            if x + dims[0] + 2 > atlas.width:
                x, y, height = 2, y + height + 2, 0
            assert y + dims[1] + 2 < atlas.height
            atlas.alpha_composite(image.resize(dims, Image.Resampling.LANCZOS), (x, y))
            directions.append({
                "rect": [x, y, *dims],
                "anchor": [round(x + center * factor, 2), round(y + top * factor, 2),
                           round(width * factor, 2), 76],
            })
            x += dims[0] + 2
            height = max(height, dims[1])
        records[style] = directions
    atlas = atlas.crop((0, 0, atlas.width, y + height + 2))
    atlas.save(target, lossless=True, method=6, exact=True)
    return {"atlas": f"{DELIVERY}/{target.name}", "views": records}


def main(archive):
    target = ROOT / "game/art" / DELIVERY
    target.mkdir(parents=True, exist_ok=True)
    receipt = HERE / "hair-sources.json"
    sources = {item["style"]: item for item in json.loads(receipt.read_text(encoding="utf8"))}
    records, files = [], []
    for prefix, actor, original in (("m-", "man", "m-curly"), ("f-", "woman", "f-ponytail")):
        groups = {original: originals(actor)}
        for style, (name, centers, height) in SOURCES.items():
            if style.startswith(prefix):
                raw = archive / name
                if sources[style]["file"] != name or hashlib.sha256(raw.read_bytes()).hexdigest() != sources[style]["sha256"]:
                    raise ValueError(f"Source painting differs from its receipt: {name}")
                groups[style] = generated(raw, style, centers, height)
        file = target / f"fitted-heads-{actor}.webp"
        records.append(pack(file, groups))
        files.append({"path": "art/" + records[-1]["atlas"], "size": file.stat().st_size,
                      "sha256": hashlib.sha256(file.read_bytes()).hexdigest(), "dimensions": Image.open(file).size})
    source_file = ROOT / "game/src/artfittedheads.js"
    source_file.write_text("/* Generated by character-studies/production/pack-heads.py. */\nconst ArtFittedHeads = "
                           + json.dumps(records, separators=(",", ":"))
                           + ";\nif (typeof module !== 'undefined') module.exports = ArtFittedHeads;\n", encoding="utf8")
    paths = {item["path"] for item in files}
    manifest = [item for item in json.loads(MANIFEST.read_text(encoding="utf8")) if item["path"] not in paths]
    MANIFEST.write_text(json.dumps(sorted(manifest + files, key=lambda item: item["path"]), indent=2) + "\n", encoding="utf8")
    print("Packed", sum(len(bank["views"]) for bank in records), "five-direction heads.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("source_archive", type=Path)
    main(parser.parse_args().source_archive)
