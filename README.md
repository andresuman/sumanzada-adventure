# Sumanzada Adventure

Jogo de plataforma feito para a família. Escolha um personagem, corra por Águas de Lindóia, pule as capivaras, junte os itens dele e
chegue à garrafa de água antes de o tempo acabar.

**Jogue no navegador:** https://andresuman.github.io/sumanzada-adventure/

## Como jogar

| Ação | Teclado | Celular |
|---|---|---|
| Andar | setas ou A / D | ◄ ► |
| Pular | seta para cima, W ou Espaço | ▲ |
| Escolher personagem | setas e Enter | toque no card |

- Pule por cima das capivaras: cada salto limpo seguido vale mais. Encostar custa uma vida; cair em cima custa pontos.
- Os itens só dá para pegar pulando, e o grupo completo rende bônus.
- O personagem muda o item, não as regras.

Na tela inicial, **VISUAL** alterna entre 3D e 2D e **MÚSICA** liga e desliga o som de fundo.

## Desenvolvimento

HTML e JavaScript puros, sem build. Para rodar, use qualquer servidor estático na raiz do projeto:

```bash
python3 -m http.server 8000
```

Os testes jogam uma partida em um navegador de verdade e rodam sozinhos a cada push:

```bash
cd tests && npm install && npx playwright install chromium
npm test
```

**Personagem novo:** imagens em `assets/`, com o mesmo padrão de nomes das outras, item em `Collectibles.js` e uma linha em `Characters.js`. O resto se ajusta sozinho.

## Créditos

- Desenvolvido por Andre Suman, [@andresuman](https://github.com/andresuman).
- Código sob licença [MIT](LICENSE). As imagens em `assets/` retratam pessoas e **não** são licenciadas para reuso.
- Música: *Tardes em Lindóia*, de Zequinha de Abreu, a partir da partitura do [Instituto Musica Brasilis](https://musicabrasilis.org.br).
- Feito com [Phaser](https://phaser.io/) e [Three.js](https://threejs.org/).
