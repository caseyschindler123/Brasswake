"""Replay the two floor-specific stair views from their transparent source atlas."""
import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image, __version__

ROOT = Path(__file__).resolve().parents[1]
RECEIPT = ROOT / "arttools/venue_stairs_inputs.json"


def pack(source, output):
    spec = json.loads(RECEIPT.read_text(encoding="utf-8"))
    if __version__ != spec["pillow"]:
        raise ValueError("Use the Pillow version recorded in the source receipt")
    if hashlib.sha256(source.read_bytes()).hexdigest() != spec["sha256"]:
        raise ValueError("Stair source does not match the reviewed painting")
    with Image.open(source) as sheet:
        if sheet.mode != "RGBA":
            raise ValueError("Stairs require source transparency")
        output.mkdir(parents=True, exist_ok=True)
        for name, view in spec["views"].items():
            image = sheet.crop(view["crop"])
            alpha = image.getchannel("A").point(lambda a: a if a > 12 else 0)
            image.putalpha(alpha)
            image = image.resize(view["size"], Image.Resampling.LANCZOS)
            image.save(output / (name + ".webp"), lossless=True, method=6)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("--output", type=Path, default=ROOT / "game/art/venues")
    args = parser.parse_args()
    pack(args.source, args.output)
