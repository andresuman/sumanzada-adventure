// Capivara low-poly, com as proporções tiradas de fotos de perfil: cabeça alta em um pescoço grosso que continua o peito,
// focinho em bloco, dorso que sobe até a garupa, pernas curtas e escuras.
// Medidas em px do jogo, olhando para a esquerda (-x), com os pés em y = 0; o tamanho acompanha o sprite do Phaser (61×44).
import * as THREE from '../vendor/three-0.185.0/three.module.min.js';
import { Sculpt, loft } from './sculpt.js';

const FUR = 0xa3633a, FUR_LIGHT = 0xc07f4c, FUR_DARK = 0x74452a, FACE = 0x8f6244, NOSE = 0x453a36, LIMB = 0x4b3c33, SKIN = 0x2c2422;
const SIZE = 65;          // comprimento do modelo que corresponde à largura do sprite

const clamp = (t) => Math.min(1, Math.max(0, t));
const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), clamp(t));

// Tronco: [x, topo, base, meia largura], do pescoço à garupa
const TRUNK = [
    [-21, 40.5, 29.5, 4.8], [-17, 41.3, 21.5, 6.6], [-12.5, 40, 15.8, 8.6], [-7, 38, 13.8, 10], [-1, 37.2, 13.4, 11], [6, 38.8, 13.6, 12],
    [13, 40.6, 14.2, 12.6], [19, 40.2, 14, 12.4], [24.5, 37.6, 14, 11.2], [29, 33, 15.6, 8.6], [32, 28.2, 18.6, 5.2], [33, 25.5, 21, 2.4],
];

// Ponto da superfície do tronco: a = 0 no dorso, ±π na barriga
function onTrunk(x, a) {
    let i = 0;
    while (i < TRUNK.length - 2 && TRUNK[i + 1][0] < x) i++;
    const p = TRUNK[i], q = TRUNK[i + 1], t = clamp((x - p[0]) / (q[0] - p[0]));
    const [top, base, half] = [1, 2, 3].map(k => p[k] + (q[k] - p[k]) * t);
    return [x, (top + base) / 2 + Math.cos(a) * (top - base) / 2, Math.sin(a) * half];
}

export function capybaraParts() {
    const ball = new THREE.IcosahedronGeometry(1, 1), cube = new THREE.BoxGeometry(1, 1, 1);

    const body = new Sculpt();
    const rnd = () => body._random();
    body.add(loft(TRUNK.map(([x, top, base, half]) => [x, (top + base) / 2, (top - base) / 2, half]), 14, 2.1),
        (x, y) => (y > 33 ? mix(FUR, FUR_DARK, (y - 33) / 14) : mix(FUR, FUR_LIGHT, (26 - y) / 16)), { vary: 0.1 });
    // Pelo grosso: mechas deitadas sobre o corpo, apontando para trás e para baixo, com tons alternados. Só na garupa e na
    // barriga elas se soltam um pouco do contorno
    const locks = [];
    for (let i = 0; i < 260; i++) {
        const x = -18 + rnd() * 48, a = (rnd() * 2 - 1) * 3, length = 4.5 + rnd() * 3.5, rump = clamp((x - 20) / 10);
        const at = (along, across, lift) => {
            const [px, py, pz] = onTrunk(Math.min(32.6, x + along), a + across + Math.sign(a) * along * 0.035);
            return [px, py + Math.cos(a) * lift, pz + Math.sin(a) * lift];
        };
        const root = at(0, 0, 0.1), left = at(length * 0.35, 0.075, 0.25), right = at(length * 0.35, -0.075, 0.25);
        const tip = at(length, 0, 0.35 + rump * 0.9 + (Math.abs(a) > 2.3 ? 0.7 : 0));
        locks.push([[...root, ...left, ...tip, ...root, ...tip, ...right], mix(rnd() > 0.5 ? FUR_LIGHT : FUR_DARK, FUR, 0.25 + rnd() * 0.5)]);
    }
    locks.forEach(([pos, color]) => {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        body.add(g, color);
    });

    // Cabeça em bloco: alto do crânio e focinho quase na mesma linha, ponta vertical. Origem na nuca
    const head = new Sculpt()
        .add(loft([
            [5, -0.5, 7.4, 6], [1, 1.2, 7.7, 6.8], [-3, 1.8, 7.1, 6.8], [-7, 2, 6.3, 6.2], [-11, 2, 5.8, 5.7], [-14.2, 1.9, 5.5, 5.4],
            [-16, 1.7, 4.8, 4.8], [-16.8, 1.7, 3.2, 3.4],
        ], 14, 2.9), (x, y) => {
            const nose = clamp((-x - 12.2) / 3) * clamp((y + 2.5) / 3);       // escuro na frente e em cima do focinho
            const fur = y > 5 ? mix(FUR, FUR_DARK, 0.5) : mix(FUR, FUR_LIGHT, clamp((2 - y) / 9));
            return fur.lerp(new THREE.Color(FACE), clamp((-x - 5) / 7)).lerp(new THREE.Color(NOSE), nose);
        }, { vary: 0.07 });
    [-1, 1].forEach(d => {
        head.add(ball, SKIN, { x: -16.1, y: 4, z: d * 2.7, sx: 0.8, sy: 1, sz: 0.8 });                     // narinas afastadas
        head.add(cube, SKIN, { x: -12, y: -1.7, z: d * 5.2, sx: 4.2, sy: 0.4, sz: 0.6, rz: 0.14, ry: -d * 0.08 });         // boca curta
        // Orelhas pequenas e escuras, bem atrás
        head.add(ball, LIMB, { x: 3, y: 8.2, z: d * 5.4, sx: 2.3, sy: 2.7, sz: 1.2, rz: -0.3, ry: d * 0.3 });
        head.add(ball, SKIN, { x: 2.5, y: 8.1, z: d * 6.1, sx: 1.3, sy: 1.7, sz: 0.7, rz: -0.3, ry: d * 0.3 });
        head.add(ball, FUR_LIGHT, { x: -4.6, y: 4.2, z: d * 6.1, sx: 2.3, sy: 1.5, sz: 0.8 });             // contorno claro do olho
    });
    // Pernas: pelo do corpo em cima, canela cinza-escura e pés pequenos com dedos. Origem na articulação
    const limb = (x, y) => mix(FUR, LIMB, (-y - 1) / 5);
    const foot = (sculpt, x, length) => {
        sculpt.add(cube, LIMB, { x: x - length * 0.2, y: -15.1, sx: length, sy: 1.6, sz: 3.8 });
        [-1.3, 0, 1.3].forEach(z => sculpt.add(cube, SKIN, { x: x - length * 0.74, y: -15.3, z, sx: 1.5, sy: 1.1, sz: 0.9 }));
        return sculpt;
    };
    const front = foot(new Sculpt()
        .add(ball, FUR, { y: 2, sx: 5, sy: 7, sz: 3.6, vary: 0.08 })
        .add(new THREE.CylinderGeometry(3.7, 2.4, 8, 8), limb, { x: -0.3, y: -4, vary: 0.06 })
        .add(new THREE.CylinderGeometry(2.3, 1.9, 8, 7), LIMB, { x: -0.8, y: -11, vary: 0.06 }), -1, 4.2);
    const back = foot(new Sculpt()
        .add(ball, FUR, { x: 0.5, y: 2, sx: 7.6, sy: 8.6, sz: 4.6, vary: 0.08 })
        .add(new THREE.CylinderGeometry(4.4, 2.5, 8, 8), limb, { x: 1.4, y: -5, rz: 0.12, vary: 0.06 })
        .add(new THREE.CylinderGeometry(2.4, 1.9, 7, 7), LIMB, { x: 1.7, y: -11.4, rz: -0.1, vary: 0.06 }), 1.2, 5.4);

    return {
        material: new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false, color: new THREE.Color(1.12, 1.1, 1.08) }),
        dark: new THREE.MeshBasicMaterial({ color: 0x120c08, fog: false }),
        shine: new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }),
        fur: new THREE.MeshLambertMaterial({ color: FUR, fog: false }),
        body: body.build(), head: head.build(), front: front.build(), back: back.build(),
        eye: new THREE.IcosahedronGeometry(1, 2), lid: cube,
    };
}

export class Capybara {
    constructor(parts) {
        this.root = new THREE.Group();
        this.turned = new THREE.Group();
        this.turned.rotation.y = 0.34;      // um pouco virada para a câmera: mostra o rosto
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
        mesh(parts.head, parts.material, this.head);
        // Olhos pequenos, com a pálpebra pesada: o ar sonolento é a cara dela
        this.open = [1, -1].flatMap(d => [
            mesh(parts.eye, parts.dark, this.head, -4.6, 4.3, d * 6.6, 1.35, 0.95, 0.6),
            mesh(parts.eye, parts.shine, this.head, -5, 4.6, d * 7.1, 0.28),
            mesh(parts.eye, parts.fur, this.head, -4.3, 5.35, d * 6.5, 1.75, 0.55, 0.75),
        ]);
        this.open.filter((_, i) => i % 3 === 2).forEach(lid => { lid.rotation.z = -0.22; });      // caída para fora: sono, não braveza
        this.closed = [1, -1].map(d => mesh(parts.lid, parts.dark, this.head, -4.6, 4.1, d * 7, 2.8, 0.45, 0.5));
        this.legs = [['front', -9, 5.2, 0], ['front', -7, -5.2, Math.PI], ['back', 20, 6, Math.PI], ['back', 22, -6, 0]]
            .map(([kind, x, z, phase]) => Object.assign(mesh(parts[kind], parts.material, this.turned, x, 16, z), { kind, home: x, phase }));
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
            // Pisada, ela se deita como na grama da praça: braços esticados à frente, pernas dobradas sob o corpo, olhos fechados.
            // Descansa em vez de se machucar
            const front = l.kind === 'front';
            l.visible = !resting || front;
            l.position.set(resting ? l.home - 3 : l.home, resting ? 4.5 : 16, l.position.z);
            l.rotation.z = resting ? -1.42 : Math.sin(step + l.phase) * 0.4;
        });
        this.torso.position.y = resting ? -12.5 : Math.abs(Math.sin(step)) * 0.8;
        this.head.position.set(-17, 36, 0);
        this.head.rotation.z = resting ? 0.1 : -0.04 + Math.sin(step * 2) * 0.03;
        this.open.forEach(m => { m.visible = !resting; });
        this.closed.forEach(m => { m.visible = resting; });
    }
}
