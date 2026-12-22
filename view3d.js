// Preferência de visual (2D ou 3D) e carga do mundo 3D.
// O Three.js só é baixado se o jogador escolher 3D; qualquer falha (sem WebGL2, sem rede, contexto perdido)
// mantém a partida em 2D, que é o visual padrão.
window.View3D = (function () {
    const KEY = 'sumanzada-view';
    let memory = null;       // reserva quando o localStorage está bloqueado
    let supported = null;
    let world = null;
    let loading = null;

    function readStored() {
        try {
            return localStorage.getItem(KEY);
        } catch {
            return null;     // storage indisponível: vale o que está em memória
        }
    }

    function isSupported() {
        if (supported === null) {
            try {
                const gl = document.createElement('canvas').getContext('webgl2');
                supported = !!gl;
                // Devolve o contexto de teste: celulares limitam quantos podem existir ao mesmo tempo
                const ext = gl && gl.getExtension('WEBGL_lose_context');
                if (ext) ext.loseContext();
            } catch {
                supported = false;
            }
        }
        return supported;
    }

    function isEnabled() {
        return (memory || readStored()) === '3d' && isSupported();
    }

    function load() {
        if (!loading) {
            loading = import('./world3d/World3D.js')
                .then(m => { world = new m.World3D(); return world; })
                .catch(() => { loading = null; return null; });   // próxima partida tenta de novo
        }
        return loading;
    }

    return {
        isSupported,
        isEnabled,
        load,
        get world() { return world; },

        setEnabled(on) {
            memory = on ? '3d' : '2d';
            try {
                localStorage.setItem(KEY, memory);
            } catch {
                // Sem persistência: a escolha vale só nesta sessão
            }
            if (on) load();
        },

        // Chamado no fim de GameScene.create(). Se o módulo ainda estiver baixando, a partida começa em 2D
        // e troca quando ele chegar (se ela ainda estiver em andamento).
        attach(gameScene) {
            if (!isEnabled()) return;
            if (world) { world.attach(gameScene); return; }
            let ended = false;
            gameScene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { ended = true; });
            load().then(w => { if (w && !ended) w.attach(gameScene); });
        },
    };
})();
