// Catálogo de itens coletáveis e layout deles na fase.
//
// Para o personagem coletar outra coisa, basta:
//   1. adicionar um tipo em COLLECTIBLE_TYPES (desenhado por código via `draw`,
//      ou uma imagem via `image`);
//   2. apontar para ele em `collectible` na entrada do personagem em CHARACTERS (Characters.js).
// `label` é o nome do item nos documentos (o teste de docs confere que o README o cita).
// O layout (onde ficam os grupos) é o mesmo para todos os personagens.
// O tipo `coin` não pertence a nenhum personagem hoje: serve de item padrão (fallback).

const COLLECTIBLE_TYPES = {
    coin: {
        texture: 'item_coin',   // chave da textura no Phaser
        label:   'moeda',
        size:    16,            // lado (px) da textura gerada por `draw`
        scale:   1,             // escala do sprite no cenário
        value:   50,            // pontos por item
        groupBonus: 100,        // bônus ao pegar todos os itens de um grupo
        color:   '#ffdd00',     // cor do texto flutuante (+50)
        spin:    true,          // efeito de giro (achata e abre a largura)
        // Arpejo curto; cada nota é [frequência Hz, atraso em s]
        sfx: { wave: 'square', gain: 0.13, notes: [[988, 0], [1319, 0.07]] },
        // Desenha a textura sem precisar de PNG. Para usar imagem no lugar,
        // troque `draw` por `image: 'assets/arquivo.png'` (BootScene carrega sob a chave `texture`).
        draw(g, s) {
            const c = s / 2;
            g.fillStyle(0x8a5a00, 1); g.fillCircle(c, c, c);                  // contorno
            g.fillStyle(0xffc933, 1); g.fillCircle(c, c, c - 1.5);            // corpo
            g.fillStyle(0xffe680, 1); g.fillCircle(c - 1.5, c - 1.5, c - 4);  // brilho
            g.fillStyle(0xe0a000, 1); g.fillRect(c - 1, c - 4, 2, 8);         // detalhe central
        },
    },
    accordion: {
        texture: 'item_accordion', // chave da textura no Phaser
        label:   'sanfona',
        image:   'assets/item_accordion.png', // PNG carregado em BootScene
        scale:   0.25,             // 96px -> 24px no jogo (perto do tamanho da moeda)
        value:   50,               // pontos por item
        groupBonus: 100,           // bônus ao pegar todos os itens de um grupo
        color:   '#ff5555',        // cor do texto flutuante (+50) e do contador no HUD
        spin:    false,            // sanfona não gira como a moeda
        // Arpejo curto; cada nota é [frequência Hz, atraso em s]
        sfx: { wave: 'square', gain: 0.13, notes: [[988, 0], [1319, 0.07]] },
    },
    shoe: {
        texture: 'item_shoe',      // chave da textura no Phaser
        label:   'tênis',
        image:   'assets/item_shoe.png', // PNG carregado em BootScene
        scale:   0.25,             // 96px -> 24px no jogo (perto do tamanho da moeda)
        value:   50,               // pontos por item
        groupBonus: 100,           // bônus ao pegar todos os itens de um grupo
        color:   '#aaff00',        // verde volt — cor do texto flutuante e do contador no HUD
        spin:    false,            // tênis não gira como a moeda
        // Arpejo curto; cada nota é [frequência Hz, atraso em s]
        sfx: { wave: 'square', gain: 0.13, notes: [[988, 0], [1319, 0.07]] },
    },
    kitty: {
        texture: 'item_kitty',     // chave da textura no Phaser
        label:   'cabeça da Hello Kitty',
        image:   'assets/item_kitty.png', // PNG carregado em BootScene
        scale:   0.25,             // 96px -> 24px no jogo (perto do tamanho da moeda)
        value:   50,               // pontos por item
        groupBonus: 100,           // bônus ao pegar todos os itens de um grupo
        color:   '#ff77aa',        // rosa — cor do texto flutuante e do contador no HUD
        spin:    false,            // cabeça não gira como a moeda
        // Arpejo curto; cada nota é [frequência Hz, atraso em s]
        sfx: { wave: 'square', gain: 0.13, notes: [[988, 0], [1319, 0.07]] },
    },
    yarn: {
        texture: 'item_yarn',      // chave da textura no Phaser
        label:   'novelo de lã',
        image:   'assets/item_yarn.png', // PNG carregado em BootScene
        scale:   0.25,             // 96px -> 24px no jogo (perto do tamanho da moeda)
        value:   50,               // pontos por item
        groupBonus: 100,           // bônus ao pegar todos os itens de um grupo
        color:   '#ff4fa8',        // rosa do novelo — cor do texto flutuante e do contador no HUD
        spin:    false,            // novelo não gira como a moeda
        // Arpejo curto; cada nota é [frequência Hz, atraso em s]
        sfx: { wave: 'square', gain: 0.13, notes: [[988, 0], [1319, 0.07]] },
    },
    conniff: {
        texture: 'item_rayconniff', // chave da textura no Phaser
        label:   'rosto do Ray Conniff',
        image:   'assets/item_rayconniff.png', // PNG carregado em BootScene
        scale:   0.25,             // 96px -> 24px no jogo (perto do tamanho da moeda)
        value:   50,               // pontos por item
        groupBonus: 100,           // bônus ao pegar todos os itens de um grupo
        color:   '#66aaff',        // azul — cor do texto flutuante e do contador no HUD
        spin:    false,            // rosto não gira como a moeda
        // Arpejo curto; cada nota é [frequência Hz, atraso em s]
        sfx: { wave: 'square', gain: 0.13, notes: [[988, 0], [1319, 0.07]] },
    },
    spade: {
        texture: 'item_spade',     // chave da textura no Phaser
        label:   'ás de espadas',
        image:   'assets/item_spade.png', // PNG carregado em BootScene
        scale:   0.25,             // 96px -> 24px de largura no jogo (a carta é mais alta que os outros itens)
        value:   50,               // pontos por item
        groupBonus: 100,           // bônus ao pegar todos os itens de um grupo
        color:   '#dddddd',        // cinza claro — cor do texto flutuante e do contador no HUD
        spin:    false,            // carta não gira como a moeda
        // Arpejo curto; cada nota é [frequência Hz, atraso em s]
        sfx: { wave: 'square', gain: 0.13, notes: [[988, 0], [1319, 0.07]] },
    },
    ball: {
        texture: 'item_soccerball', // chave da textura no Phaser
        label:   'bola de futebol',
        image:   'assets/item_soccerball.png', // PNG carregado em BootScene
        scale:   0.25,             // 96px -> 24px no jogo (perto do tamanho da moeda)
        value:   50,               // pontos por item
        groupBonus: 100,           // bônus ao pegar todos os itens de um grupo
        color:   '#66dd55',        // verde-grama — preto e branco não leem bem no texto flutuante e no HUD
        spin:    false,            // bola não gira como a moeda
        // Arpejo curto; cada nota é [frequência Hz, atraso em s]
        sfx: { wave: 'square', gain: 0.13, notes: [[988, 0], [1319, 0.07]] },
    },
    sushi: {
        texture: 'item_sushi',     // chave da textura no Phaser
        label:   'sushi',
        image:   'assets/item_sushi.png', // PNG carregado em BootScene
        scale:   0.25,             // 96px -> 24px de largura no jogo (o sushi é mais baixo que os outros itens)
        value:   50,               // pontos por item
        groupBonus: 100,           // bônus ao pegar todos os itens de um grupo
        color:   '#ff8a5c',        // salmão — cor do texto flutuante e do contador no HUD
        spin:    false,            // sushi não gira como a moeda
        // Arpejo curto; cada nota é [frequência Hz, atraso em s]
        sfx: { wave: 'square', gain: 0.13, notes: [[988, 0], [1319, 0.07]] },
    },
    ballet: {
        texture: 'item_ballet',    // chave da textura no Phaser
        label:   'sapatilha de balé',
        image:   'assets/item_ballet.png', // PNG carregado em BootScene
        scale:   0.25,             // 96px -> 24px de largura no jogo (perto do tamanho da moeda)
        value:   50,               // pontos por item
        groupBonus: 100,           // bônus ao pegar todos os itens de um grupo
        color:   '#ff9ecb',        // rosa — cor do texto flutuante e do contador no HUD
        spin:    false,            // sapatilha não gira como a moeda
        // Arpejo curto; cada nota é [frequência Hz, atraso em s]
        sfx: { wave: 'square', gain: 0.13, notes: [[988, 0], [1319, 0.07]] },
    },
    helmet: {
        texture: 'item_helmet',    // chave da textura no Phaser
        label:   'mini capacete',
        image:   'assets/item_helmet.png', // PNG carregado em BootScene
        scale:   0.25,             // 96px -> 24px no jogo (perto do tamanho da moeda)
        value:   50,               // pontos por item
        groupBonus: 100,           // bônus ao pegar todos os itens de um grupo
        color:   '#ff4d5e',        // vermelho do capacete — cor do texto flutuante e do contador no HUD
        spin:    false,            // capacete não gira como a moeda
        // Arpejo curto; cada nota é [frequência Hz, atraso em s]
        sfx: { wave: 'square', gain: 0.13, notes: [[988, 0], [1319, 0.07]] },
    },
    hammer: {
        texture: 'item_hammer',    // chave da textura no Phaser
        label:   'martelo',
        size:    96,               // lado (px) da textura gerada por `draw`
        scale:   0.25,             // 96px -> 24px no jogo (perto do tamanho da moeda)
        value:   50,               // pontos por item
        groupBonus: 100,           // bônus ao pegar todos os itens de um grupo
        color:   '#f0b46a',        // madeira do cabo — cor do texto flutuante e do contador no HUD
        spin:    false,            // martelo não gira como a moeda
        // Arpejo curto; cada nota é [frequência Hz, atraso em s]
        sfx: { wave: 'square', gain: 0.13, notes: [[988, 0], [1319, 0.07]] },
        // Contorno escuro primeiro, cores por cima. Na diagonal: batente à esquerda, unha à direita, cabo para baixo
        draw(g) {
            const poly = (color, pts) => { g.fillStyle(color, 1); g.fillPoints(pts.map(([x, y]) => ({ x, y })), true); };
            poly(0x2a1c14, [[33, 38], [47, 26], [93, 80], [77, 94]]);            // cabo
            poly(0xd9954c, [[38, 38], [47, 31], [87, 80], [78, 88]]);
            poly(0xf0b46a, [[41, 36], [47, 31], [87, 80], [82, 84]]);
            poly(0x1f242b, [[2, 47], [18, 31], [26, 36], [30, 14], [52, 4], [76, 9], [94, 30], [88, 36], [68, 27], [58, 28], [42, 46], [34, 45], [18, 63]]);
            poly(0x7d8792, [[8, 47], [18, 37], [29, 41], [34, 18], [52, 9], [73, 14], [88, 31], [68, 22], [56, 23], [41, 40], [32, 40], [18, 57]]);
            poly(0xb9c2cb, [[34, 18], [52, 9], [73, 14], [80, 21], [66, 17], [52, 16], [38, 25]]);      // brilho
        },
    },
    beer: {
        texture: 'item_beer',      // chave da textura no Phaser
        label:   'caneca de cerveja',
        size:    96,               // lado (px) da textura gerada por `draw`
        scale:   0.25,             // 96px -> 24px no jogo (perto do tamanho da moeda)
        value:   50,               // pontos por item
        groupBonus: 100,           // bônus ao pegar todos os itens de um grupo
        color:   '#ffc42e',        // dourado da cerveja — cor do texto flutuante e do contador no HUD
        spin:    false,            // caneca não gira como a moeda
        // Arpejo curto; cada nota é [frequência Hz, atraso em s]
        sfx: { wave: 'square', gain: 0.13, notes: [[988, 0], [1319, 0.07]] },
        // Contorno escuro primeiro, cores por cima
        draw(g) {
            const foam = [[20, 24, 11], [36, 18, 13], [53, 21, 12], [62, 28, 8]];
            g.lineStyle(16, 0x2a1c14, 1); g.strokeRoundedRect(58, 38, 26, 36, 11);      // alça
            g.lineStyle(8, 0xe4eef4, 1);  g.strokeRoundedRect(58, 38, 26, 36, 11);
            g.fillStyle(0x2a1c14, 1);
            foam.forEach(([x, y, r]) => g.fillCircle(x, y, r + 4));
            g.fillRoundedRect(8, 24, 60, 68, 8);
            g.fillStyle(0xe4eef4, 1); g.fillRoundedRect(12, 28, 52, 60, 5);             // vidro
            g.fillStyle(0xf5a81c, 1); g.fillRect(16, 32, 44, 49);                       // cerveja
            g.fillStyle(0xffd25e, 1); [20, 35, 50].forEach(x => g.fillRect(x, 40, 6, 36));
            g.fillStyle(0xffffff, 1);
            foam.forEach(([x, y, r]) => g.fillCircle(x, y, r));
            g.fillRect(12, 26, 54, 10); g.fillCircle(21, 39, 6);                        // espuma que escorre
        },
    },
};

// Grupos de itens ao longo da fase (x em px do mundo).
// shape: 'arc' (extremos baixos e centro mais alto) ou 'line' (altura fixa `h`).
// Alturas são medidas a partir do chão: o corpo do personagem em pé chega a ~68px e o
// pulo a ~138px, então itens acima de ~90px só são pegos pulando.
const COLLECTIBLE_LAYOUT = [
    { x:  420, shape: 'arc',  count: 5 },
    { x:  780, shape: 'line', count: 4, h: 115 },
    { x: 1140, shape: 'arc',  count: 5 },
    { x: 1500, shape: 'arc',  count: 6 },
    { x: 1860, shape: 'line', count: 5, h: 120 },
    { x: 2200, shape: 'arc',  count: 5 },
    { x: 2540, shape: 'arc',  count: 4 },
    { x: 2780, shape: 'line', count: 3, h: 110 },
];

// Converte um grupo do layout em posições {x, y} (y em coordenadas do mundo).
function collectibleLayoutPoints(group, groundY) {
    const SPACING = 26, BASE_H = 95, PEAK = 45;
    const n = group.count, mid = (n - 1) / 2, pts = [];
    for (let i = 0; i < n; i++) {
        const x = group.x + (i - mid) * SPACING;
        let h;
        if (group.shape === 'line') {
            h = group.h || 110;
        } else {
            const t = mid === 0 ? 0 : (i - mid) / mid;      // -1 .. 1
            h = BASE_H + PEAK * (1 - t * t);                // extremos baixos, centro alto
        }
        pts.push({ x, y: groundY - h });
    }
    return pts;
}
