"""Pack the painted surface entrances, direction boards and dye vial."""
import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image

REPO = Path(__file__).resolve().parents[1]


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def isolate(image):
    alpha = image.getchannel("A")
    bounds = alpha.point(lambda a: 255 if a >= 32 else 0).getbbox()
    if not bounds or alpha.getextrema() != (0, 255):
        raise ValueError("Expected artwork with a transparent surround")
    return image.crop(bounds)


def resize(image, width):
    return image.resize((width, round(image.height * width / image.width)),
                        Image.Resampling.LANCZOS)


def write_asset(image, path, rows):
    file = REPO / "game" / path
    file.parent.mkdir(parents=True, exist_ok=True)
    image.save(file, "WEBP", quality=90, method=6, exact=True)
    rows.append(dict(path=path, size=file.stat().st_size, sha256=digest(file),
                     dimensions=list(image.size)))


def pack(raw):
    entries = json.loads(Path(__file__).with_name("surface_art_inputs.json").read_text())
    rows = []
    for entry in entries:
        source = raw / entry["file"]
        if digest(source) != entry["sha256"]:
            raise ValueError(f"Raw artwork changed: {source}")
        with Image.open(source) as png:
            image = png.convert("RGBA")
        if "boards" in entry:
            boards = Image.new("RGBA", (384, 72))
            edges = entry["boards"]
            for i, (left, right) in enumerate(zip(edges, edges[1:])):
                board = isolate(image.crop((left, 0, right, image.height)))
                board.thumbnail((92, 68), Image.Resampling.LANCZOS)
                boards.paste(board, (96*i + (96-board.width)//2, (72-board.height)//2))
            output = boards
        else:
            output = resize(isolate(image), entry["width"])
        write_asset(output, entry["path"], rows)
    manifest = REPO / "arttools/packed_manifest.json"
    original = json.loads(manifest.read_text(encoding="utf-8"))
    replaced = {row["path"] for row in rows}
    rows.extend(row for row in original if row["path"] not in replaced)
    rows.sort(key=lambda row: row["path"])
    manifest.write_text(json.dumps(rows, indent=2) + "\n", encoding="utf-8", newline="\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("raw", type=Path)
    pack(parser.parse_args().raw)
