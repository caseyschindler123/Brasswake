"""Repack measured cap shells, hair/ear underlaps and the mail coif onto the identity atlas."""
from argparse import ArgumentParser
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import sys
from PIL import Image
import numpy as np

def read(path):
    return json.loads(path.read_text(encoding='utf-8-sig'))

def extract(page, value, size=(192,176)):
    x,y,w,h,dx,dy,fw,fh=value
    part=page.crop((x,y,x+w,y+h))
    full=Image.new('RGBA',size)
    full.alpha_composite(part.resize((fw,fh)),(dx,dy))
    return full

def cover_ears(im, points):
    """Follow each ear along the inside of the contiguous mail panel. Keep the face opening."""
    a=np.array(im)
    for key,(ex,ey) in points.items():
        if not key.startswith('ear'):continue
        ex+=14;ey+=16
        side=-1 if ex<points['nose'][0]+14 else 1
        for y in range(ey-5,ey+11):
            if not 0<=y<a.shape[0]:continue
            radius=max(0,1-abs((y-ey-2)/9)**2)**.5
            steps=int(round(4*radius))
            for x in range(ex-steps-1,ex+steps+2):
                if a[y,x,3]>=248:continue
                samples=[sx for d in range(1,16) if 0<=(sx:=x+side*d)<a.shape[1] and a[y,sx,3]>=248]
                if samples:
                    a[y,x]=a[y,samples[0]+side*(abs(x-ex)%2)] if 0<=samples[0]+side*(abs(x-ex)%2)<a.shape[1] and a[y,samples[0]+side*(abs(x-ex)%2),3]>=248 else a[y,samples[0]]
    return Image.fromarray(a)

def seat_skirt(im, p):
    """Pull in the broad lower skirt so the mail follows the neck to the sloping shoulders."""
    chin=p['chin'][1]+16
    a=np.array(im); ys,xs=np.where(a[:,:,3]>128)
    cx=p['chin'][0]+14;bottom=max(ys)
    dst=Image.new('RGBA',im.size)
    for y in range(im.height):
        t=max(0,min(1,(y-chin)/max(1,bottom-chin)))
        width=round(im.width*(1-.15*t*t))
        x=round(cx*(1-width/im.width))
        row=im.crop((0,y,im.width,y+1)).resize((width,1),Image.Resampling.LANCZOS)
        dst.paste(row,(x,y))
    return dst

def main():
    ap=ArgumentParser()
    ap.add_argument('review',type=Path);ap.add_argument('packet',type=Path);ap.add_argument('output',type=Path)
    args=ap.parse_args();root=args.review;src=args.packet;out=args.output
    out.mkdir(parents=True,exist_ok=True)
    sys.path.insert(0,str(root.parent.parent/'arttools'))
    from ear_strand_fit import ear_pockets,fit_ear_strands
    meta=read(src/'static-fittings.json')
    landmarks={r['name']:r for r in read(root/'bareheaded-36/measurements.json')['views']}
    caproot=root/'six-view-leather-cap';caps=read(caproot/'items.json')
    review_atlas=root/'four-headwear-fits'; accepted=read(review_atlas/'atlas.json')
    audit={};after={}
    for profile,props in meta['pages'].items():
        original=Image.open(src/(profile+'.webp')).convert('RGBA')
        cap=Image.open(caproot/(profile+'.webp')).convert('RGBA')
        approved_hair=Image.open(review_atlas/accepted['pages'][profile]['file']).convert('RGBA')
        rows={}
        for key,value in meta['items'].items():
            if not key.startswith(profile+'-'):continue
            v=value['rect']+value['offset']+value['fitSize']
            base=extract(original,v)
            name=key.split('-',3)[0:3];name='-'.join(name);view=name.split('-')[-1]
            p=landmarks[name]['points']
            if key.endswith(('-free','-compressed')):
                ident=meta['items'][name+'-identity']
                face=extract(original,ident['rect']+ident['offset']+ident['fitSize']).getchannel('A')
                outline=landmarks[name]['skullOutline'];span=max(x for x,y in outline)-min(x for x,y in outline)
                # The earlier game packet contains oblique views registered to the opposite
                # edge of the skull. Restore the actual reviewed directional painting.
                strands=base
                if view in ('east','northeast','north') and key in accepted['items']:
                    strands=extract(approved_hair,accepted['items'][key])
                updated=fit_ear_strands(strands,face,p,(14,16),span)
                if key=='man-standard-doll-loose-free':
                    from refit_hairline import fit_parted_hairline
                    updated=fit_parted_hairline(updated)
                rem=ear_pockets(updated,face,p,(14,16),span);assert not rem,key
            elif key.endswith('-head-0'):
                updated=extract(cap,caps[key])
            elif key.endswith('-head-1') and view in ('doll','south'):
                updated=cover_ears(base,p)
                if profile.startswith('man-'):updated=seat_skirt(updated,p)
            else:
                rows[key]=(original.crop((v[0],v[1],v[0]+v[2],v[1]+v[3])),v[4:]);continue
            changed=int(np.count_nonzero(np.any(np.asarray(base)!=np.asarray(updated),axis=2)))
            after[key]=changed
            if not changed:rows[key]=(original.crop((v[0],v[1],v[0]+v[2],v[1]+v[3])),v[4:]);continue
            box=updated.getchannel('A').getbbox()
            part=updated.crop(box)
            rows[key]=(part,[box[0],box[1],part.width,part.height])
        x=y=2;rh=0;packed=[]
        for key,(tile,placement) in rows.items():
            if x+tile.width+2>768:x=2;y+=rh+2;rh=0
            packed.append((x,y,tile));v=meta['items'][key]
            v['rect']=[x,y,tile.width,tile.height];v['offset']=placement[:2];v['fitSize']=placement[2:]
            x+=tile.width+2;rh=max(rh,tile.height)
        page=Image.new('RGBA',(768,y+rh+2))
        for x,y,tile in packed:page.paste(tile,(x,y))
        data=BytesIO();page.save(data,'WEBP',lossless=True,method=6)
        b=data.getvalue();(out/(profile+'.webp')).write_bytes(b)
        props.update(sha256=sha256(b).hexdigest(),bytes=len(b),size=list(page.size))
    (out/'static-fittings.json').write_text(json.dumps(meta,indent=1))
    (out/'fit-changes.json').write_text(json.dumps(after,indent=1))
if __name__=='__main__':main()
