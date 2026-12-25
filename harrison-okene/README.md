# Harrison Okene: 60 horas no fundo do mar

Vídeo vertical original (1080×1920, 30 fps) sobre um caso real de 2013, feito em código: 3D low-poly (Three.js), legendas, trilha e efeitos sintetizados. Narração gerada pelo autor no ElevenLabs.

- `harrison-okene.mp4`: vídeo final.
- `narracao-corrigida.mp3`: narração sem "Jascon quatro" (a voz pronunciava errado; o nome aparece na tela) e com "o banheiro de um dos oficiais" no lugar de "a sala", conforme o relato do sobrevivente.
- `audio/tempos.py`: cortes e tempos das legendas; `audio/som.py`: trilha, efeitos e mixagem.
- `js/okene.js`, `js/film.js`: modelos e cenas. `node render.js saida.mp4 1080 30 4` renderiza sem som.

Cenas, feições e cores dos navios são ilustrativas. As fontes variam entre 60 e 72 horas; o vídeo usa "cerca de 60".

`vendor/`: Three.js (MIT) e a fonte Inter Display (SIL OFL).
