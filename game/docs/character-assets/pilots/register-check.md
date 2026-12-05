# Replay the register audit

Save the Python block as `register_check.py`. From the repository root run `python register_check.py game/docs/character-assets`. To compare with a gallery snapshot, save the current public `/ledger.json` from the approval site and provide its path as a second argument. This reads only files and uses the same section index as the phone browser. It also checks the production primary-item IDs and pivots against the shipped hand index, plus register coverage in the supplied phone catalog.

A different or missing review revision prints the asset, registered proof and current gallery revision, then returns a nonzero status. Inspect the actual change. A superseded revision can be deliberately retained as historical evidence. Updating its ID alone would lose the scope of Casey’s decision. This comparison does not read private decisions, certify approval, verify local archive availability or check rendered pixels.

```python
"""Check the register against its linked files and an optional current gallery export."""
import argparse
import hashlib
import json
import re
from collections import Counter
from pathlib import Path


def blocks(path):
    content = path.read_text(encoding="utf-8")
    return [json.loads(block) for block in re.findall(r"^```json\n(.*?)\n```", content, re.M | re.S)]


def audit(root, catalog):
    readme = (root / "README.md").read_text(encoding="utf-8")
    sections = sorted(set(re.findall(r"\]\(([a-z]+\.md)\)", readme)) - {"sources.md"})
    if not sections:
        raise ValueError("No asset sections discovered in README")
    sources, = blocks(root / "sources.md")
    for key, receipt in sources.items():
        if not receipt.get("source") or not re.fullmatch(r"[0-9a-f]{64}", receipt.get("sha256", "")):
            raise ValueError(f"Incomplete source receipt: {key}")
    project = root.resolve().parents[2]
    hand_text = (project / "game/src/artpaperhand.js").read_text(encoding="utf-8")
    armory_text = (project / "game/src/artreviewedarmory.js").read_text(encoding="utf-8")
    weapons = json.loads(hand_text.split("ArtData.paperHand =", 1)[1].strip().rstrip(";"))["weapons"]
    armory = json.loads(armory_text.split("ArtData.reviewedArmory=", 1)[1].strip().rstrip(";"))["entries"]
    weapon_ids = set()
    for key, filename in (("equippedPaperHand", "artpaperhand.js"), ("fittedIdentity", "artfittedidentities.js"),
                          ("packedGear", "artpaintedgear.js"), ("gaitMaterials", "artbodymaterials.js")):
        contents = (project / "game/src" / filename).read_text(encoding="utf-8").encode("utf-8")
        if hashlib.sha256(contents).hexdigest() != sources[key]["sha256"]:
            raise ValueError(f"{filename}: packed register source has changed; reconcile the affected fits")
    ledger = None
    if catalog:
        snapshot = json.loads(catalog.read_text(encoding="utf-8-sig"))
        cards = snapshot["items"]
        ledger = {card["id"]: card["rev"] for card in cards}
        requests = {card["id"] for card in cards if card.get("needsProof")}
        if len(ledger) != len(cards):
            raise ValueError("Duplicate catalog item")
    ids, fits, counts = set(), set(), Counter()
    for section in sections:
        records = blocks(root / section)
        if not records:
            raise ValueError(f"Empty section: {section}")
        for record in records:
            key = record["id"]
            if key in ids or record["group"] != Path(section).stem:
                raise ValueError(f"Duplicate or misplaced asset: {key}")
            ids.add(key)
            runtime_id = record["spec"].get("runtimeId")
            if runtime_id in weapons or "frontalGrip" in record["spec"]:
                item = weapons[runtime_id]
                fitted = record["spec"]["frontalGrip"]
                side = "left" if item["side"] else "right"
                if (runtime_id in weapon_ids or key != "gear/" + armory[runtime_id]["study"]
                        or fitted != {"normalizedPivot": item["pivot"], "anatomicalHand": side, "angleRadians": 0}
                        or "measurements/frontal-equipped-grip.md" not in record["fits"]):
                    raise ValueError(f"{key}: stale or ambiguous production grip")
                weapon_ids.add(runtime_id)
            for field in ("fits", "sources", "requires", "review"):
                if not isinstance(record[field], list):
                    raise ValueError(f"{key}: expected list for {field}")
            if not record.get("title") or not isinstance(record.get("spec"), dict):
                raise ValueError(f"{key}: incomplete specification")
            if set(record["sources"]) - sources.keys():
                raise ValueError(f"{key}: unknown source")
            if record.get("gap"):
                counts["declared gaps"] += 1
            for fit in record["fits"]:
                if fit not in fits and not blocks(root / fit):
                    raise ValueError(f"{key}: no readable measurements in {fit}")
                fits.add(fit)
            if record["group"] == "gait" and ("gaitMaterials" not in record["sources"]
                    or "measurements/gait-arm-materials.md" not in record["fits"]):
                raise ValueError(f"{key}: missing skin and sleeve registration")
            if ledger is not None:
                linked = set(snapshot["assetIndex"].get(key, []))
                pinned = {p["id"] for p in record["review"]}
                missing = linked - requests - pinned
                if missing:
                    raise ValueError(f"{key}: unregistered gallery proofs {sorted(missing)}")
                if linked & requests and not record.get("gap"):
                    raise ValueError(f"{key}: missing evidence needs a declared gap")
            for proof in record["review"]:
                item, revision = proof["id"], proof["revision"]
                if not item or not revision:
                    raise ValueError(f"{key}: incomplete proof reference")
                if ledger is None:
                    counts["unchecked references"] += 1
                elif ledger.get(item) == revision:
                    counts["matched references"] += 1
                else:
                    counts["different or missing references"] += 1
                    print(f"{key}: {item}@{revision}, gallery={ledger.get(item)}")
    if weapon_ids != set(weapons):
        raise ValueError(f"Equipped primary IDs missing from register: {set(weapons) - weapon_ids}")
    if ledger is not None:
        index = snapshot["assetIndex"]
        if set(index) != ids or any(not refs or set(refs) - ledger.keys() for refs in index.values()):
            raise ValueError("Phone assetIndex differs from the register or has unresolved cards")
    print(f"{len(ids)} assets; {len(fits)} fit files; {len(sources)} source keys; {dict(counts)}")
    return bool(counts["different or missing references"])


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("register", type=Path)
    parser.add_argument("catalog", type=Path, nargs="?")
    args = parser.parse_args()
    raise SystemExit(audit(args.register, args.catalog))
```
