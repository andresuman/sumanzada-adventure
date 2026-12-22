// Escolhe o modelo 3D dos itens (items.js) e da garrafa (bottle.js), feitos por código.
// Capivaras e personagens contracenam e continuam em imagem: é o desenho do rosto e da roupa que faz a família se reconhecer.
//
// Cada modelo é criado por objeto do Phaser e devolve { root, update(obj, y, seconds) }: y é a altura do centro do
// sprite acima do chão. Geometrias e materiais são compartilhados entre objetos iguais.
import * as THREE from '../vendor/three-0.185.0/three.module.min.js';
import { SCULPTED_ITEMS, COIN_ITEMS } from './items.js';
import { Bottle, bottleParts } from './bottle.js';

// Escala dos sprites de item no Collectibles.js: os modelos esculpidos são feitos em px do jogo para ela
const ITEM_SCALE = 0.25;

export class Models {
    constructor(textureOf, imageOf) {
        this.textureOf = textureOf;      // chave → THREE.Texture
        this.imageOf = imageOf;          // chave → imagem original
        this.shared = new Map();
    }

    // Modelo para a textura que o objeto usa, ou null se ele deve continuar como imagem
    create(key) {
        if (key.startsWith('item_')) return this._item(key);
        if (key === 'bottle2') return new Bottle(this._once(key, bottleParts));
        return null;
    }

    _once(key, build) {
        if (!this.shared.has(key)) this.shared.set(key, build());
        return this.shared.get(key);
    }

    // ── Itens ─────────────────────────────────────────────────────────────────
    // Cada item conhecido tem um modelo esculpido (items.js). Os de COIN_ITEMS, e item novo ainda sem
    // modelo, usam a própria imagem com espessura
    _item(key) {
        const sculpted = SCULPTED_ITEMS[key];
        const { geometry, material, unit } = this._once(key, () => (sculpted
            ? { ...sculpted(), unit: ITEM_SCALE }
            : { ...this._extruded(key), unit: 1 }));
        const root = new THREE.Mesh(geometry, material);
        return {
            root,
            update(obj, y, seconds) {
                root.position.set(obj.x, y, 0);
                root.scale.setScalar(obj.scaleY / unit);
                // Balança de um lado para o outro em vez de dar a volta: de costas não se reconhece o que é. A posição defasa
                // os vizinhos, e a fileira ondula
                root.rotation.set(0.12, Math.sin(seconds * 1.9 - obj.x * 0.02) * 0.85, 0);
            },
        };
    }

    _extruded(key) {
        const coin = COIN_ITEMS[key];
        const { geometry, rim } = extrudeImage(this.imageOf(key), coin ? 0.14 : 0.2);
        return {
            geometry,
            // As faces não recebem luz: girando, metade da volta ficaria escura e o item perderia a cor
            material: [
                new THREE.MeshBasicMaterial({ map: this.textureOf(key), alphaTest: 0.5, side: THREE.DoubleSide, fog: false }),
                new THREE.MeshLambertMaterial({ color: coin || rim, side: THREE.DoubleSide, fog: false }),
            ],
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
function extrudeImage(image, thickness) {
    const w = image.width, h = image.height, { solid, data } = alphaReader(image);
    const depth = Math.min(w, h) * thickness, step = Math.max(1, Math.round(w / 48));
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

function toGeometry(pos, uv) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return g;
}
