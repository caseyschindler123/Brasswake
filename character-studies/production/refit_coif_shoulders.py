"""Refit only the mail bib on the native packed tiles using the registered shoulder outlines."""
import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image


def hem(column):
    ink = np.flatnonzero(column >= 48)
    return int(ink[-1]) if len(ink) else -1


def paper_mantle(tile, item, points, contact, hold):
    """Rest the skirt on both painted pauldrons while keeping full-size mail rings."""
    original = np.asarray(tile)
    art = original.copy()
    x0,y0 = item["offset"]
    fw,fh = item["fitSize"]
    w,h = tile.size
    sx,sy=fw/w,fh/h
    start=max(0,min(h,int(np.ceil((hold+1-y0)/sy))))
    alpha=original[:,:,3]
    collider=np.array(contact["samples"])
    cx=points["collar"][0]+14
    collar=points["collar"][1]+16
    center_hem=collar+.31*(collar-(points["crown"][1]+16))
    visible_root=np.flatnonzero(alpha[start-1]>=90)
    roots=[x0+visible_root[0]*sx,x0+(visible_root[-1]+1)*sx]
    art[start:]=0
    for x in range(w):
        px=x0+(x+.5)*sx
        left=px<cx
        end=collider[0,0] if left else collider[-1,0]
        if (left and px<end) or (not left and px>end):continue
        radius=abs(end-cx)
        t=min(1,abs(px-cx)/radius)
        surface=np.interp(px,collider[:,0],collider[:,1])
        root=abs(roots[0 if left else 1]-cx)
        approach=max(0,min(1,(abs(px-cx)-root)/max(1,radius-root)))
        top=hold+max(0,surface-1.4-hold)*approach**.5
        bottom=(1-t**2.25)*center_hem+t**2.25*(surface+2.8)
        # The last couple of source pixels round into the slope.
        end_distance=abs(px-end)
        if end_distance<2.3:
            top+=.7*(1-end_distance/2.3)
            bottom-=.7*(1-end_distance/2.3)
        source_x=x
        inky=np.flatnonzero(alpha[start:,source_x]>=170)+start
        if len(inky)<5:
            for adj in range(1,w):
                source_x=x+(adj if left else -adj)
                if not 0<=source_x<w:break
                inky=np.flatnonzero(alpha[start:,source_x]>=170)+start
                if len(inky)>=5:break
        if not len(inky):continue
        source_start=inky[0]
        y_rows=max(1,round((bottom-top)/sy))
        if inky[-1]-source_start+1<y_rows:
            # Borrow an adjacent continuous vertical band from the same skirt.
            for adj in range(1,w):
                tx=x+(adj if left else -adj)
                if not 0<=tx<w:break
                q=np.flatnonzero(alpha[start:,tx]>=170)+start
                if len(q)>=y_rows:
                    source_x=tx;inky=q;source_start=q[0];break
        for y in range(start,h):
            py=y0+y*sy
            covered=max(0,min(py+sy,bottom)-max(py,top))/sy
            if covered<=0:continue
            sample=y if alpha[y,x]>=230 else int(np.clip(source_start+(py-top)/sy,inky[0],inky[-1]))
            color=original[sample,x if alpha[y,x]>=230 else source_x].copy()
            if color[3]<100:
                sample=inky[int(np.argmin(abs(inky-sample)))]
                color=original[sample,source_x].copy()
            if bottom-(py+.5*sy)<1.6:
                color[:3]=np.rint(color[:3]*.84)
            color[3]=round(255*covered)
            art[y,x]=color
    np.testing.assert_array_equal(art[:start],original[:start])
    return art,start


def fit_tile(tile, item, guide, worn, contact):
    x0, y0 = item["offset"]
    fw, fh = item["fitSize"]
    width, height = tile.size
    sx, sy = fw / width, fh / height
    origin_x, origin_y = 14, 16
    points = guide["points"]
    collar = points["collar"][1] + origin_y
    jaw = points.get("chin")
    ears = [p[1] for name, p in points.items() if name.startswith("ear")]
    # The back has no visible chin. Its neck line and ears anchor the unchanged hood.
    hold = max(ears + [jaw[1] if jaw else min(points["neckL"][1], points["neckR"][1])]) + origin_y + 1
    boundary = min(height, max(0, int(np.ceil((hold + 1 - y0) / sy))))
    head_height = collar - (points["crown"][1] + origin_y)
    shoulder_allowance = max(4, round(head_height * .075))
    collar_allowance = max(5, round(head_height * .10))
    max_y = collar + collar_allowance
    alpha = np.asarray(tile.getchannel("A"))
    bottom = max(hem(alpha[:, x]) for x in range(width))
    reg = lambda row: y0 + (row + 1) * sy - 1
    baseline = reg(bottom)
    slopes = guide["shoulderEdges"]

    # Keep the original painted ring size. A shortened bib follows a rounded neckline
    # with a small flare between the neck roots and the shoulder contact points.
    # Cropping the hanging rings gives a real turned edge without flattening their pitch.
    cx = points["collar"][0] + origin_x
    left = min(points["neckL"][0],points["neckR"][0]) + origin_x
    right = max(points["neckL"][0],points["neckR"][0]) + origin_x
    root_row = min(height-1,max(0,boundary-1))
    root_ink = np.flatnonzero(alpha[root_row] >= 48)
    root_left = x0 + root_ink[0]*sx if len(root_ink) else left
    root_right = x0 + (root_ink[-1]+1)*sx if len(root_ink) else right
    radius_l = max(cx-left,head_height*.13) + head_height*.14
    radius_r = max(right-cx,head_height*.13) + head_height*.14
    def shoulder_at(x):
        return next((y + origin_y for y, lo, hi in slopes if lo + origin_x <= x <= hi + origin_x),None)

    pixels = np.asarray(tile).copy()
    for y in range(boundary,height):
        for x in range(width):
            if not alpha[y,x]: continue
            count = 0
            for sub_x in (.125,.375,.625,.875):
                px=x0+(x+sub_x)*sx
                limit=shoulder_at(px)
                for sub_y in (.125,.375,.625,.875):
                    py=y0+(y+sub_y)*sy
                    t=(py-hold)/max(1,max_y-hold)
                    if t<=0:
                        count+=1
                        continue
                    if t>=1: continue
                    side_l = px < cx
                    radius=radius_l if side_l else radius_r
                    root_width=cx-root_left if side_l else root_right-cx
                    if t < .58:
                        r=root_width+(radius-root_width)*t/.58
                    else:
                        r=radius*max(0,1-((t-.58)/.42)**2)**.5
                    if abs(px-cx)>r:continue
                    if limit is not None and (px<left or px>right) and py>max(hold,limit+shoulder_allowance):continue
                    count+=1
            if count<16:
                pixels[y,x,3]=round(alpha[y,x]*float(count)/16)
                if not pixels[y,x,3]:pixels[y,x]=0
    # Use the actual bare wearer's exterior as a second guide. The measured
    # portrait and the gameplay shoulder can differ by several town pixels.
    # Retain thickness just below the ear, then seat the hem on opaque body.
    ear_base = max(ears) + origin_y + 11
    exterior_start = max(0, int(np.ceil((ear_base + 1 - y0) / sy)))
    for y in range(exterior_start,height):
        py=y0+(y+.5)*sy
        iy=int(np.floor(py))-worn["firstY"]
        if not 0<=iy<len(worn["edges"]) or worn["edges"][iy] is None:continue
        lo,hi=worn["edges"][iy]
        ease=max(0,1-(py-ear_base)/max(1,hold-ear_base))
        margin=6*ease**2
        for x in range(width):
            if not pixels[y,x,3]:continue
            xx=x0+x*sx
            covered=max(0,min(xx+sx,hi+margin)-max(xx,lo-margin))
            pixels[y,x,3]=round(float(pixels[y,x,3])*min(1,covered/sx))
            if not pixels[y,x,3]:pixels[y,x]=0
    if contact:
        pixels, exterior_start=paper_mantle(tile,item,points,contact,hold)
    dest=Image.fromarray(pixels)
    after=np.asarray(dest.getchannel("A"))
    np.testing.assert_array_equal(np.asarray(tile)[:exterior_start],np.asarray(dest)[:exterior_start])
    for x in range(width):
        px=x0+(x+.5)*sx
        edge=hem(after[:,x])
        if edge<boundary:continue
        limit=shoulder_at(px)
        # A source texel can straddle the neck/shoulder boundary on a half-size atlas.
        touches_neck = px + .5*sx >= left and px - .5*sx <= right
        allowance=max_y if limit is None or touches_neck else min(max_y,max(hold,limit+shoulder_allowance))
        if not contact:
            assert reg(edge)<=allowance+sy+1,(guide["name"],x,reg(edge),allowance)

    shoulder_pair = []
    for index, name in enumerate(("neckL","neckR")):
        direction = -1 if index == 0 else 1
        inner = points[name][0] + origin_x
        outer = inner + direction * round(head_height*.28)
        edge_x = inner + direction * round(head_height*.13)
        shoulder_pair.append({"inner":[edge_x,shoulder_at(edge_x)],"outer":[outer,shoulder_at(outer)]})
    if contact:
        # Preserve an auditable margin between a collar-only fit and the old bib.
        new_depth=reg(max(hem(after[:,x]) for x in range(width)))-collar
        assert .25*head_height < new_depth < .36*head_height, guide["name"]
    return dest, {"protectedThroughY":round(reg(exterior_start-1),2), "jaw":jaw and [jaw[0]+origin_x,jaw[1]+origin_y], "collar":[points["collar"][0]+origin_x,collar], "shoulders":shoulder_pair,
                  "paperContacts":{k:v for k,v in contact.items() if k!="samples"} if contact else None,
                  "targetCollarDepth":round(.31*head_height,2) if contact else collar_allowance,"maxTownShoulderDepth":None if contact else shoulder_allowance,"nativePixelHeight":round(sy,3),
                  "oldHemY":round(baseline,2),"newHemY":round(reg(max(hem(after[:,x]) for x in range(width))),2),
                  "upperPixelsChanged":0,"changedNativePixels":int(np.any(np.asarray(tile)!=np.asarray(dest),axis=2).sum())}


def fit_packet(review, source, output):
    meta = json.loads((source/"static-fittings.json").read_text())
    guide = json.loads((review/"bareheaded-36"/"measurements.json").read_text())
    worn=json.loads((Path(__file__).parent/"guides/coif-worn-shoulder-edges.json").read_text())
    contacts=json.loads((Path(__file__).parent/"guides/coif-paper-shoulder-contacts.json").read_text())
    output.mkdir(parents=True,exist_ok=True)
    records = {}
    for profile, page_meta in meta["pages"].items():
        file = profile + ".webp"
        raw = (source/file).read_bytes()
        assert hashlib.sha256(raw).hexdigest() == page_meta["sha256"], file
        with Image.open(source/file) as opened:
            original = opened.convert("RGBA")
        fitted = original.copy()
        for row in guide["views"]:
            if row["character"] != profile: continue
            key = row["name"] + "-head-1"
            item = meta["items"][key]
            x,y,w,h = item["rect"]
            tile, records[row["name"]] = fit_tile(original.crop((x,y,x+w,y+h)),item,row,worn[row["name"]],contacts.get(row["name"]))
            fitted.paste(tile,(x,y))
        fitted.save(output/file,"WEBP",lossless=True,exact=True,method=6)
        data=(output/file).read_bytes()
        page_meta.update(sha256=hashlib.sha256(data).hexdigest(),bytes=len(data))
    assert len(records)==36
    (output/"static-fittings.json").write_text(json.dumps(meta,indent=1))
    (output/"coif-shoulders.json").write_text(json.dumps(records,indent=2)+"\n")
    return records


if __name__ == "__main__":
    ap=argparse.ArgumentParser(description=__doc__)
    for key in ("review","packet","output"): ap.add_argument(key,type=Path)
    args=ap.parse_args()
    if args.packet.resolve()==args.output.resolve(): ap.error("Use distinct source and output packet directories")
    fit_packet(args.review,args.packet,args.output)
