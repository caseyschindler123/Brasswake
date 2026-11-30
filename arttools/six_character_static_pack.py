"""Pack locally reviewed appearance layers with their source registration.

This pack produces an offline staging packet. Runtime installation needs the
matching body-pose masks and placement records first.
"""
from argparse import ArgumentParser
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageStat

VIEWS = ("doll", "south", "southeast", "east", "northeast", "north")
PROFILES = tuple(f"{body}-{tone}" for body in ("man", "woman") for tone in ("standard", "dark", "light"))
STYLES = {
    "man": ("loose", "gathered", "short", "shaggy"),
    "woman": ("loose", "gathered", "braid"),
}
ITEMS = ("head-0", "head-1", "head-2", "head-3", "head-4", "head-5", "dojo-8")
CELL = (192, 176)
PADDING = 2
PAGE_WIDTH = 768


def digest(path):
    return sha256(path.read_bytes()).hexdigest()


def gear_layer(root, profile, view, item):
    name = f"{profile}-{view}"
    if item == "head-2":
        path = root.parent / "steel-helm-36" / f"{name}-steel.png"
        image = Image.new("RGBA", CELL)
        with Image.open(path) as source:
            image.alpha_composite(source.convert("RGBA"), (14, 16))
    else:
        path = root / f"{name}-{item}.png"
        with Image.open(path) as source:
            image = source.convert("RGBA")
    return path, image


def catalog(root, profile):
    for view in VIEWS:
        key = f"{profile}-{view}-identity"
        path = root / (key + ".png")
        with Image.open(path) as source:
            yield key, path, source.convert("RGBA")
        key = f"{profile}-{view}-monocle"
        path = root / (key + ".png")
        if view in ("doll", "south", "southeast"):
            with Image.open(path) as source:
                yield key, path, source.convert("RGBA")
        for style in STYLES[profile.split("-")[0]]:
            for layer in ("free", "compressed"):
                key = f"{profile}-{view}-{style}-{layer}"
                path = root / (key + ".png")
                with Image.open(path) as source:
                    yield key, path, clean_strand_alpha(source.convert("RGBA"))
        for item in ITEMS:
            key = f"{profile}-{view}-{item}"
            path, image = gear_layer(root, profile, view, item)
            yield key, path, image


def clean_strand_alpha(image):
    """Remove small detached chromatic paint flecks on the scalp and clothing."""
    alpha = image.getchannel("A")
    remainder = alpha.point(lambda value: 255 if value >= 28 else 0)
    solid = Image.new("L", image.size)
    while extent := remainder.getbbox():
        left, top, right, bottom = extent
        column = next(x for x in range(left, right) if remainder.getpixel((x, top)))
        ImageDraw.floodfill(remainder, (column, top), 128)
        trace = remainder.point(lambda value: 255 if value == 128 else 0)
        if ImageStat.Stat(trace).sum[0] >= 42 * 255:
            solid = ImageChops.lighter(solid, trace)
        remainder = remainder.point(lambda value: 255 if value == 255 else 0)
    image.putalpha(ImageChops.multiply(alpha, solid.filter(ImageFilter.MaxFilter(3))))
    return image


def pack(root, output, check):
    fixtures = root.parent / "bareheaded-36" / "measurements.json"
    anatomy = json.loads(fixtures.read_text(encoding="utf-8"))
    measurements = {frame["name"]: frame for frame in anatomy["views"]}
    registration_path = root / "hair-registration.json"
    registration = json.loads(registration_path.read_text(encoding="utf-8"))
    assert len(measurements) == 36 and len(registration) == 126
    items = {}
    pages = {}
    for profile in PROFILES:
        sources = list(catalog(root, profile))
        stitched = []
        x = y = PADDING
        row_height = 0
        for name, source, rgba in sources:
            bounds = rgba.getchannel("A").getbbox()
            if rgba.size != CELL or bounds is None:
                raise ValueError(f"Invalid size or empty layer for {name}")
            cropped = rgba.crop(bounds)
            # The paper doll and the 120 px portrait use full-resolution art.
            # A 41–43 px world actor needs less texture. Retain the original
            # fitted dimensions so registration is independent of atlas scale.
            if name.split("-")[2] != "doll":
                cropped = cropped.resize(
                    ((cropped.width + 1) // 2, (cropped.height + 1) // 2),
                    Image.Resampling.LANCZOS,
                )
            if x + cropped.width + PADDING > PAGE_WIDTH:
                x = PADDING
                y += row_height + PADDING
                row_height = 0
            stitched.append((cropped, x, y))
            items[name] = {
                "page": profile, "rect": [x, y, *cropped.size], "offset": list(bounds[:2]),
                "fitSize": [bounds[2] - bounds[0], bounds[3] - bounds[1]],
                "file": source.relative_to(root.parent).as_posix(), "sha256": digest(source),
            }
            x += cropped.width + PADDING
            row_height = max(row_height, cropped.height)
        page = Image.new("RGBA", (PAGE_WIDTH, y + row_height + PADDING))
        for layer, x, y in stitched:
            page.alpha_composite(layer, (x, y))
        encoded = BytesIO()
        page.save(encoded, format="WEBP", lossless=True, method=4, exact=True)
        data = encoded.getvalue()
        write_or_check(output / f"{profile}.webp", data, check)
        pages[profile] = {"size": page.size, "bytes": len(data), "sha256": sha256(data).hexdigest()}

    source_hashes = {
        f.relative_to(root).as_posix(): digest(f) for f in sorted(root.glob("*-prompt.txt"))
    }
    source_hashes.update({
        f.relative_to(root).as_posix(): digest(f) for pattern in ("*-paint.png", "*-views.png")
        for f in sorted(root.glob(pattern))
    })
    contents = {
        "measurementsSHA256": digest(fixtures),
        "headPaintOffset": [14, 16],
        "hairRegistration": registration,
        "sourceHashes": source_hashes,
        "pages": pages,
        "items": items,
    }
    contents["registration"] = {
        name: {
            "crown": [value + offset for value, offset in zip(frame["points"]["crown"], (14, 16))],
            "neckTop": min(frame["points"][p][1] for p in ("neckL", "neckR")) + 16,
            "figureHeight": frame["figureHeight"],
        }
        for name, frame in measurements.items()
    }
    write_or_check(output / "static-fittings.json",
                   (json.dumps(contents, ensure_ascii=False, indent=2) + "\n").encode("utf-8"), check)
    assert len(items) == 558
    print(f"{len(items)} fitted layers in {len(pages)} staging pages, "
          f"{sum(page['bytes'] for page in pages.values()):,} encoded bytes and "
          f"{sum(page['size'][0]*page['size'][1]*4 for page in pages.values()):,} decoded RGBA bytes")


def write_or_check(path, data, check):
    if check:
        if path.read_bytes() != data:
            raise ValueError(f"Replay differs for {path}")
    else:
        path.write_bytes(data)


if __name__ == "__main__":
    arguments = ArgumentParser(description=__doc__)
    arguments.add_argument("sources", type=Path)
    arguments.add_argument("output", type=Path)
    arguments.add_argument("--check", action="store_true")
    options = arguments.parse_args()
    if not options.check:
        options.output.mkdir(parents=True, exist_ok=True)
    pack(options.sources, options.output, options.check)
