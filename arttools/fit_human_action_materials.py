"""Fit painted short-jacket materials onto registered illustrated action geometry."""

from math import hypot
from PIL import Image


def leather_and_mail(art, mask, frame, bearing, outfit, reference):
    # Only the broken-in jacket or chain pigment is transferred. The original
    # pose owns the contour, arm position, exposed skin, grip and foot contact.
    width, height = art.size
    offset_x, offset_y = frame["offset"]
    torso_x, torso_y = frame["sockets"]["torso"]["p"]
    waist_y = frame["sockets"]["waist"]["p"][1]
    collar_y = frame["sockets"]["collar"]["p"][1]
    right_x = frame["sockets"]["rightShoulder"]["p"][0]
    left_x = frame["sockets"]["leftShoulder"]["p"][0]
    span = max(8, abs(left_x-right_x))
    front = bearing in (0, 1, 7)
    rows = max(12, round(waist_y-collar_y+5))
    if outfit == "leather" and front:
        texture = reference.resize((max(10, round(span)), rows), Image.Resampling.LANCZOS)
    elif outfit == "leather":
        texture = reference.crop((0,0, max(1, reference.width*2//3), reference.height))
        texture = texture.resize((13,rows), Image.Resampling.LANCZOS)
    else:
        texture = reference.resize((max(6,reference.width//2),max(8,reference.height//2)),
                                   Image.Resampling.LANCZOS)

    garment = art.copy()
    matte = mask.copy()
    paint = garment.load()
    material = matte.load()
    transfer = texture.load()
    for y in range(height):
        for x in range(width):
            r,g,b,a = paint[x,y]
            surface,_,_,opacity = material[x,y]
            if not a or surface != 24:
                continue
            px,py = offset_x+x-torso_x,offset_y+y-torso_y
            # The lacing follows the torso; use a plain edge sample on the
            # sleeves and retain the source leather belt and adjacent trim.
            border = min(texture.width-1,max(0,round(px+texture.width*.5)))
            u = border if outfit == "leather" else round(px)%texture.width
            v = min(texture.height-1,max(0,round(offset_y+y-collar_y))) if outfit == "leather" else round(py)%texture.height
            sample = transfer[u,v][:3]
            light = (r*.2126+g*.7152+b*.0722)
            belt = abs(offset_y+y-waist_y)<2.1 and r-b>22 and light<105
            if belt:
                material[x,y] = (48,0,48,opacity)
                continue
            tone = .6 + .43 * light/128
            paint[x,y] = (*[max(0,min(255,round(value*tone))) for value in sample], a)
            owner = 48 if outfit == "leather" else 72
            material[x,y] = (owner,0,owner,opacity)
    return garment, matte


def fitted_robe(art, mask, frame, skirt):
    # The traced skirt is original robe paint. Fit it below the waist of the
    # active drawing and keep the original planted feet behind its hem.
    x, y=frame["offset"]
    waist_x, waist_y=frame["sockets"]["waist"]["p"]
    palms=[frame["sockets"][side+"Palm"]["p"] for side in ("left","right")]
    sleeves=[frame["sockets"][side+joint]["p"]
             for side in ("left","right") for joint in ("Shoulder","Forearm")]
    source=art.copy()
    owners=mask.copy()
    pigment=source.load()
    material=owners.load()
    intact=Image.new("L",art.size)
    fore= intact.load()
    for row in range(art.height):
        for column in range(art.width):
            r,g,b,a=pigment[column,row]
            surface,_,_,opacity=material[column,row]
            if not a:
                continue
            px,py=x+column,y+row
            hand=min(hypot(px-hx,py-hy) for hx,hy in palms)<3.5
            sleeve=surface==96 and min(hypot(px-hx,py-hy) for hx,hy in sleeves)<9
            if hand or sleeve:
                fore[column,row]=a
            if surface!=24 and not (sleeve and not hand):
                continue
            luminance=r*.2126+g*.7152+b*.0722
            pigment[column,row]=(round(luminance*.63+10),round(luminance*.68+13),
                                 round(luminance*.76+15),a)
            material[column,row]=(24,0,24,opacity)

    feet=[point[0] for point in frame.get("supports",[])]
    spread=max(feet)-min(feet) if len(feet)>1 else 42
    width=round(max(36,min(53,spread*.91+5)))
    height=max(20,round((frame["origin"][1]-waist_y)*.91))
    skirt=skirt.resize((width,height),Image.Resampling.LANCZOS)
    skirt_x,skirt_y=round(waist_x-width*.52),round(waist_y)
    new_x,new_y=min(x,skirt_x),min(y,skirt_y)
    dimensions=(max(x+art.width,skirt_x+width)-new_x,max(y+art.height,skirt_y+height)-new_y)
    garment=Image.new("RGBA",dimensions)
    matte=Image.new("RGBA",dimensions)
    origin=(x-new_x,y-new_y)
    placement=(skirt_x-new_x,skirt_y-new_y)
    garment.paste(source,origin)
    matte.paste(owners,origin)
    garment.alpha_composite(skirt,placement)
    skirt_mask=Image.new("RGBA",skirt.size)
    skirt_mask.putdata([(168,0,168,a) if r-g>8 and r-b>18 else (24,0,24,a)
                        for r,g,b,a in zip(*(skirt.tobytes()[offset::4] for offset in range(4)))])
    matte.paste(skirt_mask,placement,skirt.getchannel("A"))
    garment.paste(source,origin,intact)
    matte.paste(owners,origin,intact)
    return garment,matte,{**frame,"offset":[new_x,new_y]}


def plate_finish(art, mask, outfit):
    """Apply the metal finish to a compatible, already painted plate fit."""
    paint=art.copy()
    owners=mask.copy()
    draw=paint.load()
    material=owners.load()
    for y in range(art.height):
        for x in range(art.width):
            r,g,b,a=draw[x,y]
            surface,_,_,opacity=material[x,y]
            if not a or surface not in (72,168):
                continue
            light=round(r*.2126+g*.7152+b*.0722)
            if outfit=="plate" and surface==168:
                draw[x,y]=(light,light,min(255,light+4),a)
                material[x,y]=(72,0,72,opacity)
            elif outfit=="knight" and surface==72 and 108<light<220 and r-g>7 and g-b>12:
                draw[x,y]=(min(255,light+30),min(255,light+12),max(0,light-21),a)
                material[x,y]=(168,0,168,opacity)
    return paint,owners
