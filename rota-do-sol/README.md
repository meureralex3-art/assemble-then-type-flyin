# Rota do Sol

Jogo de corrida arcade em 3D, em português. Quatro pistas contra sete rivais: praia, cidade noturna, montanha cheia de curvas e estrada de chão rural. Nenhum modelo ou imagem é carregado: geometria, texturas, céu e sons são gerados por código.

Abra `index.html` no navegador. Não precisa instalar nada.

## Controles

| Ação | Teclado | Controle |
| --- | --- | --- |
| Acelerar / frear | ↑ ↓ ou W S | RT / LT |
| Virar | ← → ou A D | analógico ou direcional |
| Nitro | Espaço ou Shift | X ou RB |
| Pausa / som | P / M | |

No celular há botões na tela para virar, frear, acelerar e soltar o nitro. O nitro enche com os cilindros da pista e ao andar no vácuo de um rival.

Gráficos: Leve, Médio ou Alto, no fim do menu e na pausa. Se o aparelho não acompanhar, o jogo reduz a resolução e depois a qualidade.

## Arquivos

- `js/track.js`: as pistas (`TRACKS`: traçado, altura, horário, voltas, aderência) e os obstáculos de cada uma
- `js/textures.js`: ruído, mapas de normal e rugosidade, folhagem, fachadas, placas
- `js/models.js`: geometria dos carros, árvores, palmeiras, casas e objetos
- `js/world.js`: céu HDR, luz e sombras, terreno, asfalto com reflexo planar, mar, instâncias e partículas
- `js/fx.js`: desfoque de movimento, profundidade de campo, bloom, raios de sol e correção de cor
- `js/game.js`: física, rivais, câmera e telas. Carros e dificuldades ficam em `CARS` e `LEVELS`
- `js/sound.js`: motor, efeitos e música
- `js/three.min.js`: Three.js r159 (licença MIT)
