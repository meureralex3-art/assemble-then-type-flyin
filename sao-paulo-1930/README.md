# São Paulo em 1930 — Uma viagem a uma cidade que não existe mais

Documentário histórico de 2min30, gerado inteiramente em código: cenário 3D procedural (Three.js), estética de filme antigo (preto e branco, sépia, grão, poeira, riscos, tremulação), narração sintetizada em português brasileiro, música e efeitos sonoros sintetizados.

## Estrutura

| Tempo | Cena | Tomadas |
| --- | --- | --- |
| 0:00–0:20 | A cidade vista do alto | Sobrevoo do Vale do Anhangabaú, Triângulo, Martinelli, chaminés do Brás no horizonte |
| 0:20–0:45 | As ruas e os transportes | Rua do Triângulo com bondes abertos e "camarão", Fords, carroças, bicicletas, pedestres |
| 0:45–1:10 | O coração da cidade | Jardins do Anhangabaú, Viaduto do Chá de ferro (1892), Theatro Municipal (1911) |
| 1:10–1:35 | A Avenida Paulista | Palacetes com jardins e grades, bonde, Belvedere Trianon |
| 1:35–2:00 | O cotidiano | Loja abrindo a porta de aço, feira no largo, operários a caminho da fábrica, café na calçada |
| 2:00–2:30 | Uma cidade em transformação | Obra com andaimes, fábricas, Catedral da Sé em construção, câmera se afastando |

## Arquivos

- `js/lib.js`: utilitários e geradores (pedestres de 1930, bonde aberto, bonde "camarão", Ford Modelo A, caminhão, carroça, bicicleta, árvores, palmeiras, texturas procedurais).
- `js/sets.js`: os três cenários (Centro, Avenida Paulista, bairro do Brás).
- `js/film.js`: roteiro de câmera, transições e shader de película.
- `render.html`: página usada para gravar os quadros.
- `audio/audio.py`: valsa, efeitos sonoros e mixagem.
- `audio/tts.py`, `audio/narr.py`, `audio/narration.json`: roteiro e geração da narração (voz Piper pt_BR "faber" via sherpa-onnx).
- `index.html`: página com o vídeo e o roteiro.

## Limitações

- **Não é fotorrealista.** É uma reconstrução 3D procedural com tratamento de película antiga, não vídeo gerado por IA nem filmagem real.
- **4K por ampliação.** Os quadros foram renderizados em 1920×1080 e ampliados para 3840×2160 na exportação.
- **Voz sintética.** O roteiro está em `audio/narration.json`, caso queira regravar com uma voz humana.
- **Edifícios genéricos.** Fora os marcos nomeados, os prédios, lojas e letreiros são genéricos e ilustrativos.
- **Fatos não verificados em arquivo.** Os fatos históricos da narração (bondes da Light, troca da mão de direção em 1928, Viaduto do Chá ainda de ferro, Theatro de 1911, Martinelli, Paulista aberta em 1891, Belvedere Trianon, crise do café e Revolução de 1930) vêm de conhecimento geral e não foram conferidos em arquivos durante a produção.
