"""Install the exact approved offshore catch and guide image pairs."""

import argparse
import hashlib
import io
import json
from pathlib import Path
import re

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
TOOLS = ROOT / "arttools"
SURFACES = {
    "catch": ("art/fishing/{name}.png", "PNG", [256, 160]),
    "guide": ("art/field-guide/fish.{name}.webp", "WEBP", [352, 352]),
}


def pack(approved_dir):
    source = json.loads((TOOLS / "central_lake_offshore_sources.json").read_text(encoding="utf-8"))
    manifest_path = TOOLS / "packed_manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    entries = {row["path"]: row for row in manifest}
    pending = {}
    files = {}
    decisions = source["decisions"]
    if len(decisions) != 7 or len({row["id"] for row in decisions}) != 7:
        raise ValueError("Expected seven separately identified approvals.")

    for row in decisions:
        identity = row["id"]
        if row["decision"] != "approved" or not re.fullmatch(r"fish-[a-z0-9-]+", identity):
            raise ValueError(f"Missing approval for {identity}.")
        digest = hashlib.sha256((row["catchSha256"] + row["guideSha256"]).encode("ascii")).hexdigest()
        if digest[:16] != row["revision"]:
            raise ValueError(f"Approval revision does not match both surfaces: {identity}.")

        name = identity.removeprefix("fish-")
        for surface, (pattern, format_name, dimensions) in SURFACES.items():
            asset = pattern.format(name=name)
            data = (approved_dir / Path(asset).name).read_bytes()
            sha = hashlib.sha256(data).hexdigest()
            if sha != row[surface + "Sha256"]:
                raise ValueError(f"Approved hash changed: {asset}.")
            with Image.open(io.BytesIO(data)) as image:
                if (image.format != format_name or image.mode != "RGBA" or list(image.size) != dimensions
                        or image.getchannel("A").getextrema() != (0, 255)):
                    raise ValueError(f"Wrong dimensions, format or alpha: {asset}.")
            item = {"path": asset, "size": len(data), "sha256": sha, "dimensions": dimensions}
            target = ROOT / "game" / asset
            if (asset in entries and item != entries[asset]) or (target.exists() and target.read_bytes() != data):
                raise ValueError(f"Existing packed asset differs: {asset}.")
            files[target] = data
            if asset not in entries:
                pending[asset] = item

    ordered = sorted(pending, reverse=True)
    output = []
    for row in manifest:
        if row["path"].startswith(("art/field-guide/", "art/fishing/", "art/fonts/")):
            while ordered and ordered[-1] < row["path"]:
                output.append(pending[ordered.pop()])
        output.append(row)
    if ordered:
        raise ValueError("Missing fishing and field-guide groups in the packed manifest.")
    for path, data in files.items():
        if not path.exists():
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
    if pending:
        manifest_path.write_text(json.dumps(output, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Verified {len(files)} approved images, with {len(pending)} new packed entries.")


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--approved-dir", required=True, type=Path)
    pack(cli.parse_args().approved_dir)
