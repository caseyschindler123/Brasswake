"""Register the approved pauldron traces to the painted gait frames. Build-time only.

From the repository root run with Pillow, NumPy and opencv-python-headless.
Atlas samples are in unmirrored actor coordinates relative to ground (64, 99).
"""
import base64
from functools import lru_cache
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from motion_strands import packed as strand_joins

ROOT = Path(__file__).resolve().parents[2]
GUIDES = Path(__file__).parent / "guides"
SRC = ROOT / "game/src"
ART = json.JSONDecoder().raw_decode((SRC / "artpaintedtwo.js").read_text().split(" = ", 1)[1])[0]
W, H = 128, 120
Y, X = np.mgrid[:H, :W].astype(np.float32)
SCALE = 4


@lru_cache(None)
def page(name):
    return Image.open(ROOT / "game/art" / name).convert("RGBA")


def body(family, index):
    pose = ART["banks"][family][str(index)]
    x,y,w,h = pose["r"]
    image = Image.new("RGBA",(W,H))
    dx,dy = pose["offset"]
    image.paste(page(pose["file"]).crop((x,y,x+w,y+h)),(dx-64,dy-29))
    return np.asarray(image)


def crown(pixels):
    y,x = np.where(pixels[:,:,3] >= 140)
    top = y.min()
    return np.array([np.median(x[y < top+4]),top],np.float32)


def grey(rgba):
    alpha = rgba[:,:,3].astype(np.float32)/255
    luma = cv2.cvtColor(rgba[:,:,:3],cv2.COLOR_RGB2GRAY)
    return np.uint8(16 + alpha*(60 + .68*luma))


def transfer(reference, target, trace, male):
    # Account for the adult body proportions before matching moving garment edges.
    cx,cy = crown(target)
    rx,ry = crown(reference)
    scale = 1.10 if male else 1
    mx,my = (X-cx)/scale+rx,(Y-cy)/scale+ry
    warp = lambda image: cv2.remap(image,mx,my,cv2.INTER_LINEAR)
    base = warp(grey(reference))
    target_grey = grey(target)
    size = (W*SCALE,H*SCALE)
    large = lambda image: cv2.resize(image,size,interpolation=cv2.INTER_LINEAR)
    flow = cv2.calcOpticalFlowFarneback(large(target_grey),large(base),None,.5,4,21,5,7,1.5,0)
    flow = cv2.resize(flow,(W,H),interpolation=cv2.INTER_AREA)/SCALE
    return cv2.remap(warp(trace),X+flow[:,:,0],Y+flow[:,:,1],cv2.INTER_LINEAR)


def encode(mask, pose):
    # Store coverage in the cropped source sprite. Every other facing reflects it
    # through the same body transform that paints that sprite.
    x,y = pose["offset"]; w,h = pose["r"][2:]
    bits = mask[y-29:y-29+h,x-64:x-64+w]
    yy,xx = np.nonzero(bits)
    if not xx.size:
        raise ValueError(f"Empty shoulder mask for {pose['file']} {pose['r']}")
    l,t,r,b = xx.min(),yy.min(),xx.max()+1,yy.max()+1
    packed = np.packbits(bits[t:b,l:r],axis=None,bitorder="little")
    return [int(l),int(t),int(r-l),int(b-t),base64.b64encode(packed).decode("ascii")]


# Pixel outlines of the original head, neck and visible ponytail in the
# registered reference paintings. The contour stops at the actual collar.
HEADS = {
    ("man","S"): (24,48,22, [(8,5),(11,2),(16,1),(20,4),(21,8),(20,11),(19,12),(19,16),(17,18),(12,18),(10,16),(10,12),(8,10)]),
    ("man","SE"): (43,51,23, [(8,5),(11,2),(16,2),(20,5),(20,9),(20,11),(19,11),(20,14),(18,17),(15,18),(11,17),(9,15),(9,12),(8,11)]),
    ("man","E"): (3,50,20, [(8,4),(11,2),(16,2),(19,4),(20,6),(19,8),(20,10),(20,13),(18,15),(16,15),(16,17),(13,16),(10,15),(9,14),(10,12),(8,11)]),
    ("man","NE"): (51,48,24, [(8,5),(11,2),(16,1),(20,4),(20,9),(19,12),(17,14),(17,16),(14,16),(11,15),(9,14),(9,12),(8,11)]),
    ("man","N"): (32,51,20, [(8,5),(11,2),(16,2),(20,5),(20,10),(19,12),(17,14),(17,16),(11,16),(11,14),(9,12),(8,10)]),
    ("woman","S"): (88,48,24, [(10,4),(13,2),(17,2),(20,5),(20,9),(19,11),(18,12),(18,16),(17,18),(13,18),(12,16),(11,14),(11,12),(10,10)]),
    ("woman","SE"): (107,51,28, [(9,6),(11,3),(14,2),(17,2),(20,5),(20,8),(20,11),(19,13),(17,15),(16,17),(13,17),(11,15),(10,15),(7,16),(5,16),(6,13),(7,10),(9,9)]),
    ("woman","E"): (67,51,25, [(9,5),(12,2),(17,2),(20,5),(20,8),(21,10),(20,12),(18,14),(16,14),(16,16),(13,16),(12,14),(10,15),(8,18),(7,20),(6,19),(6,15),(6,13),(9,11)]),
    ("woman","NE"): (115,49,27, [(9,4),(12,2),(17,2),(20,4),(20,9),(18,12),(17,14),(17,15),(15,15),(14,14),(13,17),(12,20),(10,22),(8,22),(8,18),(8,15),(9,12)]),
    ("woman","N"): (96,49,24, [(9,5),(12,2),(16,2),(20,5),(20,9),(19,12),(17,14),(18,16),(18,20),(17,22),(14,22),(12,20),(12,16),(12,14),(10,12),(9,10)]),
}


@lru_cache(None)
def painted_head(sex, heading):
    index,x,y,outline = HEADS[sex,heading]
    field = np.zeros((H,W),np.uint8)
    coords = np.array(outline,np.int32)+[x,y]
    cv2.fillPoly(field,[coords.astype(np.int32)],255)
    return body("plate",index),field


def build():
    # Source poses are shared only where the movement atlas itself declares a mirror.
    bank = {family:[None]*128 for family in ART["banks"]}
    for gait in ["walk","run"]:
        sheet = np.asarray(Image.open(GUIDES/f"woman-plate-{gait}-shoulders.png"))[:,:,3]
        for heading in ["S","SE","E","NE","N"]:
            direction = ART["heading"].index(heading)
            for phase,(ref_id,mirror) in enumerate(ART["frames"][f"woman/{gait}/{heading}"]):
                if mirror: continue
                trace = sheet[direction*H:(direction+1)*H,phase*W:(phase+1)*W]
                ref = body("plate",ref_id)
                for sex in ["woman","man"]:
                    index,flip = ART["frames"][f"{sex}/{gait}/{heading}"][phase]
                    assert not flip
                    original,outline=painted_head(sex,heading)

                    for family,entries in bank.items():
                        target = body(family,index)
                        field = trace if sex=="woman" and family=="plate" else transfer(ref,target,trace,sex=="man")
                        mask = (field >= 80) & (target[:,:,3] >= 20)
                        allowed=transfer(original,target,outline,False)
                        # The lower tracing separates the old neck from the arms.
                        # Above the skull let the existing cleanup remove fine
                        # hair and its antialiasing, even outside the traced edge.
                        cx,top=crown(target)
                        last=np.max(np.where(allowed>=65,Y,-1),axis=0)
                        border=np.where(abs(X-cx)<8,top+9,top+5)
                        removable=(Y<=np.maximum(last,border))&(target[:,:,3]>0)
                        pose=ART["banks"][family][str(index)]
                        entries[index] = [encode(mask,pose),encode(removable,pose)]
    assert all(all(entries) for entries in bank.values())
    (SRC/"artpaintedshoulders.js").write_text("// Generated by character-studies/production/pack-shoulders.py\nArtData.twoBodyMovement.shoulders = "+
        json.dumps(bank,separators=(",",":"))+";\nArtData.twoBodyMovement.strandJoins = "+
        json.dumps(strand_joins(),separators=(",",":"))+";\n",encoding="utf8")


if __name__ == "__main__":
    cv2.setNumThreads(1)
    build()
