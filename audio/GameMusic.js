// Música do jogo: "Tardes em Lindóia", gravada em arquivo. Ligada por padrão, com a escolha do jogador guardada no navegador.
//
// O arquivo toca pelo WebAudio, e não por um elemento de áudio: no iPhone, o elemento conta como aplicativo de música e toca mesmo com
// a chave de silencioso ligada
(function () {
    const KEY = 'sumanzada-music';
    // Gravada no marie-adventure (tools/music), onde estão a partitura e o arranjo
    const TRACK = 'audio/tardes-em-lindoia.mp3';
    let on = true;
    try { on = localStorage.getItem(KEY) !== 'off'; } catch {}     // sem storage (Safari privado), vale o padrão

    let context = null, source = null;
    let track = null;           // música escolhida, mesmo que ainda esteja baixando

    // O navegador só libera som depois de um toque ou tecla. Até lá o relógio do contexto fica parado, e a música espera no começo
    function wake() {
        if (on && context && !document.hidden && context.state !== 'running') context.resume().catch(() => {});
    }

    function createContext() {
        context = new (window.AudioContext || window.webkitAudioContext)();
        // Celulares só aceitam alguns destes eventos como gesto, e o iPhone volta a bloquear depois de uma ligação
        ['pointerdown', 'touchend', 'click', 'keydown'].forEach(e => document.addEventListener(e, wake, true));
        // Fora da tela (outra aba ou aplicativo) a música pausa, junto com o jogo
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) context.suspend().catch(() => {});
            else wake();
        });
    }

    async function start(url) {
        track = url;
        if (source) source.stop();
        source = null;
        try {
            const file = await fetch(url);
            if (!file.ok) throw new Error(`${url}: ${file.status}`);
            const sound = await context.decodeAudioData(await file.arrayBuffer());
            if (track !== url) return;          // trocaram de música enquanto esta baixava
            source = context.createBufferSource();
            source.buffer = sound;
            source.loop = true;
            source.connect(context.destination);
            source.start();
        } catch {
            if (track === url) track = null;    // sem rede: o jogo segue em silêncio, e a próxima tela tenta de novo
        }
    }

    window.GameMusic = {
        get on() { return on; },
        // Arquivo que está soando agora, ou null (lido pelos testes)
        get playing() { return source && context.state === 'running' ? track : null; },

        // Toca a música, se estiver ligada. Se já estiver tocando, continua de onde está
        play() {
            if (!on) return;
            try {
                if (!context) createContext();
            } catch {
                return;                         // sem áudio no aparelho
            }
            if (track !== TRACK) start(TRACK);
            wake();
        },

        toggle() {
            on = !on;
            try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch {}
            if (on) this.play();
            else if (context) context.suspend().catch(() => {});
        },
    };
})();
