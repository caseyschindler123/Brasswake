"""Pack the approved three-column Brasswake expedition painting sheets."""
import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image

REPO = Path(__file__).resolve().parents[1]
INPUTS = Path(__file__).with_name("dungeon_expedition_art_inputs.json")
WIDTHS = {"front": 432, "back": 282, "keeper": 335}


def digest(file):
    return hashlib.sha256(file.read_bytes()).hexdigest()


def read_painting(raw, meta):
    source = raw / meta["file"]
    if digest(source) != meta["sha256"]:
        raise ValueError(f"Raw painting mismatch: {source}")
    with Image.open(source) as original:
        return original.convert("RGBA")


def pack(crop, target, out, method=6):
    alpha = crop.getchannel("A")
    bounds = alpha.point(lambda n: 255 if n >= 32 else 0).getbbox()
    min_alpha, max_alpha = alpha.getextrema()
    if not bounds or min_alpha != 0 or max_alpha < 225:
        raise ValueError(f"Missing transparent sprite: {out}")
    crop = crop.crop(bounds)
    height = round(crop.height * target / crop.width)
    crop = crop.resize((target, height), Image.Resampling.LANCZOS)
    crop.save(out, "WEBP", quality=88, method=method, exact=True)
    return {"path": f"art/dun/expeditions/{out.name}", "size": out.stat().st_size,
            "sha256": digest(out), "dimensions": list(crop.size)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("raw", type=Path)
    parser.add_argument("--out", type=Path, default=REPO / "game/art/dun/expeditions")
    parser.add_argument("--manifest", type=Path)
    parser.add_argument("--region", type=int, choices=range(2, 9))
    parser.add_argument("--links-only", action="store_true")
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    entries = []
    for sheet in json.loads(INPUTS.read_text(encoding="utf-8")):
        if args.region and sheet["region"] != args.region:
            continue
        region = sheet["region"]
        if not args.links_only:
            image = read_painting(args.raw, sheet)
            cuts = [0, *sheet["split"], image.width]
            for i, (face, target) in enumerate(WIDTHS.items()):
                edit = sheet.get("edits", {}).get(face)
                crop = read_painting(args.raw, edit) if edit else image.crop((cuts[i], 0, cuts[i + 1], image.height))
                entries.append(pack(crop, target, args.out / f"{region}-{face}.webp"))
        if "links" in sheet:
            link_set = sheet["links"]
            image = read_painting(args.raw, link_set)
            cuts = [0, *link_set["split"], image.width]
            for i in range(len(cuts) - 1):
                crop = image.crop((cuts[i], 0, cuts[i + 1], image.height))
                entries.append(pack(crop, 233, args.out / f"{region}-link-{i+1}.webp", method=4))
    if args.manifest:
        existing = json.loads(args.manifest.read_text(encoding="utf-8"))
        replace = {item["path"] for item in entries}
        entries += [item for item in existing if item["path"] not in replace]
        entries.sort(key=lambda x: x["path"])
        args.manifest.write_text(json.dumps(entries, indent=2) + "\n", encoding="utf-8", newline="\n")


if __name__ == "__main__":
    main()
