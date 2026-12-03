import json, wave, sys, numpy as np
D=sys.argv[1]; SR=44100
tm=json.load(open(f'{D}/timing.json'))
st={s['id']:s for s in tm}
END=tm[-1]['end']+4.5
N=int(END*SR); t=np.arange(N)/SR
rng=np.random.default_rng(5)
def lp(x,a):  # one-pole lowpass
    from scipy.signal import lfilter
    return lfilter([a],[1,a-1],x)
try: import scipy
except ImportError: pass
mus=np.zeros(N)
# drone: A minor-ish low pads with slow LFO
for f,a in [(55,0.30),(82.4,0.16),(110,0.12),(130.8,0.06),(164.8,0.04)]:
    mus+=a*np.sin(2*np.pi*f*t+0.3*np.sin(2*np.pi*0.07*t))*(0.7+0.3*np.sin(2*np.pi*0.05*t+f))
# dissonant high shimmer that grows
mus+=0.025*np.sin(2*np.pi*932*t)*(0.5+0.5*np.sin(2*np.pi*0.11*t))*np.clip(t/END,0,1)
noise=lp(rng.standard_normal(N),0.02); mus+=0.5*noise/np.abs(noise).max()*0.25
# slow pulse (heartbeat-ish) every 1.6s, faster later
def thump(at,amp=0.5):
    i=int(at*SR); n=int(0.35*SR); tt=np.arange(n)/SR
    seg=amp*np.sin(2*np.pi*(48+30*np.exp(-tt*20))*tt)*np.exp(-tt*9)
    j=min(N,i+n); mus[i:j]+=seg[:j-i]
x=8.0
while x<END-4:
    rate=1.7 if x<90 else 1.15
    thump(x,0.45); thump(x+0.28,0.3); x+=rate
sfx=np.zeros(N)
def add(at,seg,g=1.0):
    i=int(at*SR); j=min(N,i+len(seg))
    if i<N: sfx[i:j]+=g*seg[:j-i]
def env(n,a=0.01,r=0.2):
    e=np.ones(n); na=int(a*SR); nr=int(r*SR); e[:na]=np.linspace(0,1,na); e[-nr:]*=np.linspace(1,0,nr); return e
def hit(dur=3.0,f0=40):
    n=int(dur*SR); tt=np.arange(n)/SR
    s=np.sin(2*np.pi*f0*tt*(1+0.5*np.exp(-tt*3)))*np.exp(-tt*1.3)+0.4*lp(rng.standard_normal(n),0.05)*np.exp(-tt*2)
    return s/np.abs(s).max()
def riser(dur=2.5):
    n=int(dur*SR); tt=np.arange(n)/SR; s=lp(rng.standard_normal(n),0.08)*(tt/dur)**2
    s+=0.3*np.sin(2*np.pi*(200+600*(tt/dur)**2)*tt)*(tt/dur)**2
    return s/np.abs(s).max()
def static(dur):
    n=int(dur*SR); s=rng.standard_normal(n)*(0.6+0.4*(rng.random(n)>0.995)); return lp(s,0.5)*env(n,0.05,0.3)*0.6
def buzz(dur):
    n=int(dur*SR); tt=np.arange(n)/SR; s=np.sign(np.sin(2*np.pi*120*tt))*0.2*(rng.random(n)>0.3)
    return lp(s,0.2)*env(n,0.02,0.05)
def click():
    n=int(0.08*SR); return rng.standard_normal(n)*np.exp(-np.arange(n)/SR*80)
def ring(dur):
    n=int(dur*SR); tt=np.arange(n)/SR; on=((tt%2.0)<1.0)
    s=(np.sin(2*np.pi*660*tt)+np.sin(2*np.pi*880*tt))*0.25*on*(np.sin(2*np.pi*20*tt)>0)
    return lp(s,0.4)*env(n,0.02,0.1)
def vib(dur):
    n=int(dur*SR); tt=np.arange(n)/SR; s=np.sin(2*np.pi*150*tt)*((tt%0.5)<0.3)*0.8; return lp(s,0.3)
def whisper(dur):
    n=int(dur*SR); s=lp(rng.standard_normal(n),0.3)-lp(rng.standard_normal(n),0.05); s*=np.abs(np.sin(np.pi*np.arange(n)/n*5))
    return s/np.abs(s).max()*env(n,0.2,0.5)
def music_box(at,dur,g=0.18):
    notes=[659,587,523,494,523,587,659,659,587,523,494,440]
    for k,f in enumerate(notes):
        tt=np.arange(int(0.9*SR))/SR; s=(np.sin(2*np.pi*f*tt)+0.3*np.sin(2*np.pi*2*f*tt))*np.exp(-tt*4)
        a=at+k*dur/len(notes); add(a,s,g)
ph=lambda sid,k=0: st[sid]['phrases'][k]
def knock(at,n=3,g=0.9):
    for k in range(n):
        m=int(0.18*SR); tt=np.arange(m)/SR; s=(np.sin(2*np.pi*95*tt)+0.6*lp(rng.standard_normal(m),0.2))*np.exp(-tt*35); add(at+k*0.35,s/np.abs(s).max(),g)
def creak(dur):
    n=int(dur*SR); tt=np.arange(n)/SR; f=180+60*np.sin(2*np.pi*0.7*tt); s=np.sign(np.sin(2*np.pi*np.cumsum(f)/SR))*(rng.random(n)>0.4)
    return lp(s,0.08)*env(n,0.1,0.3)
def door_slam():
    n=int(1.2*SR); tt=np.arange(n)/SR; s=np.sin(2*np.pi*55*tt)*np.exp(-tt*6)+0.6*lp(rng.standard_normal(n),0.1)*np.exp(-tt*12); return s/np.abs(s).max()
def lock():
    o=np.zeros(int(0.5*SR)); c=click(); o[:len(c)]+=c; o[int(0.25*SR):int(0.25*SR)+len(c)]+=c*1.2; return o
add(ph('s01_trancada',1)['start'],lock(),1.0); add(ph('s01_trancada',3)['start'],hit(2.5,40),0.5)
add(st['s02_sai_alcapao']['start'],creak(3.0),0.5); add(ph('s02_sai_alcapao',2)['start'],riser(2.5),0.3)
add(ph('s03_aranha',1)['start'],hit(2.5,45),0.7)
for k in range(6): knock(ph('s04_desce',1)['start']+k*0.28,1,0.35)
s4=ph('s04_desce',2); add(s4['start']+0.8,creak(1.8),0.6)
add(ph('s05_porao',2)['start']+0.7,door_slam(),0.8)
add(st['s07_silencio']['start'],whisper(2.5),0.12)
s8=st['s08_luzes']; add(s8['phrases'][0]['end'],buzz(1.6),0.5); add(s8['phrases'][2]['start'],click(),0.9)
add(ph('s09_cozinha',1)['start']-0.2,whisper(2.5),0.25)
add(ph('s10_plantao',1)['end']+0.1,hit(2.2,42),0.6)
add(st['s13_coragem']['start'],riser(4.0),0.25)
add(ph('s14_grito',2)['start'],hit(4,34),1.0)
s15=st['s15_treme']; add(s15['start'],static(s15['end']-s15['start']),0.25)
sc=ph('s15_treme',2); n=int((s15['end']-sc['start'])*SR); tt=np.arange(n)/SR
scream=np.sin(2*np.pi*np.cumsum(420+220*np.sin(2*np.pi*3*tt)-150*tt/tt[-1])/SR)*np.exp(-tt*0.9)*(0.6+0.4*np.sin(2*np.pi*11*tt)); add(sc['start'],lp(scream,0.3),0.35)
add(ph('s16_fecha',1)['start']-0.2,door_slam(),1.0)
s17=st['s17_sirenes']; n=int((s17['end']-s17['start'])*SR); tt=np.arange(n)/SR
siren=np.sin(2*np.pi*np.cumsum(750+250*np.sin(2*np.pi*0.5*tt))/SR)*env(n,0.5,1.0); add(s17['start'],siren,0.14)
music_box(st['s19_mudanca']['start'],4.0,0.14)
p=st['s21_toc']['phrases'][0]
for k in range(3): knock(p['start']-0.05+k*(p['end']-p['start'])/3,1,1.0)
music_box(st['s22_fim']['phrases'][2]['start'],4.0,0.16)
# narration
w=wave.open(f'{D}/narr.wav'); nsr=w.getframerate(); nar=np.frombuffer(w.readframes(w.getnframes()),np.int16)/32768
nar=np.interp(np.arange(int(len(nar)/nsr*SR))/SR,np.arange(len(nar))/nsr,nar)
nv=np.zeros(N); nv[:min(N,len(nar))]=nar[:N]
# ducking
envn=lp(np.abs(nv),0.0005); duck=1-0.45*np.clip(envn/ (envn.max()*0.3),0,1)
mus=mus/np.abs(mus).max()*0.22*duck
fade=np.ones(N); fade[:int(SR*1.5)]=np.linspace(0,1,int(SR*1.5)); fade[-int(SR*2):]=np.linspace(1,0,int(SR*2))
mix=(nv*0.95+mus+sfx*0.35*duck)*fade
mix=np.tanh(mix*1.1)/np.tanh(1.1)
mix=mix/np.abs(mix).max()*0.93
st2=np.stack([mix,mix],1)
with wave.open(f'{D}/mix.wav','wb') as o:
    o.setnchannels(2);o.setsampwidth(2);o.setframerate(SR);o.writeframes((st2*32767).astype(np.int16).tobytes())
print('dur',END)
