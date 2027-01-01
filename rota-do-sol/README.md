# Rota do Sol

Jogo de corrida arcade em 3D, em português. Corridas de carro, moto ou caminhão em quatro pistas contra sete rivais: praia, cidade noturna, montanha cheia de curvas e estrada de chão rural. Nenhum modelo ou imagem é carregado: geometria, texturas, céu e sons são gerados por código.

Abra `index.html` no navegador. Não precisa instalar nada.

## Controles

| Ação | Teclado | Controle |
| --- | --- | --- |
| Acelerar / frear | ↑ ↓ ou W S | RT / LT |
| Virar | ← → ou A D | analógico ou direcional |
| Nitro | Espaço ou Shift | X ou RB |
| Pausa / som | P / M | |

## Pista e garagem

As pistas têm rampas e moedas. Os obstáculos mudam de lugar a cada corrida e aumentam com a dificuldade (`OBNUM`: 7, 16 e 28 pontos por volta).

As moedas pegas e o prêmio de chegada compram cores, pneus, motores e acessórios. Cores valem para os três veículos; peças, só para aquele em que foram compradas. Tudo fica salvo no navegador. Para não perder moedas, prefira abrir o jogo por um endereço web (por exemplo `python3 -m http.server`): aberto como arquivo solto, o navegador pode não guardar tudo.

## No celular

No celular, sem tocar nas setas, o jogo ajuda a seguir a curva: bastante no Fácil, pouco no Difícil. O veículo acelera sozinho e os botões aparecem na tela. O nitro enche com os cilindros da pista e ao andar no vácuo de um rival.

Gráficos: Leve, Médio ou Alto, no fim do menu e na pausa. Se o aparelho não acompanhar, o jogo reduz a qualidade e a resolução sozinho em poucos segundos, já no menu.

## Arquivos

- `js/track.js`: as pistas (`TRACKS`: traçado, altura, horário, voltas, aderência) e os obstáculos de cada uma
- `js/textures.js`: ruído, mapas de normal e rugosidade, folhagem, fachadas, placas
- `js/pbr.js`: conjuntos PBR por material (cor, relevo, oclusão, rugosidade e metal): asfalto, terra, capim, rocha, concreto, madeira, metal, tinta, borracha
- `js/models.js`: geometria dos carros, árvores, palmeiras, casas e objetos
- `js/vehicles.js`: moto, caminhão, peças, rampas, moedas e obstáculos
- `js/garage.js`: veículos (`KINDS`), loja (`SHOP`), prêmios (`PRIZE`) e o que está equipado
- `js/world.js`: céu HDR, luz e sombras, terreno, asfalto com reflexo planar, mar, instâncias e partículas
- `js/fx.js`: desfoque de movimento, profundidade de campo, bloom, raios de sol e correção de cor
- `js/game.js`: física, rivais, câmera e telas. Dificuldades ficam em `LEVELS`
- `js/sound.js`: motor, efeitos e música
- `js/three.min.js`: Three.js r159 (licença MIT)
