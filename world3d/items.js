// Itens esculpidos, um por chave de textura do Collectibles.js. Medidas em px do jogo (~26 de largura), com a frente em +z
// e o centro na origem, porque balançam em torno dele. Uns dez aparecem juntos: manter cada um abaixo de 5 mil triângulos. Formas e cores do objeto real, no estilo facetado do cenário.
import * as THREE from '../vendor/three-0.185.0/three.module.min.js';
import { Sculpt, loft } from './sculpt.js';

const cube = new THREE.BoxGeometry(1, 1, 1);
const ball = new THREE.IcosahedronGeometry(1, 2);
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

// ── Sanfona: duas caixas vermelhas, fole aberto em leque, teclado de um lado e botões do outro ──
function accordion() {
    const s = new Sculpt(), RED = 0xd3202b, DARK = 0x8e1018, CHROME = 0xd9dde3;
    const FOLDS = 9;
    for (let i = 0; i < FOLDS; i++) {
        const t = i / (FOLDS - 1) - 0.5, big = i % 2 === 0;
        s.add(cube, big ? 0x2a2a30 : 0x55555e, { x: t * 11, y: -Math.abs(t) * 1.2 + 0.4, sx: 1.35, sy: big ? 19 : 17, sz: big ? 11 : 9.4, rz: -t * 0.3 });
    }
    SIDES.forEach(d => {
        const o = { x: d * 9, y: -0.5, rz: -d * 0.16 };
        s.add(cube, RED, { ...o, sx: 6, sy: 21, sz: 12 });
        s.add(cube, CHROME, { ...o, x: d * 6.2, y: 0, sx: 0.7, sy: 20.6, sz: 12.3 });
        s.add(cube, DARK, { ...o, sx: 6.2, sy: 1, sz: 12.2, y: 7.6 });
    });
    // Teclado de piano à esquerda, saltado para a frente
    s.add(cube, RED, { x: -13.4, y: -1.2, z: 2.2, sx: 3.6, sy: 20, sz: 9, rz: 0.16 });
    for (let i = 0; i < 9; i++) {
        const y = 7.4 - i * 2.05, x = -13.2 - y * 0.16;
        s.add(cube, 0xffffff, { x, y: y - 0.6, z: 7, sx: 3.8, sy: 1.8, sz: 1.4, rz: 0.16 });
        if (i % 7 !== 2 && i % 7 !== 6) s.add(cube, 0x17171b, { x: x + 0.9, y: y - 1.6, z: 7.5, sx: 2, sy: 0.95, sz: 1.5, rz: 0.16 });
    }
    // Baixos à direita e a grade cromada
    for (let r = 0; r < 5; r++) SIDES.forEach(c => s.add(pill, 0xffffff, { x: 9.4 + c * 1.35 + (r - 2) * 0.55, y: -r * 2.9 + 5, z: 6.3, sx: 0.85, sy: 1, sz: 0.85, rx: Math.PI / 2 }));
    for (let i = 0; i < 4; i++) s.add(cube, CHROME, { x: -8.4 - i * 0.3, y: 4.6 - i * 2.6, z: 6.2, sx: 3.4, sy: 1, sz: 0.5, rz: 0.16 });
    return paint(s);
}

// ── Tênis de corrida: solado alto de espuma, cabedal branco, calcanhar e cadarço verdes ──
function runningShoe() {
    const s = new Sculpt(), WHITE = 0xffffff, GREEN = 0x74d822, FOAM = 0xdfe2e6;
    s.add(loft([
        [-13.8, -4.4, 1.6, 2.6], [-12.6, -4.9, 2.9, 4], [-7, -5.4, 3, 4.6], [0, -5.7, 2.5, 4.1], [6, -5.6, 2.4, 5], [10.4, -5, 2.1, 4.7], [13.2, -4.1, 1.5, 3.6], [14.4, -3.6, 0.8, 2],
    ], 16, 3), FOAM);
    const upper = loft([
        [-12.4, -0.6, 2.6, 2.2], [-11.4, 0.4, 4.7, 3.3], [-9, 0.3, 4.6, 3.8], [-6, 0, 4.1, 4], [-3, 0.1, 4.5, 4.1], [0, -0.5, 4, 4.1], [3, -1.3, 3.2, 4.2],
        [6.4, -2, 2.5, 4.4], [9.6, -2.3, 2.2, 4.2], [12, -2.6, 1.8, 3.3], [13.4, -2.9, 1.1, 2],
    ], 18, 2.3);
    s.add(upper, WHITE, { vary: 0.025 });
    s.add(loft([[-12.7, -0.8, 2.3, 2.2], [-11.7, -0.2, 3.7, 3.6], [-9, -1, 2.9, 4.1], [-7, -1.8, 1.7, 4.2], [-5.8, -2.2, 0.8, 4.1]], 16, 2.3), GREEN);      // contraforte
    s.add(ball, 0x3d4650, { x: -7.6, y: 4.1, sx: 3.6, sy: 0.9, sz: 2.6, rz: -0.06 });
    s.add(ball, GREEN, { x: -3.6, y: 5.4, sx: 1, sy: 2.6, sz: 2.4, rz: 0.5 });        // língua
    for (let i = 0; i < 4; i++) {
        const x = -1.7 + i * 2.1, y = 4.3 - i * 0.95;
        SIDES.forEach(d => s.bar([x - 0.8, y, d * 2.4], [x + 0.9, y - 0.4, -d * 2.4], 0.45, GREEN, 5));
    }
    SIDES.forEach(d => {
        s.tube([[-2.8, 5, d * 0.4], [-2.6, 7, d * 2.2], [-0.6, 6.6, d * 3.6], [-1, 4.4, d * 2.8]], 0.4, GREEN, 12, 5);
        s.tube([[-6, -2.6, d * 4.3], [-1, -0.4, d * 4.25], [4, -2.2, d * 4.5], [9.4, -3, d * 4.3]], 0.42, GREEN, 14, 5);
    });
    return paint(s);
}

// ── Cabeça de senhor sorridente: cabelo grisalho, barba branca cheia, olhos azuis ──
function beardedHead() {
    const s = new Sculpt(), SKIN = 0xe8a878, HAIR = 0x9ba0a6, BEARD = 0xf1f1ee;
    s.add(fine, SKIN, { y: 0.5, sx: 9, sy: 12, sz: 9.2 });
    s.add(ball, HAIR, { y: 5.6, z: -1.6, sx: 9.9, sy: 8.6, sz: 9.4, vary: 0.09 });
    s.add(ball, HAIR, { x: -2.2, y: 9.4, z: 4.8, sx: 6.6, sy: 3.4, sz: 4.4, rz: 0.22, vary: 0.09 });
    s.add(ball, HAIR, { x: 4.8, y: 8.8, z: 4, sx: 4.2, sy: 3.2, sz: 4.2, rz: -0.5, vary: 0.09 });
    s.add(ball, BEARD, { y: -7.4, z: 1.8, sx: 7.9, sy: 7, sz: 7.6, vary: 0.05 });
    SIDES.forEach(d => {
        s.add(ball, HAIR, { x: d * 8.7, y: 2.2, z: -0.5, sx: 1.6, sy: 5, sz: 4, vary: 0.08 });
        s.add(ball, BEARD, { x: d * 5.9, y: -4.2, z: 2.8, sx: 2.9, sy: 4.8, sz: 4.6, vary: 0.05 });
        s.add(ball, SKIN, { x: d * 9.3, y: 0, z: 0.4, sx: 1.2, sy: 2.2, sz: 1.5 });
        s.add(ball, BEARD, { x: d * 2.4, y: -2.9, z: 8.9, sx: 3, sy: 1.1, sz: 1.3, rz: d * 0.12 });       // bigode
        s.add(ball, 0xffffff, { x: d * 1.7, y: -4.9 + 0.25, z: 8.9, sx: 1.9, sy: 0.95, sz: 0.8, rz: d * 0.32 });      // sorriso
        s.add(ball, 0xb85a4e, { x: d * 1.8, y: -5.7, z: 8.7, sx: 2, sy: 0.55, sz: 0.8, rz: d * 0.36 });
        s.add(ball, 0xf0b288, { x: d * 5, y: -0.6, z: 7, sx: 2, sy: 1.6, sz: 1.4 });       // maçãs do rosto
        s.add(ball, 0xffffff, { x: d * 3.5, y: 2.4, z: 7.9, sx: 1.7, sy: 1.1, sz: 0.9 });
        s.add(ball, 0x3f7fc4, { x: d * 3.4, y: 2.4, z: 8.6, sx: 0.85, sy: 0.95, sz: 0.5 });
        s.add(ball, 0x15202c, { x: d * 3.4, y: 2.4, z: 9, s: 0.4 });
        s.add(cube, 0x8b8f94, { x: d * 3.6, y: 5, z: 8.2, sx: 3.8, sy: 0.9, sz: 0.9, rz: -d * 0.06, ry: d * 0.3 });
    });
    s.add(ball, 0xe09a6c, { y: -0.4, z: 9.4, sx: 1.7, sy: 2.6, sz: 1.8 });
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

// ── Sapatilha de ponta: cetim rosa, bico reto e fitas ──
function balletShoe() {
    const SATIN = 0xf88fbd, RIBBON = 0xff74b2, shoe = new Sculpt();
    shoe.add(loft([
        [-12.4, 0.2, 1.8, 2.2], [-11.4, 0.4, 3, 3.5], [-6, 0.1, 3, 3.8], [0, -0.2, 2.9, 4.1], [5, -0.3, 3.1, 4.2], [9, -0.3, 2.9, 3.8], [12.4, -0.2, 2.5, 3], [13, -0.2, 2.1, 2.6],
    ], 18, 2.5), (x) => (x > 11.5 ? 0xffc2dc : SATIN), { vary: 0.03 });
    // Abertura com o forro claro e a borda franzida
    shoe.add(ball, 0xffe3ea, { x: -4.4, y: 2.7, sx: 6.6, sy: 0.8, sz: 2.9 });
    shoe.add(ball, 0xe9aebf, { x: -2.4, y: 3.1, sx: 3.6, sy: 0.6, sz: 1.9 });
    shoe.add(new THREE.TorusGeometry(1, 0.1, 6, 28).rotateX(Math.PI / 2), 0xd94f91, { x: -4.4, y: 3, sx: 6.9, sy: 5, sz: 3.15 });
    shoe.add(loft([[-10, -3, 0.5, 1.6], [-3, -3.2, 0.5, 1.5], [6, -3.5, 0.5, 2.3], [9.6, -3.3, 0.5, 1.6]], 10), 0xd6a17e);      // sola de couro
    // Fitas costuradas no calcanhar
    [-1, 1].forEach(d => shoe.tube([
        [-9, 1.6, d * 3.5], [-12.6, 4.6, d * 5.6], [-15.4, 3.6, d * 1.6], [-13.4, 5.4, -d * 3.4], [-9.6, 5.2, -d * 7], [-11.6, 3.4, -d * 10.4], [-8.4, 2.6, -d * 12.4],
    ], 0.85, RIBBON, 34, 4));
    // Abertura virada para a frente e bico para baixo, como na ponta
    const g = shoe.build().rotateX(1.05).rotateZ(-0.95).translate(-1.4, -1.8, 0).scale(0.94, 0.94, 0.94);
    g.deleteAttribute('normal');
    g.computeVertexNormals();
    return { geometry: g, material: paint(new Sculpt()).material };
}

// ── Mini capacete de futebol americano: casco vermelho, faixa azul e branca, grade cinza ──
function footballHelmet() {
    const s = new Sculpt(), RED = 0xd01f30, BLUE = 0x1c3f94, WHITE = 0xffffff, STEEL = 0xaab2bd;
    // Casco em fatias ao longo da largura (z), cada uma um arco da testa, por cima, até a nuca. Assim a borda da abertura e a
    // faixa central saem retas. Nas laterais o arco dá a volta inteira e forma a proteção das orelhas
    const slices = [-1, -0.95, -0.85, -0.74, -0.64, -0.5, -0.35, -0.2, -0.1, 0.1, 0.2, 0.35, 0.5, 0.64, 0.74, 0.85, 0.95, 1];
    const shellPoint = (z, v, k) => {
        const side = Math.min(1, Math.max(0, (Math.abs(z) - 0.62) / 0.14));
        const from = 24 - side * 62, to = 222 + side * 100, a = (from + (to - from) * v) * Math.PI / 180, r = Math.sqrt(1 - z * z * 0.985);
        return [1 - Math.cos(a) * r * 12.4 * k, 1 + Math.sin(a) * r * 11.4 * k, z * 10 * k];
    };
    for (let n = 0; n < slices.length - 1; n++) {
        const za = slices[n], zb = slices[n + 1], mid = Math.abs((za + zb) / 2);
        const strip = (k) => sheet((u, v) => shellPoint(za + (zb - za) * u, v, k), 1, 26);
        s.add(strip(1), mid < 0.09 ? BLUE : mid < 0.18 ? WHITE : RED);
        s.add(strip(0.93), 0x20242e);                                     // forro
        s.add(sheet((u, v) => shellPoint(za + (zb - za) * u, 0, 0.93 + v * 0.07), 1, 1), WHITE);       // borda da abertura
    }
    SIDES.forEach(d => {
        s.add(pill, 0x20242e, { x: 1, y: 1, z: d * 9.75, sx: 1.7, sy: 0.7, sz: 1.7, rx: Math.PI / 2 });
        // Emblema simples: seta azul com contorno branco
        const mark = new THREE.Shape();
        mark.moveTo(-5.4, 0.6); mark.lineTo(0.6, 3.2); mark.lineTo(5.6, 1.6); mark.lineTo(2.2, 0.2); mark.lineTo(4.4, -2); mark.lineTo(-0.6, -1); mark.closePath();
        const flat = new THREE.ExtrudeGeometry(mark, { depth: 0.4, bevelEnabled: false });
        s.add(flat, WHITE, { x: 4.6, y: 5.4, z: d * 9.05 - 0.2, sx: 0.98, sy: 1.1, rx: -d * 0.42, ry: d * 0.26 });
        s.add(flat, BLUE, { x: 4.65, y: 5.5, z: d * 9.3 - 0.2, s: 0.8, rx: -d * 0.42, ry: d * 0.26 });
    });
    // Grade: três barras que contornam o rosto e duas verticais
    const arc = (y, reach, from = 8.6) => s.tube([[-1.6, y + 0.6, from], [-8, y, 7.4], [-12.4 - reach, y - 0.3, 3.4], [-12.9 - reach, y - 0.3, 0], [-12.4 - reach, y - 0.3, -3.4], [-8, y, -7.4], [-1.6, y + 0.6, -from]], 0.62, STEEL, 28, 6);
    arc(-1.4, 0); arc(-5, 0.9); arc(-8.4, 0.2, 7.6);
    [-3.2, 3.2].forEach(z => s.tube([[-10.8, 3.4, z], [-12.6, -1.4, z], [-13.2, -5, z], [-12.4, -8.7, z]], 0.6, STEEL, 14, 6));
    return paint(s);
}

export const SCULPTED_ITEMS = {
    item_accordion: accordion,
    item_shoe: runningShoe,
    item_rayconniff: beardedHead,
    item_kitty: kittyHead,
    item_yarn: yarnBall,
    item_spade: aceOfSpades,
    item_soccerball: soccerBall,
    item_sushi: salmonNigiri,
    item_ballet: balletShoe,
    item_helmet: footballHelmet,
};
