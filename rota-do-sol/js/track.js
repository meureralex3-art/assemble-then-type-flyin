// O circuito: um traçado 3D fechado, gerado por harmônicas, com zonas, curvas e obstáculos.
// A física usa "unidades" ao longo da pista (200 por segmento) e x em meias larguras de pista.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function rng(seed) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }

const SEG = 200, HALF = 7, U = 1000 / 7; // U: unidades de física por metro
const TAU = Math.PI * 2, A0 = Math.PI - .42, MAXSEG = 6000;
let NSEG = 3000, LAP = NSEG * SEG, LEN = 4200, LAPS = 3, PULL = .26, track = null, mapPts = [];
const segs = [], cans = [], ramps = [], coins = [];
const TX = new Float32Array(MAXSEG), TY = new Float32Array(MAXSEG), TZ = new Float32Array(MAXSEG), TH = new Float32Array(MAXSEG);
const wrapA = a => a - TAU * Math.round(a / TAU);

// Traçados, todos em sentido horário (fora = esquerda).
const polar = f => Array.from({ length: 12001 }, (_, i) => { const a = A0 + i / 12000 * TAU, r = f(a, i / 12000); return [Math.cos(a) * r, Math.sin(a) * r]; });
// polígono com cantos arredondados: [x, z, raio]
function corners(ps) {
  const out = [], n = ps.length;
  for (let i = 0; i < n; i++) {
    const [x, z, r] = ps[i], a = ps[(i + n - 1) % n], b = ps[(i + 1) % n]; if (!r) { out.push([x, z]); continue; }
    const la = Math.hypot(a[0] - x, a[1] - z), lb = Math.hypot(b[0] - x, b[1] - z), ua = [(a[0] - x) / la, (a[1] - z) / la], ub = [(b[0] - x) / lb, (b[1] - z) / lb];
    const half = Math.acos(clamp(ua[0] * ub[0] + ua[1] * ub[1], -1, 1)) / 2, t = r / Math.tan(half), m = [ua[0] + ub[0], ua[1] + ub[1]], k = r / Math.sin(half) / Math.hypot(...m), cx = x + m[0] * k, cz = z + m[1] * k;
    const s0 = Math.atan2(z + ua[1] * t - cz, x + ua[0] * t - cx), d = wrapA(Math.atan2(z + ub[1] * t - cz, x + ub[0] * t - cx) - s0);
    for (let q = 0; q <= 40; q++) out.push([cx + Math.cos(s0 + d * q / 40) * r, cz + Math.sin(s0 + d * q / 40) * r]);
  }
  out.push(out[0]); return out;
}
const TRACKS = [
  { id: 'praia', name: 'Praia', text: 'Orla, serra e cidade', laps: 3, pull: .26, tod: [0, 1], lim: [-2.6, 2.6], wet: 0, fog: .00115, len: 4200,
    path: () => polar((a, u) => { const w = smooth(.2, .32, u) * (1 - smooth(.86, .97, u)); return 600 + 62 * Math.cos(2 * a + .9) + 34 * Math.cos(3 * a + 2) + 9 * Math.sin(7 * a) + w * (24 * Math.sin(9 * a + .6) + 13 * Math.sin(14 * a + 1)); }),
    y: u => 4 + 46 * smooth(.25, .42, u) * (1 - smooth(.44, .62, u)) + 7 * smooth(.56, .68, u) * (1 - smooth(.8, .92, u)) + Math.sin(u * TAU * 11) * 1.6 * smooth(.02, .1, u) * (1 - smooth(.9, .98, u)), zone: u => u < .27 || u > .87 ? 0 : u < .57 ? 1 : 2 },
  { id: 'cidade', name: 'Cidade noturna', text: 'Néon e asfalto molhado', laps: 3, pull: .26, tod: [.84, 1], lim: [-1.7, 1.7], wet: .07, fog: .0014, bend: .94, glow: '#50358a',
    path: () => corners([[-600, 40, 0], [-600, -400, 95], [-200, -400, 85], [-200, -140, 80], [150, -140, 80], [150, -450, 85], [600, -450, 120], [600, 100, 95], [300, 100, 80], [300, 450, 95], [-150, 450, 85], [-150, 210, 80], [-600, 210, 90]]),
    y: u => 7 + 2.5 * Math.sin(u * TAU * 3) * smooth(0, .1, u) * (1 - smooth(.9, 1, u)), zone: () => 2 },
  { id: 'montanha', name: 'Montanha', text: 'Subida cheia de curvas', laps: 2, pull: .26, tod: [.02, .5], lim: [-1.17, 2.1], wet: -.06, fog: .0013, bend: .9, rail: 1,
    path: () => corners([[-700, 150, 0], [-700, -260, 95], [-450, -470, 75], [-260, -120, 66], [-60, -500, 66], [130, -130, 66], [330, -520, 70], [650, -440, 85], [470, -130, 66], [780, 60, 66], [400, 190, 62], [640, 470, 75], [250, 560, 75], [170, 230, 62], [-70, 130, 62], [-90, 520, 75], [-420, 560, 75], [-400, 250, 62], [-700, 400, 75]]),
    y: u => 14 + 112 * smooth(.04, .5, u) * (1 - smooth(.56, .97, u)) + 2.5 * Math.sin(u * TAU * 9) * smooth(.02, .1, u) * (1 - smooth(.9, .98, u)), zone: () => 1 },
  { id: 'rural', name: 'Rural', text: 'Estrada de chão na roça', laps: 3, pull: .29, tod: [.12, .42], lim: [-1.5, 1.5], wet: -.12, fog: .001, dirt: 1, len: 4200,
    path: () => polar((a, u) => { const w = smooth(.03, .14, u) * (1 - smooth(.88, .97, u)); return 600 + 90 * Math.cos(2 * a + 2.4) + 50 * Math.cos(3 * a + .4) + w * (54 * Math.sin(6 * a + 1) + 26 * Math.sin(10 * a + 2)); }),
    y: u => 12 + 5 * Math.sin(u * TAU * 2) + 3 * Math.sin(u * TAU * 7) * smooth(.02, .1, u) * (1 - smooth(.9, .98, u)), zone: () => 1 },
];
const galleries = []; // trechos cobertos da montanha

function setTrack(n) {
  const T = track = TRACKS[n]; let p = T.path(); const len = [0];
  for (let i = 1; i < p.length; i++) len.push(len[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const tot = len[len.length - 1], sc = T.len ? T.len / tot : 1; NSEG = Math.round(tot * sc / 1.4 / 12) * 12; LAP = NSEG * SEG; LEN = NSEG * 1.4; LAPS = T.laps; PULL = T.pull;
  let cx = 0, cz = 0; if (T.id !== 'praia') { const X = p.map(q => q[0]), Z = p.map(q => q[1]); cx = (Math.min(...X) + Math.max(...X)) / 2; cz = (Math.min(...Z) + Math.max(...Z)) / 2; }
  for (let i = 0, j = 0; i < NSEG; i++) { const d = i / NSEG * tot; while (len[j + 1] < d) j++; const f = (d - len[j]) / (len[j + 1] - len[j] || 1); TX[i] = (lerp(p[j][0], p[j + 1][0], f) - cx) * sc; TZ[i] = (lerp(p[j][1], p[j + 1][1], f) - cz) * sc; TY[i] = T.y(i / NSEG); }
  const at = i => (i % NSEG + NSEG) % NSEG;
  for (let i = 0; i < NSEG; i++) TH[i] = Math.atan2(TX[at(i + 1)] - TX[at(i - 1)], TZ[at(i + 1)] - TZ[at(i - 1)]);
  segs.length = cans.length = galleries.length = ramps.length = coins.length = 0;
  for (let i = 0; i < NSEG; i++) { let k = 0; for (let j = -8; j <= 8; j += 4) k -= wrapA(TH[at(i + j + 6)] - TH[at(i + j - 6)]) / (12 * 1.4) / 5; segs.push({ i, curve: clamp(k * 480, -7.5, 7.5), zone: T.zone(i / NSEG), things: [] }); }
  populate(T); spread();
  const X = TX.subarray(0, NSEG), Z = TZ.subarray(0, NSEG), x0 = Math.min(...X), y0 = Math.min(...Z), w = Math.max(...X) - x0, h = Math.max(...Z) - y0, m = Math.max(w, h);
  mapPts = [...X].map((x, i) => [(x - x0 + (m - w) / 2) / m, (Z[i] - y0 + (m - h) / 2) / m]);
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
const HIT = { palm: .1, tree: .13, ipe: .13, ipeRosa: .13, pine: .12, arauc: .1, rock: .2, lamp: .06, sign: .2, ad: .42, house: .7, column: .05 };
function populate(T) {
  const r = rng(41), put = (i, k, x, e = 0) => segs[(i + NSEG) % NSEG].things.push({ k, x, e }), id = T.id;
  if (id === 'montanha') for (const u of [.2, .665]) { const a = Math.round(u * NSEG / 4) * 4; galleries.push([a, a + 88]); }
  const covered = i => galleries.some(([a, b]) => i > a - 8 && i < b + 8);
  for (let i = 14; i < NSEG - 8; i++) {
    const s = segs[i], c = s.curve;
    if (Math.abs(c) > 3 && i % 11 === 0 && !covered(i)) put(i, 'sign', c > 0 ? (T.rail ? -1.38 : -1.45) : 1.45, Math.sign(c));
    if (i % 230 === 95 && id !== 'rural' && !covered(i)) put(i, 'ad', T.rail || (i / 230 | 0) % 2 ? 2.1 : -2.1, (i / 230 | 0) % 3);
    if (i % 210 === 150) for (let k = 0; k < 3; k++) cans.push({ z: (i + k * 6) * SEG, x: [-.6, 0, .6][(i / 210 | 0) % 3], t: 0 });
    if (id === 'praia') {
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
      if (i % 24 === 0 && s.zone !== 1) put(i, 'lamp', i % 48 ? 1.35 : -1.35);
    } else if (id === 'cidade') {
      if (i % 20 === 0) put(i, 'lamp', i % 40 ? 1.3 : -1.3);
      if (i % 40 === 10) put(i, 'palm', i % 80 === 10 ? 1.75 : -1.75);
      if (i % 420 === 200 && Math.abs(c) < 1) put(i, 'bridge', 0);
    } else if (id === 'montanha') {
      if (covered(i)) continue;
      if (i % 7 === 0) put(i, r() < .6 ? 'pine' : 'arauc', 1.75 + r() * 2.4);
      if (i % 10 === 5) put(i, r() < .5 ? 'rock' : 'bush', 1.5 + r() * 1.6);
      if (i % 12 === 3) put(i, r() < .7 ? 'pine' : 'arauc', -1.8 - r() * 2.4);
    } else {
      for (const d of [-1, 1]) {
        if (i % 34 === (d > 0 ? 0 : 17)) put(i, r() < .5 ? 'tree' : r() < .7 ? 'ipe' : 'arauc', d * (2 + r() * 2.4));
        if (i % 26 === (d > 0 ? 8 : 21)) put(i, r() < .6 ? 'cow' : 'hay', d * (2.1 + r() * 3));
        if (i % 15 === (d > 0 ? 4 : 11)) put(i, 'bush', d * (1.72 + r() * 2.5));
      }
      if (i % 430 === 120) put(i, 'barn', (i / 430 | 0) % 2 ? -5 : 5);
      if (i % 430 === 300) put(i, 'mill', (i / 430 | 0) % 2 ? 3.4 : -3.4);
    }
  }
}

// Rampas nos trechos retos e fileiras de moedas; em cima de cada salto há moedas no ar
function spread() {
  const bend = (i, a, b) => { let m = 0; for (let j = a; j <= b; j += 3) m = Math.max(m, Math.abs(segs[(i + j + NSEG) % NSEG].curve)); return m; };
  for (const [lim, gap] of [[1.5, 420], [2.8, 420], [4, 500]]) for (let i = 170; i < NSEG - 190 && ramps.length < 5; i += 5) {
    if (bend(i, -14, 62) > lim || ramps.some(r => Math.abs(r.i - i) < gap) || galleries.some(([a, b]) => i > a - 110 && i < b + 20) || cans.some(c => c.z / SEG > i - 12 && c.z / SEG < i + 30) || segs.slice(i, i + 75).some(s => s.things.some(t => t.k === 'bridge'))) continue;
    if (lim > 1.5 && ramps.length >= 3) break;
    const x = ramps.length % 2 ? .42 : -.42; ramps.push({ i, z: i * SEG, x }); for (let k = 1; k <= 5; k++) { const t = k * .15; coins.push({ z: i * SEG + (9 + 66 * t) * U, x, h: 1.5 + 9 * t - 10 * t * t + .6, t: 0 }); }
  }
  for (let q = 0; q < 12; q++) {
    const i = Math.round((q + .55) / 12 * (NSEG - 120)) + 50, z = i * SEG, x = [-.6, .6, 0][q % 3]; if (ramps.some(r => z > r.z - 7000 && z < r.z + 13000)) continue;
    for (let k = 0; k < 5; k++) if (!cans.some(c => Math.abs(c.z - z - k * 1000) < 700 && Math.abs(c.x - x) < .3)) coins.push({ z: z + k * 1000, x: x + (q % 3 === 2 ? Math.sin(k * 1.2) * .45 : 0), h: 0, t: 0 });
  }
}
