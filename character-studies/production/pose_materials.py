"""Transfer hand-traced native-pixel boundaries in registered pose space."""
import json
from pathlib import Path
import cv2
import numpy as np

TRACES=json.loads(Path(__file__).with_name('tunic-traces.json').read_text())
ROBES=json.loads(Path(__file__).with_name('robe-traces.json').read_text())
GROUPS=[[0,5],[8,10],[12,14],[16],[22],[24],[29,30],[32,34],[36,38],[40],[44],[48],[53],[56,58],[61]]
STARTS=[0,8,12,16,20,24,28,32,36,40,44,48,52,56,60]
points=lambda s: np.array([tuple(map(int,p.split(','))) for p in s.split()],np.int32)

def trace(key,shape,family):
    torso,arms,belt=TRACES[key]
    a=np.zeros(shape,np.uint8);cv2.fillPoly(a,[points(torso)],1)
    cv2.polylines(a,[points(belt)],False,3,2)
    if family=='robe':
        hem,hands,belt=ROBES[key]
        a.fill(0)
        contour=np.vstack([[[0,10],[0,points(hem)[0,1]]],points(hem),[[shape[1],points(hem)[-1,1]],[shape[1],10]]])
        cv2.fillPoly(a,[contour.astype('int32')],1)
        cv2.polylines(a,[points(belt)],False,3,2)
        for hand in hands.split('|'):cv2.polylines(a,[points(hand)],False,2,4)
        return a
    if family!='tunic':a.fill(0)
    for arm in arms.split('|'):
        line=points(arm)
        if family=='tunic':
            cv2.polylines(a,[line],False,2,4)
            continue
        distance=np.r_[0,np.cumsum(np.linalg.norm(np.diff(line,axis=0),axis=1))]
        samples=np.linspace(0,distance[-1],30)
        stroke=np.rint(np.stack([np.interp(samples,distance,line[:,i]) for i in range(2)],axis=1)).astype('int32')
        if family=='leather':cv2.polylines(a,[stroke[:12]],False,1,4)
        cv2.polylines(a,[stroke[12 if family=='leather' else 15:]],False,2,4)
    return a

def surface(image):
    a=image[:,:,3]/255
    gray=cv2.cvtColor(image[:,:,:3],cv2.COLOR_RGB2GRAY)
    return (gray*a+210*(1-a)).astype('uint8')

def registered(img,f):
    h,w=img.shape[:2]; ox,oy=f['offset']; ox-=69;oy-=27
    arr=np.zeros((144,144)+img.shape[2:],img.dtype)
    arr[oy:oy+h,ox:ox+w]=img
    return arr

class Traces:
    def __init__(self,bank,crop):
        self.bank=bank;self.crop=crop;self.traces={};self.warped={}
        self.flow=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
        self.flow.setFinestScale(0);self.flow.setPatchSize(8);self.flow.setPatchStride(3)
        yy,xx=np.indices((144,144),dtype='float32');self.grid=np.stack([xx,yy],axis=2)
        for fam in ('tunic','robe','mail','leather'):
            for key in TRACES:
                f=bank[fam,0,key];im=crop(f)
                source=f if fam=='robe' else bank['tunic',0,key]
                self.traces[fam,key]=(surface(registered(im,f)),registered(trace(key,crop(source).shape[:2],fam),source))
    def get(self,f):
        target=(f['outfit'],f['sex'],f['key'])
        if target not in self.warped:
            t=self.bank[target];ti=self.crop(t);canvas=registered(ti,t);gray=surface(canvas)
            n=int(''.join(c for c in f['key'] if c.isdigit()))%64
            prefix=f['key'].rstrip('0123456789')
            keys=[prefix+str(n)] if prefix!='move' else ['move'+str(i) for i in GROUPS[max(j for j,v in enumerate(STARTS) if n>=v)]]
            if prefix=='move' and n in (20,21,23):keys+=['move16']
            if prefix=='move' and n in (28,31):keys+=['move24']
            if target[1]==0 and (target[0],f['key']) in self.traces:
                result=self.traces[target[0],f['key']][1]
            else:
                best=None
                for k in keys:
                    src,lab=self.traces[target[0],k];flow=self.flow.calc(gray,src,None);mapping=self.grid+flow
                    out=cv2.remap(lab,mapping,None,cv2.INTER_NEAREST,borderMode=cv2.BORDER_CONSTANT)
                    ref=cv2.remap(src,mapping,None,cv2.INTER_LINEAR)
                    residual=(abs(ref.astype(float)-gray)+np.linalg.norm(flow,axis=2)*.9)[canvas[:,:,3]>128].mean()
                    if best is None or residual<best[0]:best=(residual,out)
                result=best[1]
            self.warped[target]=result
        ox,oy=f['offset'];ox-=69;oy-=27;h,w=self.crop(f).shape[:2]
        return self.warped[target][oy:oy+h,ox:ox+w]
