"""Restore the original registered Cloth Hood from the four-headwear fitting archive."""
import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def read_page(directory, file, expected):
    path = directory / file
    if digest(path) != expected:
        raise ValueError(f"Source checksum mismatch for {path}")
    with Image.open(path) as image:
        return image.convert("RGBA")


def crop(image, rect):
    x, y, w, h = rect
    return image.crop((x, y, x+w, y+h))


def rear_drape(tile, offset, shoulder):
    """Bend only the lower folds down and in along the wearer's shoulder."""
    dx, dy = offset
    width, height = tile.size
    # Read the two shoulder edges on the same registered plane as the hood.
    hem_y = dy + height - 1
    left, right = shoulder["edges"][hem_y - shoulder["firstY"]]
    center = (left + right) / 2
    start = dy + height * .64
    end = dy + height * .87
    yy, xx = np.mgrid[:176, :192]
    # Fit to the inner shoulder, allowing the painted pauldrons to show at the ends.
    lscale = min(1, (center-left-5) / (center-dx))
    rscale = min(1, (right-center-5) / (dx+width-1-center))
    fullness = np.clip((yy-start)/(end-start),0,1)
    fullness = fullness**2*(3-2*fullness)
    scale = 1 - fullness*(1-np.where(xx<center,lscale,rscale))
    ox = center + (xx-center)/scale
    distance = np.where(ox<center,(center-ox)/(center-dx),(ox-center)/(dx+width-1-center))
    drop = height*.20*np.clip(distance,0,1)**1.65
    # Invert the vertical stretch below the neck to preserve the original crown.
    oy = yy - np.clip((yy-start)/(end+drop-start),0,1)*drop
    painted = np.asarray(tile.convert('RGBa'))
    x = np.clip(ox-dx,0,width-1)
    y = np.clip(oy-dy,0,height-1)
    ix, iy = x.astype(int), y.astype(int)
    fx, fy = (x-ix)[:,:,None], (y-iy)[:,:,None]
    ix1, iy1 = np.minimum(ix+1,width-1), np.minimum(iy+1,height-1)
    pixels = ((1-fy)*((1-fx)*painted[iy,ix]+fx*painted[iy,ix1])+
              fy*((1-fx)*painted[iy1,ix]+fx*painted[iy1,ix1]))
    pixels[(ox<dx)|(ox>dx+width-1)|(oy<dy)|(oy>dy+height-1)] = 0
    image = Image.fromarray(pixels.round().astype('uint8'),'RGBa').convert('RGBA')
    # Keep the archived color and alpha exact through the upper hood.
    rows = int(start)-dy+1
    image.paste(tile.crop((0,0,width,rows)),(dx,dy))
    # The measured pauldron face begins at registration row 123. At every
    # opaque hem column in that region, require actual shoulder underneath.
    alpha = np.asarray(image.getchannel("A"))
    contacts = 0
    for column in range(image.width):
        ink = np.flatnonzero(alpha[:,column] > 128)
        if not len(ink) or ink[-1] < 123:
            continue
        index = ink[-1]-shoulder["firstY"]
        if 0 <= index < len(shoulder["edges"]) and shoulder["edges"][index]:
            low, high = shoulder["edges"][index]
            if not low <= column <= high:
                raise ValueError(f"Rear-quarter hood projects beyond the shoulder at column {column}")
            contacts += 1
    if not contacts:
        raise ValueError("Rear-quarter hood misses the measured shoulder surface")
    bounds = image.getbbox()
    return image.crop(bounds), list(bounds[:2])


def restore(packet, archive, output):
    data = json.loads((packet / "static-fittings.json").read_text())
    original = json.loads((archive / "atlas.json").read_text())
    shoulders = json.loads((Path(__file__).parent/"guides/coif-worn-shoulder-edges.json").read_text())
    output.mkdir(parents=True, exist_ok=True)
    for profile, page in data["pages"].items():
        name = profile + ".webp"
        source = read_page(packet, name, page["sha256"])
        reference = original["pages"][profile]
        reviewed = read_page(archive, reference["file"], reference["sha256"])
        hood = {k: v for k, v in original["items"].items() if k.startswith(profile+"-")
                and (k.endswith("-head-3") or k.endswith("-head-3-rear"))}
        assert len(hood) == 7 and profile+"-southeast-head-3-rear" in hood
        for key, rect in hood.items():
            data["items"].setdefault(key, {"page": profile})
        tiles = []
        x = y = 1
        row_height = 0
        for key, item in data["items"].items():
            if item["page"] != profile:
                continue
            if key in hood:
                rect = hood[key]
                tile = crop(reviewed, rect[:4])
                item.update(offset=rect[4:6], fitSize=rect[6:8], file=reference["file"],
                            sha256=reference["sha256"])
                if key.endswith("-northeast-head-3"):
                    tile, position = rear_drape(tile, item["offset"], shoulders[profile+"-northeast"])
                    item.update(offset=position, fitSize=list(tile.size))
            else:
                tile = crop(source, item["rect"])
            if x+tile.width+1 > source.width:
                x, y, row_height = 1, y+row_height+1, 0
            tiles.append((tile, (x, y)))
            item["rect"] = [x, y, *tile.size]
            x += tile.width+1
            row_height = max(row_height, tile.height)
        result = Image.new("RGBA", (source.width, y+row_height+1))
        for tile, position in tiles:
            result.paste(tile, position)
        path = output / name
        result.save(path, "WEBP", lossless=True, exact=True, method=6)
        page.update(size=list(result.size), bytes=path.stat().st_size, sha256=digest(path))
    (output / "static-fittings.json").write_text(json.dumps(data, indent=1)+"\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for arg in ("packet", "archive", "output"):
        parser.add_argument(arg, type=Path)
    args = parser.parse_args()
    if args.output.resolve() in (args.packet.resolve(), args.archive.resolve()):
        parser.error("Use a separate output directory")
    restore(args.packet, args.archive, args.output)
