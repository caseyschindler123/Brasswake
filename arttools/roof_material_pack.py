from hashlib import sha256
from pathlib import Path
from PIL import Image
import argparse
import json

ROOT = Path(__file__).resolve().parent.parent
RECEIPT = ROOT / "arttools/roof_material_inputs.json"
MANIFEST = ROOT / "arttools/packed_manifest.json"
SIZE = 256


def digest(path):
    return sha256(path.read_bytes()).hexdigest()


def periodic(crop):
    """Join only the narrow rim of the authored crop for continuous UV sampling."""
    image = crop.resize((SIZE, SIZE), Image.Resampling.LANCZOS)
    output = Image.new("RGB", image.size)
    source, target = image.load(), output.load()
    width = 13

    def weight(coordinate):
        t = min(1, min(coordinate, SIZE - 1 - coordinate) / width)
        return t * t * (3 - 2 * t)

    weights = [weight(i) for i in range(SIZE)]
    for y, v in enumerate(weights):
        for x, u in enumerate(weights):
            a = source[x, y]
            if u == 1 and v == 1:
                target[x, y] = a
                continue
            opposite_x, opposite_y = (x + SIZE // 2) % SIZE, (y + SIZE // 2) % SIZE
            b = source[opposite_x, y]
            c = source[x, opposite_y]
            d = source[opposite_x, opposite_y]
            target[x, y] = tuple(round(v * (u * a[i] + (1 - u) * b[i]) +
                                       (1 - v) * (u * c[i] + (1 - u) * d[i])) for i in range(3))
    return output


def pack(sources):
    receipt = json.loads(RECEIPT.read_text(encoding="utf-8"))
    entries = []
    for sheet in receipt["sheets"]:
        source = sources / sheet["file"]
        if digest(source) != sheet["sha256"]:
            raise ValueError(f"Unexpected roof source {source.name}")
        with Image.open(source) as original:
            if list(original.size) != sheet["dimensions"]:
                raise ValueError(f"Wrong atlas dimensions for {source.name}")
            image = original.convert("RGB")
        for family, row in zip(sheet["families"], range(2), strict=True):
            atlas = Image.new("RGB", (SIZE * 4, SIZE))
            y0, y1 = round(row * image.height / 2), round((row + 1) * image.height / 2)
            for column in range(4):
                x0 = round(column * image.width / 4)
                x1 = round((column + 1) * image.width / 4)
                # Clear the sheet's dividing line without removing a whole course.
                crop = image.crop((x0 + 4, y0 + 4, x1 - 4, y1 - 4))
                atlas.paste(periodic(crop), (column * SIZE, 0))
            filename = f"art/roofs/{family}.webp"
            output = ROOT / "game" / filename
            output.parent.mkdir(parents=True, exist_ok=True)
            atlas.save(output, quality=90, method=6)
            entries.append({"path": filename, "size": output.stat().st_size,
                            "sha256": digest(output), "dimensions": list(atlas.size)})
            print(f"{filename}: {output.stat().st_size} bytes")
    paths = {entry["path"] for entry in entries}
    manifest = [entry for entry in json.loads(MANIFEST.read_text()) if entry["path"] not in paths]
    index = next(i for i, entry in enumerate(manifest) if entry["path"] == "art/sc.webp")
    manifest[index:index] = sorted(entries, key=lambda entry: entry["path"])
    MANIFEST.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8", newline="\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("sources", type=Path, help="Directory containing the four credited ImageGen sheets")
    pack(parser.parse_args().sources)
