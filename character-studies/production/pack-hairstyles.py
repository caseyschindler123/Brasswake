"""Pack and install the full-figure painted hairstyle edits."""
import argparse
import hashlib
import importlib.util
import json
from pathlib import Path
import shutil

from everyday import FAMILIES, load_everyday, pack_doll, source_doll
from movement import HERE, STUDIES, SOURCE_VIEWS, frame_ids, load_fittings, original_frames, preview
from hairstyle_actions import ACTORS as ACTION_ACTORS, STATES, PHASES, actions, align

spec = importlib.util.spec_from_file_location("movement_packer", HERE / "pack-movement.py")
motion = importlib.util.module_from_spec(spec)
spec.loader.exec_module(motion)

ROOT = STUDIES.parent
PREFIX = "painted-cuts"
ACTORS = (("shoulder", "man"), ("long", "woman"))


def load_paths(catalog_path, archive):
    records = json.loads(catalog_path.read_text(encoding="utf8"))
    paths = {}
    for key, record in records.items():
        file = archive / record["file"]
        if file.name != record["file"] or hashlib.sha256(file.read_bytes()).hexdigest() != record["sha256"]:
            raise ValueError(f"Painting differs from recorded source: {key}")
        paths[key] = file
    return paths


def pack(catalog_path, archive, output, action_references, strict):
    paths = load_paths(catalog_path, archive)
    output.mkdir(parents=True, exist_ok=True)
    tunics = original_frames(STUDIES / "eight-way-painted/tunics.webp")
    fitted_originals = load_fittings()
    guides = motion.gait_feet_guides()
    original_palms, steel_palms = motion.load_palms()
    styles = {}
    for actor, (style, name) in enumerate(ACTORS):
        folder = output / style
        folder.mkdir(exist_ok=True)
        prefix = f"{PREFIX}/{style}"
        everyday, everyday_pins = load_everyday(motion.SCALE, motion.ORIGIN, strict, paths, (name,))
        banks, static, dolls = {}, {}, {}
        for outfit in FAMILIES:
            poses = {}
            for view in SOURCE_VIEWS:
                key = f"{name}-{outfit}-{view}"
                source = paths.get(key)
                if not source:
                    if strict:
                        raise ValueError(f"Missing full-figure motion sheet: {key}")
                    continue
                indices = frame_ids(name, view)
                references = [tunics[index] for index in indices]
                images = preview.registered_sources(source, references)
                for index, candidate in zip(indices, images, strict=True):
                    original = fitted_originals[outfit][index]
                    head = (*motion.crown(original), motion.SUBJECT_HEIGHTS[actor] * .12)
                    registered, _ = align(candidate, original, head, keep_ground=True)
                    poses[index] = registered
            if poses:
                if strict and len(poses) != 64:
                    raise ValueError(f"Incomplete direction or phase in {name}/{outfit}")
                palms = steel_palms if outfit in ("plate", "knight") else original_palms
                banks[outfit] = motion.pack_family(outfit, poses, palms, folder, foot_guides=guides,
                                                   haircut=style, prefix=prefix)
            for state in ("idle", "sit"):
                key = (outfit, state)
                if key in everyday:
                    static.setdefault(outfit, {})[state] = motion.pack_family(
                        outfit, everyday[key], everyday_pins[key], folder, state, haircut=style, prefix=prefix)
            key = f"{name}-{outfit}-doll"
            if key in paths:
                dolls[outfit] = pack_doll(source_doll(paths[key]), outfit, actor, folder,
                                          motion.shade_mask, motion.crown, haircut=style, prefix=prefix)
            elif strict:
                raise ValueError(f"Missing full-figure paper doll: {key}")
        styles[style] = {"banks": banks, "static": static, "dolls": dolls}
    if strict or action_references or any(key.startswith('guide-') for key in paths):
        for style in ACTION_ACTORS:
            folder = output / style
            folder.mkdir(exist_ok=True)
            style_data = styles.setdefault(style, {"banks": {}, "static": {}, "dolls": {}})
            style_data["actions"] = actions(style, paths, action_references, motion, folder, strict)
    packet = output / "styles.json"
    packet.write_text(json.dumps(styles, separators=(",", ":")) + "\n", encoding="utf8", newline="\n")
    return packet


def install(packet):
    source = packet.parent
    styles = json.loads(packet.read_text(encoding="utf8"))
    records = []
    if set(styles) != set(ACTION_ACTORS):
        raise ValueError("Can't install a partial hairstyle set")
    for style, data in styles.items():
        if style in dict(ACTORS) and any(set(data[part]) != set(FAMILIES) for part in ("banks", "static", "dolls")):
            raise ValueError(f"Can't install incomplete hairstyle {style}")
        action_sets = data.get("actions", {})
        if set(action_sets) != set(STATES) or any(len(phases) != 8 * PHASES for phases in action_sets.values()):
            raise ValueError(f"Can't install incomplete action paintings for {style}")
        names = {frame["file"] for frames in data["banks"].values() for frame in frames.values()}
        names.update(frame["file"] for states in data["static"].values() for frames in states.values() for frame in frames.values())
        names.update(doll["file"] for doll in data["dolls"].values())
        names.update(frame["file"] for phases in action_sets.values() for frame in phases.values())
        for file in sorted(names):
            path = Path(file)
            if path.parent.as_posix() != f"{PREFIX}/{style}":
                raise ValueError(f"Unexpected hairstyle atlas path: {file}")
            origin, target = source / style / path.name, ROOT / "game/art" / path
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(origin, target)
            content = origin.read_bytes()
            records.append(dict(path="art/" + file, size=len(content), sha256=hashlib.sha256(content).hexdigest()))
    index = ROOT / "game/src/artpaintedcuts.js"
    index.write_text("/* Generated by character-studies/production/pack-hairstyles.py. */\n"
                     "ArtData.twoBodyMovement.cuts = " + packet.read_text(encoding="utf8").strip() + ";\n",
                     encoding="utf8", newline="\n")
    manifest = ROOT / "arttools/packed_manifest.json"
    retained = [item for item in json.loads(manifest.read_text(encoding="utf8"))
                if not item["path"].startswith(f"art/{PREFIX}/")]
    manifest.write_text(json.dumps(sorted(retained + records, key=lambda item: item["path"]), indent=2) + "\n",
                        encoding="utf8", newline="\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("receipt", type=Path)
    parser.add_argument("archive", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--action-references", type=Path)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--partial", action="store_true")
    mode.add_argument("--install", action="store_true")
    args = parser.parse_args()
    result = pack(args.receipt, args.archive, args.output, args.action_references, strict=not args.partial)
    if args.install:
        install(result)
    print(result)
