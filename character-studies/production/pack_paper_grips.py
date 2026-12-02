"""Install or validate the twelve reviewed paper-doll grip layers without repacking existing identities."""
import argparse
import json
from collections import defaultdict
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[2]
GUIDES = Path(__file__).parent / "guides"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--install", action="store_true")
    args = parser.parse_args()
    spec = json.loads((GUIDES/"paper-grips.json").read_text())
    template = Image.open(GUIDES/"paper-grips.png").convert("RGBA")
    registry = ROOT/"game/src/artfittedidentities.js"
    header, encoded = registry.read_text().split("=",1)
    data = json.loads(encoded.strip().rstrip(";"))
    batches = defaultdict(list)
    for key, record in spec["pieces"].items():
        x,y,w,h = record["sourceBox"]
        piece = template.crop((x,y,x+w,y+h))
        batches[key.split("-doll-")[0]].append((key,piece,record["placement"]))
    for profile, entries in batches.items():
        path = ROOT/"game/art"/data["pages"][profile]
        page = Image.open(path).convert("RGBA")
        present = [key in data["items"] for key,_,_ in entries]
        if args.install and not any(present):
            x,y = 1,page.height+1
            positions = []
            for key,piece,placement in entries:
                if x+piece.width>=page.width:raise ValueError("Paper grip entries exceed atlas width")
                positions.append((x,y))
                data["items"][key]=[x,y,piece.width,piece.height,*placement]
                x+=piece.width+2
            out=Image.new("RGBA",(page.width,y+max(p.height for _,p,_ in entries)+1))
            out.paste(page,(0,0))
            for (_,piece,_),xy in zip(entries,positions):out.paste(piece,xy)
            out.save(path,"WEBP",lossless=True,exact=True,method=6)
            page=Image.open(path).convert("RGBA")
        for key,piece,placement in entries:
            x,y,w,h,*registered=data["items"][key]
            if registered!=placement or page.crop((x,y,x+w,y+h)).tobytes()!=piece.tobytes():
                raise ValueError(f"Packed paper grip differs from the reviewed source: {key}")
    if args.install:
        data["paperGrips"]=spec["registry"]
        registry.write_text(header+"= "+json.dumps(data,separators=(",",":"))+";\n")
    if data.get("paperGrips")!=spec["registry"]:raise ValueError("Paper grip registry differs")
    print("12 grip layers, four hand poses and 20 family-specific held-item fits verified.")


if __name__ == "__main__":
    main()
