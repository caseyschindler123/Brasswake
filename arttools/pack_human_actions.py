"""Pack registered source paintings and semantic masks for human world actions."""
import argparse
from collections import deque
import hashlib
from io import BytesIO
import json
import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter
from fit_human_action_materials import fitted_robe, leather_and_mail, plate_finish

ROOT = Path(__file__).resolve().parents[1]
COLOR = (0, 0, 0, 0)
SEMANTICS = {"cloth": 1, "leather": 2, "plate": 3, "skin": 4,
             "hair": 10, "gloves": 8, "boots": 9, "trim": 7}
COMBAT_ACTIONS = ("swing", "thrust", "swingtwo", "thrusttwo", "bow", "crossbow",
                  "cast", "book", "unarmed", "block", "hit", "fall")
FISHING_ACTIONS = ("fishCast", "fishHook", "fishReel")
OUTFITS = ("tunic", "robe", "leather", "mail", "plate", "knight")
SOCKETS = ("head", "collar", "torso", "waist",
           "leftShoulder", "leftElbow", "leftForearm", "leftPalm", "leftFoot",
           "rightShoulder", "rightElbow", "rightForearm", "rightPalm", "rightFoot")


def action_bearings(sheet, action):
    mirrors = sheet.get("mirrors", [])
    if action in FISHING_ACTIONS and not sheet.get("fishingMirrorProof"):
        mirrors = []
    return [sheet["bearing"], *mirrors]


def coverage(manifest, requested_fishing=False):
    keys = set()
    for sheet in manifest["sheets"]:
        for action in sheet["actions"]:
            for bearing in action_bearings(sheet, action):
                key = (sheet["body"], sheet["outfit"], bearing, action)
                if key in keys:
                    raise ValueError(f"Repeated action coverage: {key}")
                keys.add(key)
    for body,outfit,bearing,action in list(keys):
        if outfit == "tunic" and action in COMBAT_ACTIONS:
            for fitted,rule in manifest.get("fittedMaterials",{}).get(body,{}).items():
                if (bearing in rule.get("bearings",range(8)) and
                    action not in rule.get("excludeActions",[])):
                    keys.add((body,fitted,bearing,action))
        if manifest.get("sharedPlateFinish") and outfit in ("plate","knight") and action in COMBAT_ACTIONS:
            other="knight" if outfit=="plate" else "plate"
            keys.add((body,other,bearing,action))
    missing = {}
    required = COMBAT_ACTIONS + FISHING_ACTIONS if requested_fishing else COMBAT_ACTIONS
    for action in required:
        missing[action] = [
            f"{body}/{outfit}/{bearing}" for body in ("man", "woman")
            for outfit in OUTFITS for bearing in range(8)
            if (body, outfit, bearing, action) not in keys
        ]
    for action in ("drillJab", "drillHit"):
        missing[action] = [f"{body}/tunic/{bearing}" for body in ("man", "woman")
                           for bearing in (2, 6) if (body, "tunic", bearing, action) not in keys]
    return missing


def colors(image):
    channels = len(image.getbands())
    pixels = image.tobytes()
    return zip(*(pixels[channel::channels] for channel in range(channels)))


def extract(image, rect, matte):
    art = image.crop(rect)
    if matte:
        cleaned = []
        for r, g, b, a in colors(art):
            whiteness = min(r, g, b)
            key = min(1, max(0, (whiteness - 165) / 55)) * min(1, max(0, (42 - max(r, g, b) + whiteness) / 24))
            cleaned.append((r, g, b, round(a * (1 - key))))
        art.putdata(cleaned)
    alpha = art.getchannel("A").point(lambda a: a if a >= 24 else 0)
    art.putalpha(alpha)
    bounds = alpha.getbbox()
    if not bounds:
        raise ValueError(f"Empty source cel at {rect}")
    return art.crop(bounds), (rect[0] + bounds[0], rect[1] + bounds[1])


def connected_opaque_pixels(alpha, start):
    width, height = alpha.size
    if not (0 <= start[0] < width and 0 <= start[1] < height) or not alpha.getpixel(start):
        return set()
    seen = {start}
    pending = deque([start])
    while pending:
        x, y = pending.popleft()
        for point in ((x-1,y), (x+1,y), (x,y-1), (x,y+1)):
            u, v = point
            if 0 <= u < width and 0 <= v < height and point not in seen and alpha.getpixel(point):
                seen.add(point)
                pending.append(point)
    return seen


def cel(image, entry, defaults):
    art, (cx, cy) = extract(image, entry["rect"], defaults.get("matte", False))
    anchor_x, anchor_y = entry["ground"]
    scale = defaults["scale"]
    width, height = (max(1, round(n * scale)) for n in art.size)
    offset = [128 + round((cx - anchor_x) * scale), 128 + round((cy - anchor_y) * scale)]
    def point(p):
        return [round(128 + (p[0] - anchor_x) * scale, 2),
                round(128 + (p[1] - anchor_y) * scale, 2)]

    mask = Image.new("RGB", art.size)
    d = ImageDraw.Draw(mask)
    base = defaults["material"]
    d.rectangle((0, 0, *art.size), fill=(24 * SEMANTICS[base], 0, 24 * SEMANTICS[base]))
    for material, points in entry["masks"]:
        mid = SEMANTICS[material] * 24
        d.polygon([(x - cx, y - cy) for x, y in points], fill=(mid, 0, mid if material != "hair" else 168))
    if defaults.get("protectGoldTrim"):
        owners = list(colors(mask))
        for i, (r, g, b, a) in enumerate(colors(art)):
            if a and owners[i][0] == 72 and r > 110 and r-g > 10 and g-b > 20:
                owners[i] = (168, 0, 168)
        mask.putdata(owners)
    mask = mask.resize((width, height), Image.Resampling.NEAREST)
    art = art.resize((width, height), Image.Resampling.LANCZOS)
    mask.putalpha(art.getchannel("A"))
    alpha = art.getchannel("A")
    opaque = alpha.point(lambda a: 255 if a >= 128 else 0)

    def local(p):
        return (round((p[0] - cx) * scale), round((p[1] - cy) * scale))

    connected = connected_opaque_pixels(opaque, local(entry["sockets"]["torso"][:2]))
    for label in ("rightPalm", "leftPalm", "torso", "rightShoulder", "leftShoulder"):
        u, v = local(entry["sockets"][label][:2])
        if (u, v) not in connected or not opaque.getpixel((u, v)):
            raise ValueError(f"{entry['rect']} {label} is outside the connected body alpha at {u,v}")
        semantic = mask.getpixel((u, v))[0] // 24
        allowed = [4, 8] if label.endswith("Palm") else [1, 2, 3, 7]
        if label in entry.get("occludedShoulders", []):
            allowed += [4, 8, 10]
        if semantic not in allowed:
            raise ValueError(f"{entry['rect']} {label} has material {semantic}")

    sockets = {}
    for label in ("leftFoot", "rightFoot"):
        if label not in entry["sockets"]:
            raise ValueError(f"{defaults['id']} {entry['rect']} is missing the {label} attachment")
    for label, (x, y, depth) in entry["sockets"].items():
        sockets[label] = {"p": point([x, y]), "depth": depth}
    angle = math.radians(entry.get("blade", 0))
    sockets["rightPalm"]["axis"] = [round(math.sin(angle), 5), round(-math.cos(angle), 5)]
    top_x, top_y = point(entry["crown"][:2])
    meta = {"offset": offset, "origin": [128,128],
            "head": [top_y, top_x, defaults["headWidth"]],
            "sockets": sockets, "gaitState": "action",
            "integratedHair": True, "fittedBody": True, "illustratedAction": True,
            "supports": [point(p) for p in entry["feet"]]}
    for optional in ("weaponView", "drawnString", "archeryGrip", "headSeat"):
        if optional in entry:
            meta[optional] = entry[optional]
    return art, mask, meta


def reflection(frame):
    def across(point):
        return [256 - point[0], point[1]]

    sockets = {}
    for label, socket in frame["sockets"].items():
        # Mirroring an unarmed pose reverses its lead hand.
        mirrored = label.replace("left", "right") if label.startswith("left") else label.replace("right", "left")
        result = {**socket, "p": across(socket["p"])}
        if "axis" in socket:
            x, y = socket["axis"]
            result["axis"] = [-x, y]
        sockets[mirrored] = result
    x, y = frame["offset"]
    top, head_x, head_width = frame["head"]
    mirrored = {**frame, "mirror": True, "offset": [256 - x - frame["r"][2], y],
            "head": [top, 256 - head_x, head_width], "sockets": sockets,
            "supports": [across(point) for point in frame["supports"]]}
    if "archeryGrip" in frame:
        mirrored["archeryGrip"] = "leftPalm" if frame["archeryGrip"] == "rightPalm" else "rightPalm"
    return mirrored


def stage_page(game, pages, name, cels):
    page_width = max(art.width for art, _, _ in cels) * 2
    page_height = sum(art.height for art, _, _ in cels)
    if page_width * page_height * 4 > 8 * 1024 * 1024:
        raise ValueError(f"Decoded action page exceeds 8 MiB: {name}")
    page = Image.new("RGBA", (page_width, page_height), COLOR)
    file = f"human-actions/{name}.webp"
    y = 0
    frames = []
    for art, mask, meta in cels:
        page.paste(art, (0,y))
        page.paste(mask, (art.width,y))
        frames.append({**meta, "file":file, "r":[0,y,art.width,art.height],
                       "m":[art.width,y,art.width,art.height]})
        y += art.height
    output = game / "art" / file
    if output in pages:
        raise ValueError(f"Duplicate output page: {file}")
    packed = BytesIO()
    page.save(packed, format="WEBP", lossless=True, method=6)
    pages[output] = packed.getvalue()
    return frames


def registered_actions(index, sheet, outfit, frames, actions, derived=False):
    for action, phase in actions.items():
        if len(phase) != 12:
            raise ValueError(f"{sheet['id']}/{action} requires twelve slot assignments")
        if any(not 0 <= i < len(frames) for i in phase):
            raise ValueError(f"Invalid action coverage: {sheet['id']}/{action}")
        for bearing in action_bearings(sheet, action):
            key = f"{sheet['body']}/{outfit}/{bearing}/{action}"
            if key in index:
                if derived:
                    continue
                raise ValueError(f"Repeated action coverage: {key}")
            index[key] = ([frames[i] for i in phase] if bearing == sheet["bearing"]
                          else [reflection(frames[i]) for i in phase])


def material_reference(root, rule):
    path=root/rule["source"]
    if hashlib.sha256(path.read_bytes()).hexdigest()!=rule["sha256"]:
        raise ValueError(f"Material source hash mismatch: {path.name}")
    with Image.open(path) as image:
        paint=image.convert("RGBA")
    if "outline" in rule:
        trace=Image.new("L",paint.size)
        ImageDraw.Draw(trace).polygon(rule["outline"],fill=255)
        paint.putalpha(Image.composite(paint.getchannel("A"),Image.new("L",paint.size),trace))
        return paint.crop(paint.getbbox())
    paint=paint.crop(rule["rect"])
    if rule.get("blueFabric"):
        trace=Image.new("L",paint.size)
        trace.putdata([255 if a and b-r>=2 and b-g>=-1 else 0 for r,g,b,a in colors(paint)])
        points={(x,y) for y in range(trace.height) for x in range(trace.width)
                if trace.getpixel((x,y))}
        components=[]
        while points:
            region=connected_opaque_pixels(trace,next(iter(points)))
            points.difference_update(region)
            components.append(region)
        components.sort(key=len,reverse=True)
        trace=Image.new("L",paint.size)
        for region in components:
            if len(region)<len(components[0])*.16:
                break
            for point in region:
                trace.putpixel(point,255)
        trace=trace.filter(ImageFilter.MaxFilter(11))
        paint.putalpha(Image.composite(paint.getchannel("A"),Image.new("L",paint.size),trace))
        if not paint.getbbox():
            raise ValueError(f"Empty cloth panel: {path.name} {rule['rect']}")
        paint=paint.crop(paint.getbbox())
    return paint


def encode_geometry(frame):
    sockets = []
    for key in SOCKETS:
        socket = frame["sockets"].get(key)
        if socket is None:
            sockets.append(None)
        else:
            sockets.append([*socket["p"], socket["depth"], *socket.get("axis", [])])
    geometry = [frame["offset"], frame["head"], frame["supports"], sockets,
                frame.get("weaponView"), frame.get("drawnString"), frame.get("mirror"),
                frame.get("archeryGrip"), frame.get("headSeat")]
    while geometry[-1] is None:
        geometry.pop()
    return json.dumps(geometry, separators=(",", ":"))


def pack(source_root, receipt, game):
    manifest = json.loads(receipt.read_text(encoding="utf-8"))
    index = {}
    records = {}
    geometry = []
    geometry_ids = {}
    files = []
    file_ids = {}
    game_art = game / "art" / "human-actions"
    game_art.mkdir(parents=True, exist_ok=True)
    pages = {}
    references = {}
    for body, variants in manifest.get("fittedMaterials", {}).items():
        for outfit, rule in variants.items():
            paint={int(bearing):material_reference(source_root,panel)
                   for bearing,panel in rule["panels"].items()} if "panels" in rule else material_reference(source_root,rule)
            references[body,outfit] = paint,rule
    fits = []
    plated = []
    for sheet in manifest["sheets"]:
        path = source_root / sheet["source"]
        digest = hashlib.sha256(path.read_bytes()).hexdigest()
        if digest != sheet["sha256"]:
            raise ValueError(f"Source hash mismatch: {path.name}")
        with Image.open(path) as source:
            if source.mode != "RGBA":
                raise ValueError(f"Source requires PNG alpha: {path.name}")
            cels = [cel(source, frame, sheet) for frame in sheet["cels"]]
        frames = stage_page(game,pages,sheet["id"],cels)
        registered_actions(index,sheet,sheet["outfit"],frames,sheet["actions"])
        if sheet["outfit"]=="tunic":
            fits.append((sheet,cels))
        if sheet["outfit"] in ("plate","knight"):
            plated.append((sheet,cels))
    if manifest.get("sharedPlateFinish"):
        for sheet,cels in plated:
            body=sheet["body"]
            directions=[sheet["bearing"],*sheet.get("mirrors",[])]
            outfit="knight" if sheet["outfit"]=="plate" else "plate"
            actions={action:phase for action,phase in sheet["actions"].items()
                     if action in COMBAT_ACTIONS
                     and any(f"{body}/{outfit}/{direction}/{action}" not in index for direction in directions)}
            if actions:
                finishes=[(*plate_finish(art,mask,outfit),meta) for art,mask,meta in cels]
                frames=stage_page(game,pages,f"{sheet['id']}-{outfit}-finish",finishes)
                registered_actions(index,sheet,outfit,frames,actions,derived=True)
    for sheet,cels in fits:
        for (body,outfit),(reference,rule) in references.items():
            if body!=sheet["body"]:
                continue
            directions=[sheet["bearing"],*sheet.get("mirrors",[])]
            if not all(direction in rule.get("bearings",range(8)) for direction in directions):
                continue
            actions={action:phase for action,phase in sheet["actions"].items()
                     if action in COMBAT_ACTIONS and action not in rule.get("excludeActions",[])
                     and any(f"{body}/{outfit}/{direction}/{action}" not in index for direction in directions)}
            if actions:
                fitted=[]
                for art,mask,meta in cels:
                    if outfit=="robe":
                        fitted.append(fitted_robe(art,mask,meta,reference[sheet["bearing"]]))
                    else:
                        paint,matte=leather_and_mail(art,mask,meta,sheet["bearing"],outfit,reference)
                        fitted.append((paint,matte,meta))
                frames=stage_page(game,pages,f"{sheet['id']}-{outfit}-fit",fitted)
                registered_actions(index,sheet,outfit,frames,actions,derived=True)
    for key, frames in index.items():
        family, action = key.rsplit("/", 1)
        page = records.setdefault(family, {"poses": [], "actions": {}})
        poses = page["poses"]
        slots = []
        for frame in frames:
            encoded = encode_geometry(frame)
            if encoded not in geometry_ids:
                geometry_ids[encoded] = len(geometry)
                geometry.append(encoded)
            file = frame["file"]
            if file not in file_ids:
                file_ids[file] = len(files)
                files.append(file)
            _, y, width, height = frame["r"]
            pose = [geometry_ids[encoded],file_ids[file],y,width,height]
            if pose not in poses:
                poses.append(pose)
            slots.append(poses.index(pose))
        page["actions"][action] = slots
    # Parse geometry only when an actor first needs that body, outfit and bearing.
    lazy = {key: json.dumps(page, separators=(",", ":")) for key, page in records.items()}
    for output, contents in pages.items():
        output.write_bytes(contents)
    for obsolete in game_art.glob("*.webp"):
        if obsolete not in pages:
            obsolete.unlink()
    (game / "src" / "arthumanactions.js").write_text(
        "/* Generated by arttools/pack_human_actions.py. */\n"
        + "ArtData.illustratedHumanActions="
        + json.dumps({"pages":lazy,"files":files,"geometry":geometry,"sockets":SOCKETS}, separators=(",", ":")) + ";\n",
        encoding="utf-8")
    return pages.keys()


def update_integrity_manifest(game, packed):
    path = game.parent / "arttools" / "packed_manifest.json"
    records = json.loads(path.read_text(encoding="utf-8"))
    records = [record for record in records if not record["path"].startswith("art/human-actions/")]
    for output in sorted(packed):
        name = output.relative_to(game).as_posix()
        with Image.open(output) as image:
            records.append({"path": name, "size": output.stat().st_size,
                            "sha256": hashlib.sha256(output.read_bytes()).hexdigest(),
                            "dimensions": list(image.size)})
    path.write_text(json.dumps(records, indent=2) + "\n", encoding="utf-8", newline="\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source_root", type=Path)
    parser.add_argument("receipt", type=Path)
    parser.add_argument("--update-manifest", action="store_true",
                        help="Register only the human-action pages this recipe owns")
    parser.add_argument("--require-complete", action="store_true",
                        help="Require every production combat and drill key before packing")
    parser.add_argument("--require-fishing", action="store_true",
                        help="Require fishing cast, hook, and reel fits for both bodies, all outfits, and all bearings")
    parser.add_argument("--coverage", type=Path, help="Write missing body, outfit and bearing keys to JSON")
    args = parser.parse_args()
    game = ROOT / "game"
    missing = coverage(json.loads(args.receipt.read_text(encoding="utf-8")), args.require_fishing)
    if args.coverage:
        args.coverage.write_text(json.dumps(missing, indent=2) + "\n", encoding="utf-8")
    required = FISHING_ACTIONS if args.require_fishing and not args.require_complete else missing
    if (args.require_complete or args.require_fishing) and any(missing[action] for action in required):
        counts = ", ".join(f"{action}: {len(missing[action])}" for action in required if missing[action])
        parser.error(f"Missing action coverage ({counts})")
    pages = pack(args.source_root, args.receipt, game)
    if args.update_manifest:
        update_integrity_manifest(game, pages)
