"""Extract silhouettes for historical head-study source checks."""
from PIL import Image, ImageFilter, ImageChops

def heads(raw):
    """Extract whole connected heads, retaining braid tails across grid gaps.
    Anchors keep the original grid root; no head is rescaled to its bounds.
    """
    w,h=raw.size;binary=raw.getchannel('A').point(lambda n:255 if n>100 else 0);remaining=bytearray(binary.tobytes());groups={}
    for start,value in enumerate(remaining):
        if not value:continue
        stack=[start];remaining[start]=0;points=[];l=w;t=h;r=b=0
        while stack:
            at=stack.pop();points.append(at);x=at%w;y=at//w;l=min(l,x);r=max(r,x);t=min(t,y);b=max(b,y)
            for nxt in ((at-1 if x else -1),(at+1 if x+1<w else -1),(at-w if y else -1),(at+w if y+1<h else -1)):
                if nxt>=0 and remaining[nxt]:remaining[nxt]=0;stack.append(nxt)
        if len(points)<1000:continue
        if l<2 or t<2 or r>w-3 or b>h-3:raise ValueError('Head touches the source boundary')
        col=int(((l+r)/2)/256);row=int(((t+b)/2)/256);key=(row,col)
        if key in groups or row>3 or col>5:raise ValueError('Ambiguous/touching head components')
        pixels=bytearray(w*h)
        for at in points:pixels[at]=255
        main=Image.frombytes('L',(w,h),bytes(pixels));keep=main.filter(ImageFilter.MaxFilter(9));other=ImageChops.subtract(binary,main);keep=ImageChops.subtract(keep,other)
        box=(max(0,l-4),max(0,t-4),min(w,r+5),min(h,b+5));im=raw.crop(box);im.putalpha(ImageChops.multiply(raw.getchannel('A'),keep).crop(box));groups[key]=(im,box)
    if len(groups)!=24:raise ValueError(f'Expected 24 isolated complete heads, found {len(groups)}')
    return groups
