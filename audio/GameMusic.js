// Música do jogo: "Tardes em Lindóia", gravada em arquivo. Ligada por padrão, com a escolha do jogador guardada no navegador.
(function () {
    const KEY = 'sumanzada-music';
    // Gravada no marie-adventure (tools/music), onde estão a partitura e o arranjo
    const TRACK = 'audio/tardes-em-lindoia.mp3';
    let on = true;
    try { on = localStorage.getItem(KEY) !== 'off'; } catch {}     // sem storage (Safari privado), vale o padrão

    let player = null;

    // O navegador só libera som depois de um toque ou tecla: a primeira tentativa costuma falhar, e o próximo gesto tenta de novo
    function wake() {
        if (on && player && player.paused && !document.hidden) player.play().catch(() => {});
    }

    function createPlayer() {
        player = new Audio();
        player.loop = true;
        // iPhone: som de fundo, que respeita a chave de silencioso. Sem isto, um arquivo de áudio pode tocar mesmo com ela ligada
        if (navigator.audioSession) navigator.audioSession.type = 'ambient';
        // Celulares só aceitam alguns destes eventos como gesto
        ['pointerdown', 'touchend', 'click', 'keydown'].forEach(e => document.addEventListener(e, wake, true));
        // Fora da tela (outra aba ou aplicativo) a música pausa, junto com o jogo
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) player.pause();
            else wake();
        });
    }

    window.GameMusic = {
        get on() { return on; },
        get player() { return player; },        // lido pelos testes

        // Toca a música, se estiver ligada. Se já estiver tocando, continua de onde está
        play() {
            if (!on) return;
            if (!player) {
                createPlayer();
                player.src = TRACK;
            }
            wake();
        },

        toggle() {
            on = !on;
            try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch {}
            if (on) this.play();
            else if (player) player.pause();
        },
    };
})();
