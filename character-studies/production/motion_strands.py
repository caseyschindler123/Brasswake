"""Recover the original strand paint hidden by the stationary shoulder."""
import base64
from pathlib import Path
import numpy as np
from PIL import Image

GUIDE=Path(__file__).parent/"guides"/"moving-side-strands.png"
STYLES=[(profile,style) for profile in ("man-standard","man-light","woman-standard","woman-light")
        for style in ("loose","gathered")]


def extract(archive):
    page=Image.new("RGBA",(192,len(STYLES)*176))
    for row,(profile,style) in enumerate(STYLES):
        name=profile+"-east-"+("pony" if style=="gathered" else style)
        def read(suffix):
            return np.array(Image.open(archive/(name+suffix)).convert("RGBA").crop((20,-4,212,172)))
        whole=read("-pre-shoulder.png")
        clipped=read("-under.png")
        alpha=whole[:,:,3].astype(float);old=clipped[:,:,3].astype(float)
        assert np.array_equal(whole[:,:,:3][old>0],clipped[:,:,:3][old>0])
        # Invert source-over so the combined alpha equals the original strand.
        gap=np.clip(np.rint(255*(alpha-old)/np.maximum(1,255-old)),0,255).astype(np.uint8)
        restored=old+gap*(1-old/255)
        assert np.max(abs(restored-alpha))<=1
        whole[:,:,3]=gap;whole[gap==0]=0
        page.paste(Image.fromarray(whole),(0,row*176))
    page.save(GUIDE,optimize=True)


def packed():
    page=np.asarray(Image.open(GUIDE))
    bank={}
    for index,(profile,style) in enumerate(STYLES):
        tile=page[index*176:(index+1)*176]
        y,x=np.nonzero(tile[:,:,3])
        l,t,w,h=int(x.min()),int(y.min()),int(x.max()-x.min()+1),int(y.max()-y.min()+1)
        stream=bytearray()
        for py,px in zip(y,x):
            bit=int((py-t)*w+px-l)
            stream.extend(bit.to_bytes(2,"little"));stream.extend(tile[py,px].tobytes())
        bank[f"{profile}-east-{style}"]=[l,t,w,h,base64.b64encode(stream).decode("ascii")]
    return bank


if __name__=="__main__":
    import sys
    extract(Path(sys.argv[1]))
