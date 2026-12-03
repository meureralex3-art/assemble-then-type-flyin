import json, sys, subprocess, math, re, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
D=sys.argv[1]; F=sys.argv[2]; OUT=sys.argv[3]; PREVIEW=len(sys.argv)>4
FPS=30; VW,VH=1080,1920
FX0,FY0,FX1,FY1=130,295,950,1745; IX0,IY0,IW,IH=134,299,812,1442
YEL=(249,197,19); WHITE=(255,255,255)
font=lambda w,s,it=False: ImageFont.truetype(f'{F}/poppins-latin-{w}-{"italic" if it else "normal"}.ttf',s)
tm=json.load(open(f'{D}/timing.json')); END=tm[-1]['end']+4.5
# ---------- template ----------
def template():
    bg=Image.new('RGB',(VW,VH)); a=np.zeros((VH,VW,3))
    y=np.linspace(0,1,VH)[:,None]
    for c,(t,b) in enumerate([(30,14),(24,11),(52,26)]): a[:,:,c]=t+(b-t)*y
    rng=np.random.default_rng(3); bg=Image.fromarray(a.astype(np.uint8)); d=ImageDraw.Draw(bg,'RGBA')
    for _ in range(90):
        x=rng.uniform(0,VW); yy=rng.uniform(0,VH); l=rng.uniform(30,90); d.line([(x,yy),(x-4,yy+l)],fill=(140,150,200,int(rng.uniform(12,35))),width=2)
    # rooftops silhouette
    pts=[(0,VH),(0,1760),(90,1670),(180,1760),(260,1760),(260,1700),(380,1700),(380,1640),(470,1700),(560,1700),(560,1760),(700,1760),(760,1690),(840,1760),(900,1720),(1000,1640),(1080,1700),(1080,VH)]
    d.polygon(pts,fill=(12,10,22,255))
    for x in [30,120,880,990]: d.rectangle([x,1810,x+18,1830],fill=(40,36,60,255))
    # glow behind frame
    gl=Image.new('RGBA',(VW,VH),(0,0,0,0)); gd=ImageDraw.Draw(gl); gd.rounded_rectangle([FX0-6,FY0-6,FX1+6,FY1+6],22,outline=(249,197,19,150),width=14)
    bg.paste(gl.filter(ImageFilter.GaussianBlur(14)),(0,0),gl.filter(ImageFilter.GaussianBlur(14)))
    d=ImageDraw.Draw(bg,'RGBA')
    # header
    f1=font(900,92,True); w1=d.textlength('CORTES ',font=f1); w2=d.textlength('PRIME',font=f1); x=(VW-w1-w2)/2
    for dx,dy in [(5,6)]: d.text((x+dx,22+dy),'CORTES PRIME',font=f1,fill=(0,0,0,200))
    d.text((x,22),'CORTES ',font=f1,fill=WHITE,stroke_width=4,stroke_fill=(0,0,0)); d.text((x+w1,22),'PRIME',font=f1,fill=YEL,stroke_width=4,stroke_fill=(0,0,0))
    d.rectangle([280,139,800,143],fill=YEL)
    f2=font(800,60); tx='TEM ALGUÉM NO FORRO'; tw=d.textlength(tx,font=f2)
    d.text(((VW-tw)/2+3,160+4),tx,font=f2,fill=(120,10,20,255)); d.text(((VW-tw)/2,160),tx,font=f2,fill=WHITE,stroke_width=3,stroke_fill=(20,10,20))
    d.rounded_rectangle([412,242,668,287],23,fill=YEL)
    f3=font(800,29); tx='EPISÓDIO 7 / 7'; tw=d.textlength(tx,font=f3); d.text(((VW-tw)/2,245),tx,font=f3,fill=(25,20,30))
    # handle
    d.rounded_rectangle([358,1772,722,1832],30,fill=(16,13,28),outline=YEL,width=3)
    f4=font(800,38); tx='@pr1me_c0rtes'; tw=d.textlength(tx,font=f4); d.text(((VW-tw)/2,1775),tx,font=f4,fill=WHITE)
    over=Image.new('RGBA',(VW,VH),(0,0,0,0)); od=ImageDraw.Draw(over); od.rounded_rectangle([FX0,FY0,FX1,FY1],18,outline=YEL,width=5)
    mask=Image.new('L',(IW,IH),0); ImageDraw.Draw(mask).rounded_rectangle([0,0,IW-1,IH-1],14,fill=255)
    return bg,over,mask
BG,OVER,MASK=template()
# ---------- captions ----------
STOP=set('a o as os de da do das dos e em no na nos nas um uma que se com por para pra seu sua você vocês ele ela me te é lá só mais'.split())
def chunks(p):
    words=p['text'].split(); out=[]; cur=[]
    for w in words:
        cur.append(w)
        if len(cur)>=3 or len(' '.join(cur))>=17 or re.search(r'[.,:?!…]$',w): out.append(cur); cur=[]
    if cur: out.append(cur)
    tot=sum(len(' '.join(c))+3 for c in out); t=p['start']; dur=p['end']-p['start']; res=[]
    for c in out:
        d=dur*(len(' '.join(c))+3)/tot; res.append((t,t+d,c)); t+=d
    return res
def hl(c):
    cand=[(len(re.sub(r'\W','',w)),i) for i,w in enumerate(c) if re.sub(r'\W','',w).lower() not in STOP and len(re.sub(r'\W','',w))>=4]
    return max(cand)[1] if cand else -1
CAPS=[]
for s in tm:
    for p in s['phrases']:
        if p['text']=='É o fim.': continue
        for a,b,c in chunks(p): CAPS.append((a,b,c,hl(c)))
# extend caption to next start if gap small
CAPS=[(a,(CAPS[i+1][0] if i+1<len(CAPS) and CAPS[i+1][0]-b<0.45 else b+0.15),c,h) for i,(a,b,c,h) in enumerate(CAPS)]
CF=font(800,44); _capcache={}
def capimg(i):
    if i in _capcache: return _capcache[i]
    a,b,c,h=CAPS[i]; words=[w.upper() for w in c]
    im=Image.new('RGBA',(IW,140),(0,0,0,0)); d=ImageDraw.Draw(im)
    sp=d.textlength(' ',font=CF); ws=[d.textlength(w,font=CF) for w in words]; tw=sum(ws)+sp*(len(ws)-1); x=(IW-tw)/2
    sh=Image.new('RGBA',(IW,140),(0,0,0,0)); sd=ImageDraw.Draw(sh)
    xx=x
    for w,wl in zip(words,ws): sd.text((xx+3,40+5),w,font=CF,fill=(0,0,0,220)); xx+=wl+sp
    im=Image.alpha_composite(im,sh.filter(ImageFilter.GaussianBlur(4))); d=ImageDraw.Draw(im)
    xx=x
    for k,(w,wl) in enumerate(zip(words,ws)):
        d.text((xx,40),w,font=CF,fill=YEL if k==h else WHITE,stroke_width=5,stroke_fill=(0,0,0)); xx+=wl+sp
    _capcache[i]=im; return im
# ---------- shots ----------
IMG={}
def img(n):
    if n not in IMG: IMG[n]=Image.open(f'{D}/img/{n}.png').convert('RGB')
    return IMG[n]
SHOTS=[]  # (start,end,name,params)
rng=np.random.default_rng(11)
for i,s in enumerate(tm):
    a=0 if i==0 else s['phrases'][0]['start']-0.12; b=END if i==len(tm)-1 else tm[i+1]['phrases'][0]['start']-0.12
    sid=s['id']
    if sid=='s08_luzes':
        m=s['phrases'][2]['start']-0.1; SHOTS.append((a,m,'s08_luzes',{'z':(1.0,1.05),'flicker':1})); SHOTS.append((m,b,'s08_apagam',{'z':(1.05,1.07)})); continue
    if sid=='s22_fim':
        m=s['phrases'][2]['start']-0.3; SHOTS.append((a,m,'s22_fim',{'z':(1.0,1.1)})); SHOTS.append((m,b,'fim',{'end':1})); continue
    if sid=='s21_toc':
        SHOTS.append((a,b,sid,{'z':(1.0,1.15),'knock':[s['phrases'][0]['start']+k*(s['phrases'][0]['end']-s['phrases'][0]['start'])/3 for k in range(3)]})); continue
    p={'z':(1.0,1.09) if i%2==0 else (1.09,1.0),'pan':(rng.uniform(-0.04,0.04),rng.uniform(-0.03,0.03))}
    if sid=='s14_grito': p={'z':(1.0,1.15),'shake':5}
    if sid=='s15_treme': p={'z':(1.0,1.1),'shake':12}
    if sid=='s16_fecha': p={'z':(1.12,1.0),'shake':6}
    if sid=='s03_aranha': p={'z':(1.0,1.2)}
    if sid=='s19_mudanca': p={'z':(1.0,1.08),'pan':(0,0.03)}
    SHOTS.append((a,b,sid,p))
def shot_frame(sh,t):
    a,b,n,p=sh
    if p.get('end'):
        im=Image.new('RGB',(IW,IH),(6,6,10)); d=ImageDraw.Draw(im)
        f=font(900,150); tx='FIM'; tw=d.textlength(tx,font=f); d.text(((IW-tw)/2,500),tx,font=f,fill=YEL)
        f=font(800,36); tx='OBRIGADO POR ACOMPANHAR'; tw=d.textlength(tx,font=f); d.text(((IW-tw)/2,700),tx,font=f,fill=WHITE)
        f=font(700,30); tx='TEM ALGUÉM NO FORRO · 7/7'; tw=d.textlength(tx,font=f); d.text(((IW-tw)/2,760),tx,font=f,fill=(170,170,190))
        return im
    u=min(1,max(0,(t-a)/max(0.01,b-a))); u=u*u*(3-2*u)*0.5+u*0.5
    z=p['z'][0]+(p['z'][1]-p['z'][0])*u
    src=img(n); sw,shh=src.size; cw,ch=sw/z,shh/z
    px,py=p.get('pan',(0,0)); cx=sw/2+px*sw*(u-0.5)*2; cy=shh/2+py*shh*(u-0.5)*2
    if p.get('shake'): k=p['shake']; cx+=k*math.sin(t*37)+k*0.6*math.sin(t*53); cy+=k*math.cos(t*41)
    if p.get('bob'): cy+=18*abs(math.sin(t*7)); cx+=8*math.sin(t*3.5)
    cx=min(max(cx,cw/2),sw-cw/2); cy=min(max(cy,ch/2),shh-ch/2)
    im=src.resize((IW,IH),Image.BILINEAR,box=(cx-cw/2,cy-ch/2,cx+cw/2,cy+ch/2))
    if p.get('blink'):
        b0,b1=p['blink']
        if b0<=t<b1 and (int((t-b0)/((b1-b0)/6))%2==1): im=Image.eval(im,lambda x:int(x*0.55))
        if t>=b1+0.25: im=Image.eval(im,lambda x:int(x*0.4))
    if p.get('knock'):
        kn=p['knock'] if isinstance(p['knock'],list) else [p['knock']+k*0.35 for k in range(3)]
        for kt in kn:
            dt=t-kt
            if 0<=dt<0.12: im=im.transform(im.size,Image.AFFINE,(1,0,0,0,1,6),Image.BILINEAR)
    if p.get('flicker'):
        v=1.0
        ph=(t-a)/(b-a)
        if ph>0.35: v=0.35 if (math.sin(t*61)+math.sin(t*23))>0.6 else 1.0
        if v<1: im=Image.eval(im,lambda x:int(x*v))
    return im
FADE=0.18
def frame(t):
    cur=[i for i,s in enumerate(SHOTS) if s[0]<=t<s[1]]; i=cur[0] if cur else len(SHOTS)-1
    im=shot_frame(SHOTS[i],t)
    if i>0 and t-SHOTS[i][0]<FADE and not SHOTS[i][3].get('flicker') and SHOTS[i][2]!='s02_lampada_off':
        im=Image.blend(shot_frame(SHOTS[i-1],t),im,(t-SHOTS[i][0])/FADE)
    out=BG.copy(); out.paste(im,(IX0,IY0),MASK)
    out.paste(OVER,(0,0),OVER)
    for k,(a,b,c,h) in enumerate(CAPS):
        if a<=t<b:
            ci=capimg(k); pop=min(1,(t-a)/0.08); 
            if pop<1: s=0.85+0.15*pop; ci=ci.resize((int(IW*s),int(140*s))); out.paste(ci,(IX0+(IW-ci.width)//2,1240+(140-ci.height)//2),ci)
            else: out.paste(ci,(IX0,1240),ci)
            break
    return out
if PREVIEW:
    for t in map(float,sys.argv[4].split(',')): frame(t).save(f'{OUT}_{t:.1f}.png')
    sys.exit()
nf=int(END*FPS)
ff=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{VW}x{VH}','-r',str(FPS),'-i','-','-i',f'{D}/mix.wav','-c:v','libx264','-preset','medium','-crf','19','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart',OUT],stdin=subprocess.PIPE)
for k in range(nf):
    ff.stdin.write(frame(k/FPS).tobytes())
    if k%600==0: print(k,nf,flush=True)
ff.stdin.close(); ff.wait(); print('done')
