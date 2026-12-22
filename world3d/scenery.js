// Cenário low-poly de Águas de Lindóia, todo por código, nas mesmas posições (x) da pintura do visual 2D
// (assets/background2.png). Unidades e eixos: ver World3D.js.
//
// Tudo que é parado é fundido em poucas malhas com cor por vértice: são milhares de peças, e desenhar uma por uma
// seria pesado demais para celular.

const SIDEWALK_BACK = -30;    // a calçada vai daqui...
const SIDEWALK_FRONT = 62;    // ...até aqui (os pés aparecem perto de z = 35); depois só rua, para nada esconder a ação
const FAR_BACK = -1500;
const BURIED = -13;           // abaixo disto (rua e margem do lago) nada aparece
const CHUNK = 700;            // largura dos pedaços fundidos: o que está fora da tela não é desenhado

const C = {
    grass: 0x5fae35, grassFar: 0x4c9a3a, path: 0xd9c49a, stone: 0x8d8272, asphalt: 0x474b55,
    cream: 0xf3e2c0, timber: 0x4a2c1c, roof: 0xd8482a, roofDark: 0xa93220, glass: 0x26324e,
    white: 0xf4f4f0, signRed: 0xc8202c, trunk: 0x6b4a2e, purple: 0xa65cc9, redLeaf: 0xc14a2a,
    brick: 0xc9724a, brickDark: 0xa9512f, beige: 0xe6cfae, yellow: 0xf0b429, pool: 0x35b5e0, metal: 0xc9ced6,
};
const GREENS = [0x2f7a2c, 0x3b8c33, 0x276628, 0x4b9c3c, 0x2d6f38];

// Sorteio com semente fixa: a cidade é sempre a mesma em toda partida
function seededRandom(seed) {
    let s = seed;
    return () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
    };
}

// Junta peças coloridas em malhas únicas, separadas por faixa de x
class Builder {
    constructor(THREE) {
        this.T = THREE;
        this.chunks = new Map();
        this.color = new THREE.Color();
        this.dummy = new THREE.Object3D();
    }

    // opts: x, y, z, rx, ry, rz, sx, sy, sz
    add(geometry, color, o = {}) {
        const d = this.dummy;
        d.position.set(o.x || 0, o.y || 0, o.z || 0);
        d.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
        d.scale.set(o.sx || 1, o.sy || 1, o.sz || 1);
        d.updateMatrix();
        const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
        g.applyMatrix4(d.matrix);

        const key = Math.floor((o.x || 0) / CHUNK);
        if (!this.chunks.has(key)) this.chunks.set(key, { pos: [], col: [] });
        const chunk = this.chunks.get(key);
        const p = g.attributes.position.array;
        this.color.set(color);
        for (let i = 0; i < p.length; i += 9) {
            // Triângulo enterrado não entra: além de inútil, o reflexo do lago (malha espelhada em y) o traria
            // de volta por cima do chão
            if (Math.max(p[i + 1], p[i + 4], p[i + 7]) < BURIED) continue;
            for (let k = 0; k < 9; k++) chunk.pos.push(p[i + k]);
            for (let k = 0; k < 3; k++) chunk.col.push(this.color.r, this.color.g, this.color.b);
        }
        g.dispose();
    }

    // Caixa apoiada em `y` (base), centrada em x e z
    box(x, y, z, w, h, d, color, o = {}) {
        this.unitBox = this.unitBox || new this.T.BoxGeometry(1, 1, 1);
        this.add(this.unitBox, color, { x, y: y + h / 2, z, sx: w, sy: h, sz: d, ...o });
    }

    build(material) {
        const T = this.T;
        return [...this.chunks.values()].map(({ pos, col }) => {
            const g = new T.BufferGeometry();
            g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
            g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
            g.computeVertexNormals();      // sem índice, cada face fica com a própria normal (visual facetado)
            return new T.Mesh(g, material);
        });
    }
}

export function buildScenery(THREE, { groundImage, worldWidth }) {
    const T = THREE;
    const rnd = seededRandom(1926);
    const range = (a, b) => a + rnd() * (b - a);
    const pick = (list) => list[Math.floor(rnd() * list.length)];

    const scene = new T.Scene();
    scene.fog = new T.Fog(0xa9d6f2, 900, 2300);
    scene.background = skyTexture(T);
    scene.add(new T.HemisphereLight(0xe8f4ff, 0x6a7a48, 2.1));
    const sun = new T.DirectionalLight(0xfff0d0, 2.4);
    sun.position.set(-0.5, 0.9, 0.8);
    scene.add(sun);

    // `city` aparece também refletido no lago; `land` (chão, calçada) não
    const city = new Builder(T);
    const land = new Builder(T);

    // ── Peças básicas ─────────────────────────────────────────────────────────
    const blob = new T.IcosahedronGeometry(1, 1);
    const cone8 = new T.ConeGeometry(1, 1, 8);
    const cone6 = new T.ConeGeometry(1, 1, 6);
    const cyl8 = new T.CylinderGeometry(1, 1, 1, 8);
    const cyl20 = new T.CylinderGeometry(1, 1, 1, 20);
    const frond = new T.ConeGeometry(1, 1, 3);

    function tree(x, z, h, color = pick(GREENS)) {
        const r = h * range(0.26, 0.34);
        city.add(cyl8, C.trunk, { x, y: h * 0.2, z, sx: h * 0.035, sy: h * 0.4, sz: h * 0.035 });
        city.add(blob, color, { x, y: h * 0.62, z, sx: r, sy: r * 1.05, sz: r, ry: rnd() * 6 });
        city.add(blob, color, { x: x + r * 0.6, y: h * 0.5, z: z + r * 0.2, sx: r * 0.7, sy: r * 0.65, sz: r * 0.7, ry: rnd() * 6 });
        city.add(blob, color, { x: x - r * 0.6, y: h * 0.53, z: z - r * 0.1, sx: r * 0.7, sy: r * 0.7, sz: r * 0.7, ry: rnd() * 6 });
        city.add(blob, color, { x: x + r * 0.1, y: h * 0.82, z, sx: r * 0.68, sy: r * 0.62, sz: r * 0.68, ry: rnd() * 6 });
    }

    function pine(x, z, h) {
        const color = pick([0x1f5a30, 0x26683a, 0x1b4f2c]);
        city.add(cyl8, C.trunk, { x, y: h * 0.08, z, sx: h * 0.03, sy: h * 0.16, sz: h * 0.03 });
        [[0.36, 0.2, 0.42], [0.58, 0.155, 0.38], [0.8, 0.105, 0.38]].forEach(([y, r, ch]) =>
            city.add(cone6, color, { x, y: h * y, z, sx: h * r, sy: h * ch, sz: h * r, ry: rnd() * 2 }));
    }

    function palm(x, z, h) {
        city.add(cyl8, 0x8a6a48, { x, y: h * 0.45, z, sx: h * 0.03, sy: h * 0.9, sz: h * 0.03 });
        for (let i = 0; i < 9; i++) {
            const a = (i / 9) * Math.PI * 2, len = h * 0.42;
            // Folha = cone achatado deitado para fora e um pouco caído
            const geo = frond.clone().translate(0, 0.5, 0);
            const g = geo.scale(h * 0.05, len, h * 0.02).rotateZ(-Math.PI / 2 - 0.35).rotateY(a);
            city.add(g, i % 2 ? 0x3f8f3a : 0x4fa544, { x, y: h * 0.9, z });
            geo.dispose();
        }
    }

    function bush(x, z, r, color) {
        city.add(blob, color, { x, y: r * 0.55, z, sx: r, sy: r * 0.85, sz: r, ry: rnd() * 6 });
        city.add(blob, color, { x: x + r * 0.8, y: r * 0.4, z: z + 3, sx: r * 0.65, sy: r * 0.6, sz: r * 0.65, ry: rnd() * 6 });
    }

    // ── Chão ──────────────────────────────────────────────────────────────────
    // O lago é um buraco no gramado: a água fica um pouco abaixo e a cidade refletida, embaixo dela
    const lakeShape = lakeOutline(T);
    const lawn = new T.Shape();
    const X0 = -900, X1 = worldWidth + 900;
    lawn.moveTo(X0, -SIDEWALK_BACK); lawn.lineTo(X1, -SIDEWALK_BACK);
    lawn.lineTo(X1, -FAR_BACK); lawn.lineTo(X0, -FAR_BACK); lawn.closePath();
    lawn.holes.push(lakeShape);
    const lawnMesh = new T.Mesh(
        new T.ShapeGeometry(lawn).rotateX(-Math.PI / 2),
        new T.MeshLambertMaterial({ map: grassTexture(T) })
    );
    scene.add(lawnMesh);

    // Margem de pedra ao redor da água
    const shore = lakeShape.getPoints(10);
    for (let i = 0; i < shore.length; i++) {
        const a = shore[i], b = shore[(i + 1) % shore.length];
        const len = Math.hypot(b.x - a.x, b.y - a.y);
        if (len < 0.5) continue;
        const mx = (a.x + b.x) / 2, mz = -(a.y + b.y) / 2, ry = Math.atan2(b.y - a.y, b.x - a.x);
        land.box(mx, -9, mz, len + 2, 9, 5, C.stone, { ry });
        land.box(mx, 0, mz, len + 2, 2, 5, 0xe4e2da, { ry });
    }

    // Calçada com a mesma textura do visual 2D, meio-fio e rua
    // Só a faixa de pedras da textura do 2D (o resto dela é a terra embaixo da calçada)
    const pave = canvasTexture(T, 192, 44, (g) => g.drawImage(groundImage, 0, 0, 192, 44, 0, 0, 192, 44));
    pave.wrapS = pave.wrapT = T.RepeatWrapping;
    pave.repeat.set((X1 - X0) / 96, (SIDEWALK_FRONT - SIDEWALK_BACK) / 32);
    pave.anisotropy = 8;
    const paveMesh = new T.Mesh(
        new T.PlaneGeometry(X1 - X0, SIDEWALK_FRONT - SIDEWALK_BACK).rotateX(-Math.PI / 2),
        new T.MeshLambertMaterial({ map: pave })
    );
    paveMesh.position.set((X0 + X1) / 2, 0, (SIDEWALK_FRONT + SIDEWALK_BACK) / 2);
    scene.add(paveMesh);
    for (let x = X0; x < X1; x += 40) land.box(x + 20, -10, SIDEWALK_FRONT + 3, 39, 10.6, 6, 0xb9bcc2);
    // Laje contínua por baixo dos blocos do meio-fio, senão o céu aparece pelas frestas
    for (let x = X0; x < X1; x += CHUNK / 2) land.box(x + CHUNK / 4, -11, SIDEWALK_FRONT + 2.5, CHUNK / 2, 10.8, 5, 0x83868c);
    for (let x = X0; x < X1; x += CHUNK / 2) land.box(x + CHUNK / 4, -12, SIDEWALK_FRONT + 106, CHUNK / 2, 2, 200, C.asphalt);

    // ── Entrada da cidade: portal enxaimel (x 0–450) ──────────────────────────
    portal(250, -105);
    function portal(cx, z) {
        const tower = (x) => {
            const r = 47, h = 104;
            const ring = (radius, y, height, color) =>
                city.add(cyl8, color, { x, y: y + height / 2, z, sx: radius, sy: height, sz: radius, ry: Math.PI / 8 });
            ring(r, 0, h, C.cream);
            ring(r + 1.5, 0, 10, C.stone);
            [44, 98].forEach(y => ring(r + 1.2, y, 5, C.timber));
            // Vigas, janelas e o "X" do enxaimel nas três faces que a câmera vê
            [-1, 0, 1].forEach(f => {
                const a = f * Math.PI / 4, apothem = r * Math.cos(Math.PI / 8) + 0.8, w = 2 * r * Math.sin(Math.PI / 8);
                const at = (u, y, bw, bh, color, rz = 0) => city.box(
                    x + Math.sin(a) * apothem + Math.cos(a) * u, y, z + Math.cos(a) * apothem - Math.sin(a) * u,
                    bw, bh, 2, color, { ry: a, rz, y: y + bh / 2 });
                at(-w / 2, 0, 4, h, C.timber); at(w / 2, 0, 4, h, C.timber);
                at(0, 58, w * 0.62, 30, C.timber); at(-w * 0.15, 61, w * 0.22, 24, C.glass); at(w * 0.15, 61, w * 0.22, 24, C.glass);
                at(0, 10, 3, 40, C.timber, 0.62); at(0, 10, 3, 40, C.timber, -0.62);
            });
            city.add(cone8, C.roof, { x, y: h + 20, z, sx: r + 13, sy: 40, sz: r + 13, ry: Math.PI / 8 });
            ring(22, h + 14, 42, C.cream);
            ring(23, h + 26, 3, C.timber); ring(23, h + 52, 4, C.timber);
            [-1, 0, 1].forEach(f => city.box(x + Math.sin(f * 0.785) * 20.6, h + 31, z + Math.cos(f * 0.785) * 20.6, 9, 17, 2, C.glass, { ry: f * 0.785 }));
            city.add(cone8, C.roof, { x, y: h + 84, z, sx: 29, sy: 58, sz: 29, ry: Math.PI / 8 });
            city.add(cyl8, C.metal, { x, y: h + 118, z, sx: 1, sy: 14, sz: 1 });
        };
        tower(cx - 138); tower(cx + 138);

        // Passagem com dois arcos por onde entra a estrada
        const half = 92, wall = new T.Shape();
        wall.moveTo(-half, 0); wall.lineTo(half, 0); wall.lineTo(half, 98); wall.lineTo(-half, 98); wall.closePath();
        [-44, 44].forEach(ax => {
            const arch = new T.Path();
            arch.moveTo(ax - 36, 0); arch.lineTo(ax - 36, 42);
            arch.absarc(ax, 42, 36, Math.PI, 0, true);
            arch.lineTo(ax + 36, 0); arch.closePath();
            wall.holes.push(arch);
        });
        city.add(new T.ExtrudeGeometry(wall, { depth: 34, bevelEnabled: false, curveSegments: 8 }), C.cream, { x: cx, z: z - 17 });
        city.box(cx, 82, z + 18, half * 2, 5, 3, C.timber);
        for (let u = -80; u <= 80; u += 20) city.box(cx + u, 84, z + 18, 3, 15, 3, C.timber);
        // Telhado de duas águas e o frontão central
        const roof = new T.Shape();
        roof.moveTo(-34, 0); roof.lineTo(34, 0); roof.lineTo(0, 34); roof.closePath();
        city.add(new T.ExtrudeGeometry(roof, { depth: half * 2, bevelEnabled: false }), C.roof, { x: cx - half, y: 97, z, ry: Math.PI / 2 });
        const gable = new T.Shape();
        gable.moveTo(-44, 0); gable.lineTo(44, 0); gable.lineTo(0, 52); gable.closePath();
        city.add(new T.ExtrudeGeometry(gable, { depth: 30, bevelEnabled: false }), C.cream, { x: cx, y: 90, z: z - 4 });
        [-1, 1].forEach(s => {
            city.box(cx + s * 23, 0, z + 12, 70, 5, 42, C.roofDark, { y: 118, rz: -s * 0.868 });
            city.box(cx + s * 15, 92, z + 27, 3, 30, 2, C.timber);
        });
        city.box(cx, 92, z + 27, 3, 44, 2, C.timber);

        // Estrada que atravessa o portal e some no vale
        [-44, 44].forEach(ax => { for (let d = 0; d < 9; d++) land.box(cx + ax, -1.4, -62 - d * 60, 62, 2, 61, C.asphalt); });
        for (let d = 0; d < 16; d++) land.box(cx, -1.2, -50 - d * 34, 4, 2.2, 18, 0xe9c23a);
        [-1, 1].forEach(s => bush(cx + s * 6, z + 42, 9, 0x3b8c33));
    }
    [[8, -58, 26], [42, -52, 22], [172, -58, 20], [330, -56, 20], [452, -60, 22]].forEach(([x, z, r]) => bush(x, z, r, C.purple));
    [[74, -54, 17], [-22, -50, 20], [424, -52, 15]].forEach(([x, z, r]) => bush(x, z, r, C.redLeaf));
    for (let i = 0; i < 16; i++) pine(range(-260, 60), range(-420, -190), range(130, 230));

    // ── Bosque (x 450–800) ────────────────────────────────────────────────────
    for (let i = 0; i < 18; i++) tree(range(480, 590), range(-250, -75), range(120, 215));
    for (let i = 0; i < 14; i++) tree(range(770, 1000), range(-560, -400), range(110, 180));
    bush(505, -48, 15, 0x3b8c33); bush(560, -46, 12, 0x4b9c3c); bush(612, -50, 15, 0x2f7a2c);

    // ── Letreiro ÁGUAS DE LINDÓIA na outra margem do lago (x 805–1415) ────────
    // Como o da praça: letras de tamanhos e alturas diferentes, umas na frente das outras, cada uma na sua base
    cityName(1110, -232);
    function cityName(cx, z) {
        const K = 0.55, PLATFORM = 12, DEPTH = 11;

        // Traços que formam as letras, em um plano com origem no canto inferior esquerdo de cada uma
        const poly = (pts) => {
            const sh = new T.Shape();
            pts.forEach(([x, y], n) => (n ? sh.lineTo(x, y) : sh.moveTo(x, y)));
            sh.closePath();
            return sh;
        };
        const bar = (x, y, w, h) => poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);
        const slant = (x0, y0, x1, y1, t) => poly([[x0, y0], [x0 + t, y0], [x1 + t, y1], [x1, y1]]);
        const ring = (x, y, rx, ry, from, to, t) => {
            const pts = [], N = 14;
            for (let n = 0; n <= N; n++) { const a = (from + (to - from) * n / N) * Math.PI / 180; pts.push([x + Math.cos(a) * rx, y + Math.sin(a) * ry]); }
            for (let n = N; n >= 0; n--) { const a = (from + (to - from) * n / N) * Math.PI / 180; pts.push([x + Math.cos(a) * (rx - t), y + Math.sin(a) * (ry - t)]); }
            return poly(pts);
        };
        const glyph = {
            A: (w, h, t) => [slant(0, 0, w / 2 - t / 2, h, t), slant(w - t, 0, w / 2 - t / 2, h, t), bar(w * 0.2, h * 0.24, w * 0.6, t * 0.75)],
            G: (w, h, t) => [ring(w / 2, h / 2, w / 2, h / 2, 42, 335, t), bar(w * 0.52, h * 0.38, w * 0.48, t * 0.85), bar(w - t, h * 0.16, t, h * 0.3)],
            U: (w, h, t) => [bar(0, w * 0.48, t, h - w * 0.48), bar(w - t, w * 0.48, t, h - w * 0.48), ring(w / 2, w / 2, w / 2, w / 2, 180, 360, t)],
            S: (w, h, t) => [ring(w / 2, h / 2 + (h / 2 + t / 2) / 2 - t / 2, w * 0.47, (h / 2 + t / 2) / 2, 25, 272, t), ring(w / 2, (h / 2 + t / 2) / 2, w / 2, (h / 2 + t / 2) / 2, -155, 92, t)],
            D: (w, h, t) => [bar(0, 0, t, h), ring(t * 0.8, h / 2, w - t * 0.8, h / 2, -90, 90, t)],
            E: (w, h, t) => [bar(0, 0, t, h), bar(0, 0, w, t * 0.85), bar(0, h / 2 - t * 0.42, w * 0.86, t * 0.85), bar(0, h - t * 0.85, w, t * 0.85)],
            L: (w, h, t) => [bar(0, 0, t, h), bar(0, 0, w, t * 0.9)],
            I: (w, h, t) => [bar(w / 2 - t / 2, 0, t, h), bar(0, h - t * 0.7, w, t * 0.7), bar(0, 0, w, t * 0.7)],
            N: (w, h, t) => [bar(0, 0, t, h), bar(w - t, 0, t, h), slant(w - t, 0, 0, h, t)],
            O: (w, h, t) => [ring(w / 2, h / 2, w / 2, h / 2, 0, 360, t)],
        };

        // Medidas tiradas da foto de frente: x, altura da base da letra, largura, altura, traço, camada (+ = à frente).
        // foot = base branca: [x, largura embaixo, largura em cima]; sem ela a letra vai até a plataforma
        // Só branco e vermelho. O branco passa de 1 para sair branco mesmo sob o sol amarelado da cena
        const R = C.signRed, W = new T.Color(1.12, 1.13, 1.22);
        const letters = [
            { l: 'A', x: 10, y: 30, w: 126, h: 138, t: 27, color: R, layer: 0, foot: [0, 150, 138], accent: 92 },
            { l: 'G', x: 136, y: 84, w: 74, h: 82, t: 17, color: W, layer: -1, foot: [160, 56, 34] },
            { l: 'U', x: 209, y: 10, w: 88, h: 116, t: 20, color: W, layer: 1, foot: [212, 84, 80] },
            { l: 'A', x: 288, y: 14, w: 98, h: 146, t: 25, color: W, layer: -1, foot: [286, 96, 92] },
            { l: 'S', x: 384, y: 38, w: 74, h: 104, t: 18, color: W, layer: 1, foot: [372, 108, 62] },
            { l: 'D', x: 491, y: 44, w: 70, h: 84, t: 17, color: W, layer: 0, foot: [486, 72, 62] },
            { l: 'E', x: 592, y: 44, w: 66, h: 84, t: 17, color: W, layer: 0, foot: [582, 74, 64], tilt: -0.12 },
            { l: 'L', x: 722, y: 40, w: 78, h: 122, t: 25, color: W, layer: 0, foot: [690, 138, 98] },
            { l: 'I', x: 800, y: 46, w: 48, h: 98, t: 19, color: W, layer: 1, foot: [796, 56, 48] },
            { l: 'N', x: 862, y: 48, w: 58, h: 62, t: 14, color: W, layer: 1, foot: [854, 74, 64] },
            { l: 'D', x: 927, y: 14, w: 78, h: 108, t: 20, color: W, layer: -1, foot: [925, 78, 74] },
            { l: 'O', x: 1000, y: 46, w: 54, h: 72, t: 15, color: W, layer: 1, foot: [1000, 88, 58], accent: 34 },
            { l: 'I', x: 1058, y: 46, w: 28, h: 66, t: 13, color: W, layer: 1 },
            { l: 'A', x: 1052, y: 34, w: 96, h: 124, t: 23, color: R, layer: -1, foot: [1056, 92, 86] },
        ];
        const left = cx - 1150 * K / 2;
        letters.forEach(({ l, x, y, w, h, t, color, layer, foot, accent, tilt = 0 }) => {
            const at = (extra) => ({ x: left + x * K, y: PLATFORM + y * K, z: z + layer * 13 - DEPTH / 2, sx: K, sy: K, rz: tilt, ...extra });
            glyph[l](w, h, t).forEach(sh => city.add(new T.ExtrudeGeometry(sh, { depth: DEPTH, bevelEnabled: false }), color, at()));
            if (accent) {
                const mark = poly([[accent - 8, h + 5], [accent + 8, h + 5], [accent + 24, h + 30], [accent + 4, h + 30]]);
                city.add(new T.ExtrudeGeometry(mark, { depth: DEPTH, bevelEnabled: false }), W, at());
            }
            if (foot) {
                const [fx, bottom, top] = foot, side = (bottom - top) / 2;
                city.add(new T.ExtrudeGeometry(poly([[0, 0], [bottom, 0], [bottom - side, y + 1], [side, y + 1]]), { depth: DEPTH + 7, bevelEnabled: false }),
                    W, { x: left + fx * K, y: PLATFORM, z: z + layer * 13 - DEPTH / 2 - 3.5, sx: K, sy: K });
            }
        });
        city.box(cx, 0, z, 1150 * K + 40, PLATFORM, 46, 0xb3aa9c);

        // Pin de mapa entre o D e o E: vermelho liso, com o furo redondo que o identifica de longe
        const px = left + 576 * K, tip = PLATFORM + 62 * K, r = 20.5, head = tip + 33;
        const pin = new T.Shape();
        pin.moveTo(0, -33);
        pin.quadraticCurveTo(-r * 0.75, -r * 0.95, -r * 0.94, -r * 0.34);
        pin.absarc(0, 0, r, Math.PI + 0.35, -0.35, true);
        pin.quadraticCurveTo(r * 0.75, -r * 0.95, 0, -33);
        const hole = new T.Path();
        hole.absarc(0, 0, 8, 0, Math.PI * 2, false);
        pin.holes.push(hole);
        city.add(new T.ExtrudeGeometry(pin, { depth: 6, bevelEnabled: false, curveSegments: 10 }), C.signRed, { x: px, y: head, z: z + 8, rz: -0.06 });
    }
    // Capela branca de telhado inclinado, à esquerda do letreiro (atrás dele, branco sobre branco some)
    const chapel = new T.Shape();
    chapel.moveTo(-62, 0); chapel.lineTo(62, 0); chapel.lineTo(62, 118); chapel.lineTo(-62, 52); chapel.closePath();
    city.add(new T.ExtrudeGeometry(chapel, { depth: 80, bevelEnabled: false }), C.white, { x: 655, z: -430 });
    for (let i = 0; i < 4; i++) city.box(620 + i * 18, 14, -349, 5, 34, 2, C.glass);
    [770, 1150, 1410].forEach((x, i) => palm(x, -330 - i * 12, 150));
    for (let i = 0; i < 26; i++) tree(range(980, 1520), range(-430, -310), range(80, 150));
    for (let i = 0; i < 9; i++) tree(range(1425, 1500), range(-300, -245), range(95, 150));
    for (let x = 900; x < 1480; x += 34) bush(x, -292, range(9, 13), pick(GREENS));

    // ── Centro: prédios, morro do Cristo, carros antigos e ponte (x 1500–2050) ─
    function building(x, z, w, h, d, color, bands, floors) {
        city.box(x, 0, z, w, h, d, color);
        city.box(x, h, z, w + 5, 5, d + 5, C.white);
        const fh = h / (floors + 0.6), cols = Math.max(3, Math.round(w / 15)), cw = w / cols;
        for (let f = 0; f < floors; f++) {
            const y = fh * (f + 0.55);
            for (let c = 0; c < cols; c++) city.box(x + (c - (cols - 1) / 2) * cw, y, z + d / 2, cw * 0.56, fh * 0.5, 1.6, C.glass);
            if (bands) city.box(x, y - fh * 0.22, z + d / 2, w, fh * 0.14, 5, bands);
        }
    }
    // Telhado de quatro águas em telha, comum nos hotéis da praça
    const hip = new T.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4);
    const tiles = (x, y, z, w, h, d) => city.add(hip, C.roofDark, { x, y: y + h / 2, z, sx: w, sy: h, sz: d });
    building(1580, -470, 112, 118, 60, C.brick, C.beige, 6);
    building(1700, -520, 104, 138, 60, 0xf2ead9, 0xb98d63, 8);
    tiles(1700, 142, -520, 118, 20, 74);
    building(1812, -500, 104, 104, 60, C.white, 0xd9d4c8, 6);
    building(1890, -430, 150, 60, 50, C.beige, null, 3);
    tiles(1890, 64, -430, 166, 14, 64);
    // Torre salmão com faixas brancas e telhado escalonado
    building(1968, -540, 78, 158, 60, 0xd98a5f, C.white, 10);
    [-28, 0, 28].forEach(dx => city.box(1968 + dx, 0, -509, 5, 158, 3, C.white));
    city.box(1956, 160, -540, 44, 16, 44, 0xd98a5f);
    tiles(1968, 163, -540, 90, 12, 72); tiles(1956, 176, -540, 54, 18, 54);
    building(2046, -510, 62, 128, 60, C.brickDark, C.beige, 7);
    tiles(2046, 132, -510, 74, 14, 72);
    // Hotel redondo
    city.add(cyl20, C.beige, { x: 1886, y: 125, z: -560, sx: 42, sy: 250, sz: 42 });
    for (let f = 0; f < 13; f++) city.add(cyl20, f % 2 ? C.brickDark : C.glass, { x: 1886, y: 26 + f * 17, z: -560, sx: 43.4, sy: 8, sz: 43.4 });
    city.add(cyl20, C.brickDark, { x: 1886, y: 254, z: -560, sx: 47, sy: 9, sz: 47 });
    city.add(cyl20, C.white, { x: 1886, y: 264, z: -560, sx: 30, sy: 12, sz: 30 });

    function car(x, z, color, ry) {
        const part = (dx, y, w, h, d, c) => city.box(x + dx * Math.cos(ry), y, z - dx * Math.sin(ry), w, h, d, c, { ry });
        part(0, 3, 32, 7, 14, color);
        part(-1, 10, 17, 6, 12.4, C.glass);
        part(-1, 15.6, 16, 1.6, 12.6, color);
        [-10, 10].forEach(dx => part(dx, 0, 6.5, 6, 15, 0x1c1c20));
        part(16, 5, 1.4, 2.4, 11, 0xf7f0c8);
    }
    const carColors = [0xc62828, 0x1e88c9, 0x2e9e4a, 0xf0a020, 0x8e1f2f, 0x2a4fa0, 0xe8e4da, 0x33b0a4, 0xd9541e];
    for (let row = 0; row < 3; row++) {
        for (let i = 0; i < 9 - row; i++) {
            car(1510 + row * 22 + i * 43 + range(-4, 4), -258 - row * 34, carColors[(i * 2 + row * 3) % carColors.length], range(-0.3, 0.1) + (row % 2 ? Math.PI : 0));
        }
    }
    for (let i = 0; i < 16; i++) tree(range(1480, 2080), range(-405, -372), range(50, 88));
    [1905, 1950, 2090].forEach(x => palm(x, -262, 92));

    // Ilhota com palmeira no meio do lago e as tendas brancas da praça
    city.add(cyl20, 0xe4e2da, { x: 1500, y: -3, z: -140, sx: 26, sy: 8, sz: 15 });
    city.add(cyl20, C.grass, { x: 1500, y: 1.5, z: -140, sx: 24, sy: 2, sz: 13 });
    palm(1500, -140, 62); palm(1491, -144, 44); palm(1510, -138, 40);
    [[1925, -290], [1966, -296]].forEach(([x, z]) => {
        [-15, 15].forEach(dx => city.box(x + dx, 0, z + 14, 1.5, 20, 1.5, C.metal));
        city.add(hip, C.white, { x, y: 31, z, sx: 40, sy: 24, sz: 34 });
    });

    // Passeio na língua de terra, com sebes e palmeiras, e a ponte que o liga ao outro lado, no meio do lago
    land.box(1770, 0, -142, 250, 1, 13, C.path);
    land.box(1652, 0, -190, 13, 1, 96, C.path);
    land.box(2130, 0, -141, 170, 1, 13, C.path);
    [1700, 1732, 1812, 1844].forEach(x => city.box(x, 0, -129, 24, 6, 6, 0x9fb63a));
    [1716, 1766, 1816].forEach(x => city.box(x, 0, -156, 30, 7, 6, 0x4b9c3c));
    palm(1680, -132, 104); palm(1836, -156, 116); palm(1868, -153, 84);
    bridge(1896, 2054, -141);
    function bridge(x0, x1, z) {
        const PANELS = 12, RISE = 21, RAIL = 13, WIDTH = 17;
        const deckY = (t) => 1.5 + Math.sin(t * Math.PI) * RISE;
        const beam = (xa, ya, xb, yb, bz, t, d, color) => city.box((xa + xb) / 2, 0, bz, Math.hypot(xb - xa, yb - ya) + t * 0.6, t, d, color,
            { y: (ya + yb) / 2, rz: Math.atan2(yb - ya, xb - xa) });
        for (let i = 0; i < PANELS; i++) {
            const ta = i / PANELS, tb = (i + 1) / PANELS, tm = (ta + tb) / 2;
            const xa = x0 + (x1 - x0) * ta, xb = x0 + (x1 - x0) * tb, xm = (xa + xb) / 2;
            const ya = deckY(ta), yb = deckY(tb), ym = deckY(tm) + RAIL;
            beam(xa, ya, xb, yb, z, 2.6, WIDTH, 0xa9a49a);
            // Guarda-corpo em treliça: diagonais em zigue-zague entre o piso e o corrimão
            [z - WIDTH / 2, z + WIDTH / 2].forEach(side => {
                beam(xa, ya + 1, xb, yb + 1, side, 2, 1.8, C.white);
                beam(xa, ya, xm, ym, side, 1.3, 1.3, C.white);
                beam(xm, ym, xb, yb, side, 1.3, 1.3, C.white);
                if (i) beam(xa - (xb - xa) / 2, deckY(ta - 0.5 / PANELS) + RAIL, xm, ym, side, 2, 1.8, C.white);
            });
        }
    }

    // ── Praça e Balneário Municipal (x 2200–2972) ─────────────────────────────
    for (let i = 0; i < 9; i++) tree(range(2255, 2330), range(-240, -75), range(105, 185));
    for (let i = 0; i < 12; i++) tree(range(2110, 2330), range(-340, -255), range(105, 195));
    balneario(2560, -270);
    function balneario(cx, z) {
        const w = 420;
        city.box(cx, 0, z - 40, w - 30, 52, 60, 0xcbb489);
        city.box(cx, 52, z, w, 5, 130, 0xe8dcc3);
        for (let i = 0; i < 15; i++) {
            const x = cx - w / 2 + 14 + i * ((w - 28) / 14);
            city.box(x, 0, z + 56, 6, 52, 6, 0xf0e6d2);
            city.box(x, 57, z + 56, 5, 40, 5, 0xf0e6d2);
            if (i < 14) city.box(x + 14, 6, z - 8, 20, 38, 2, C.glass);
        }
        city.box(cx, 57, z - 20, w - 24, 40, 70, C.glass);
        [62, 69].forEach(y => city.box(cx, y, z + 62, w, 1.4, 1.4, C.metal));
        city.box(cx, 97, z, w + 14, 56, 140, C.yellow);
        city.box(cx, 153, z, w + 20, 6, 146, 0xfaf0dc);
        for (let i = 0; i < 24; i++) city.box(cx - w / 2 + 12 + i * (w - 24) / 23, 137, z + 70, 13, 10, 2, C.glass);
        const sign = new T.Mesh(new T.PlaneGeometry(230, 34), new T.MeshLambertMaterial({ map: signTexture(T), transparent: true }));
        sign.position.set(cx + 24, 116, z + 71.5);
        scene.add(sign);

        // Jardim em patamares, piscina e bandeiras
        land.box(cx, -1, z + 122, 470, 1.8, 100, C.path);
        land.box(cx + 96, 0, z + 92, 170, 3, 26, C.white); land.box(cx + 96, 1, z + 92, 160, 3, 19, C.pool);
        [-150, -84, -18].forEach((dx, i) => {
            land.box(cx + dx, 0, z + 120 + i * 12, 54, 5, 24, C.stone);
            land.box(cx + dx, 3, z + 120 + i * 12, 49, 4, 19, C.grass);
            bush(cx + dx - 12, z + 120 + i * 12, 8, pick(GREENS)); bush(cx + dx + 12, z + 122 + i * 12, 6, C.redLeaf);
        });
        [[-178, 0x2e9e4a], [-166, 0x1e58b0], [-154, 0xc62828]].forEach(([dx, color]) => {
            city.box(cx + dx, 0, z + 100, 1.6, 88, 1.6, C.metal);
            city.box(cx + dx + 11, 74, z + 100, 20, 12, 1, color);
        });
    }
    [2352, 2420, 2790, 2838, 2890].forEach((x, i) => palm(x, -78 - (i % 2) * 34, 96 + (i % 3) * 16));
    for (let i = 0; i < 11; i++) bush(2770 + i * 26, range(-74, -50), range(11, 17), i % 3 ? pick(GREENS) : C.redLeaf);
    for (let i = 0; i < 18; i++) tree(range(2830, 3260), range(-420, -160), range(90, 170));
    // Guarda-corpo entre a calçada e a praça
    for (let x = 2330; x < 2560; x += 9) city.box(x, 0, -36, 1.5, 24, 1.5, C.metal);
    city.box(2445, 23, -36, 232, 2.4, 2.4, C.metal);
    // Casinhas ao longe
    for (let i = 0; i < 34; i++) {
        const x = range(2740, 3420), z = range(-900, -520), w = range(24, 40), h = range(16, 28);
        city.box(x, 0, z, w, h, 26, C.white);
        city.add(cone6.clone().rotateY(Math.PI / 6), C.roof, { x, y: h + 7, z, sx: w * 0.72, sy: 14, sz: 22 });
    }

    // ── Morros ────────────────────────────────────────────────────────────────
    const hill = new T.IcosahedronGeometry(1, 3);
    const hills = [
        [-420, -1000, 420, 300], [60, -1250, 460, 330], [480, -1050, 380, 300], [900, -1250, 480, 290], [1330, -1150, 380, 230],
        [2140, -1200, 400, 260], [2330, -760, 270, 235], [2650, -1000, 420, 270], [3080, -1250, 520, 330], [3560, -1050, 460, 300],
    ];
    hills.forEach(([x, z, r, h], i) => {
        city.add(hill, [0x3f8a3a, 0x4a9440, 0x377d3a][i % 3], { x, y: 10, z, sx: r, sy: h, sz: r * 0.6, ry: i });
        for (let k = 0; k < 22; k++) {
            // Copas espalhadas na encosta visível
            const a = range(-0.8, 0.8), t = range(0.15, 0.95);
            const hy = h * Math.sqrt(Math.max(0, 1 - t * t)) - 10;
            if (hy > 0) city.add(blob, pick(GREENS), { x: x + Math.sin(a) * r * t, y: hy, z: z + Math.cos(a) * r * 0.6 * t, sx: 26, sy: 24, sz: 26, ry: k });
        }
    });
    // Morro do Cristo: baixo e comprido, capim claro com mata na crista. Fica abaixo do topo do hotel redondo,
    // que é quem domina a vista da praça
    city.add(hill, 0x93a045, { x: 1735, y: 10, z: -900, sx: 250, sy: 228, sz: 150 });
    city.add(hill, 0x86973f, { x: 1560, y: 10, z: -930, sx: 290, sy: 176, sz: 150 });
    city.add(hill, 0x5c7f36, { x: 1905, y: 10, z: -925, sx: 230, sy: 205, sz: 150 });
    [[1735, -900, 250, 228, 0.15, 1.1, 34], [1560, -930, 290, 176, -1.1, 0.35, 26], [1905, -925, 230, 205, -0.6, 1.2, 40]]
        .forEach(([x, z, rx, h, from, to, count]) => {
            for (let i = 0; i < count; i++) {
                const a = range(from, to), front = range(0.05, 0.4);     // ângulo ao longo da crista
                const up = Math.cos(a) * Math.cos(front);
                city.add(blob, pick([0x2c5a28, 0x356b2d, 0x244d24, 0x41752f]), {
                    x: x + Math.sin(a) * rx, y: 10 + up * h, z: z + Math.sin(front) * 150,
                    sx: range(9, 15), sy: range(8, 13), sz: 11, ry: i,
                });
            }
        });
    [1775, 1792, 1812].forEach((x, i) => city.box(x, 215, -905, 1.3, 48 - i * 9, 1.3, 0xb8bec6));   // antenas
    christ(1722, 233, -896, 0.36);

    // Cristo branco sobre a torre redonda com rampa azul. É um detalhe da paisagem: pequeno, mas reconhecível
    function christ(cx, base, z, k) {
        const STONE = 0xffffff, FOLD = 0xb4bac4, SHADE = 0xdde1e6, BLUE = 0x1f4f9c;
        const put = (geo, color, x, y, dz, sx, sy, sz, o = {}) =>
            city.add(geo, color, { x: cx + x * k, y: base + y * k, z: z + dz * k, sx: sx * k, sy: sy * k, sz: sz * k, ...o });
        const cube = new T.BoxGeometry(1, 1, 1);

        // Torre: branca, com a rampa azul em volta e o mirante no topo
        put(new T.CylinderGeometry(25, 31, 46, 16), STONE, 0, 5, 0, 1, 1, 1);
        put(new T.CylinderGeometry(33, 32, 9, 16), BLUE, 0, 8, 0, 1, 1, 1, { rz: 0.09 });
        put(new T.CylinderGeometry(29, 27, 9, 16), BLUE, 0, 29, 0, 1, 1, 1);
        put(cube, BLUE, 0, 37, 0, 15, 11, 13);
        const f = 42;   // altura dos pés

        // Manto visto de frente: barra larga, cintura e mangas que caem dos braços abertos
        const half = [[8.6, 0], [7.4, 18], [6.4, 34], [7.6, 41], [15, 44.5], [24, 46], [31.5, 49], [32, 55.5], [20, 59], [9, 61.5], [3, 64]];
        const robe = new T.Shape();
        robe.moveTo(half[0][0], half[0][1]);
        half.slice(1).forEach(([x, y]) => robe.lineTo(x, y));
        [...half].reverse().forEach(([x, y]) => robe.lineTo(-x, y));
        robe.closePath();
        put(new T.ExtrudeGeometry(robe, { depth: 5, bevelThickness: 1.6, bevelSize: 0.8, bevelSegments: 1 }), STONE, 0, f, -2.5, 1, 1, 1);
        // Volume do corpo e do peito
        put(new T.CylinderGeometry(6.2, 8.8, 46, 12), STONE, 0, f + 23, 1, 1, 1, 0.85);
        put(new T.CylinderGeometry(4.6, 6.4, 18, 12), STONE, 0, f + 53, 0.6, 1.25, 1, 0.75);
        // Pregas da túnica, faixa do manto e sombra embaixo das mangas
        [-5, -1.8, 1.6, 4.8].forEach((x, i) => put(cube, i % 2 ? SHADE : FOLD, x, f + 17, 8.2 - Math.abs(x) * 0.28, 1, 33, 1.2));
        put(cube, FOLD, 0.5, f + 41, 6, 15, 1.8, 1.6, { rz: 0.42 });
        put(cube, SHADE, -1, f + 50, 5.2, 1.2, 14, 1.2, { rz: -0.3 });
        [-1, 1].forEach(side => {
            put(cube, FOLD, side * 21, f + 47.2, 4.6, 21, 1.5, 1.2, { rz: side * 0.15 });
            put(cube, SHADE, side * 20, f + 52, 4.8, 23, 1, 1, { rz: -side * 0.05 });
            // Mãos abertas, com o polegar para cima
            put(cube, STONE, side * 37, f + 52.4, 0.5, 10, 3.6, 2.6);
            put(cube, STONE, side * 35.5, f + 55, 0.8, 1.6, 3, 1.8);
        });

        // Cabeça levemente inclinada para a frente, cabelo até os ombros e barba
        put(new T.CylinderGeometry(2.4, 3, 5, 8), SHADE, 0, f + 64, 0.6, 1, 1, 1);
        put(new T.SphereGeometry(1, 12, 9), FOLD, 0, f + 70.4, -0.6, 5.2, 6.2, 5);
        [-1, 1].forEach(side => put(cube, FOLD, side * 4, f + 65.6, -0.2, 2.4, 8, 4));
        put(new T.SphereGeometry(1, 12, 9), STONE, 0, f + 69.6, 1.6, 3.9, 5, 4.2);
        put(new T.ConeGeometry(2.7, 5, 8), SHADE, 0, f + 65.2, 3.4, 1, 1, 0.8, { rx: Math.PI });
    }

    // ── Montagem ──────────────────────────────────────────────────────────────
    const matte = new T.MeshLambertMaterial({ vertexColors: true });
    const cityMeshes = city.build(matte);
    scene.add(...cityMeshes, ...land.build(matte));

    // Reflexo: a mesma malha de cabeça para baixo, vista através da água. Só os trechos perto do lago
    const WATER_Y = -5;
    const mirror = new T.Group();
    cityMeshes.forEach(m => {
        m.geometry.computeBoundingBox();
        const { min, max } = m.geometry.boundingBox;
        if (max.x > 600 && min.x < 2350) mirror.add(new T.Mesh(m.geometry, matte));
    });
    mirror.scale.y = -1;
    mirror.position.y = 2 * WATER_Y;
    scene.add(mirror);

    const ripples = waterTexture(T);
    const water = new T.Mesh(
        new T.ShapeGeometry(lakeOutline(T)).rotateX(-Math.PI / 2),
        new T.MeshBasicMaterial({ map: ripples, transparent: true, opacity: 0.72, depthWrite: false })
    );
    water.position.y = WATER_Y;
    scene.add(water);

    const clouds = new T.Group();
    const cloudMat = new T.MeshBasicMaterial({ color: 0xf4faff, fog: false });
    for (let i = 0; i < 12; i++) {
        const cx = -500 + i * 370 + range(-90, 90), cy = range(450, 550);   // entre o placar e o Cristo, para não atrapalhar a leitura de nenhum
        for (let k = 0; k < 4; k++) {
            const m = new T.Mesh(blob, cloudMat);
            m.position.set(cx + (k - 1.5) * 44, cy + (k % 2) * 12, -1700);
            m.scale.set(range(36, 58), range(14, 24), 20);
            clouds.add(m);
        }
    }
    scene.add(clouds);

    return {
        scene,
        update(seconds) {
            ripples.offset.set(seconds * 0.012, seconds * 0.02);
            clouds.position.x = (seconds * 4) % 370;
        },
    };
}

// Contorno do lago em (x, -z). Usado como buraco do gramado e como superfície da água
function lakeOutline(T) {
    const s = new T.Shape();
    s.moveTo(700, 62);
    s.bezierCurveTo(900, 44, 1200, 44, 1500, 50);
    s.bezierCurveTo(1800, 54, 2000, 44, 2180, 58);
    // Ponta estreita da direita, onde a ponte chega
    s.bezierCurveTo(2250, 66, 2240, 118, 2180, 124);
    s.bezierCurveTo(2120, 126, 2070, 122, 2050, 132);
    s.bezierCurveTo(2034, 142, 2040, 154, 2060, 157);
    s.bezierCurveTo(2120, 160, 2200, 162, 2190, 196);
    s.bezierCurveTo(2170, 240, 2000, 246, 1900, 244);
    // Língua de terra do passeio, com água na frente e atrás
    s.bezierCurveTo(1800, 242, 1700, 238, 1690, 205);
    s.bezierCurveTo(1684, 172, 1740, 166, 1800, 164);
    s.bezierCurveTo(1860, 163, 1906, 164, 1908, 144);
    s.bezierCurveTo(1906, 122, 1850, 120, 1790, 120);
    s.bezierCurveTo(1700, 120, 1640, 124, 1620, 160);
    s.bezierCurveTo(1606, 200, 1620, 228, 1540, 228);
    s.bezierCurveTo(1340, 232, 1330, 196, 1100, 198);
    s.bezierCurveTo(900, 200, 800, 196, 720, 160);
    s.bezierCurveTo(660, 130, 650, 74, 700, 62);
    return s;
}

// ── Texturas desenhadas em canvas ─────────────────────────────────────────────
function canvasTexture(T, w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    return t;
}

function skyTexture(T) {
    return canvasTexture(T, 4, 256, (g, w, h) => {
        const grad = g.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, '#0a7be0'); grad.addColorStop(0.3, '#3aa5f0'); grad.addColorStop(0.55, '#a9d6f2');
        g.fillStyle = grad; g.fillRect(0, 0, w, h);
    });
}

function grassTexture(T) {
    const rnd = seededRandom(7);
    const t = canvasTexture(T, 128, 128, (g) => {
        g.fillStyle = '#5fae35'; g.fillRect(0, 0, 128, 128);
        for (let i = 0; i < 260; i++) {
            g.fillStyle = ['#58a430', '#69b83d', '#519a2e'][i % 3];
            g.fillRect(Math.floor(rnd() * 32) * 4, Math.floor(rnd() * 32) * 4, 4, 4);
        }
    });
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.repeat.set(1 / 90, 1 / 90);       // ShapeGeometry usa as coordenadas do mundo como UV
    t.anisotropy = 4;
    return t;
}

function waterTexture(T) {
    const rnd = seededRandom(3);
    const t = canvasTexture(T, 256, 256, (g) => {
        g.fillStyle = '#1f6fb0'; g.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 130; i++) {
            g.fillStyle = ['#2f86c6', '#195f9c', '#6db8e4', '#2a7dbd'][i % 4];
            const len = 8 + Math.floor(rnd() * 8) * 4;
            g.fillRect(Math.floor(rnd() * 64) * 4, Math.floor(rnd() * 64) * 4, len, 3);
        }
    });
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.repeat.set(1 / 170, 1 / 110);
    t.anisotropy = 4;
    return t;
}

function signTexture(T) {
    return canvasTexture(T, 920, 136, (g, w) => {
        g.fillStyle = '#23407a'; g.textAlign = 'center';
        g.font = 'bold 74px Arial, sans-serif'; g.fillText('BALNEÁRIO MUNICIPAL', w / 2, 70, w - 20);
        g.font = 'bold 34px Arial, sans-serif'; g.fillText('SAUNA  ·  PISCINA  ·  FISIOTERAPIA', w / 2, 118);
    });
}
