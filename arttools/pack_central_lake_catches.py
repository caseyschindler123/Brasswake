"""Register Casey's exact, approved Central Lake catch PNGs."""

import argparse
import hashlib
import json
from pathlib import Path
import re
import struct


TOOLS = Path(__file__).resolve().parent
ROOT = TOOLS.parent
FISH_FOLDER = "art/fishing/"


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def pack(source_dir):
    receipt = json.loads((TOOLS / "central_lake_catch_sources.json").read_text(encoding="utf-8"))
    decisions = receipt["decisions"]
    if len(decisions) != 52 or len({row["id"] for row in decisions}) != 52:
        raise ValueError("Expected 52 distinct approved catch identities.")

    manifest_path = TOOLS / "packed_manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    previous = {row["path"]: row for row in manifest}
    approved = {}
    for row in decisions:
        identity = row["id"]
        if row["decision"] != "approved" or not re.fullmatch(r"fish-[a-z0-9-]+", identity):
            raise ValueError(f"Missing exact approval for {identity}.")
        name = identity.removeprefix("fish-") + ".png"
        contents = (source_dir / (identity + ".png")).read_bytes()
        if (contents[:16] != b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR"
            or tuple(struct.unpack_from(">IIBB", contents, 16)) != (256, 160, 8, 6)
            or sha256(contents) != row["imageSha256"]):
            raise ValueError(f"Approved RGBA PNG failed its receipt: {identity}.")
        if sha256((ROOT / row["source"]).read_bytes()) != row["sourceSha256"]:
            raise ValueError(f"Guide painting changed: {identity}.")
        asset = FISH_FOLDER + name
        record = {"path": asset, "size": len(contents), "sha256": row["imageSha256"], "dimensions": [256, 160]}
        target = ROOT / "game" / asset
        if (asset in previous and previous[asset] != record) or (target.exists() and target.read_bytes() != contents):
            raise ValueError(f"Refusing to replace a different packed asset: {asset}.")
        approved[asset] = (record, target, contents)

    missing = {name: payload[0] for name, payload in approved.items() if name not in previous}
    paths = sorted(missing, reverse=True)
    updated = []
    for entry in manifest:
        if entry["path"].startswith(FISH_FOLDER) or entry["path"].startswith("art/fonts/"):
            while paths and paths[-1] < entry["path"]:
                updated.append(missing[paths.pop()])
        updated.append(entry)
    if paths:
        raise ValueError("Could not locate the fishing asset group in the packed manifest.")
    for _, target, contents in approved.values():
        if not target.exists():
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(contents)
    if updated != manifest:
        manifest_path.write_text(json.dumps(updated, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Verified {len(approved)} approved catch PNGs and registered {len(missing)} new packed entries.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--approved-dir", type=Path, required=True)
    pack(parser.parse_args().approved_dir)
