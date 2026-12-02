"""Restore the reviewed Leather Cap and verify the packed silhouettes of all 36 views."""
import argparse
import hashlib
from io import BytesIO
import json
from pathlib import Path
import subprocess

from PIL import Image


ROOT = Path(__file__).resolve().parents[2]
HISTORICAL = "ff9a53bd36a6d56db5b472cd2fd5d9cded814ddd"
VIEW = "man-dark-doll"
KEY = VIEW + "-head-0"
HAIR = VIEW + "-shaggy-cap"
TILE_HASH = "0571587b0c52777d29e54d51cae140e08c7124dfe046593ead448104834bf5d9"
DATA = "game/src/artfittedidentities.js"


def unpack_module(text):
    return json.loads(text.split("=", 1)[1].strip().rstrip(";"))


def old_blob(path):
    return subprocess.check_output(["git", "-C", str(ROOT), "show", f"{HISTORICAL}:{path}"])


def tile(page, rect):
    x, y, w, h = rect[:4]
    return page.crop((x, y, x+w, y+h))


def validated_caps(meta, pages):
    fixtures = ROOT / "game/docs/character-assets/pilots/leather-cap-fixtures.md"
    data = json.loads(fixtures.read_text(encoding="utf-8").split("```json\n",1)[1].split("\n```",1)[0])
    assert len(data["cases"]) == 36
    for view, pair in data["cases"].items():
        profile = "-".join(view.split("-")[:2])
        rect = meta["items"][view+"-head-0"]
        piece = tile(pages[profile], rect)
        cell = Image.new("RGBA", (192,176))
        cell.alpha_composite(piece.resize(tuple(rect[6:]), Image.Resampling.BICUBIC), tuple(rect[4:6]))
        alpha = cell.getchannel("A").tobytes()
        expected = pair["old" if view==VIEW else "approved"]["alphaSha256"]
        if hashlib.sha256(alpha).hexdigest() != expected:
            raise ValueError(f"Packed silhouette differs from the reviewed reference for {view}")
        if view==VIEW:
            if hashlib.sha256(piece.tobytes()).hexdigest()!=TILE_HASH:
                raise ValueError("Historical cap paint differs")
            if sum(alpha[i]>=25 for i in data["earProbe"]["cellIndices"])!=107:
                raise ValueError("Historical ear coverage differs")


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--restore", action="store_true", help="replace only the dark man's frontal cap")
    args = ap.parse_args()
    encoded = (ROOT/DATA).read_text()
    meta = unpack_module(encoded)
    paths = {k:ROOT/"game/art"/v for k,v in meta["pages"].items()}
    pages = {k:Image.open(p).convert("RGBA") for k,p in paths.items()}
    if args.restore:
        historical = unpack_module(old_blob(DATA).decode())
        old_rect, rect = historical["items"][KEY], meta["items"][KEY]
        if old_rect[2:]!=rect[2:]:
            raise ValueError("Tile size or head registration changed; remeasure the cap before restoring")
        old_page = old_blob("game/art/"+historical["pages"]["man-dark"])
        chosen = tile(Image.open(BytesIO(old_page)).convert("RGBA"), old_rect)
        if hashlib.sha256(chosen.tobytes()).hexdigest()!=TILE_HASH:
            raise ValueError("Historical source paint does not match the reviewed tile")
        pages["man-dark"].paste(chosen, tuple(rect[:2]))
        hair = Image.open(Path(__file__).parent/"guides/cap-man-dark-doll-shaggy.png").convert("RGBA")
        if hashlib.sha256(hair.tobytes()).hexdigest()!="117e8fcdcf600b6cccb52c7eb8944afa911a80f490ac10bd8a58082f763ca296":
            raise ValueError("Reference cap-compressed lock changed")
        if HAIR not in meta["items"]:
            x,y=1,pages["man-dark"].height+1
            larger=Image.new("RGBA",(pages["man-dark"].width,y+hair.height+1))
            larger.paste(pages["man-dark"],(0,0))
            pages["man-dark"]=larger
            meta["items"][HAIR]=[x,y,60,68,66,22,60,68]
        pages["man-dark"].paste(hair,tuple(meta["items"][HAIR][:2]))
        validated_caps(meta, pages)
        pages["man-dark"].save(paths["man-dark"], "WEBP", lossless=True, exact=True, method=6)
        pages["man-dark"] = Image.open(paths["man-dark"]).convert("RGBA")
        (ROOT/DATA).write_text(encoded.split("=",1)[0]+"= "+json.dumps(meta,separators=(",",":"))+";\n")
    validated_caps(meta, pages)
    compressed=meta["items"][HAIR]
    if compressed[2:]!=[60,68,66,22,60,68] or hashlib.sha256(tile(pages["man-dark"],compressed).tobytes()).hexdigest()!="117e8fcdcf600b6cccb52c7eb8944afa911a80f490ac10bd8a58082f763ca296":
        raise ValueError("The selected dark male cap lost its registered compressed hair")
    print("36 packed Leather Caps match: historical dark male doll, 35 registered six-view refits.")


if __name__ == "__main__":
    main()
