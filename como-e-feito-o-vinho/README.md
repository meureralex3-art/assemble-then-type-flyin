# Como é feito o vinho?

Vídeo documental vertical (9:16, 1080×1920, 30 fps, 2min15) sobre a fabricação do vinho, do vinhedo à garrafa, com narração em português brasileiro e legendas sincronizadas (brancas, com palavras-chave em amarelo).

## Roteiro

| Tempo | Cena | Imagens |
| --- | --- | --- |
| 0:00–0:13 | Introdução | Vinhedo ao amanhecer (foto, panorâmica em direção ao sol) · cacho com orvalho (3D) |
| 0:13–0:32 | Cultivo e colheita | Fileiras de videiras (foto, aproximação) · cacho colhido caindo na caixa (3D) · uvas na tremonha (foto) |
| 0:32–0:50 | Seleção e esmagamento | Desengaçadeira (foto, inclinação) · uvas esmagadas caindo no recipiente (foto, aproximação) |
| 0:50–1:13 | Fermentação | Sala de tanques de inox com serpentinas e painéis de temperatura (3D) · tanque aberto com mosto (foto) · bolhas na superfície (foto + bolhas animadas) |
| 1:13–1:36 | Maturação | Adega subterrânea: corredor central, barris da esquerda, barris da direita (foto) |
| 1:36–1:56 | Filtragem e engarrafamento | Linha com enchedora, arrolhadora e rotuladora (3D) · garrafas prontas passando na esteira (3D) |
| 1:56–2:15 | Encerramento | Garrafa e taças sobre mesa de madeira, vinhedo ao pôr do sol ao fundo, câmera se aproximando (3D) |

## Arquivos

- `como-e-feito-o-vinho.mp4`: vídeo final, com legendas gravadas na imagem.
- `fotos/`: as quatro fotos de referência enviadas, recortadas.
- `js/scenes.js`, `render.html`, `render3d.js`: cenas 3D procedurais (Three.js) e gravação dos quadros.
- `compose.py`: movimentos de câmera nas fotos, fusões, cor, grão, vinheta e codificação.
- `audio/narr.py`, `audio/tts.py`, `audio/narration.json`: texto e geração da narração (voz Piper pt_BR "faber" via sherpa-onnx).
- `audio/subtitles.py`, `audio/legendas.srt`, `audio/legendas.ass`: legendas.
- `audio/audio.py`: música instrumental, efeitos sonoros e mixagem.

## Limitações

- **Não é filmagem real nem vídeo gerado por IA.** As cenas com foto são as suas quatro imagens com movimento de câmera; as demais (cacho com orvalho, caixa da colheita, sala de tanques, linha de engarrafamento e mesa final) são 3D procedural e têm aparência de computação gráfica, não de fotografia.
- **Sem pessoas.** Colheita manual e técnicos não aparecem, para evitar figuras deformadas.
- **Fotos ampliadas.** As fotos vieram de capturas de tela (cerca de 1268×839), então os recortes verticais são ampliados ~2,3× e ficam um pouco mais macios que o 3D.
- **Voz sintética.** O texto está em `audio/narr.py`, caso queira regravar com locutor.
