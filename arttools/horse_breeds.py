"""Bake the local herd against the approved bay. Requires numpy, Pillow and opencv-python-headless 4.12."""
import argparse
import hashlib
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw

from horse_sources import verify_herd
from mount_contacts import BAND_TOP, SUBFRAMES, pack_contacts

ROOT = Path(__file__).resolve().parents[1]
STUDY = ROOT / 'character-studies/horse-herd'
GAME = ROOT / 'game'
MASTER = Image.open(GAME / 'art/mount/painted-bay.webp').convert('RGBA')
META = json.loads((GAME/'src/artmount.js').read_text().split('const MountArt = ')[1].split(';')[0])
BREEDS = json.loads((STUDY/'breeds.json').read_text(encoding='utf-8-sig'))
W,H = META['size']
Y,X = np.indices((H,W),dtype=np.float32)
GRID = np.dstack((X,Y))
# Closed cutlines on the approved saddle, blanket and cinch. Where the neck
# crosses the saddle the polygon runs around the poll and mane.
SADDLE = [
 [(66,81),(67,66),(69,56),(73,49),(78,45),(88,44),(95,48),(100,57),(102,70),(102,82),(99,83),(96,69),(91,64),(86,62),(81,62),(76,64),(72,71),(69,82)],
 [(64,61),(65,53),(70,45),(77,39),(83,37),(89,39),(94,44),(93,49),(89,52),(85,57),(82,65),(78,71),(74,72),(69,67)],
 [(69,44),(72,42),(76,45),(84,47),(91,45),(95,41),(99,41),(100,48),(99,62),(97,67),(91,70),(87,71),(87,80),(84,81),(81,79),(81,71),(72,69),(69,66)],
 [(70,65),(73,59),(77,58),(80,54),(84,51),(90,50),(96,54),(97,59),(99,65),(100,69),(97,75),(91,81),(87,80),(84,73),(78,68)],
 [(65,69),(67,60),(71,53),(75,47),(80,43),(89,43),(94,47),(98,54),(101,61),(103,70),(100,71),(97,64),(90,61),(83,60),(76,62),(70,65),(68,71)]
]
FRONT = [[(.24,.28),(.36,.24),(.64,.24),(.76,.28),(.73,.49),(.65,.62),(.35,.62),(.26,.50)],
         [(.57,.27),(.73,.19),(.96,.21),(1,.35),(1,.83),(.82,.81),(.64,.57),(.57,.43)]]

def bbox(a):
    yy,xx=np.where(a>96)
    return xx.min(),yy.min(),xx.max()+1,yy.max()+1

def source_views(path):
    raw=np.array(Image.open(path).convert('RGBA'))
    alpha=raw[:,:,3]
    count,labels,stats,_=cv2.connectedComponentsWithStats((alpha>60).astype('uint8'))
    largest=sorted(range(1,count),key=lambda i:-stats[i,cv2.CC_STAT_AREA])[:5]
    ids=sorted(largest,key=lambda i:stats[i,cv2.CC_STAT_LEFT])
    if len(ids)!=5 or min(stats[i,cv2.CC_STAT_AREA] for i in ids)<2000:
        raise ValueError(f'{path}: five separated complete silhouettes required')
    for i in ids:
        x,y,w,h,_=stats[i]
        pad=4
        left,top=max(0,x-pad),max(0,y-pad)
        right,bottom=min(raw.shape[1],x+w+pad),min(raw.shape[0],y+h+pad)
        crop=raw[top:bottom,left:right].copy()
        mask=cv2.dilate(np.uint8(labels[top:bottom,left:right]==i),np.ones((7,7),np.uint8))
        crop[:,:,3]*=mask
        yield Image.fromarray(crop)

def remap(data,coords):
    return cv2.remap(data,coords.astype('float32'),None,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)

def pigment(im):
    # Extend pigment under the transparent fringe for sampling a moving leg.
    a=im[:,:,3]; _,labels=cv2.distanceTransformWithLabels(np.uint8(a<128),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL)
    lut=np.zeros((labels.max()+1,3),np.uint8);lut[labels[a>=128]]=im[:,:,:3][a>=128]
    return np.where((a>=128)[:,:,None],im[:,:,:3],lut[labels])

def field(a):
    inside=(a>96).astype('uint8')
    return cv2.distanceTransform(inside,cv2.DIST_L2,5)-cv2.distanceTransform(1-inside,cv2.DIST_L2,5)

def guide(pixels):
    a=pixels[:,:,3]
    grey=cv2.cvtColor(pixels[:,:,:3],cv2.COLOR_RGB2GRAY)
    return np.uint8(np.clip(72+field(a)*3+grey*(a.astype(float)/255)*.75,0,255))

def pose_maps(row):
    cells=[np.array(MASTER.crop((c*W,row*H,(c+1)*W,(row+1)*H))) for c in range(17)]
    ref=cells[0]
    base=np.array(META['registration'][row][0],np.float32).reshape(2,2)
    maps=[GRID];flow=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    flow.setFinestScale(0)
    for c in range(1,17):
        points=np.array(META['registration'][row][c],np.float32).reshape(2,2)
        # The saddle and bit seed the registration before dense tracking.
        vector=points[1]-points[0];old=base[1]-base[0]
        angle=np.clip(np.arctan2(old[1],old[0])-np.arctan2(vector[1],vector[0]),-.4,.4)
        scale=np.clip(np.linalg.norm(old)/max(1,np.linalg.norm(vector)),.85,1.18)
        rot=scale*np.array([[np.cos(angle),-np.sin(angle)],[np.sin(angle),np.cos(angle)]],np.float32)
        initial=(GRID-points[0])@rot.T+base[0]
        delta=flow.calc(guide(cells[c]),remap(guide(ref),initial),None)
        maps.append(remap(initial,GRID+delta))
    return cells,maps

def saddle(row,ref):
    mask=Image.new('L',(W*4,H*4))
    ImageDraw.Draw(mask).polygon([(x*4,y*4) for x,y in SADDLE[row]],fill=255)
    pixels=ref.copy()
    pixels[:,:,3]=np.minimum(pixels[:,:,3],np.asarray(mask.resize((W,H),Image.Resampling.LANCZOS)))
    return pixels

def align(view,ref):
    x,y,right,bottom=bbox(ref[:,:,3])
    h=bottom-y
    # Retain breed build while keeping ears, shoulders and floor in the rig envelope.
    width=round(.65*(view.width/view.height*h)+.35*(right-x))
    width=min(W-6,width)
    target=Image.new('RGBA',(W,H))
    left=max(1,min(W-width-1,round((x+right-width)/2)))
    target.alpha_composite(view.resize((width,h),Image.Resampling.LANCZOS),(left,y))
    return np.asarray(target)

def tone_table(reference, painting, zone):
    # Preserve native hair strands and moving leg highlights with the new
    # painting's own measured shadow, midtone and highlight pigments.
    take=(reference[:,:,3]>168)&zone
    other=(painting[:,:,3]>168)&zone
    if np.count_nonzero(other)<12:
        raise ValueError('Insufficient pigment for a limb or tail')
    intensities=cv2.cvtColor(reference[:,:,:3],cv2.COLOR_RGB2GRAY)[take]
    colors=painting[:,:,:3][other]
    order=np.argsort(colors@np.array([.299,.587,.114]))
    knots=np.linspace(0,1,13)
    keys=np.quantile(intensities,knots)
    colors=colors[order]
    swatches=[colors[max(0,int((q-.045)*len(colors))):max(1,min(len(colors),int((q+.045)*len(colors))))].mean(0) for q in knots]
    return np.column_stack([np.interp(np.arange(256),keys,np.array(swatches)[:,ch]) for ch in range(3)])

def materials(row,ref,wild):
    l,t,r,b=bbox(ref[:,:,3]);u=(X-l)/(r-l);v=(Y-t)/(b-t)
    tail=(u<.19)&(v>.29)&(v<.79) if row in (1,2,3) else (abs(u-.5)<.14)&(v>(.04 if row==0 else .46))&(v<(.16 if row==0 else .78))
    legs=(v>.73)&(v<.97)
    return tone_table(ref,wild,tail),tone_table(ref,wild,legs)

def paint_pose(row,col,current,coords,wild,paints):
    rgb=remap(pigment(wild),coords).astype(float)
    seat_x,seat_y,bit_x,_=META['registration'][row][col]
    gray=cv2.cvtColor(current[:,:,:3],cv2.COLOR_RGB2GRAY)
    a=current[:,:,3]
    # Outstretched tails and hooves expose surfaces hidden in the standing
    # painting. These use native gait brushwork through separate pigment maps.
    leg=np.clip((Y-seat_y-(34 if row in (0,4) else 26))/12,0,1)
    if row in (1,2,3):
        leg*=np.clip((bit_x-X)/14,0,1)
        boundary=seat_x-[0,20,31,19,0][row]
        tail=np.clip((boundary-X+4)/8,0,1)
        if row!=3:tail*=np.clip((seat_y+39-Y)/12,0,1)
    else:
        tail=np.zeros((H,W))
    local=cv2.GaussianBlur(np.where(a>80,gray,65).astype(float),(0,0),1.6)
    relief=np.clip((gray+22.)/(local+22),.74,1.3)
    # Avoid transferring tooled saddle shadows into a wild coat.
    outside=np.clip((abs(X-seat_x)-18)/9,0,1)
    rgb*=relief[:,:,None]**(outside[:,:,None]*.7)
    rgb=rgb*(1-tail[:,:,None])+paints[0][gray]*tail[:,:,None]
    rgb=rgb*(1-leg[:,:,None])+paints[1][gray]*leg[:,:,None]
    return Image.fromarray(np.dstack((np.uint8(np.clip(rgb,0,255)),a)))

def bare_withers(pic,row,col,tack):
    if row not in (1,2,3):
        return pic
    rgba=np.array(pic)
    sx=META['registration'][row][col][0]
    half={1:12,2:19,3:13}[row]
    left,right=round(sx-half),round(sx+half)
    tops=[]
    for x in (left,right):
        heights=[]
        for u in range(x-1,x+2):
            solid=np.flatnonzero(rgba[:,u,3]>110)
            if solid.size: heights.append(solid[0])
        if not heights:return pic
        tops.append(np.median(heights))
    t=np.clip((X-left)/(right-left),0,1)
    curve=tops[0]*(1-t)+tops[1]*t+2*np.sin(np.pi*t)
    nearby=cv2.dilate(tack[:,:,3],np.ones((7,7),np.uint8))>15
    band=(X>left)&(X<right)&nearby
    limit=np.clip((Y-curve+.65)*255,0,255).astype('uint8')
    rgba[:,:,3]=np.where(band,np.minimum(rgba[:,:,3],limit),rgba[:,:,3])
    return Image.fromarray(rgba)

def fit_girth(tack,pic,row,col):
    if row!=2:return tack
    # In side view the visible girth wraps under the barrel. Measure the
    # painted belly for this build, preserving the pad and its buckle.
    body=np.array(pic)[:,:,3]
    seat=round(META['registration'][row][col][0])
    x0=max(1,seat-8);x1=min(W-1,seat+9)
    yy,xx=np.where(tack[:,x0:x1,3]>110)
    if not len(yy):raise ValueError('Side girth missing')
    end=int(yy.max());center=round(float(np.median(xx[yy>=end-2])))+x0
    top=end-8
    warped=tack.copy()
    for x in range(max(0,center-8),min(W,center+9)):
        column=body[:,x]>90
        if not column[top]:continue
        gaps=np.where(~column[top:])[0]
        if not len(gaps):continue
        belly=top+int(gaps[0])-1
        bottom=min(top+23,belly)
        if bottom<=top:continue
        warped[top:,x]=0
        for y in range(top,bottom+1):
            src=round(top+(y-top)*(end-top)/(bottom-top))
            warped[y,x]=tack[src,x]
            warped[y,x,3]=min(warped[y,x,3],body[y,x])
    return warped

def foremask(pic,row):
    x,y,r,b=bbox(np.array(pic)[:,:,3])
    mask=Image.new('L',(W,H))
    ImageDraw.Draw(mask).polygon([(round(x+u*(r-x)),round(y+v*(b-y))) for u,v in FRONT[row]],fill=255)
    out=Image.new('RGBA',pic.size);out.paste(pic,(0,0),mask);return out

def checksum(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def build(breed,geometry,archive):
    source=archive/'paint'/(breed['id']+'.png')
    dst=GAME/'art/mount/herd'/(breed['id']+'.webp');dst.parent.mkdir(parents=True,exist_ok=True)
    atlas=Image.new('RGBA',(MASTER.width,MASTER.height+5*H))
    for row,view in enumerate(source_views(source)):
        cells,maps=geometry[row];ref=cells[0]
        wild=align(view,ref)
        paints=materials(row,ref,wild)
        gear=saddle(row,ref)
        poses=[]
        for col,(cell,coords) in enumerate(zip(cells,maps)):
            pic=Image.fromarray(wild) if col==0 else paint_pose(row,col,cell,coords,wild,paints)
            tack=remap(gear,coords)
            if col:pic=bare_withers(pic,row,col,tack)
            tack=fit_girth(tack,pic,row,col)
            poses.append(pic);atlas.paste(pic,(col*W,row*H))
            if row<2:atlas.paste(foremask(pic,row),(col*W,(row+5)*H))
            # The raised pommel and cantle can extend above the bare topline.
            atlas.paste(Image.fromarray(tack),(col*W,MASTER.height+row*H))
        for gait,name in enumerate(('walk','gallop')):
            start=1+gait*8
            pack_contacts(atlas,row,gait,poses[start:start+8],META['stride'][name],META['groundBand']['start'],17)
    atlas.save(dst,lossless=True,method=4)
    return {'id':breed['id'],'name':breed['name'],'sourceSha256':checksum(source),'sha256':checksum(dst),'bytes':dst.stat().st_size}

def update_inventory(records):
    path=ROOT/'arttools/packed_manifest.json'
    entries=json.loads(path.read_text())
    updates={}
    for breed in records:
        name='art/mount/herd/'+breed['id']+'.webp'
        updates[name]={'path':name,'size':breed['bytes'],'sha256':breed['sha256'],'dimensions':[MASTER.width,MASTER.height+5*H]}
    entries=[entry for entry in entries if entry['path'] not in updates]
    index=next(i for i,e in enumerate(entries) if e['path']=='art/mount/painted-bay.webp')
    entries[index:index]=[updates[k] for k in sorted(updates)]
    path.write_text(json.dumps(entries,indent=2,ensure_ascii=False)+'\n',encoding='utf8')

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--only',choices=[b['id'] for b in BREEDS])
    parser.add_argument('--source-archive',required=True,type=Path)
    args=parser.parse_args()
    archive=args.source_archive.resolve()
    verify_herd(archive)
    cv2.setNumThreads(1)
    geometry=[pose_maps(r) for r in range(5)]
    records=[]
    for breed in BREEDS:
        if not args.only or breed['id']==args.only:
            records.append(build(breed,geometry,archive));print('Packed',breed['name'],flush=True)
    if not args.only:
        update_inventory(records)
        catalog={b['id']:b['name'] for b in BREEDS}
        module='/* Generated by arttools/horse_breeds.py */\nconst HorseCatalog = '+json.dumps(catalog,ensure_ascii=False)+';\nif(typeof module!=="undefined")module.exports=HorseCatalog;\n'
        (GAME/'src/horse_catalog.js').write_text(module,encoding='utf8')
        (STUDY/'manifest.json').write_text(json.dumps({'template':checksum(GAME/'art/mount/painted-bay.webp'),'tackY':MASTER.height,'breeds':records},indent=2)+'\n',encoding='utf8')

if __name__=='__main__':
    main()
