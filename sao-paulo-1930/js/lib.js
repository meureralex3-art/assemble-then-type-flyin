// São Paulo 1930 — shared procedural toolkit.
// Seeded randomness, instanced batches with a placement stack, canvas textures,
// and generators for people and period vehicles. No downloaded assets.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export { mergeGeometries };

// ---------------------------------------------------------------- randomness
export function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
let R = mulberry32(1930);
export const setSeed = (s) => { R = mulberry32(s); };
export const rnd = () => R();
export const rand = (a, b) => a + (b - a) * R();
export const randi = (a, b) => Math.floor(rand(a, b + 1));
export const pick = (arr) => arr[Math.floor(R() * arr.length)];
export const chance = (p) => R() < p;
export const C = (hex) => new THREE.Color(hex);
export const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
export function trs(x, y, z, sx = 1, sy = 1, sz = 1, ry = 0, rx = 0, rz = 0) {
  _e.set(rx, ry, rz, 'YXZ');
  _q.setFromEuler(_e);
  return new THREE.Matrix4().compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz));
}

// ---------------------------------------------------------------- unit geometry
export const G = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 14),
  cyl6: new THREE.CylinderGeometry(0.5, 0.5, 1, 6),
  cone: new THREE.CylinderGeometry(0.32, 0.5, 1, 10),   // tapered (chimneys, dresses)
  sph: new THREE.SphereGeometry(0.5, 12, 8),
  dome: new THREE.SphereGeometry(0.5, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2),
  pyr: new THREE.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4),
  wheel: new THREE.CylinderGeometry(0.5, 0.5, 1, 14).rotateX(Math.PI / 2),
  // prism with a ridge along x (gable roof), base at y=-0.5
  gable: (() => {
    const g = new THREE.BoxGeometry(1, 1, 1); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setZ(i, 0);
    g.computeVertexNormals(); return g;
  })(),
  // hip roof: ridge along x, ends sloped
  hip: (() => {
    const g = new THREE.BoxGeometry(1, 1, 1); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setZ(i, 0); p.setX(i, p.getX(i) * 0.45); }
    g.computeVertexNormals(); return g;
  })(),
  // blobby tree crown
  crown: (() => {
    const g = new THREE.SphereGeometry(0.5, 14, 10); const p = g.attributes.position;
    const n = (x, y, z) => Math.sin(x * 9.1 + 1.3) * Math.sin(y * 7.7 + 0.4) * Math.sin(z * 8.3 + 2.1);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = 1 + 0.18 * n(x, y, z) + 0.08 * Math.sin(x * 23 + z * 19); p.setXYZ(i, x * k, y * k, z * k); }
    g.computeVertexNormals(); return g;
  })(),
};

// ---------------------------------------------------------------- batches
// A Batch is one InstancedMesh. Items may follow a mover (vehicles, people)
// and may animate their local matrix with fn(t).
export class Batch {
  constructor(geo, mat, { cast = true, receive = true } = {}) {
    Object.assign(this, { geo, mat, cast, receive, items: [], dynamic: [] });
  }
  add(local, color, mover = null, fn = null) {
    const i = this.items.length;
    this.items.push({ local, color: color ? C(color) : null, mover, fn });
    if (mover || fn) this.dynamic.push(i);
    return i;
  }
  build(parent) {
    if (!this.items.length) return;
    const white = C('#ffffff');
    const mk = (idx, culled) => {
      const m = new THREE.InstancedMesh(this.geo, this.mat, idx.length);
      m.castShadow = this.cast; m.receiveShadow = this.receive;
      idx.forEach((i, j) => { m.setMatrixAt(j, this.items[i].local); m.setColorAt(j, this.items[i].color || white); });
      m.frustumCulled = culled;
      if (culled) m.computeBoundingSphere();
      parent.add(m); return m;
    };
    // static items are split into spatial tiles so the camera and the shadow pass can cull them
    const tiles = new Map(), dyn = [];
    this.items.forEach((it, i) => {
      if (it.mover || it.fn) { dyn.push(i); return; }
      const e = it.local.elements, key = Math.floor(e[12] / TILE) + ',' + Math.floor(e[14] / TILE);
      if (!tiles.has(key)) tiles.set(key, []);
      tiles.get(key).push(i);
    });
    for (const idx of tiles.values()) mk(idx, true);
    if (dyn.length) {
      this.mesh = mk(dyn, false);
      this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.dynamic = dyn;
    }
  }
  update(t) {
    if (!this.dynamic.length || !this.mesh) return;
    const M = new THREE.Matrix4();
    this.dynamic.forEach((i, j) => {
      const it = this.items[i];
      const L = it.fn ? it.fn(t) : it.local;
      if (it.mover) M.multiplyMatrices(it.mover.matrix, L); else M.copy(L);
      this.mesh.setMatrixAt(j, M);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
export const TILE = 250;

export const MAT = {
  matte: new THREE.MeshLambertMaterial({ color: 0xffffff }),
  glass: new THREE.MeshLambertMaterial({ color: 0xffffff }),
  metal: new THREE.MeshLambertMaterial({ color: 0xffffff }),
  lamp: new THREE.MeshLambertMaterial({ color: 0xfff6e0, emissive: 0xfff0cc, emissiveIntensity: 0.25 }),
  leaf: new THREE.MeshLambertMaterial({ color: 0xffffff }),
};

// A Kit = the batches for one set, plus a placement stack so generators can be
// written in local coordinates.
export class Kit {
  constructor() {
    const b = (g, m, o) => new Batch(g, m, o);
    this.B = {
      box: b(G.box, MAT.matte), trim: b(G.box, MAT.matte, { cast: false }), glass: b(G.box, MAT.glass, { cast: false }),
      metal: b(G.box, MAT.metal, { cast: false }), cyl: b(G.cyl, MAT.matte), cyl6: b(G.cyl6, MAT.matte), cone: b(G.cone, MAT.matte),
      sph: b(G.sph, MAT.matte), dome: b(G.dome, MAT.matte), pyr: b(G.pyr, MAT.matte), gable: b(G.gable, MAT.matte),
      hip: b(G.hip, MAT.matte), crown: b(G.crown, MAT.leaf), lamp: b(G.sph, MAT.lamp, { cast: false }),
      // dynamic
      vbox: b(G.box, MAT.matte), vglass: b(G.box, MAT.glass, { cast: false }), vwheel: b(G.wheel, MAT.matte, { cast: false }),
      vcyl: b(G.cyl6, MAT.matte), vsph: b(G.sph, MAT.matte, { cast: false }), vmetal: b(G.box, MAT.metal, { cast: false }),
      pbox: b(G.box, MAT.matte), pcone: b(G.cone, MAT.matte), phead: b(G.sph, MAT.matte, { cast: false }), pdome: b(G.dome, MAT.matte, { cast: false }), pcyl: b(G.cyl6, MAT.matte, { cast: false }),
    };
    this.stack = [new THREE.Matrix4()];
    this.movers = [];
  }
  get P() { return this.stack[this.stack.length - 1]; }
  push(m) { this.stack.push(this.P.clone().multiply(m)); }
  pop() { this.stack.pop(); }
  // static primitives in the current frame
  put(batch, x, y, z, sx, sy, sz, col, ry = 0, rx = 0, rz = 0) { return this.B[batch].add(this.P.clone().multiply(trs(x, y, z, sx, sy, sz, ry, rx, rz)), col); }
  box(x, y, z, sx, sy, sz, col, ry = 0) { return this.put('box', x, y, z, sx, sy, sz, col, ry); }
  trim(x, y, z, sx, sy, sz, col, ry = 0) { return this.put('trim', x, y, z, sx, sy, sz, col, ry); }
  glass(x, y, z, sx, sy, sz, col = '#2e3134') { return this.put('glass', x, y, z, sx, sy, sz, col); }
  build(parent) { for (const b of Object.values(this.B)) b.build(parent); }
  update(t) {
    for (const m of this.movers) m.update(t);
    for (const b of Object.values(this.B)) b.update(t);
  }
  // mover along a polyline path (in set coordinates), wraps around
  mover(path, speed, offset = 0, lateral = 0, { yaw = 0, loop = true } = {}) {
    const segs = []; let L = 0;
    for (let i = 0; i < path.length - 1; i++) {
      const a = path[i], b = path[i + 1];
      const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
      segs.push({ a, b, len, s0: L }); L += len;
    }
    const m = { matrix: new THREE.Matrix4(), phase: R() * 10, speed };
    m.update = (t) => {
      let s = offset + speed * t;
      s = loop ? ((s % L) + L) % L : Math.max(0, Math.min(L, s));
      let sg = segs[segs.length - 1];
      for (const q of segs) if (s <= q.s0 + q.len) { sg = q; break; }
      const u = sg.len ? (s - sg.s0) / sg.len : 0;
      const dx = sg.b[0] - sg.a[0], dz = sg.b[2] - sg.a[2];
      const ang = Math.atan2(-dz, dx);
      const nx = -dz / (sg.len || 1), nz = dx / (sg.len || 1); // left normal... used as lateral offset
      const x = sg.a[0] + dx * u + nx * lateral, z = sg.a[2] + dz * u + nz * lateral;
      const y = sg.a[1] + (sg.b[1] - sg.a[1]) * u;
      m.matrix.copy(trs(x, y, z, 1, 1, 1, ang + yaw));
    };
    this.movers.push(m); return m;
  }
  // stationary "mover" (for people standing, parked cars) with optional yaw
  still(x, y, z, yaw = 0) {
    const m = { matrix: trs(x, y, z, 1, 1, 1, yaw), phase: R() * 10, speed: 0, update() {} };
    this.movers.push(m); return m;
  }
}

// ---------------------------------------------------------------- canvas textures
export function canvasTex(w, h, draw, repeat = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}
export function noiseFill(g, w, h, amp, rr) {
  const img = g.getImageData(0, 0, w, h);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (rr() - 0.5) * amp;
    for (let k = 0; k < 3; k++) img.data[i + k] = Math.max(0, Math.min(255, img.data[i + k] + n));
  }
  g.putImageData(img, 0, 0);
}
// granite parallelepipedos, 512px = 4 m
export function cobbleTex(seed = 7) {
  const rr = mulberry32(seed);
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#3e3b36'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 22) {
      let x = -rr() * 30;
      while (x < w) { const bw = 26 + rr() * 16, v = 95 + rr() * 45; g.fillStyle = `rgb(${v},${v - 3},${v - 8})`; g.fillRect(x + 2, y + 2, bw - 3, 19); x += bw; }
    }
    noiseFill(g, w, h, 22, rr);
  });
}
export function asphaltTex(seed = 9) {
  const rr = mulberry32(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#5d5a55'; g.fillRect(0, 0, w, h);
    noiseFill(g, w, h, 30, rr);
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(40,38,35,${0.05 + rr() * 0.08})`; g.beginPath(); g.arc(rr() * w, rr() * h, 6 + rr() * 30, 0, 7); g.fill(); }
  });
}
export function pavementTex(seed = 11) {
  const rr = mulberry32(seed);
  return canvasTex(256, 256, (g, w, h) => {
    // "mosaico português"-like light/dark stone, simplified to a wave band pattern
    g.fillStyle = '#b9b3a8'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#5b5853';
    for (let y = 0; y < h; y += 64) {
      g.beginPath();
      for (let x = 0; x <= w; x += 4) g.lineTo(x, y + 24 + Math.sin(x / w * Math.PI * 2) * 14);
      for (let x = w; x >= 0; x -= 4) g.lineTo(x, y + 36 + Math.sin(x / w * Math.PI * 2) * 14);
      g.fill();
    }
    noiseFill(g, w, h, 26, rr);
  });
}
export function grassTex(seed = 13) {
  const rr = mulberry32(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#5d6b3c'; g.fillRect(0, 0, w, h);
    noiseFill(g, w, h, 40, rr);
  });
}
export function dirtTex(seed = 17) {
  const rr = mulberry32(seed);
  return canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#8c8170'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, 30, rr); });
}
// facade texture for distant city blocks: 128px = 4 m bay, one floor
export function facadeTex(seed = 5) {
  const rr = mulberry32(seed);
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#3c3b39'; g.fillRect(44, 26, 40, 72);
    g.fillStyle = '#e0dcd4'; g.fillRect(40, 22, 48, 5); g.fillRect(38, 98, 52, 6);
    g.fillStyle = '#d6d2ca'; g.fillRect(0, 118, 128, 10);
    noiseFill(g, w, h, 16, rr);
  });
}
// clay roof tiles (telhas), 128px = 2 m
export function tileTex(seed = 19) {
  const rr = mulberry32(seed);
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#7a4b34'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 8) { const v = rr() * 30 - 15; g.fillStyle = `rgb(${150 + v},${92 + v},${66 + v})`; g.fillRect(x, 0, 5, h); }
    for (let y = 0; y < h; y += 16) { g.fillStyle = 'rgba(40,20,10,0.35)'; g.fillRect(0, y, w, 2); }
    noiseFill(g, w, h, 26, rr);
  });
}
export function softPuffTex() {
  const rr = mulberry32(23);
  return canvasTex(128, 128, (g, w, h) => {
    for (let i = 0; i < 26; i++) {
      const x = 64 + (rr() - 0.5) * 50, y = 64 + (rr() - 0.5) * 50, r = 18 + rr() * 26;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(255,255,255,0.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    }
  }, false);
}
export function clockTex(h, m) {
  return canvasTex(256, 256, (g) => {
    g.fillStyle = '#2a241c'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill();
    g.fillStyle = '#ece5d3'; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.fill();
    g.strokeStyle = '#1d1a16'; g.lineCap = 'round';
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.lineWidth = 6; g.beginPath(); g.moveTo(128 + Math.sin(a) * 90, 128 - Math.cos(a) * 90); g.lineTo(128 + Math.sin(a) * 105, 128 - Math.cos(a) * 105); g.stroke(); }
    const ha = ((h % 12) + m / 60) / 12 * Math.PI * 2, ma = m / 60 * Math.PI * 2;
    g.lineWidth = 9; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.sin(ha) * 55, 128 - Math.cos(ha) * 55); g.stroke();
    g.lineWidth = 6; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.sin(ma) * 85, 128 - Math.cos(ma) * 85); g.stroke();
  }, false);
}

// ---------------------------------------------------------------- shop signs (atlas)
export class SignAtlas {
  constructor(cols = 4, rows = 48) { Object.assign(this, { cols, rows, signs: [], quads: [] }); }
  add(text, matrix, w, h, style = {}) {
    if (this.signs.length >= this.cols * this.rows) return;
    const bg = style.bg || pick(['#1f2a22', '#2a2420', '#4a1e1a', '#e4dcc8', '#1b2433', '#d8cfb8']);
    const light = bg === '#e4dcc8' || bg === '#d8cfb8';
    this.signs.push({ text, bg, fg: style.fg || (light ? '#1e1712' : pick(['#e8d49a', '#f0eadb'])) });
    this.quads.push({ i: this.signs.length - 1, matrix, w, h });
  }
  build(parent) {
    if (!this.signs.length) return;
    const SW = 512, SH = 72, cols = this.cols, rows = this.rows;
    const tex = canvasTex(cols * SW, rows * SH, (g) => {
      this.signs.forEach((s, i) => {
        const x = (i % cols) * SW, y = Math.floor(i / cols) * SH;
        g.fillStyle = s.bg; g.fillRect(x, y, SW, SH);
        g.strokeStyle = s.fg; g.lineWidth = 3; g.strokeRect(x + 7, y + 7, SW - 14, SH - 14);
        g.fillStyle = s.fg; g.textAlign = 'center'; g.textBaseline = 'middle';
        let size = 44; const f = (n) => `bold ${n}px Georgia, 'DejaVu Serif', serif`;
        g.font = f(size); while (g.measureText(s.text).width > SW - 44 && size > 14) { size -= 2; g.font = f(size); }
        g.fillText(s.text, x + SW / 2, y + SH / 2 + 2);
      });
    }, false);
    const geos = this.quads.map(q => {
      const g = new THREE.PlaneGeometry(q.w, q.h);
      const c = q.i % cols, r = Math.floor(q.i / cols);
      const u0 = c / cols, u1 = (c + 1) / cols, v1 = 1 - r / rows, v0 = 1 - (r + 1) / rows;
      const uv = g.attributes.uv; uv.setXY(0, u0, v1); uv.setXY(1, u1, v1); uv.setXY(2, u0, v0); uv.setXY(3, u1, v0);
      g.applyMatrix4(q.matrix); return g;
    });
    const m = new THREE.Mesh(mergeGeometries(geos), new THREE.MeshLambertMaterial({ map: tex }));
    m.receiveShadow = true; parent.add(m);
  }
}

// ---------------------------------------------------------------- people (1930)
const SUITS = ['#24252a', '#33302c', '#3f3b35', '#2b3039', '#4d4841', '#1b1b1d', '#5a5248', '#6b6459', '#2f2c33'];
const DRESSES = ['#3c3436', '#5b5350', '#2a2a33', '#6b5d4f', '#8a7a68', '#cfc6b4', '#e2dccf', '#4a5160', '#7c6a6a', '#a89c86'];
const WORK = ['#5e5a52', '#4a4f57', '#7a7366', '#3f3d39', '#8c857a', '#c9c1b0'];
const SKIN = ['#d2b096', '#c49a7c', '#a87d5e', '#8a5e42', '#6e4630', '#e0c0a4', '#b78a6a'];
// p: kit, mv: mover, opts: {x,y,z (local), seated, kind:'man'|'woman'|'worker'|'child', walk:bool, yaw}
export function person(k, mv, o = {}) {
  const kind = o.kind || pick(['man', 'man', 'man', 'woman', 'woman', 'worker']);
  const s = (o.scale || rand(0.94, 1.06)) * (kind === 'child' ? 0.62 : kind === 'woman' ? 0.95 : 1);
  const L = trs(o.x || 0, o.y || 0, o.z || 0, s, s, s, o.yaw || 0);
  const skin = pick(SKIN);
  const add = (batch, m, col, fn) => k.B[batch].add(L.clone().multiply(m), col, mv, fn ? (t) => L.clone().multiply(fn(t)) : null);
  const walk = o.walk && !o.seated;
  const ph = rnd() * 6.28, w = 6.2 * (o.cadence || 1);
  const leg = (side, len, thick, col) => (t) => {
    const a = walk ? Math.sin(ph + t * w + (side > 0 ? 0 : Math.PI)) * 0.42 : 0;
    return new THREE.Matrix4().makeTranslation(0, len, side * 0.1).multiply(trs(0, 0, 0, 1, 1, 1, 0, 0, a)).multiply(trs(0, -len / 2, 0, thick, len, thick));
  };
  const arm = (side, top, len, thick) => (t) => {
    const a = walk ? -Math.sin(ph + t * w + (side > 0 ? 0 : Math.PI)) * 0.35 : 0.04 * side;
    return new THREE.Matrix4().makeTranslation(0, top + (walk ? Math.abs(Math.sin(ph + t * w)) * 0.03 : 0), side * (thick > 0.1 ? 0.25 : 0.2)).multiply(trs(0, 0, 0, 1, 1, 1, 0, 0, a)).multiply(trs(0, -len / 2, 0, thick, len, thick));
  };
  const bob = (m) => (t) => walk ? new THREE.Matrix4().makeTranslation(0, Math.abs(Math.sin(ph + t * w)) * 0.03, 0).multiply(m) : m;
  if (o.seated) {
    const top = kind === 'woman' ? pick(DRESSES) : kind === 'worker' ? pick(WORK) : pick(SUITS);
    add('pbox', trs(0.15, 0.48, 0, 0.42, 0.14, 0.34), top);
    add('pbox', trs(0.36, 0.24, 0, 0.12, 0.46, 0.3), top);
    add('pcone', trs(0, 0.82, 0, 0.36, 0.62, 0.36, 0, 0, Math.PI), top);
    add('phead', trs(0, 1.24, 0, 0.21, 0.24, 0.21), skin);
    hat(k, add, kind, 1.24 + 0.02);
    return;
  }
  if (kind === 'woman') {
    const dress = pick(DRESSES);
    add('pbox', trs(0, 0.22, 0.07, 0.09, 0.44, 0.09), '#d9c8b0', leg(1, 0.44, 0.09));
    add('pbox', trs(0, 0.22, -0.07, 0.09, 0.44, 0.09), '#d9c8b0', leg(-1, 0.44, 0.09));
    add('pcone', trs(0, 0.86, 0, 0.5, 0.86, 0.46), dress, bob(trs(0, 0.86, 0, 0.5, 0.86, 0.46)));
    add('pcone', trs(0, 1.38, 0, 0.36, 0.26, 0.3), dress, bob(trs(0, 1.38, 0, 0.36, 0.26, 0.3)));
    for (const sd of [-1, 1]) add('pbox', trs(0, 1.18, sd * 0.2, 0.09, 0.5, 0.09), dress, arm(sd, 1.44, 0.5, 0.09));
    add('phead', trs(0, 1.6, 0, 0.21, 0.24, 0.21), skin, bob(trs(0, 1.6, 0, 0.21, 0.24, 0.21)));
    hat(k, add, kind, 1.62, bob);
  } else {
    const suit = kind === 'worker' ? pick(WORK) : pick(SUITS);
    const trousers = kind === 'worker' ? pick(['#3a3833', '#4b463e', '#2c2c2e']) : suit;
    add('pbox', trs(0, 0.42, 0.1, 0.14, 0.84, 0.14), trousers, leg(1, 0.84, 0.14));
    add('pbox', trs(0, 0.42, -0.1, 0.14, 0.84, 0.14), trousers, leg(-1, 0.84, 0.14));
    const torso = trs(0, 1.16, 0, 0.44, 0.66, 0.34, 0, 0, Math.PI);
    for (const sd of [-1, 1]) add('pbox', trs(0, 1.18, sd * 0.25, 0.11, 0.62, 0.11), suit, arm(sd, 1.46, 0.62, 0.11));
    add('pcone', torso, suit, bob(torso));
    if (kind !== 'worker' && chance(0.7)) { const sh = trs(0.17, 1.33, 0, 0.02, 0.22, 0.1); add('pbox', sh, '#e9e4d8', bob(sh)); }
    const hd = trs(0, 1.62, 0, 0.21, 0.24, 0.21);
    add('phead', hd, skin, bob(hd));
    hat(k, add, kind, 1.64, bob);
  }
}
function hat(k, add, kind, y, bob = (m) => () => m) {
  const B = (batch, m, col) => add(batch, m, col, bob === undefined ? null : (t) => bob(m)(t));
  if (kind === 'woman') {
    if (chance(0.85)) B('pdome', trs(0, y + 0.0, 0, 0.27, 0.24, 0.27), pick(['#2a2626', '#4a3d36', '#6b5a48', '#8a7a68', '#1c1c20']));
  } else if (kind === 'worker') {
    if (chance(0.7)) B('pdome', trs(0.02, y + 0.03, 0, 0.25, 0.12, 0.24), pick(['#3a3833', '#55524b', '#2a2a2a']));
  } else if (kind === 'child') {
    if (chance(0.4)) B('pdome', trs(0, y + 0.02, 0, 0.24, 0.12, 0.24), '#3a3833');
  } else {
    const straw = chance(0.25);
    const col = straw ? '#d8c89c' : pick(['#1a1a1b', '#2b2a28', '#3b3833', '#55504a']);
    B('pcyl', trs(0, y + 0.06, 0, 0.36, 0.022, 0.36), col);
    B('pcyl', trs(0, y + 0.13, 0, 0.22, straw ? 0.1 : 0.14, 0.22), col);
  }
}

// ---------------------------------------------------------------- vehicles (local: +x forward)
function vb(k, mv, x, y, z, sx, sy, sz, col, batch = 'vbox', ry = 0, rx = 0, rz = 0) { k.B[batch].add(trs(x, y, z, sx, sy, sz, ry, rx, rz), col, mv); }
function wheel(k, mv, x, y, z, d, w = 0.12, col = '#1d1b19') { k.B.vwheel.add(trs(x, y, z, d, d, w), col, mv); }

// "Bonde aberto": open electric tram with crosswise benches, running boards and a trolley pole
export function bondeAberto(k, mv, { crowd = 1 } = {}) {
  const body = pick(['#3a4a36', '#2f3b33', '#45503d']), cream = '#d8ccb0';
  vb(k, mv, 0, 0.62, 0, 9.6, 0.36, 2.2, '#25231f');
  vb(k, mv, 0, 0.95, 0, 9.6, 0.3, 2.35, body);
  for (const z of [-1.32, 1.32]) vb(k, mv, 0, 0.5, z, 8.6, 0.06, 0.32, '#2a2622');
  for (let i = 0; i < 9; i++) {
    const x = -3.9 + i * 0.98;
    vb(k, mv, x, 1.38, 0, 0.42, 0.1, 2.2, '#6b5233');
    vb(k, mv, x - 0.2, 1.78, 0, 0.06, 0.7, 2.2, '#6b5233');
  }
  for (const x of [-4.6, -2.3, 0, 2.3, 4.6]) for (const z of [-1.12, 1.12]) vb(k, mv, x, 2.25, z, 0.09, 2.3, 0.09, cream);
  vb(k, mv, 0, 3.42, 0, 10.0, 0.12, 2.55, '#2d2a26');
  vb(k, mv, 0, 3.58, 0, 7.6, 0.24, 1.3, '#2d2a26');
  for (const x of [-4.85, 4.85]) { vb(k, mv, x, 1.7, 0, 0.12, 1.4, 2.2, body); k.B.vsph.add(trs(x * 1.01, 1.55, 0, 0.26, 0.26, 0.18), '#e8e2cf', mv); }
  for (const x of [-3.2, 3.2]) for (const z of [-0.72, 0.72]) wheel(k, mv, x, 0.42, z, 0.76, 0.1);
  // trolley pole (trailing) to the wire at 6.2 m
  const ang = Math.atan2(2.65, 4.4);
  vb(k, mv, -1.9, 4.9, 0, 5.15, 0.06, 0.06, '#1c1a18', 'vmetal', 0, 0, ang);
  vb(k, mv, 0.25, 3.72, 0, 0.6, 0.2, 0.5, '#1c1a18');
  // passengers seated, and "pingentes" hanging on the running boards
  for (let i = 0; i < 9; i++) for (const z of [-0.7, 0, 0.7]) if (rnd() < 0.62 * crowd) person(k, mv, { x: -3.9 + i * 0.98 + 0.05, y: 1.0, z, seated: true, yaw: 0 });
  for (let i = 0; i < 10; i++) if (rnd() < 0.55 * crowd) person(k, mv, { x: -4 + i * 0.9, y: 0.55, z: (rnd() < 0.5 ? -1 : 1) * 1.42, yaw: rnd() < 0.5 ? Math.PI / 2 : -Math.PI / 2 });
  person(k, mv, { x: 4.4, y: 0.98, z: 0, kind: 'man' });
}
// "Camarão": closed tram introduced in 1927
export function bondeCamarao(k, mv) {
  const red = '#7a2e24';
  vb(k, mv, 0, 0.62, 0, 12, 0.36, 2.3, '#25231f');
  vb(k, mv, 0, 1.6, 0, 12, 1.8, 2.45, red);
  vb(k, mv, 0, 2.2, 0, 10.8, 0.85, 2.5, '#2c2e30', 'vglass');
  for (let x = -5; x <= 5; x += 1.1) vb(k, mv, x, 2.2, 0, 0.12, 0.9, 2.52, red);
  vb(k, mv, 0, 3.0, 0, 12.2, 0.14, 2.55, '#3a2a24');
  vb(k, mv, 0, 3.2, 0, 10, 0.28, 1.5, '#3a2a24');
  for (const x of [-4.2, 4.2]) for (const z of [-0.72, 0.72]) wheel(k, mv, x, 0.42, z, 0.76, 0.1);
  const ang = Math.atan2(2.9, 4.4);
  vb(k, mv, -2.0, 4.8, 0, 5.3, 0.06, 0.06, '#1c1a18', 'vmetal', 0, 0, ang);
  for (let i = 0; i < 12; i++) if (rnd() < 0.7) person(k, mv, { x: -5 + i * 0.9, y: 0.9, z: rnd() < 0.5 ? -0.6 : 0.6, seated: true });
}
// Ford Model A-like car (sedan or phaeton)
export function automovel(k, mv, { open = rnd() < 0.35, color } = {}) {
  const c = color || pick(['#151515', '#1b1b1d', '#22201e', '#2b2f36', '#3a2f28', '#3c4436', '#5b524a']);
  vb(k, mv, 0, 0.62, 0, 3.7, 0.18, 1.2, '#141414');
  for (const z of [-0.78, 0.78]) vb(k, mv, -0.1, 0.5, z, 1.6, 0.05, 0.3, '#141414');
  vb(k, mv, 1.15, 1.0, 0, 1.2, 0.58, 0.86, c);
  vb(k, mv, 1.78, 1.0, 0, 0.1, 0.72, 0.74, '#9e9c96', 'vmetal');
  for (const z of [-0.45, 0.45]) k.B.vsph.add(trs(1.86, 1.2, z, 0.2, 0.2, 0.2), '#d8d4c8', mv);
  vb(k, mv, -0.45, 1.06, 0, 2.0, 0.66, 1.42, c);
  if (open) {
    vb(k, mv, -1.2, 1.6, 0, 0.7, 0.45, 1.36, '#1a1816');
    vb(k, mv, 0.55, 1.5, 0, 0.05, 0.42, 1.3, '#3a3d40', 'vglass');
    person(k, mv, { x: 0.05, y: 0.76, z: -0.33, seated: true });
    if (rnd() < 0.7) person(k, mv, { x: -0.95, y: 0.76, z: 0.3, seated: true, kind: rnd() < 0.5 ? 'woman' : 'man' });
  } else {
    vb(k, mv, -0.45, 1.72, 0, 2.0, 0.7, 1.4, c);
    vb(k, mv, -0.45, 1.72, 0, 1.86, 0.5, 1.43, '#2c2f33', 'vglass');
    vb(k, mv, 0.56, 1.72, 0, 0.06, 0.52, 1.3, '#2c2f33', 'vglass');
    vb(k, mv, -0.45, 2.1, 0, 2.1, 0.08, 1.46, c);
  }
  for (const [x, z] of [[1.2, -0.7], [1.2, 0.7], [-1.2, -0.7], [-1.2, 0.7]]) {
    vb(k, mv, x, 0.92, z, 0.95, 0.09, 0.3, c, 'vbox', 0, 0, x > 0 ? 0.25 : -0.25);
    wheel(k, mv, x, 0.38, z, 0.76, 0.14);
  }
  k.B.vwheel.add(trs(-1.95, 0.95, 0, 0.7, 0.7, 0.14, Math.PI / 2), '#1d1b19', mv);
}
export function caminhao(k, mv) {
  const c = pick(['#2a2a2a', '#3a3a30', '#4a3f32']);
  vb(k, mv, 0, 0.7, 0, 5, 0.22, 1.5, '#141414');
  vb(k, mv, 1.9, 1.15, 0, 1.0, 0.7, 1.0, c);
  vb(k, mv, 0.95, 1.6, 0, 0.9, 1.3, 1.5, c);
  vb(k, mv, 0.95, 1.85, 0, 0.92, 0.5, 1.52, '#2c2f33', 'vglass');
  vb(k, mv, -1.2, 1.05, 0, 3.0, 0.15, 1.9, '#5a4a36');
  for (const z of [-0.92, 0.92]) vb(k, mv, -1.2, 1.35, z, 3.0, 0.45, 0.06, '#5a4a36');
  for (let i = 0; i < randi(3, 7); i++) {
    if (rnd() < 0.5) vb(k, mv, rand(-2.4, 0), 1.45, rand(-0.6, 0.6), 0.6, 0.6, 0.6, pick(['#b59a6a', '#9c8052']));
    else k.B.vcyl.add(trs(rand(-2.4, 0), 1.48, rand(-0.6, 0.6), 0.55, 0.8, 0.55), '#6e5030', mv);
  }
  for (const x of [1.7, -1.8]) for (const z of [-0.78, 0.78]) wheel(k, mv, x, 0.42, z, 0.84, 0.16);
  person(k, mv, { x: 0.9, y: 0.9, z: -0.35, seated: true, kind: 'worker' });
}
export function cavalo(k, mv, x, z, col) {
  vb(k, mv, x, 1.38, z, 1.9, 0.78, 0.6, col);
  k.B.vbox.add(trs(x + 1.15, 1.8, z, 0.42, 0.95, 0.32, 0, 0, -0.55), col, mv);
  k.B.vbox.add(trs(x + 1.55, 2.08, z, 0.6, 0.26, 0.26, 0, 0, 0.35), col, mv);
  for (const lx of [-0.75, 0.75]) for (const lz of [-0.18, 0.18]) {
    const ph = rnd() * 6, side = lx * lz > 0 ? 0 : Math.PI;
    k.B.vbox.add(trs(x + lx, 0.5, z + lz, 0.14, 1.0, 0.14), col, mv, mv.speed ? (t) => new THREE.Matrix4().makeTranslation(x + lx, 1.0, z + lz).multiply(trs(0, 0, 0, 1, 1, 1, 0, 0, Math.sin(t * 5 + side) * 0.35)).multiply(trs(0, -0.5, 0, 0.14, 1.0, 0.14)) : null);
  }
  vb(k, mv, x - 1.0, 1.1, z, 0.12, 0.7, 0.12, '#1a1614');
}
export function carroca(k, mv) {
  const hc = pick(['#4a3020', '#3a2518', '#6b4a30', '#1c1814', '#8a7a6a']);
  cavalo(k, mv, 3.2, 0, hc);
  vb(k, mv, 2.1, 1.1, 0, 1.4, 0.06, 0.08, '#3a2a1c');
  vb(k, mv, 0, 1.0, 0, 3.0, 0.3, 1.6, '#5a4632');
  for (const z of [-0.8, 0.8]) vb(k, mv, 0, 1.3, z, 3.0, 0.4, 0.06, '#5a4632');
  wheel(k, mv, -0.4, 0.62, -0.92, 1.24, 0.08, '#3a2c1e'); wheel(k, mv, -0.4, 0.62, 0.92, 1.24, 0.08, '#3a2c1e');
  for (let i = 0; i < randi(2, 6); i++) {
    if (rnd() < 0.5) k.B.vcyl.add(trs(rand(-1.1, 1.0), 1.5, rand(-0.5, 0.5), 0.55, 0.75, 0.55), '#6e5030', mv);
    else vb(k, mv, rand(-1.1, 1), 1.45, rand(-0.45, 0.45), rand(0.5, 0.8), rand(0.4, 0.7), rand(0.5, 0.8), pick(['#b59a6a', '#9c8052', '#c8b088', '#e0d8c8']));
  }
  person(k, mv, { x: 1.2, y: 1.05, z: 0, seated: true, kind: 'worker' });
}
export function bicicleta(k, mv) {
  for (const x of [-0.55, 0.55]) wheel(k, mv, x, 0.36, 0, 0.7, 0.04, '#1a1a1a');
  vb(k, mv, 0, 0.62, 0, 1.0, 0.05, 0.05, '#1a1a1a', 'vmetal', 0, 0, 0.12);
  vb(k, mv, 0.45, 0.75, 0, 0.05, 0.6, 0.05, '#1a1a1a', 'vmetal');
  vb(k, mv, 0.45, 1.05, 0, 0.05, 0.05, 0.5, '#1a1a1a', 'vmetal');
  const rider = pick(['man', 'worker', 'worker']);
  person(k, mv, { x: -0.15, y: 0.42, z: 0, kind: rider, walk: true, cadence: 0.8 });
}

// ---------------------------------------------------------------- vegetation
export function tree(k, x, y, z, h = rand(7, 12), { col, spread = 1 } = {}) {
  const leaf = col || pick(['#3f4a2c', '#4a5634', '#36412a', '#525c38']);
  k.put('cyl6', x, y + h * 0.3, z, 0.35, h * 0.6, 0.35, '#4a3c2e');
  const r = h * 0.38 * spread;
  k.put('crown', x, y + h * 0.72, z, r * 1.7, r * 1.35, r * 1.7, leaf, rnd() * 6);
  for (let i = 0; i < 3; i++) {
    const a = rnd() * 6.28;
    k.put('crown', x + Math.cos(a) * r * 0.7, y + h * (0.6 + rnd() * 0.25), z + Math.sin(a) * r * 0.7, r * 1.1, r * 0.95, r * 1.1, leaf, rnd() * 6);
  }
}
export function palmeira(k, x, y, z, h = rand(12, 18)) {
  k.put('cyl6', x, y + h / 2, z, 0.42, h, 0.42, '#7d7466');
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2;
    k.put('box', x + Math.cos(a) * 1.7, y + h - 0.2, z + Math.sin(a) * 1.7, 3.6, 0.08, 0.7, '#4a5a34', -a, 0, -0.5);
  }
  k.put('sph', x, y + h, z, 0.9, 0.9, 0.9, '#4a5a34');
}
