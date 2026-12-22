# CLAUDE.md — Sumanzada Adventure

Referência rápida para sessões futuras. Projeto pessoal e pequeno: **não adicionar infraestrutura além do necessário**
(sem build, sem lint, sem testes que verificam documentos ou arquivos).

## Visão geral

Jogo de plataforma em **Phaser 3.60** (HTML/JS puro, sem build), com visual 3D (padrão) ou 2D. O jogador escolhe um personagem, corre por
Águas de Lindóia, desvia de capivaras, junta os itens do personagem e chega à garrafa de água em 60 s.
Uma única fase. Deploy: GitHub Pages (`https://andresuman.github.io/sumanzada-adventure/`).

## Convenções

- Código (variáveis, funções, classes) em **inglês**; comentários, commits e textos do jogo em **PT-BR**.
- Comentários explicam o **porquê**, não o quê.
- Sem módulos (exceção: `world3d/`, ver Visual 3D): os scripts compartilham o escopo global e são carregados em ordem no `index.html`. Arquivo JS novo
  precisa entrar lá. Sem `?v=` nos scripts (o GitHub Pages revalida em ~10 min; para forçar, Ctrl+F5).
- Único script externo: o **Cloudflare Web Analytics** no fim do `index.html` (conta acessos; se falhar, o jogo segue). O teste o
  intercepta em `tests/lib/browser.js`. O mesmo script (hostname `andresuman.github.io`) serve para qualquer projeto no Pages.
- O Phaser vem de `vendor/` (sem CDN). Para atualizar: `npm pack phaser@<versão>`, copiar `dist/phaser.min.js` e
  trocar o nome no `index.html`.
- As imagens dos personagens retratam pessoas e não são licenciadas para reuso (ver README).

## Estrutura

`game.js` (config 480×270, física arcade `gravity.y = 700`, FIT + CENTER_BOTH; expõe `window.__game` para o teste —
não remover) · `Characters.js` (fonte única dos personagens) · `Collectibles.js` (itens e layout) · `HighScore.js`
(recorde em localStorage, com fallback em memória) · `ui.js` (helper de texto e crédito) · `audio/` (WebAudio puro) ·
`scenes/` (Boot, Title, CharacterSelect, Game, HUD, Result + Win/GameOver) · `assets/` (PNGs) · `tests/` ·
`tools/sheet_to_sprites.py`.

## Visual 3D (`view3d.js` e `world3d/`)

O jogador escolhe **VISUAL: 2D / 3D** na tela inicial (padrão **3D**, guardado em `localStorage`). O 3D é "2.5D": cenário e itens em
Three.js, com personagens e capivaras nos mesmos sprites.

- **O Phaser continua dono do jogo** (física, regras, HUD, toque). `World3D.js` só desenha o mundo em um canvas atrás do canvas
  transparente do Phaser, copiando a cada quadro posição, escala, quadro e alpha dos objetos da `GameScene`. Regra nova ou
  personagem novo vale nos dois visuais. Objeto **novo** no mundo precisa de uma linha em `World3D.attachGame()`.
- **Todas as telas têm versão 3D:** `View3D.attachMenu(cena, {...})` troca o fundo 2D pela cidade (inicial e escolha passeiam pela
  fase; vitória e game over usam `getStage()`, com ponto fixo e figurantes). Tela nova precisa dessa chamada.
- 1 unidade = 1 px do jogo, y = 0 é o topo do chão, z = 0 é o plano da ação. A projeção deslocada faz z = 0 cair exatamente nos
  480×270: **não inclinar nem girar a câmera**, senão textos, HUD e colisões deixam de bater com a imagem.
- `scenery.js`: cenário por código nas mesmas posições (x) da pintura 2D. Peças paradas entram pelo `Builder`, que funde tudo
  em poucas malhas. Nada na frente de z = 0, para não esconder capivara ou item.
- `fountain.js`: fonte dançante do lago da praça. Cada figura da dança é uma função em `FIGURES`; só paisagem, sempre atrás da ação.
- Estilo do cenário: formas simples e cores chapadas. **Sem textos ou detalhes miúdos** que destoem (única exceção: o nome na fachada do Balneário);
  pontos da cidade são referência reconhecível, não protagonistas.
- **Modelos:** `models.js` troca a imagem por um modelo 3D conforme a chave da textura. Itens são esculpidos em `items.js` (um por
  `item_*`, com a frente em +z; o balanço nunca mostra as costas), com as ferramentas de `sculpt.js`
  (`Sculpt` junta peças coloridas, `loft` faz corpos contínuos). **Item novo sem modelo** usa a própria imagem com espessura até ser
  esculpido. Rosto de gente não se esculpe (perde a semelhança): fica como o desenho com espessura de moeda (`COIN_ITEMS`). A garrafa (`bottle.js`) é transparente, com rótulo próprio escrito "Lindóia". **Capivaras e personagens são sempre desenho**, de
  propósito: contracenam o tempo todo, e é o desenho que os torna reconhecíveis (uma capivara modelada foi tentada e descartada).
- **Interface:** `Interface3D.js` redesenha textos, cards, corações e botões na resolução do aparelho, com a fonte Fredoka, em um
  canvas acima; o do Phaser fica com opacidade 0, mas ainda recebe toque. Texto novo aparece sozinho. `Graphics` do Phaser não
  é copiado: a cena precisa dar a versão 3D em `objeto.draw3D = (ctx) => {...}`.
- O Three.js não é baixado por quem escolhe 2D (`import()`). Sem WebGL2, com falha de download ou com contexto perdido, segue em 2D.

## Fluxo de cenas

```
BootScene → TitleScene → CharacterSelectScene → GameScene + HUDScene (paralela)
                                                     ↓
                                        WinScene  ou  GameOverScene
                                                     ↓
                               CharacterSelectScene (JOGAR NOVAMENTE; último personagem pré-selecionado)
```

- A última escolha fica em `this.registry.get('character')`.
- Enter na seleção e qualquer tecla nas telas de fim **ignoram `event.repeat`**: tecla segurada não pode pular a
  escolha de personagem.
- `HUDScene` escuta eventos da `GameScene` (`scoreChanged`, `livesChanged`, `timeChanged`, `comboChanged`,
  `collectedChanged`). O emissor sobrevive ao reinício: **todo `on` no HUD tem `off` no shutdown**.

## Personagens e itens

- `CHARACTERS` (`Characters.js`): `key`, `name`, `collectible`. `BootScene`, `GameScene` e a seleção leem
  daí. As chaves dos arquivos são antigas e não foram renomeadas: `andre`=Dedé, `thais`=Tatá, `rafinha`,
  `marcela`=Pitu e Amora (ela passeia com a cachorra no sprite; hitbox mais larga), `marilia`=Pitcha, `solange`=Gê, `texaco`=Caco, `gianluca`=Gianluca (bicicleta: o "andar" é a pedalada), `livia`=Lívia (bailarina: o "andar" é a dança), `zancan`=Zanca, `giancarlo`=Gian, `giovanni`=Gio.
- `COLLECTIBLE_TYPES` (`Collectibles.js`): um tipo por item (`texture`, `value`, `groupBonus`, `color`, `sfx` e `draw`
  **ou** `image`). `coin` é o item padrão (fallback). `COLLECTIBLE_LAYOUT` é igual para todos.
- **Personagem novo:** PNGs `assets/<chave>_idle.png` + `<chave>_walk1..4.png` (altura 302 px, fundo transparente,
  mesmo canvas entre frames, porque a hitbox é proporcional ao idle) + item em `COLLECTIBLE_TYPES` + uma linha em
  `CHARACTERS`. Cards (grade em 2 linhas; ↑/↓ trocam de linha), animações e teste se ajustam sozinhos.

## Constantes e pontuação (topo de `GameScene.js`)

Chão `GROUND_Y=248`, `PLAYER_SPEED=140`, `JUMP_VY=-440`, `LIVES_START=5` (também usado em `HUDScene.js`),
`TIME_START=60`, `WORLD_WIDTH=2972` (largura do `background2.png`), `STOMP_TOLERANCE=14`. Spawn de capivaras: intervalo
de 3500 ms → 1500 ms e velocidade até +80% ao longo da fase.

- Passagem limpa (capivara cruza o jogador no ar): `+100 × combo`, depois `combo++`.
- Pisar na capivara: devolve os pontos do combo atual (`comboPoints`) e zera o combo.
- Encosto lateral: perde 1 vida e zera o combo (pontos já ganhos ficam).
- Item: `+value`; grupo completo: `+groupBonus`. Não passa pelo combo.

## Colisão jogador × capivara

`onContact` **precisa** do guard `if (this.dead || this.invincible) return;` (senão `triggerGameOver()` roda várias
vezes). Pisou = pés acima do topo da capivara + `STOMP_TOLERANCE` com velocidade vertical > 0. Hitbox da capivara
reduzida de propósito; ao mudar escala, recalcular e testar com `debug: true`.

## Áudio

Dois `AudioContext` **nunca misturados**: `window.SFX_AUDIO_CONTEXT` (`AudioUnlock.js`; SFX da `GameScene` via
`this._sfx(fn)` e `_tone(ac, opts)`) e `MusicManager._ac` (música). Nos SFX, o volume cai com
`exponentialRampToValueAtTime` até `0.001` (nunca 0: gera clique).

- **Música:** "Tardes em Lindóia" (Zequinha de Abreu, domínio público), em `audio/GameTheme.js`: introdução + partes A e B, a 152 BPM.
  Melodia e baixo vêm da partitura original (**não alterar de ouvido**); bateria, cavaquinho e cordas estão em `addBand`. A notação está
  no topo do arquivo; compasso que não soma 6 colcheias dá erro ao carregar. Em Fá maior, o tom dos SFX.
- `window.GameMusic` (`play`, `toggle`, `on`): **ligada por padrão**, com a escolha em `localStorage 'sumanzada-music'`.
- O navegador só libera som depois de um gesto: a música é agendada na tela inicial com o relógio parado e começa no primeiro toque
  (`_wake`). Fora da tela ela pausa. As notas são agendadas só 1,5 s à frente, para não pesar no celular.
- É o mesmo motor e o mesmo arranjo da fase 2 do `marie-adventure`. São cópias: mudança em um precisa ser levada para o outro à mão.

## Armadilhas já corrigidas (não reverter)

1. Ouvintes do HUD acumulavam a cada reinício → saem no shutdown.
2. `localStorage` pode lançar (Safari privado): `HighScore` usa `try/catch` e memória; valor corrompido vira 0.
3. A altura da garrafa vem de `displayHeight` (não um número fixo).
4. Não duplicar a lista de personagens: só `Characters.js`.
5. `MusicManager`: `_sources` é filtrado em `_schedule()` (vazamento). Ao somar osciladores de mesma altura, um deve ser bem mais
   fraco: com forças iguais eles se anulam e a nota longa treme.

## Testes

```bash
cd tests && npm install && npx playwright install chromium
npm test        # abre o jogo no Chromium: todos os personagens, coleta, vitória, game over, música e visual 3D (~1 min)
```

Falha em qualquer erro de página, `console.error` ou arquivo 404 (o que mais quebra ao subir uma imagem ou trocar um
nome). O GitHub Actions roda isso a cada push e PR. O som em si e os botões de toque são conferidos à mão.

## Ferramenta de sprites (opcional)

`tools/sheet_to_sprites.py` (Pillow + numpy) converte uma folha de frames gerada por IA nos PNGs de um personagem:
remove o fundo, usa escala única e alinha o centro de massa para o personagem não balançar ao andar.
`--normalize-parts` iguala cabeça e pernas entre frames (referências detectadas pela roupa da Pitcha; para outro
personagem use `--landmarks arquivo.json` com `eye_y`, `neck_y`, `hem_y`). Poses de larguras diferentes na folha:
`--col-bounds x1,x2,…` (cortes no meio dos vãos de fundo). Roupa com texto/números brancos (camisa "GO BILLS", "8"): use `--no-clean-gaps`, senão o script apaga as letras como se
fossem vão de fundo. `--no-median` em folhas pequenas (traço de 1–2 px), onde o filtro de mediana quebra o contorno. `--key-bg 40` tira também o fundo dentro de vãos fechados (raios de roda). Vãos fechados entre braço e corpo que
sobrarem em cinza devem ser limpos à mão (acontece em poses com o braço colado ao corpo).

```bash
python3 tools/sheet_to_sprites.py folha.jpg --name marilia --cols 2 --rows 2 --idle-from 3 --out assets --preview /tmp/preview.png
```

## Rodar localmente

```bash
python3 -m http.server 8000   # http://localhost:8000
```
