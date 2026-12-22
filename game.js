const GAME_WIDTH  = 480;
const GAME_HEIGHT = 270;

const config = {
    type: Phaser.AUTO,
    // Transparente: no visual 3D o mundo é desenhado em um canvas atrás deste (world3d/World3D.js)
    transparent: true,
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        width: GAME_WIDTH,
        height: GAME_HEIGHT,
    },
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 700 },
            debug: false
        }
    },
    scene: [BootScene, TitleScene, CharacterSelectScene, GameScene, HUDScene, GameOverScene, WinScene]
};

// Exposto para os testes automáticos (tests/smoke) lerem o estado das cenas
window.__game = new Phaser.Game(config);
