"""Register the load-bearing painted hoof in each exposure at the game's 48 px/tile."""

import numpy as np
from PIL import Image

SUBFRAMES = 4
BAND_TOP = 62
BAND_BOTTOM = 176
TILE = 48
# Sole x positions on the five finished projections. Only the visible support
# is registered. The rear feet can be hidden behind the forefeet from the south.
# A missing entry is gallop suspension, when no ground pin should be applied.
SOLE_X = [
    [[78,80,89,89,86,89,91,91], [91,89,None,94,80,78,80,78]],
    [[110,97,76,78,113,110,57,66], [124,105,None,81,71,64,132,135]],
    [[128,117,37,37,88,96,68,60], [101,105,None,82,71,58,130,112]],
    [[60,54,71,62,49,46,43,42], [52,38,None,87,88,61,125,110]],
    [[77,78,89,92,77,76,91,90], [75,75,None,92,91,90,89,91]],
]
# Each range gives the numbered paintings that share a visible support.
# Four successive hoof strikes in walk; gallop gathers before the hind pair.
WINDOWS = [[(0,2),(2,4),(4,6),(6,8)], [(0,2),(3,4),(4,6),(6,8)]]
VECTORS = np.array([[0,1],[2**-.5,2**-.5],[1,0],[2**-.5,-2**-.5],[0,-1]])

def sole_and_rows(cell, hint):
    alpha = np.asarray(cell)[:,:,3]
    # Snap to the painted bottom edge within the narrow annotated hoof.
    xs = np.arange(hint-3,hint+4)
    ys = np.where(alpha[:,xs]>128,np.arange(cell.height)[:,None],0).max(axis=0)
    y = int(ys.max())
    x = int(round(float(xs[ys>=y-1].mean())))
    if y < 80:
        raise ValueError(f'Missing painted sole at x={hint}')
    mask = np.zeros(alpha.shape, dtype=bool)
    cx = x
    # Trace contiguous alpha up the pastern. A narrow corridor stops the mask
    # from borrowing the other limb where two legs cross in projection.
    top = max(BAND_TOP+1,y-35)
    for iy in range(y+3,top-1,-1):
        line = alpha[iy]>4
        columns = np.where(line & (np.abs(np.arange(cell.width)-cx)<=10))[0]
        if not len(columns):
            continue
        runs = np.split(columns,np.where(np.diff(columns)>1)[0]+1)
        run = min(runs,key=lambda a:min(abs(a-cx)))
        if min(abs(run-cx))>4:
            continue
        mid = (run[0]+run[-1])/2
        cx = int(round(np.clip(mid,cx-2,cx+2)))
        mask[iy,max(0,max(run[0]-1,cx-7)):min(cell.width,min(run[-1]+2,cx+8))] = True
    return np.array([x,y]), mask, top

def registered_band(cell, entry, offset):
    padded=Image.new('RGBA',(cell.width,BAND_BOTTOM))
    padded.paste(cell)
    cell=padded
    if entry is None:
        return cell.crop((0,BAND_TOP,cell.width,cell.height))
    sole,mask,top = entry
    mask=np.pad(mask,((0,BAND_BOTTOM-mask.shape[0]),(0,0)))
    pixels=np.array(cell)
    limb=pixels.copy()
    limb[~mask]=0
    pixels[mask]=0
    # Ease to zero at the joint and maintain a rigid hoof at the floor.
    # Sampling destination scanlines avoids cracks on an extended leg.
    lines=np.arange(cell.height)
    t=np.clip((lines-top)/(sole[1]-top-4),0,1)
    dx=np.round(offset[0]*t).astype(int)
    ys=lines+offset[1]*t
    if np.min(np.diff(ys))<=0:
        raise ValueError(f'Folded planted leg: {offset}')
    inv=np.interp(lines,ys,lines).round().astype(int)
    dst=np.zeros_like(limb)
    for y in range(top,cell.height):
        sy=inv[y]
        dst[y]=np.roll(limb[sy],dx[sy],axis=0)
    if np.any(dst[-1,:,3]>64) or np.any(dst[:,[0,-1],3]>64):
        raise ValueError('Grounded hoof exceeded the atlas bounds')
    im=Image.alpha_composite(Image.fromarray(pixels),Image.fromarray(dst))
    return im.crop((0,BAND_TOP,cell.width,cell.height))

def pack_contacts(atlas, row, gait, cells, stride, start, columns):
    entries=[sole_and_rows(c,x) if x is not None else None for c,x in zip(cells,SOLE_X[row][gait])]
    pins=[]
    for lo,hi in WINDOWS[gait]:
        # The section midpoint of the measured feet fixes the world-space
        # footprint, equally distributing correction before/after that point.
        world=[entries[p][0]+VECTORS[row]*(p+.5)*stride*TILE/8 for p in range(lo,hi)]
        pin=np.mean(world,axis=0)
        if row==2:
            pin[1]=116  # Side view has a level ground line in both directions.
        # Keep the shoe inside the frame even at the extremes of the south view.
        left=[]; right=[]
        for p in range(lo,hi):
            for sample in (0,SUBFRAMES-1):
                travel=VECTORS[row][1]*(p+(sample+.5)/SUBFRAMES)*stride*TILE/8
                left.append(travel+entries[p][2]+6)
                right.append(travel+BAND_BOTTOM-4)
        pin[1]=np.clip(pin[1],max(left),min(right))
        pins.append(pin)
    for p,cell in enumerate(cells):
        window=next((k for k,(lo,hi) in enumerate(WINDOWS[gait]) if lo<=p<hi),None)
        for sub in range(SUBFRAMES):
            phase=(p+(sub+.5)/SUBFRAMES)/8
            offset=(pins[window]-VECTORS[row]*phase*stride*TILE-entries[p][0]) if window is not None else [0,0]
            band=registered_band(cell,entries[p],offset)
            index=((row*2+gait)*8+p)*SUBFRAMES+sub
            atlas.paste(band,((index%columns)*cell.width,start+(index//columns)*band.height))
