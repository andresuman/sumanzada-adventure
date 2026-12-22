class GameOverScene extends ResultScene {
    constructor() { super({ key: 'GameOverScene' }); }

    getLook() {
        return {
            overlay: 0x001030,
            title: 'FIM DE JOGO', titleColor: '#ff4444',
            subtitle: 'Você não chegou à água desta vez...', subtitleColor: '#ff8844',
        };
    }

    // Parado à beira do lago, com as capivaras passando
    getStage() {
        const capy = { frames: ['capy_walk1', 'capy_walk2', 'capy_walk3'], fps: 6, scale: CAPY_SCALE, walk: -38 };
        return {
            x: 1700,
            actors: [
                { frames: [this._playerFrames().idle], scale: PLAYER_SCALE, screenX: 72, order: 2 },
                { ...capy, screenX: 330 }, { ...capy, screenX: 430 },
            ],
        };
    }
}
