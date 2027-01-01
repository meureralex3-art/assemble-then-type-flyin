// Geometria procedural: junta peças com cor por vértice, cria carros, árvores, palmeiras e casas.
const M4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
// partes: [geometria, cor, matriz]
function merge(parts) {
  const P = [], N = [], T = [], K = [];
  for (const [src, color, m] of parts) {
    const g = src.index ? src.toNonIndexed() : src.clone(); if (m) g.applyMatrix4(m);
    const p = g.attributes.position, c = color && C(color), vc = g.attributes.color, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(g.attributes.normal.getX(i), g.attributes.normal.getY(i), g.attributes.normal.getZ(i));
      T.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0); vc ? K.push(vc.getX(i), vc.getY(i), vc.getZ(i)) : c ? K.push(c.r, c.g, c.b) : K.push(1, 1, 1);
    }
  }
  const g = new THREE.BufferGeometry(), set = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
  set('position', P, 3); set('normal', N, 3); set('uv', T, 2); set('color', K, 3); return g;
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, n = 10, open = false) => new THREE.CylinderGeometry(a, b, h, n, 1, open);

// ---------- carro ----------
const keyed = ks => { const f = z => { let i = 0; while (i < ks.length - 2 && z > ks[i + 1][0]) i++; const [a, u] = ks[i], [b, v] = ks[i + 1]; return lerp(u, v, clamp((z - a) / (b - a), 0, 1)); }; return z => { let s = 0; for (let k = -3; k <= 3; k++) s += f(z + k * .05); return s / 7; }; };
// Casca: nz estações, nf ângulos; fn devolve [x,y]; kind separa os triângulos por material
function loft(z0, z1, nz, nf, fn, kind) {
  const pos = [], nor = new THREE.BufferGeometry(), idx = [], out = {};
  for (let i = 0; i <= nz; i++) for (let j = 0; j <= nf; j++) { const z = lerp(z0, z1, i / nz), [x, y] = fn(z, j / nf * Math.PI); pos.push(x, y, z); }
  const tri = (k, a, b, c) => { idx.push(a, b, c); (out[k] ||= []).push(a, b, c); };
  for (let i = 0; i < nz; i++) for (let j = 0; j < nf; j++) { const a = i * (nf + 1) + j, b = a + nf + 1, k = kind(lerp(z0, z1, (i + .5) / nz), (j + .5) / nf); tri(k, a, a + 1, b); tri(k, b, a + 1, b + 1); }
  nor.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); nor.setIndex(idx); nor.computeVertexNormals();
  const made = {}; for (const k in out) { const g = nor.clone(); g.setIndex(out[k]); made[k] = g; } return made;
}
const WHEELS = [[-.84, 1.36], [.84, 1.36], [-.86, -1.36], [.86, -1.36]], WR = .35;
const CAR = (() => {
  const top = keyed([[-2.25, .84], [-2.05, .95], [-1.5, .97], [-.6, .9], [.7, .8], [1.3, .77], [1.9, .62], [2.25, .46]]);
  const wid = keyed([[-2.25, .88], [-2, .96], [-1.35, 1.02], [-.3, .93], [.8, .92], [1.36, .99], [1.95, .9], [2.25, .66]]);
  const ctop = keyed([[-1.75, .9], [-1.1, 1.1], [-.45, 1.25], [.05, 1.25], [.5, 1.07], [1.1, .76]]), cwid = keyed([[-1.75, .6], [-1, .74], [-.3, .78], [.3, .78], [1.1, .7]]);
  const pw = (v, p) => Math.sign(v) * Math.abs(v) ** p;
  const bot = z => { let y = .2; for (const w of [1.36, -1.36]) { const d = .43 ** 2 - (z - w) ** 2; if (d > 0) y = Math.max(y, WR + Math.sqrt(d)); } return y; };
  const body = loft(-2.25, 2.25, 110, 40, (z, f) => { const b = Math.min(bot(z), top(z) - .04); return [wid(z) * pw(Math.cos(f), .42), b + (top(z) - b) * Math.abs(Math.sin(f)) ** .62]; }, (z, j) => { const q = Math.abs(j - .5); return q > .045 && q < .12 ? 'stripe' : 'paint'; });
  const cab = loft(-1.75, 1.1, 40, 40, (z, f) => [cwid(z) * pw(Math.cos(f), .55), .7 + (ctop(z) - .7) * Math.abs(Math.sin(f)) ** .8], (z, j) => { const q = Math.abs(j - .5), roof = z > -.72 && z < .16 && q < .27; if (roof) return q > .045 && q < .12 ? 'stripe' : 'paint'; return q > .25 && q < .29 || Math.abs(z + .5) < .05 && q > .2 ? 'paint' : 'glass'; });
  // tampa traseira e dianteira
  const cap = (z, flip) => { const s = new THREE.Shape(); for (let j = 0; j <= 40; j++) { const f = j / 40 * Math.PI, x = wid(z) * pw(Math.cos(f), .42), y = .2 + (top(z) - .2) * Math.abs(Math.sin(f)) ** .62; j ? s.lineTo(x, y) : s.moveTo(x, y); } const g = new THREE.ShapeGeometry(s); if (flip) g.rotateY(Math.PI); g.translate(0, 0, z); return g; };
  const B = -2.25, dk = '#0b0b10', sides = f => [-1, 1].flatMap(f);
  const wing = box(1.84, .035, .34);
  return {
    paint: merge([[body.paint], [cab.paint], [cap(B, true)], [cap(2.25, false)], [wing, null, M4(0, 1.27, -2.03, -.1)], ...sides(s => [[box(.03, .2, .38), null, M4(s * .92, 1.24, -2.03)], [new THREE.SphereGeometry(.1, 12, 8), null, M4(s * .95, .97, .52, 0, 0, 0, 1.25, .75, .8)]])]),
    stripe: merge([[body.stripe], [cab.stripe]]),
    glass: merge([[cab.glass], ...sides(s => [[new THREE.SphereGeometry(.13, 12, 8), null, M4(s * .62, .55, 1.98, .5, s * .25, 0, 1.5, .5, 1)]])]),
    dark: merge([[box(1.44, .42, 3.4), dk, M4(0, .4, -.35)], [box(1.72, .24, .05), dk, M4(0, .68, B - .01)], [box(1.66, .2, .24), '#15151b', M4(0, .28, B + .06)], [box(1.3, .1, .1), dk, M4(0, .3, 2.24)], [box(1.9, .05, 2.2), dk, M4(0, .2, 0)],
      ...[-.5, -.25, 0, .25, .5].map(x => [box(.025, .17, .3), '#26262e', M4(x, .26, B - .02)]), ...sides(s => [[box(.05, .3, .08), dk, M4(s * .6, 1.1, -2)], [cyl(.075, .075, .14, 18, true), '#9a98a5', M4(s * .62, .32, B - .03, Math.PI / 2)], [new THREE.CircleGeometry(.07, 16), '#020202', M4(s * .62, .32, B - .07, 0, Math.PI)]]),
      [box(.5, .13, .02), '#e9e6da', M4(0, .5, B - .03)], [box(.5, .03, .022), '#2b4c9b', M4(0, .555, B - .031)]]),
    tail: merge(sides(s => [[box(.52, .055, .03), null, M4(s * .54, .74, B - .035)], [box(.2, .1, .03), null, M4(s * .7, .64, B - .035)]])),
    head: merge(sides(s => [[box(.3, .05, .06), null, M4(s * .6, .6, 2.08, .5, s * .3)]])),
    wheel: merge([[new THREE.LatheGeometry([[.2, -.13], [.3, -.14], [.34, -.12], [.35, -.07], [.35, .07], [.34, .12], [.3, .14], [.2, .13]].map(p => new THREE.Vector2(...p)), 28), '#0d0d10', M4(0, 0, 0, 0, 0, Math.PI / 2)],
      [cyl(.245, .245, .22, 24, true), '#8b8b95', M4(0, 0, 0, 0, 0, Math.PI / 2)], [cyl(.18, .18, .03, 20), '#55555e', M4(0, 0, 0, 0, 0, Math.PI / 2)], [cyl(.06, .06, .27, 12), '#c9c9d2', M4(0, 0, 0, 0, 0, Math.PI / 2)], [cyl(.245, .245, .01, 20), '#17171c', M4(0, 0, 0, 0, 0, Math.PI / 2)],
      ...Array.from({ length: 10 }, (_, i) => [box(.02, .2, .042), '#c9c9d2', M4(i % 2 ? .115 : -.115, 0, 0).premultiply(new THREE.Matrix4().makeRotationX((i >> 1) / 5 * TAU)).multiply(M4(0, .14, 0))])]),
  };
})();

// ---------- plantas e objetos ----------
// Copa: cartões de folhas com normais apontando para fora
function crown(list, n, seed, hi, lo) {
  const r = rng(seed), out = [], a = C(hi), b = C(lo), v = new THREE.Vector3();
  for (const [cx, cy, cz, R, k = .8] of list) for (let i = 0; i < n; i++) {
    const y = 1 - 2 * (i + .5) / n, q = Math.sqrt(1 - y * y), f = i * 2.39996 + seed, rad = R * (.72 + r() * .3), g = new THREE.PlaneGeometry(R * .95, R * .95);
    g.applyMatrix4(M4(cx + Math.cos(f) * q * rad, cy + y * rad * k, cz + Math.sin(f) * q * rad, (r() - .5) * 2.4, f + r() * 2, r() * 6));
    const p = g.attributes.position, N = g.attributes.normal, K = [];
    for (let j = 0; j < 4; j++) { v.set(p.getX(j) - cx, p.getY(j) - cy + R * .25, p.getZ(j) - cz).normalize(); N.setXYZ(j, v.x, v.y, v.z); const c = b.clone().lerp(a, clamp(.5 + v.y * .55 + (r() - .5) * .3, 0, 1)); K.push(c.r, c.g, c.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); out.push([g]);
  }
  return out;
}
const tuft = [.5, .5]; // ponto cheio da textura, usado pelos troncos
const solidUV = (g, u, v) => { const t = g.attributes.uv; for (let i = 0; i < t.count; i++) t.setXY(i, u, v); return g; };
const treeGeo = (hi, lo, seed) => merge([[solidUV(cyl(.16, .34, 4, 8), .5, .5), '#6b4b36', M4(0, 2, 0)], [solidUV(cyl(.08, .15, 2.4, 6), .5, .5), '#6b4b36', M4(.7, 4, .2, .2, 0, -.7)], [solidUV(cyl(.08, .15, 2.4, 6), .5, .5), '#6b4b36', M4(-.7, 4.1, -.2, -.3, 0, .7)],
  ...crown([[0, 6.6, 0, 2.3], [1.7, 5.4, .4, 1.7], [-1.7, 5.5, -.3, 1.8], [.2, 5.3, 1.6, 1.5], [-.2, 5.5, -1.7, 1.5]], 24, seed, hi, lo)]);
const PALM = (() => {
  const trunk = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, -.3, 0], [.15, 2.5, 0], [.6, 5.5, .1], [1.3, 8.4, .1]].map(p => new THREE.Vector3(...p))), 14, .17, 7), leaves = [];
  solidUV(trunk, .5, .5);
  for (let i = 0; i < 15; i++) {
    const g = new THREE.PlaneGeometry(4.2, 1.5, 7, 2), p = g.attributes.position, up = i % 3 === 0 ? .75 : i % 3 === 1 ? .35 : .05;
    for (let j = 0; j < p.count; j++) { const t = (p.getX(j) + 2.1) / 4.2, w = p.getY(j); p.setXYZ(j, t * 3.9, Math.sin(up) * t * 3.8 - t * t * (2.5 + up * .8) - Math.abs(w) * .45, w); }
    g.computeVertexNormals(); const n = g.attributes.normal; for (let j = 0; j < n.count; j++) if (n.getY(j) < 0) n.setXYZ(j, -n.getX(j), -n.getY(j), -n.getZ(j));
    leaves.push([g, ['#6fa83e', '#4f8c38', '#7d9a3a'][i % 3], M4(1.3, 8.4, .1, 0, i * 2.4)]);
  }
  return merge([[trunk, '#8a6a4b'], ...[0, 2, 4].map(a => [solidUV(new THREE.IcosahedronGeometry(.17, 1), .5, .5), '#6b4020', M4(1.3 + Math.cos(a) * .2, 8.15, .1 + Math.sin(a) * .2)]), ...leaves]);
})();
const ROCK = (() => { const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + .18 * Math.sin(x * 4 + 1) * Math.cos(z * 3.4) + .1 * Math.sin(y * 7 + x * 5); p.setXYZ(i, x * k * 1.3, y * k * .8, z * k); } g.computeVertexNormals(); return merge([[g, '#8d8582']]); })();
const SHADE = merge([[cyl(.03, .03, 2.3, 6), '#f4eee0', M4(0, 1.1, 0)], ...Array.from({ length: 8 }, (_, i) => [new THREE.ConeGeometry(1.35, .5, 3, 1, true, i * TAU / 8, TAU / 8), i % 2 ? '#fff3dc' : '#f04e33', M4(0, 2.25, 0)]), [box(.6, .06, 1.7), '#1f9c9e', M4(1.3, .35, 0)], [box(.6, .06, .7), '#1f9c9e', M4(1.3, .58, -1, .8)], [box(.5, .3, 1.5), '#e9e2d2', M4(1.3, .17, 0)]]);
const LAMP = merge([[cyl(.07, .11, 7.4, 8), '#4b4e5c', M4(0, 3.7, 0)], [cyl(.05, .05, 2.2, 6), '#4b4e5c', M4(1.05, 7.62, 0, 0, 0, Math.PI / 2)], [box(.8, .1, .3), '#3a3c48', M4(2.1, 7.66, 0)]]);
const SIGN = merge([[box(.08, 1.5, .08), '#5a5864', M4(-.8, .75, .06)], [box(.08, 1.5, .08), '#5a5864', M4(.8, .75, .06)], [box(2.5, 1.3, .05), '#2b2933', M4(0, 1.75, .04)]]);
const ADPOST = merge([[box(.2, 3.4, .2), '#4a4854', M4(-2, 1.7, .2)], [box(.2, 3.4, .2), '#4a4854', M4(2, 1.7, .2)], [box(6.3, 3.3, .2), '#2b2933', M4(0, 4.5, .13)]]);
const BUSH = merge(crown([[0, .5, 0, .9, .7], [.9, .4, .3, .7, .7], [-.8, .4, -.2, .7, .7]], 14, 9, '#8fb653', '#2f5a30'));
const GRASS = merge([0, 1.05, 2.1].map(a => { const g = new THREE.PlaneGeometry(1.5, .62); g.translate(0, .29, 0); g.rotateY(a); const n = g.attributes.normal; for (let i = 0; i < 4; i++) n.setXYZ(i, 0, 1, 0); g.setAttribute('color', new THREE.Float32BufferAttribute([.9, 1, .6, .9, 1, .6, .3, .4, .2, .3, .4, .2], 3)); return [g]; }));
// casa: caixa com janelas; cada andar e cada vão ocupam 1/4 da textura
const houseGeo = (w, h, d, cols, rows) => { const g = box(w, h, d), t = g.attributes.uv; for (let i = 0; i < t.count; i++) { const f = i >> 2; f === 2 || f === 3 ? t.setXY(i, .02, .02) : t.setXY(i, t.getX(i) * cols / 4, t.getY(i) * rows / 4); } g.translate(0, h / 2, 0); return merge([[g]]); };
const ROOF = (() => { const g = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1); g.rotateY(Math.PI / 4); g.translate(0, .5, 0); return merge([[g, '#b2563a']]); })();
const CAN = merge([[cyl(.26, .26, .75, 20), '#ff4a2c', M4(0, .5, 0)], [new THREE.SphereGeometry(.26, 18, 9, 0, 7, 0, 1.6), '#ff4a2c', M4(0, .875, 0, 0, 0, 0, 1, .6, 1)], [cyl(.09, .09, .2, 12), '#eee', M4(0, 1.1, 0)], [cyl(.265, .265, .14, 20), '#ffe27a', M4(0, .55, 0)]]);

// ---------- cidade, montanha e roça ----------
const memo = {}, once = (k, f) => (memo[k] ||= f());
// torre: w/h em metros; off escolhe outro pedaço da textura de janelas
const towerGeo = (w, h, d, off) => { const g = box(w, h, d), t = g.attributes.uv; for (let i = 0; i < t.count; i++) { const f = i >> 2; f === 2 || f === 3 ? t.setXY(i, .002, .002) : t.setXY(i, (Math.round(w / 2.6) * t.getX(i) + off + f * 3) / 16, (Math.round(h / 3.1) * t.getY(i) + off) / 16); } g.translate(0, h / 2, 0); return merge([[g]]); };
const pineGeo = () => merge([[solidUV(cyl(.08, .26, 9, 7), .5, .5), '#5a4232', M4(0, 4.5, 0)], ...[[1.9, 2.2], [3.4, 1.9], [4.9, 1.55], [6.3, 1.15], [7.6, .8], [8.7, .45]].flatMap(([y, R]) => crown([[0, y, 0, R, .42]], 15, y * 10 | 0, '#6c9a52', '#1f4430'))]);
// araucária: tronco alto e copa em candelabro
const araucGeo = () => { const tips = [], arms = []; for (let i = 0; i < 9; i++) { const a = i * TAU / 9, R = 3.1; tips.push([Math.cos(a) * R, 11.6, Math.sin(a) * R, .95, .6]); arms.push([solidUV(cyl(.05, .1, 3.2, 5), .5, .5), '#5f4838', new THREE.Matrix4().makeRotationY(-a).multiply(M4(1.5, 11.1, 0, 0, 0, -Math.PI / 2 + .25))]); } for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + .3; tips.push([Math.cos(a) * 1.6, 12.5, Math.sin(a) * 1.6, .9, .6]); } tips.push([0, 12.9, 0, .8, .6]); return merge([[solidUV(cyl(.17, .36, 12.6, 8), .5, .5), '#6a5040', M4(0, 6.3, 0)], ...arms, ...crown(tips, 12, 4, '#5f9150', '#1c4030')]); };
const cowGeo = () => {
  const blob = (sx, sy, sz, x, y, z, rx, spots) => { const g = new THREE.SphereGeometry(1, 20, 14), p = g.attributes.position, K = []; for (let i = 0; i < p.count; i++) { const v = spots && Math.sin(p.getX(i) * 3.1 + 1) + Math.sin(p.getY(i) * 3.7 + p.getZ(i) * 4.3) > .55 ? .03 : .78; K.push(v, v * .97, v * .9); } g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); return [g, null, M4(x, y, z, rx, 0, 0, sx, sy, sz)]; };
  return merge([blob(.42, .46, .92, 0, 1.12, 0, 0, 1), blob(.24, .3, .44, 0, 1.3, .95, -.5, 1), blob(.17, .19, .34, 0, 1.38, 1.36, .5, 0), [new THREE.SphereGeometry(.12, 10, 8), '#c98f86', M4(0, 1.22, 1.62)], ...[-1, 1].flatMap(s => [[box(.2, .05, .1), '#3a2a22', M4(s * .25, 1.52, 1.2, 0, 0, s * .3)], [new THREE.ConeGeometry(.03, .18, 6), '#e6dcc4', M4(s * .12, 1.66, 1.2, 0, 0, -s * .5)], [cyl(.075, .06, .85, 7), '#d9d3c6', M4(s * .24, .42, .58)], [cyl(.075, .06, .85, 7), '#2a2422', M4(s * .24, .42, -.62)]]), [cyl(.02, .03, .8, 5), '#2a2422', M4(0, 1, -.95, .15)], [new THREE.SphereGeometry(.15, 8, 6), '#d9a79c', M4(0, .72, -.35)]]);
};
const hayGeo = () => merge([[cyl(.85, .85, 1.3, 26), '#d9b25c', M4(0, .85, 0, 0, 0, Math.PI / 2)], ...[.3, .5, .7].flatMap(r => [-1, 1].map(s => [new THREE.TorusGeometry(r, .03, 5, 24), '#9c7631', M4(s * .655, .85, 0, 0, Math.PI / 2)]))]);
const barnGeo = () => merge([[box(11, 5, 15), '#a8382a', M4(0, 2.5, 0)], ...[-1, 1].flatMap(s => [[box(6.9, .25, 16), '#57504e', M4(s * 2.95, 6.55, 0, 0, 0, -s * .53)], [box(3.4, 3.6, .1), '#f0e6d4', M4(0, 1.8, s * 7.52)], [box(3, 3.2, .12), '#7e2a20', M4(0, 1.65, s * 7.53)], [box(.16, 4.4, .14), '#f0e6d4', M4(0, 1.7, s * 7.56, 0, 0, .75)], [box(.16, 4.4, .14), '#f0e6d4', M4(0, 1.7, s * 7.56, 0, 0, -.75)], [box(.12, 1.2, 1.2), '#f0e6d4', M4(s * 5.52, 2.9, 3.5)], [box(.12, 1.2, 1.2), '#f0e6d4', M4(s * 5.52, 2.9, -3.5)]]),
  ...[[7.3, 5.4], [5, 6.5], [2.6, 7.5]].map(([w, y]) => [box(w * 1.3, 1.2, 14.9), '#a8382a', M4(0, y, 0)]), [cyl(2, 2, 10, 24), '#b9bcc0', M4(10, 5, -3)], [new THREE.SphereGeometry(2, 24, 10, 0, 7, 0, 1.58), '#d3d6d9', M4(10, 10, -3)], ...[2, 4, 6, 8].map(y => [cyl(2.04, 2.04, .12, 24), '#8d9196', M4(10, y, -3)])]);
const millGeo = () => merge([...[-1, 1].flatMap(a => [-1, 1].map(b => [cyl(.05, .07, 10.2, 5), '#8a8d92', M4(a * .6, 5, b * .6, b * -.1, 0, a * .1)])), ...[1.5, 3.5, 5.5, 7.5].map((y, i) => [box(2 - i * .34, .06, 2 - i * .34), '#8a8d92', M4(0, y, 0)]), ...Array.from({ length: 14 }, (_, i) => [box(.34, 1.25, .03), '#e9ecef', M4(0, 10.4, .5).multiply(M4(0, 0, 0, 0, 0, i / 14 * TAU)).multiply(M4(0, .95, 0, 0, .5, 0))]), [box(.05, .8, 1.3), '#c8402c', M4(0, 10.4, -1.3)], [cyl(.05, .05, 1.6, 6), '#8a8d92', M4(0, 10.4, -.2, Math.PI / 2)]]);
const cornGeo = () => merge([0, 1.57].map(a => { const g = new THREE.PlaneGeometry(1.7, 2.5); g.translate(0, 1.2, 0); g.rotateY(a); const n = g.attributes.normal; for (let i = 0; i < 4; i++) n.setXYZ(i, 0, 1, .2); g.setAttribute('color', new THREE.Float32BufferAttribute([1, .95, .5, 1, .95, .5, .3, .42, .16, .3, .42, .16], 3)); return [g]; }));
const bridgeGeo = () => merge([[box(25, .5, 3), '#8d8b94', M4(0, 7.4, 0)], ...[-1, 1].flatMap(s => [[box(25, .1, .1), '#c9c6cf', M4(0, 8.8, s * 1.4)], [box(1, 7.2, 2.4), '#77757f', M4(s * 11.6, 3.6, 0)], ...Array.from({ length: 17 }, (_, i) => [box(.06, 1.2, .06), '#c9c6cf', M4(i * 1.5 - 12, 8.2, s * 1.4)])])]);
