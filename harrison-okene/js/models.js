import * as T from '../vendor/three.module.min.js';
export { T };
export const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
export const M = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: .85, flatShading: true, ...o });
export const mesh = (g, m, x = 0, y = 0, z = 0, p) => { const k = new T.Mesh(g, m); k.position.set(x, y, z); k.castShadow = k.receiveShadow = true; p && p.add(k); return k; };
const G = () => new T.Group(), box = (a, b, c) => new T.BoxGeometry(a, b, c), cyl = (a, b, h, n = 8) => new T.CylinderGeometry(a, b, h, n);
const V = (x, y, z) => new T.Vector3(x, y, z);
export function rope(a, b, sag, r, mat, p) {
  const m = a.clone().lerp(b, .5); m.y -= sag;
  return mesh(new T.TubeGeometry(new T.QuadraticBezierCurve3(a, m, b), 12, r, 5), mat, 0, 0, 0, p);
}
// ---------- homem ----------
export function man({ skin = 0xc98f62, shirt = 0xe9e0cc, pants = 0x3a4048, hair = 0x17130f, hat = null, sleeve = true } = {}) {
  const g = G(), J = {}, sk = M(skin), sh = M(shirt), pa = M(pants), ha = M(hair);
  const hips = J.hips = G(); hips.position.y = .84; g.add(hips);
  mesh(box(.31, .2, .2), pa, 0, .02, 0, hips);
  const torso = J.torso = G(); torso.position.y = .1; hips.add(torso);
  const tg = cyl(.2, .155, .48, 10); tg.scale(1, 1, .62); mesh(tg, sh, 0, .25, 0, torso);
  const sg = new T.SphereGeometry(.2, 10, 6); sg.scale(1.02, .38, .6); mesh(sg, sh, 0, .48, 0, torso);
  mesh(cyl(.055, .065, .12), sk, 0, .57, 0, torso);
  const head = J.head = G(); head.position.y = .62; torso.add(head);
  const hg = new T.IcosahedronGeometry(.125, 2); hg.scale(.86, 1.12, .95); mesh(hg, sk, 0, .11, 0, head);
  const hr = new T.IcosahedronGeometry(.131, 2); hr.scale(.93, 1.0, 1.0); const hm = mesh(hr, ha, 0, .142, -.028, head);
  mesh(new T.ConeGeometry(.022, .05, 4), sk, 0, .095, .122, head).rotation.x = -.3;
  for (const s of [-1, 1]) {
    mesh(new T.SphereGeometry(.0125, 6, 5), M(0x15110e), s * .042, .122, .108, head);
    mesh(box(.04, .009, .012), ha, s * .043, .152, .11, head);
    mesh(new T.SphereGeometry(.026, 6, 5), sk, s * .108, .105, 0, head);
  }
  mesh(box(.05, .008, .01), M(0x7d4a37), 0, .045, .108, head);
  if (hat) { mesh(cyl(.27, .29, .018, 14), M(hat), 0, .2, 0, head); mesh(cyl(.09, .14, .11, 10), M(hat), 0, .255, 0, head); }
  for (const [n, s] of [['L', 1], ['R', -1]]) {
    const a = J['arm' + n] = G(); a.position.set(s * .215, .46, 0); torso.add(a);
    mesh(new T.CapsuleGeometry(sleeve ? .056 : .046, .17, 3, 8), sleeve ? sh : sk, 0, -.11, 0, a);
    const f = J['fore' + n] = G(); f.position.y = -.27; a.add(f);
    mesh(new T.CapsuleGeometry(.038, .19, 3, 8), sk, 0, -.11, 0, f);
    const h = new T.SphereGeometry(.046, 7, 6); h.scale(.75, 1.25, .55); mesh(h, sk, 0, -.27, 0, f);
    const hand = J['hand' + n] = G(); hand.position.y = -.29; f.add(hand);
    const l = J['leg' + n] = G(); l.position.set(s * .085, -.04, 0); hips.add(l);
    mesh(new T.CapsuleGeometry(.074, .26, 3, 8), pa, 0, -.18, 0, l);
    const k = J['shin' + n] = G(); k.position.y = -.39; l.add(k);
    mesh(cyl(.07, .062, .17), pa, 0, -.06, 0, k); mesh(new T.CapsuleGeometry(.042, .22, 3, 8), sk, 0, -.2, 0, k);
    const ft = J['foot' + n] = G(); ft.position.y = -.375; k.add(ft); mesh(box(.075, .05, .2), sk, 0, 0, .05, ft);
  }
  g.J = J;
  // p: {armL:[x,y,z], ..., y: altura do quadril}
  g.pose = p => {
    for (const k in J) { const r = p[k] || [0, 0, 0]; J[k].rotation.set(...r); }
    J.hips.position.y = p.y ?? .84;
  };
  return g;
}
export const POSE = {
  stand: { armL: [0, 0, .12], armR: [0, 0, -.12], foreL: [-.15, 0, 0], foreR: [-.15, 0, 0] },
  sit: { y: .12, torso: [.18, 0, 0], legL: [-1.95, .3, .12], legR: [-1.95, -.3, -.12], shinL: [1.75, 0, 0], shinR: [1.75, 0, 0], armL: [-1.0, 0, .12], armR: [-1.0, 0, -.12], foreL: [-.35, 0, -.3], foreR: [-.35, 0, .3] },
  kneel: { y: .47, torso: [.25, 0, 0], legL: [-.1, .2, .1], legR: [-.1, -.2, -.1], shinL: [1.6, 0, 0], shinR: [1.6, 0, 0], footL: [1.3, 0, 0], footR: [1.3, 0, 0], armL: [-.9, 0, .05], armR: [-.9, 0, -.05], foreL: [-.7, 0, -.2], foreR: [-.7, 0, .2] },
};
export const mixPose = (a, b, t) => { const o = { y: (a.y ?? .84) * (1 - t) + (b.y ?? .84) * t }; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (k !== 'y') { const p = a[k] || [0, 0, 0], q = b[k] || [0, 0, 0]; o[k] = p.map((v, i) => v + (q[i] - v) * t); } return o; };
// ---------- balsa 2,4 m ----------
export function raft() {
  const g = G(), r = rng(7), W = [0xb98a55, 0xa97b49, 0xc79a63, 0x9a6d40];
  for (let i = 0; i < 9; i++) mesh(box(.245, .07, 2.4 + r() * .05), M(W[i % 4]), -1.08 + i * .27, .25, 0, g).rotation.y = (r() - .5) * .01;
  for (const z of [-.95, 0, .95]) mesh(box(2.4, .1, .12), M(0x7d5732), 0, .17, z, g);
  for (const x of [-.75, .75]) for (const z of [-.62, .62]) { const d = mesh(cyl(.24, .24, .95, 12), M(0xb5482f, { metalness: .2, roughness: .6 }), x, -.02, z, g); d.rotation.x = Math.PI / 2; for (const q of [-.3, .3]) mesh(new T.TorusGeometry(.243, .014, 4, 14), M(0x7e2f20), x, -.02, z + q, g); }
  const rp = M(0xe0c48e), P = [];
  for (const [x, z] of [[-1.12, -1.12], [1.12, -1.12], [1.12, 1.12], [-1.12, 1.12]]) { mesh(cyl(.035, .042, .62, 7), M(0x7d5732), x, .56, z, g); P.push(V(x, .78, z)); }
  g.ropes = P.map((p, i) => rope(p, P[(i + 1) % 4], .16, .013, rp, g));
  const nk = g.knots = G(); g.add(nk); for (let i = 0; i < 12; i++) { const u = (i + 1) / 13, s = 4 * u * (1 - u) * .08; mesh(new T.IcosahedronGeometry(.032, 0), rp, -1.12 + 2.24 * u, .78 - s, 1.12, nk); }
  return g;
}
export function supplies() {
  const g = G(), o = {}; const add = (n, f) => { const k = G(); f(k); g.add(k); o[n] = k; };
  add('biscoito', k => { for (let i = 0; i < 3; i++) { mesh(cyl(.11, .11, .16, 14), M(0xd9b13f, { metalness: .3, roughness: .5 }), (i - 1) * .13, i == 1 ? .25 : .08, 0, k); mesh(cyl(.112, .112, .06, 14), M(0xf3e6c8), (i - 1) * .13, i == 1 ? .25 : .08, 0, k); } });
  add('chocolate', k => { for (let i = 0; i < 2; i++) { mesh(box(.3, .035, .16), M(0x4e2a18), 0, .02 + i * .045, 0, k).rotation.y = i * .3; } mesh(box(.15, .04, .165), M(0xc6452c), 0, .066, 0, k).rotation.y = .3; });
  add('açúcar', k => { const b = mesh(new T.DodecahedronGeometry(.13, 1), M(0xefe6d2), 0, .11, 0, k); b.scale.y = .95; mesh(cyl(.035, .06, .08, 7), M(0xefe6d2), 0, .25, 0, k); mesh(new T.TorusGeometry(.045, .013, 5, 9), M(0xb5482f), 0, .225, 0, k).rotation.x = 1.57; });
  add('água', k => { mesh(cyl(.17, .17, .42, 14), M(0x3f7fa6, { metalness: .3, roughness: .45 }), 0, .21, 0, k); mesh(cyl(.05, .05, .07, 8), M(0xd8d2c4), .06, .45, 0, k); for (const y of [.1, .32]) mesh(new T.TorusGeometry(.172, .01, 4, 16), M(0x2b5b7a), 0, y, 0, k).rotation.x = 1.57; });
  add('lanterna', k => { const l = G(); l.rotation.z = 1.45; l.position.y = .06; k.add(l); mesh(cyl(.035, .035, .22, 10), M(0x3a4048, { metalness: .5, roughness: .4 }), 0, 0, 0, l); mesh(cyl(.06, .037, .07, 10), M(0xc9c4b8, { metalness: .5, roughness: .4 }), 0, .14, 0, l); mesh(cyl(.052, .052, .01, 10), M(0xffe9a0, { emissive: 0xffcc55, emissiveIntensity: .9 }), 0, .18, 0, l); });
  g.items = o; return g;
}
// ---------- navio mercante ----------
export function ship() {
  const g = G(), L = 64, B = 9;
  const hull = (y0, y1, w0, w1, col, over = 0) => {
    const n = 18, pos = [], f = (u, w) => { const e = Math.abs(u * 2 - 1); return w / 2 * (1 - Math.pow(e, u > .5 ? 3.4 : 6)) + .05; };
    const pt = (i, top, s) => { const u = i / n, y = top ? y1 : y0; const sh = top ? Math.pow(Math.abs(u * 2 - 1), 3) * over : 0; return [(u - .5) * L * (top ? 1 : .95), y + sh, s * f(u, top ? w1 : w0)]; };
    for (let i = 0; i < n; i++) for (const s of [1, -1]) { const a = pt(i, 0, s), b = pt(i + 1, 0, s), c = pt(i + 1, 1, s), d = pt(i, 1, s); pos.push(...(s > 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c]).flat()); }
    for (let i = 0; i < n; i++) { const a = pt(i, 1, 1), b = pt(i + 1, 1, 1), c = pt(i + 1, 1, -1), d = pt(i, 1, -1); pos.push(...[a, b, c, a, c, d].flat()); }
    const k = new T.BufferGeometry(); k.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); k.computeVertexNormals(); return mesh(k, M(col, { side: 2 }), 0, 0, 0, g);
  };
  hull(-4, -.2, B * .75, B, 0x7a2d22); hull(-.2, 3.6, B, B * 1.04, 0x2f3a38, 2); hull(3.6, 3.9, B * 1.04, B * 1.05, 0xc7a24c, 2);
  const cr = M(0xe6d8b8), br = M(0x8a6237), dk = M(0x4b3b2c);
  mesh(box(14, 3, 7.6), cr, 0, 5.4, 0, g); mesh(box(11, 2.6, 6.6), cr, 0, 8.2, 0, g); mesh(box(5, 2.4, 6.4), br, 3, 10.7, 0, g); mesh(box(5.6, .25, 7.6), dk, 3, 12, 0, g);
  const wm = g.winMat = M(0xffd98a, { emissive: 0xffb84d, emissiveIntensity: 1.2 });
  for (const s of [1, -1]) { for (let i = 0; i < 7; i++) mesh(box(.8, .8, .1), wm, -5.4 + i * 1.8, 5.6, s * 3.82, g); for (let i = 0; i < 5; i++) mesh(box(.8, .8, .1), wm, -4 + i * 2, 8.4, s * 3.32, g); for (let i = 0; i < 3; i++) mesh(box(1, .9, .1), wm, 1.5 + i * 1.5, 11, s * 3.22, g); }
  mesh(cyl(1.35, 1.5, 7, 14), M(0x23272a), -3, 12.6, 0, g); mesh(cyl(1.42, 1.44, 1.3, 14), M(0xc6452c), -3, 14, 0, g);
  for (const x of [-19, 18]) { mesh(cyl(.22, .34, 15, 8), br, x, 11, 0, g); for (const s of [-1, 1]) { const b = mesh(cyl(.12, .16, 10, 6), br, x + s * 3.6, 9.2, 0, g); b.rotation.z = -s * .85; } }
  for (const x of [-25, -14, 12.5, 23]) mesh(box(5, 1.1, 5), dk, x, 4.7, 0, g);
  return g;
}
export function submarine() {
  const g = G(), m = M(0x4b5358, { roughness: .6 }), d = M(0x30373b);
  const h = new T.CapsuleGeometry(2.4, 40, 6, 14); h.rotateZ(Math.PI / 2); h.scale(1, 1, .9); mesh(h, m, 0, 0, 0, g);
  mesh(box(38, .8, 2), d, 0, 2.3, 0, g); mesh(box(7, 3.2, 1.9), m, 2, 4.1, 0, g); mesh(cyl(.13, .13, 5, 6), d, 3, 7.6, 0, g); mesh(cyl(.11, .11, 4, 6), d, 1.8, 7, 0, g); mesh(box(.5, .35, .4), d, 3.15, 10.1, 0, g);
  mesh(box(4, .3, 8), d, -19, 0, 0, g); mesh(box(3, .3, 7), d, 18, 0, 0, g); mesh(box(3, 5, .3), d, -21, 0, 0, g);
  return g;
}
export function torpedo() { const g = G(); const h = new T.CapsuleGeometry(.35, 5, 5, 10); h.rotateZ(Math.PI / 2); mesh(h, M(0xa9a08c, { metalness: .4, roughness: .4 }), 0, 0, 0, g); mesh(box(.7, 1.5, .06), M(0x55514a), -2.8, 0, 0, g); mesh(box(.7, .06, 1.5), M(0x55514a), -2.8, 0, 0, g); return g; }
export function fish(c = 0x9fb4bd, L = .4) { const g = G(); const b = new T.SphereGeometry(.5, 9, 6); b.scale(L, L * .42, L * .2); mesh(b, M(c, { metalness: .3, roughness: .4 }), 0, 0, 0, g); const t = g.tail = G(); t.position.x = -L * .46; g.add(t); const c1 = new T.ConeGeometry(L * .2, L * .28, 4); c1.scale(1, 1, .15); mesh(c1, M(c), -L * .1, 0, 0, t).rotation.z = -Math.PI / 2; mesh(new T.SphereGeometry(L * .03, 5, 4), M(0x111111), L * .34, L * .05, L * .07, g); return g; }
export function shark() {
  const g = G(), m = M(0x5d6b78, { roughness: .6 }); const b = new T.SphereGeometry(1, 14, 9); const p = b.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), k = x < 0 ? 1 - .55 * x * x : 1 - .15 * x; p.setXYZ(i, x * 1.35, p.getY(i) * .3 * k, p.getZ(i) * .27 * k); } b.computeVertexNormals(); mesh(b, m, 0, 0, 0, g);
  const fin = (w, h, x, y, z, rx, rz, par = g) => { const s = new T.Shape(); s.moveTo(w / 2, 0); s.lineTo(-w * .55, h); s.lineTo(-w / 2, 0); const k = mesh(new T.ExtrudeGeometry(s, { depth: .04, bevelEnabled: false }), m, x, y, z, par); k.rotation.set(rx, 0, rz); return k; };
  fin(.5, .48, .1, .24, -.02, 0, 0); fin(.45, .65, .45, -.05, .2, 1.9, 0); fin(.45, .65, .45, -.05, -.2, -1.9, 0);
  const t = g.tail = G(); t.position.x = -1.25; g.add(t); fin(.3, .65, 0, 0, -.02, 0, .45, t); const lo = fin(.28, .45, 0, 0, -.02, 0, 0, t); lo.scale.y = -1; return g;
}
export function bird() { const g = G(), w = M(0xf4efe4), d = M(0x40444a); const b = new T.SphereGeometry(.12, 8, 6); b.scale(1.7, .85, .85); mesh(b, w, 0, 0, 0, g); mesh(new T.SphereGeometry(.065, 8, 6), w, .2, .1, 0, g); const bk = mesh(new T.ConeGeometry(.022, .11, 5), M(0xe08a2c), .295, .09, 0, g); bk.rotation.z = -1.7; for (const s of [1, -1]) { const a = g[s > 0 ? 'wl' : 'wr'] = G(); a.position.set(0, .05, s * .06); g.add(a); mesh(box(.17, .018, .34), w, 0, 0, s * .17, a); mesh(box(.12, .016, .24), d, -.03, 0, s * .45, a); mesh(cyl(.008, .008, .12, 4), M(0xe08a2c), 0, -.14, s * .04, g); mesh(new T.SphereGeometry(.01, 5, 4), M(0x111111), .235, .115, s * .05, g); } return g; }
// ---------- barco de pesca a vela ----------
export function boat() {
  const g = G(), n = 14, pos = []; const f = u => 1.0 * Math.pow(Math.sin(Math.PI * Math.min(1, u * .86 + .12)), .6);
  const pt = (i, t, s) => { const u = i / n; return [(u - .5) * 6.4 * (t ? 1 : .86), t ? .75 + Math.pow(Math.abs(u * 2 - 1), 2.4) * .5 : -.25, s * f(u) * (t ? 1 : .55)]; };
  for (let i = 0; i < n; i++) { for (const s of [1, -1]) pos.push(...[pt(i, 0, s), pt(i + 1, 0, s), pt(i + 1, 1, s), pt(i, 0, s), pt(i + 1, 1, s), pt(i, 1, s)].flat()); pos.push(...[pt(i, 0, 1), pt(i + 1, 0, 1), pt(i + 1, 0, -1), pt(i, 0, 1), pt(i + 1, 0, -1), pt(i, 0, -1)].flat()); }
  const k = new T.BufferGeometry(); k.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); k.computeVertexNormals(); mesh(k, M(0x1f8a78, { side: 2 }), 0, 0, 0, g);
  for (const s of [1, -1]) for (let i = 0; i < n; i++) rope(V(...pt(i, 1, s)), V(...pt(i + 1, 1, s)), 0, .05, M(0xf2c14e), g);
  for (const x of [-1.6, 0, 1.5]) mesh(box(.4, .06, 1.7), M(0xa97b49), x, .5, 0, g);
  mesh(cyl(.05, .08, 5.6, 7), M(0x8a6237), .7, 3.1, 0, g);
  const s = new T.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(-1.6, 1.8, 0, 4.4); s.lineTo(0, 0); const sh = new T.Shape(); sh.moveTo(.0, 0); sh.lineTo(-3.4, .35); sh.quadraticCurveTo(-1.9, 2.6, .05, 4.5); sh.lineTo(0, 0);
  g.sail = mesh(new T.ShapeGeometry(sh, 8), M(0xe8743b, { side: 2 }), .66, 1.2, 0, g); g.sail.rotation.y = .3;
  return g;
}
export function palm(seed = 1) { const g = G(), r = rng(seed * 99 + 5), H = 5 + r() * 3; let x = 0; for (let i = 0; i < 7; i++) { const s = mesh(cyl(.13, .18, H / 7 + .05, 7), M(0x8a6a48), x, H / 14 + i * H / 7, 0, g); x += .06 * i * (r() + .3); s.rotation.z = -.05 * i * .5; } for (let i = 0; i < 9; i++) { const a = G(); a.position.set(x, H, 0); a.rotation.y = i * .7 + r() * .3; g.add(a); for (let j = 0; j < 4; j++) { const l = mesh(box(.75, .04, .5 - j * .1), M(j % 2 ? 0x3f8f4e : 0x357c43), .35 + j * .6, .25 + .25 * j - .19 * j * j, 0, a); l.rotation.z = .35 - j * .38; } } return g; }
