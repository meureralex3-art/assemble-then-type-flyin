import sys, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
IMG,F,OUT=sys.argv[1:4]
VW,VH=1080,1920; YEL=(249,197,19); W=(255,255,255)
font=lambda w,s,it=False: ImageFont.truetype(f'{F}/poppins-latin-{w}-{"italic" if it else "normal"}.ttf',s)
src=Image.open(IMG).convert('RGB')
# zoom into the attic window, full bleed
z=1.12; sw,sh=src.size; cw,ch=sw/z,sh/z; cx,cy=sw/2,1050
im=src.resize((VW,VH),Image.LANCZOS,box=(cx-cw/2,cy-ch/2,cx+cw/2,cy+ch/2)).convert('RGBA')
# darken top and bottom for text
a=np.zeros((VH,VW,4),np.uint8); y=np.linspace(0,1,VH)
al=np.clip(np.maximum((0.32-y)/0.32,(y-0.62)/0.3),0,1)*235
a[:,:,3]=al[:,None].astype(np.uint8); a[:,:,:3]=(8,6,16)
im=Image.alpha_composite(im,Image.fromarray(a))
# eyes glow
gl=Image.new('RGBA',(VW,VH),(0,0,0,0)); gd=ImageDraw.Draw(gl)
d=ImageDraw.Draw(im)
def ctext(y,t,f,fill,stroke=6,shadow=True):
    tw=d.textlength(t,font=f); x=(VW-tw)/2
    if shadow:
        sh=Image.new('RGBA',(VW,VH),(0,0,0,0)); ImageDraw.Draw(sh).text((x+6,y+8),t,font=f,fill=(0,0,0,230)); im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(6)))
    ImageDraw.Draw(im).text((x,y),t,font=f,fill=fill,stroke_width=stroke,stroke_fill=(0,0,0))
# header
f1=font(900,92,True); w1=d.textlength('CORTES ',font=f1); w2=d.textlength('PRIME',font=f1); x=(VW-w1-w2)/2
d.text((x,40),'CORTES ',font=f1,fill=W,stroke_width=5,stroke_fill=(0,0,0)); d.text((x+w1,40),'PRIME',font=f1,fill=YEL,stroke_width=5,stroke_fill=(0,0,0))
d.rectangle([280,158,800,163],fill=YEL)
ctext(185,'TEM ALGUÉM NO FORRO',font(800,62),W,4)
d=ImageDraw.Draw(im); d.rounded_rectangle([392,272,688,326],27,fill=YEL)
f3=font(800,34); t='EPISÓDIO 5 / 7'; d.text(((VW-d.textlength(t,font=f3))/2,276),t,font=f3,fill=(25,20,30))
# hook
ctext(1395,'A ÚNICA LUZ ACESA',font(900,84),W,7)
ctext(1500,'ERA A DO FORRO',font(900,104),YEL,8)
d=ImageDraw.Draw(im)
f5=font(800,40); t='...e tinha alguém acenando'.upper()
ctext(1650,t,f5,W,5)
d=ImageDraw.Draw(im); d.rounded_rectangle([358,1782,722,1842],30,fill=(16,13,28),outline=YEL,width=3)
f4=font(800,38); t='@pr1me_c0rtes'; d.text(((VW-d.textlength(t,font=f4))/2,1785),t,font=f4,fill=W)
im.convert('RGB').save(OUT,quality=95)
