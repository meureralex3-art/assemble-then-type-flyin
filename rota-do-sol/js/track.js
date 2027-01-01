// O circuito: um traçado 3D fechado, gerado por harmônicas, com zonas, curvas e obstáculos.
// A física usa "unidades" ao longo da pista (200 por segmento) e x em meias larguras de pista.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function rng(seed) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }

const SEG = 200, NSEG = 3000, LAP = NSEG * SEG, HALF = 7, LEN = 4200, U = LAP / LEN; // U: unidades por metro
const TAU = Math.PI * 2, A0 = Math.PI - .42;
const segs = [], cans = [];
const TX = new Float32Array(NSEG), TY = new Float32Array(NSEG), TZ = new Float32Array(NSEG), TH = new Float32Array(NSEG);
let scaleR = 1;

const wrapA = a => a - TAU * Math.round(a / TAU);
// raio do traçado em cada ângulo (o circuito gira em sentido horário; o mar fica a oeste, do lado de fora)
function radius(a) {
  const u = (((a - A0) / TAU) % 1 + 1) % 1, w = smooth(.2, .32, u) * (1 - smooth(.86, .97, u));
  return scaleR * (600 + 62 * Math.cos(2 * a + .9) + 34 * Math.cos(3 * a + 2) + 9 * Math.sin(7 * a) + w * (24 * Math.sin(9 * a + .6) + 13 * Math.sin(14 * a + 1)));
}
{
  const M = 12000;
  for (let pass = 0; pass < 3; pass++) {
    const xs = [], zs = [], len = [0];
    for (let i = 0; i <= M; i++) { const a = A0 + i / M * TAU, r = radius(a); xs.push(Math.cos(a) * r); zs.push(Math.sin(a) * r); if (i) len.push(len[i - 1] + Math.hypot(xs[i] - xs[i - 1], zs[i] - zs[i - 1])); }
    if (pass < 2) { scaleR *= LEN / len[M]; continue; }
    for (let i = 0, j = 0; i < NSEG; i++) {
      const d = i / NSEG * len[M]; while (len[j + 1] < d) j++;
      const f = (d - len[j]) / (len[j + 1] - len[j]), u = i / NSEG;
      TX[i] = lerp(xs[j], xs[j + 1], f); TZ[i] = lerp(zs[j], zs[j + 1], f);
      TY[i] = 4 + 46 * smooth(.25, .42, u) * (1 - smooth(.44, .62, u)) + 7 * smooth(.56, .68, u) * (1 - smooth(.8, .92, u)) + Math.sin(u * TAU * 11) * 1.6 * smooth(.02, .1, u) * (1 - smooth(.9, .98, u));
    }
  }
  const at = i => (i % NSEG + NSEG) % NSEG;
  for (let i = 0; i < NSEG; i++) TH[i] = Math.atan2(TX[at(i + 1)] - TX[at(i - 1)], TZ[at(i + 1)] - TZ[at(i - 1)]);
  for (let i = 0; i < NSEG; i++) {
    const k = -wrapA(TH[at(i + 6)] - TH[at(i - 6)]) / (12 * LEN / NSEG), u = i / NSEG;
    segs.push({ i, curve: clamp(k * 480, -6, 6), zone: u < .27 || u > .87 ? 0 : u < .57 ? 1 : 2, things: [] });
  }
}
const segAt = z => segs[((Math.floor(z / SEG) % NSEG) + NSEG) % NSEG];

// Posição no mundo: d em unidades, lat em metros para a direita
function onTrack(d, lat, o = {}) {
  const s = d / SEG, f0 = Math.floor(s), f = s - f0, i = ((f0 % NSEG) + NSEG) % NSEG, j = (i + 1) % NSEG;
  const h = TH[i] + wrapA(TH[j] - TH[i]) * f;
  o.h = h; o.x = lerp(TX[i], TX[j], f) - Math.cos(h) * lat; o.z = lerp(TZ[i], TZ[j], f) + Math.sin(h) * lat; o.y = lerp(TY[i], TY[j], f); o.i = i;
  return o;
}

// Cenário com colisão: hit é a meia largura que bate (em meias pistas)
const HIT = { palm: .1, tree: .13, ipe: .13, ipeRosa: .13, rock: .2, lamp: .06, sign: .2, ad: .42, house: .7, bush: 0, sunshade: 0 };
{
  const r = rng(41), put = (i, k, x, e = 0) => segs[(i + NSEG) % NSEG].things.push({ k, x, e });
  for (let i = 14; i < NSEG - 8; i++) {
    const s = segs[i], c = s.curve;
    if (Math.abs(c) > 3 && i % 11 === 0) put(i, 'sign', c > 0 ? -1.45 : 1.45, Math.sign(c));
    if (s.zone === 0) {
      if (i % 17 === 0) put(i, 'palm', -1.7 - r() * .8);
      if (i % 12 === 0) put(i, 'sunshade', -2.6 - r() * 1.6);
      if (i % 14 === 0) put(i, r() < .7 ? 'palm' : 'ipe', 1.8 + r() * 2.6);
      if (i % 9 === 0) put(i, 'bush', 2 + r() * 4);
    } else if (s.zone === 1) {
      for (const d of [-1, 1]) {
        if (i % 6 === (d > 0 ? 0 : 3)) put(i, r() < .76 ? 'tree' : r() < .6 ? 'ipe' : 'ipeRosa', d * (1.9 + r() * 3.6));
        if (i % 9 === 0) put(i, r() < .25 ? 'rock' : 'bush', d * (1.6 + r() * 2));
      }
    } else {
      if (i % 13 === 0) { put(i, 'house', -3.1, r()); put(i + 6, 'house', 3.1, r()); }
      if (i % 24 === 12) put(i, r() < .5 ? 'ipeRosa' : 'ipe', i % 48 === 12 ? 1.7 : -1.7);
    }
    if (i % 24 === 0 && (s.zone === 2 || s.zone === 0)) put(i, 'lamp', i % 48 ? 1.35 : -1.35);
    if (i % 230 === 95) put(i, 'ad', (i / 230 | 0) % 2 ? 2.1 : -2.1, (i / 230 | 0) % 3);
    if (i % 210 === 150) for (let k = 0; k < 3; k++) cans.push({ z: (i + k * 6) * SEG, x: [-.6, 0, .6][(i / 210 | 0) % 3], t: 0 });
  }
}
const mapPts = (() => {
  const x0 = Math.min(...TX), y0 = Math.min(...TZ), w = Math.max(...TX) - x0, h = Math.max(...TZ) - y0, m = Math.max(w, h);
  return [...TX].map((x, i) => [(x - x0 + (m - w) / 2) / m, (TZ[i] - y0 + (m - h) / 2) / m]);
})();
