"""Gera a narração (voz Piper pt_BR "faber" via sherpa-onnx). Rodar na pasta que contém o modelo."""
import json, sys
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from tts import say
N = [
 "Você já parou para pensar em como uma simples uva se transforma em uma das bebidas mais apreciadas do mundo? A fabricação do vinho envolve tradição, ciência e um processo fascinante.",
 "Tudo começa nos vinhedos. As videiras são cultivadas durante meses, até que as uvas atinjam o ponto ideal de maturação. Quando chega o momento certo, os cachos são colhidos e selecionados para garantir a qualidade do vinho.",
 "Depois da colheita, as uvas chegam à vinícola, onde são selecionadas, retiradas dos cachos e esmagadas. Esse processo libera o suco da fruta, conhecido como mosto, que dará origem ao vinho.",
 "Agora começa uma das etapas mais importantes: a fermentação. Leveduras transformam os açúcares naturais da uva em álcool e gás carbônico. É nesse momento que o vinho começa a desenvolver suas características de aroma, sabor e personalidade.",
 "Após a fermentação, alguns vinhos passam por um período de maturação em tanques ou barris de carvalho. Esse tempo permite desenvolver novos aromas, suavizar sabores e criar maior complexidade. Cada vinho possui seu próprio tempo de maturação.",
 "Depois da maturação, o vinho pode passar por processos de clarificação e filtragem. Em seguida, é cuidadosamente engarrafado, recebe sua rolha, seu rótulo, e está pronto para chegar aos consumidores.",
 "E assim, uma pequena uva passa por uma transformação extraordinária, até se tornar vinho. Um processo que combina natureza, tecnologia e séculos de tradição.",
]
import re, wave
import numpy as np
# Cada frase (entre pontuações) é sintetizada separadamente e emendada com pausas fixas,
# assim o início e o fim exatos de cada frase ficam registrados para as legendas.
PAUSE = {',': 0.16, ';': 0.2, ':': 0.3, '.': 0.42, '?': 0.5}
def phrases(text):
    ps = [p.strip() for p in re.findall(r'[^,.?:;]+[,.?:;]?', text) if p.strip()]
    out = []
    for p in ps:  # frases muito curtas ("E assim,") juntam-se à seguinte
        if out and len(out[-1]) < 12: out[-1] += ' ' + p
        else: out.append(p)
    return out
def read(path):
    w = wave.open(path); sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
    return x, sr
def trim(x, sr, thr=0.01):
    idx = np.where(np.abs(x) > thr)[0]
    return x[max(0, idx[0] - int(0.01 * sr)): idx[-1] + int(0.03 * sr)]
out = []
for i, txt in enumerate(N):
    parts, segs, t = [], [], 0.0
    for ph in phrases(txt):
        say(ph, '_tmp.wav'); x, sr = read('_tmp.wav'); x = trim(x, sr)
        segs.append({'text': ph, 'start': round(t, 3), 'end': round(t + len(x) / sr, 3)})
        parts.append(x); t += len(x) / sr
        gap = PAUSE.get(ph[-1], 0.1); parts.append(np.zeros(int(gap * sr), np.float32)); t += gap
    y = np.concatenate(parts[:-1])
    with wave.open(f'n{i+1}.wav', 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes())
    out.append({'dur': round(len(y) / sr, 2), 'text': txt, 'phrases': segs}); print(i + 1, round(len(y) / sr, 2))
json.dump(out, open('narration.json', 'w'), ensure_ascii=False, indent=1)
