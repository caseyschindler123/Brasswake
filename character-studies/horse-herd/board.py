"""Render the wild and saddled pairs directly from the packed sheets."""
from pathlib import Path
import json
from PIL import Image,ImageDraw,ImageFont
home=Path(__file__).resolve().parent
game=home.parents[1]/'game'
breeds=json.loads((home/'breeds.json').read_text(encoding='utf-8-sig'))
board=Image.new('RGB',(1120,1255),'#eee9df')
draw=ImageDraw.Draw(board)
def font(size,body=False):
    return ImageFont.truetype('segoeui.ttf' if body else 'georgia.ttf',size)
draw.text((28,18),'Horses of Brasswake',font=font(34),fill='#342c22')
draw.text((29,68),'Painted field guide     /     Wild and saddled',font=font(16,True),fill='#665849')
for i,b in enumerate(breeds):
    x=28+(i%2)*548;y=113+(i//2)*226
    draw.line((x,y,x+514,y),fill='#c9c0ad')
    draw.text((x,y+8),b['name'],font=font(22),fill='#342c22')
    im=Image.open(game/('art/mount/herd/'+b['id']+'.webp'))
    r=2
    for j in range(2):
        pic=im.crop((0,r*152,168,(r+1)*152))
        if j:pic.alpha_composite(im.crop((0,im.height-760+r*152,168,im.height-760+(r+1)*152)))
        pic=pic.resize((208,188),Image.Resampling.LANCZOS)
        board.paste(pic,(x+15+j*252,y+23),pic)
        draw.text((x+81+j*252,y+194),('Wild','Saddled')[j],font=font(14,True),fill='#5f5143')
board.save(home/'field-guide.jpg',quality=94)
