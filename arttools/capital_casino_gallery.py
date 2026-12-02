"""Extend Aldermoot's reviewed casino painting with repeated stone and window bays."""
import json

from PIL import Image
from town_landmark_art import ASSETS, GEOMETRY, MANIFEST, digest


def pack_gallery():
    with Image.open(ASSETS / "casino-8.webp") as source:
        base = source.convert("RGBA")
    w, lift, wing = 48 * 28, 48 * 8, 48 * 7
    gallery = Image.new("RGBA", (w, base.height + lift))

    def fit(crop, x, y, width, height):
        part = base.crop(crop).resize((width, height), Image.Resampling.LANCZOS)
        gallery.paste(part, (x, y))

    fit((0, 0, base.width, 246), 0, 0, w, 554)
    fit((0, 246, 324, 406), 0, 554, 336, 76)
    fit((80, 246, 277, 406), 336, 554, 336, 76)
    fit((432, 246, 592, 406), 672, 554, 336, 76)
    fit((394, 246, 672, 406), 1008, 554, 336, 76)
    fit((0, 246, 324, base.height), 0, 630, 346, base.height-246)
    gallery.paste(base.crop((0,246,base.width,base.height)), (wing,630))
    fit((394, 246, 672, base.height), 996, 630, 348, base.height-246)
    dest = ASSETS / "casino-8-gallery.webp"
    gallery.save(dest, quality=89, method=6, exact=True)

    file = "landmarks/" + dest.name
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    manifest = [row for row in manifest if row["path"] != "art/" + file]
    manifest.append({"path":"art/"+file,"size":dest.stat().st_size,"sha256":digest(dest),"dimensions":list(gallery.size)})
    MANIFEST.write_text(json.dumps(sorted(manifest,key=lambda row:row["path"]),indent=2)+"\n",encoding="utf-8")

    source = GEOMETRY.read_text(encoding="utf-8")
    layout = json.loads(source.split(" = ",1)[1].strip().removesuffix(";"))
    old = layout["casino-8"]
    layout["casino-8"] = {"file":file,"grade":797,"open":old["open"],"openAt":[324+wing,299+lift]}
    GEOMETRY.write_text(source.split(" = ",1)[0]+" = "+json.dumps(layout,separators=(",",":"))+";\n",encoding="utf-8")


if __name__ == "__main__":
    pack_gallery()
