"""Voz-guia (Piper) + tempos. Uso: guia.py <pasta do modelo> <saida wav> ; grava timeline.json"""
import sys,json,os,re,wave
import numpy as np, sherpa_onnx
d,out=sys.argv[1:3]; H=os.path.dirname(os.path.abspath(__file__))
c=sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(vits=sherpa_onnx.OfflineTtsVitsModelConfig(model=f'{d}/pt_BR-faber-medium.onnx',tokens=f'{d}/tokens.txt',data_dir=f'{d}/espeak-ng-data'),num_threads=4))
tts=sherpa_onnx.OfflineTts(c); SR=48000; t=0.25; tl=[]; parts=[np.zeros(int(.25*SR))]
for row in json.load(open(f'{H}/roteiro.json')):
    k,txt=row[:2]; a=tts.generate(txt,sid=0,speed=1.08); s=np.array(a.samples)
    nz=np.where(abs(s)>.012)[0]; s=s[nz[0]:nz[-1]+600]
    s=np.interp(np.arange(int(len(s)*SR/a.sample_rate))*a.sample_rate/SR,np.arange(len(s)),s)
    dur=len(s)/SR; ws=(row[2] if len(row)>2 else txt).split()
    w=[len(x)+1.5+(4 if re.search(r'[.,]$',x) else 0) for x in ws]; w[-1]-=4; acc=0;W=[]
    for x,q in zip(ws,w): W.append([x,round(t+acc/sum(w)*dur,3)]); acc+=q
    gap=.32 if k not in('nome','torpedo','afunda','dias','passa','resgate') else .6
    if k=='fim': gap=3.2
    tl.append(dict(id=k,t0=round(t,3),t1=round(t+dur,3),end=round(t+dur+gap,3),words=W)); parts+=[s,np.zeros(int(gap*SR))]; t+=dur+gap
x=np.concatenate(parts); x=x/abs(x).max()*.9
with wave.open(out,'wb') as f: f.setnchannels(1);f.setsampwidth(2);f.setframerate(SR);f.writeframes((x*32767).astype('<i2').tobytes())
for i,l in enumerate(tl): l['start']=0 if i==0 else tl[i-1]['end']
json.dump(tl,open(f'{H}/timeline.json','w'),ensure_ascii=False,indent=0); print('total',t); [print(l['id'],round(l['end']-l['start'],1),end=' | ') for l in tl]
