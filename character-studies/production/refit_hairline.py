"""Seat the center-parted fringe against the frontal male buzz-root landmarks.

Inputs are full 192 x 176 layers on the registered doll grid. Every channel is
resampled together so the antialiased ink follows the hair boundary.
"""
from PIL import Image
import numpy as np

def fit_parted_hairline(image):
    if image.size != (192,176):
        raise ValueError("Expected a full frontal identity grid")
    rgba=np.asarray(image.convert("RGBA")).copy()
    # Screen x, first transparent row at the face opening. The original has a
    # flat 18-pixel run at y40. A soft central point follows the painted part.
    # Buzz roots are at y37–38 centrally; the nearby temple hair hangs lower.
    landmarks=[(80,55),(82,50),(84,45),(86,42),(88,39),(90,38),
               (92,38.5),(94,40),(96,42),(97,41),(99,39.5),
               (101,38.5),(103,39),(105,41),(107,45),(108,48),(110,53)]
    for x in range(81,110):
        column=rgba[:,x,:].copy()
        ys=np.flatnonzero(column[31:61,3]<120)
        if not len(ys):
            continue
        old=31+ys[0];lower=float(np.interp(x,*zip(*landmarks)))
        upper=max(28,old-10);stop=min(64,old+9)
        if not upper<lower<stop:
            continue
        sample=np.interp(np.arange(upper,stop),[upper,lower,stop],[upper,old,stop])
        # Sample premultiplied color to preserve fine semitransparent edges.
        alpha=column[:,3]/255.
        new_alpha=np.interp(sample,np.arange(len(alpha)),alpha)
        for ch in range(3):
            c=np.interp(sample,np.arange(len(alpha)),column[:,ch]*alpha)
            rgba[upper:stop,x,ch]=np.rint(c/np.maximum(new_alpha,1./255)).clip(0,255)
        rgba[upper:stop,x,3]=np.rint(new_alpha*255)
    return Image.fromarray(rgba)
