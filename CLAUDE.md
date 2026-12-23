# Sumanzada Adventure: guia para o Claude Code

Jogo da família em Phaser, com visual 3D em Three.js, publicado no GitHub Pages a partir da `main`. Projeto pessoal e pequeno: nada de
infraestrutura além do necessário. Como jogar, rodar e testar está no `README.md`.

**Este arquivo guarda só decisões e armadilhas que o código não mostra.** Não repetir aqui valores, quantidades nem listas de arquivos ou
personagens: ficam velhos. O mesmo vale para os outros documentos.

## Convenções

- Código em inglês; comentários, commits e textos do jogo em português. Comentários explicam o **porquê**.
- Os scripts são clássicos e dividem o escopo global: a ordem no `index.html` importa. Só `world3d/` usa módulos, carregados por
  `view3d.js` quando o 3D está ligado.
- As bibliotecas ficam em `vendor/`, sem CDN.

## Arquitetura

- O **Phaser é dono do jogo** (física, regras, toque, sons). O 3D só desenha, copiando o estado a cada quadro. Regra ou personagem novo
  vale nos dois visuais; objeto novo no mundo precisa entrar em `World3D.attachGame()`, e tela nova precisa chamar `View3D.attachMenu()`.
- Sem 3D no aparelho, sem download ou com contexto perdido, o jogo segue em 2D. Esse caminho não pode quebrar.
- `Characters.js` é a única lista de personagens. As chaves são nomes antigos de arquivo e não precisam bater com o nome do card.
- O `marie-adventure` divide o motor 3D, o cenário e a música (a versão da fase 2 de lá). São **cópias independentes**: mudança em um só
  vai para o outro se o usuário pedir, e à mão.

## Regras que parecem erro, mas não são

- `onContact()` precisa do guard de `dead` e `invincible`: o Phaser ainda dispara colisões depois do fim da partida.
- O emissor de eventos da `GameScene` sobrevive ao reinício: todo `on` no HUD precisa de `off` no shutdown.
- Tecla segurada (`event.repeat`) é ignorada nas telas de escolha e de fim, para ninguém pular a escolha de personagem.
- As áreas de colisão são menores que os desenhos, de propósito. Ao mudar escala, conferir com `debug: true`.
- O `localStorage` pode falhar (Safari privado): sempre com reserva em memória.

## Visual

- **Não inclinar nem girar a câmera 3D**: a projeção faz o plano da ação cair exatamente sobre a tela do Phaser, e é isso que mantém
  textos e colisões alinhados.
- Cenário por código, nas posições da pintura 2D: formas simples, cores chapadas, sem detalhes miúdos. Texto, só no letreiro da praça e na
  fachada do Balneário. Pontos da cidade são referência reconhecível, não protagonistas.
- Personagens e capivaras são sempre desenho: é o que os torna reconhecíveis. Uma capivara modelada foi tentada e descartada.
- Itens são modelos 3D; item sem modelo usa a própria imagem com espessura. Rosto de gente não se modela, porque perde a semelhança.
- Marcas reais aparecem sem logotipo.
- `Interface3D` redesenha os textos sozinho, mas não copia `Graphics`: a cena dá a versão 3D em `objeto.draw3D`.

## Desempenho

O alvo é o celular, e aqui não há um para testar: antes de publicar algo que roda o tempo todo, medir o custo de processador.

- A música é **arquivo gravado**: tocada nota por nota no aparelho, gastava quase tanto processador quanto a parte principal do jogo.
- **30 quadros por segundo é normal**: o iPhone em pouca energia limita o navegador a isso ou menos. O jogo precisa andar na velocidade certa e
  nítido assim mesmo; por isso `game.js` troca o `smoothDelta` do Phaser, que causaria câmera lenta.
- Nada do que se vê pode depender do número de quadros: a câmera se aproxima por tempo, e o 3D desenha entre dois passos da física.
- Com o 3D ligado, o Phaser não desenha o canvas escondido, e os textos só são redesenhados quando mudam (`Interface3D._summary`).
- Queixa de lentidão: antes de mexer em qualquer coisa, pedir um print com `?fps` no endereço, em 3D e em 2D, com e sem o modo de pouca
  energia. Número igual em 3D e 2D quer dizer que o cenário não é o problema.

## Som

- Efeitos e música usam WebAudio. **Nada de elemento de áudio** (`new Audio()`): o iPhone o trata como aplicativo de música e ele toca
  mesmo com a chave de silencioso ligada. `navigator.audioSession` não resolveu.
- O navegador só libera som depois de um gesto. Até lá o relógio do áudio fica parado, e a música espera no começo.
- A música já é gravada no nível de fundo.
- A partitura e o arranjo de "Tardes em Lindóia" ficam no `marie-adventure`, em `tools/music/`; aqui só entra o arquivo gravado.
- Nos efeitos, a queda de volume com rampa exponencial vai até 0.001, nunca 0.

## Folhas de personagem

`tools/sheet_to_sprites.py` transforma uma folha de poses em sprites alinhados (`--help` explica as opções). Os quadros precisam ter o
mesmo tamanho e a altura dos outros personagens. Conferir sempre a prévia: roupa clara ou com letras costuma ser apagada junto com o
fundo, e sobra fundo entre o braço e o corpo.
