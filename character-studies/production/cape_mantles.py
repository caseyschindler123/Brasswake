"""Register each original painted fastener and shoulder fold on the shared front mantle."""
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageChops

# Source inventory pixels. Each entry records the clasp, shoulder edges, neckline,
# and the hem of the folded shoulder panels from left shoulder across to right.
PANELS = {
    'cloak-travelling': (81, 33, 134, 16, 47, (52, 40, 34, 45, 34, 39, 53)),
    'cloak-royal': (99, 46, 151, 20, 52, (48, 37, 33, 37, 33, 37, 48)),
    'cloak-silk': (104, 58, 150, 19, 48, (49, 36, 30, 35, 30, 36, 49)),
    'cloak-wool': (81, 30, 131, 19, 45, (50, 38, 33, 38, 33, 38, 50)),
    'relic-u_b4': (75, 28, 134, 22, 47, (64, 49, 37, 40, 40, 51, 67)),
    'relic-u_r4': (98, 25, 148, 23, 46, (60, 55, 38, 40, 38, 44, 61)),
    'relic-u_r8': (92, 19, 144, 23, 44, (67, 57, 43, 45, 43, 54, 64)),
    'relic-u_w7': (109, 38, 158, 30, 50, (73, 62, 46, 49, 46, 61, 71)),
}

def append_mantles(game, path, ids):
    gear = json.loads((game / 'src/artpaintedgear.js').read_text().split('=', 1)[1].strip().rstrip(';'))
    inventory = Image.open(game / 'art' / gear['file']).convert('RGBA')
    back = Image.open(path).convert('RGBA')
    atlas = Image.new('RGBA', (back.width, 560))
    atlas.paste(back.crop((0, 0, back.width, 400)))
    for i, name in enumerate(ids):
        x, y, w, h = gear['entries'][name]['rect']
        src = inventory.crop((x, y, x+w, y+h))
        clasp, left, right, throat, opening, hem = PANELS[name]
        anchors = [left, left*.64+clasp*.36, left*.29+clasp*.71, clasp,
                   right*.29+clasp*.71, right*.64+clasp*.36, right]
        neck = [(left, 0), (clasp-opening/2, 0), (clasp-opening*.32, throat*.56),
                (clasp, throat), (clasp+opening*.32, throat*.56), (clasp+opening/2, 0), (right, 0)]
        poly = neck + list(reversed(list(zip(anchors, hem))))
        mask = Image.new('L', (w*4, h*4))
        ImageDraw.Draw(mask).polygon([(round(px*4), round(py*4)) for px,py in poly], fill=255)
        src.putalpha(ImageChops.multiply(src.getchannel('A'), mask.resize(src.size, Image.Resampling.LANCZOS)))
        # Straighten the fastener to the centre of the cell for bilateral view projection.
        panel = Image.new('RGBA', (160,80))
        for sx0, sx1, dx in [(left, clasp, 0), (clasp, right, 80)]:
            part = src.crop((sx0, 0, sx1, max(hem)+1))
            panel.paste(part.resize((80,80), Image.Resampling.LANCZOS), (dx,0))
        atlas.paste(panel,(i*160,400))
        material = Image.new('RGBA',panel.size,(24,0,240,255))
        material.putalpha(panel.getchannel('A'))
        atlas.paste(material,(i*160,480))
    atlas.save(path,lossless=True,method=6)
