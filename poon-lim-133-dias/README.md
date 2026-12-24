# 133 dias: a história de Poon Lim

Vídeo vertical original (1080×1920, 30 fps), feito em código: 3D low-poly (Three.js), legendas, trilha e efeitos sintetizados.

- `NARRACAO-ELEVENLABS.txt`: texto para gerar a voz.
- `audio/roteiro.json`: roteiro por cena; `audio/timeline.json`: tempos de cada cena e palavra.
- `audio/guia.py`: voz-guia (Piper) e tempos; `audio/som.py`: trilha, efeitos e mixagem.
- `js/models.js`, `js/film.js`: modelos, cenas e legendas.
- `node render.js saida.mp4 1080 30 4`: renderiza (sem som); `node render.js --stills pasta`: quadros de conferência.

As cenas seguem `timeline.json`. Ao trocar a voz, atualize os tempos e renderize de novo.

Fatos: as fontes variam no número de tripulantes (53 ou 54), por isso a narração diz "mais de cinquenta". Cenas e feições são ilustrativas.

`vendor/`: Three.js (MIT) e a fonte Inter Display (SIL OFL).
