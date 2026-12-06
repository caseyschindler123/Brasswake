"""Pack reviewed original catalog PNGs with predictable cells and hashes."""
import hashlib
import json
import math
import sys
from pathlib import Path
from PIL import Image

repo = Path(__file__).resolve().parent.parent
receipt = json.loads((repo / "arttools/catalog_household_inputs.json").read_text(encoding="utf-8"))
source = Path(sys.argv[1])

def cells(key, cols, rows):
    p = source / (key + ".png")
    image = Image.open(p)
    fact = receipt[key]
    if list(image.size) != fact["dimensions"] or hashlib.sha256(p.read_bytes()).hexdigest() != fact["sha256"]:
        raise ValueError(f"Unexpected source: {p.name}")
    for y in range(rows):
        for x in range(cols):
            yield image.crop((round(x * image.width / cols), round(y * image.height / rows),
                              round((x + 1) * image.width / cols), round((y + 1) * image.height / rows)))

def soften_cedar(image):
    """Keep the wood grain while softening the evenly lit edges in the source."""
    profile = [sum(image.getpixel((x, y))[1] for x in range(image.width)) / image.width
               for y in range(image.height)]
    middle = sum(profile) / len(profile)
    seams = (0, 19, 42, 64, 86, 109, 129, 151, 175, 192)
    joints = ((123,), (58, 170), (94,), (40, 137), (152,), (70,), (111, 178), (46,), (132,))
    result = image.copy()
    pixels = result.load()
    for course, (top, bottom) in enumerate(zip(seams, seams[1:])):
        for y in range(top, bottom):
            for x in range(image.width):
                phase = x / 31 + course * 1.7
                grain = 1.9 * math.sin(phase) + 1.4 * math.sin(x / 12 + y / 16)
                correction = (middle - profile[y]) * (.76 + .06 * math.sin(phase))
                end_grain = sum(8 if x == end else -3 if x == end + 1 else 0
                                for end in joints[course])
                delta = correction + grain - end_grain
                pixels[x, y] = tuple(round(max(0, min(255, channel + delta)))
                                     for channel in image.getpixel((x, y)))
    return result


def tile(image, index):
    image = image.crop((5, 5, image.width - 5, image.height - 5)).convert("RGB")
    image = image.resize((192, 192), Image.Resampling.LANCZOS)
    if index == 0:
        image = soften_cedar(image)
    pix = image.load()
    for axis in range(2):
        for y in range(192):
            for x in range(8):
                a = (x, y) if axis == 0 else (y, x)
                b = (191 - x, y) if axis == 0 else (y, 191 - x)
                c, d = pix[a], pix[b]
                mix = (8 - x) / 16
                pix[a] = tuple(round(u * (1 - mix) + v * mix) for u, v in zip(c, d))
                pix[b] = tuple(round(v * (1 - mix) + u * mix) for u, v in zip(c, d))
    return image

def cutout(image, size, plant):
    image = image.convert("RGBA")
    if plant:
        px = image.load()
        for y in range(image.height):
            for x in range(image.width):
                r, g, b, alpha = px[x, y]
                # Remove the pale neutral generation matte while retaining leaf
                # highlights and the blue tint of light petals.
                chroma = max(r, g, b) - min(r, g, b)
                if min(r, g, b) > 217 and chroma < 15:
                    px[x, y] = (r, g, b, round(alpha * min(1, max(0, (chroma - 6) / 9))))
    alpha = image.getchannel("A")
    image = image.crop(alpha.point(lambda a: 255 if a > 80 else 0).getbbox())
    image.thumbnail((size - 8, size - 7), Image.Resampling.LANCZOS)
    cell = Image.new("RGBA", (size, size))
    cell.paste(image, ((size - image.width) // 2, size - image.height - 3))
    return cell

def write_atlas(key, columns, rows, size, transform):
    out = Image.new("RGB" if key == "walls" else "RGBA", (columns * size, rows * size))
    for i, image in enumerate(cells(key, columns, rows)):
        out.paste(transform(image, i), (i % columns * size, i // columns * size))
    p = repo / f"game/art/estates/catalog-{key}.webp"
    out.save(p, format="WEBP", quality=87, method=6)
    return {"path": p.relative_to(repo / "game").as_posix(), "size": p.stat().st_size,
            "sha256": hashlib.sha256(p.read_bytes()).hexdigest(), "dimensions": list(out.size)}

entries = [write_atlas("walls", 2, 2, 192, tile),
           write_atlas("plants", 4, 2, 96, lambda im, _: cutout(im, 96, True)),
           write_atlas("interiors", 3, 2, 128, lambda im, _: cutout(im, 128, False))]
manifest = repo / "arttools/packed_manifest.json"
data = json.loads(manifest.read_text(encoding="utf-8"))
paths = {entry["path"] for entry in entries}
existing = [entry for entry in data if entry["path"] not in paths]
for entry in sorted(entries, key=lambda e: e["path"]):
    index = next((i for i, old in enumerate(existing) if old["path"] > entry["path"]), len(existing))
    existing.insert(index, entry)
manifest.write_text(json.dumps(existing, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
