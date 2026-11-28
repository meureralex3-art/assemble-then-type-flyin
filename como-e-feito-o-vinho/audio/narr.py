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
out = []
for i, txt in enumerate(N):
    d = say(txt, f'n{i+1}.wav')
    out.append({'dur': round(d, 2), 'text': txt}); print(i + 1, round(d, 2))
json.dump(out, open('narration.json', 'w'), ensure_ascii=False, indent=1)
