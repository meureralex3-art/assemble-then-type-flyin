import sys, sherpa_onnx, numpy as np, wave
d='vits-piper-pt_BR-faber-medium'
cfg=sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(vits=sherpa_onnx.OfflineTtsVitsModelConfig(model=f'{d}/pt_BR-faber-medium.onnx',tokens=f'{d}/tokens.txt',data_dir=f'{d}/espeak-ng-data', length_scale=1.08),num_threads=2))
tts=sherpa_onnx.OfflineTts(cfg)
def say(text,out,speed=1.0):
    a=tts.generate(text,sid=0,speed=speed)
    s=np.clip(np.array(a.samples),-1,1)
    with wave.open(out,'wb') as w:
        w.setnchannels(1);w.setsampwidth(2);w.setframerate(a.sample_rate);w.writeframes((s*32767).astype(np.int16).tobytes())
    return len(s)/a.sample_rate
if __name__=='__main__':
    print(say(sys.argv[1],sys.argv[2]))
