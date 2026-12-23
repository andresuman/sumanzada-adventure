// Teste de fumaça no navegador: abre o jogo e percorre o fluxo principal.
// Falha em qualquer erro de página, console.error ou arquivo faltando (404) — o que mais quebra
// quando uma imagem ou um nome é trocado. Lê o estado pelo gancho window.__game (game.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const { openGame } = require('../lib/browser');

// Cada teste abre o seu próprio navegador para não herdar estado do anterior
// As regras são testadas em 2D (mais leve e sem depender de WebGL); os testes "visual 3D" cobrem o padrão, que é 3D
const IN_2D = { init: () => localStorage.setItem('sumanzada-view', '2d') };

async function withGame(fn, options = IN_2D) {
    const g = await openGame(options);
    try { await fn(g); } finally { await g.close(); }
}

test('percorre todos os personagens: sprite e item certos, andando, perdendo e voltando à escolha', () => withGame(async (g) => {
    const keys = await g.game(() => CHARACTERS.map(c => c.key));
    assert.ok(keys.length >= 3, 'não encontrei os personagens');
    await g.page.keyboard.press('Space');                       // título → escolha
    for (const [i, key] of keys.entries()) {
        await g.waitSelectReady();
        // Vai até o card i pelo estado (não por contagem de teclas): o último personagem vem pré-selecionado
        for (let n = 0; n < keys.length && await g.game(() => window.__game.scene.getScene('CharacterSelectScene')._selected) !== i; n++) {
            await g.page.keyboard.press('ArrowRight');
            await g.page.waitForTimeout(80);
        }
        await g.page.keyboard.press('Enter');
        await g.page.waitForFunction(() => window.__game.scene.isActive('GameScene') && window.__game.scene.isActive('HUDScene'), null, { timeout: 10000 });

        const info = await g.game(() => {
            const gs = window.__game.scene.getScene('GameScene');
            return { character: gs.character, item: gs._collectType.texture, expected: COLLECTIBLE_TYPES[characterById(gs.character).collectible].texture };
        });
        assert.equal(info.character, key);
        assert.equal(info.item, info.expected, 'o item ativo deve ser o do personagem');

        await g.page.keyboard.down('ArrowRight');               // anda e pula por um instante
        await g.page.keyboard.down('ArrowUp');
        await g.page.waitForTimeout(500);
        await g.page.keyboard.up('ArrowUp');
        await g.page.keyboard.up('ArrowRight');
        assert.ok(await g.game(() => window.__game.scene.getScene('GameScene').player.x) > 80, `${key} deveria ter andado`);

        await g.game(() => { const gs = window.__game.scene.getScene('GameScene'); gs.lives = 1; gs.loseLife(); });
        await g.waitScene('GameOverScene');
        await g.page.waitForTimeout(1500);                      // a tecla só vale depois de 1,2 s
        await g.page.keyboard.press('Space');                   // "jogar novamente" → escolha de personagem
    }
    await g.waitSelectReady();
    assert.deepEqual(g.errors, []);
}));

test('coleta: item sobreposto ao jogador soma pontos; no chão, itens altos não são pegos', () => withGame(async (g) => {
    await g.startGame();
    await g.game(() => {                                        // em pé, abaixo de um item alto: não coleta
        const gs = window.__game.scene.getScene('GameScene');
        gs.player.setPosition(gs.collectibles.getChildren()[0].x, GROUND_Y - 40); gs.player.setVelocity(0, 0);
    });
    await g.page.waitForTimeout(900);
    assert.equal(await g.game(() => window.__game.scene.getScene('GameScene').collected), 0, 'item alto demais foi coletado em pé');

    const before = await g.game(() => {                         // em cima do item: coleta
        const gs = window.__game.scene.getScene('GameScene');
        const item = gs.collectibles.getChildren()[0];
        gs.player.setPosition(item.x, item.y); gs.player.setVelocity(0, 0);
        return { score: gs.score, value: gs._collectType.value };
    });
    await g.page.waitForFunction(() => window.__game.scene.getScene('GameScene').collected >= 1, null, { timeout: 5000 });
    assert.equal(await g.game(() => window.__game.scene.getScene('GameScene').score), before.score + before.value);
    assert.deepEqual(g.errors, []);
}));

test('vitória: chegar à garrafa leva à vitória e o botão volta à escolha de personagem', () => withGame(async (g) => {
    await g.startGame();
    await g.game(() => { const gs = window.__game.scene.getScene('GameScene'); gs.player.setPosition(gs.bottle.x, gs.bottle.y); gs.player.setVelocity(0, 0); });
    await g.waitScene('WinScene');
    await g.game(() => window.__game.scene.getScene('WinScene').children.list
        .find(o => o.text && o.text.includes('JOGAR NOVAMENTE')).emit('pointerdown'));
    await g.waitSelectReady();
    assert.deepEqual(await g.scenes(), ['CharacterSelectScene']);
    assert.deepEqual(g.errors, []);
}));

test('game over: salva o recorde e Enter segurado não pula a escolha de personagem', () => withGame(async (g) => {
    await g.startGame();
    await g.game(() => { const gs = window.__game.scene.getScene('GameScene'); gs.score = 1234; gs.lives = 1; gs.loseLife(); });
    await g.waitScene('GameOverScene');
    assert.equal(await g.page.evaluate(() => localStorage.getItem('sumanzada-highscore')), '1234');
    await g.page.waitForTimeout(1500);
    await g.page.keyboard.down('Enter');                        // 1º toque leva à escolha
    await g.waitSelectReady();
    for (let i = 0; i < 4; i++) { await g.page.keyboard.down('Enter'); await g.page.waitForTimeout(40); }   // repetições
    await g.page.waitForTimeout(300);
    assert.deepEqual(await g.scenes(), ['CharacterSelectScene'], 'a repetição de tecla iniciou o jogo sem escolher');
    assert.deepEqual(g.errors, []);
}));

// ── Visual 3D (world3d/): só troca o desenho do mundo ─────────────────────────

test('ritmo: em aparelho limitado a 30 quadros por segundo o jogo não anda em câmera lenta', () => withGame(async (g) => {
    const frame = await g.game(() => {
        const loop = window.__game.loop;
        window.dispatchEvent(new Event('blur'));        // sem foco, o Phaser prenderia o tempo do quadro em 16,7 ms
        let delta;
        for (let i = 0; i < 40; i++) delta = loop.smoothDelta(1000 / 30);
        return delta;
    });
    assert.ok(Math.abs(frame - 1000 / 30) < 0.5, `cada quadro valeu ${frame} ms`);

    // A câmera precisa alcançar o jogador no mesmo tempo, com qualquer número de quadros
    await g.startGame();
    const travel = (fps) => g.game((n) => {
        const game = window.__game, gs = game.scene.getScene('GameScene'), cam = gs.cameras.main;
        game.loop.sleep();
        gs.player.setPosition(700, gs.player.y);
        cam.scrollX = 300;
        for (let i = 0; i < n / 5; i++) game.step(performance.now(), 1000 / n);
        return cam.scrollX - 300;
    }, fps);
    const [slow, fast] = [await travel(30), await travel(60)];
    assert.ok(fast > 50 && Math.abs(slow - fast) < 6, `em 0,2 s a câmera andou ${slow} px a 30 quadros e ${fast} px a 60`);
}));

test('música: ligada por padrão, começa no primeiro toque, e quem desliga é lembrado', () => withGame(async (g) => {
    await g.page.mouse.click(480, 200);
    await g.page.waitForFunction(() => (window.GameMusic.playing || '').endsWith('.mp3'), null, { timeout: 8000 });
    await g.page.mouse.click(...await g.game(() => {
        const zone = window.__game.scene.getScene('TitleScene').musicZone, r = window.__game.canvas.getBoundingClientRect();
        return [r.left + zone.x * r.width / 480, r.top + zone.y * r.height / 270];
    }));
    await g.page.waitForFunction(() => window.GameMusic.playing === null, null, { timeout: 2000 });
    await g.page.reload();
    await g.waitScene('TitleScene');
    assert.deepEqual(await g.game(() => [window.GameMusic.on, window.GameMusic.playing, performance.getEntriesByType('resource').filter(r => r.name.endsWith('.mp3')).length]), [false, null, 0], 'não toca nem baixa o arquivo');
    assert.deepEqual(g.errors.filter(e => !/requisição falhou.*mp3/.test(e)), []);       // recarregar cancela o download em andamento
}));

// Clique de verdade na página: os canvas do 3D não podem roubar o toque do jogo
const clickVisual = async (g) => {
    const at = await g.game(() => {
        const zone = window.__game.scene.getScene('TitleScene').viewZone, r = window.__game.canvas.getBoundingClientRect();
        return [r.left + zone.x * r.width / 480, r.top + zone.y * r.height / 270];
    });
    await g.page.mouse.click(...at);
    await g.page.waitForTimeout(120);
};

test('visual 3D: é o padrão, o botão troca na hora, vale em todas as telas e acompanha a partida', () => withGame(async (g) => {
    assert.equal(await g.game(() => window.__game.scene.getScene('TitleScene').viewTxt.text), 'VISUAL: 3D');
    // Interface nítida por cima, com o canvas do Phaser escondido mas ainda recebendo toque
    const interface3D = () => g.game(() => [View3D.world.ui.canvas.style.display, window.__game.canvas.style.opacity]);
    const host = () => g.game(() => (View3D.world.host && View3D.world.canvas.style.display === 'block' ? View3D.world.host.scene.key : null));
    await g.page.waitForFunction(() => View3D.world && View3D.world.frames > 1, null, { timeout: 15000 });
    assert.equal(await host(), 'TitleScene');
    assert.deepEqual(await interface3D(), ['block', '0']);
    await clickVisual(g);
    assert.equal(await host(), null);
    assert.deepEqual(await interface3D(), ['none', '']);
    assert.ok(await g.game(() => window.__game.scene.getScene('TitleScene').backdrop.visible), 'o fundo 2D deve voltar');
    await clickVisual(g);
    assert.equal(await host(), 'TitleScene');

    await g.page.keyboard.press('Space');
    await g.waitSelectReady();
    assert.equal(await host(), 'CharacterSelectScene');
    await g.page.keyboard.press('Enter');
    await g.page.waitForFunction(() => View3D.world.host && View3D.world.host.scene.key === 'GameScene', null, { timeout: 10000 });
    await g.game(() => window.__game.scene.getScene('GameScene').spawnCapybara(400));
    await g.page.keyboard.down('ArrowRight');
    await g.page.waitForTimeout(600);
    await g.page.keyboard.up('ArrowRight');
    const s = await g.game(() => new Promise(done => {
        const gs = window.__game.scene.getScene('GameScene');
        gs.events.once('render', () => {
            const mesh = View3D.world.panels.get(gs.player).mesh;
            // Projeta o painel do jogador: tem que cair no mesmo ponto da tela que o sprite do Phaser
            const p = mesh.position.clone().setZ(0).project(View3D.world.camera);
            done({
                projected: [(p.x + 1) * 240, (1 - p.y) * 135],
                expected: [gs.player.x - gs.cameras.main.scrollX, gs.player.y],
                panels: View3D.world.panels.size,
                objects: 2 + gs.capybaras.getLength() + gs.collectibles.getLength(),
                models: [gs.bottle, gs.capybaras.getChildren()[0], gs.collectibles.getChildren()[0], gs.player].map(o => !!View3D.world.panels.get(o).model),
                triangles: View3D.world.renderer.info.render.triangles,
                playerHidden: !gs.player.visible,
                backdropHidden: !gs.backdrop.visible,
            });
        });
    }));
    s.projected.forEach((v, i) => assert.ok(Math.abs(v - s.expected[i]) < 0.5, `painel em ${s.projected}, sprite em ${s.expected}`));
    assert.equal(s.panels, s.objects, 'cada objeto do jogo deve ter um painel');
    assert.deepEqual(s.models, [true, false, true, false], 'garrafa e item são modelos 3D; capivara e personagem seguem em imagem');
    assert.ok(s.triangles < 250000, `cena pesada demais para celular: ${s.triangles} triângulos`);
    assert.ok(s.playerHidden && s.backdropHidden, 'o desenho 2D deve ficar escondido');

    await g.game(() => { const gs = window.__game.scene.getScene('GameScene'); gs.lives = 1; gs.loseLife(); });
    await g.waitScene('GameOverScene');
    assert.equal(await host(), 'GameOverScene');
    assert.equal(await g.game(() => View3D.world.panels.size), 3, 'personagem e duas capivaras; nada pode sobrar da partida');
    assert.deepEqual(g.errors, []);
}, {}));

test('visual 3D: perder o contexto no meio da partida volta ao 2D', () => withGame(async (g) => {
    await g.page.waitForFunction(() => View3D.world, null, { timeout: 15000 });
    await g.startGame();
    await g.page.waitForFunction(() => View3D.world.frames > 2, null, { timeout: 15000 });
    await g.game(() => View3D.world.renderer.forceContextLoss());
    await g.page.waitForFunction(() => {
        const gs = window.__game.scene.getScene('GameScene');
        return gs.player.visible && gs.backdrop.visible && View3D.world.canvas.style.display === 'none';
    }, null, { timeout: 5000 });
    assert.ok(await g.game(() => window.__game.scene.isActive('GameScene')));
    assert.equal(await g.game(() => window.__game.canvas.style.opacity), '', 'a interface do Phaser deve voltar a aparecer');
}, {}));

test('visual 3D: se o Three.js não baixar, a partida segue em 2D', () => withGame(async (g) => {
    await g.startGame();
    await g.page.waitForTimeout(500);
    assert.ok(await g.game(() => {
        const gs = window.__game.scene.getScene('GameScene');
        return !View3D.world && gs.player.visible && gs.backdrop.visible;
    }));
    // O navegador registra o bloqueio duas vezes, e a mensagem do console não traz a URL
    assert.ok(g.errors.every(e => /three|ERR_FAILED/.test(e)), `só o download bloqueado pode falhar: ${g.errors}`);
}, { block: '**/three-*/**' }));

test('visual 2D: quem escolhe 2D não baixa o Three.js', () => withGame(async (g) => {
    await g.startGame();
    assert.equal(await g.game(() => View3D.world), null);
    assert.equal(await g.game(() => performance.getEntriesByType('resource').filter(r => /three-|world3d/.test(r.name)).length), 0);
    assert.deepEqual(g.errors, []);
}));
