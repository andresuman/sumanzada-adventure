// Capivara low-poly. Medidas em px do jogo, olhando para a esquerda (-x), com os pés em y = 0; o tamanho acompanha o
// sprite do Phaser (61×44).
import * as THREE from '../vendor/three-0.185.0/three.module.min.js';
import { Sculpt, loft } from './sculpt.js';

const FUR = 0x9c6236, BACK = 0x855029, BELLY = 0xb98452, FACE = 0x7d4d2b, SNOUT = 0x49301f, SKIN = 0x33231a;
const SIZE = 66;          // comprimento do modelo que corresponde à largura do sprite

// Pelo: dorso mais escuro, barriga clara; a variação entre faces imita o pelo grosso e desgrenhado
const furAt = (x, y) => (y > 31 ? BACK : y < 15 ? BELLY : FUR);

const clamp = (t) => Math.min(1, Math.max(0, t));
const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t);

export function capybaraParts() {
    const ball = new THREE.IcosahedronGeometry(1, 1), cube = new THREE.BoxGeometry(1, 1, 1);

    // Corpo de barril, mais alto na garupa, que termina redonda e sem rabo
    const body = new Sculpt()
        .add(loft([
            [-23, 27.5, 6.6, 5.2], [-18, 26, 9.4, 7.4], [-11, 24, 11.6, 9.8], [-3, 23, 12.6, 11.4], [6, 23, 13.2, 12.2],
            [14, 23.4, 13.6, 12.2], [21, 23, 12.6, 11], [26, 21.6, 10.2, 8.8], [29, 20, 6.6, 5.6], [30, 19.4, 3, 2.6],
        ], 14, 2.15), furAt, { vary: 0.1 });

    // Cabeça comprida e quadrada, de perfil quase reto do alto do crânio ao focinho rombudo. Origem no pescoço
    const head = new Sculpt()
        .add(loft([
            [5, -2, 7, 6], [0, 0.6, 8.8, 7.2], [-5, 0.9, 8.8, 7.2], [-10, -0.4, 8.1, 6.3], [-15, -1.5, 7.5, 5.8],
            [-19, -1.9, 7.2, 5.9], [-21.4, -1.7, 6.2, 5.2], [-22.2, -1.4, 4.4, 3.8],
        ], 14, 2.7), (x, y) => {
            // Do castanho do corpo ao quase preto do focinho, sem degrau
            const fur = y < -4.5 ? mix(BELLY, FUR, 0.5) : FUR;
            return x > -13 ? mix(fur, FACE, clamp((-x - 4) / 9)) : mix(FACE, SNOUT, clamp((-x - 14) / 5));
        }, { vary: 0.07 });
    [-1, 1].forEach(d => {
        head.add(ball, SKIN, { x: -21.8, y: 1.6, z: d * 2.5, sx: 1, sy: 0.9, sz: 1.2 });                      // narinas no alto do focinho
        head.add(cube, SKIN, { x: -16, y: -5.3, z: d * 5.5, sx: 10, sy: 0.7, sz: 0.8, ry: d * 0.02, rz: 0.06 });   // boca
        head.add(ball, FACE, { x: 2.4, y: 9.4, z: d * 5, sx: 2.3, sy: 2.8, sz: 1.3, rz: -0.35 });              // orelhas pequenas e redondas
        head.add(ball, SKIN, { x: 1.9, y: 9.4, z: d * 5.9, sx: 1.3, sy: 1.8, sz: 0.7, rz: -0.35 });
        head.add(ball, FACE, { x: -5.6, y: 5.3, z: d * 6.4, sx: 2.7, sy: 2.1, sz: 0.9 });                      // pálpebra saliente
    });

    // Patas curtas: grossas em cima, canela fina e escura, pés com dedos separados. Origem na articulação
    const paw = (sculpt, y, length) => {
        sculpt.add(cube, SKIN, { x: -length * 0.18, y, sx: length, sy: 1.8, sz: 4.4 });
        [-1.5, 0, 1.5].forEach(z => sculpt.add(cube, SKIN, { x: -length * 0.7, y: y - 0.2, z, sx: 1.8, sy: 1.3, sz: 1 }));
        return sculpt;
    };
    const front = paw(new Sculpt()
        .add(ball, FUR, { x: 0.3, y: 1.5, sx: 5.6, sy: 7, sz: 3.6, vary: 0.08 })
        .add(new THREE.CylinderGeometry(3.9, 2.9, 8, 8), FUR, { y: -4, vary: 0.08 })
        .add(new THREE.CylinderGeometry(2.7, 2.1, 6, 7), FACE, { y: -10.2, vary: 0.06 }), -13.4, 5);
    const back = paw(new Sculpt()
        .add(ball, FUR, { x: 0.5, y: -0.5, sx: 7.6, sy: 8.4, sz: 4.6, vary: 0.08 })
        .add(new THREE.CylinderGeometry(3.4, 2.2, 8, 7), FACE, { x: 1.6, y: -8.8, rz: -0.18, vary: 0.06 }), -13.4, 7);

    return {
        material: new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }),
        dark: new THREE.MeshBasicMaterial({ color: 0x120c08, fog: false }),
        shine: new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }),
        body: body.build(), head: head.build(), front: front.build(), back: back.build(),
        eye: new THREE.IcosahedronGeometry(1, 2), lid: cube,
    };
}

export class Capybara {
    constructor(parts) {
        this.root = new THREE.Group();
        this.turned = new THREE.Group();
        this.turned.rotation.y = 0.38;      // um pouco virada para a câmera: mostra o rosto
        this.root.add(this.turned);
        this.torso = new THREE.Group();
        this.head = new THREE.Group();
        const mesh = (geometry, material, parent, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx) => {
            const m = new THREE.Mesh(geometry, material);
            m.position.set(x, y, z); m.scale.set(sx, sy, sz);
            parent.add(m);
            return m;
        };
        mesh(parts.body, parts.material, this.torso);
        mesh(parts.head, parts.material, this.head, 0, 0, 0, 0.94);
        this.open = [1, -1].flatMap(d => [
            mesh(parts.eye, parts.dark, this.head, -5.5, 4.7, d * 6.6, 1.35, 1.35, 0.8),
            mesh(parts.eye, parts.shine, this.head, -6, 5.2, d * 7.3, 0.42),
        ]);
        this.closed = [1, -1].map(d => mesh(parts.lid, parts.dark, this.head, -5.4, 4.3, d * 7.1, 3, 0.7, 0.8));
        this.legs = [['front', -12, 14.6, 5.4, 0], ['front', -10, 14.6, -5.4, Math.PI], ['back', 19, 14.6, 6, Math.PI], ['back', 21, 14.6, -6, 0]]
            .map(([kind, x, y, z, phase]) => Object.assign(mesh(parts[kind], parts.material, this.turned, x, y, z), { phase }));
        this.torso.add(this.head);
        this.turned.add(this.torso);
    }

    update(obj) {
        const resting = obj.texture.key.startsWith('capy_flat');
        // Deitada, mantém o tamanho de quando andava (a imagem do 2D tem outra largura)
        if (!resting || !this.size) this.size = obj.displayWidth / SIZE;
        this.root.position.set(obj.x, 0, 0);
        this.root.scale.set(obj.flipX ? -this.size : this.size, this.size, this.size);

        // As patas seguem a distância andada, e não o relógio: não patinam quando ela acelera
        const step = obj.x * 0.17;
        this.legs.forEach(l => {
            l.visible = !resting;
            l.rotation.z = Math.sin(step + l.phase) * 0.45;
        });
        // Pisada, ela deita e fecha os olhos: descansa em vez de se machucar
        this.torso.position.y = resting ? -7.5 : Math.abs(Math.sin(step)) * 0.8;
        this.torso.scale.set(resting ? 1.05 : 1, resting ? 0.82 : 1, resting ? 1.06 : 1);
        this.head.position.set(resting ? -21.5 : -19, resting ? 22.5 : 30.5, 0);
        this.head.rotation.z = resting ? 0.02 : 0.1 + Math.sin(step * 2) * 0.03;
        this.open.forEach(m => { m.visible = !resting; });
        this.closed.forEach(m => { m.visible = resting; });
    }
}
