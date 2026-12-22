class WinScene extends ResultScene {
    constructor() { super({ key: 'WinScene' }); }

    getLook() {
        return {
            overlay: 0x002210,
            title: 'VOCÊ VENCEU!', titleColor: '#aaff44',
            subtitle: 'Você chegou à água!', subtitleColor: '#ffe040',
        };
    }

    // Ao lado da garrafa, em frente ao Balneário, comemorando
    getStage() {
        return {
            x: 2855,
            actors: [
                { frames: this._playerFrames().walk, scale: PLAYER_SCALE, screenX: 72, hop: 26, order: 4 },
                { frames: ['bottle2'], scale: BOTTLE_SCALE, screenX: 412, sink: 0.03 },
            ],
        };
    }
}
