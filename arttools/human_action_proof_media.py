"""Create review strips and real-time GIFs from the local renderer proof."""
import json
from pathlib import Path
import sys

from PIL import Image, ImageDraw


def frames(prefix):
    return [Image.open(prefix.parent / f"{prefix.name}-{index}.png").convert("RGBA")
            for index in range(12)]


def action_media(folder):
    coverage = folder / "east-action-coverage.json"
    if not coverage.is_file():
        return
    for record in json.loads(coverage.read_text()):
        name = f"east-{record['action']}-{record['combo']}"
        if "origins" not in record:
            continue
        cels = frames(folder / f"{name}-cel")
        aligned = []
        strip = Image.new("RGB", (7*164, 164), "#363128")
        for cel, (x, y) in zip(cels, record["origins"]):
            panel = Image.new("RGBA", (164, 164), "#363128")
            panel.alpha_composite(cel, (82-x, 126-y))
            aligned.append(panel)
        for column, slot in enumerate((0, 2, 4, 6, 8, 9, 11)):
            strip.paste(aligned[slot], (column*164, 0))
        strip.save(folder / f"{name}-strip.png")
        aligned[0].save(folder / f"{name}-loop.gif", save_all=True, append_images=aligned[1:],
                        duration=42, loop=0, disposal=2, optimize=False)


def media(folder):
    action_media(folder)
    for first in sorted(folder.glob("*-scene-0.png")):
        name = first.name.removesuffix("-scene-0.png")
        scene = frames(folder / (name + "-scene"))
        scene[0].save(folder / f"{name}.gif", save_all=True, append_images=scene[1:],
                      duration=[75 if name.startswith("dojo") else 42] * 12,
                      loop=0, disposal=2, optimize=False)
        if name.startswith("dojo"):
            box = (300, 380, 398, 474) if folder.name == "390" else (629, 250, 737, 347)
            detail = [frame.crop(box).resize((3 * (box[2] - box[0]), 3 * (box[3] - box[1])),
                                           Image.Resampling.NEAREST) for frame in scene]
            detail[0].save(folder / f"{name}-detail.gif", save_all=True, append_images=detail[1:],
                           duration=75, loop=0, disposal=2, optimize=False)
            detail[3].save(folder / f"{name}-contact.png")
            continue
        poses = frames(folder / (name + "-sprite"))
        origins = json.loads((folder / f"{name}-origins.json").read_text())
        scale, cell_width, cell_height = 2, 260, 265
        strip = Image.new("RGB", (cell_width * 6, cell_height * 2), "#363128")
        draw = ImageDraw.Draw(strip)
        for index, (pose, (ox, oy)) in enumerate(zip(poses, origins)):
            u, v = (index % 6) * cell_width, (index // 6) * cell_height
            draw.line((u + 10, v + 188, u + cell_width - 10, v + 188), fill="#797061")
            pose = pose.resize((scale * pose.width, scale * pose.height), Image.Resampling.NEAREST)
            strip.paste(pose, (u + cell_width // 2 - scale * ox, v + 188 - scale * oy), pose)
            draw.text((u + 12, v + 240), f"Frame {index + 1}", fill="#fff8df")
        strip.save(folder / f"{name}-strip.png")
    wardrobe = folder / "swing-outfit-coverage.json"
    if wardrobe.is_file():
        records = json.loads(wardrobe.read_text())
        page = Image.new("RGB", (1060, 172 * len(records)), "#363128")
        draw = ImageDraw.Draw(page)
        for row, record in enumerate(records):
            y = row * 172
            draw.text((10, y+68), record["outfit"]+" / "+str(record["body"]+1), fill="#fff8df")
            for i, (slot, origin) in enumerate(zip((0,2,4,8), record["origins"])):
                image = Image.open(folder / f"swing-{record['outfit']}-{record['body']}-{slot}.png")
                x = 185+i*218
                page.paste(image, (x-origin[0], y+130-origin[1]), image)
        page.save(folder / "swing-outfits.png")


if __name__ == "__main__":
    root = Path(sys.argv[1])
    for directory in (root / "390", root / "1280"):
        media(directory)
