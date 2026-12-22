// Itens esculpidos, um por chave de textura do Collectibles.js. Medidas em px do jogo (~26 de largura), com a frente em +z
// e o centro na origem, porque balançam em torno dele. Uns dez aparecem juntos: manter cada um abaixo de 5 mil triângulos. Formas e cores do objeto real, no estilo facetado do cenário.
import * as THREE from '../vendor/three-0.185.0/three.module.min.js';
import { Sculpt, loft } from './sculpt.js';

const cube = new THREE.BoxGeometry(1, 1, 1);
const ball = new THREE.IcosahedronGeometry(1, 2);
const ball0 = new THREE.IcosahedronGeometry(1, 0);
const fine = new THREE.IcosahedronGeometry(1, 4);
const grain = new THREE.OctahedronGeometry(1, 0);
const pill = new THREE.CylinderGeometry(1, 1, 1, 14);
const SIDES = [-1, 1];

const paint = (sculpt) => ({
    geometry: sculpt.build(),
    // Um pouco acima de 1: pequenos e girando contra a luz, os itens ficariam apagados sobre o cenário
    material: new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false, color: new THREE.Color(1.28, 1.28, 1.34) }),
});

// Superfície a partir de uma grade: point(u, v) com u e v de 0 a 1
function sheet(point, nu, nv) {
    const pos = [];
    for (let i = 0; i < nu; i++) {
        for (let j = 0; j < nv; j++) {
            const a = point(i / nu, j / nv), b = point((i + 1) / nu, j / nv), c = point((i + 1) / nu, (j + 1) / nv), d = point(i / nu, (j + 1) / nv);
            pos.push(...a, ...b, ...c, ...a, ...c, ...d);
        }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    return g;
}

// ── Sanfona: fole aberto em leque entre duas caixas vermelhas, teclado de um lado e baixos do outro ──
function accordion() {
    const s = new Sculpt(), RED = 0xd81f2a, DARK_RED = 0xa3141d, CHROME = 0xe3e6ea, BLACK = 0x1b1c20;
    // Tudo se abre em torno de um eixo logo abaixo do fole: ang = inclinação, r = distância do eixo, t = para o lado
    const OPEN = 0.44, R0 = 4, R1 = 23, FOLDS = 12, K = 0.68, AXIS = -13.6;
    const spot = (ang, t, r, z) => [(Math.sin(ang) * r + Math.cos(ang) * t) * K, (AXIS + Math.cos(ang) * r - Math.sin(ang) * t) * K, z * K];
    const box = (ang, t, r, z, w, h, d, color) => {
        const [x, y, pz] = spot(ang, t, r, z);
        s.add(cube, color, { x, y, z: pz, sx: w * K, sy: h * K, sz: d * K, rz: -ang });
    };

    // Fole: molduras alternadas, uma para fora e outra para dentro, ligadas por faces planas
    const frame = (n) => {
        const ang = -OPEN + 2 * OPEN * n / (FOLDS * 2), out = n % 2 === 0, z = out ? 5.6 : 4.1, a = R0 + (out ? 0 : 0.5), b = R1 - (out ? 0 : 1.7);
        return [[a, z], [b, z], [b, -z], [a, -z]].map(([r, d]) => spot(ang, 0, r, d));
    };
    for (let n = 0; n < FOLDS * 2; n++) {
        const p = frame(n), q = frame(n + 1);
        for (let k = 0; k < 4; k++) {
            const m = (k + 1) % 4, g = new THREE.BufferGeometry();
            g.setAttribute('position', new THREE.Float32BufferAttribute([...p[k], ...p[m], ...q[m], ...p[k], ...q[m], ...q[k]], 3));
            s.add(g, n % 2 ? 0x26272c : 0x4b4e57);
        }
    }
    // Cantoneiras de metal na ponta de cada dobra
    for (let n = 0; n <= FOLDS; n++) SIDES.forEach(d => box(-OPEN + 2 * OPEN * n / FOLDS, 0, R1 - 0.3, d * 5.3, 0.5, 1.5, 0.9, CHROME));

    // Lado do teclado
    const L = -OPEN, H = R1 - R0, MID = (R0 + R1) / 2;
    box(L, -3, MID, 0, 6, H + 1.4, 12.6, RED);
    box(L, -0.3, MID, 0, 0.7, H + 1.8, 13, CHROME);
    box(L, -9.6, MID - 0.6, -0.6, 7.6, H + 0.6, 8.6, RED);
    box(L, -13.2, MID - 0.6, 0.4, 0.8, H + 0.6, 9.6, DARK_RED);
    const KEYS = 11, step = (H - 0.6) / KEYS;
    for (let i = 0; i < KEYS; i++) {
        const r = R1 - 0.9 - step * (i + 0.5);
        box(L, -9.4, r, 4.2, 6.8, step * 0.9, 1.6, 0xffffff);
        if (i < KEYS - 1 && i % 7 !== 2 && i % 7 !== 6) box(L, -8, r - step / 2, 5.1, 4.1, step * 0.55, 1.7, BLACK);
    }
    // Registros cromados e a grade do som
    for (let i = 0; i < 3; i++) box(L, -3.1, R1 - 1.6 - i * 1.5, 6.5, 3.6, 0.8, 0.8, CHROME);
    for (let r = 0; r < 6; r++) [-4.3, -3.1, -1.9].forEach(t => box(L, t, R1 - 7.4 - r * 1.75, 6.35, 0.75, 0.75, 0.3, 0x4e0a10));

    // Lado dos baixos: painel preto com botões brancos
    box(OPEN, 3.6, MID, 0, 7.2, H + 1.4, 12.6, RED);
    box(OPEN, 0.3, MID, 0, 0.7, H + 1.8, 13, CHROME);
    box(OPEN, 4.2, MID, 6.35, 4.8, H - 2.6, 0.5, BLACK);
    for (let r = 0; r < 8; r++) for (let c = 0; c < 3; c++) {
        const [x, y, z] = spot(OPEN, 2.8 + c * 1.4, R1 - 3.4 - r * 1.75 - c * 0.45, 6.8);
        s.add(ball0, 0xffffff, { x, y, z, s: 0.52 * K });
    }
    s.tube([[7.6, 19, 2], [10.4, 18, 0], [11, 12, -1], [9.6, 6, 0], [7.6, 4.6, 2]].map(([t, r, z]) => spot(OPEN, t, r, z)), 0.5, 0x3a2418, 16, 5);        // correia da mão
    return paint(s);
}

// ── Tênis de corrida de placa: espuma alta com o calcanhar em ponta, bico levantado, verde-limão que clareia até o branco ──
function runningShoe() {
    const s = new Sculpt(), VOLT = new THREE.Color(0xb9ec12), WHITE = new THREE.Color(0xf7f8f4), PALE = 0xe6ee72, DARK = 0x23262a, CREAM = 0xf3efdf;
    // Perfis medidos em foto: [x, topo, base, meia largura], com o chão em y = 0
    const UPPER = [
        [-12.6, 9, 4.6, 2], [-11.8, 11.2, 4.4, 2.9], [-10, 10.2, 4.2, 3.4], [-8.2, 9.2, 4, 3.6], [-6.2, 10.4, 3.9, 3.6], [-4.3, 11.4, 3.7, 3.5], [-1.3, 10.5, 3.3, 3.6],
        [1.6, 9.4, 3.1, 3.9], [4.5, 8.4, 3, 4.3], [8.9, 7, 3, 4.6], [12.2, 6, 3.5, 3.7], [13.5, 5.4, 3.9, 2.5], [14, 4.9, 4.2, 1.3],
    ];
    const FOAM = [
        [-14.6, 5.5, 5.1, 0.7], [-13, 5.3, 2.9, 2.8], [-11.8, 5, 1.2, 3.9], [-9, 4.7, 0.2, 4.4], [-5, 4.3, 0, 4.2], [0, 3.8, 0, 4], [4, 3.5, 0.05, 4.6],
        [7.5, 3.4, 0.45, 5], [10.6, 3.8, 1.4, 4.5], [13, 4.6, 3, 3], [14.3, 4.9, 4.1, 1.2],
    ];
    const rings = (profile) => profile.map(([x, top, base, half]) => [x, (top + base) / 2, (top - base) / 2, half]);
    const LOW = 5.8;        // desce o conjunto para o centro ficar na origem
    s.add(loft(rings(UPPER), 18, 2.2), (x) => WHITE.clone().lerp(VOLT, Math.min(1, Math.max(0, (x + 8) / 15))), { y: -LOW, vary: 0.025 });
    s.add(loft(rings(FOAM), 18, 3), (x, y) => (x < -1 && y + LOW > 3.4 ? VOLT : x < -1 ? WHITE : PALE), { y: -LOW });
    s.add(loft([[-1, 0, 0.3, 3.7], [4, 0, 0.35, 4.4], [7.5, 0.4, 0.4, 4.8], [10.6, 1.3, 0.45, 4.4], [13, 2.9, 0.5, 2.9], [14.6, 4.3, 0.4, 1]], 12, 3), DARK, { y: -LOW });      // sola

    s.add(ball, 0x59625f, { x: -8.1, y: 9.5 - LOW, sx: 3.1, sy: 0.65, sz: 2.3 });       // boca do tênis
    s.add(cube, VOLT, { x: -12.4, y: 10.6 - LOW, sx: 0.7, sy: 1.8, sz: 1.8, rz: -0.35 });     // puxador do calcanhar
    // Cadarço cruzado e ilhoses claros
    for (let i = 0; i < 5; i++) {
        const x = -2.8 + i * 1.75, y = 11 - i * 0.62 - LOW;
        SIDES.forEach(d => {
            s.bar([x - 0.5, y, d * 1.9], [x + 0.9, y - 0.2, -d * 1.9], 0.36, CREAM, 5);
            s.add(cube, CREAM, { x: x + 0.1, y: y - 0.75, z: d * 2.35, sx: 1.2, sy: 0.7, sz: 0.6, rz: -0.34, rx: d * 0.7 });
        });
    }
    // Faixa lateral escura que sobe do bico ao calcanhar, colada na superfície
    const sideZ = (x, y) => Math.max(...[UPPER, FOAM].map(profile => {
        const n = profile.findIndex(p => p[0] > x), p = profile[n - 1], q = profile[n], t = (x - p[0]) / (q[0] - p[0]);
        const [top, base, half] = [1, 2, 3].map(k => p[k] + (q[k] - p[k]) * t), v = (y - (top + base) / 2) / ((top - base) / 2);
        return Math.abs(v) < 1 ? half * (1 - Math.abs(v) ** 2.2) ** (1 / 2.2) : 0;
    }));
    SIDES.forEach(d => s.add(sheet((u, v) => {
        const x = 7.6 - u * 17.4, base = 4.05 + u ** 1.5 * 4, y = base + v * 2.5 * Math.sin(Math.PI * (0.12 + u * 0.88));
        return [x, y - LOW, d * (sideZ(x, y) + 0.22)];
    }, 22, 3), DARK));
    return paint(s);
}

// ── Ray Conniff: cabelo prateado liso que cobre as orelhas, franja de lado, barba branca cheia e sorriso ──
function rayConniff() {
    const s = new Sculpt(), hex = (n) => new THREE.Color(n), clamp = (t) => Math.min(1, Math.max(0, t));
    const SKIN = hex(0xe6a07c), FLUSH = hex(0xdb7a5e), BEARD = hex(0xffffff).multiplyScalar(1.25), BEARD_SHADE = hex(0xe2e5e8);
    // ang = giro em torno da cabeça (0 = frente), y = altura, k = afastamento da pele
    const RX = 7.7, RY = 12.3, RZ = 8.1;
    const skull = (ang, y, k = 1) => {
        const r = Math.sqrt(Math.max(0, 1 - (y / RY) ** 2)) ** 0.86 * k;
        return [Math.sin(ang) * r * RX, y, Math.cos(ang) * r * RZ];
    };
    s.add(sheet((u, v) => skull((u - 0.5) * Math.PI * 2, Math.cos(v * Math.PI) * RY), 40, 28), (x, y) =>
        SKIN.clone().lerp(FLUSH, clamp(1.25 - Math.hypot(Math.abs(x) - 4.4, (y + 1.6) * 0.9) / 2.6) * 0.75), { vary: 0.015 });
    // Barba cheia: sobe pelas laterais até as têmporas e fecha embaixo do nariz
    const beard = (u, v, k = 1.1) => {
        const ang = (u - 0.5) * 3.7, top = -4.6 + 5.8 * clamp(Math.abs(ang) / 1.15) ** 2.2, y = top + (-12.2 - top) * v;
        const [x, , z] = skull(ang, y, k);
        return [x, y * (1 + 0.07 * v), z + 0.25 * v];
    };
    const whisker = () => BEARD.clone().lerp(BEARD_SHADE, s._random() * 0.8);
    s.add(sheet((u, v) => beard(u, v), 44, 14), whisker);
    s.add(sheet((u, v) => beard(u, 0, 0.98 + v * 0.12), 44, 1), BEARD);         // espessura na borda de cima

    // Cabelo: capacete liso, do alto da cabeça até a altura da boca nos lados; na frente, a franja desce em diagonal
    const hem = (ang) => {
        const a = Math.atan2(Math.sin(ang), Math.cos(ang)), side = Math.abs(a);
        return side < 0.8 ? 5.4 - (a + 0.8) * 1.7 : side < 1.02 ? -3.5 : -6.6;
    };
    const hair = (u, v, k = 1) => {
        const ang = (u - 0.5) * Math.PI * 2, y = 13.2 - (13.2 - hem(ang)) * v ** 1.8;
        const r = y > 1 ? Math.sqrt(Math.max(0, 1 - ((y - 1) / 12.2) ** 2)) : 1 - ((1 - y) / 22) ** 1.6;
        return [Math.sin(ang) * r * 9.8 * k, y, (Math.cos(ang) * r * 9.6 - 0.7) * k];
    };
    // Mechas: o tom muda ao longo da volta, e escorre na diagonal na franja
    const strand = (x, y, z) => {
        const a = Math.atan2(x, z) * 11 + (z > 3 ? y * 0.8 : y * 0.12), n = Math.sin(a) * 0.5 + Math.sin(a * 2.7 + 1) * 0.3 + Math.sin(a * 5.1) * 0.2;
        return hex(0xa3abb3).lerp(hex(n > 0 ? 0xdfe4e8 : 0x6f7880), Math.abs(n) * 0.95);
    };
    s.add(sheet((u, v) => hair(u, v), 76, 12), strand);
    s.add(sheet((u, v) => hair(u, 1, 1 - v * 0.14), 76, 1), 0x7b848c);        // espessura das pontas

    SIDES.forEach(d => {
        // Olhos pequenos e apertados pelo sorriso: a bochecha sobe por baixo. Sobrancelhas claras, em arco
        s.add(ball, 0xffffff, { x: d * 3.05, y: 0.8, z: 7.1, sx: 1.4, sy: 0.75, sz: 0.7 });
        s.add(ball, 0x4f7da6, { x: d * 2.95, y: 0.85, z: 7.68, sx: 0.74, sy: 0.72, sz: 0.35 });
        s.add(ball, 0x14202b, { x: d * 2.95, y: 0.85, z: 7.98, s: 0.4 });
        s.add(ball, 0xffffff, { x: d * 2.95 - 0.25, y: 1.1, z: 8.25, s: 0.16 });
        s.add(ball, SKIN, { x: d * 3.1, y: 1.72, z: 7.15, sx: 1.8, sy: 0.55, sz: 0.95, rz: d * 0.04 });
        s.add(ball, SKIN, { x: d * 3.4, y: -0.35, z: 6.9, sx: 1.9, sy: 0.65, sz: 1, rz: d * 0.16 });
        s.tube([[d * 1.4, 2.7, 8], [d * 2.9, 3.35, 7.75], [d * 4.8, 2.9, 6.5]], 0.42, 0xcdbfae, 8, 5);
        s.add(ball, SKIN.clone().lerp(FLUSH, 0.55), { x: d * 4.1, y: -1.9, z: 6, sx: 2, sy: 1.6, sz: 1.2 });               // maçã do rosto
        s.add(ball, 0xde8465, { x: d * 1.15, y: -3.2, z: 8.3, sx: 0.75, sy: 0.65, sz: 0.8 });           // asas do nariz
        s.add(ball, whisker, { x: d * 1.7, y: -4.95, z: 8.6, sx: 2.3, sy: 0.95, sz: 1.2, rz: -d * 0.12 });       // bigode
    });
    s.add(ball, 0xdf8c6c, { y: -1.5, z: 8.2, sx: 1.1, sy: 2.5, sz: 1.1 });
    s.add(ball, 0xdf8060, { y: -2.9, z: 8.9, sx: 1.2, sy: 1, sz: 1.1 });
    // Sorriso aberto: fileira de dentes em meia-lua e o lábio de baixo
    const smile = (t) => [t * 2.5, -5.9 - 1.35 * (1 - t * t), 9.1 - 0.9 * t * t];
    s.add(sheet((u, v) => { const [x, y, z] = smile(u * 2 - 1); return [x, -5.6 + (y + 5.6) * v, z]; }, 12, 1), 0xffffff);
    s.tube([-1, -0.6, -0.2, 0.2, 0.6, 1].map(smile), 0.3, 0xc8705f, 16, 5);
    return paint(s);
}

// ── Cabeça da gatinha branca de laço vermelho ──
function kittyHead() {
    const s = new Sculpt(), WHITE = 0xffffff, RED = 0xe3172a, BLACK = 0x17171b;
    s.add(fine, WHITE, { y: -1, sx: 12.6, sy: 9.4, sz: 7.6 });
    SIDES.forEach(d => {
        s.add(new THREE.ConeGeometry(5, 9, 14), WHITE, { x: d * 7.7, y: 5.8, sz: 0.66, rz: -d * 0.4 });
        s.add(ball, BLACK, { x: d * 5.6, y: -2, z: 6.5, sx: 0.95, sy: 1.6, sz: 0.7 });
        [0.16, 0, -0.16].forEach((a, i) => s.add(cube, BLACK, { x: d * 11.8, y: -0.8 - i * 1.7, z: 3.4, sx: 5.2, sy: 0.38, sz: 0.38, rz: d * a, ry: d * 0.35 }));
    });
    s.add(ball, 0xf6c21c, { y: -3.9, z: 7, sx: 1.3, sy: 0.9, sz: 0.8 });
    // Laço na orelha
    const bow = { x: 7, y: 6.4, z: 3.6 };
    SIDES.forEach(d => s.add(ball, RED, { x: bow.x + d * 3.4, y: bow.y - d * 1.3, z: bow.z, sx: 3.1, sy: 3.3, sz: 1.9, rz: -0.38 }));
    s.add(ball, 0xf0303f, { ...bow, z: bow.z + 0.9, s: 1.8 });
    return paint(s);
}

// ── Novelo de lã: voltas de fio em várias direções, agulha atravessada e a ponta solta ──
function yarnBall() {
    const s = new Sculpt(), PINKS = [0xf0379a, 0xdb2082, 0xff62b4, 0xc91a76], R = 8.2;
    s.add(ball, 0xb01266, { s: R - 0.2 });
    // Como um novelo de verdade: voltas completas em direções sorteadas, cada uma um pouco por cima das anteriores
    for (let i = 0; i < 26; i++) {
        s.add(new THREE.TorusGeometry(R + i * 0.034, 0.95, 4, 22), PINKS[i % 4], { rx: s._random() * Math.PI, ry: s._random() * Math.PI });
    }
    s.bar([-15, 4.4, 4], [14.4, -3.6, -3], 0.75, 0xb9bdc6, 7, 0.45);
    s.add(ball, 0x9da2ac, { x: -15.2, y: 4.45, z: 4.05, s: 1.7 });
    s.tube([[4, -8, 3], [7.5, -9.8, 4], [10.5, -8.2, 4.4], [13, -9.8, 3.6]], 0.8, PINKS[0], 16, 5);
    return paint(s);
}

// ── Ás de espadas: carta de cantos redondos, com o naipe em relevo e o verso azul ──
function aceOfSpades() {
    const s = new Sculpt(), W = 18.5, H = 26, R = 1.8, T = 0.9;
    const rounded = (w, h, r) => {
        const sh = new THREE.Shape(), x = -w / 2, y = -h / 2;
        sh.moveTo(x + r, y); sh.lineTo(x + w - r, y); sh.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
        sh.lineTo(x + w, y + h - r); sh.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
        sh.lineTo(x + r, y + h); sh.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
        sh.lineTo(x, y + r); sh.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
        return sh;
    };
    const slab = (shape, depth) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 5 });
    s.add(slab(rounded(W, H, R), T), 0xffffff, { z: -T / 2 });
    const spade = new THREE.Shape();
    spade.moveTo(0, 6.4); spade.bezierCurveTo(1.6, 3.4, 6, 1.4, 6, -2); spade.bezierCurveTo(6, -5, 2.2, -5.6, 0.7, -3);
    spade.quadraticCurveTo(1, -5.6, 2.6, -6.6); spade.lineTo(-2.6, -6.6); spade.quadraticCurveTo(-1, -5.6, -0.7, -3);
    spade.bezierCurveTo(-2.2, -5.6, -6, -5, -6, -2); spade.bezierCurveTo(-6, 1.4, -1.6, 3.4, 0, 6.4);
    const INK = 0x16171c, front = T / 2;
    s.add(slab(spade, 0.45), INK, { z: front });
    // "A" e naipe pequenos nos dois cantos, um de cabeça para baixo
    [0, Math.PI].forEach(rz => {
        const at = (x, y) => ({ x: x * Math.cos(rz) - y * Math.sin(rz), y: x * Math.sin(rz) + y * Math.cos(rz), rz, z: front });
        s.add(slab(spade, 0.35), INK, { ...at(-6.9, 5.7), sx: 0.24, sy: 0.24 });
        [[-0.75, 0.32], [0.75, -0.32]].forEach(([dx, tilt]) => { const o = at(-6.9 + dx * 0.8, 9.8); s.add(cube, INK, { ...o, rz: rz - tilt, sx: 0.6, sy: 3.6, sz: 0.7 }); });
        s.add(cube, INK, { ...at(-6.9, 9.1), sx: 1.5, sy: 0.5, sz: 0.7 });
    });
    // Verso
    s.add(slab(rounded(W - 2.4, H - 2.4, 1), 0.3), 0x1f4f9c, { z: -front - 0.3 });
    for (let y = -9; y <= 9; y += 4.5) for (let x = -5.2; x <= 5.2; x += 5.2) s.add(cube, 0xf4f6fa, { x, y, z: -front - 0.35, sx: 2, sy: 2, sz: 0.4, rz: Math.PI / 4 });
    return paint(s);
}

// ── Bola de futebol clássica: 12 pentágonos pretos e 20 hexágonos brancos (icosaedro truncado) ──
function soccerBall() {
    const s = new Sculpt(), R = 11;
    const ico = new THREE.IcosahedronGeometry(1, 0).attributes.position, tips = [];
    for (let i = 0; i < ico.count; i++) {
        const v = new THREE.Vector3().fromBufferAttribute(ico, i).normalize();
        if (!tips.some(t => t.distanceTo(v) < 0.01)) tips.push(v);
    }
    const near = (v) => tips.filter(t => t !== v && t.distanceTo(v) < 1.2);
    const third = (a, b) => a.clone().lerp(b, 1 / 3).normalize();
    const panel = (corners, color) => {
        const c = corners.reduce((sum, v) => sum.add(v), new THREE.Vector3()).normalize();
        const ref = corners[0].clone().sub(c), side = new THREE.Vector3().crossVectors(c, ref);
        const angle = (v) => Math.atan2(v.clone().sub(c).dot(side), v.clone().sub(c).dot(ref));
        const ordered = [...corners].sort((a, b) => angle(a) - angle(b));
        const pos = [], N = 4;
        // Encolhe um pouco cada gomo: a esfera escura de baixo aparece como costura
        const at = (a, b, i, j) => {
            const u = i / N, w = i ? j / i : 0, edge = a.clone().lerp(b, w);
            return c.clone().lerp(edge, u * 0.955).normalize().multiplyScalar(R);
        };
        ordered.forEach((a, k) => {
            const b = ordered[(k + 1) % ordered.length];
            for (let i = 0; i < N; i++) for (let j = 0; j <= i; j++) {
                pos.push(...at(a, b, i, j), ...at(a, b, i + 1, j), ...at(a, b, i + 1, j + 1));
                if (j < i) pos.push(...at(a, b, i, j), ...at(a, b, i + 1, j + 1), ...at(a, b, i, j + 1));
            }
        });
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        s.add(g, color);
    };
    s.add(fine, 0x3a3d42, { s: R * 0.975 });
    tips.forEach(v => panel(near(v).map(n => third(v, n)), 0x17181c));
    tips.forEach((a, i) => tips.forEach((b, j) => tips.forEach((c, k) => {
        if (i < j && j < k && a.distanceTo(b) < 1.2 && b.distanceTo(c) < 1.2 && a.distanceTo(c) < 1.2) {
            panel([third(a, b), third(b, a), third(b, c), third(c, b), third(c, a), third(a, c)], 0xffffff);
        }
    })));
    return paint(s);
}

// ── Niguiri de salmão: bolinho de arroz com a fatia listrada por cima ──
function salmonNigiri() {
    const s = new Sculpt(), rnd = () => s._random();
    s.add(loft([[-10.8, -3.4, 1.8, 2.6], [-9.8, -3.3, 3.6, 4.6], [-5, -3, 4.3, 5.5], [5, -3, 4.3, 5.5], [9.8, -3.3, 3.6, 4.6], [10.8, -3.4, 1.8, 2.6]], 16, 2.6), 0xf6f1e2);
    // Grãos de arroz na superfície
    for (let i = 0; i < 190; i++) {
        const a = rnd() * Math.PI * 2, x = (rnd() - 0.5) * 20.4, c = Math.cos(a), k = 1 - Math.abs(x / 10.8) ** 5 * 0.4;
        if (c > 0.4) continue;
        s.add(grain, rnd() > 0.45 ? 0xffffff : 0xf1ead8, { x, y: -3 + c * 4.3 * k, z: Math.sin(a) * 5.5 * k, sx: 1.15, sy: 0.6, sz: 0.6, rx: rnd() * 3, ry: rnd() * 3, rz: rnd() * 3 });
    }
    // Fatia de salmão: folha que cobre o arroz, mais baixa nas pontas, com as linhas claras de gordura na diagonal
    const fold = (u, v, lift) => {
        const t = u * 2 - 1, a = (v * 2 - 1) * 1.18, width = 6.4 * (1 - Math.abs(t) ** 6 * 0.3) + lift * 0.5;
        return [t * (12.6 + lift * 0.3), 3.2 * Math.cos(a) - 0.6 - Math.abs(t) ** 2.6 * 4.4 + lift, Math.sin(a) * width];
    };
    const flesh = (x, y, z) => ((((x + z * 0.75) % 4.4) + 4.4) % 4.4 < 0.75 ? 0xffd9bf : 0xfb6a2f);
    s.add(sheet((u, v) => fold(u, v, 1.7), 56, 9), flesh, { vary: 0.03 });
    s.add(sheet((u, v) => fold(u, v, 0), 24, 8), 0xe4561f);
    [0, 1].forEach(v => s.add(sheet((u, w) => { const a = fold(u, v, 0), b = fold(u, v, 1.7); return a.map((n, k) => n + (b[k] - n) * w); }, 40, 1), 0xf2622a));
    [0, 1].forEach(u => s.add(sheet((v, w) => { const a = fold(u, v, 0), b = fold(u, v, 1.7); return a.map((n, k) => n + (b[k] - n) * w); }, 12, 1), 0xf2622a));
    return paint(s);
}

// ── Sapatilha de ponta: oca, de cetim rosa, com viés em volta da abertura, bico quadrado e fitas largas ──
function balletShoe() {
    const s = new Sculpt(), SATIN = new THREE.Color(0xf6b0c3), SHEEN = new THREE.Color(0xffe6ec), BINDING = 0xe98fa9, RIBBON = 0xffc4d2;
    // Calcanhar em -x, bico em +x, sola em -y. Perfil medido em foto de cima: [x, meia largura, topo, base]
    const PROFILE = [
        [-13, 1.4, 2.6, -1.4], [-12.5, 2.7, 3.4, -2.3], [-10.8, 3.6, 3.6, -2.8], [-6, 3.9, 3, -2.9], [-1, 4.5, 2.7, -2.8], [4, 4.8, 3, -2.8],
        [8, 4.6, 3, -2.8], [11, 3.9, 2.5, -2.5], [12.7, 3.3, 2, -2.1], [13.2, 2.9, 1.6, -1.7],
    ];
    const LAST = PROFILE.length - 1, X0 = PROFILE[0][0], X1 = PROFILE[LAST][0];
    const at = (x) => {
        let i = 0;
        while (i < LAST - 1 && PROFILE[i + 1][0] < x) i++;
        const p = PROFILE[i], q = PROFILE[i + 1], t = (x - p[0]) / (q[0] - p[0]);
        return [1, 2, 3].map(k => p[k] + (q[k] - p[k]) * t);
    };
    // Abertura oval, do calcanhar até pouco depois do meio; zero onde o cetim fecha por cima
    const opening = (x) => 0.86 * Math.max(0, 1 - Math.abs((x + 4.4) / 7.9) ** 2.6) ** (1 / 2.6);
    const wall = (x, v, k) => {
        const [half, top, base] = at(x), from = Math.asin(opening(x)), a = from + (Math.PI * 2 - from * 2) * v;
        const bend = (n) => Math.sign(n) * Math.abs(n) ** (2 / 2.5);
        return [x * (k < 1 ? 0.97 : 1), (top + base) / 2 + bend(Math.cos(a)) * (top - base) / 2 * k, bend(Math.sin(a)) * half * k];
    };
    const along = (u) => X0 + (X1 - X0) * u, shoe = new Sculpt();
    // Brilho do cetim: uma faixa clara no peito do pé, como na foto
    shoe.add(sheet((u, v) => wall(along(u), v, 1), 40, 22), (x, y, z) => SATIN.clone().lerp(SHEEN, y > 0 && x > 2 ? Math.max(0, 1 - Math.abs(z + 1.2) / 2) * 0.85 : 0), { vary: 0.02 });
    shoe.add(sheet((u, v) => wall(along(u), v, 0.9), 34, 18), 0xeadff0);                                  // forro lilás claro
    [X0, X1].forEach(x => shoe.add(sheet((u, v) => { const [, y, z] = wall(x, v, 1), c = (at(x)[1] + at(x)[2]) / 2; return [x, c + (y - c) * u, z * u]; }, 1, 22), x > 0 ? SHEEN : SATIN));
    shoe.add(ball, 0xdccdb0, { x: -4.2, y: -1.7, sx: 7.8, sy: 0.5, sz: 2.9 });                            // palmilha
    shoe.add(ball, 0xe6d3b8, { x: -1, y: -2.8, sx: 9.4, sy: 0.45, sz: 2.3 });                             // sola de couro
    // Viés em volta da abertura e o lacinho do cordão
    const rim = [];
    for (let i = 0; i < 14; i++) rim.push(wall(-12.25 + 15.7 * i / 13.5, 0, 1.01));
    const back = rim.slice(1, -1).reverse().map(([x, y, z]) => [x, y, -z]);
    shoe.tube([...rim, ...back], 0.42, BINDING, 60, 5, true);
    SIDES.forEach(d => shoe.tube([[3.6, 3, 0], [4.6, 3.7, d * 1.3], [5.4, 3.3, d * 1.9], [4.4, 3.1, d * 0.6]], 0.22, BINDING, 10, 4));

    // Fitas de cetim: faixas planas que saem das laterais do calcanhar
    const ribbon = (points, across) => {
        const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
        shoe.add(sheet((u, v) => { const p = curve.getPoint(u), k = (v - 0.5) * 2.1; return [p.x + across[0] * k, p.y + across[1] * k, p.z + across[2] * k]; }, 26, 1),
            (x, y, z) => new THREE.Color(RIBBON).lerp(SHEEN, 0.5 + 0.5 * Math.sin(x * 1.3 + z)));
    };
    ribbon([[-7.4, 1.4, 3.9], [-8.4, 4.4, 5.2], [-11.6, 5.6, 4.4], [-14.6, 4, 7], [-13.2, 2.6, 10.6], [-8.6, 2.4, 12], [-5.4, 1.2, 10.2], [-1.4, 1, 11.6]], [0.75, 0.2, 0.6]);
    ribbon([[-7.4, 1.4, -3.9], [-8, 4.6, -5.4], [-11.8, 6, -4.6], [-14.4, 4.4, -1.2], [-17.4, 3, -3.4], [-15.4, 2.2, -7.6], [-11, 2, -8.8]], [0.75, 0.2, -0.6]);

    // Abertura virada para a frente e bico para baixo, como na ponta
    const g = shoe.build().rotateX(1.12).rotateZ(-0.98).translate(-1.6, -2.4, 0).scale(0.92, 0.92, 0.92);
    g.deleteAttribute('normal');
    g.computeVertexNormals();
    return { geometry: g, material: paint(s).material };
}

// ── Mini capacete de futebol americano: casco vermelho, faixa azul com filetes brancos e grade branca projetada ──
function footballHelmet() {
    const s = new Sculpt(), RED = 0xd9202c, BLUE = 0x2136b0, WHITE = 0xffffff, LINING = 0xc9ced8;
    const CX = -1, CY = 1, RX = 12.4, RY = 11.4, RZ = 10;
    // Casco em fatias ao longo da largura (z), cada uma um arco da testa (+x), por cima, até a nuca. Assim a borda da abertura e
    // as faixas saem retas. Nas laterais o arco dá a volta inteira e é aparado na frente: a proteção das orelhas e do queixo
    const slices = [-1, -0.95, -0.86, -0.76, -0.66, -0.56, -0.4, -0.22, -0.15, -0.085, 0.085, 0.15, 0.22, 0.4, 0.56, 0.66, 0.76, 0.86, 0.95, 1];
    const shellPoint = (z, v, k) => {
        const side = Math.min(1, Math.max(0, (Math.abs(z) - 0.58) / 0.1));
        const from = 22 - side * 62, to = 230 + side * 90, a = (from + (to - from) * v) * Math.PI / 180, r = Math.sqrt(1 - z * z * 0.985);
        const y = CY + Math.sin(a) * r * RY * k, limit = y > 6 ? 99 : y > 3 ? 4.6 + (y - 3) * 1.3 : 4.6 + Math.max(0, -1 - y) * 0.5;
        return [side ? Math.min(CX + Math.cos(a) * r * RX * k, limit) : CX + Math.cos(a) * r * RX * k, y, z * RZ * k];
    };
    for (let n = 0; n < slices.length - 1; n++) {
        const za = slices[n], zb = slices[n + 1], mid = Math.abs((za + zb) / 2);
        const strip = (k) => sheet((u, v) => shellPoint(za + (zb - za) * u, v, k), 1, 28);
        s.add(strip(1), mid < 0.08 ? BLUE : mid < 0.15 ? RED : mid < 0.22 ? WHITE : RED);
        s.add(strip(0.92), LINING);
        s.add(sheet((u, v) => shellPoint(za + (zb - za) * u, 0, 0.92 + v * 0.08), 1, 1), RED);        // borda da abertura
    }

    // Adesivo colado na curva do casco: subdivide a figura e projeta cada ponto na superfície
    const drape = (points, color, d, lift, x0, y0, size) => {
        const sh = new THREE.Shape();
        points.forEach(([x, y], n) => (n ? sh.lineTo(x, y) : sh.moveTo(x, y)));
        const flat = new THREE.ShapeGeometry(sh).toNonIndexed().attributes.position;
        let tris = [];
        for (let n = 0; n < flat.count; n += 3) tris.push([0, 1, 2].map(k => [flat.getX(n + k), flat.getY(n + k)]));
        const half = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        for (let pass = 0; pass < 2; pass++) tris = tris.flatMap(([a, b, c]) => { const ab = half(a, b), bc = half(b, c), ca = half(c, a); return [[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]]; });
        const pos = tris.flat().flatMap(([px, py]) => {
            const x = x0 + px * size, y = y0 + py * size;
            return [x, y, d * (RZ * Math.sqrt(Math.max(0, 1 - ((x - CX) / RX) ** 2 - ((y - CY) / RY) ** 2)) + lift)];
        });
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        s.add(g, color);
    };
    // Bisão simplificado, de desenho próprio (não é o emblema do time), com contorno branco
    const BISON = [
        [-6, 0.2], [-4.6, 1.7], [-2.2, 2.4], [-0.2, 4], [1.8, 4.7], [3.6, 3.9], [4.8, 2.2], [6, 0.6], [6.1, -1], [4.9, -2], [4.2, -3], [3.5, -1.6], [2.6, -1.8],
        [2.9, -4.2], [1.9, -4.2], [1, -1.9], [-1.6, -1], [-3.2, -1.4], [-2.9, -4.1], [-3.9, -4.1], [-4.9, -1.9], [-5.4, -0.9], [-6.6, -2.2], [-6.9, -1.9],
    ];
    const grown = (pts, m) => pts.map(([x, y]) => { const l = Math.hypot(x, y - 0.6) || 1; return [x + x / l * m, y + (y - 0.6) / l * m]; });
    SIDES.forEach(d => {
        drape(grown(BISON, 0.75), WHITE, d, 0.16, -3.6, 4, 1.02);
        drape(BISON, BLUE, d, 0.32, -3.6, 4, 1.02);
        drape([[3.7, 1.2], [5.5, 2.9], [5, 0.7]], WHITE, d, 0.46, -3.6, 4, 1.02);                       // chifre
        drape([[-2.6, 1.1], [2.4, 0.2], [1.8, -1.9], [-0.2, -2]], 0x2a2d35, d, 0.2, -1.6, -3.4, 1);        // furo da orelha
        // Tiras do queixo e presilhas
        s.tube([[-0.5, -0.6, d * 9.9], [3, -1.9, d * 9.3], [6.4, -4.2, d * 7.6], [9.6, -7, d * 4.4]], 0.6, 0xf1f1ee, 12, 5);
        s.tube([[-4, -7.4, d * 7], [1, -8, d * 6.9], [6, -8.4, d * 5.8], [9.8, -7.8, d * 3.6]], 0.6, 0xf1f1ee, 12, 5);
        s.add(cube, 0xaab0b8, { x: 0.6, y: -1, z: d * 10, sx: 1.6, sy: 1.9, sz: 0.7, rz: -0.35 });
        s.add(cube, 0xdfe5ea, { x: 10.2, y: 6.4, z: d * 2.6, sx: 2.4, sy: 1.5, sz: 1.6, rz: -0.9 });       // presilha da grade
    });
    s.add(ball, 0xf1f1ee, { x: 10.6, y: -7.6, sx: 1.6, sy: 2, sz: 4 });                                    // queixeira
    s.tube([[-3.6, -7.4, 7.6], [-8, -7, 5.4], [-9.8, -6.8, 0], [-8, -7, -5.4], [-3.6, -7.4, -7.6]], 0.95, 0xf4f4f2, 20, 5);        // borda da nuca

    // Grade: três barras que saem das laterais e se projetam à frente, e os montantes
    const both = (pts) => s.tube([...pts, ...pts.slice(0, -1).reverse().map(([x, y, z]) => [x, y, -z])], 0.72, WHITE, 34, 6);
    both([[4.8, -1.4, 8.7], [6.6, 3.2, 8], [10.4, 4.8, 5.6], [13, 5, 2.4], [13.4, 5, 0]]);
    both([[4.8, -1.4, 8.7], [8, -3.6, 8.2], [13, -2.4, 6], [16.2, -1.4, 2.8], [16.8, -1.3, 0]]);
    both([[4.6, -4.8, 8.6], [7.6, -7.6, 8], [12.6, -8, 5.8], [15.4, -7.6, 2.6], [15.9, -7.5, 0]]);
    SIDES.forEach(d => {
        s.tube([[10, 4.7, d * 5.9], [11.4, 0.6, d * 6.5], [12, -2.7, d * 6.5], [12, -7.9, d * 6.1]], 0.68, WHITE, 14, 6);
        s.bar([16, -1.4, d * 3], [15.2, -7.6, d * 2.9], 0.66, WHITE);
    });

    const g = s.build().translate(-2.4, 0.4, 0).scale(0.9, 0.9, 0.9);
    return { geometry: g, material: paint(new Sculpt()).material };
}

export const SCULPTED_ITEMS = {
    item_accordion: accordion,
    item_shoe: runningShoe,
    item_rayconniff: rayConniff,
    item_kitty: kittyHead,
    item_yarn: yarnBall,
    item_spade: aceOfSpades,
    item_soccerball: soccerBall,
    item_sushi: salmonNigiri,
    item_ballet: balletShoe,
    item_helmet: footballHelmet,
};
