"""Pack Brasswake field guide illustrations from the retained source PNGs."""

import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image, ImageDraw


HERE = Path(__file__).resolve().parent
GAME = HERE.parent / "game"


def read_json(name):
    return json.loads((HERE / name).read_text(encoding="utf-8"))


def verified_source(raw_dir, entry):
    raw = raw_dir / entry["file"]
    if hashlib.sha256(raw.read_bytes()).hexdigest() != entry["sha256"]:
        raise ValueError(f"Source hash changed: {raw.name}")
    return Image.open(raw).convert("RGB")


def default_box(image, index):
    half_width, half_height = image.width // 2, image.height // 2
    x, y = (index % 2) * half_width, (index // 2) * half_height
    inset = max(2, min(half_width, half_height) // 100)
    return (x + inset, y + inset, x + half_width - inset, y + half_height - inset)


def contact_sheet(images, out_dir, family):
    label_width, row_height = 193, 102
    preview = Image.new("RGB", (label_width * 4, row_height * ((len(images) + 3) // 4)), "#25332b")
    draw = ImageDraw.Draw(preview)
    for i, (label, image) in enumerate(images):
        x, y = i % 4 * label_width + 2, i // 4 * row_height + 2
        for shift, size in ((0, 46), (51, 80)):
            preview.paste(image.resize((size, size), Image.Resampling.LANCZOS), (x + shift, y))
        draw.text((x, y + 83), label, fill="#f0e4ce")
    out_dir.mkdir(parents=True, exist_ok=True)
    preview.save(out_dir / f"field-guide-{family}.png")


def pack(raw_dir, out_dir, contact_dir=None, selected=None):
    plan = read_json("field_guide_plate_plan.json")
    receipts = read_json("field_guide_plate_sources.json")
    expected = {plate["id"] for sheet in plan["sheets"] for plate in sheet["plates"]}
    packed = set()
    contact = {}

    for sheet in plan["sheets"]:
        sheet_id = sheet["sheet"]
        if selected and sheet_id not in selected:
            continue
        source = receipts["sheets"][sheet_id]
        image = verified_source(raw_dir, source)
        for i, plate in enumerate(sheet["plates"]):
            identity = plate["id"]
            override = receipts.get("overrides", {}).get(identity)
            if override:
                revision = verified_source(raw_dir, override)
                cut = revision.crop(tuple(override["box"]))
            else:
                box = source.get("boxes", {}).get(identity, default_box(image, i))
                cut = image.crop(tuple(box))
            resized = cut.resize(tuple(plan["proposedPlatePx"]), Image.Resampling.LANCZOS)
            target = out_dir / Path(plate["proposedFile"]).name
            target.parent.mkdir(parents=True, exist_ok=True)
            resized.save(target, "WEBP", quality=90, method=6, exact=True)
            with Image.open(target) as final:
                contact.setdefault(identity.split(".", 1)[0], []).append((plate["name"], final.copy()))
            packed.add(identity)
    if not selected and packed != expected:
        raise ValueError("Packed plates differ from the catalog.")
    if contact_dir:
        for family, images in contact.items():
            for start in range(0, len(images), 16):
                batch = images[start:start + 16]
                contact_sheet(batch, contact_dir, f"{family}-{start // 16 + 1:02d}")
    return len(packed)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--raw-dir", type=Path, required=True)
    parser.add_argument("--out-dir", type=Path, default=GAME / "art" / "field-guide")
    parser.add_argument("--contacts", type=Path)
    parser.add_argument("--only", nargs="+", help="Pack only these named source sheets for review.")
    args = parser.parse_args()
    print(f"Packed {pack(args.raw_dir, args.out_dir, args.contacts, args.only)} guide plates.")


if __name__ == "__main__":
    main()
