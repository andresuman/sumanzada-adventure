# Sumanzada Adventure

Jogo de plataforma em **Phaser 3** (HTML/JS puro), com visual 3D ou 2D, feito para a família. Roda direto no navegador, no
computador ou no celular, sem instalação e sem etapa de build.

Escolha um personagem, corra pelas ruas de Águas de Lindóia, pule por cima das capivaras, junte os itens do
seu personagem e chegue até a garrafa de água antes que o tempo acabe.

## Jogar online

**https://andresuman.github.io/sumanzada-adventure/**

## Como jogar

| Ação | Teclado | Celular |
|------|---------|---------|
| Andar | ← / → ou A / D | ◄ ► |
| Pular | ↑, W ou Espaço | ▲ |
| Escolher personagem | ← / → / ↑ / ↓ e Enter | toque no card e em COMEÇAR AVENTURA |

- **Objetivo:** chegar à garrafa de água no fim da fase antes de 60 segundos. Ao terminar (vencendo ou perdendo),
  **JOGAR NOVAMENTE** volta à escolha de personagem, já com o último que você usou selecionado.
- **Capivaras:** pule por cima. Cada passagem limpa (você no ar quando ela passa) vale **+100 × combo**, e o
  combo cresce a cada acerto seguido. Capivaras aparecem sem parar e ficam mais rápidas com o tempo.
- **Pisar em cima de uma capivara** perde os pontos do combo atual e zera o multiplicador.
- **Encostar de lado** custa uma vida e zera o multiplicador.
- **Itens:** flutuam no ar e só dá para pegar pulando. Cada item vale **+50**, e pegar todos de um grupo dá
  **+100** de bônus. Os pontos de itens não se perdem ao pisar em capivara.
- Você tem **5 vidas**. O jogo acaba ao perdê-las todas ou quando o tempo se esgota; nos últimos 10 segundos o
  cronômetro fica vermelho e faz um bip por segundo.
- O **recorde** é salvo no navegador (e vale só na sessão se o navegador bloquear o armazenamento).
- **Música:** *Tardes em Lindóia*, de Zequinha de Abreu, em arranjo animado. Vem ligada e começa no primeiro toque; o botão
  **MÚSICA** na tela inicial desliga, e a escolha fica guardada.
- **Visual:** o jogo abre em 3D, com a cidade em três dimensões em todas as telas. Toque em **VISUAL: 3D** na tela inicial para
  voltar ao 2D em pixel art; as regras são as mesmas e a escolha fica guardada. Aparelhos sem suporte abrem direto em 2D.

## Personagens e itens

A escolha muda o personagem e o item que ele coleta; o jogo é o mesmo para todos.

| Personagem | Item |
|---|---|
| Dedé | sanfona |
| Tatá | tênis |
| Rafinha (vai de carrinho) | rosto do Ray Conniff |
| Pitu e Amora (passeia com a cachorra) | cabeça da Hello Kitty |
| Pitcha | novelo de lã |
| Gê | ás de espadas |
| Caco | bola de futebol |
| Gianluca (vai de bicicleta) | sushi |
| Lívia (dança em vez de andar) | sapatilha de balé |
| Zanca | mini capacete |
| Gian | martelo |
| Gio | caneca de cerveja |

## Rodar localmente

Qualquer servidor HTTP estático serve (o jogo carrega imagens, então abrir o `index.html` direto do disco não funciona):

```bash
python3 -m http.server 8000   # abra http://localhost:8000
```

Requisitos: um navegador moderno com Web Audio API (Chrome, Firefox, Safari ou Edge). Se algo não atualizar,
faça recarga forçada (`Ctrl+F5` / `Cmd+Shift+R`).

## Estrutura

```
sumanzada-adventure/
├── index.html               # Ponto de entrada
├── game.js                  # Configuração do Phaser (480×270)
├── Characters.js            # Lista única dos personagens (nome, item) e nomes das texturas
├── Collectibles.js          # Catálogo dos itens coletáveis e layout deles na fase
├── HighScore.js             # Recorde em localStorage (com proteção contra falha do armazenamento)
├── ui.js                    # Helper de texto e crédito compartilhados pelas cenas
├── view3d.js                # Escolha do visual 2D/3D e carga do 3D sob demanda
├── world3d/
│   ├── World3D.js           # Desenha o mundo em 3D atrás do Phaser, copiando o estado do jogo
│   ├── models.js            # Escolhe o modelo 3D de cada objeto; itens ainda sem modelo próprio
│   ├── items.js             # Os itens esculpidos por código (e os que ficam como moeda)
│   ├── bottle.js            # A garrafa de água, objetivo da fase
│   ├── sculpt.js            # Ferramentas para esculpir modelos low-poly
│   ├── Interface3D.js       # Textos, cards e botões nítidos do visual 3D, acima do Phaser
│   ├── fountain.js          # Fonte dançante do lago da praça
│   └── scenery.js           # Cenário low-poly de Águas de Lindóia, por código
├── scenes/
│   ├── BootScene.js             # Carrega imagens e cria as animações
│   ├── TitleScene.js            # Tela inicial, botões de música e de visual
│   ├── CharacterSelectScene.js  # Escolha do personagem
│   ├── GameScene.js             # Loop principal: física, capivaras, itens, pontuação e sons
│   ├── HUDScene.js              # Pontos, vidas, tempo, combo e contador de itens
│   ├── ResultScene.js           # Base das telas de fim de partida
│   ├── WinScene.js              # Vitória
│   └── GameOverScene.js         # Fim de jogo
├── audio/
│   ├── AudioUnlock.js       # Desbloqueio do WebAudio no celular
│   ├── MusicManager.js      # Instrumentos sintetizados (WebAudio puro, sem arquivos de áudio)
│   └── GameTheme.js         # Tardes em Lindóia, transcrita da partitura e arranjada
├── assets/                  # Imagens (PNG): personagens, capivara, cenário, itens
├── vendor/                  # Phaser 3.60.0 e Three.js 0.185.0 copiados para o repositório (sem CDN)
├── tests/                   # Teste de navegador (só desenvolvimento)
├── tools/                   # Ferramenta que prepara os PNGs de um personagem novo
└── .github/                 # CI: roda o teste a cada push
```

## Adicionar um personagem

1. **Imagens:** `assets/<chave>_idle.png` e `assets/<chave>_walk1.png` … `walk4.png`, todas com a mesma altura
   (302 px) e fundo transparente. Se vierem de uma folha gerada por IA, use `tools/sheet_to_sprites.py`
   (ver o `CLAUDE.md`): ele alinha o corpo e iguala o tamanho entre os frames.
2. **Item:** `assets/item_<nome>.png` com 96 px de largura e um tipo novo em `COLLECTIBLE_TYPES`
   (`Collectibles.js`). No 3D ele usa a própria imagem com espessura até ganhar um modelo em `world3d/items.js`.
3. **Lista:** uma linha em `Characters.js` com a chave, o nome do card e o item.
4. Rode o teste. Cards, animações e tela de seleção se ajustam sozinhos.

## Teste

O teste fica em `tests/` e é só de desenvolvimento: o jogo em si continua sem build e sem npm. Ele abre o jogo no
Chromium, percorre todos os personagens, coleta, vitória, game over, visual 3D e música, e falha em qualquer erro ou arquivo faltando.

```bash
cd tests && npm install && npx playwright install chromium
npm test
```

Roda automaticamente no GitHub Actions a cada push e pull request.

## Licença

[MIT](LICENSE), apenas para o código. As imagens em `assets/` retratam pessoas e **não** são licenciadas para reuso.

## Créditos

- Engine: [Phaser 3](https://phaser.io/) v3.60.0 (licença MIT, copiado em `vendor/`)
- Visual 3D: [Three.js](https://threejs.org/) v0.185.0 (licença MIT) e fonte [Fredoka](https://github.com/hafontia/Fredoka-One) (SIL OFL 1.1), copiados em `vendor/`
- Música: *Tardes em Lindóia* (Zequinha de Abreu, 1880–1935), a partir da [partitura do Instituto Musica Brasilis](https://musicabrasilis.org.br), tocada por código com a Web Audio API
- Acessos: o jogo publicado conta visitas de forma anônima com o [Cloudflare Web Analytics](https://www.cloudflare.com/web-analytics/) (script opcional no fim do `index.html`)
- Desenvolvido por Andre Suman, [@andresuman](https://github.com/andresuman)
