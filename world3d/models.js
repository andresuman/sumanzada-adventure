// Modelos 3D dos objetos do jogo que não são personagens: itens, garrafa e capivara.
// Os personagens continuam em imagem: é o desenho do rosto e da roupa que faz a família se reconhecer.
//
// Cada modelo é criado por objeto do Phaser e devolve { root, update(obj, y, seconds) }: y é a altura do centro do
// sprite acima do chão. Geometrias e materiais são compartilhados entre objetos iguais.
import * as THREE from '../vendor/three-0.185.0/three.module.min.js';

export class Models {
    constructor(textureOf, imageOf) {
        this.textureOf = textureOf;      // chave → THREE.Texture
        this.imageOf = imageOf;          // chave → imagem original
        this.shared = new Map();
    }

    // Modelo para a textura que o objeto usa, ou null se ele deve continuar como imagem
    create(key) {
        if (key.startsWith('item_')) return this._item(key);
        if (key === 'bottle2') return this._bottle(key);
        if (key.startsWith('capy_')) return new Capybara(this._once('capy', capybaraParts));
        return null;
    }

    _once(key, build) {
        if (!this.shared.has(key)) this.shared.set(key, build());
        return this.shared.get(key);
    }

    // ── Itens: a imagem ganha espessura e gira ────────────────────────────────
    _item(key) {
        const { geometry, material, height } = this._once(key, () => {
            const image = this.imageOf(key), { geometry: extruded, rim } = extrudeImage(image);
            return {
                geometry: extruded,
                height: image.height,
                // As faces não recebem luz: girando, metade da volta ficaria escura e o item perderia a cor
                material: [
                    new THREE.MeshBasicMaterial({ map: this.textureOf(key), alphaTest: 0.5, side: THREE.DoubleSide, fog: false }),
                    new THREE.MeshLambertMaterial({ color: rim, side: THREE.DoubleSide, fog: false }),
                ],
            };
        });
        const root = new THREE.Mesh(geometry, material);
        return {
            root,
            update(obj, y, seconds) {
                root.position.set(obj.x, y, 0);
                root.scale.setScalar(obj.displayHeight / height);
                // Gira mais devagar quando está de frente, para dar tempo de reconhecer o que é; a posição defasa os vizinhos
                const t = seconds * 1.7 - obj.x * 0.012;
                root.rotation.y = t - 0.42 * Math.sin(2 * t);
            },
        };
    }

    // ── Garrafa: o contorno da imagem vira um sólido de revolução ─────────────
    _bottle(key) {
        const { geometry, material, height } = this._once(key, () => {
            const image = this.imageOf(key);
            return {
                geometry: revolveImage(image),
                height: image.height,
                material: new THREE.MeshLambertMaterial({ map: this.textureOf(key), fog: false, color: new THREE.Color(1.15, 1.15, 1.15) }),
            };
        });
        const root = new THREE.Mesh(geometry, material);
        return {
            root,
            update(obj) {
                const s = obj.displayHeight / height;
                root.scale.setScalar(s);
                root.position.set(obj.x, obj.displayHeight / 2, 0);     // apoiada na calçada, sem afundar como no 2D
            },
        };
    }
}

// Lê a imagem: solid(x, y) diz se o ponto é opaco; data são os pixels RGBA
function alphaReader(image) {
    const c = document.createElement('canvas');
    c.width = image.width; c.height = image.height;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(image, 0, 0);
    const data = g.getImageData(0, 0, c.width, c.height).data;
    const solid = (x, y) => x >= 0 && y >= 0 && x < c.width && y < c.height && data[(Math.floor(y) * c.width + Math.floor(x)) * 4 + 3] > 127;
    return { solid, data };
}

// Duas faces com a imagem (grupo 0) e uma parede lisa em volta do contorno (grupo 1), na cor dominante do desenho.
// Repetir a cor de cada ponto da borda não serve: o contorno é preto e a parede sairia listrada
function extrudeImage(image) {
    const w = image.width, h = image.height, { solid, data } = alphaReader(image);
    const depth = Math.min(w, h) * 0.2, step = Math.max(1, Math.round(w / 48));
    const pos = [], uv = [];
    const quad = (pts, uvs) => [0, 1, 2, 0, 2, 3].forEach(i => { pos.push(...pts[i]); uv.push(...uvs[i]); });
    const X = (x) => x - w / 2, Y = (y) => h / 2 - y, z = depth / 2;

    [z, -z].forEach(d => quad(
        [[X(0), Y(h), d], [X(w), Y(h), d], [X(w), Y(0), d], [X(0), Y(0), d]],
        [[0, 0], [1, 0], [1, 1], [0, 1]],
    ));
    const faceVertices = pos.length / 3;
    const cell = (cx, cy) => solid((cx + 0.5) * step, (cy + 0.5) * step);
    for (let cy = 0; cy * step < h; cy++) {
        for (let cx = 0; cx * step < w; cx++) {
            if (!cell(cx, cy)) continue;
            const x0 = cx * step, x1 = x0 + step, y0 = cy * step, y1 = y0 + step;
            const tint = Array(4).fill([0, 0]);
            const wall = (xa, ya, xb, yb) => quad([[X(xa), Y(ya), z], [X(xb), Y(yb), z], [X(xb), Y(yb), -z], [X(xa), Y(ya), -z]], tint);
            if (!cell(cx - 1, cy)) wall(x0, y0, x0, y1);
            if (!cell(cx + 1, cy)) wall(x1, y0, x1, y1);
            if (!cell(cx, cy - 1)) wall(x0, y0, x1, y0);
            if (!cell(cx, cy + 1)) wall(x0, y1, x1, y1);
        }
    }
    const geometry = toGeometry(pos, uv);
    geometry.addGroup(0, faceVertices, 0);
    geometry.addGroup(faceVertices, pos.length / 3 - faceVertices, 1);

    const rim = dominantColor(data);
    return { geometry, rim };
}

// Cor mais presente na imagem, dando preferência às vivas (a média de vermelho com azul daria lilás)
function dominantColor(data) {
    const bins = new Map();
    for (let i = 0; i < data.length; i += 4) {
        const rgb = [data[i], data[i + 1], data[i + 2]];
        if (data[i + 3] < 128 || rgb[0] + rgb[1] + rgb[2] < 180) continue;         // transparente ou contorno preto
        const key = rgb.map(v => v >> 6).join();
        const vivid = 0.35 + (Math.max(...rgb) - Math.min(...rgb)) / 255;
        const bin = bins.get(key) || { weight: 0, sum: [0, 0, 0] };
        bin.weight += vivid;
        rgb.forEach((v, c) => { bin.sum[c] += v * vivid; });
        bins.set(key, bin);
    }
    const best = [...bins.values()].reduce((a, b) => (b.weight > a.weight ? b : a), { weight: 1, sum: [200, 200, 200] });
    return new THREE.Color().setRGB(...best.sum.map(v => v / best.weight / 255), THREE.SRGBColorSpace);
}

function revolveImage(image) {
    const w = image.width, h = image.height, { solid } = alphaReader(image);
    const profile = [];
    for (let y = 0; y <= h; y += 4) {
        let half = 0;
        const row = Math.min(h - 1, y);
        for (let x = 0; x < w; x++) if (solid(x, row)) half = Math.max(half, Math.abs(x + 0.5 - w / 2));
        profile.push(new THREE.Vector2(half, h / 2 - y));
    }
    profile.push(new THREE.Vector2(0, -h / 2));
    profile.unshift(new THREE.Vector2(0, h / 2));
    const g = new THREE.LatheGeometry(profile.reverse(), 28);
    // Projeta a imagem de frente: o rótulo fica no lugar em vez de dar a volta na garrafa.
    // 0.88 deixa de fora o contorno preto do desenho, que viraria uma faixa na lateral
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) * 0.88 / w, 0.5 + p.getY(i) / h);
    return g;
}

function toGeometry(pos, uv) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return g;
}

// ── Capivara ──────────────────────────────────────────────────────────────────
// Medidas em px do jogo, olhando para a esquerda, com os pés em y = 0. O tamanho acompanha o sprite (61×44)

const FUR = 0xa8683a, FUR_DARK = 0x7f4a28, FUR_LIGHT = 0xc08350, SNOUT = 0x5e3820, HOOF = 0x3f2817;

function capybaraParts() {
    const color = new THREE.Color();
    // Junta peças simples em uma malha facetada com cor por vértice, no mesmo estilo do cenário
    const merge = (pieces) => {
        const pos = [], col = [];
        pieces.forEach(([geo, hex, x, y, z, sx, sy, sz, rz = 0]) => {
            const g = (geo.index ? geo.toNonIndexed() : geo.clone())
                .applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z),
                    new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, rz)), new THREE.Vector3(sx, sy, sz)));
            pos.push(...g.attributes.position.array);
            color.set(hex);
            for (let i = 0; i < g.attributes.position.count; i++) col.push(color.r, color.g, color.b);
        });
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
        g.computeVertexNormals();
        return g;
    };
    const ball = new THREE.IcosahedronGeometry(1, 2), small = new THREE.IcosahedronGeometry(1, 1);
    const block = new THREE.BoxGeometry(1, 1, 1), leg = new THREE.CylinderGeometry(1, 0.72, 1, 7);
    return {
        material: new THREE.MeshLambertMaterial({ vertexColors: true, fog: false }),
        dark: new THREE.MeshBasicMaterial({ color: 0x16100c, fog: false }),
        shine: new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }),
        body: merge([
            [ball, FUR, 7, 21, 0, 19, 13.5, 12.5],                    // garupa
            [ball, FUR, -5, 21, 0, 16, 12, 11.5],                     // peito
            [ball, FUR_LIGHT, 1, 14.5, 0, 17, 6.5, 10.5],             // barriga
            [small, FUR_DARK, 25.5, 19, 0, 2, 2.6, 2],                // toco de rabo
        ]),
        head: merge([                                                 // origem no pescoço
            [ball, FUR, -1, 1, 0, 10, 9, 8.2],
            [ball, FUR, -8, 0, 0, 10.5, 8, 7.4],
            [ball, FUR_LIGHT, -9, -4, 0, 8, 4.2, 6.4],
            [block, SNOUT, -17.2, 0.8, 0, 3.4, 8.4, 10.4, -0.08],     // focinho quadrado, a marca da capivara
            [small, HOOF, -19.2, 2.6, 2.6, 0.9, 1.2, 1.3], [small, HOOF, -19.2, 2.6, -2.6, 0.9, 1.2, 1.3],
            [small, FUR_DARK, 1.5, 9.4, 5, 2.2, 3, 1.6], [small, FUR_DARK, 1.5, 9.4, -5, 2.2, 3, 1.6],
        ]),
        leg: merge([[leg, FUR_DARK, 0, -5.5, 0, 3.7, 12, 3.7], [block, HOOF, -0.8, -12.2, 0, 6, 2.4, 5]]),
        eye: small,
        lid: block,
    };
}

class Capybara {
    constructor(parts) {
        this.root = new THREE.Group();
        this.root.rotation.y = 0.42;        // um pouco virada para a câmera: mostra o rosto
        this.torso = new THREE.Group();
        this.head = new THREE.Group();
        this.head.position.set(-17, 28, 0);
        const mesh = (geometry, material, parent, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx) => {
            const m = new THREE.Mesh(geometry, material);
            m.position.set(x, y, z); m.scale.set(sx, sy, sz);
            parent.add(m);
            return m;
        };
        mesh(parts.body, parts.material, this.torso);
        mesh(parts.head, parts.material, this.head);
        this.open = [6.9, -6.9].flatMap(z => [
            mesh(parts.eye, parts.dark, this.head, -5.6, 4.2, z, 1.7, 1.9, 1.3),
            mesh(parts.eye, parts.shine, this.head, -6.2, 4.9, z + Math.sign(z) * 1.05, 0.55),
        ]);
        this.closed = [7.6, -7.6].map(z => mesh(parts.lid, parts.dark, this.head, -5.6, 3.6, z, 4, 0.9, 1));
        this.legs = [[-11, 5.5, 0], [-9, -5.5, Math.PI], [14, 6, Math.PI], [16, -6, 0]].map(([x, z, phase]) =>
            Object.assign(mesh(parts.leg, parts.material, this.root, x, 13.4, z), { phase }));
        this.torso.add(this.head);
        this.root.add(this.torso);
    }

    update(obj) {
        const resting = obj.texture.key.startsWith('capy_flat');
        const s = resting ? this.size : (this.size = obj.displayWidth / 61);
        this.root.position.set(obj.x, 0, 0);
        this.root.scale.set(obj.flipX ? -s : s, s, s);

        // As patas seguem a distância andada, e não o relógio: não patinam quando ela acelera
        const step = obj.x * 0.17;
        this.legs.forEach(l => {
            l.visible = !resting;
            l.rotation.z = Math.sin(step + l.phase) * 0.5;
        });
        // Pisada, ela deita e fecha os olhos: descansa em vez de se machucar
        this.torso.position.y = resting ? -7.5 : Math.abs(Math.sin(step)) * 0.9;
        this.torso.scale.set(resting ? 1.08 : 1, resting ? 0.84 : 1, 1);
        this.head.rotation.z = resting ? 0.2 : Math.sin(step * 2) * 0.03;
        this.head.position.y = resting ? 21 : 28;
        this.open.forEach(m => { m.visible = !resting; });
        this.closed.forEach(m => { m.visible = resting; });
    }
}
