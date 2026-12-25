"""Trilha e efeitos sintetizados. Uso: som.py <voz.wav 48k mono> <com_voz.wav> <sem_voz.wav>"""
import sys,json,os,wave
import numpy as np
from scipy import signal
SR=48000; H=os.path.dirname(os.path.abspath(__file__)); RAW=json.load(open(H+'/timeline.json')); TL={}
for l in RAW: TL.setdefault(l['id'],dict(start=l['start']))['end']=l['end']
D=RAW[-1]['end']; N=int(D*SR)+1; R=np.random.default_rng(3); T=np.arange(N)/SR
filt=lambda x,f,b,o=2: signal.sosfilt(signal.butter(o,f,b,fs=SR,output='sos'),x)
sfx=np.zeros(N); mus=np.zeros(N)
def put(b,x,t,g=1):
    i=int(t*SR); j=min(N,i+len(x)); 
    if i<N: b[i:j]+=x[:j-i]*g
def nz(d): return R.standard_normal(int(d*SR))
def gate(ids,f=.4):
    e=np.zeros(N)
    for k in ids: e=np.maximum(e,np.clip(np.minimum((T-TL[k]['start']+f/2)/f,(TL[k]['end']+f/2-T)/f),0,1))
    return e
st=lambda k,o=0: TL[k]['start']+o
n=R.standard_normal(N); dry=gate(['hora','camara'],.2); surf=gate(['data','reboque','doze','vira','so'],.2); room=gate(['nome','vivo','bolsa','colchao','coca','ar'],.2)
deep=np.clip(1-dry-surf-room-gate(['mapa'],.2),0,1)
sfx+=filt(n,[180,1400],'band')*(.12+.06*np.sin(2*np.pi*T/5.3))*surf+filt(n,120,'low')*.5*deep+filt(n,[90,420],'band')*(.07+.04*np.sin(2*np.pi*T/3.7))*room+filt(n,160,'low')*.2*dry
sfx+=filt(R.standard_normal(N),[1500,8000],'band')*gate(['vira'])*.12+filt(n,[80,700],'band')*(gate(['vira','corrente'],.3))*.35
def boom(d=3,f=55): t=np.arange(int(d*SR))/SR; return np.sin(2*np.pi*(f*t-6*t*t*(t<2)))*np.exp(-t*2.2)+filt(nz(d),900,'low')*np.exp(-t*2.6)*1.6
def whoosh(d=.7): t=np.linspace(0,1,int(d*SR)); return filt(nz(d),[300,3000],'band')*np.sin(np.pi*t)**2
def splash(d=.9): t=np.arange(int(d*SR))/SR; return filt(nz(d),[500,6000],'band')*np.exp(-t*5)*np.minimum(1,t*60)
def tick(f=900,d=.09): t=np.arange(int(d*SR))/SR; return np.sin(2*np.pi*f*t)*np.exp(-t*45)
def bell(f,d=2.5): t=np.arange(int(d*SR))/SR; return (np.sin(2*np.pi*f*t)+.4*np.sin(2*np.pi*f*2.01*t))*np.exp(-t*2)*np.minimum(1,t*200)
def breath(d=1.1,inn=True): t=np.linspace(0,1,int(d*SR)); return filt(nz(d),[500,2600] if inn else [250,1200],'band')*np.sin(np.pi*t)**1.5
def bubbles(d=1.4):
    o=np.zeros(int(d*SR))
    for _ in range(int(d*16)):
        L=int(R.uniform(.03,.08)*SR); t=np.arange(L)/SR; f=R.uniform(260,900); q=R.integers(0,len(o)-L); o[q:q+L]+=np.sin(2*np.pi*(f*t+f*3*t*t))*np.sin(np.pi*np.arange(L)/L)*.5
    return o
def creak(d=1.6): t=np.arange(int(d*SR))/SR; f=70+18*np.sin(2*np.pi*.9*t)+R.standard_normal()*8; return filt(signal.sawtooth(2*np.pi*np.cumsum(f)/SR)*(R.random(len(t))>.3),[120,900],'band')*np.sin(np.pi*t/d)
def heart(): return np.concatenate([boom(.22,60),boom(.3,50)*.7])
for k in(0,2.1): put(sfx,breath(1.0),st('mao',.3+k),.35); put(sfx,bubbles(1.0),st('mao',1.35+k),.22)
put(sfx,creak(),st('mao',1.9),.25); put(sfx,creak(2),st('fundo',.6),.3); put(sfx,whoosh(.6),st('mao',5.7),.25); put(sfx,boom(2.2,44),TL['mao']['end']-1.4,.6)
put(sfx,boom(2,50),st('nome'),.3)
for k in(.1,.9): put(sfx,heart(),st('vivo',k),.5)
for i in range(12): put(sfx,tick(500+45*i,.1),st('doze')+i*.085,.16)
put(sfx,tick(800,.14),st('mapa',1.4),.3); put(sfx,whoosh(1.0),st('mapa',.3),.14)
t=np.arange(int(2.2*SR))/SR; put(sfx,sum(np.sin(2*np.pi*f*t) for f in(110,165))*np.minimum(1,t*5)*np.minimum(1,(2.2-t)*2),st('reboque',.1),.06)
put(sfx,boom(1.4,60),TL['hora']['end']-.55,.5); put(sfx,creak(1.2),TL['hora']['end']-.9,.3)
put(sfx,boom(3.5,42),st('vira',.3),.8); put(sfx,splash(1.6),st('vira',.4),.6); put(sfx,boom(3,38),st('desce',3.0),.6); put(sfx,bubbles(3.4),st('desce'),.3); put(sfx,creak(2),st('desce',1.0),.3)
put(sfx,boom(1.2,70),st('vira',1.2),.5); put(sfx,creak(1.3),st('vira',1.15),.4)
def metal(d=1.2): t=np.arange(int(d*SR))/SR; return sum(np.sin(2*np.pi*f*t)*np.exp(-t*q) for f,q in((187,5),(411,7),(733,9),(1190,14)))*.4+filt(nz(d),900,'low')*np.exp(-t*18)
for k in(.1,.38,.66): put(sfx,metal(),st('corrente',k),.3)
put(sfx,creak(1.0),st('corrente',.75),.45); put(sfx,bubbles(2.6),st('corrente',1.55),.35); put(sfx,whoosh(2),st('corrente',1.4),.45); put(sfx,splash(),st('bolsa'),.45); put(sfx,breath(1.3),st('bolsa',.15),.45)
put(sfx,splash(.7),st('colchao',.2),.25); put(sfx,tick(1500,.2),TL['coca']['end']-1.7,.25)
for k in(.1,1.3,2.5,3.6): put(sfx,breath(.7),st('ar',k),.3); put(sfx,heart(),st('ar',k+.3),.4)
put(sfx,bell(659,3),st('luz',.3),.12); put(sfx,bubbles(1.5),st('luz',2),.2); put(sfx,whoosh(1.3),st('passa',.1),.3)
put(sfx,boom(2,55),st('toque',1.02),.5); put(sfx,bell(880,3),st('toque',1.05),.12)
put(sfx,bubbles(6),st('subir'),.16); put(sfx,boom(1.5,48),st('subir',2.4),.35); put(sfx,filt(nz(2.2),[2500,9000],'band')*np.linspace(1,0,int(2.2*SR))**2,st('camara',.05),.16)
for i in range(11): put(sfx,tick(900-45*i,.12),st('so',1.1)+i*.105,.2)
put(sfx,bubbles(5),st('volta',.4),.16)
# música: acordes sustentados, tensão -> esperança
A=dict(Dm=[73.4,146.8,174.6,220],Bb=[58.3,116.5,174.6,233.1],Gm=[49,98,196,233.1],A=[55,110,220,277.2],F=[87.3,174.6,220,261.6],C=[65.4,130.8,196,329.6],D=[73.4,146.8,220,370])
hope=st('toque',1.02); t0=0;i=0
while t0<D:
    ch=(['Dm','Bb','Gm','A'] if t0<hope else ['F','C','Dm','Bb','F','C','D','D'])[i%(4 if t0<hope else 8)]; d=5.4 if t0<hope else 3.2
    if t0<hope<t0+d: d=hope-t0
    tt=np.arange(int((d+1.5)*SR))/SR; e=np.minimum(1,tt/1.2)*np.minimum(1,(d+1.5-tt)/1.5)
    put(mus,sum((signal.sawtooth(2*np.pi*f*q*tt)) for f in A[ch] for q in(.997,1.003))*e,t0,.05)
    for k in range(int(d/.4)): put(mus,bell(A[ch][1+k%3]*2,1.2),t0+k*.4,.05 if t0<hope else .09)
    t0+=d; i=i+1 if t0<hope else (0 if abs(t0-hope)<1e-6 else i+1)
mus=filt(mus,1500,'low')*(1-.6*gate(['vira']))
fade=np.clip((D-T)/2,0,1)
w=wave.open(sys.argv[1]); v=np.frombuffer(w.readframes(-1),'<i2')/32768; v=np.pad(v,(0,max(0,N-len(v))))[:N]
bed=(sfx*.8+mus*.55)*fade
duck=1-.5*np.clip(filt((abs(v)>.02).astype(float),2,'low',1)*1.6,0,1)
rev=signal.fftconvolve(bed,filt(nz(1.4),4000,'low')*np.exp(-np.arange(int(1.4*SR))/SR*4)/90)[:N]
def out(x,f):
    x=np.tanh(x*1.05); x=x/max(1,abs(x).max()/.95)
    with wave.open(f,'wb') as o: o.setnchannels(1);o.setsampwidth(2);o.setframerate(SR);o.writeframes((x*32767).astype('<i2').tobytes())
out((bed+.3*rev)*duck*.42+v*1.1,sys.argv[2]); out((bed+.3*rev)*duck*.8,sys.argv[3])
rms=lambda x:20*np.log10(np.sqrt((x**2).mean())+1e-9); print('voz',rms(v),'cama',rms(bed*duck),'pico',abs(bed).max())
