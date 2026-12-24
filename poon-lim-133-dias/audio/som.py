"""Trilha e efeitos sintetizados. Uso: som.py <voz.wav 48k mono> <com_voz.wav> <sem_voz.wav>"""
import sys,json,os,wave
import numpy as np
from scipy import signal
SR=48000; H=os.path.dirname(os.path.abspath(__file__)); TL={l['id']:l for l in json.load(open(H+'/timeline.json'))}
D=TL['fim']['end']; N=int(D*SR)+1; R=np.random.default_rng(3); T=np.arange(N)/SR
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
n=R.standard_normal(N); under=gate(['sub','torpedo','tubarao'],.15)
sfx+=filt(n,[180,1400],'band')*(.10+.06*np.sin(2*np.pi*T/5.3)+.04*np.sin(2*np.pi*T/3.1))*(1-under)
sfx+=filt(n,130,'low')*.45*under
sfx+=filt(R.standard_normal(N),[1500,8000],'band')*(gate(['chuva'])*.07+gate(['tempestade'])*.10)+filt(n,[100,600],'band')*gate(['tempestade'])*.3
def boom(d=3,f=55): t=np.arange(int(d*SR))/SR; return np.sin(2*np.pi*(f*t-6*t*t*(t<2)))*np.exp(-t*2.2)+filt(nz(d),900,'low')*np.exp(-t*2.6)*1.6
def whoosh(d=.7): t=np.linspace(0,1,int(d*SR)); return filt(nz(d),[300,3000],'band')*np.sin(np.pi*t)**2
def splash(d=.9): t=np.arange(int(d*SR))/SR; return filt(nz(d),[500,6000],'band')*np.exp(-t*5)*np.minimum(1,t*60)
def tick(f=900,d=.09): t=np.arange(int(d*SR))/SR; return np.sin(2*np.pi*f*t)*np.exp(-t*45)
def bell(f,d=2.5): t=np.arange(int(d*SR))/SR; return (np.sin(2*np.pi*f*t)+.4*np.sin(2*np.pi*f*2.01*t))*np.exp(-t*2)*np.minimum(1,t*200)
put(sfx,boom(2.5,48),0,.35); put(sfx,whoosh(1.4),st('abre',.2),.18); put(sfx,boom(2,50),st('nome'),.3)
t=np.arange(int(2.6*SR))/SR; horn=sum(np.sin(2*np.pi*f*t) for f in(98,147,196))*np.minimum(1,t*5)*np.minimum(1,(2.6-t)*2)
put(sfx,horn,st('navio',.3),.05); put(sfx,horn,st('passa',.2),.035)
for o in(.3,2.2): put(sfx,bell(1150,2),st('sub',o),.09)
put(sfx,whoosh(1.6),st('torpedo'),.4); put(sfx,boom(4,50),st('afunda'),.75); put(sfx,boom(3,42),st('afunda',.55),.4)
put(sfx,splash(),st('boia',.05),.4)
for i in(3,4,5,6,8): put(sfx,tick(700+90*i,.12),TL['itens']['words'][i][1]-.1,.3)
for i in range(12): put(sfx,tick(1300),st('dias')+i*.26,.12)
put(sfx,boom(1,90),st('vazio',2.9),.18)
for o in(.15,2.3): put(sfx,filt(nz(3.5),260,'low')*np.exp(-np.arange(int(3.5*SR))/SR*1.3),st('tempestade',o),1.5)
for o in(1.2,1.6,2.1): put(sfx,bell(1900,.4),st('anzol',o),.06)
put(sfx,splash(),st('pesca',1.05),.3)
for i in range(5): put(sfx,whoosh(.12),st('ave',.5)+i*.25,.12); put(sfx,whoosh(.1),st('ave',3.3)+i*.12,.16)
for i in range(4): put(sfx,bell(523*[1,1.125,1.25,1.5][i],2),st('luas',2)+i*.7,.07)
put(sfx,splash(1.4),st('resgate',.9),.2)
for i in range(4): put(sfx,filt(nz(.08),500,'low')*np.exp(-np.arange(int(.08*SR))/SR*50),st('belem',.35)+i*.68,.6)
# música: acordes sustentados, tensão -> esperança
A=dict(Dm=[73.4,146.8,174.6,220],Bb=[58.3,116.5,174.6,233.1],Gm=[49,98,196,233.1],A=[55,110,220,277.2],F=[87.3,174.6,220,261.6],C=[65.4,130.8,196,329.6],D=[73.4,146.8,220,370])
hope=st('vela'); t0=0;i=0
while t0<D:
    ch=(['Dm','Bb','Gm','A'] if t0<hope else ['F','C','Dm','Bb','F','C','D','D'])[i%(4 if t0<hope else 8)]; d=5.4 if t0<hope else 3.2
    if t0<hope<t0+d: d=hope-t0
    tt=np.arange(int((d+1.5)*SR))/SR; e=np.minimum(1,tt/1.2)*np.minimum(1,(d+1.5-tt)/1.5)
    put(mus,sum((signal.sawtooth(2*np.pi*f*q*tt)) for f in A[ch] for q in(.997,1.003))*e,t0,.05)
    for k in range(int(d/.4)): put(mus,bell(A[ch][1+k%3]*2,1.2),t0+k*.4,.05 if t0<hope else .09)
    t0+=d; i=i+1 if t0<hope else (0 if abs(t0-hope)<1e-6 else i+1)
mus=filt(mus,1500,'low')*(1-.6*gate(['afunda']))
fade=np.clip((D-T)/2,0,1)
w=wave.open(sys.argv[1]); v=np.frombuffer(w.readframes(-1),'<i2')/32768; v=np.pad(v,(0,max(0,N-len(v))))[:N]
bed=(sfx*.8+mus*.55)*fade
duck=1-.45*np.clip(filt((abs(v)>.02).astype(float),2,'low',1)*1.6,0,1)
rev=signal.fftconvolve(bed,filt(nz(1.4),4000,'low')*np.exp(-np.arange(int(1.4*SR))/SR*4)/90)[:N]
def out(x,f):
    x=np.tanh(x*1.05); x=x/max(1,abs(x).max()/.95)
    with wave.open(f,'wb') as o: o.setnchannels(1);o.setsampwidth(2);o.setframerate(SR);o.writeframes((x*32767).astype('<i2').tobytes())
out((bed+.3*rev)*duck*.8+v*.85,sys.argv[2]); out((bed+.3*rev)*duck*.8,sys.argv[3])
rms=lambda x:20*np.log10(np.sqrt((x**2).mean())+1e-9); print('voz',rms(v),'cama',rms(bed*duck),'pico',abs(bed).max())
