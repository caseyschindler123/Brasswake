"""Inspect and replay painted creature facings on their original game canvases."""
import argparse
import hashlib
import json
import shutil
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter, __version__

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "game/art"
RECEIPT = ROOT / "arttools/creature_facings_inputs.json"
INDEX = ROOT / "game/src/artcreaturefacings.js"
MANIFEST = ROOT / "arttools/packed_manifest.json"
PILLOW = "12.0.0"
DIRECTIONS = ["S", "SW", "W", "NW", "N"]
RIGHT = ["NE", "E", "SE"]


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def read(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def write(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def splits(projection, count):
    """Find a clear separator near each nominal grid boundary."""
    length = len(projection)
    boundaries = [0]
    for k in range(1, count):
        centre = round(length * k / count)
        reach = round(length / count * .45)
        clear = [i for i in range(centre - reach, centre + reach) if not projection[i]]
        if not clear:
            raise ValueError(f"No clear separator near {centre} of {length}")
        boundaries.append(min(clear, key=lambda i: abs(i-centre)))
    return boundaries + [length]


def cuts(sheet, count, view_count):
    strong = sheet.getchannel("A").point(lambda a: 255 if a >= 180 else 0)
    rows = splits(strong.getprojection()[1], count)
    result = []
    for y, bottom in zip(rows, rows[1:]):
        stripe = strong.crop((0, y, sheet.width, bottom))
        columns = splits(stripe.getprojection()[0], view_count)
        row = []
        for x, right in zip(columns, columns[1:]):
            crop = stripe.crop((x, 0, right, stripe.height)).getbbox()
            if not crop or min(crop[2]-crop[0],crop[3]-crop[1]) < 12:
                raise ValueError(f"Missing full sprite in cell at {x},{y}")
            box = (x+crop[0], y+crop[1], x+crop[2], y+crop[3])
            if box[0]==0 or box[1]==0 or box[2]==sheet.width or box[3]==sheet.height:
                raise ValueError(f"Subject touches the outside of the source at {box}")
            row.append([max(x,box[0]-3),max(y,box[1]-3),min(right,box[2]+3),min(bottom,box[3]+3)])
        result.append(row)
    return result


def source_art(row):
    x,y,w,h = row["rect"]
    with Image.open(ART / row["atlas"]) as image:
        return image.convert("RGBA").crop((x,y,x+w,y+h))


def painting(raw, rect):
    image = raw.crop(rect)
    alpha = image.getchannel("A")
    # Preserve soft edges only within two pixels of the opaque subject.
    # The transparent sheet can have low alpha haze across the entire gutter.
    border = list(alpha.crop((0,0,alpha.width,1)).getdata()) + list(alpha.crop((0,alpha.height-1,alpha.width,alpha.height)).getdata())
    border += list(alpha.crop((0,0,1,alpha.height)).getdata()) + list(alpha.crop((alpha.width-1,0,alpha.width,alpha.height)).getdata())
    background = min(170,max(18,sorted(border)[len(border)*95//100]))
    near = alpha.point(lambda a: 255 if a>=180 else 0).filter(ImageFilter.MaxFilter(5))
    alpha = ImageChops.multiply(alpha.point(lambda a: round(max(0,a-background)*255/(255-background))),near)
    image.putalpha(alpha)
    box = alpha.getbbox()
    if not box:
        raise ValueError(f"Empty painting in recorded crop {rect}")
    return image.crop(box)


def pack(raw, spec, extras=None):
    extras = extras or {}
    width = max(row["rect"][2]*(len(row["crops"])+len(extras.get(row["id"],[]))) for row in spec["rows"])
    height = sum(row["rect"][3] for row in spec["rows"])
    atlas = Image.new("RGBA",(width,height))
    index = {}
    original = Image.new("RGBA",(max(row["rect"][2] for row in spec["rows"]),height))
    y = 0
    for row in spec["rows"]:
        source = source_art(row)
        w,h = source.size
        original.alpha_composite(source,(0,y))
        old_bounds = source.getchannel("A").point(lambda a: 255 if a>=48 else 0).getbbox()
        if not old_bounds:
            raise ValueError("Original species is transparent: " + row["id"])
        pieces = [painting(raw,box) for box in row["crops"]]
        # One uniform transform for the whole turn. Preserve the old foot
        # (or hanging flight) baseline, old visible height and native canvas.
        bottom = old_bounds[3]
        scale = min((bottom-old_bounds[1])/max(p.height for p in pieces),
                    w/max(p.width for p in pieces))
        views = []
        turns = [(piece,scale) for piece in pieces]
        opposite = extras.get(row["id"])
        if opposite:
            # Repaint sheets can have a different pixel density from the base
            # sheet and each other. Match the apparent height of each pair.
            for partner, piece in zip([pieces[3], pieces[2], pieces[1]], opposite, strict=True):
                right_scale = min(scale * partner.height / piece.height, w / piece.width)
                turns.append((piece, right_scale))
        for col,(piece,factor) in enumerate(turns):
            fitted = piece.resize((max(1,round(piece.width*factor)),max(1,round(piece.height*factor))),Image.Resampling.LANCZOS)
            xx = (w-fitted.width)//2
            yy = bottom-fitted.height
            if xx<0 or yy<0 or xx+fitted.width>w or yy+fitted.height>h:
                raise ValueError("Registration clips " + row["id"])
            atlas.alpha_composite(fitted,(col*w+xx,y+yy))
            views.append([col*w,y,w,h])
        index[row["id"]] = {"file":spec.get("atlas",spec["source"]),"views":views}
        y += h
    return atlas,index,original


def review_board(atlas, original, spec, index, path, directions):
    side=145
    board=Image.new("RGB",(side*(1+len(directions)),28+side*len(spec["rows"])),"#d4ccb9")
    draw=ImageDraw.Draw(board)
    for col,name in enumerate(["Original"]+directions):
        draw.text((col*side+7,7),name,fill="#28221a")
    y=0
    for i,row in enumerate(spec["rows"]):
        w,h=row["rect"][2:]
        cells=[original.crop((0,y,w,y+h))]
        for x,yy,ww,hh in index[row["id"]]["views"]:
            cells.append(atlas.crop((x,yy,x+ww,yy+hh)))
        top=28+i*side
        for col,piece in enumerate(cells):
            factor=min((side-12)/w,(side-22)/h)
            piece=piece.resize((round(w*factor),round(h*factor)),Image.Resampling.LANCZOS)
            xx=col*side+(side-piece.width)//2
            board.paste(piece,(xx,top+(side-piece.height)//2),piece)
        draw.text((5,top+side-15),row["name"],fill="#30271c")
        draw.line((0,top,board.width,top),fill="#a79e86")
        y+=h
    path.parent.mkdir(parents=True,exist_ok=True)
    board.save(path)


def describe(rawdir, index, right):
    sheet_id=f"{index:02d}"
    prefix="right-" if right else ""
    raw=rawdir/f"{prefix}raw-{sheet_id}.png"
    reference=rawdir/f"{prefix}ref-{sheet_id}.png"
    rows=read(rawdir/("asymmetric.json" if right else "groups.json"))[index]
    with Image.open(raw) as sheet:
        if sheet.mode!="RGBA":
            raise ValueError(f"{raw} has no alpha channel")
        boxes=cuts(sheet,len(rows),len(RIGHT if right else DIRECTIONS))
    spec = {"source":raw.name,"sha256":digest(raw),"reference":reference.name,
            "reference_sha256":digest(reference),"prompt":read(rawdir/(prefix+"prompts.json"))[index],
            "rows":[dict(row,crops=crop) for row,crop in zip(rows,boxes,strict=True)]}
    if not right:
        spec["atlas"]=f"creatures/facing-{sheet_id}.webp"
    return spec


def describe_correction(rawdir, hands=False):
    if hands:
        stem = "se-hands"
        rows = [{"id": key, "grid": [i % 2, i // 2]}
                for i, key in enumerate(read(rawdir / "se-hands.json"))]
        references = ["se-hands.png", "se-hands-guide.png"]
        height, width = 2, 2
    else:
        stem = "se"
        rows = read(rawdir / "se-corrections.json")
        references = ["se-identity.png", "se-pose.png"]
        height, width = 4, 3
    source = rawdir / (stem + "-raw.png")
    with Image.open(source) as sheet:
        if sheet.mode!="RGBA":
            raise ValueError("Southeast source needs native transparency")
        grid = cuts(sheet, height, width)
    if len(rows) != height * width:
        raise ValueError("Missing corrected poses in " + stem)
    return {"source":source.name,"sha256":digest(source),
            "references":{name:digest(rawdir/name) for name in references},
            "prompt":(rawdir/(stem+"-prompt.txt")).read_text(encoding="utf-8-sig"),
            "rows":[{"id":row["id"],"crop":grid[row["grid"][1]][row["grid"][0]]} for row in rows]}


def checked_copy(source,dest):
    if dest.exists() and digest(dest)!=digest(source):
        raise ValueError(f"Refusing to replace a different archived source: {dest}")
    if not dest.exists():
        shutil.copy2(source,dest)


def load_receipt():
    if RECEIPT.exists():
        return read(RECEIPT)
    return {"generator":"Built-in ImageGen","pillow":PILLOW,"directions":DIRECTIONS,"sheets":{}}


def replay(archive, receipt, out, js):
    index,assets={},{}
    for name,sha in receipt["originalAtlases"].items():
        if digest(ART/name) != sha:
            raise ValueError("Original registration atlas changed: "+name)
    extras={}
    for key,spec in sorted(receipt.get("rightSheets",{}).items()):
        if digest(archive/spec["source"])!=spec["sha256"] or digest(archive/spec["reference"])!=spec["reference_sha256"]:
            raise ValueError("Opposite source or reference differs from review: "+key)
        with Image.open(archive/spec["source"]) as raw:
            for row in spec["rows"]:
                if row["id"] in extras:
                    raise ValueError("Repeated opposite facings: "+row["id"])
                extras[row["id"]]=[painting(raw,box) for box in row["crops"]]
    for correction in receipt.get("southeastCorrections", []):
        sources={correction["source"]:correction["sha256"],**correction["references"]}
        if any(digest(archive/name)!=sha for name,sha in sources.items()):
            raise ValueError("Southeast source or pose reference differs from review")
        with Image.open(archive/correction["source"]) as raw:
            for row in correction["rows"]:
                extras[row["id"]][2]=painting(raw,row["crop"])
    for key,spec in sorted(receipt["sheets"].items()):
        source=archive/spec["source"]
        if digest(source)!=spec["sha256"] or digest(archive/spec["reference"])!=spec["reference_sha256"]:
            raise ValueError("Source or reference differs from review: " + key)
        with Image.open(source) as raw:
            image,entries,_=pack(raw,spec,extras)
        if index.keys() & entries.keys():
            raise ValueError("Species appears on two sheets")
        index.update(entries)
        file=out/spec["atlas"]
        file.parent.mkdir(parents=True,exist_ok=True)
        image.save(file,"WEBP",lossless=True,method=6)
        name="art/"+spec["atlas"]
        assets[name]={"path":name,"size":file.stat().st_size,"sha256":digest(file),"dimensions":list(image.size)}
    js.parent.mkdir(parents=True,exist_ok=True)
    js.write_text("/* Generated by arttools/creature_facings.py. */\nconst CreatureFacingArt = "+
                  json.dumps({"at":index},separators=(",",":"))+";\n",encoding="utf-8")
    return assets


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archive",type=Path)
    parser.add_argument("--raw-dir",type=Path,default=ROOT/"work/directional-art")
    parser.add_argument("--review",type=int,nargs="+")
    parser.add_argument("--accept",type=int,nargs="+")
    parser.add_argument("--right",action="store_true",help="inspect/accept independent NE, E and SE views")
    parser.add_argument("--correct-se",action="store_true",help="register the separately reviewed southeast repairs with --accept --right")
    parser.add_argument("--correct-hands",action="store_true",help="include the four southeast equipment repairs with --correct-se")
    parser.add_argument("--out-dir",type=Path,default=ART)
    parser.add_argument("--js",type=Path,default=INDEX)
    args=parser.parse_args()
    if __version__!=PILLOW:
        raise ValueError("Use Pillow "+PILLOW)
    receipt=load_receipt()
    if args.correct_se and not (args.accept and args.right):
        parser.error("--correct-se requires --accept and --right")
    if args.correct_hands and not args.correct_se:
        parser.error("--correct-hands requires --correct-se")
    selected=args.review or args.accept
    if selected:
        for i in selected:
            spec=describe(args.raw_dir,i,args.right)
            with Image.open(args.raw_dir/spec["source"]) as raw:
                atlas,index,original=pack(raw,spec)
            prefix="right-" if args.right else ""
            review_board(atlas,original,spec,index,args.raw_dir/f"{prefix}review-{i:02d}.jpg",RIGHT if args.right else DIRECTIONS)
            if args.accept:
                if not args.archive:
                    parser.error("--accept requires --archive")
                args.archive.mkdir(parents=True,exist_ok=True)
                for name in [spec["source"],spec["reference"]]:
                    checked_copy(args.raw_dir/name,args.archive/name)
                receipt.setdefault("rightSheets" if args.right else "sheets",{})[f"{i:02d}"]=spec
                if args.right:
                    receipt["rightDirections"]=RIGHT
        if args.review:
            return
        sources=read(args.raw_dir/"source-filenames.json")
        if args.correct_se:
            corrections = [describe_correction(args.raw_dir)]
            if args.correct_hands:
                corrections.append(describe_correction(args.raw_dir, hands=True))
            for correction in corrections:
                correction["generationFilename"]=sources[correction["source"]]
                for name in [correction["source"],*correction["references"]]:
                    checked_copy(args.raw_dir/name,args.archive/name)
            receipt["southeastCorrections"]=corrections
        original_atlases=set()
        for bucket in ["sheets","rightSheets"]:
            for spec in receipt.get(bucket,{}).values():
                spec["generationFilename"]=sources[spec["source"]]
                original_atlases.update(row["atlas"] for row in spec["rows"])
        receipt["originalAtlases"]={name:digest(ART/name) for name in sorted(original_atlases)}
        write(RECEIPT,receipt)
        write(args.archive/"creature_facings_inputs.json",receipt)
    if not args.archive or not receipt["sheets"]:
        parser.error("Provide the reviewed source archive")
    assets=replay(args.archive,receipt,args.out_dir,args.js)
    if args.accept and args.out_dir==ART:
        manifest={entry["path"]:entry for entry in read(MANIFEST)}
        manifest.update(assets)
        write(MANIFEST,[manifest[key] for key in sorted(manifest)])


if __name__=="__main__":
    main()
