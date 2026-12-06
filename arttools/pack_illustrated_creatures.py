"""Pack alpha-preserving illustrated cels with their recorded ground origins."""
from argparse import ArgumentParser
from hashlib import sha256
import json
from pathlib import Path
from statistics import median

from PIL import Image
from finish_illustrated_transitions import finish

ROOT = Path(__file__).resolve().parents[1]
DIRECTIONS = dict(zip(("S","SW","W","NW","N","NE","E","SE"),("f","dl","l","ul","b","ur","s","dr")))
DIAGONALS = ("SW","NW","NE","SE")
PAGE_LIMIT = 8 * 1024 * 1024
RELEASE_PHASE = {"d72":4, "ashwing-dragon":3}
HEIGHT = {
    "d72":76, "ashwing-dragon":192,
    "b202":44, "flood-eel":43, "mire-crocodile":47, "rime-mammoth":124,
}
STRIDE = {
    "d72":1.48,"ashwing-dragon":1.9,"b202":1.08,"k4":1.26,
    "a29":.94,"a35":1.62,"rime-mammoth":1.9,
}
SHADOW = {
    "d72":1.0,"ashwing-dragon":5.1,"k4":2.25,"rime-mammoth":3.9,
    "a29":.62,"b701":.78,"b202":.82,"flood-eel":0,
}


def save_json(path, data):
    path.write_text(json.dumps(data,indent=2) + "\n", encoding="utf8",newline="\n")


def actions(id, audit, receipt):
    if id == "d72":
        return dict(walk=(tuple(DIRECTIONS),4),attack=(tuple(DIRECTIONS),8))
    if id == "ashwing-dragon":
        return dict(walk=(tuple(DIRECTIONS),6),attack=(tuple(DIRECTIONS),6))
    count = audit["sets"].get(id)
    if count is None:
        count = next(i for i in audit["splits"] if i["id"]==id)
    assert count["walk"] in (16,32) and count["attack"]==32, id
    bearings = tuple(receipt.get("walkBearings", DIAGONALS if count["walk"]==16 else DIRECTIONS))
    if not set(DIAGONALS).issubset(bearings) or bearings != tuple(d for d in DIRECTIONS if d in bearings):
        raise ValueError((id, bearings, "walk bearings must include all diagonals and follow atlas order"))
    return dict(walk=(bearings,4),
                attack=(tuple(DIRECTIONS),4))


def read_source(source, plan):
    anchors = json.loads((source/"anchors.json").read_text(encoding="utf-8-sig"))
    cels = {}
    for name,(directions,count) in plan.items():
        for direction in directions:
            seen = set()
            for phase in range(count):
                filename = f"{name}-{direction}-{phase}.png"
                path = source / filename
                origin = anchors[filename]
                with Image.open(path) as im:
                    if im.mode!="RGBA":
                        raise ValueError(f"{path} requires an alpha channel")
                    frame = im.copy()
                if not frame.getbbox() or len(origin)!=2:
                    raise ValueError((path, "blank or unregistered"))
                rendered = sha256(frame.tobytes()).hexdigest()
                if rendered in seen:
                    raise ValueError((path, "repeated drawing in the same cycle"))
                seen.add(rendered)
                cels[name,direction,phase] = frame,origin,sha256(path.read_bytes()).hexdigest()
    measured_scales = source/"scales.json"
    scales = json.loads(measured_scales.read_text(encoding="utf-8-sig")) if measured_scales.exists() else {}
    return cels,scales


def prepare(id, cels, density, height, receipt, scales):
    # Normalize each bearing from the walking cycle; use one scale through its
    # phases, and never normalize individual attack poses by a raised weapon.
    for direction in DIRECTIONS:
        ref = [im.height*scales.get(f"{act}-{d}-{i}.png",1)
               for (act,d,i),(im,_,_) in cels.items() if act=="walk" and d==direction]
        if not ref:
            ref = [im.height*scales.get(f"{act}-{d}-{i}.png",1)
                   for (act,d,i),(im,_,_) in cels.items() if act=="attack" and d==direction and i<2]
        approved = receipt.get("reviewHeightByBearing", {}).get(direction, receipt.get("reviewHeight"))
        factor = height / (approved or median(ref)) * density
        for key,(im,anchor,checksum) in list(cels.items()):
            if key[1]!=direction:
                continue
            im, attack_fit = finish(id,key,im)
            measured = factor*scales.get(f"{key[0]}-{key[1]}-{key[2]}.png",1)*attack_fit
            cels[key] = (im.resize(tuple(max(1,round(x*measured)) for x in im.size),Image.Resampling.LANCZOS),
                         tuple(round(n*measured) for n in anchor),checksum)


def geometry(cels):
    left = min(-x for _,(x,_),_ in cels)
    top = min(-y for _,(_,y),_ in cels)
    right = max(im.width-x for im,(x,_),_ in cels)
    bottom = max(im.height-y for im,(_,y),_ in cels)
    return (right-left+4,bottom-top+4),(2-left,2-top)


def pack(id,source,audit,baseline):
    receipt = json.loads((source/"receipt.json").read_text(encoding="utf-8-sig"))
    plan = actions(id,audit,receipt)
    items,scales = read_source(source,plan)
    preferred = baseline.get(id,{"sizes":[[80,80]]})
    height = HEIGHT.get(id,round(median(h for _,h in preferred["sizes"])))
    density = .78 if height >= 150 else 1
    cels = dict(items)
    prepare(id,cels,density,height,receipt,scales)
    result = {"stride":STRIDE.get(id,1.34),"release":RELEASE_PHASE.get(id,2),
              "baseScale":preferred.get("base") or 1,
              "displayScale":round(1/density,6),"shadow":SHADOW.get(id,round(max(.62,height/64),2))}
    evidence = {"input":receipt, "sourceChecksums":{f"{a}-{d}-{i}.png":x[2] for (a,d,i),x in items.items()},
                "height":height,"density":density,"relativeScales":scales}
    manifest = []
    for action,(bearings,count) in plan.items():
        subset = [cels[action,d,i] for d in bearings for i in range(count)]
        (w,h),anchor = geometry(subset)
        bytes_rgba = w*h*count*len(bearings)*4
        if bytes_rgba>PAGE_LIMIT:
            raise ValueError((id,action,bytes_rgba,"page exceeds decoded budget"))
        atlas = Image.new("RGBA",(w*count,h*len(bearings)))
        for j,d in enumerate(bearings):
            for i in range(count):
                frame,(x,y),_ = cels[action,d,i]
                atlas.paste(frame,(i*w+anchor[0]-x,j*h+anchor[1]-y))
        path = f"creatures/illustrated/{id}-{action}.webp"
        target = ROOT / "game" / "art" / path
        target.parent.mkdir(parents=True,exist_ok=True)
        # Preserve alpha and near-pixel painterly details at the packed scale.
        atlas.save(target,lossless=True,exact=True,method=4)
        compressed = target.read_bytes()
        manifest.append(dict(path="art/"+path,size=len(compressed),sha256=sha256(compressed).hexdigest(),
                             dimensions=list(atlas.size)))
        result[action] = dict(motion=path,cell=[w,h],anchor=anchor,columns=count,
                              bearings=[DIRECTIONS[d] for d in bearings])
        if action == "attack":
            result[action]["combatPage"] = True
        evidence[action] = dict(bytes=len(compressed),decodedBytes=bytes_rgba,bearings=bearings,poses=count)
    result["bounds"] = []
    for direction in DIRECTIONS:
        frame,(x,y),_ = cels.get(("walk",direction,0),cels["attack",direction,0])
        left,top,right,bottom = frame.getchannel("A").point(lambda n:255 if n>=64 else 0).getbbox()
        result["bounds"].append([left-x,right-x,top-y,bottom-y])
    return result,manifest,evidence


def main():
    parser = ArgumentParser()
    parser.add_argument("audit",type=Path)
    parser.add_argument("out",type=Path,help="Local evidence directory")
    parser.add_argument("sources",nargs="+",type=Path,help="One directory per art ID")
    args = parser.parse_args()
    audit = json.loads((args.audit/"counts.json").read_text(encoding="utf8"))
    baseline = json.loads((args.audit/"measurements.json").read_text(encoding="utf8"))
    inventory_file = ROOT / "arttools/packed_manifest.json"
    inventory = {row["path"]:row for row in json.loads(inventory_file.read_text(encoding="utf8"))}
    catalog = ROOT / "game/src/artillustratedcreatures.js"
    prefix = "/* Generated by arttools/pack_illustrated_creatures.py. */\nconst IllustratedCreatureArt = "
    current = json.loads(catalog.read_text(encoding="utf8").removeprefix(prefix).strip().removesuffix(";"))
    args.out.mkdir(parents=True,exist_ok=True)
    for source in args.sources:
        id = source.name
        current[id],manifest,receipt = pack(id,source,audit,baseline)
        inventory.update((row["path"],row) for row in manifest)
        save_json(args.out/(id+".json"),receipt)
        print(id,receipt["walk"],receipt["attack"])
    catalog.write_text(prefix+json.dumps(current,indent=2,sort_keys=True)+";\n",encoding="utf8",newline="\n")
    save_json(inventory_file,list(inventory.values()))


if __name__ == "__main__":
    main()
