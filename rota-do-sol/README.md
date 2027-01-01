# Rota do Sol

Jogo de corrida arcade em pseudo-3D, em português. Três voltas contra sete rivais, da tarde até a noite, por praia, serra e cidade.

Abra `index.html` no navegador. Não precisa instalar nada.

## Controles

| Ação | Teclado | Controle |
| --- | --- | --- |
| Acelerar / frear | ↑ ↓ ou W S | RT / LT |
| Virar | ← → ou A D | analógico ou direcional |
| Nitro | Espaço ou Shift | X ou RB |
| Pausa / som | P / M | |

No celular o carro acelera sozinho e os botões aparecem na tela.

O nitro enche com os cilindros vermelhos da pista e ao andar no vácuo, colado atrás de um rival.

## Arquivos

- `js/art.js`: cores da hora do dia, carros e cenário
- `js/track.js`: traçado do circuito (`add(zona, segmentos, curva, subida)`)
- `js/sound.js`: motor, efeitos e música sintetizados
- `js/game.js`: física, rivais, desenho e telas. Carros e dificuldades ficam em `CARS` e `LEVELS`
