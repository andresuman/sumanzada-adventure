// Abre o jogo no Chromium (Playwright) coletando qualquer erro de página, console ou rede.
const { startServer } = require('./server');

// init: função executada na página antes do jogo carregar; block: padrão de URL cujo download deve falhar
async function openGame({ init, block } = {}) {
    const { chromium } = require('playwright');
    const server = await startServer();
    const browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
    const errors = [];
    page.on('pageerror', e => errors.push(`erro de página: ${e.message}`));
    // Avisos de GPU do Chromium sem placa de vídeo não são problema do jogo
    page.on('console', m => { if (m.type() === 'error' && !/GPU|WebGL/i.test(m.text())) errors.push(`console.error: ${m.text()}`); });
    page.on('response', r => { if (r.status() >= 400) errors.push(`HTTP ${r.status()}: ${r.url()}`); });
    page.on('requestfailed', r => errors.push(`requisição falhou: ${r.url()}`));

    // O script de analytics (Cloudflare) não pode depender da internet nem contar acessos de teste
    await page.route('**://*.cloudflareinsights.com/**', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
    if (init) await page.addInitScript(init);
    if (block) await page.route(block, r => r.abort());
    await page.goto(server.url);
    // Espera o jogo iniciar a primeira cena
    await page.waitForFunction(() => window.__game && window.__game.scene.isActive('TitleScene'), null, { timeout: 15000 });

    // Espera a tela de seleção terminar de montar: isActive fica verdadeiro antes do create(), e só depois
    // dos cards existirem os atalhos de teclado estão ligados
    const waitSelectReady = () => page.waitForFunction(() => {
        const s = window.__game.scene.getScene('CharacterSelectScene');
        return window.__game.scene.isActive('CharacterSelectScene') && s._cards && s._cards.length > 0;
    }, null, { timeout: 10000 });

    return {
        page, errors, server,
        // Cenas ativas no momento
        scenes: () => page.evaluate(() => window.__game.scene.getScenes(true).map(s => s.scene.key)),
        waitScene: (key, timeout = 10000) => page.waitForFunction(k => window.__game.scene.isActive(k), key, { timeout }),
        waitSelectReady,
        // Título → seleção → jogo com o personagem pré-selecionado (o primeiro)
        async startGame() {
            await page.keyboard.press('Space');
            await waitSelectReady();
            await page.keyboard.press('Enter');
            await page.waitForFunction(() => window.__game.scene.isActive('GameScene') && window.__game.scene.isActive('HUDScene'), null, { timeout: 10000 });
        },
        game: (fn, arg) => page.evaluate(fn, arg),
        async close() { await browser.close(); await server.close(); },
    };
}

module.exports = { openGame };
