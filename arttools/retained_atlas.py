"""Remove unused cuts while keeping the released pixels for neighbouring sprites."""

from io import BytesIO

from PIL import Image


def retained_atlas(source, positions, retired):
    active = {name: bounds for name, bounds in positions.items() if name not in retired}
    width = max(x + w for x, y, w, h in active.values())
    height = max(y + h for x, y, w, h in active.values())
    result = Image.new('RGBA', (width, height))
    for x, y, w, h in active.values():
        bounds = (x, y, x + w, y + h)
        result.paste(source.crop(bounds), bounds)
    return result, active


def encode_retained_atlas(source, positions, retired, target, quality, method):
    # Replay the released WebP encoding before pruning so neighbouring
    # texels retain their original chroma sampling and alpha.
    previous = BytesIO()
    source.save(previous, 'WEBP', quality=quality, method=method)
    previous.seek(0)
    with Image.open(previous) as decoded:
        result, active = retained_atlas(decoded.convert('RGBA'), positions, retired)
    result.save(target, 'WEBP', lossless=True, method=method)
    return active
