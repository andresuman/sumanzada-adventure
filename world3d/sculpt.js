// Ferramentas para esculpir modelos low-poly por código: junta peças em uma malha facetada com cor por vértice, no mesmo
// estilo do cenário.
import * as THREE from '../vendor/three-0.185.0/three.module.min.js';

export class Sculpt {
    constructor() {
        this.pos = [];
        this.col = [];
        this.seed = 7;
    }

    _random() {
        this.seed = (this.seed * 1664525 + 1013904223) >>> 0;
        return this.seed / 4294967296;
    }

    // color: 0xrrggbb ou função (x, y, z do centro da face, nas coordenadas do modelo) → 0xrrggbb
    // o: x, y, z, rx, ry, rz, s (escala igual nos três eixos), sx, sy, sz; vary: variação de tom entre faces (0–1), que dá textura
    add(geometry, color, o = {}) {
        const s = o.s || 1;
        const m = new THREE.Matrix4().compose(
            new THREE.Vector3(o.x || 0, o.y || 0, o.z || 0),
            new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0)),
            new THREE.Vector3((o.sx || 1) * s, (o.sy || 1) * s, (o.sz || 1) * s),
        );
        const g = (geometry.index ? geometry.toNonIndexed() : geometry.clone()).applyMatrix4(m);
        const p = g.attributes.position.array, c = new THREE.Color();
        for (let i = 0; i < p.length; i += 9) {
            for (let k = 0; k < 9; k++) this.pos.push(p[i + k]);
            c.set(typeof color === 'function'
                ? color((p[i] + p[i + 3] + p[i + 6]) / 3, (p[i + 1] + p[i + 4] + p[i + 7]) / 3, (p[i + 2] + p[i + 5] + p[i + 8]) / 3)
                : color);
            if (o.vary) c.multiplyScalar(1 + (this._random() - 0.5) * 2 * o.vary);
            for (let k = 0; k < 3; k++) this.col.push(c.r, c.g, c.b);
        }
        g.dispose();
        return this;
    }

    // Barra entre dois pontos
    bar(a, b, radius, color, sides = 6, radiusB = radius) {
        const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), dir = vb.clone().sub(va), len = dir.length();
        const g = new THREE.CylinderGeometry(radiusB, radius, len, sides);
        g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
        const mid = va.add(vb).multiplyScalar(0.5);
        return this.add(g, color, { x: mid.x, y: mid.y, z: mid.z });
    }

    // Tubo que passa pelos pontos
    tube(points, radius, color, segments = 24, sides = 6, closed = false) {
        const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)), closed);
        return this.add(new THREE.TubeGeometry(curve, segments, radius, sides, closed), color);
    }

    build() {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
        g.computeVertexNormals();       // sem índice: cada face com a própria normal (facetado)
        return g;
    }
}

// Corpo contínuo ao longo do eixo x: cada seção é [x, altura do centro, meia altura, meia largura].
// `square` > 2 deixa o contorno mais quadrado que uma elipse; `sides` = lados do contorno
export function loft(sections, sides = 12, square = 2) {
    const ring = ([x, y, ry, rz]) => Array.from({ length: sides }, (_, i) => {
        const a = (i / sides) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        const bend = (v) => Math.sign(v) * Math.abs(v) ** (2 / square);
        return [x, y + bend(c) * ry, bend(s) * rz];
    });
    const rings = sections.map(ring), pos = [];
    const tri = (a, b, c) => pos.push(...a, ...b, ...c);
    for (let r = 0; r < rings.length - 1; r++) {
        for (let i = 0; i < sides; i++) {
            const j = (i + 1) % sides, a = rings[r][i], b = rings[r][j], c = rings[r + 1][j], d = rings[r + 1][i];
            tri(a, b, c); tri(a, c, d);
        }
    }
    const first = sections[0], last = sections[sections.length - 1], end = rings.length - 1;
    for (let i = 0; i < sides; i++) {
        const j = (i + 1) % sides;
        tri([first[0], first[1], 0], rings[0][j], rings[0][i]);
        tri([last[0], last[1], 0], rings[end][i], rings[end][j]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    return g;
}
