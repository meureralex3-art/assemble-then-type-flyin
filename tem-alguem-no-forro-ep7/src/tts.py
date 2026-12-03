import sys, json, wave, numpy as np, sherpa_onnx
sys.path.insert(0, sys.argv[2]); from script import SCENES
d=sys.argv[1]
cfg=sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(vits=sherpa_onnx.OfflineTtsVitsModelConfig(model=f'{d}/pt_BR-faber-medium.onnx',tokens=f'{d}/tokens.txt',data_dir=f'{d}/espeak-ng-data',length_scale=1.0,noise_scale=0.6,noise_scale_w=0.7),num_threads=4))
tts=sherpa_onnx.OfflineTts(cfg)
SR=None; out=[]; meta=[]; t=0.25
pad=lambda s:np.zeros(int(SR*s),np.float32)
for sid,phr in SCENES:
    sc={'id':sid,'start':t,'phrases':[]}
    for p in phr:
        a=tts.generate(p,sid=0,speed=0.9); SR=a.sample_rate
        x=np.array(a.samples,np.float32)
        # trim silence
        nz=np.where(np.abs(x)>0.01)[0]; x=x[max(0,nz[0]-200):nz[-1]+400]
        if not out: out.append(pad(0.25))
        out.append(x); sc['phrases'].append({'text':p,'start':t,'end':t+len(x)/SR}); t+=len(x)/SR
        gap=0.62 if p.endswith(('.',':','?')) else 0.28
        if p.endswith('...'): gap=0.7
        out.append(pad(gap)); t+=gap
    t+=0.2; out.append(pad(0.2)); sc['end']=t; meta.append(sc)
y=np.concatenate(out); y=y/np.abs(y).max()*0.89
with wave.open(sys.argv[3]+'/narr.wav','wb') as w:
    w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((y*32767).astype(np.int16).tobytes())
json.dump(meta,open(sys.argv[3]+'/timing.json','w'),ensure_ascii=False,indent=1)
print('total',t)
