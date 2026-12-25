import { T, rng, M, mesh, man, rope, fish } from './models.js';
export { T, rng, M, mesh, man, rope, fish };
const G = () => new T.Group(), box = (a, b, c) => new T.BoxGeometry(a, b, c), cyl = (a, b, h, n = 10) => new T.CylinderGeometry(a, b, h, n), PI = Math.PI;
export const SKIN = 0x7b4a30;
function hull(L, y0, y1, w0, w1, col, over, g) {
  const n = 16, pos = [], f = (u, w) => { const e = Math.abs(u * 2 - 1); return w / 2 * (1 - Math.pow(e, u > .5 ? 3 : 7)) + .05; };
  const pt = (i, top, s) => { const u = i / n; return [(u - .5) * L * (top ? 1 : .93), (top ? y1 : y0) + (top ? Math.pow(Math.max(0, u * 2 - 1), 2) * over : 0), s * f(u, top ? w1 : w0)]; };
  for (let i = 0; i < n; i++) { for (const s of [1, -1]) { const a = pt(i, 0, s), b = pt(i + 1, 0, s), c = pt(i + 1, 1, s), d = pt(i, 1, s); pos.push(...(s > 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c]).flat()); } for (const t of [0, 1]) { const a = pt(i, t, 1), b = pt(i + 1, t, 1), c = pt(i + 1, t, -1), d = pt(i, t, -1); pos.push(...[a, b, c, a, c, d].flat()); } }
  const k = new T.BufferGeometry(); k.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); k.computeVertexNormals(); return mesh(k, M(col, { side: 2 }), 0, 0, 0, g);
}
export function tug() { // rebocador próprio: casco verde-escuro, faixa mostarda
  const g = G(), L = 26; hull(L, -2.4, -.1, 5.4, 7.4, 0x8d8578, 0, g); hull(L, -.1, 1.9, 7.4, 7.9, 0x1f4a3d, 1.6, g); hull(L * 1.005, 1.9, 2.15, 7.9, 8, 0xe0a53a, 1.6, g);
  const cr = M(0xefe3c6), gr = M(0x1f4a3d), dk = M(0x39332c), mu = M(0xe0a53a); mesh(box(10, 2.3, 5.4), cr, 2.2, 3.2, 0, g); mesh(box(5, 2.3, 4.6), cr, 4, 5.5, 0, g); mesh(box(5.7, .22, 5.4), gr, 4, 6.75, 0, g);
  g.win = M(0xffe2a0, { emissive: 0xffb84d, emissiveIntensity: 1.1 }); for (const s of [1, -1]) for (let i = 0; i < 4; i++) mesh(box(.85, .95, .1), g.win, 2.3 + i * 1.15, 5.8, s * 2.3, g); for (let i = -1; i < 2; i++) mesh(box(.1, .95, 1.1), g.win, 6.5, 5.8, i * 1.4, g);
  g.ports = []; for (let i = 0; i < 12; i++) { const m = M(0x2a2620, { emissive: 0xffc35a, emissiveIntensity: 0 }), x = -1.9 + (i % 6) * 1.65, y = i < 6 ? 3.65 : 2.75; const c = mesh(cyl(.3, .3, .12, 12), m, x, y, 2.72, g); c.rotation.x = PI / 2; const r = mesh(new T.TorusGeometry(.32, .06, 5, 14), mu, x, y, 2.75, g); g.ports.push(m); }
  for (const z of [-1.5, 1.5]) { mesh(cyl(.5, .58, 3.4, 10), gr, -1.6, 5.9, z, g); mesh(cyl(.53, .54, .6, 10), mu, -1.6, 6.9, z, g); } mesh(cyl(.09, .13, 5, 6), dk, 3.2, 9.2, 0, g); mesh(box(.1, .1, 2.6), dk, 3.2, 10, 0, g);
  const wn = mesh(cyl(.75, .75, 2.2, 12), mu, -5.4, 2.9, 0, g); wn.rotation.x = PI / 2; for (const z of [-1.2, 1.2]) mesh(cyl(1, 1, .15, 12), dk, -5.4, 2.9, z, g).rotation.x = PI / 2;
  for (const s of [1, -1]) for (let i = 0; i < 7; i++) mesh(cyl(.05, .05, 1, 5), cr, -11.5 + i * 1.6, 2.6, s * 3.6, g); for (let i = 0; i < 9; i++) for (const s of [1, -1]) mesh(box(1.1, .5, .3), dk, -10 + i * 2.2, .9, s * 3.95, g);
  return g;
}
export function tanker() { const g = G(); hull(150, -6, 1, 24, 26, 0x7a3b2c, 0, g); hull(150, 1, 11, 26, 27, 0x3b4450, 4, g); mesh(box(18, 16, 22), M(0xe9e2d2), -60, 19, 0, g); mesh(box(10, 5, 24), M(0xe9e2d2), -58, 29, 0, g); mesh(cyl(2.4, 2.8, 12), M(0xc4552f), -68, 31, 0, g); for (let i = 0; i < 6; i++) mesh(box(9, 1.4, 14), M(0x59636c), -36 + i * 17, 12, 0, g); return g; }
export function diver(c = 0xe0a53a) { // traje preto, capacete, cilindros, lanterna
  const g = man({ skin: 0x1d2125, shirt: 0x24292e, pants: 0x24292e, hair: 0x24292e }), J = g.J, y = M(c, { roughness: .45 }), k = M(0x15181b);
  mesh(new T.IcosahedronGeometry(.19, 2), y, 0, .11, 0, J.head); const v = mesh(box(.23, .15, .1), M(0x8fd8e8, { roughness: .1, metalness: .3, emissive: 0x2a6675, emissiveIntensity: .7 }), 0, .12, .145, J.head); mesh(new T.TorusGeometry(.17, .03, 6, 16), k, 0, -.04, 0, J.head).rotation.x = PI / 2;
  mesh(cyl(.035, .045, .09), M(0xffffff, { emissive: 0xfff0c0, emissiveIntensity: 2 }), .16, .24, .08, J.head).rotation.x = PI / 2; g.lamp = G(); g.lamp.position.set(.16, .24, .15); J.head.add(g.lamp);
  for (const s of [-1, 1]) mesh(new T.CapsuleGeometry(.075, .36, 4, 9), y, s * .085, .27, -.19, J.torso); mesh(box(.42, .05, .3), y, 0, .1, 0, J.torso); mesh(box(.05, .42, .02), y, .1, .3, .135, J.torso); mesh(box(.05, .42, .02), y, -.1, .3, .135, J.torso);
  for (const n of ['L', 'R']) mesh(box(.17, .03, .46), y, 0, -.02, .26, J['foot' + n]); return g;
}
export const swimPose = (t, e = {}) => ({ y: 0, torso: [.05, 0, 0], head: [-1.0, 0, 0], legL: [.28 * Math.sin(t * 5), 0, .05], legR: [-.28 * Math.sin(t * 5), 0, -.05], shinL: [.25 + .2 * Math.sin(t * 5 - 1), 0, 0], shinR: [.25 - .2 * Math.sin(t * 5 - 1), 0, 0], footL: [1.2, 0, 0], footR: [1.2, 0, 0], armL: [-.5, 0, .35], armR: [-.5, 0, -.35], foreL: [-.6, 0, 0], foreR: [-.6, 0, 0], ...e });
export function hand(skin, cuff) { // mão detalhada; dedos em +x, palma em -y
  const g = G(), m = M(skin); g.f = []; const pal = new T.SphereGeometry(.5, 10, 7); pal.scale(1.0, .34, .84); mesh(pal, m, 0, 0, 0, g);
  const arm = mesh(cyl(.27, .36, 2.6, 10), cuff ? M(cuff) : m, -1.6, 0, 0, g); arm.rotation.z = PI / 2; if (cuff) mesh(cyl(.34, .34, .2, 10), M(0xe0a53a), -.52, 0, 0, g).rotation.z = PI / 2;
  for (let i = 0; i < 5; i++) { const th = i == 4, a = G(), b = G(), l = th ? .3 : [.36, .42, .4, .3][i], r = th ? .105 : .092; a.position.set(th ? -.05 : .4 - Math.abs(i - 1.4) * .05, 0, th ? .36 : -.3 + i * .2); a.rotation.y = th ? -.85 : (1.5 - i) * .07; g.add(a); const c = mesh(new T.CapsuleGeometry(r, l, 3, 8), m, l / 2, 0, 0, a); c.rotation.z = PI / 2; b.position.x = l + .03; a.add(b); const d = mesh(new T.CapsuleGeometry(r * .92, l * .85, 3, 8), m, l / 2, 0, 0, b); d.rotation.z = PI / 2; g.f.push([a, b, th]); }
  g.curl = k => g.f.forEach(([a, b, th], i) => { const q = typeof k == 'function' ? k(i) : k; a.rotation.z = -q * (th ? .5 : .95); b.rotation.z = -q * (th ? .7 : 1.25); }); return g;
}
export function room() { // sala de cabeça pra baixo; água em y=0, "chão" no alto
  const g = G(), w = M(0xb9c2a8), w2 = M(0x5d7a68), fl = M(0x7d5f45), X = 2.3, top = 1.2, bot = -1.75, Z = -2; const h = top - bot;
  mesh(box(X * 2, h, .1), w, 0, (top + bot) / 2, Z, g); mesh(box(X * 2, .9, .12), w2, 0, top - .45, Z + .02, g); mesh(box(X * 2, .06, .14), M(0xe0a53a), 0, top - .92, Z + .03, g);
  for (const s of [-1, 1]) { mesh(box(.1, h, 6), w, s * X, (top + bot) / 2, 1, g); mesh(box(.12, .9, 6), w2, s * X, top - .45, 1, g); } for (let i = 0; i < 9; i++) mesh(box(.5, .1, 6), M([0x7d5f45, 0x8a6a4d, 0x73563d][i % 3]), -2.05 + i * .51, top + .05, 1, g); mesh(box(X * 2, .1, 6), w, 0, bot, 1, g);
  const wd = M(0x9a6a3e), d = G(); d.position.set(1.25, top, -1.45); g.add(d); mesh(box(1.4, .07, .7), wd, 0, -.72, 0, d); for (const x of [-.63, .63]) mesh(box(.08, .7, .62), wd, x, -.36, 0, d); mesh(box(.5, .42, .6), M(0x7f5531), .35, -.45, 0, d); mesh(box(.12, .03, .03), M(0xe0a53a), .35, -.45, .32, d);
  const ca = mesh(box(.75, 1.0, .06), M(0x2f5f7a), -.75, .1 + .1, Z + .09, g); mesh(box(.6, .5, .03), M(0xe8d9b0), -.75, .05, Z + .13, g); const pr = mesh(new T.TorusGeometry(.3, .06, 7, 18), M(0xe0a53a), .45, -.75, Z + .09, g); mesh(new T.CircleGeometry(.28, 18), M(0x0d2233), .45, -.75, Z + .1, g);
  const lp = mesh(box(.9, .06, .25), M(0xdfe5df), 0, bot + .1, -.6, g); return g;
}
export function mattress(c = 0xd9cdb0) { const g = G(); mesh(box(1.75, .17, .8), M(c), 0, 0, 0, g); for (let i = 0; i < 4; i++) mesh(box(.12, .175, .805), M(0x6d8aa0), -.65 + i * .43, 0, 0, g); return g; }
export function bottle() { const g = G(), gl = M(0x6b3a22, { roughness: .2, transparent: true, opacity: .93 }); mesh(cyl(.1, .1, .3, 12), gl, 0, .15, 0, g); mesh(cyl(.035, .1, .15, 12), gl, 0, .375, 0, g); mesh(cyl(.035, .035, .08, 10), gl, 0, .48, 0, g); mesh(cyl(.042, .042, .035, 10), M(0xd8402f), 0, .535, 0, g); mesh(cyl(.103, .103, .13, 12), M(0xd8402f), 0, .17, 0, g); mesh(cyl(.1045, .1045, .03, 12), M(0xf6efe0), 0, .17, 0, g); return g; }
export function lifejacket() { const g = G(), o = g.mat = M(0xe8743b); for (const s of [-1, 1]) mesh(box(.24, .6, .16), o, s * .16, 0, 0, g); mesh(box(.5, .14, .18), o, 0, -.24, 0, g); mesh(new T.TorusGeometry(.15, .06, 6, 12, PI), o, 0, .28, 0, g); const w = g.mat2 = M(0xf2ead6); mesh(box(.57, .05, .19), w, 0, -.03, 0, g); return g; }
export function chamber() { const g = G(), m = M(0xe6e0d0, { roughness: .5, metalness: .15 }), t = cyl(1.25, 1.25, 4.4, 20); t.rotateZ(PI / 2); // corte frontal
  const s = new T.CylinderGeometry(1.25, 1.25, 4.4, 22, 1, true, 1.3, PI * 2 - 2.3); s.rotateZ(PI / 2); mesh(s, M(0xe6e0d0, { side: 2, roughness: .5 }), 0, 1.45, 0, g); for (const x of [-2.2, 2.2]) { const c = new T.SphereGeometry(1.25, 18, 9, 0, 2 * PI, 0, PI / 2); c.scale(1, .4, 1); c.rotateZ(x > 0 ? -PI / 2 : PI / 2); mesh(c, M(0xe6e0d0, { side: 2 }), x, 1.45, 0, g); } for (const x of [-2.15, 0, 2.15]) { const r = mesh(new T.TorusGeometry(1.27, .06, 6, 28), M(0xe0a53a), x, 1.45, 0, g); r.rotation.y = PI / 2; if (x == 0) r.visible = false; }
  mesh(box(3.6, .12, .85), M(0x2f5f7a), 0, .85, -.45, g); for (const x of [-1.5, 1.5]) mesh(box(.3, .7, 1.8), M(0x39443f), x, .2, 0, g); for (let i = 0; i < 3; i++) { const p = mesh(cyl(.05, .05, 1.2, 8), M(0xc4552f), -1.2 + i * 1.2, 3.1, -.2, g); } g.gz = G(); g.gz.position.set(1.85, 3.35, .2); g.add(g.gz); mesh(cyl(.36, .36, .1, 20), M(0xf6efe0), 0, 0, 0, g.gz).rotation.x = PI / 2; g.nd = G(); g.nd.position.z = .08; g.gz.add(g.nd); mesh(box(.04, .27, .02), M(0xc4552f), 0, .12, 0, g.nd); return g; }

export function toilet() { const g = G(), w = M(0xf4f0e4), b = M(0x2f3a3c); mesh(cyl(.13, .17, .36, 10), w, 0, .18, 0, g); const bw = mesh(cyl(.23, .15, .16, 14), w, 0, .4, .05, g); mesh(new T.TorusGeometry(.19, .035, 6, 18), b, 0, .49, .05, g).rotation.x = PI / 2; mesh(cyl(.17, .17, .01, 14), M(0x7fb8c4), 0, .47, .05, g); mesh(box(.44, .36, .17), w, 0, .66, -.2, g); mesh(box(.46, .04, .19), w, 0, .86, -.2, g); const ld = mesh(cyl(.21, .21, .03, 14), w, 0, .7, -.08, g); ld.rotation.x = PI / 2 - .12; return g; }
export function sink() { const g = G(), w = M(0xf4f0e4), m = M(0x9aa0a3, { metalness: .5, roughness: .4 }); mesh(cyl(.07, .11, .74, 9), w, 0, .37, 0, g); const b = mesh(new T.SphereGeometry(.3, 14, 8, 0, PI * 2, PI / 2, PI / 2), w, 0, .92, 0, g); b.scale.set(1, .65, .8); mesh(new T.TorusGeometry(.285, .035, 6, 20), w, 0, .92, 0, g).rotation.x = PI / 2; g.children.at(-1).scale.set(1, .8, 1); mesh(cyl(.02, .02, .16, 6), m, 0, 1.0, -.2, g); mesh(box(.03, .03, .13), m, 0, 1.07, -.14, g); return g; }
export function wc() { // banheiro dos oficiais virado: o piso (com vaso e pia) está no alto; água em y=0
  const g = G(), X = .95, top = 1.2, bot = -1.6, Z = -1, a = M(0xdde3d3), b = M(0xaebfae), h = top - bot;
  for (let i = 0; i < 6; i++) for (let j = 0; j < 9; j++) mesh(box(.31, .31, .06), (i + j) % 2 ? a : b, -.79 + i * .316, bot + .16 + j * .316, Z, g);
  mesh(box(X * 2, h, .04), M(0x7c8a80), 0, (top + bot) / 2, Z - .02, g); mesh(box(.06, h, 3), M(0xc3cdb9), -X, (top + bot) / 2, .4, g); mesh(box(X * 2, .08, 3), M(0x5f7f78), 0, top + .04, .4, g); mesh(box(X * 2, .08, 3), M(0xc3cdb9), 0, bot, .4, g);
  g.wall = mesh(box(.06, h, 3), M(0xc3cdb9), X, (top + bot) / 2, .4, g); g.doorway = G(); g.add(g.doorway); const w = M(0xc3cdb9), st = M(0x6f7f86, { metalness: .45, roughness: .45 });
  mesh(box(.06, h, .5), w, X, (top + bot) / 2, -.75, g.doorway); mesh(box(.06, .35, 3), w, X, top - .17, .4, g.doorway); mesh(box(.1, h - .35, .07), M(0xe0a53a), X, bot + (h - .35) / 2, -.5, g.doorway);
  g.door = G(); g.door.position.set(X, 0, -.46); g.doorway.add(g.door); mesh(box(.07, 2.35, .95), st, 0, bot + 1.2, .48, g.door); for (const y of [-1.0, .3]) mesh(box(.09, .08, .95), M(0x4e5b61), 0, y, .48, g.door); mesh(cyl(.02, .02, .26, 6), M(0xe0a53a), -.08, -.2, .82, g.door);
  const t = toilet(); t.position.set(-.58, top, -.62); t.rotation.z = PI; g.add(t); const s = g.sink = sink(); s.position.set(.42, top, -.42); s.rotation.z = PI; g.add(s);
  mesh(box(.45, .5, .04), M(0x8fc3cf, { roughness: .15, metalness: .4 }), .42, -.55, Z + .05, g); mesh(box(.5, .55, .03), M(0xe0a53a), .42, -.55, Z + .035, g); return g;
}
