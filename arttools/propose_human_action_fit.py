"""Draft sprite registration from local pose landmarks and a reviewed sheet layout.

The landmarks are estimates. Check the overlay and the packed sprite before
adopting the proposed registration. The packer needs only the selected receipt
and original source PNG, so replay doesn't require a pose model.
"""
import argparse
from hashlib import sha256
import json
from math import hypot
from pathlib import Path
from statistics import median

from PIL import Image
from pack_human_actions import extract

MATERIAL = {"tunic":"cloth", "robe":"cloth", "leather":"leather",
            "mail":"plate", "plate":"plate", "knight":"plate"}


def mix(a, b, part):
    return [a[i] * (1 - part) + b[i] * part for i in range(2)]


def polygon(points):
    return [[round(x), round(y)] for x,y in points]


def sleeve(start, end, width_a, width_b, extension=0):
    dx,dy = end[0]-start[0],end[1]-start[1]
    length = hypot(dx,dy) or 1
    nx,ny = -dy/length,dx/length
    x,y = end[0]+dx/length*extension,end[1]+dy/length*extension
    return polygon([(start[0]+nx*width_a,start[1]+ny*width_a),
                    (x+nx*width_b,y+ny*width_b),(x-nx*width_b,y-ny*width_b),
                    (start[0]-nx*width_a,start[1]-ny*width_a)])


def hints(rect, pose, row, scale, ground_x, ground_y):
    bearing, outfit = row["bearing"],row["outfit"]
    strength = 1 / scale
    xy=lambda i:pose[i][:2]
    near={2:'left',3:'left',5:'right',6:'right',7:'right'}.get(bearing,'right')
    shoulders=mix(xy(11),xy(12),.5)
    hips=mix(xy(23),xy(24),.5)
    torso=mix(shoulders,hips,.4)
    socks=max(xy(27)[1],xy(28)[1])
    head=mix(xy(7),xy(8),.5)
    head[1]-=strength*4.2
    cap_width=strength*5.2
    head_y=head[1]
    masks=[]
    f=(hips[1]+strength*7.5 if outfit!='robe' else socks-strength*2)
    if "fall" in row["actions"]:
        for hip,knee,ankle,toe in ((23,25,27,31),(24,26,28,32)):
            if outfit not in ("plate","knight"):
                masks.append(("trim",sleeve(xy(hip),xy(knee),strength*4.5,strength*3.5)))
                masks.append(("trim",sleeve(xy(knee),xy(ankle),strength*3.6,strength*2.8)))
            masks.append(("boots",sleeve(xy(ankle),xy(toe),strength*2.7,strength*2.5,strength*1.6)))
    else:
        if outfit not in ('plate','knight'):
            masks.append(('trim',polygon([(rect[0],f),(rect[2],f),(rect[2],rect[3]),(rect[0],rect[3])])))
        socks_region=socks-strength*2
        masks.append(('boots',polygon([(rect[0],socks_region),(rect[2],socks_region),
                                       (rect[2],rect[3]),(rect[0],rect[3])])))
    sockets={
        "head":[*head,.35],"collar":[*shoulders,.45],"torso":[*torso,.50],"waist":[*hips,.50],
    }
    wrapped=outfit in ('plate','knight')
    sides=(('left',11,13,15,19,21,27,31),('right',12,14,16,20,22,28,32))
    for side,shoulder,elbow,wrist,index,thumb,ankle,toe in sides:
        palm=mix(xy(wrist),mix(xy(index),xy(thumb),.42),.63)
        closer=side==near
        depth=.9 if closer else .23
        sockets[side+'Shoulder']=[*mix(xy(shoulder),torso,.2),depth]
        sockets[side+'Elbow']=[*xy(elbow),depth]
        sockets[side+'Forearm']=[*mix(xy(elbow),palm,.62),depth]
        sockets[side+'Palm']=[*palm,depth]
        sockets[side+'Foot']=[*mix(xy(ankle),xy(toe),.8),depth]
        cuff=xy(wrist) if outfit=='robe' or wrapped else mix(xy(shoulder),xy(elbow),.68) if outfit=='mail' else xy(elbow)
        if outfit == 'mail':
            masks.append(('skin',sleeve(cuff,xy(elbow),strength*2.4,strength*2.1)))
        masks.append(('gloves' if wrapped else 'skin',sleeve(
            cuff if outfit=='robe' or wrapped else xy(elbow),palm,
            strength*(1.75 if outfit=='robe' else 2.4),strength*2.0,strength*1.4)))
    masks.append(('hair',polygon([(head[0]-cap_width,head_y-strength*2),(head[0]+cap_width,head_y-strength*2),
        (head[0]+cap_width,head_y+strength*9.4),(head[0]+strength*2.7,head_y+strength*13),
        (head[0]-cap_width,head_y+strength*11.2)])))
    return {"rect":rect,"ground":[ground_x,ground_y],"crown":head,"sockets":sockets,
            "feet":[xy(31),xy(32)],"masks":masks}


def proposal(source, landmarks, layout):
    painting=Image.open(source).convert("RGBA")
    width,height=painting.size
    digest=sha256(source.read_bytes()).hexdigest()
    rows=layout["rows"]
    if len(landmarks)!=len(rows)*4:
        raise ValueError("Landmarks do not match the four columns in the sheet")
    for i,row in enumerate(rows):
        if row.get("skip"):
            continue
        cels=[]
        for phase in range(4):
            rect=row["rects"][phase] if "rects" in row else [
                round(phase*width/4),round(i*height/len(rows)),
                round((phase+1)*width/4),round((i+1)*height/len(rows))]
            pose=landmarks[i*4+phase]
            if pose is None:
                raise ValueError(f"No detected pose in row {i}, column {phase}")
            art,offset=extract(painting,rect,layout.get('matte',False))
            cels.append((rect,pose,art,offset))
        scale=row.get('scale',(76 if row['body']=='man' else 71)/median(
            art.height for _,_,art,_ in cels[:2]))
        figures=[]
        rel_x=median(mix(pose[27],pose[28],.5)[0]-bounds[0] for bounds,pose,_,_ in cels[:2])
        baseline=median(off[1]+cell.height-bounds[1] for bounds,_,cell,off in cels[:2])
        for phase,(rect,pose,art,offset) in enumerate(cels):
            ground_y=offset[1]+art.height if "fall" in row["actions"] else rect[1]+baseline
            frame=hints(rect,pose,row,scale,round(rect[0]+rel_x),round(ground_y))
            if 'blade' in row:frame['blade']=row['blade'][phase]
            if 'weaponView' in row:frame['weaponView']=row['weaponView'][phase]
            if 'drawnString' in row:frame['drawnString']=row['drawnString'][phase]
            figures.append(frame)
        yield {"id":row["id"],"source":source.name,"sha256":digest,"body":row["body"],
               "bearing":row["bearing"],"outfit":row["outfit"],"actions":row["actions"],
               "mirrors":row.get("mirrors",[]),
               "matte":layout.get("matte",False),"prompt":layout["prompt"],
               "headWidth":9.5 if row["body"]=="man" else 8.6,"material":MATERIAL[row["outfit"]],
               "scale":scale,"protectGoldTrim":row["outfit"]=="knight","cels":figures}


if __name__ == "__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source",type=Path)
    parser.add_argument("landmarks",type=Path)
    parser.add_argument("layout",type=Path)
    parser.add_argument("output",type=Path)
    args=parser.parse_args()
    sheets=list(proposal(args.source,json.loads(args.landmarks.read_text(encoding="utf-8")),
                        json.loads(args.layout.read_text(encoding="utf-8"))))
    args.output.write_text(json.dumps(sheets,indent=2)+"\n",encoding="utf-8")
