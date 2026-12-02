"""Fit existing painted cloak panels and new front gauntlet/sabaton paintings to the two frontal dolls."""
from pathlib import Path
from argparse import ArgumentParser
import json
from PIL import Image,ImageFilter
import numpy as np
from cape_mantles import append_mantles

def module(file):
    return json.loads(file.read_text().split('=',1)[1].strip().rstrip(';'))
def fit_pair(target,raw,side,slot):
    # Find each hand and foot on the source silhouette at every occupied row.
    a=np.array(target)[:,:,3];px,py,_=raw['palms'][side]
    H=raw['height']
    if slot=='hands':
        y0=round(py-H*.065);y1=round(py+H*.06)
        cx=px;half=H*.034
    else:
        half=H*.058;cx=150+(px-150)*.55
        yend=np.flatnonzero((a[:,int(cx-half):int(cx+half)]>160).any(axis=1))[-1]
        y0=round(yend-H*.16);y1=yend+1
    rows=[];previous=cx
    for y in range(y0,y1):
        lo=max(0,int(cx-half));hi=min(300,int(cx+half+1))
        xs=np.flatnonzero(a[y,lo:hi]>108)+lo
        groups=np.split(xs,np.flatnonzero(np.diff(xs)>1)+1) if len(xs) else []
        if not groups:continue
        seg=min(groups,key=lambda z:min(abs(z-previous)))
        if len(seg)<2 and slot=='hands':continue
        mid=(int(seg[0])+int(seg[-1]))/2
        if abs(mid-previous)>half*.9:continue
        rows.append([y,int(seg[0]),int(seg[-1])]);previous=mid
    if not rows:raise RuntimeError((slot,side,raw))
    return rows

def paint_rows(tile,canvas,rows,subtle=False):
    # Register extents per anchor, preserve the painted finger gaps and articulated toe.
    y0=rows[0][0];y1=rows[-1][0];tall=y1-y0+1
    raw=tile.resize((max(24,round(tile.width*tall/tile.height)),tall),Image.Resampling.LANCZOS)
    alpha=np.asarray(raw)[:,:,3]
    for y,lo,hi in rows:
        row=y-y0;xx=np.flatnonzero(alpha[row]>35)
        if not len(xx):continue
        line=raw.crop((xx[0],row,xx[-1]+1,row+1))
        if subtle:
            # Retain original painted finger outline instead of stretching the thumb to meet the tunic.
            width=max(1,round((hi-lo+1)*1.05))
        else:width=max(1,hi-lo+2)
        line=line.resize((width,1),Image.Resampling.LANCZOS)
        canvas.alpha_composite(line,(lo,y))
def main():
    ap=ArgumentParser();ap.add_argument('sources',type=Path);ap.add_argument('output',type=Path)
    args=ap.parse_args();src=args.sources;out=args.output
    G=Path(__file__).resolve().parents[2]/'game'
    D=module(G/'src/artpaintedtwo.js');gear=module(G/'src/artpaintedgear.js')
    atlas=Image.open(G/'art'/gear['file']).convert('RGBA')
    ids=['cloak-royal','cloak-silk','cloak-wool','relic-u_b4','relic-u_r4','relic-u_r8','relic-u_w7']
    capes=Image.new('RGBA',(160*len(ids),400))
    for i,item in enumerate(ids):
        x,y,w,h=gear['entries'][item]['rect']
        c=atlas.crop((x,y,x+w,y+h));q=np.array(c)
        tile=Image.new('RGBA',(160,200))
        # Paint from the original material on either side of the opening.
        # Join at the central back fold, without drawing the front clasp or opening on the back.
        for y in range(200):
            v=y/199;sy=round((.21+.755*v)*(h-1))
            xs=np.flatnonzero(q[sy,:,3]>=170)
            if len(xs)<4:continue
            x0=round(36-36*v);wout=160-2*x0
            xx=np.linspace(xs[0],xs[-1],wout)
            inner=(xx-xs[0])/(xs[-1]-xs[0])
            paths=np.where(inner<.5,.07+inner*.67,.595+(inner-.5)*.67)
            sx=np.clip((xs[0]+paths*(xs[-1]-xs[0])).astype(int),0,w-1)
            # Only transfer fabric pixels. Preserve the hem along the curved lower edge.
            for pos,cx in enumerate(sx):
                if q[sy,cx,3]<190:cx=xs[np.argmin(abs(xs-cx))]
                drop=round(8*(abs((pos+.5)/wout-.5)*2)**2)
                shoulder=round(23*(abs((pos+.5)/wout-.5)*2)**1.5)
                if y<shoulder or y>=199-drop:continue
                tile.putpixel((x0+pos,y),tuple(q[sy,cx,:3])+(255,))
        capes.paste(tile,(160*i,0))
        mask=Image.new('RGBA',(160,200),(24,0,240,255));mask.putalpha(tile.getchannel('A'))
        capes.paste(mask,(160*i,200))
    capes.save(out/'fitted-capes.webp',lossless=True,method=6)
    append_mantles(G, out/'fitted-capes.webp', ids)
    fabrics={}
    for slot in ['hands','feet']:
        fabrics[slot]=[Image.open(src/(('gauntlet' if slot=='hands' else 'sabaton')+'-viewer-'+side+'.png')).convert('RGBA') for side in ('left','right')]
    outfits=['tunic','robe','leather','mail','plate','knight']
    atlas=Image.new('RGBA',(600,220*len(outfits)));records={}
    for row,family in enumerate(outfits):
        for sex,raw in enumerate(D['dolls'][family]):
            base=Image.open(G/'art'/raw['file']).convert('RGBA').crop((0,0,300,450))
            original=Image.open(G/'art'/raw['file']).convert('RGBA')
            channels=np.array(original.crop((0,450,300,900)))
            for slot in fabrics:
                dst=Image.new('RGBA',base.size);matte=np.zeros((450,300),np.uint8)
                key=f'{family}-{sex}-{slot}';limbs=[]
                for side,im in enumerate(fabrics[slot]):
                    rows=fit_pair(base,raw,side,slot)
                    if slot=='hands':
                        y0,y1=rows[0][0],rows[-1][0];px,py,_=raw['palms'][side]
                        # The open thumb or a separate finger can sit across a gap from the palm.
                        # Preserve torso/trouser paint there, clearing only the registered hand.
                        for y,lo,hi in rows:
                            matte[y,max(0,lo-1):hi+2]=255
                            left,right=max(0,round(px-raw['height']*.044)),min(300,round(px+raw['height']*.044))
                            band=channels[y,left:right]
                            skin=((band[:,0]==96)|(band[:,0]==192)|(band[:,2]==192))&(band[:,3]>8)
                            matte[y,left:right]=np.maximum(matte[y,left:right],np.uint8(skin)*255)
                        # Width comes from the measured knuckles and cuff. Warp the centerline
                        # smoothly towards the fingertips; individual fingers retain their painting.
                        h=y1-y0+1
                        widths=[ri-le+1 for y,le,ri in rows if y<py+1];cw=round(np.quantile(widths,.91)*1.08)
                        painted=im.resize((cw,h),Image.Resampling.LANCZOS)
                        first=rows[:4];last=rows[-4:]
                        c0=np.median([(l+r)/2 for y,l,r in first]);c1=np.median([(l+r)/2 for y,l,r in last])
                        for y in range(h):
                            amount=(y/(h-1))**1.45;cx=c0+(c1-c0)*amount
                            dst.alpha_composite(painted.crop((0,y,cw,y+1)),(round(cx-cw/2),y+y0))
                    else:paint_rows(im,dst,rows)
                    limbs.append({'axis':raw['palms'][side][:2] if slot=='hands' else [round((rows[-1][1]+rows[-1][2])/2),rows[-1][0]],'rows':rows})
                mat=Image.fromarray(matte);mask=Image.new('RGBA',base.size,'white');mask.putalpha(mat)
                box=Image.fromarray(np.maximum(np.asarray(dst.getchannel('A')),matte)).getbbox();part=dst.crop(box)
                if part.height>110:raise RuntimeError(box)
                # Two slots sit in 150px-wide columns; preserve the original doll-space offset.
                if part.width>150:raise RuntimeError(box)
                xy=[sex*300+(150 if slot=='feet' else 0),row*110]
                atlas.paste(part,tuple(xy));atlas.paste(mask.crop(box),(xy[0],xy[1]+110*len(outfits)))
                records[key]={'r':xy+list(part.size),'offset':list(box[:2]),'limbs':limbs}
    atlas.save(out/'fitted-extremities.webp',lossless=True,method=6)
    (src/'wearable-measurements.json').write_text(json.dumps(records,indent=1))
    (G/'src/artwornfits.js').write_text('/* Generated by pack-worn-paint.py. */\nArtData.wornFits='+json.dumps({k:{'q':r['r'],'p':r['offset']} for k,r in records.items()},separators=(',',':'))+';\n')
if __name__=='__main__':main()
