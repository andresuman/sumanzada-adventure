// Desenha em 3D o mundo da GameScene, em um canvas atrás do canvas (transparente) do Phaser.
// O Phaser continua dono do jogo: física, regras, HUD, textos e toque. Aqui só se copia o estado dele a cada quadro.
//
// Coordenadas: 1 unidade = 1 px do jogo; x é o mesmo do Phaser; y = 0 é o topo do chão (para cima é positivo);
// z = 0 é o plano da ação (z negativo = fundo).
import * as THREE from '../vendor/three-0.185.0/three.module.min.js';
import { buildScenery } from './scenery.js';

// Constantes globais dos scripts clássicos (GameScene.js e game.js)
/* global GROUND_Y, GAME_WIDTH, GAME_HEIGHT */

const EYE_HEIGHT   = 112;   // altura do olho acima do chão: o quanto se vê do chão atrás da ação
const EYE_DISTANCE = 520;   // distância do olho ao plano da ação: menor = perspectiva mais forte
const NEAR = 60, FAR = 3000;
const MAX_PIXEL_RATIO = 2;  // telas de celular chegam a 3–4: acima de 2 custa caro e não se nota

export class World3D {
    constructor() {
        this.canvas = document.createElement('canvas');
        this.canvas.id = 'world3d';
        // image-rendering: o CSS da página pede "pixelated" para canvas, o que serrilharia o 3D
        this.canvas.style.cssText = 'position:fixed;z-index:0;display:none;pointer-events:none;image-rendering:auto;';

        this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true });
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));
        document.body.appendChild(this.canvas);

        this.camera = new THREE.PerspectiveCamera();
        this.camera.matrixAutoUpdate = true;
        this._setProjection();

        this.textures = new Map();   // chave da textura no Phaser → THREE.Texture
        this.panels   = new Map();   // objeto do Phaser → painel 3D
        this.gameScene = null;
        this.frames = 0;             // quadros desenhados (lido pelos testes)

        this.panelGeometry  = new THREE.PlaneGeometry(1, 1);
        this.shadowGeometry = new THREE.CircleGeometry(0.5, 20).rotateX(-Math.PI / 2);

        this.canvas.addEventListener('webglcontextlost', () => this._fallBackTo2D());
    }

    // Projeção deslocada (off-axis): com o olho acima do chão, uma câmera inclinada distorceria o plano da ação.
    // Deslocando o recorte em vez de inclinar, z = 0 cai exatamente nos 480×270 do Phaser, e os textos
    // flutuantes, o HUD e as colisões continuam batendo com o que se vê.
    _setProjection() {
        const k = NEAR / EYE_DISTANCE;
        const top    = (GROUND_Y - EYE_HEIGHT) * k;
        const bottom = (GROUND_Y - GAME_HEIGHT - EYE_HEIGHT) * k;
        const half   = (GAME_WIDTH / 2) * k;
        this.camera.projectionMatrix.makePerspective(-half, half, top, bottom, NEAR, FAR);
        this.camera.projectionMatrixInverse.copy(this.camera.projectionMatrix).invert();
        this.camera.position.set(GAME_WIDTH / 2, EYE_HEIGHT, EYE_DISTANCE);
    }

    attach(gameScene) {
        if (this.gameScene) this.detach();
        if (this.renderer.getContext().isContextLost()) return;   // segue em 2D
        this.gameScene = gameScene;

        // O cenário é montado uma vez e reaproveitado entre partidas
        if (!this.scenery) {
            this.scenery = buildScenery(THREE, {
                groundImage: gameScene.textures.get('ground2').getSourceImage(),
                worldWidth: gameScene.cameras.main.getBounds().width,
            });
        }

        this._flat = [gameScene.backdrop, ...gameScene.ground.getChildren()];
        this._flat.forEach(o => o.setVisible(false));

        this._onResize = () => this._fitCanvas();
        this._onSync   = (time) => this._sync(time);
        this._onRender = () => this._render();
        gameScene.scale.on('resize', this._onResize);
        gameScene.events.on('postupdate', this._onSync);
        // A câmera do Phaser só acerta o scroll ao desenhar: depois de 'render' ela já é a deste quadro
        gameScene.events.on('render', this._onRender);
        gameScene.events.once('shutdown', () => this.detach());

        this.canvas.style.display = 'block';
        this._fitCanvas();
        this._sync(0);
    }

    detach() {
        const gs = this.gameScene;
        if (!gs) return;
        this.gameScene = null;
        gs.scale.off('resize', this._onResize);
        gs.events.off('postupdate', this._onSync);
        gs.events.off('render', this._onRender);
        [...this.panels.keys()].forEach(o => this._removePanel(o));
        this.canvas.style.display = 'none';
    }

    // Contexto WebGL perdido no meio da partida (comum em celular com pouca memória): volta a mostrar o 2D
    _fallBackTo2D() {
        if (!this.gameScene) return;
        this._flat.forEach(o => o.setVisible(true));
        this.panels.forEach((_, o) => { if (o.active) o.setVisible(true); });
        this.detach();
    }

    _fitCanvas() {
        const r = this.gameScene.game.canvas.getBoundingClientRect();
        this.renderer.setSize(r.width, r.height, false);
        Object.assign(this.canvas.style, {
            left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`,
        });
    }

    // ── Painéis: um para cada objeto vivo do jogo ─────────────────────────────

    _texture(key) {
        let tex = this.textures.get(key);
        if (!tex) {
            // Reaproveita a imagem que o Phaser já baixou (ou desenhou, no caso da moeda)
            tex = new THREE.Texture(this.gameScene.textures.get(key).getSourceImage());
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.anisotropy = 4;
            tex.needsUpdate = true;
            this.textures.set(key, tex);
        }
        return tex;
    }

    _addPanel(obj, z) {
        const mesh = new THREE.Mesh(this.panelGeometry, new THREE.MeshBasicMaterial({
            transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, fog: false,
        }));
        const shadow = new THREE.Mesh(this.shadowGeometry, new THREE.MeshBasicMaterial({
            color: 0x101418, transparent: true, depthWrite: false, fog: false,
        }));
        mesh.position.z = z;
        this.scenery.scene.add(mesh, shadow);
        const panel = { mesh, shadow };
        this.panels.set(obj, panel);
        return panel;
    }

    _removePanel(obj) {
        const { mesh, shadow } = this.panels.get(obj);
        this.scenery.scene.remove(mesh, shadow);
        mesh.material.dispose();
        shadow.material.dispose();
        this.panels.delete(obj);
    }

    _sync(time) {
        const gs = this.gameScene;
        this.panels.forEach((_, o) => { if (!o.active) this._removePanel(o); });

        // Deslocamentos mínimos em z só para definir quem fica na frente quando se sobrepõem
        this._syncPanel(gs.bottle, -2);
        gs.collectibles.getChildren().forEach(o => this._syncPanel(o, -1));
        gs.capybaras.getChildren().forEach(o => this._syncPanel(o, 0));
        this._syncPanel(gs.player, 1);

        this.scenery.update(time / 1000);
    }

    _syncPanel(obj, z) {
        if (!obj.active) return;
        obj.setVisible(false);
        const { mesh, shadow } = this.panels.get(obj) || this._addPanel(obj, z);
        const w = obj.displayWidth, h = obj.displayHeight;
        const y = GROUND_Y - obj.y;

        const map = this._texture(obj.texture.key);
        if (mesh.material.map !== map) { mesh.material.map = map; mesh.material.needsUpdate = true; }
        mesh.material.opacity = obj.alpha;
        // Ao piscar após dano a opacidade cai abaixo do corte: ele acompanha para o personagem não sumir
        mesh.material.alphaTest = 0.35 * obj.alpha;
        mesh.position.set(obj.x, y, z);
        mesh.scale.set(obj.flipX ? -w : w, h, 1);

        // Sombra encolhe e clareia com a altura: ajuda a ler o pulo e onde o item está
        const lift = Math.max(0, y - h / 2);
        const near = Math.max(0.35, 1 - lift / 220);
        shadow.position.set(obj.x, 0.6, z);
        shadow.scale.set(Math.min(w, 90) * 0.9 * near, 1, 17 * near);
        shadow.material.opacity = 0.42 * near * obj.alpha;
    }

    _render() {
        this.camera.position.x = this.gameScene.cameras.main.scrollX + GAME_WIDTH / 2;
        this.renderer.render(this.scenery.scene, this.camera);
        this.frames++;
    }
}
