// Moto, caminhão, peças extras, rampas, obstáculos e moedas: mais geometria procedural.
const limb = (a, b, r, color, r2 = r) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()); return [cyl(r2, r, d.length(), 10), color, new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5), q, new THREE.Vector3(1, 1, 1))]; };
const ball = (r, color, x, y, z, sx = 1, sy = 1, sz = 1) => [new THREE.SphereGeometry(r, 18, 12), color, M4(x, y, z, 0, 0, 0, sx, sy, sz)], two = f => [-1, 1].flatMap(f);
// perfil lateral (z, y) com largura w e cantos chanfrados
const slab = (pts, w, bev = .05) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(s, { depth: w - bev * 2, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 3 }); g.rotateY(-Math.PI / 2); g.translate(w / 2 - bev, 0, 0); return g; };
const EMPTY = () => merge([[box(.001, .001, .001)]]);
const STD_WHEEL = (() => { const Q = M4(0, 0, 0, 0, 0, Math.PI / 2), S = '#d5d5dc'; return {
  tire: merge([[new THREE.LatheGeometry([[.2, -.13], [.3, -.14], [.34, -.12], [.35, -.07], [.35, .07], [.34, .12], [.3, .14], [.2, .13]].map(p => new THREE.Vector2(...p)), 28), '#0d0d10', Q], [cyl(.245, .245, .01, 20), '#17171c', Q], [cyl(.18, .18, .03, 20), '#55555e', Q]]),
  rim: merge([[cyl(.245, .245, .22, 24, true), S, Q], [cyl(.06, .06, .27, 12), S, Q], ...Array.from({ length: 10 }, (_, i) => [box(.02, .2, .042), S, M4(i % 2 ? .115 : -.115, 0, 0).premultiply(new THREE.Matrix4().makeRotationX((i >> 1) / 5 * TAU)).multiply(M4(0, .14, 0))])]),
  knob: merge(Array.from({ length: 36 }, (_, i) => [box(.1, .05, .035), '#1c1a18', new THREE.Matrix4().makeRotationX(i / 36 * TAU).multiply(M4((i % 3 - 1) * .1, .36, 0))])),
}; })();

const VEHICLES = [
  () => ({ ...CAR, wheels: WHEELS.map(([x, z]) => [x, z, .35, 1]), head: CAR.head, beams: [-.6, .6], beam: [.58, 2.15], ex: [.62, .33, -2.35], tailw: 1.7, neon: [3.2, 6],
    pipe: merge(two(s => [limb([s * .98, .24, -.95], [s * .98, .24, .85], .055, '#d5d5dc'), limb([s * .84, .3, -2.2], [s * .84, .3, -2.42], .09, '#d5d5dc'), limb([s * .4, .3, -2.2], [s * .4, .3, -2.42], .09, '#d5d5dc')])),
    turbo: merge([[box(.52, .13, .62), '#15151b', M4(0, .85, 1.25, .12)], [box(.44, .07, .03), '#ff7a2c', M4(0, .87, 1.57)], ...two(s => [limb([s * .2, 1, -1.72], [s * .2, 1, -1.2], .09, '#ff4a2c')])]) }),
  () => {
    const fair = loft(-.05, 1.02, 30, 24, (z, f) => { const t = clamp((z + .05) / 1.07, 0, 1), w = .27 * Math.sqrt(1 - t ** 3 * .93), y0 = lerp(.34, .72, t), y1 = lerp(1.02, .9, t * t); return [w * Math.sign(Math.cos(f)) * Math.abs(Math.cos(f)) ** .6, y0 + (y1 - y0) * Math.sin(f) ** .7]; }, (z, j) => { const q = Math.abs(j - .5); return q > .12 && q < .2 ? 'stripe' : 'paint'; });
    const suit = '#1b1d28', skin = '#2a2d3a';
    return {
      paint: merge([[fair.paint], ball(.25, null, 0, .98, .1, .78, .62, 1.25), [slab([[-1.02, .98], [-.98, 1.06], [-.5, .92], [-.3, .78], [-.55, .76]], .26, .04)], ball(.175, null, 0, 1.66, .2, .92, 1.02, 1.1), [box(.15, .03, .62), null, M4(0, .67, .8, -.1)]]),
      stripe: merge([[fair.stripe], [box(.1, .012, .24), null, M4(0, 1.845, .17)], [box(.264, .03, .36), null, M4(0, .93, -.72, .17)]]),
      glass: merge([[slab([[.52, .98], [.62, 1.26], [.66, 1.26], [.92, .92]], .34, .03)], ball(.15, null, 0, 1.665, .255, .93, .55, 1)]),
      dark: merge([ball(.21, '#2b2b33', 0, .5, .05, .9, 1, 1.3), limb([0, .33, -.7], [0, .52, -.15], .055, '#8a8b94'), ...two(s => [limb([s * .1, .33, .74], [s * .1, 1.02, .5], .032, '#b8a064'), limb([s * .05, 1.04, .5], [s * .34, 1.08, .4], .022, '#111'), limb([s * .15, 1, -.42], [s * .24, .74, .02], .088, suit, .075), limb([s * .24, .74, .02], [s * .2, .4, -.32], .07, skin, .06), [box(.09, .07, .26), '#0c0c10', M4(s * .2, .37, -.24)], limb([s * .2, 1.42, .02], [s * .32, 1.22, .22], .062, suit, .055), limb([s * .32, 1.22, .22], [s * .3, 1.09, .42], .052, skin, .05)]), limb([0, 1, -.42], [0, 1.46, .06], .19, suit, .17), ball(.2, suit, 0, 1.45, .04, 1.08, .62, .8), ball(.13, '#3a3d4d', 0, 1.3, -.24, .9, 1.5, .7), limb([.16, .38, -.2], [.2, .5, -.92], .05, '#77777f', .065), [box(.17, .11, .015), '#e9e6da', M4(0, .74, -1.02, -.3)]]),
      tail: merge([[box(.2, .05, .03), null, M4(0, 1, -1.045)]]), head: merge(two(s => [[box(.12, .05, .04), null, M4(s * .1, .84, .99, -.4)]])),
      wing: merge([[box(.52, .022, .17), null, M4(0, 1.2, -.95, -.12)], ...two(s => [[box(.02, .16, .1), null, M4(s * .12, 1.11, -.92)], [box(.02, .08, .18), null, M4(s * .26, 1.21, -.95)]])]),
      pipe: merge([limb([.15, .42, -.4], [.2, .6, -.98], .045, '#d5d5dc', .058), limb([-.15, .42, -.4], [-.2, .6, -.98], .045, '#d5d5dc', .058)]), turbo: merge([limb([.17, .8, -.5], [.15, .9, -.9], .045, '#ff4a2c'), limb([-.17, .8, -.5], [-.15, .9, -.9], .045, '#ff4a2c')]),
      wheels: [[0, .76, .34, .62], [0, -.7, .34, .78]], beams: [0], beam: [.84, 1], ex: [.2, .5, -1.05], tailw: .2, neon: [1.9, 3.4],
    };
  },
  () => {
    const cab = [[1.25, .62], [1.25, 2.75], [2.55, 2.75], [2.98, 1.72], [3.06, .62]], X = '#15161c', Y = '#8f929b';
    return {
      paint: merge([[slab(cab, 2.36, .07)], [box(2.44, 2.6, 4.5), null, M4(0, 2.22, -1.32)], ...two(s => [[box(.14, .36, .22), null, M4(s * 1.38, 1.95, 2.66)]])]),
      stripe: merge([...two(s => [[box(.02, .3, 4.46), null, M4(s * 1.228, 2.1, -1.32)], [box(.02, .12, 4.46), null, M4(s * 1.228, 1.78, -1.32)], [box(.02, .2, 1.4), null, M4(s * 1.19, 1.3, 2.05)]]), [box(2.3, .3, .02), null, M4(0, 2.95, -3.58)]]),
      glass: merge([[slab([[2.56, 2.55], [2.62, 2.6], [3.02, 1.74], [2.9, 1.74]], 2.06, .03)], ...two(s => [[slab([[1.6, 1.8], [1.6, 2.5], [2.42, 2.5], [2.68, 1.8]], .04, .01), null, M4(s * 1.19, 0, 0)]])]),
      dark: merge([[box(1, .3, 6.2), X, M4(0, .72, -.3)], [box(2.3, .34, .3), X, M4(0, .5, 3)], [box(1.5, .42, .05), X, M4(0, 1.18, 3.06)], ...[0, 1, 2].map(i => [box(1.4, .04, .07), Y, M4(0, 1.05 + i * .13, 3.08)]), [box(2.3, .16, .14), X, M4(0, .62, -3.55)], [box(.03, 2.3, .03), Y, M4(0, 2.2, -3.59)], ...two(s => [[box(.05, 2.3, .05), Y, M4(s * .42, 2.2, -3.6)], [box(.3, .05, .05), Y, M4(s * .35, 1.7, -3.62)], [cyl(.27, .27, 1.3, 16), Y, M4(s * .92, .68, .6, Math.PI / 2)], [box(.5, .42, .04), X, M4(s * .9, .62, -3.1)], [box(.62, .06, 2.3), X, M4(s * .88, 1.0, -1.9)], ...[-3.3, -2.2, -1.1, 0].map(z => [box(.04, 2.5, .05), Y, M4(s * 1.235, 2.22, z + .5)])]), [box(.5, .13, .02), '#e9e6da', M4(0, .66, -3.63)]]),
      tail: merge(two(s => [[box(.36, .13, .03), null, M4(s * .9, .62, -3.63)], [box(.2, .06, .03), null, M4(s * 1, 3.46, -3.58)]])), head: merge(two(s => [[box(.36, .17, .05), null, M4(s * .88, .86, 3.09)], [box(.16, .05, .05), null, M4(s * .5, 2.86, 2.5)]])),
      wing: merge([[slab([[1.3, 2.78], [1.3, 3.6], [1.5, 3.62], [2.5, 2.84], [2.5, 2.78]], 2, .05)]]),
      pipe: merge(two(s => [limb([s * 1.08, .8, 1.06], [s * 1.08, 3.7, 1.06], .09, '#d5d5dc'), limb([s * 1.08, 3.7, 1.06], [s * 1.08, 3.95, .96], .09, '#d5d5dc')])), turbo: merge(two(s => [limb([s * .9, 1.02, 1.02], [s * .9, 2, 1.02], .16, '#ff4a2c'), ball(.16, '#ff4a2c', s * .9, 2, 1.02)])),
      wheels: [[-1, 2.15, .48, 1], [1, 2.15, .48, 1], [-.95, -1.4, .48, 1.5], [.95, -1.4, .48, 1.5], [-.95, -2.5, .48, 1.5], [.95, -2.5, .48, 1.5]], beams: [-.88, .88], beam: [.86, 3.15], ex: [.7, .5, -3.7], tailw: 1.8, neon: [3.8, 8.6],
    };
  },
];

// ---------- pista: rampas, moedas e obstáculos ----------
const RAMP = { len: 9, h: 1.5, w: 2.1 };
const rampGeo = () => { const a = [[0, 0], [RAMP.len, RAMP.h], [RAMP.len, 0]], g = slab(a, RAMP.w * 2, .02), t = new THREE.PlaneGeometry(RAMP.w * 2 - .3, Math.hypot(RAMP.len, RAMP.h) - .4); t.rotateX(-Math.PI / 2); return { body: merge([[g, '#3b3f4a'], ...two(s => [[slab([[0, 0], [0, .12], [RAMP.len, RAMP.h + .12], [RAMP.len, RAMP.h]], .12, .01), '#ff5a3c', M4(s * (RAMP.w - .05), 0, 0)]])]), top: (() => { t.rotateY(Math.PI); t.rotateX(-Math.atan2(RAMP.h, RAMP.len)); t.translate(0, RAMP.h / 2 + .05, RAMP.len / 2); return t; })() }; };
const coinGeo = () => merge([[cyl(.48, .48, .1, 28), '#ffc21f', M4(0, 0, 0, Math.PI / 2)], ...two(s => [[new THREE.TorusGeometry(.42, .045, 6, 28), '#fff0a0', M4(0, 0, s * .05)], [box(.1, .42, .02), '#b97a08', M4(0, 0, s * .06)]])]);
// w: meia largura (em meias pistas); slow: quanto da velocidade sobra; fly: sai voando; slick: escorrega
const OBST = {
  cone: { w: .05, slow: .9, fly: 1, geo: () => merge([[box(.52, .05, .52), '#e5480f', M4(0, .03, 0)], [cyl(.05, .2, .8, 16), '#ff5a14', M4(0, .44, 0)], [cyl(.102, .142, .2, 16), '#ffffff', M4(0, .5, 0)]]) },
  barrier: { w: .2, slow: .62, fly: 1, geo: () => merge([...[.55, .98].map(y => [box(2.7, .26, .06), '#f4f1ea', M4(0, y, 0)]), ...[-1.05, -.35, .35, 1.05].flatMap(x => [.55, .98].map(y => [box(.34, .262, .066), '#ff4a1f', M4(x, y, 0)])), ...two(s => [[box(.08, 1.25, .08), '#55565f', M4(s * 1.1, .6, 0)], [box(.1, .07, .8), '#55565f', M4(s * 1.1, .04, 0)], ball(.1, '#ffb01f', s * 1.1, 1.3, 0)])]) },
  drum: { w: .07, slow: .74, fly: 1, geo: () => merge([[cyl(.34, .34, 1, 20), '#ff5a14', M4(0, .5, 0)], ...[.3, .68].map(y => [cyl(.346, .346, .16, 20), '#ffffff', M4(0, y, 0)])]) },
  tires: { w: .12, slow: .52, geo: () => merge([-.42, .42].flatMap(x => [0, 1, 2].map(i => [new THREE.TorusGeometry(.3, .13, 10, 22), i === 1 ? '#e8e4da' : '#17171b', M4(x, .14 + i * .25, 0, Math.PI / 2)]))) },
  rock: { w: .13, slow: .48, geo: () => merge([[ROCK, null, M4(0, .25, 0, 0, 0, 0, .75, .8, .75)], [ROCK, null, M4(.75, .05, .3, 0, 2, 0, .35)]]) },
  hay: { w: .14, slow: .5, fly: 1, geo: hayGeo },
  cow: { w: .15, slow: .5, turn: 1, geo: cowGeo },
  log: { w: .24, slow: .52, geo: () => merge([[cyl(.27, .31, 3.4, 14), '#6b4a30', M4(0, .28, 0, 0, 0, Math.PI / 2)], ...two(s => [[cyl(.25, .25, .02, 14), '#c79a62', M4(s * 1.71, .28, 0, 0, 0, Math.PI / 2)]])]) },
  oil: { w: .2, slick: 1, geo: () => merge([[new THREE.CircleGeometry(1.45, 30), '#07070b', M4(0, .025, 0, -Math.PI / 2, 0, 0, 1, 1.5, 1)], [new THREE.CircleGeometry(.6, 20), '#07070b', M4(1, .027, 1.5, -Math.PI / 2)]]) },
  mud: { w: .22, slick: 1, geo: () => merge([[new THREE.CircleGeometry(1.6, 30), '#3a2012', M4(0, .025, 0, -Math.PI / 2, 0, 0, 1, 1.6, 1)], [new THREE.CircleGeometry(.7, 20), '#3a2012', M4(-1.1, .027, 1.7, -Math.PI / 2)]]) },
};
// placa de aviso que flutua sobre cada obstáculo, para ser vista de longe
const warnGeo = () => { const tri = (r, d, c) => [new THREE.CylinderGeometry(r, r, d, 3), c, M4(0, 0, 0, Math.PI / 2, 0, 0).multiply(M4(0, 0, 0, 0, Math.PI, 0))]; return merge([tri(.62, .08, '#e0281a'), tri(.44, .1, '#ffd21f'), ...two(s => [[box(.09, .26, .02), '#17171b', M4(0, .09, s * .055)], [box(.09, .08, .02), '#17171b', M4(0, -.13, s * .055)]])]); };
const OBSET = { praia: ['cone', 'barrier', 'tires', 'oil'], cidade: ['barrier', 'cone', 'drum', 'oil'], montanha: ['rock', 'cone', 'rock', 'barrier', 'oil'], rural: ['hay', 'cow', 'log', 'mud'] };
const OBNUM = [7, 16, 28]; // por volta: fácil, normal, difícil
let obst = [];
function placeObst(level, seed) {
  const r = rng(seed), n = OBNUM[level], set = OBSET[track.id]; obst = [];
  const busy = (z, x) => ramps.some(q => z > q.z - 5000 && z < q.z + 15000) || [...coins, ...cans].some(c => Math.abs(c.z - z) < 1500 && Math.abs(c.x - x) < .42);
  for (let i = 0; i < n; i++) for (let tries = 0; tries < 12; tries++) {
    const z = (i + .2 + r() * .6) / n * (LAP - 16000) + 11000, k = set[r() * set.length | 0], x = [-.6, 0, .6][r() * 3 | 0] + (r() - .5) * .12; if (busy(z, x)) continue;
    const put = (dz, dx) => obst.push({ k, z: z + dz, x: x + dx, t: 0, ry: r() * 7, n: obst.length });
    if (k === 'cone') for (let j = -1; j <= 1; j++) put(j * 260, j * .12); else put(0, 0);
    if (level === 2 && k !== 'cone' && r() < .35) { const x2 = x > .3 ? 0 : x < -.3 ? 0 : r() < .5 ? .6 : -.6; if (!busy(z, x2)) obst.push({ k, z, x: x2, t: 0, ry: r() * 7 }); } // às vezes fecha duas faixas
    break;
  }
}
