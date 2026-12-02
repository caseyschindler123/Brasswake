"""Fit an uninterrupted travelling cape from the folds of the painted linen robe."""
from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np
from cape_mantles import append_mantles
root=Path(__file__).resolve().parents[2]/'game/art'
robe=np.array(Image.open(root/'painted-two-body/doll-robe-0.webp').convert('RGB'))
w,h=160,200
y,x=np.indices((h,w));v=y/(h-1);u=x/(w-1)
# Two uninterrupted cloth panels in the 300 x 450 painting. The seam, belt,
# hands and slit fall outside these sampling boundaries.
sy=(237+116*v).astype(int)
leftx=(111-17*v+(44+4*v)*np.minimum(1,u*2)).astype(int)
rightx=(174+1*v+(24+8*v)*np.maximum(0,u*2-1)).astype(int)
blend=np.clip((u-.44)/.12,0,1)[:,:,None]
rgb=(1-blend)*robe[sy,leftx]+blend*robe[sy,rightx]
shade=np.clip(.73+.19*np.sin(u*np.pi)+.09*v,0,1)
color=np.uint8(np.clip(rgb*shade[:,:,None],0,255))
im=Image.fromarray(color).convert('RGBA')
# Crown of the cloak fits across the shoulders; the cloth widens to a curved hem.
outline=[(58,0),(101,0),(117,5),(124,12),(130,22),(134,42),(139,70),(145,104),(149,138),(155,164),(159,183),(155,186),(140,188),(132,192),(119,191),(108,195),(93,194),(80,198),(64,198),(54,195),(40,196),(31,192),(19,192),(11,187),(1,185),(4,170),(10,149),(16,119),(21,89),(24,64),(28,40),(31,24),(37,13),(46,6)]
alpha=Image.new('L',(w*4,h*4));ImageDraw.Draw(alpha).polygon([(4*a,4*b) for a,b in outline],fill=255)
alpha=alpha.resize((w,h),Image.Resampling.LANCZOS);im.putalpha(alpha)
mask=Image.new('RGBA',(w,h),(24,0,240,255));mask.putalpha(alpha)
atlas=Image.new('RGBA',(w,h*2));atlas.paste(im,(0,0));atlas.paste(mask,(0,h))
atlas.save(root/'painted-two-body/travelling-cape.webp',lossless=True,method=6)
append_mantles(root.parent, root/'painted-two-body/travelling-cape.webp', ['cloak-travelling'])
