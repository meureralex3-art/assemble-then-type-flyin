# Rota do Sol

Jogo de corrida arcade em 3D, em português. Três voltas contra sete rivais, da tarde até a noite, por praia, serra e cidade. Nenhum modelo ou imagem é carregado: geometria, texturas, céu e sons são gerados por código.

Abra `index.html` no navegador. Não precisa instalar nada.

## Controles

| Ação | Teclado | Controle |
| --- | --- | --- |
| Acelerar / frear | ↑ ↓ ou W S | RT / LT |
| Virar | ← → ou A D | analógico ou direcional |
| Nitro | Espaço ou Shift | X ou RB |
| Pausa / som | P / M | |

No celular o carro acelera sozinho e os botões aparecem na tela. O nitro enche com os cilindros da pista e ao andar no vácuo de um rival.

Gráficos: Leve, Médio ou Alto, no fim do menu e na pausa. Se o aparelho não acompanhar, o jogo reduz a resolução e depois a qualidade.

## Arquivos

- `js/track.js`: traçado, altura, zonas e obstáculos
- `js/textures.js`: ruído, mapas de normal e rugosidade, folhagem, fachadas, placas
- `js/models.js`: geometria dos carros, árvores, palmeiras, casas e objetos
- `js/world.js`: céu HDR, luz e sombras, terreno, asfalto com reflexo planar, mar, instâncias e partículas
- `js/fx.js`: desfoque de movimento, profundidade de campo, bloom, raios de sol e correção de cor
- `js/game.js`: física, rivais, câmera e telas. Carros e dificuldades ficam em `CARS` e `LEVELS`
- `js/sound.js`: motor, efeitos e música
- `js/three.min.js`: Three.js r159 (licença MIT)
