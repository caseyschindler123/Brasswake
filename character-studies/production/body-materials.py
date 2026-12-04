"""Bake clothing and exposed-skin ownership once, in native painting coordinates.
Run with Pillow, NumPy and OpenCV. No model or image classifier ships in the game.
Doll contours are in the 300 x 450 master. Tunic and robe traces are measured
on native paintings and registered separately for each outfit and pose.
"""
import argparse
import base64
import hashlib
from functools import lru_cache
import json
from pathlib import Path
import subprocess
import cv2
import numpy as np
from PIL import Image
from pose_materials import Traces

ROOT = Path(__file__).resolve().parents[2]
GAME = ROOT/'game'
FAMILIES = ('tunic','robe','leather','mail')
CLOTH, SKIN, OTHER = 1, 2, 3
GAIT_GUIDES = Path(__file__).parent/'guides'/'gait-materials'
cv2.setRNGSeed(438)
cv2.setNumThreads(1)

def poly(im, points, value):
    cv2.fillPoly(im,[np.asarray(points,np.int32)],value)

def doll(frame, source):
    family, female = frame['outfit'], frame['sex']
    y,x = np.indices(source.shape[:2])
    labels = np.full(y.shape,OTHER,np.uint8)
    # Trace the near/far edge of each arm separately to retain the belt and waist.
    if female:
        neck=[(134,99),(142,96),(161,96),(165,107),(171,111),(163,118),(151,122),(138,117),(132,113)]
        arms=[[(99,145),(122,154),(118,171),(113,187),(107,217),(109,244),(111,267),(85,267)],
              [(180,154),(201,145),(215,267),(191,267),(192,240),(194,222),(189,207),(184,190),(181,169)]]
        collar=[(109,119),(133,109),(140,115),(151,120),(162,115),(168,109),(190,118)]
        sleeve=[(101,146),(124,156),(128,165),(128,181),(175,182),(179,157),(202,148)]
        waist=[(125,180),(145,183),(165,182),(178,180),(179,189),(162,195),(140,194),(125,190)]
        strap=[(161,190),(168,189),(172,227),(169,234),(164,232)]
        cuffs=[(98,227),(110,229),(192,229),(207,227)]
        skirt=[(126,184),(176,184),(194,232),(192,233),(184,211),(187,234),
               (174,237),(162,240),(150,241),(137,240),(125,237),(117,235),
               (119,213),(113,232),(109,233)]
        bottom=371
    else:
        neck=[(138,81),(164,81),(166,88),(176,94),(169,101),(152,106),(137,101),(128,94)]
        arms=[[(88,131),(116,143),(116,153),(111,176),(104,199),(99,216),(103,239),(109,259),(81,259)],
              [(189,142),(211,131),(223,260),(193,260),(198,240),(202,221),(198,198),(192,174)]]
        collar=[(97,106),(129,91),(138,98),(151,102),(165,98),(173,91),(203,105)]
        sleeve=[(89,133),(115,145),(120,156),(121,177),(182,177),(187,146),(213,134)]
        waist=[(119,172),(144,176),(169,175),(185,171),(185,182),(162,187),(140,187),(120,181)]
        strap=[(159,181),(166,181),(172,225),(169,231),(163,227)]
        cuffs=[(82,221),(105,220),(198,220),(222,221)]
        skirt=[(120,179),(182,179),(195,229),(192,230),(185,207),(189,230),
               (179,233),(165,235),(151,236),(138,235),(127,233),(116,231),
               (119,207),(112,230),(108,229)]
        bottom=370
    if family in ('tunic','robe'):
        poly(labels,collar+list(reversed(sleeve)),CLOTH)
        poly(labels,skirt,CLOTH)
    if family=='robe':
        # The outer robe silhouette comes from this painting's alpha.
        poly(labels,[collar[0],*collar[1:],(231,cuffs[3][1]),(198,cuffs[2][1]),(188,190),
                     (217,bottom),(87,bottom),(115,190),(105,cuffs[1][1]),(72,cuffs[0][1])],CLOTH)
    for index,arm in enumerate(arms):
        area=np.zeros_like(labels);poly(area,arm,1)
        if family in ('robe','mail','leather'):
            if family=='robe': edge=cuffs[index*2][1]
            elif family=='mail': edge=188 if female else 178
            else: edge=177 if female else 168
            if family=='leather':
                if female:
                    sleeves=[[(100,139),(113,146),(120,144),(119,160),(117,179),(95,174)],
                             [(179,144),(190,146),(200,138),(205,173),(181,179),(179,158)]]
                else:
                    sleeves=[[(92,124),(105,132),(116,131),(118,145),(114,172),(86,166)],
                             [(188,131),(199,133),(213,124),(219,166),(193,173),(189,151)]]
                poly(labels,sleeves[index],CLOTH)
            area[y<edge]=0
        labels[area!=0]=SKIN
    poly(labels,neck,SKIN)
    if family in ('tunic','robe'):
        poly(labels,waist,OTHER);poly(labels,strap,OTHER)
    refined=np.full(labels.shape,OTHER,'uint8')
    for owner in (CLOTH,SKIN):
        refined[follow_edge(source,labels==owner,4)]=owner
    if family=='tunic':
        # Preserve the actual split hem where the trouser is visible beneath it.
        # Matching warm brown values alone cannot distinguish this seam.
        hem=np.zeros_like(labels)
        poly(hem,skirt,1)
        refined[(y>200)&(hem==0)&(refined==CLOTH)]=OTHER
    labels=refined
    labels[y<(94 if female else 79)]=0
    labels[source[:,:,3]==0]=0
    return labels

@lru_cache(maxsize=64)
def image(file):
    return np.asarray(Image.open(GAME/'art'/file).convert('RGBA'))

def crop(f):
    x,y,w,h=f['r']
    return image(f['file'])[y:y+h,x:x+w]

def follow_edge(im, inside, radius):
    """Refine only the two-pixel contour band against the original painting."""
    if not inside.any():return inside
    kernel=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*radius+1,)*2)
    band=cv2.dilate(inside.astype('uint8'),kernel)!=0
    core=cv2.erode(inside.astype('uint8'),np.ones((3,3),'uint8'))!=0
    markers=np.full(inside.shape,cv2.GC_BGD,'uint8')
    markers[band]=cv2.GC_PR_BGD
    markers[inside]=cv2.GC_PR_FGD
    markers[core]=cv2.GC_FGD
    markers[im[:,:,3]<24]=cv2.GC_BGD
    if np.count_nonzero(markers==cv2.GC_FGD)<5:return inside
    models=[np.zeros((1,65),'float64') for _ in range(2)]
    cv2.grabCut(im[:,:,:3].copy(),markers,None,*models,2,cv2.GC_INIT_WITH_MASK)
    return (markers&1)!=0

def movement(f, im, traces):
    guide = traces.get(f)
    labels=np.full(guide.shape,OTHER,'uint8')
    for owner in (CLOTH,SKIN):
        labels[follow_edge(im,guide==owner,2)]=owner
    labels[(guide==OTHER)&(labels!=SKIN)]=OTHER
    # Head art and hair overlap are resolved separately for the fitted identity.
    # Use the actual registered crown, so a raised arm beside the face retains
    # its body material at the same height as the head.
    y,x = np.indices(labels.shape)
    cx,cy = np.array(f['crown'])*.59 + [76,37] - f['offset']
    head = ((x-cx)/6.3)**2 + ((y-cy-6.4)/8.8)**2 < 1
    labels[head] = 0
    # Exposed neck between the fitted jaw and the garment collar.
    neck = ((x-cx)/3.35)**2 + ((y-cy-13.6)/2.55)**2 < 1
    if f['key'].startswith('move'):
        direction=int(f['key'][4:])%64
        rear=32<=direction<40 or direction>=48
    else:rear=int(f['key'].removeprefix('idle').removeprefix('sit'))%64>=3
    if not rear:labels[neck & (y>cy+11)] = SKIN
    labels[im[:,:,3]==0] = 0
    return labels

def encode(labels):
    # Row-major variable length runs. Each byte carries a material and 1..64 pixels.
    seq=labels.ravel()
    cuts=np.r_[0,1+np.flatnonzero(seq[1:]!=seq[:-1]),len(seq)]
    data=bytearray()
    for start,end in zip(cuts[:-1],cuts[1:]):
        n=int(end-start);val=int(seq[start])<<6
        while n>64:data.append(val|63);n-=64
        data.append(val|(n-1))
    return base64.b64encode(data).decode('ascii')

@lru_cache(maxsize=8)
def gait_guide(file):
    expected = json.loads((GAIT_GUIDES/'sources.json').read_text())[file]
    if hashlib.sha256((GAME/'art'/file).read_bytes()).hexdigest() != expected:
        raise ValueError(f'Review the gait material guide against the changed painting: {file}')
    with Image.open(GAIT_GUIDES/(Path(file).stem+'.png')) as guide:
        if guide.mode != 'L':
            raise ValueError(f'Expected native material IDs in {file} guide')
        return np.array(guide)

def gait_labels(frame, paint):
    x,y,w,h = frame['r']
    labels = gait_guide(frame['file'])[y:y+h,x:x+w]
    if labels.shape != (h,w) or labels.max() > OTHER or np.any(labels[paint[:,:,3]==0]):
        raise ValueError(f'Material guide does not fit {frame["file"]} at {frame["r"]}')
    return labels

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--gait-only', action='store_true', help='Repack walk/run only, retaining all other fitted masks.')
    options = parser.parse_args()
    inventory=subprocess.check_output(['node',str(Path(__file__).with_name('material-frames.cjs')),str(GAME)],text=True)
    frames=json.loads(inventory)
    bank={(f['outfit'],f['sex'],f['key']):f for f in frames if f['outfit'] in FAMILIES}
    output = GAME/'src/artbodymaterials.js'
    header = '/* Generated by body-materials.py */\nArtData.bodyMaterials='
    if options.gait_only:
        data = json.loads(output.read_text().removeprefix(header).strip().removesuffix(';'))
    else:
        data = {}
        traces = Traces(bank,crop)
    for f in bank.values():
        moving = f['key'].startswith('move')
        if options.gait_only and not moving:
            continue
        im=crop(f)
        if moving:
            lab = gait_labels(f, im)
        else:
            lab = doll(f,im) if f['key']=='doll' else movement(f,im,traces)
        key=','.join(map(str,f['r'][:2]))
        data.setdefault(f['file'],{})[key]=encode(lab)
    output.write_text(header+json.dumps(data,separators=(',',':'))+';\n')
    print(sum(map(len,data.values())),'material mattes across',len(data),'atlases')
if __name__=='__main__':main()
