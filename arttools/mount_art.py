"""Pack five painted projections, per-phase saddle/bridle anchors and front neck occlusion."""
from pathlib import Path
import hashlib
import json
from PIL import Image,ImageDraw
import numpy as np
from horse_sources import STUDY, verify_bay
from mount_contacts import BAND_BOTTOM, BAND_TOP, SUBFRAMES, WINDOWS, SOLE_X, sole_and_rows, pack_contacts
import math
import argparse
root=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--source-archive',required=True,type=Path)
archive=parser.parse_args().source_archive.resolve()
verify_bay(archive)
base=archive/'bay'
game=root/'game'

def segment_idle(im):
    a=np.array(im)
    rgb=a[:,:,:3].astype(float)
    low=rgb.min(axis=2)
    # The resting plate contains a cream matte even where the source alpha
    # is nearly opaque. Recover coverage against adjacent real coat pigment.
    core=(low<163)&(a[:,:,3]>224)
    edge=~core
    best=np.zeros(core.shape,dtype=bool)
    a[edge,3]=0
    for dy,dx in sorted(((y,x) for y in range(-3,4) for x in range(-3,4)),key=lambda d:d[0]**2+d[1]**2):
        valid=np.roll(core,(dy,dx),(0,1))&edge&~best
        iy,ix=np.where(valid)
        sample=rgb[iy-dy,ix-dx]
        matte=np.array([234,231,228])
        pigment=matte-sample
        coverage=np.clip(((matte-rgb[iy,ix])*pigment).sum(1)/np.maximum(1,(pigment*pigment).sum(1)),0,1)
        coverage=np.clip((coverage-.12)/.88,0,1)
        a[iy,ix,:3]=sample.astype('uint8')
        a[iy,ix,3]=np.rint(255*coverage).astype('uint8')
        best[valid]=True
    im=Image.fromarray(a)
    cols=(np.sum(a[:,:,3]>144,axis=0)>5).nonzero()[0]
    runs=np.split(cols,np.where(np.diff(cols)>10)[0]+1)
    assert len(runs)==5
    return [im.crop((max(0,int(r[0])-3),0,min(im.width,int(r[-1])+4),im.height)) for r in runs]
def trimmed(im):
    a=im.getchannel('A').point(lambda v:0 if v<18 else v)
    im.putalpha(a)
    b=a.point(lambda v:255 if v>80 else 0).getbbox()
    return im.crop((max(0,b[0]-1),max(0,b[1]-1),min(im.width,b[2]+1),min(im.height,b[3]+1)))
def sources():
    stands=segment_idle(Image.open(base/'paint-idle.png').convert('RGBA'))
    for row in range(5):
        file=base/('paint-'+str(row)+'.png') if row!=1 else base/'painted-source.png'
        im=Image.open(file).convert('RGBA')
        frames=[trimmed(stands[row])]
        for k in range(16):
            x,y=k%4,k//4
            rect=(x*im.width,y*im.height,(x+1)*im.width,(y+1)*im.height)
            frames.append(trimmed(im.crop(tuple(round(v/4) for v in rect))))
        yield frames

size=(168,152)
band_start=152*7
atlas=Image.new('RGBA',(168*17,band_start+math.ceil(5*2*8*SUBFRAMES/17)*(BAND_BOTTOM-BAND_TOP)))
# A brisk extended walk and the gallop reference cycle, at the existing travel speeds.
periods={'Walk':1.064,'Gallop':7/12}


registration=[]
seats=[(84,42),(79,39),(84,36),(86,46),(84,45)]
heights=[110,111,104,116,116]
# Seat centres, measured in hundredths of each source silhouette. Idle, then eight phases per gait.
landmarks=[
 [(50,20)]+[(50,17)]*8+[(50,22)]*8,
 [(43,24)]+[(41,23)]*8+[(49,25)]*8,
 [(46,25)]+[(45,23),(46,24),(45,23),(45,24),(46,26),(46,24),(46,24),(45,24)]+[(49,21),(50,21),(52,19),(52,19),(52,22),(50,22),(50,22),(50,21)],
 [(51,30)]+[(48,30),(49,30),(49,30),(49,30),(49,30),(49,30),(50,30),(50,30)]+[(55,31),(55,31),(56,32),(56,31),(55,31),(55,31),(55,30),(55,30)],
 [(50,37)]+[(50,36)]*8+[(50,38)]*8,
]
se=Image.open(base/'southeast.webp').convert('RGBA')
for row,poses in enumerate(sources()):
    gait=json.loads((STUDY/'bay'/f'rig-{row}.json').read_text())
    scale=heights[row]/np.median([p.height for p in poses[1:9]])
    if row==2: scale*=.90
    rig=[f['RiderSeat'] for n in ('Walk','Gallop') for f in gait[n]['frames']]
    origin=np.mean(rig[:8],axis=0)
    records=[]
    for col,pic in enumerate(poses):
        seat=np.array(seats[row])+[0,12]+(0 if not col else (np.array(rig[col-1])-origin)/1.05)
        factor=scale if col else heights[row]/pic.height
        dims=np.rint(np.array(pic.size)*factor).astype(int)
        pos=np.rint(seat-dims*np.array(landmarks[row][col])/100).astype(int)
        canvas=Image.new('RGBA',size)
        if row==1 and col:
            x=((col-1)%8)*168;y=int(col>8)*136
            canvas.paste(se.crop((x,y,x+168,y+136)),(0,12))
        else:
            assert min(pos)>=0 and all(pos+dims<=size),(row,col,pos,dims)
            canvas.alpha_composite(pic.resize(tuple(dims),Image.Resampling.LANCZOS),tuple(pos))
        if row==2 and col:
            gait_index,phase=divmod(col-1,8)
            hint=SOLE_X[row][gait_index][phase]
            if hint is not None:
                sole,_,_=sole_and_rows(canvas,hint)
                # In profile both lateral feet share the ground plane. Settle
                # the body and rider together before the leg takes the load.
                drop=round((116-int(sole[1]))*.75)
                shifted=Image.new('RGBA',size)
                shifted.paste(canvas,(0,drop))
                canvas=shifted
                seat=seat+[0,drop]
        yy,xx=np.where(np.asarray(canvas.getchannel('A'))>100)
        assert len(xx)>350 and xx.min()>0 and xx.max()<167 and yy.min()>0 and yy.max()<151
        x0,y0=xx.min(),yy.min();w=xx.max()-x0+1;h=yy.max()-y0+1
        if row in (1,2,3):
            upper=yy<y0+h*(.82 if row==1 else .56)
            end=xx[upper].max()
            bit=[end-max(2,w*.04),np.median(yy[upper & (xx>=end-2)])-2]
        else: bit=[x0+w*.62,y0+h*(.54 if row==0 else .09)]
        atlas.paste(canvas,(col*168,row*152))
        if row<2:
            poly=([(0.24,.28),(.36,.24),(.64,.24),(.76,.28),(.73,.49),(.65,.62),(.35,.62),(.26,.50)] if row==0 else [(.57,.27),(.73,.19),(.96,.21),(1,.35),(1,.83),(.82,.81),(.64,.57),(.57,.43)])
            mask=Image.new('L',size)
            ImageDraw.Draw(mask).polygon([(round(x0+x*w),round(y0+y*h)) for x,y in poly],fill=255)
            over=Image.new('RGBA',size);over.paste(canvas,(0,0),mask)
            atlas.paste(over,(col*168,(5+row)*152))
        for px,py in (seat,bit):
            if canvas.getpixel((round(px),round(py)))[3] < 128:
                raise ValueError(f'Saddle or bridle outside the painting in row {row}, phase {col}')
        records.append([round(float(c),2) for c in (*seat,*bit)])
    registration.append(records)
    for g,name in enumerate(('Walk','Gallop')):
        cells=[atlas.crop((c*168,row*152,(c+1)*168,(row+1)*152)) for c in range(1+g*8,9+g*8)]
        stride=gait[name]['tilesPerSecond']*periods[name]
        pack_contacts(atlas,row,g,cells,stride,band_start,17)
out=game/'art/mount/painted-bay.webp';atlas.save(out,lossless=True,method=6)
metadata={'image':'mount/painted-bay.webp','size':size,'origin':[84,117],'frames':8,'stride':{k.lower():gait[k]['tilesPerSecond']*periods[k] for k in ('Walk','Gallop')},'registration':registration,'groundBand':{'y':BAND_TOP,'bottom':BAND_BOTTOM,'start':band_start,'columns':17,'subframes':SUBFRAMES},'strikes':{name:[lo/8 for lo,hi in windows] for name,windows in zip(('walk','gallop'),WINDOWS)}}
(game/'src/artmount.js').write_text('/* Generated from the painted bay pose measurements. */\nconst MountArt = '+json.dumps(metadata,separators=(',',':'))+';\nif (typeof module !== "undefined") module.exports = MountArt;\n')
print('85 poses, 34 foremost-neck masks',hashlib.sha256(out.read_bytes()).hexdigest())
