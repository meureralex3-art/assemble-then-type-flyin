// São Paulo 1930 — the three sets: Centro (Anhangabaú, Triângulo, Centro Novo, Brás chimneys
// on the horizon), Avenida Paulista, and a working-class bairro (Brás / Mooca).
import * as THREE from 'three';
import {
  Kit, SignAtlas, TILE, trs, rand, randi, pick, chance, rnd, smooth, C, setSeed, mergeGeometries,
  cobbleTex, asphaltTex, pavementTex, grassTex, dirtTex, facadeTex, tileTex, softPuffTex, clockTex,
  person, bondeAberto, bondeCamarao, automovel, caminhao, carroca, bicicleta, tree, palmeira,
} from './lib.js';

const FACADE = ['#d8cfbd', '#cdbfa5', '#e2dccd', '#bfb39c', '#c9b892', '#d6c6a8', '#b5a991', '#e6dfd0', '#a89c88', '#cbbfae', '#9c8a76', '#d9c9b4'];
const SHOPS = ['ALFAIATARIA', 'CHAPELARIA', 'CASA DE CALÇADOS', 'ARMARINHO', 'CAFÉ', 'CONFEITARIA', 'FARMÁCIA', 'LIVRARIA', 'JOALHERIA',
  'CASA DE MODAS', 'TECIDOS', 'BAZAR', 'RELOJOARIA', 'PAPELARIA', 'ÓTICA', 'BAR E RESTAURANTE', 'CASA LOTÉRICA', 'PERFUMARIA',
  'FERRAGENS', 'CASA DE MÚSICA', 'ARMAZÉM', 'PADARIA', 'BARBEARIA', 'SECOS E MOLHADOS', 'CHARUTARIA', 'DROGARIA', 'FOTOGRAFIA', 'BANCO'];

// ---------------------------------------------------------------- shared generators
// Distant city masses: one merged mesh for walls (window texture), one for roofs (tiles)
class CityMass {
  constructor() { this.tiles = new Map(); }
  tile(x, z) {
    const key = Math.floor(x / TILE) + ',' + Math.floor(z / TILE);
    if (!this.tiles.has(key)) this.tiles.set(key, { walls: [], roofs: [], flats: [] });
    return this.tiles.get(key);
  }
  add(x, y, z, w, d, h, ry, col, roof = 'hip') {
    const T = this.tile(x, z);
    const g = new THREE.BoxGeometry(w, h, d);
    const uv = g.attributes.uv;
    for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) {
      const i = f * 4 + k;
      if (f === 2 || f === 3) uv.setXY(i, 0.02, 0.98);
      else uv.setXY(i, uv.getX(i) * ((f < 2 ? d : w) / 4), uv.getY(i) * (h / 4.2));
    }
    const c = C(col); const cols = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < cols.length; i += 3) { cols[i] = c.r; cols[i + 1] = c.g; cols[i + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    g.applyMatrix4(trs(x, y + h / 2 - 2, z, 1, 1, 1, ry)); T.walls.push(g);
    if (roof === 'hip' || roof === 'gable') {
      const rh = Math.min(w, d) * 0.32;
      const along = w >= d;
      const base = new THREE.BoxGeometry(1, 1, 1); const p = base.attributes.position;
      for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setZ(i, 0); if (roof === 'hip') p.setX(i, p.getX(i) * 0.5); }
      base.computeVertexNormals();
      const ruv = base.attributes.uv; for (let i = 0; i < ruv.count; i++) ruv.setXY(i, ruv.getX(i) * Math.max(w, d) / 2, ruv.getY(i) * Math.min(w, d) / 2);
      base.applyMatrix4(trs(x, y + h - 2 + rh / 2, z, along ? w + 0.6 : d + 0.6, rh, along ? d + 0.6 : w + 0.6, ry + (along ? 0 : Math.PI / 2)));
      T.roofs.push(base);
    } else {
      const g2 = new THREE.BoxGeometry(w + 0.4, 0.8, d + 0.4); g2.applyMatrix4(trs(x, y + h - 2 + 0.3, z, 1, 1, 1, ry));
      T.flats.push(g2);
    }
  }
  build(parent) {
    const mW = new THREE.MeshLambertMaterial({ map: facadeTex(), vertexColors: true });
    const mR = new THREE.MeshLambertMaterial({ map: tileTex() });
    const mF = new THREE.MeshLambertMaterial({ color: '#6e6a63' });
    for (const T of this.tiles.values()) for (const [list, mat] of [[T.walls, mW], [T.roofs, mR], [T.flats, mF]]) {
      if (!list.length) continue;
      const m = new THREE.Mesh(mergeGeometries(list), mat);
      m.castShadow = m.receiveShadow = true; parent.add(m);
    }
  }
}

// Smoke plumes from chimneys (sprites, animated deterministically)
class Smoke {
  constructor(parent, base, { n = 22, rise = 3.2, wind = [2.4, 0, 0.8], size = 6, dark = 0.55, life = 14 } = {}) {
    this.base = base; this.parts = []; this.cfg = { rise, wind, size, life };
    const mat = new THREE.SpriteMaterial({ map: Smoke.tex || (Smoke.tex = softPuffTex()), color: new THREE.Color(dark, dark, dark * 0.98), transparent: true, depthWrite: false, opacity: 0.8 });
    for (let i = 0; i < n; i++) {
      const s = new THREE.Sprite(mat.clone()); s.userData = { off: i / n * life, j: [rnd() - 0.5, rnd() - 0.5], rot: rnd() * 6 };
      parent.add(s); this.parts.push(s);
    }
  }
  update(t) {
    const { rise, wind, size, life } = this.cfg;
    for (const s of this.parts) {
      const a = (t + s.userData.off) % life, u = a / life;
      s.position.set(this.base.x + wind[0] * a + s.userData.j[0] * a * 0.8, this.base.y + rise * a * (1 - u * 0.35), this.base.z + wind[2] * a + s.userData.j[1] * a * 0.8);
      const sc = size * (0.35 + u * 2.2); s.scale.set(sc, sc, 1);
      s.material.opacity = 0.75 * Math.sin(Math.min(1, u * 6) * Math.PI / 2) * (1 - u);
      s.material.rotation = s.userData.rot + u;
    }
  }
}

function ground(parent, w, d, tex, repeatM, x, y, z, ry = 0, col) {
  const t = tex.clone(); t.needsUpdate = true; t.repeat.set(w / repeatM, d / repeatM);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: t, color: col || '#ffffff' }));
  m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; parent.add(m); return m;
}

// Eclectic commercial building (local: facade along +x from 0..w, front at z=0 facing -z, depth into +z)
function eclectic(k, signs, P, w, o = {}) {
  k.push(P);
  const floors = o.floors ?? randi(2, 5);
  const gh = o.groundH ?? 4.8, fh = o.floorH ?? rand(3.8, 4.3);
  const H = gh + fh * (floors - 1);
  const d = o.depth ?? rand(14, 22);
  const col = o.color || pick(FACADE);
  const trimC = o.trim || new THREE.Color(col).offsetHSL(0, -0.03, 0.08).getStyle();
  const darkC = new THREE.Color(col).offsetHSL(0, 0, -0.12).getStyle();
  k.box(w / 2, H / 2 - 2, d / 2, w - 0.06, H + 4, d, col);
  k.trim(w / 2, 0.45, -0.08, w, 0.9, 0.18, darkC);              // plinth
  const bays = Math.max(1, Math.round(w / (o.bay || 3.6)));
  const bw = w / bays;
  // ground floor openings
  for (let i = 0; i < bays; i++) {
    const a = (i + 0.5) * bw;
    const ow = Math.min(2.6, bw * 0.66), oh = gh * 0.66;
    k.glass(a, 0.9 + oh / 2 - 0.4, -0.02, ow, oh, 0.08, pick(['#2a2c2e', '#34363a', '#3a3632']));
    k.put('cyl', a, 0.5 + oh, -0.03, ow, 0.1, ow * 0.55, '#2b2c2e', 0, Math.PI / 2);
    k.trim(i * bw, gh / 2, -0.1, 0.36, gh, 0.22, trimC);
    if (o.shutters && chance(0.35)) k.put('metal', a, 0.9 + oh / 2 - 0.4, -0.12, ow, oh, 0.04, '#6b6863');
    if (o.awnings !== false && chance(o.awningP ?? 0.35)) {
      const ac = pick(['#e0d8c4', '#5a4a3a', '#7a7064', '#2f3a33', '#b8ac94']);
      k.put('box', a, gh - 0.35, -1.0, bw * 0.92, 0.05, 2.0, ac, 0, 0.3);
      k.trim(a, gh - 0.75, -1.95, bw * 0.92, 0.3, 0.03, ac);
    }
  }
  k.trim(w / 2, gh + 0.25, -0.2, w + 0.2, 0.5, 0.42, trimC);
  if (o.sign !== false && (o.shops ?? true)) {
    const text = o.sign || pick(SHOPS);
    const sw = Math.min(w * 0.8, 11);
    signs.add(text, k.P.clone().multiply(trs(w / 2, gh - 0.4 + 0.02, -0.25, 1, 1, 1, Math.PI)), sw, Math.min(0.9, sw / 8));
  }
  // upper floors
  const winW = Math.min(1.3, bw * 0.42), winH = Math.min(2.5, fh * 0.6);
  for (let f = 1; f < floors; f++) {
    const y = gh + fh * (f - 1) + fh * 0.5;
    for (let i = 0; i < bays; i++) {
      const a = (i + 0.5) * bw;
      k.trim(a, y, -0.04, winW + 0.4, winH + 0.4, 0.12, trimC);
      k.glass(a, y, -0.1, winW, winH, 0.05, pick(['#26282b', '#2e3033', '#3b3a37', '#4a4843']));
      if (f % 2 === 1) k.trim(a, y + winH / 2 + 0.45, -0.25, winW + 0.8, 0.22, 0.4, trimC);
      else k.put('gable', a, y + winH / 2 + 0.55, -0.18, winW + 0.8, 0.5, 0.3, trimC);
      if ((o.balconies ?? true) && (f === 1 || chance(0.25))) {
        k.trim(a, y - winH / 2 - 0.05, -0.45, winW + 0.8, 0.14, 0.9, trimC);
        k.put('metal', a, y - winH / 2 + 0.45, -0.88, winW + 0.8, 0.04, 0.04, '#1b1a19');
        for (let r = -winW / 2 - 0.3; r <= winW / 2 + 0.35; r += 0.15) k.put('metal', a + r, y - winH / 2 + 0.22, -0.88, 0.025, 0.48, 0.025, '#1b1a19');
      }
    }
    k.trim(w / 2, gh + fh * (f - 1) + 0.05, -0.12, w, 0.18, 0.26, trimC);
  }
  for (let i = 0; i <= bays; i++) k.trim(i * bw, gh + (H - gh) / 2, -0.06, 0.4, H - gh, 0.14, trimC);
  // crown
  k.trim(w / 2, H - 0.35, -0.45, w + 0.4, 0.7, 1.0, darkC);
  k.trim(w / 2, H - 0.95, -0.25, w + 0.2, 0.4, 0.55, trimC);
  const roof = o.roof || pick(['platibanda', 'platibanda', 'telhado', 'mansarda']);
  if (roof === 'platibanda') {
    k.box(w / 2, H + 0.6, 0.15, w, 1.2, 0.35, col);
    for (let x = 0.3; x < w - 0.2; x += 0.42) k.trim(x, H + 0.45, -0.1, 0.16, 0.75, 0.16, trimC);
    k.trim(w / 2, H + 1.22, -0.05, w + 0.2, 0.18, 0.5, trimC);
    if (chance(0.5)) for (const x of [0.4, w - 0.4]) k.put('sph', x, H + 1.6, 0, 0.45, 0.6, 0.45, trimC);
    k.put('hip', w / 2, H + 1.2, d / 2, w - 1, Math.min(4, d * 0.22), d - 2, '#7a4b34');
  } else if (roof === 'telhado') {
    k.put('hip', w / 2, H + Math.min(w, d) * 0.16, d / 2, w + 1.2, Math.min(w, d) * 0.32, d + 1.2, '#7a4b34');
  } else {
    const mh = fh * 1.1;
    k.put('hip', w / 2, H + mh / 2, d / 2, w, mh, d, '#4a4c50');
    for (let i = 0; i < bays; i++) { const a = (i + 0.5) * bw; k.trim(a, H + mh * 0.4, 0.9, 1.1, mh * 0.55, 1.0, trimC); k.glass(a, H + mh * 0.38, 0.38, 0.6, mh * 0.35, 0.05); }
  }
  if (o.chimney !== false && chance(0.4)) k.box(rand(1, w - 1), H + 2.2, rand(4, d - 2), 0.8, 2.4, 0.8, '#6e4a3a');
  k.pop();
  return H;
}

// Row house (sobrado / casa térrea) for the bairros
function sobrado(k, signs, P, w, o = {}) {
  k.push(P);
  const floors = o.floors ?? (chance(0.55) ? 2 : 1);
  const H = 4.2 + (floors - 1) * 3.6;
  const d = rand(12, 18);
  const col = o.color || pick(['#e2d6be', '#cbbd9c', '#b8c0b0', '#d9c2a2', '#c4b8a8', '#e6dccb', '#a9a08e', '#d2b9a0']);
  const trimC = new THREE.Color(col).offsetHSL(0, -0.04, 0.1).getStyle();
  k.box(w / 2, H / 2 - 2, d / 2, w - 0.05, H + 4, d, col);
  k.trim(w / 2, 0.4, -0.06, w, 0.8, 0.14, new THREE.Color(col).offsetHSL(0, 0, -0.15).getStyle());
  const shop = o.shop ?? chance(0.45);
  if (shop) {
    const n = Math.max(1, Math.floor(w / 3.2));
    for (let i = 0; i < n; i++) {
      const a = (i + 0.5) * w / n;
      k.glass(a, 1.65, -0.02, Math.min(2.4, w / n * 0.8), 3.0, 0.06, '#2c2d2e');
      if (o.closed?.includes(i)) continue;
      if (chance(0.5)) k.put('metal', a, 3.0, -0.1, Math.min(2.4, w / n * 0.8), 0.5, 0.06, '#5a5750');
    }
    signs.add(o.sign || pick(SHOPS), k.P.clone().multiply(trs(w / 2, 3.65, -0.2, 1, 1, 1, Math.PI)), Math.min(w * 0.85, 7.5), 0.62);
  } else {
    k.glass(1.4, 1.35, -0.02, 1.1, 2.6, 0.06, '#33302c');
    for (let a = 3.0; a < w - 0.8; a += 2.0) { k.trim(a, 1.9, -0.03, 1.3, 1.9, 0.08, trimC); k.glass(a, 1.9, -0.08, 0.95, 1.6, 0.05, '#2c2e30'); }
  }
  if (floors > 1) for (let a = 1.3; a < w - 0.6; a += 2.1) { k.trim(a, 5.9, -0.03, 1.3, 2.2, 0.08, trimC); k.glass(a, 5.9, -0.08, 0.95, 1.9, 0.05, '#2c2e30'); }
  k.trim(w / 2, H - 0.2, -0.25, w + 0.15, 0.4, 0.6, trimC);
  k.box(w / 2, H + 0.5, 0.1, w, 1.0, 0.3, col);
  k.put('hip', w / 2, H + 1.2, d / 2, w - 0.6, 2.2, d - 1, '#7a4b34');
  k.pop();
  return H;
}

function streetLamp(k, x, y, z, h = 4.8) {
  k.put('cyl6', x, y + h / 2, z, 0.14, h, 0.14, '#1f1d1b');
  k.put('cyl6', x, y + 0.3, z, 0.34, 0.6, 0.34, '#1f1d1b');
  k.put('lamp', x, y + h + 0.3, z, 0.5, 0.65, 0.5);
  k.put('pyr', x, y + h + 0.75, z, 0.45, 0.3, 0.45, '#1f1d1b');
}

// Tram overhead line along a straight segment a->b (set coords), poles on both sides
function catenary(k, a, b, half, h = 6.2) {
  const dx = b[0] - a[0], dz = b[2] - a[2], len = Math.hypot(dx, dz), ang = Math.atan2(-dz, dx);
  const nx = -dz / len, nz = dx / len;
  k.put('metal', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + h, (a[2] + b[2]) / 2, len, 0.03, 0.03, '#141414', ang);
  for (let s = 0; s <= len; s += 32) {
    const x = a[0] + dx * s / len, z = a[2] + dz * s / len, y = a[1] + (b[1] - a[1]) * s / len;
    for (const sd of [-1, 1]) k.put('cyl6', x + nx * half * sd, y + h / 2 + 0.6, z + nz * half * sd, 0.2, h + 1.2, 0.2, '#2a2826');
    k.put('metal', x, y + h + 0.35, z, 0.03, 0.03, half * 2, '#141414', ang);
  }
}

// ======================================================================== CENTRO
export function buildCentro() {
  setSeed(101);
  const group = new THREE.Group(), k = new Kit(), signs = new SignAtlas(4, 64), mass = new CityMass(), smokes = [];
  // terrain: Anhangabaú valley along z near x=0, plateaus east (Triângulo, +20 m) and west (Centro Novo, +18 m),
  // Tamanduateí lowland and Brás to the east
  const valleyX = (z) => 12 * Math.sin(z / 420);
  const h = (x, z) => {
    const vx = x - valleyX(z), ax = Math.abs(vx);
    let y = smooth((ax - 55) / 62) * (vx > 0 ? 20 : 18);
    if (x > 760) y = y + (4 - y) * smooth((x - 760) / 320);
    y += 2.5 * Math.sin(x / 530 + 1) * Math.cos(z / 610) * smooth((ax - 115) / 60);
    if (Math.hypot(x, z) > 2600) y += (Math.hypot(x, z) - 2600) * 0.03;
    return y;
  };
  {
    const N = 260, S = 7000;
    const g = new THREE.PlaneGeometry(S, S, N, N).rotateX(-Math.PI / 2);
    const p = g.attributes.position, cols = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = h(x, z); p.setY(i, y);
      const ax = Math.abs(x - valleyX(z));
      const green = (ax < 112 && z > -560 && z < 300) ? 1 : (Math.hypot(x, z) > 2200 ? 0.6 : 0);
      const c = new THREE.Color('#8b8377').lerp(new THREE.Color('#5f6b40'), green);
      cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    g.computeVertexNormals();
    const t = dirtTex(); t.repeat.set(S / 6, S / 6);
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: t, vertexColors: true }));
    m.receiveShadow = true; group.add(m);
  }
  const cob = cobbleTex(), grass = grassTex(), pav = pavementTex(), asph = asphaltTex(), dirt = dirtTex(29);

  // ---------------------------------------------------------------- the detailed street (Triângulo)
  // "Rua" along z at x = 342 on the east plateau, 14 m wide, with tram line, from z=-700 to z=420
  const RX = 342, RW = 14, RZ0 = -720, RZ1 = 430;
  const yR = h(RX, 0);
  ground(group, RW - 5, RZ1 - RZ0, cob, 4, RX, yR + 0.04, (RZ0 + RZ1) / 2);
  for (const s of [-1, 1]) ground(group, 2.5, RZ1 - RZ0, pav, 2, RX + s * (RW / 2 - 1.25), yR + 0.18, (RZ0 + RZ1) / 2);
  for (const s of [-1, 1]) k.trim(RX + s * (RW / 2 - 2.5), yR + 0.1, (RZ0 + RZ1) / 2, 0.25, 0.2, RZ1 - RZ0, '#9d978b');
  for (const r of [-0.5, 0.5]) k.put('metal', RX + r, yR + 0.07, (RZ0 + RZ1) / 2, 0.07, 0.05, RZ1 - RZ0, '#2a2826');
  catenary(k, [RX, yR, RZ0], [RX, yR, RZ1], RW / 2 - 0.4);
  // cross streets every ~110 m
  const crossZ = [-610, -500, -390, -270, -150, -40, 80, 200, 320];
  const isCross = (z, w = 8) => crossZ.some(c => Math.abs(z - c) < w);
  for (const s of [-1, 1]) {
    let z = RZ0;
    while (z < RZ1 - 6) {
      if (isCross(z + 4, 10)) { z += 12; continue; }
      const w = rand(8, 16);
      const nextCross = crossZ.find(c => c - 6 > z && c - 6 < z + w);
      const ww = nextCross ? nextCross - 6 - z : w;
      if (ww > 5) {
        // building faces the street: east side faces -x, west side faces +x
        const P = s > 0 ? new THREE.Matrix4().makeTranslation(RX + RW / 2, h(RX + RW / 2, z), z + ww).multiply(trs(0, 0, 0, 1, 1, 1, Math.PI / 2))
                        : new THREE.Matrix4().makeTranslation(RX - RW / 2, h(RX - RW / 2, z), z).multiply(trs(0, 0, 0, 1, 1, 1, -Math.PI / 2));
        eclectic(k, signs, P, ww - 0.05, { floors: randi(3, 6), depth: rand(16, 24), shutters: true });
      }
      z += ww;
    }
  }
  for (const c of crossZ) ground(group, 300, 10, cob, 4, RX, yR + 0.03, c);
  for (let z = RZ0 + 10; z < RZ1; z += 26) for (const s of [-1, 1]) streetLamp(k, RX + s * (RW / 2 - 0.5), yR + 0.18, z + s * 6);

  // traffic on the street: trams both ways, cars, carts, bicycles; dense pedestrians
  const pathN = [[RX + 0, yR, RZ1 + 40], [RX + 0, yR, RZ0 - 40]];
  for (let i = 0; i < 4; i++) bondeAberto(k, k.mover(pathN, 3.2, i * 300));
  bondeCamarao(k, k.mover(pathN, 3.4, 150));
  const laneUp = [[RX + 2.6, yR, RZ1 + 30], [RX + 2.6, yR, RZ0 - 30]], laneDn = [[RX - 2.6, yR, RZ0 - 30], [RX - 2.6, yR, RZ1 + 30]];
  for (let i = 0; i < 16; i++) {
    const up = i % 2 === 0, path = up ? laneDn : laneUp;
    const mv = k.mover(path, rand(3, 6), rand(0, 1200));
    const r = rnd();
    if (r < 0.5) { automovel(k, mv); mv.speed = rand(4, 7); }
    else if (r < 0.65) caminhao(k, mv);
    else if (r < 0.85) { carroca(k, mv); mv.speed = 1.8; }
    else { bicicleta(k, mv); mv.speed = 3.5; }
  }
  for (const s of [-1, 1]) for (let i = 0; i < 360; i++) {
    const x = RX + s * rand(RW / 2 - 2.3, RW / 2 - 0.35);
    const z0 = rand(RZ0, RZ1);
    const walk = chance(0.8);
    const path = chance(0.5) ? [[x, yR + 0.2, RZ0], [x, yR + 0.2, RZ1]] : [[x, yR + 0.2, RZ1], [x, yR + 0.2, RZ0]];
    const mv = walk ? k.mover(path, rand(1.1, 1.5), z0 - RZ0) : k.still(x, yR + 0.2, z0, rnd() * 6);
    person(k, mv, { walk });
  }
  for (let i = 0; i < 30; i++) { // crossing the street
    const z = rand(RZ0, RZ1), dir = chance(0.5) ? 1 : -1;
    const mv = k.mover([[RX - dir * 6, yR + 0.05, z], [RX + dir * 6, yR + 0.05, z + rand(-3, 3)]], rand(0.9, 1.3), rand(0, 12));
    person(k, mv, { walk: true });
  }

  // ---------------------------------------------------------------- Anhangabaú gardens and avenue
  const V0 = -560, V1 = 280;
  const vxAt = valleyX;
  ground(group, 14, V1 - V0, cob, 4, 22, 0.05, (V0 + V1) / 2);           // avenue on the valley floor
  for (let z = V0; z < V1; z += 30) {
    const cx = vxAt(z);
    // lawns either side of central path, with gravel paths
    ground(group, 34, 28, grass, 4, cx - 22, 0.03, z + 15);
    ground(group, 8, 30, dirt, 3, cx - 1, 0.04, z + 15, 0, '#d8d0c0');
    if (z % 90 === 0) ground(group, 60, 4, dirt, 3, cx - 10, 0.045, z + 15, 0, '#d8d0c0');
  }
  for (let z = V0 + 8; z < V1; z += rand(14, 22)) {
    const cx = vxAt(z);
    if (Math.abs(z) < 14) continue; // under the viaduct
    for (const ox of [-40, -30, -8, 8]) if (chance(0.6)) (chance(0.35) ? palmeira : tree)(k, cx + ox + rand(-3, 3), 0, z + rand(-4, 4));
    if (chance(0.5)) tree(k, cx + rand(-80, -62), h(cx - 70, z), z, rand(8, 13));
    if (chance(0.5)) tree(k, cx + rand(62, 80), h(cx + 70, z), z, rand(8, 13));
  }
  for (let z = V0; z < V1; z += 24) { streetLamp(k, vxAt(z) + 4.5, 0.05, z, 4.6); }
  for (let i = 0; i < 240; i++) { // strollers
    const z = rand(V0, V1), x = vxAt(z) + rand(-3.2, 3.2);
    const walk = chance(0.75);
    const mv = walk ? k.mover(chance(0.5) ? [[x, 0.05, V0], [x, 0.05, V1]] : [[x, 0.05, V1], [x, 0.05, V0]], rand(0.8, 1.3), z - V0) : k.still(x, 0.05, z, rnd() * 6);
    person(k, mv, { walk, kind: chance(0.12) ? 'child' : undefined });
  }
  for (let i = 0; i < 12; i++) { const mv = k.mover(i % 2 ? [[19, 0.05, V0], [19, 0.05, V1]] : [[25, 0.05, V1], [25, 0.05, V0]], rand(4, 7), rand(0, 800)); chance(0.75) ? automovel(k, mv) : carroca(k, mv); }

  // ---------------------------------------------------------------- Viaduto do Chá (iron, 1892)
  const deckY = 20.3, X0 = -122, X1 = 125;
  {
    const L = X1 - X0, cx = (X0 + X1) / 2;
    k.box(cx, deckY - 0.3, 0, L, 0.6, 15, '#55524c');
    ground(group, L, 9, asph, 3, cx, deckY + 0.02, 0);
    for (const s of [-1, 1]) {
      ground(group, L, 3, pav, 2, cx, deckY + 0.12, s * 6);
      // lattice girders
      k.put('metal', cx, deckY - 0.7, s * 7.4, L, 0.35, 0.3, '#2e2c29');
      k.put('metal', cx, deckY - 3.6, s * 7.4, L, 0.35, 0.3, '#2e2c29');
      for (let x = X0 + 2; x < X1; x += 3.2) {
        k.put('metal', x, deckY - 2.15, s * 7.4, 0.18, 4.0, 0.12, '#2e2c29', 0, 0, 0.62);
        k.put('metal', x + 1.6, deckY - 2.15, s * 7.4, 0.18, 4.0, 0.12, '#2e2c29', 0, 0, -0.62);
      }
      // railing
      k.put('metal', cx, deckY + 1.15, s * 7.55, L, 0.07, 0.07, '#1d1c1a');
      for (let x = X0; x < X1; x += 0.5) k.put('metal', x, deckY + 0.6, s * 7.55, 0.03, 1.1, 0.03, '#1d1c1a');
      for (let x = X0 + 10; x < X1; x += 22) streetLamp(k, x, deckY + 0.12, s * 7.0, 3.8);
    }
    // iron trestle piers
    for (const px of [-82, -42, 0, 42, 82]) {
      const base = h(px, 0);
      const hh = deckY - 3.8 - base;
      for (const pz of [-6, 6]) {
        k.put('metal', px, base + hh / 2, pz, 0.7, hh, 0.7, '#2e2c29');
        for (let y = base + 3; y < deckY - 4; y += 4.5) k.put('metal', px, y, 0, 0.25, 0.25, 12, '#2e2c29');
      }
      for (let y = base + 3; y < deckY - 4; y += 4.5) k.put('metal', px, y + 2.2, 0, 0.15, 6.4, 0.15, '#2e2c29', 0, 1.1);
      k.box(px, base + 0.6, 0, 2.5, 1.2, 14, '#8a8478');
    }
    for (const r of [-0.5, 0.5]) k.put('metal', cx, deckY + 0.07, r - 1.5, L, 0.05, 0.07, '#2a2826');
    catenary(k, [X0, deckY, -1.5], [X1, deckY, -1.5], 4.5);
    // ramps on each side to the plateaus are implied by the terrain (plateaus ~ deck level)
    // trams and people crossing
    const pth = [[X1 + 60, deckY, -1.5], [X0 - 60, deckY, -1.5]];
    for (let i = 0; i < 3; i++) bondeAberto(k, k.mover(i % 2 ? pth.slice().reverse() : pth, 3.0, i * 120));
    for (let i = 0; i < 6; i++) { const mv = k.mover(i % 2 ? [[X0 - 40, deckY, 2.4], [X1 + 40, deckY, 2.4]] : [[X1 + 40, deckY, 2.0], [X0 - 40, deckY, 2.0]], rand(3.5, 6), rand(0, 400)); automovel(k, mv); }
    for (const s of [-1, 1]) for (let i = 0; i < 110; i++) {
      const z = s * rand(5.0, 7.0), dir = chance(0.5);
      const mv = k.mover(dir ? [[X0 - 30, deckY + 0.12, z], [X1 + 30, deckY + 0.12, z]] : [[X1 + 30, deckY + 0.12, z], [X0 - 30, deckY + 0.12, z]], rand(1.0, 1.5), rand(0, 300));
      person(k, mv, { walk: true });
    }
  }
  // Viaduto Santa Ifigênia (1913): arched iron, further north
  {
    const z = -650, deck = 19.5, L = 230;
    k.box(0, deck, z, L, 0.8, 11, '#55524c');
    for (const s of [-1, 1]) {
      k.put('metal', 0, deck + 0.9, z + s * 5.5, L, 0.1, 0.1, '#1d1c1a');
      for (let a = 0; a < 3; a++) {
        const c0 = -70 + a * 70, R = 34;
        for (let i = 0; i < 14; i++) {
          const t0 = i / 14 * Math.PI, t1 = (i + 1) / 14 * Math.PI;
          const x0 = c0 - Math.cos(t0) * R, y0 = Math.sin(t0) * (deck - 4) * 0.85, x1 = c0 - Math.cos(t1) * R, y1 = Math.sin(t1) * (deck - 4) * 0.85;
          const len = Math.hypot(x1 - x0, y1 - y0);
          k.put('metal', (x0 + x1) / 2, (y0 + y1) / 2 + 1.5, z + s * 4.5, len, 0.6, 0.4, '#2e2c29', 0, 0, Math.atan2(y1 - y0, x1 - x0));
          k.put('metal', (x0 + x1) / 2, ((y0 + y1) / 2 + 1.5 + deck) / 2, z + s * 4.5, 0.15, deck - (y0 + y1) / 2 - 1.5, 0.15, '#2e2c29');
        }
      }
    }
  }

  // ---------------------------------------------------------------- landmarks
  // Theatro Municipal (1911), Praça Ramos de Azevedo, facing the valley (east)
  {
    const tx = -168, tz = 98, base = h(tx, tz);
    const P = new THREE.Matrix4().makeTranslation(tx, base, tz).multiply(trs(0, 0, 0, 1, 1, 1, -Math.PI / 2));
    k.push(P);
    const stone = '#cfc4ab', trimC = '#e0d8c4', roofC = '#5e6f63';
    // local: facade along x (-25..25), front at z=0, building into +z
    k.box(0, 11, 37, 50, 26, 74, stone);
    k.box(0, 13, -1.5, 22, 26, 3.2, stone);
    for (const sx of [-1, 1]) { k.box(sx * 20, 13, -1.2, 10, 30, 2.8, stone); k.put('dome', sx * 20, 28, 2, 8, 9, 8, roofC); k.put('cyl', sx * 20, 37.6, 2, 1.2, 2.2, 1.2, trimC); }
    for (const x of [-7, 0, 7]) {
      k.glass(x, 14, -3.2, 4, 8.5, 0.2, '#2a2b2d');
      k.put('cyl', x, 18.2, -3.22, 4, 0.2, 4, '#2a2b2d', 0, Math.PI / 2);
      k.glass(x, 4.2, -3.2, 3.2, 5.0, 0.2, '#262628');
    }
    for (const x of [-10.5, -9.2, -3.5, 3.5, 9.2, 10.5]) k.put('cyl', x, 14.5, -3.8, 0.9, 13, 0.9, trimC);
    k.trim(0, 21.6, -3.6, 23, 1.2, 1.6, trimC);
    k.trim(0, 8.6, -3.6, 23, 0.6, 1.2, trimC);
    k.box(0, 24.5, -1.5, 18, 5, 3, stone);
    k.put('dome', 0, 26.8, -1.5, 12, 3.5, 3.5, trimC);
    for (let i = 0; i < 6; i++) { const hh = (6 - i) * 0.28; k.trim(0, hh / 2, -3.6 - i * 0.75, 24 + i * 1.6, hh, 0.75, '#b8b09f'); }
    k.put('hip', 0, 27, 30, 48, 6, 50, '#55605a');
    k.box(0, 20, 60, 34, 40, 26, stone);
    k.put('dome', 0, 40, 52, 26, 14, 26, roofC);
    k.put('cyl', 0, 47.5, 52, 3, 3, 3, trimC);
    k.put('sph', 0, 49.5, 52, 1.4, 1.8, 1.4, roofC);
    for (const sx of [-1, 1]) for (let z = 6; z < 72; z += 5) for (const y of [6, 14]) { k.glass(sx * 25.1, y, z, 0.1, 3.5, 1.6); }
    k.pop();
    // Praça Ramos de Azevedo: open pavement in front (to the east)
    ground(group, 60, 120, pav, 2.5, tx + 44, base + 0.06, tz + 0);
    for (let i = 0; i < 70; i++) {
      const mv = chance(0.6) ? k.mover([[tx + rand(15, 70), base + 0.08, tz - 60], [tx + rand(15, 70), base + 0.08, tz + 60]], rand(0.8, 1.3), rand(0, 120)) : k.still(tx + rand(15, 70), base + 0.08, tz + rand(-50, 50), rnd() * 6);
      person(k, mv, { walk: mv.speed > 0 });
    }
  }
  // Palacetes Prates (1911–14): twin buildings on the east rim, flanking the viaduct
  for (const z0 of [12, -62]) {
    const P = new THREE.Matrix4().makeTranslation(120, h(120, z0), z0 + 50).multiply(trs(0, 0, 0, 1, 1, 1, Math.PI / 2));
    eclectic(k, signs, P, 50, { floors: 6, roof: 'mansarda', color: '#ddd3c0', depth: 30, sign: false, shops: false, awnings: false, bay: 4.2 });
  }
  // Edifício Martinelli (1929): stepped tower near the São Bento end
  {
    const x = 178, z = -330, b = h(x, z), col = '#d2bfa7';
    mass.add(x, b, z, 42, 42, 54, 0, col, 'flat');
    mass.add(x, b + 54, z, 32, 32, 34, 0, col, 'flat');
    mass.add(x, b + 88, z, 20, 20, 14, 0, col, 'hip');
    for (const [y, s] of [[b + 52, 43], [b + 86, 33], [b + 100, 21]]) k.trim(x, y, z, s, 1.2, s, '#e6dccb');
  }
  // Mosteiro de São Bento (basilica 1914)
  {
    const x = 186, z = -650, b = h(x, z), stone = '#bdb4a3';
    k.box(x, b + 11, z + 20, 22, 22, 46, stone);
    k.put('gable', x, b + 25, z + 20, 22.4, 6, 46, '#55524c', Math.PI / 2);
    k.box(x - 7, b + 24, z - 4, 9, 48, 9, stone);
    k.put('pyr', x - 7, b + 53, z - 4, 9.4, 10, 9.4, '#4d4a44');
    const clock = new THREE.Mesh(new THREE.CircleGeometry(1.6, 24), new THREE.MeshLambertMaterial({ map: clockTex(10, 10) }));
    clock.position.set(x - 7, b + 40, z - 8.6); clock.rotation.y = Math.PI; group.add(clock);
    k.box(x + 30, b + 9, z + 20, 30, 18, 40, '#cbc2ae');
  }
  // Igreja de Santa Ifigênia (neo-gothic) on the west side
  {
    const x = -210, z = -720, b = h(x, z);
    k.box(x, b + 12, z, 20, 24, 50, '#bfb6a4');
    k.put('gable', x, b + 27, z, 20.4, 7, 50, '#55524c', Math.PI / 2);
    k.box(x, b + 20, z + 26, 9, 40, 9, '#bfb6a4');
    k.put('pyr', x, b + 52, z + 26, 8, 24, 8, '#55524c');
  }
  // Catedral da Sé — under construction since 1913: walls, scaffolding and a derrick
  const SE = { x: 520, z: 380 };
  {
    const b = h(SE.x, SE.z), stone = '#c8bfae';
    k.box(SE.x, b + 7, SE.z, 40, 14, 90, stone);
    for (const s of [-1, 1]) { k.box(SE.x + s * 14, b + 18, SE.z - 40, 10, 36, 10, stone); }
    for (let y = 2; y < 40; y += 2.2) for (const s of [-1, 1]) {
      k.put('box', SE.x + s * 14, b + y, SE.z - 46, 12, 0.12, 1.6, '#8a7458');
      k.put('box', SE.x + s * 20.5, b + y, SE.z - 40, 1.6, 0.12, 12, '#8a7458');
    }
    for (let i = 0; i < 16; i++) for (const s of [-1, 1]) k.put('cyl6', SE.x + s * 14 - 6 + (i % 4) * 4, b + 20, SE.z - 46.8 + Math.floor(i / 4) * 0.01, 0.14, 40, 0.14, '#6e5a42');
    k.put('box', SE.x + 30, b + 22, SE.z - 10, 0.5, 44, 0.5, '#3a342c');
    k.put('box', SE.x + 18, b + 40, SE.z - 10, 26, 0.4, 0.4, '#3a342c', 0, 0, 0.35);
    for (let i = 0; i < 24; i++) person(k, k.still(SE.x + rand(-18, 18), b + 0.05, SE.z - 52 + rand(-6, 6), rnd() * 6), { kind: 'worker' });
    ground(group, 90, 70, dirt, 3, SE.x, b + 0.05, SE.z - 75);
  }

  // ---------------------------------------------------------------- city masses
  const skip = [];
  skip.push(p => Math.abs(p.x - RX) < 32 && p.z > RZ0 - 10 && p.z < RZ1 + 10);            // detailed street
  skip.push(p => Math.abs(p.x - valleyX(p.z)) < 118);                                     // valley
  skip.push(p => p.x > -240 && p.x < -100 && p.z > 20 && p.z < 180);                      // Theatro + praça
  skip.push(p => p.x > 110 && p.x < 160 && p.z > -70 && p.z < 70);                        // Prates
  skip.push(p => Math.abs(p.x - 178) < 35 && Math.abs(p.z + 330) < 35);                   // Martinelli
  skip.push(p => Math.abs(p.x - 200) < 40 && Math.abs(p.z + 640) < 40);                   // São Bento
  skip.push(p => Math.abs(p.x + 210) < 25 && Math.abs(p.z + 720) < 40);
  skip.push(p => Math.abs(p.x - SE.x) < 60 && p.z > SE.z - 120 && p.z < SE.z + 55);       // Sé
  const blocked = (x, z) => skip.some(f => f({ x, z }));
  // blocks: dense core (multi-storey, mixed roofs), then low tiled suburbs out to the horizon
  for (let gx = -2600; gx < 2600; gx += 70) for (let gz = -2600; gz < 2600; gz += 64) {
    const cx = gx + 35, cz = gz + 32, r = Math.hypot(cx - 100, cz + 100);
    if (r > 2700) continue;
    const core = r < 850, ang = core ? 0 : Math.sin(gx * 0.002 + gz * 0.003) * 0.25;
    if (!core && rnd() < smooth((r - 1600) / 1300) * 0.6) continue;
    if (!core) {
      if (blocked(cx, cz) || (cx > 1150 && cx < 2300 && cz > -700 && cz < 900)) continue;
      for (const hz of [-1, 1]) {
        const x = cx + hz * 14 * Math.sin(ang), z = cz + hz * 14 * Math.cos(ang);
        mass.add(x, h(x, z), z, rand(46, 56), rand(18, 24), chance(0.7) ? 4.6 : 8.2, ang, pick(FACADE), 'hip');
      }
      if (chance(0.5)) tree(k, cx + rand(-15, 15), h(cx, cz), cz + rand(-12, 12), rand(7, 11));
      continue;
    }
    // perimeter lots
    const lots = [];
    const W = 58, D = 52;
    for (let s = 0; s < 4; s++) {
      let u = 0; const len = s % 2 ? D : W;
      while (u < len - 4) {
        const lw = Math.min(len - u, core ? rand(8, 15) : rand(7, 12));
        lots.push({ s, u, lw }); u += lw;
      }
    }
    for (const l of lots) {
      const dep = core ? rand(14, 22) : rand(10, 15);
      // lot centre in block-local coordinates
      let lx, lz, w, d;
      if (l.s === 0) { lx = -W / 2 + l.u + l.lw / 2; lz = -D / 2 + dep / 2; w = l.lw; d = dep; }
      else if (l.s === 2) { lx = W / 2 - l.u - l.lw / 2; lz = D / 2 - dep / 2; w = l.lw; d = dep; }
      else if (l.s === 1) { lx = W / 2 - dep / 2; lz = -D / 2 + l.u + l.lw / 2; w = dep; d = l.lw; }
      else { lx = -W / 2 + dep / 2; lz = D / 2 - l.u - l.lw / 2; w = dep; d = l.lw; }
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const x = cx + lx * ca + lz * sa, z = cz - lx * sa + lz * ca;
      if (blocked(x, z)) continue;
      if (x > 1150 && x < 2300 && z > -700 && z < 900) continue; // Brás industrial zone handled below
      const floors = core ? (r < 450 ? randi(2, 7) : randi(2, 5)) : (chance(0.7) ? 1 : 2);
      const hgt = 4.2 + (floors - 1) * 3.9;
      const tall = core && r < 600 && chance(0.035);
      mass.add(x, h(x, z), z, w - 0.4, d - 0.4, tall ? rand(32, 48) : hgt, ang, pick(FACADE), tall || (core && chance(0.45)) ? 'flat' : 'hip');
    }
    if (!core && chance(0.5)) tree(k, cx + rand(-15, 15), h(cx, cz), cz + rand(-12, 12), rand(7, 11));
  }
  // Brás / Mooca factories with chimneys (eastern horizon)
  for (let i = 0; i < 26; i++) {
    const x = rand(1200, 2250), z = rand(-650, 850), b = h(x, z);
    const w = rand(40, 90), d = rand(30, 60), hh = rand(8, 14);
    mass.add(x, b, z, w, d, hh, 0, pick(['#8a5a46', '#7a5040', '#9a7a62', '#a39684']), 'gable');
    if (chance(0.8)) {
      const ch = rand(34, 55);
      k.put('cone', x + w / 2 - 4, b + ch / 2, z, 3.4, ch, 3.4, '#7a4a3a');
      smokes.push(new Smoke(group, new THREE.Vector3(x + w / 2 - 4, b + ch, z), { size: 9, rise: 2.6, wind: [3.5, 0, 1.0], dark: 0.4 + rnd() * 0.3 }));
    }
  }
  for (let i = 0; i < 160; i++) { const x = rand(1150, 2300), z = rand(-700, 900); mass.add(x, h(x, z), z, rand(8, 14), rand(10, 14), 4.2 + (chance(0.4) ? 3.8 : 0), 0, pick(FACADE), 'hip'); }

  mass.build(group); signs.build(group); k.build(group);
  return {
    group, kit: k, smokes, h, info: { RX, RW, yR, deckY, SE, valleyX },
    fog: { color: '#cfcbc2', near: 140, far: 3400 },
  };
}

// ======================================================================== AVENIDA PAULISTA
export function buildPaulista() {
  setSeed(202);
  const group = new THREE.Group(), k = new Kit(), signs = new SignAtlas(4, 8), mass = new CityMass();
  // ridge ("espigão") along x; north (-z) drops toward the Nove de Julho valley and the centre
  const h = (x, z) => z < -70 ? -Math.min(46, (-z - 70) * 0.22) : z > 70 ? -Math.min(30, (z - 70) * 0.12) : 0;
  {
    const S = 6000, N = 200;
    const g = new THREE.PlaneGeometry(S, S, N, N).rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, h(p.getX(i), p.getZ(i)) - 0.05);
    g.computeVertexNormals();
    const t = grassTex(41); t.repeat.set(S / 5, S / 5);
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: t, color: '#c8c8c0' })); m.receiveShadow = true; group.add(m);
  }
  const AW = 30, X0 = -1400, X1 = 1400;
  ground(group, X1 - X0, 18, asphaltTex(43), 3, 0, 0.03, 0);
  for (const s of [-1, 1]) ground(group, X1 - X0, 6, pavementTex(47), 2, 0, 0.16, s * 12);
  for (const s of [-1, 1]) k.trim(0, 0.08, s * 9, X1 - X0, 0.18, 0.25, '#9d978b');
  for (const r of [-0.5, 0.5]) k.put('metal', 0, 0.06, r, X1 - X0, 0.05, 0.07, '#2a2826');
  catenary(k, [X0, 0, 0], [X1, 0, 0], 8.6);
  // tree rows on both sidewalks
  for (let x = X0; x < X1; x += 11) for (const s of [-1, 1]) if (!(x > 120 && x < 320 && s > 0 && false)) tree(k, x + rand(-1, 1), 0.16, s * 13.2, rand(8, 11), { spread: 0.8 });
  for (let x = X0 + 5; x < X1; x += 33) for (const s of [-1, 1]) streetLamp(k, x, 0.16, s * 10.2, 5.0);
  const crossX = [-1080, -720, -380, -40, 380, 720, 1060];
  const isCross = (x, w = 9) => crossX.some(c => Math.abs(x - c) < w);
  for (const c of crossX) for (const s of [-1, 1]) ground(group, 12, 400, asphaltTex(49), 3, c, 0.02, s * 215);
  // Belvedere Trianon (north side) and Parque Trianon (south side) around x=200
  const TX0 = 130, TX1 = 300;
  // palacetes
  const palacete = (x, s) => {
    const w = rand(18, 26), d = rand(14, 20), set = rand(14, 22), floors = chance(0.6) ? 2 : 3;
    const H = 1.2 + floors * 4.4, zf = s * (15 + set);
    const col = pick(['#e3dbc9', '#d6c8ad', '#cdc2b0', '#e8e2d4', '#c7b79b', '#bfb5a6', '#d9cbb8']), trimC = new THREE.Color(col).offsetHSL(0, -0.04, 0.09).getStyle();
    const P = new THREE.Matrix4().makeTranslation(x, 0, zf).multiply(trs(0, 0, 0, 1, 1, 1, s > 0 ? 0 : Math.PI));
    k.push(P);
    // local: front at z=0 facing -z (toward the avenue), body into +z
    k.box(0, H / 2 - 1, d / 2, w, H + 2, d, col);
    k.trim(0, 1.2, d / 2, w + 0.4, 0.3, d + 0.4, trimC);
    const n = Math.max(3, Math.round(w / 3.4));
    for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) {
      const a = -w / 2 + (i + 0.5) * w / n, y = 1.2 + f * 4.4 + 2.2;
      k.trim(a, y, -0.05, 1.5, 2.8, 0.12, trimC); k.glass(a, y, -0.1, 1.1, 2.4, 0.05);
      if (f === 0 && i === Math.floor(n / 2)) continue;
      for (const sx of [-1, 1]) { k.trim(sx * w / 2 + sx * 0.05, y, d / 2 + (i - n / 2) * (d / n), 0.12, 2.8, 1.4, trimC); k.glass(sx * w / 2 + sx * 0.1, y, d / 2 + (i - n / 2) * (d / n), 0.05, 2.4, 1.0); }
    }
    // veranda with columns and terrace
    const vw = Math.min(10, w * 0.5);
    k.box(0, 1.2 + 4.4 - 0.2, -2.2, vw, 0.4, 4.4, trimC);
    for (let i = 0; i < 5; i++) k.put('cyl', -vw / 2 + 0.4 + i * (vw - 0.8) / 4, 1.2 + 2.1, -4.0, 0.45, 4.2, 0.45, trimC);
    for (let i = 0; i < 4; i++) k.trim(0, 0.15 + i * 0.3, -4.6 - (3 - i) * 0.4, vw * 0.6, 0.3, 0.4, '#cfc8b8');
    k.trim(0, H - 0.3, d / 2, w + 0.8, 0.6, d + 0.8, trimC);
    if (chance(0.55)) k.put('hip', 0, H + 2.2, d / 2, w + 0.6, 4.4, d + 0.6, chance(0.5) ? '#7a4b34' : '#4a4c50');
    else { k.put('hip', 0, H + 1.8, d / 2, w, 3.6, d, '#4a4c50'); }
    if (chance(0.45)) { // corner turret
      const tx = (chance(0.5) ? -1 : 1) * (w / 2 - 2.5);
      k.box(tx, H + 3, 1.5, 5, 6, 5, col); k.put('pyr', tx, H + 8, 1.5, 5.4, 4.5, 5.4, '#4a4c50');
      k.glass(tx, H + 3.4, -1.05, 1.0, 2.0, 0.05);
    }
    k.box(rand(-w / 3, w / 3), H + 3.5, d * 0.7, 1, 3, 1, '#6e4a3a');
    k.pop();
    // garden: lawn, path, trees/palms, iron fence with gate
    ground(group, w + 16, set - 1, grassTex(53), 3, x, 0.06, s * (15 + (set - 1) / 2 + 0.5));
    ground(group, 3, set - 4, dirtTex(59), 2, x, 0.07, s * (15 + (set - 4) / 2 + 1), 0, '#ddd6c8');
    for (let i = 0; i < randi(2, 5); i++) { const px = x + rand(-w / 2 - 6, w / 2 + 6), pz = s * rand(17, 15 + set - 2); if (Math.abs(px - x) > 3) (chance(0.4) ? palmeira : tree)(k, px, 0, pz, rand(7, 13)); }
    for (let i = 0; i < 4; i++) tree(k, x + rand(-w / 2 - 8, w / 2 + 8), 0, s * (15 + set + d + rand(2, 10)), rand(8, 13));
    const fz = s * 15.2, fw = w + 16;
    k.box(x, 0.4, fz, fw, 0.8, 0.4, '#bdb5a5');
    k.put('metal', x, 1.9, fz, fw, 0.06, 0.06, '#1b1a19');
    for (let u = -fw / 2; u < fw / 2; u += 0.22) if (Math.abs(u) > 1.6) k.put('metal', x + u, 1.35, fz, 0.035, 1.1, 0.035, '#1b1a19');
    for (const u of [-fw / 2, -1.7, 1.7, fw / 2]) k.box(x + u, 1.3, fz, 0.6, 2.6, 0.6, '#c8c0b0');
    return w + 16;
  };
  for (const s of [-1, 1]) {
    let x = X0 + 20;
    while (x < X1 - 20) {
      if (isCross(x, 18)) { x += 20; continue; }
      if (x > TX0 - 10 && x < TX1 + 10) { x = TX1 + 12; continue; }
      if (chance(0.12)) { for (let i = 0; i < 4; i++) tree(k, x + rand(0, 30), 0, s * rand(18, 50), rand(8, 14)); x += 34; continue; }
      const used = palacete(x + 18, s);
      x += used + rand(4, 12);
    }
  }
  // Belvedere Trianon (1916): terrace and pavilion on the north side, overlooking the valley
  {
    const z0 = -15, z1 = -62, cx = (TX0 + TX1) / 2;
    k.box(cx, -2, (z0 + z1) / 2, TX1 - TX0, 4.2, z0 - z1, '#b9b2a3');
    ground(group, TX1 - TX0, z0 - z1, pavementTex(61), 2, cx, 0.15, (z0 + z1) / 2);
    // balustrade on the valley edge
    k.trim(cx, 1.05, z1 + 0.3, TX1 - TX0, 0.18, 0.5, '#d8d0c0');
    for (let x = TX0; x < TX1; x += 0.45) k.trim(x, 0.6, z1 + 0.3, 0.16, 0.75, 0.16, '#d8d0c0');
    for (const sx of [TX0, TX1]) { k.trim(sx, 1.05, (z0 + z1) / 2, 0.5, 0.18, z0 - z1, '#d8d0c0'); }
    // pavilion with arcades, at the west end of the terrace
    const px = TX0 + 30, pz = -40;
    k.box(px, 4.5, pz, 30, 9, 18, '#ddd5c4');
    for (let i = 0; i < 7; i++) { k.glass(px - 13 + i * 4.3, 3, pz + 9.05, 2.6, 4.2, 0.1, '#2a2b2d'); k.put('cyl', px - 13 + i * 4.3, 5.1, pz + 9.06, 2.6, 0.12, 2.6, '#2a2b2d', 0, Math.PI / 2); }
    k.trim(px, 9.2, pz, 31, 0.6, 19, '#efe8da');
    for (let x = px - 15; x < px + 15; x += 0.5) k.trim(x, 9.9, pz + 9.4, 0.16, 0.8, 0.16, '#efe8da');
    // pergola
    for (let x = TX0 + 60; x < TX1 - 10; x += 6) { for (const z of [-22, -36]) k.put('cyl', x, 1.6, z, 0.4, 3, 0.4, '#e0d8c8'); k.trim(x, 3.2, -29, 0.4, 0.3, 16, '#8a7a62'); }
    for (let i = 0; i < 26; i++) k.trim(TX0 + 60 + i * 3.6, 3.45, -29, 0.25, 0.2, 18, '#8a7a62');
    for (let i = 0; i < 18; i++) tree(k, rand(TX0 + 55, TX1 - 5), 0.15, rand(-50, -40), rand(5, 7), { spread: 0.7 });
    for (let i = 0; i < 110; i++) {
      const x = rand(TX0 + 5, TX1 - 5), z = rand(z1 + 2, z0 - 2);
      const walk = chance(0.6);
      const mv = walk ? k.mover([[x, 0.15, z], [x + rand(-40, 40), 0.15, rand(z1 + 2, z0 - 2)]], rand(0.6, 1.0), rand(0, 50), 0, { loop: false }) : k.still(x, 0.15, z, rnd() * 6);
      person(k, mv, { walk, kind: chance(0.18) ? 'child' : chance(0.5) ? 'woman' : 'man' });
    }
    for (let i = 0; i < 12; i++) { k.box(TX0 + 10 + i * 13, 0.6, z1 + 1.5, 2, 0.15, 0.6, '#5a4632'); }
  }
  // Parque Trianon: dense native woodland on the south side
  for (let i = 0; i < 160; i++) tree(k, rand(TX0, TX1), 0.1, rand(18, 160), rand(10, 18), { col: pick(['#36412a', '#2f3a24', '#3f4a2c']) });
  k.box((TX0 + TX1) / 2, 0.5, 15.5, TX1 - TX0, 1.0, 0.5, '#bdb5a5');
  // traffic: few cars, a tram, carriages; pedestrians on sidewalks
  const pE = [[X0 - 50, 0, 4.2], [X1 + 50, 0, 4.2]], pW = [[X1 + 50, 0, -4.2], [X0 - 50, 0, -4.2]];
  for (let i = 0; i < 14; i++) { const mv = k.mover(i % 2 ? pE : pW, rand(5, 8), rand(0, 2800)); i % 5 === 4 ? carroca(k, mv) : automovel(k, mv, { open: chance(0.4) }); if (mv.speed && i % 5 === 4) mv.speed = 2; }
  bondeAberto(k, k.mover([[X1 + 50, 0, 0], [X0 - 50, 0, 0]], 3.4, 1350), { crowd: 0.6 });
  bondeAberto(k, k.mover([[X0 - 50, 0, 0], [X1 + 50, 0, 0]], 3.4, 1500), { crowd: 0.5 });
  for (const s of [-1, 1]) for (let i = 0; i < 70; i++) {
    const z = s * rand(10, 14), x = rand(X0, X1), walk = chance(0.85);
    const mv = walk ? k.mover(chance(0.5) ? [[X0, 0.16, z], [X1, 0.16, z]] : [[X1, 0.16, z], [X0, 0.16, z]], rand(0.9, 1.3), x - X0) : k.still(x, 0.16, z, rnd() * 6);
    person(k, mv, { walk, kind: chance(0.1) ? 'child' : chance(0.45) ? 'woman' : 'man' });
  }
  // the city below, to the north (toward the centre) and south
  for (let i = 0; i < 900; i++) {
    const x = rand(-2600, 2600), z = chance(0.7) ? rand(-2600, -170) : rand(180, 2400);
    if (x > TX0 - 20 && x < TX1 + 20 && z > 0 && z < 200) continue;
    mass.add(x, h(x, z), z, rand(8, 18), rand(9, 16), 4.2 + (chance(0.3) ? 3.8 : 0), rand(-0.2, 0.2), pick(FACADE), 'hip');
    if (chance(0.3)) tree(k, x + rand(-12, 12), h(x, z), z + rand(-12, 12), rand(7, 12));
  }
  // the centre on the horizon (north): a few taller masses, the Martinelli among them
  for (let i = 0; i < 40; i++) { const x = rand(-500, 500), z = rand(-3600, -3100); mass.add(x, -46, z, rand(15, 30), rand(15, 30), rand(12, 30), 0, pick(FACADE), 'flat'); }
  mass.add(60, -46, -3300, 40, 40, 100, 0, '#d2bfa7', 'flat');
  mass.build(group); signs.build(group); k.build(group);
  return { group, kit: k, smokes: [], h, info: { TX0, TX1 }, fog: { color: '#d4d0c6', near: 120, far: 3200 } };
}

// ======================================================================== BAIRRO (Brás / Mooca)
export function buildBairro() {
  setSeed(303);
  const group = new THREE.Group(), k = new Kit(), signs = new SignAtlas(4, 32), mass = new CityMass(), smokes = [];
  const h = () => 0;
  ground(group, 6000, 6000, dirtTex(71), 6, 0, -0.02, 0, 0, '#a59c8c');
  // main street along x (z=0), 16 m: cobbles, tram, sidewalks
  const SW = 16, X0 = -420, X1 = 260;
  ground(group, X1 - X0, SW - 6, cobbleTex(73), 4, (X0 + X1) / 2, 0.03, 0);
  for (const s of [-1, 1]) ground(group, X1 - X0, 3, pavementTex(79), 2, (X0 + X1) / 2, 0.16, s * (SW / 2 - 1.5));
  for (const s of [-1, 1]) k.trim((X0 + X1) / 2, 0.08, s * (SW / 2 - 3), X1 - X0, 0.18, 0.25, '#9d978b');
  for (const r of [-0.5, 0.5]) k.put('metal', (X0 + X1) / 2, 0.06, r, X1 - X0, 0.05, 0.07, '#2a2826');
  catenary(k, [X0, 0, 0], [X1, 0, 0], SW / 2 - 0.4);
  for (let x = X0 + 6; x < X1; x += 28) for (const s of [-1, 1]) streetLamp(k, x, 0.16, s * (SW / 2 - 0.4));
  // landmarks of this set
  const MARKET = { x0: -10, x1: 70, z0: 9, z1: 80 };      // Largo / feira (south side)
  const CAFE = { x: -70, z: -SW / 2 };                     // café on the north side
  const SHOP = { x: -128, z: -SW / 2 };                    // shop opening its doors
  const BUILD = { x: -230, z: SW / 2 };                    // construction site (south side)
  const FACT = { x: 170 };                                 // factory complex at the east end
  const crossX = [-300, -175, -30, 100];
  const isCross = (x, w = 6) => crossX.some(c => Math.abs(x - c) < w);
  for (const c of crossX) for (const s of [-1, 1]) ground(group, 12, 300, cobbleTex(83), 4, c, 0.02, s * 158);
  for (const s of [-1, 1]) {
    let x = X0;
    while (x < FACT.x - 12) {
      if (isCross(x + 3, 9)) { x += 12; continue; }
      if (s > 0 && x > MARKET.x0 - 2 && x < MARKET.x1) { x = MARKET.x1 + 1; continue; }
      if (s > 0 && x > BUILD.x - 14 && x < BUILD.x + 14) { x = BUILD.x + 15; continue; }
      const w = rand(6, 10);
      const P = s < 0 ? new THREE.Matrix4().makeTranslation(x, 0, -SW / 2).multiply(trs(0, 0, 0, 1, 1, 1, Math.PI)).multiply(new THREE.Matrix4().makeTranslation(-w, 0, 0))
                      : new THREE.Matrix4().makeTranslation(x, 0, SW / 2);
      // north-side buildings face +z (rotate PI so local -z points to +z... local front faces -z; at s<0 we need front facing +z)
      const isCafe = s < 0 && x <= CAFE.x && x + w > CAFE.x;
      const isShop = s < 0 && x <= SHOP.x && x + w > SHOP.x;
      sobrado(k, signs, s < 0 ? new THREE.Matrix4().makeTranslation(x + w, 0, -SW / 2).multiply(trs(0, 0, 0, 1, 1, 1, Math.PI)) : new THREE.Matrix4().makeTranslation(x, 0, SW / 2),
        w, { shop: isCafe || isShop ? true : undefined, sign: isCafe ? 'CAFÉ GUARANY' : isShop ? 'CASA ITALIANA · TECIDOS' : undefined, floors: isCafe ? 2 : undefined });
      x += w;
    }
  }

  // shop opening: a rolling iron door rises between t=96.0 and t=99.5 (absolute time)
  {
    const x = SHOP.x, z = -SW / 2 + 0.12;
    const door = (t) => { const u = smooth((t - 96.2) / 3.0); return trs(x, 1.65 + u * 2.6, z, 2.6, 3.0 - u * 2.5, 0.07); };
    k.B.metal.add(door(0), '#5f5c56', null, door);
    person(k, k.still(x + 1.9, 0.16, z + 0.9, Math.PI), { kind: 'man' });
    person(k, k.still(x - 2.5, 0.16, z + 1.4, -Math.PI / 2), { kind: 'woman' });
    for (let i = 0; i < 3; i++) k.box(x + 4 + i * 0.7, 0.45, z + 0.6, 0.6, 0.6, 0.6, pick(['#b59a6a', '#9c8052']));
  }
  // café: sidewalk tables, seated customers, a waiter
  {
    const z = -SW / 2 + 1.4;
    for (let i = 0; i < 5; i++) {
      const x = CAFE.x - 4 + i * 2.2;
      k.put('cyl', x, 0.9, z, 0.75, 0.05, 0.75, '#e8e2d4'); k.put('cyl6', x, 0.55, z, 0.07, 0.75, 0.07, '#1d1c1a');
      for (const sz of [-0.6, 0.6]) {
        k.box(x, 0.62, z + sz, 0.42, 0.05, 0.42, '#3a2a1c'); k.box(x, 0.9, z + sz * 1.35, 0.42, 0.6, 0.05, '#3a2a1c');
        if (chance(0.75)) person(k, k.still(x, 0.18, z + sz, sz > 0 ? Math.PI / 2 : -Math.PI / 2), { seated: true, kind: chance(0.25) ? 'woman' : 'man' });
      }
      k.put('cyl6', x + 0.15, 0.98, z, 0.08, 0.1, 0.08, '#f0ece2');
    }
    const w = k.mover([[CAFE.x - 5, 0.16, z + 0.2], [CAFE.x + 6, 0.16, z + 0.2], [CAFE.x - 5, 0.16, z + 0.2]], 0.8, 0);
    person(k, w, { walk: true, kind: 'man' });
    k.box(CAFE.x + 0.5, 3.0, -SW / 2 + 1.2, 12, 0.05, 2.6, '#e0d8c4');
  }
  // market (feira-livre on the largo): stalls, produce, buyers
  {
    const { x0, x1, z0, z1 } = MARKET;
    ground(group, x1 - x0, z1 - z0, cobbleTex(89), 4, (x0 + x1) / 2, 0.04, (z0 + z1) / 2);
    const PRODUCE = ['#c8a032', '#a84a2a', '#6a8a3a', '#d8c070', '#7a3a2a', '#e0d8b0', '#9a6a2a', '#5a7a2a'];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) {
      const x = x0 + 8 + c * 11, z = z0 + 9 + r * 16;
      k.box(x, 0.8, z, 4.2, 0.1, 1.8, '#7a6248');
      for (const lx of [-1.9, 1.9]) for (const lz of [-0.8, 0.8]) k.box(x + lx, 0.4, z + lz, 0.1, 0.8, 0.1, '#5a4632');
      const aw = pick(['#e8e0cc', '#cfc6b0', '#b8b0a0', '#d8cdb5', '#8a8070']);
      k.put('box', x, 2.5, z + 0.2, 4.8, 0.04, 3.2, aw, 0, 0.18);
      for (const lx of [-2.2, 2.2]) k.put('cyl6', x + lx, 1.25, z - 1.2, 0.06, 2.5, 0.06, '#5a4632');
      for (let i = 0; i < 6; i++) {
        const px = x - 1.7 + i * 0.68, col = pick(PRODUCE);
        k.box(px, 0.98, z - 0.1, 0.6, 0.26, 0.9, '#a88a62');
        for (let j = 0; j < 4; j++) k.put('sph', px + rand(-0.18, 0.18), 1.16, z - 0.1 + rand(-0.32, 0.32), 0.17, 0.15, 0.17, col);
      }
      for (let i = 0; i < 3; i++) k.box(x + rand(-1.8, 1.8), 0.25, z - 1.4, 0.5, 0.5, 0.5, '#a88a62');
      person(k, k.still(x + rand(-1, 1), 0.04, z + 1.4, Math.PI / 2), { kind: chance(0.5) ? 'worker' : 'woman' });
      for (let i = 0; i < randi(1, 4); i++) person(k, k.still(x + rand(-2, 2), 0.04, z - rand(2, 3.5), -Math.PI / 2 + rand(-0.4, 0.4)), { kind: chance(0.6) ? 'woman' : chance(0.3) ? 'child' : 'man' });
    }
    for (let i = 0; i < 140; i++) {
      const z = rand(z0 + 3, z1 - 3);
      const mv = k.mover([[x0 - 4, 0.04, z], [x1 + 4, 0.04, z + rand(-5, 5)]], rand(0.6, 1.0), rand(0, 90));
      person(k, mv, { walk: true, kind: chance(0.55) ? 'woman' : chance(0.3) ? 'child' : 'worker' });
    }
    for (const [x, z] of [[x0 + 2, z1 - 4], [x1 - 3, z0 + 3], [x0 + 30, z1 + 2]]) tree(k, x, 0, z, 10);
    // the largo is framed by houses
    for (let x = x0; x < x1; x += 9) sobrado(k, signs, new THREE.Matrix4().makeTranslation(x, 0, z1 + 1), 9, {});
  }
  // construction site: 5-storey concrete frame, scaffolding, derrick, workers
  {
    const x = BUILD.x, z = BUILD.z + 1, W = 24, D = 18, F = 5;
    for (let f = 0; f <= F; f++) { const lvl = Math.min(f, 4); k.box(x, f * 3.8 + 0.15, z + D / 2, W, 0.3, D, '#a8a296'); if (f === F) break; }
    for (let i = 0; i <= 4; i++) for (let j = 0; j <= 3; j++) k.box(x - W / 2 + i * W / 4, F * 3.8 / 2, z + j * D / 3, 0.45, F * 3.8, 0.45, '#b0aa9e');
    for (let f = 0; f < 2; f++) for (let i = 0; i < 6; i++) k.box(x - W / 2 + 2 + i * 4, f * 3.8 + 1.9, z + 0.2, 3.9, 3.5, 0.3, '#9a5a42'); // brick infill
    for (let i = 0; i < 9; i++) for (const zz of [-1.2, -0.2]) k.put('cyl6', x - W / 2 + i * 3, 10.5, z + zz, 0.12, 21, 0.12, '#7a6448');
    for (let y = 1.9; y < 20; y += 1.9) { for (const zz of [-1.2, -0.2]) k.put('box', x, y, z + zz, W, 0.08, 0.08, '#7a6448'); k.put('box', x, y - 0.05, z - 0.7, W, 0.06, 1.0, '#9a8466'); }
    k.put('box', x + W / 2 + 3, 13, z + 6, 0.5, 26, 0.5, '#2a2622');
    k.put('box', x + W / 2 - 4, 22, z + 6, 16, 0.35, 0.35, '#2a2622', 0, 0, 0.45);
    const hook = (t) => trs(x + W / 2 - 9, 10 + Math.sin(t * 0.4) * 5, z + 6, 1.2, 0.8, 1.2);
    k.B.box.add(hook(0), '#8a7a62', null, hook);
    for (let i = 0; i < 16; i++) person(k, k.still(x + rand(-W / 2, W / 2), Math.floor(rand(0, 4)) * 3.8 + 0.3, z + rand(1, D - 1), rnd() * 6), { kind: 'worker' });
    for (let i = 0; i < 4; i++) person(k, k.still(x + rand(-W / 2, W / 2), [1.9, 3.8, 5.7][i % 3] + 0.05, z - 0.7, rnd() * 6), { kind: 'worker' });
    for (let i = 0; i < 6; i++) k.box(x - 6 + i * 1.6, 0.5, z - 4, 1.4, 1.0, 1.0, '#9a5a42');
    k.box(x + 4, 0.6, z - 4.5, 3, 1.2, 2, '#c8c0b0');
  }
  // factory: walls, sheds with sawtooth roofs, two chimneys, gate facing the street end
  {
    const fx = FACT.x;
    k.box(fx + 2, 3.5, 0, 4, 7, 40, '#8a5a46');
    k.glass(fx - 0.05, 2.6, 0, 0.2, 5.2, 9, '#1e1d1c');
    k.trim(fx - 0.3, 7.4, 0, 0.6, 0.8, 42, '#a07a62');
    for (const s of [-1, 1]) k.box(fx + 2, 5, s * 24, 4, 10, 8, '#8a5a46');
    for (let i = 0; i < 6; i++) {
      const x = fx + 18 + i * 14;
      mass.add(x, 0, 0, 13, 90, 9, 0, '#8a5a46', 'flat');
      for (let j = 0; j < 9; j++) k.put('gable', x, 11.4, -40 + j * 10, 13, 3, 10, '#5a5650', Math.PI / 2);
    }
    for (const [cx, cz, ch] of [[fx + 40, -30, 52], [fx + 70, 32, 44]]) {
      k.put('cone', cx, ch / 2, cz, 4.2, ch, 4.2, '#7a4a3a');
      k.trim(cx, ch - 1, cz, 3.2, 1.2, 3.2, '#5a3a2c');
      smokes.push(new Smoke(group, new THREE.Vector3(cx, ch, cz), { size: 7, rise: 2.4, wind: [-2.2, 0, 1.4], dark: 0.35, life: 16 }));
    }
    // workers walking to the factory gate
    for (let i = 0; i < 150; i++) {
      const z = rand(-SW / 2 + 0.6, SW / 2 - 0.6);
      const mv = k.mover([[X0 - 20, z > SW / 2 - 3 || z < -SW / 2 + 3 ? 0.16 : 0.03, z], [fx - 1, 0.03, rand(-4, 4)]], rand(1.1, 1.5), rand(0, 700), 0, { loop: true });
      person(k, mv, { walk: true, kind: chance(0.8) ? 'worker' : chance(0.6) ? 'woman' : 'child' });
    }
  }
  // traffic: a tram, carts, a truck, bicycles
  const pE = [[X0 - 40, 0, 0], [X1 + 40, 0, 0]], pW = [[X1 + 40, 0, 0], [X0 - 40, 0, 0]];
  bondeAberto(k, k.mover(pE, 3.0, 40), { crowd: 1.2 });
  bondeAberto(k, k.mover(pW, 3.0, 380), { crowd: 1.2 });
  for (let i = 0; i < 10; i++) {
    const mv = k.mover(i % 2 ? [[X0 - 30, 0, 3.4], [X1 + 30, 0, 3.4]] : [[X1 + 30, 0, -3.4], [X0 - 30, 0, -3.4]], 2, rand(0, 700));
    const r = rnd(); if (r < 0.4) { carroca(k, mv); mv.speed = 1.7; } else if (r < 0.6) { caminhao(k, mv); mv.speed = 4; } else if (r < 0.8) { bicicleta(k, mv); mv.speed = 3.4; } else { automovel(k, mv); mv.speed = 5; }
  }
  for (const s of [-1, 1]) for (let i = 0; i < 120; i++) {
    const z = s * rand(SW / 2 - 2.7, SW / 2 - 0.5), x = rand(X0, X1 - 90), walk = chance(0.7);
    const mv = walk ? k.mover(chance(0.5) ? [[X0, 0.16, z], [X1 - 90, 0.16, z]] : [[X1 - 90, 0.16, z], [X0, 0.16, z]], rand(0.9, 1.3), x - X0) : k.still(x, 0.16, z, rnd() * 6);
    person(k, mv, { walk, kind: chance(0.15) ? 'child' : chance(0.4) ? 'woman' : chance(0.5) ? 'worker' : 'man' });
  }
  // the bairro around: low houses, more factories and chimneys to the horizon
  for (let i = 0; i < 1400; i++) {
    const x = rand(-2500, 2500), z = rand(-2500, 2500);
    if (Math.abs(z) < 60 && x > X0 - 30 && x < X1 + 200) continue;
    if (x > MARKET.x0 - 10 && x < MARKET.x1 + 10 && z > 0 && z < 100) continue;
    mass.add(x, 0, z, rand(7, 14), rand(9, 15), 4.2 + (chance(0.35) ? 3.6 : 0), Math.round(rnd()) * Math.PI / 2, pick(['#d9cdb4', '#c4b79c', '#b8c0b0', '#d2b9a0', '#a9a08e']), 'hip');
  }
  for (let i = 0; i < 14; i++) {
    const x = rand(-1800, 1800), z = rand(-1800, 1800);
    if (Math.hypot(x, z) < 400) continue;
    mass.add(x, 0, z, rand(40, 80), rand(30, 60), 10, 0, '#8a5a46', 'gable');
    const ch = rand(35, 50); k.put('cone', x + 10, ch / 2, z, 3.4, ch, 3.4, '#7a4a3a');
    smokes.push(new Smoke(group, new THREE.Vector3(x + 10, ch, z), { size: 10, rise: 2.4, wind: [-2.2, 0, 1.4], dark: 0.45 }));
  }
  mass.build(group); signs.build(group); k.build(group);
  return { group, kit: k, smokes, h, info: { SW, MARKET, CAFE, SHOP, BUILD, FACT }, fog: { color: '#cdc8bf', near: 90, far: 2400 } };
}
