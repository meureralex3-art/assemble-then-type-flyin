// Cores da hora do dia e todos os desenhos (carros, cenário), feitos em canvas.

const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function rng(seed) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }

// Tarde, pôr do sol, noite
const SKIES = [
  { at: 0,   top: '#2f9fd0', low: '#ffe9bd', sea: '#1fa3a8', sand: '#f2d596', sand2: '#eaca86', grass: '#7cb342', grass2: '#72a83a', city: '#c9b79c', city2: '#bfac90', road: '#6b6a72', road2: '#66656d', hill: '#7fb0a4', near: '#3f8a62', tint: '#ffdf9e', ta: .04, sun: '#fff7d6' },
  { at: .42, top: '#5a3f86', low: '#ff9a5c', sea: '#c8607a', sand: '#e3a06c', sand2: '#d99463', grass: '#8a7a3c', grass2: '#807036', city: '#b58470', city2: '#aa7a67', road: '#5d4c5e', road2: '#584759', hill: '#a8567a', near: '#63385f', tint: '#b8415a', ta: .26, sun: '#ffe27a' },
  { at: .8,  top: '#071330', low: '#2d4a78', sea: '#1b3a63', sand: '#4d5570', sand2: '#485069', grass: '#1f4148', grass2: '#1c3c43', city: '#3a4260', city2: '#363e5a', road: '#2c3148', road2: '#292e44', hill: '#1e3359', near: '#122444', tint: '#0c1a40', ta: .56, sun: '#f4f1dc' },
];
for (const s of SKIES) for (const k in s) if (typeof s[k] === 'string') s[k] = hex(s[k]);

function skyAt(t) {
  let i = 0;
  while (i < SKIES.length - 2 && t > SKIES[i + 1].at) i++;
  const a = SKIES[i], b = SKIES[i + 1], u = clamp((t - a.at) / (b.at - a.at), 0, 1), o = {};
  for (const k in a) o[k] = typeof a[k] === 'number' ? a[k] + (b[k] - a[k]) * u : mix(a[k], b[k], u);
  o.night = clamp((t - .5) / .25, 0, 1);
  return o;
}

const poly = (g, c, ...p) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); };
const rr = (g, c, x, y, w, h, r) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const disc = (g, c, x, y, rx, ry = rx) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
const grad = (g, y0, y1, a, b) => { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, a); q.addColorStop(1, b); return q; };

// Carro visto de trás, caixa 320x190. lean de -2 a 2 desloca a cabine para dar a sensação de curva.
function drawCar(g, color, lean) {
  const c = hex(color), W = [255, 255, 255], K = [20, 10, 40];
  const lit = css(mix(c, W, .35)), dark = css(mix(c, K, .45)), mid = css(mix(c, K, .18));
  const u = lean * 11, m = lean * 4;
  disc(g, 'rgba(8,10,30,.42)', 160, 176, 156, 12);
  rr(g, '#17151f', 20, 112, 56, 68, 12); rr(g, '#17151f', 244, 112, 56, 68, 12);
  rr(g, '#2c2937', 26, 116, 12, 58, 6); rr(g, '#2c2937', 250, 116, 12, 58, 6);
  // cabine
  g.fillStyle = mid; g.beginPath(); g.moveTo(66 + m, 84); g.bezierCurveTo(84 + u, 40, 98 + u, 20, 122 + u, 17); g.lineTo(198 + u, 17); g.bezierCurveTo(222 + u, 20, 236 + u, 40, 254 + m, 84); g.fill();
  g.fillStyle = lit; g.beginPath(); g.moveTo(112 + u, 22); g.quadraticCurveTo(160 + u, 11, 208 + u, 22); g.lineTo(202 + u, 27); g.lineTo(118 + u, 27); g.fill();
  g.fillStyle = grad(g, 26, 78, '#27405e', '#0d1626'); g.beginPath(); g.moveTo(114 + u, 30); g.lineTo(206 + u, 30); g.quadraticCurveTo(222 + u, 48, 232 + m, 78); g.lineTo(88 + m, 78); g.quadraticCurveTo(98 + u, 48, 114 + u, 30); g.fill();
  poly(g, 'rgba(190,225,255,.28)', 124 + u, 30, 150 + u, 30, 124 + m, 78, 96 + m, 78);
  // carroceria
  g.fillStyle = grad(g, 72, 150, css(mix(c, W, .18)), mid); g.beginPath();
  g.moveTo(12, 118); g.bezierCurveTo(12, 88, 36, 76, 70 + m, 75); g.lineTo(250 + m, 75); g.bezierCurveTo(284, 76, 308, 88, 308, 118); g.lineTo(302, 148); g.lineTo(18, 148); g.closePath(); g.fill();
  g.fillStyle = lit; g.beginPath(); g.moveTo(26, 92); g.bezierCurveTo(40, 80, 60, 77, 80 + m, 77); g.lineTo(240 + m, 77); g.bezierCurveTo(262, 77, 280, 80, 294, 92); g.bezierCurveTo(270, 83, 250, 82, 160, 82); g.bezierCurveTo(70, 82, 50, 83, 26, 92); g.fill();
  // faixas
  poly(g, 'rgba(255,255,255,.88)', 138 + u, 17, 152 + u, 16, 150 + m, 30, 136 + m * 2, 30);
  poly(g, 'rgba(255,255,255,.88)', 134 + m, 76, 150 + m, 76, 150, 98, 133, 98);
  poly(g, 'rgba(255,255,255,.88)', 170 + m, 76, 186 + m, 76, 187, 98, 170, 98);
  // aerofólio
  poly(g, dark, 70 + m, 62, 80 + m, 62, 84, 80, 72, 80); poly(g, dark, 240 + m, 62, 250 + m, 62, 248, 80, 236, 80);
  rr(g, dark, 34 + m, 54, 252, 13, 5); rr(g, lit, 34 + m, 53, 252, 5, 3);
  // painel traseiro
  rr(g, '#1a1524', 30, 98, 260, 24, 11);
  for (const x of [38, 72, 214, 248]) { rr(g, '#a3132a', x, 102, 30, 16, 7); rr(g, '#ff5a55', x + 4, 104, 16, 6, 3); }
  rr(g, '#f3efe2', 132, 102, 56, 17, 3); rr(g, '#2b4c9b', 132, 102, 56, 5, 2); rr(g, '#3a3a44', 142, 110, 36, 5, 1);
  // difusor
  poly(g, '#211c2d', 34, 138, 286, 138, 270, 164, 50, 164);
  for (let x = 96; x < 230; x += 21) poly(g, '#3a3348', x, 142, x + 4, 142, x + 4, 162, x, 162);
  for (const x of [70, 250]) { disc(g, '#b9b4c4', x, 153, 11, 9); disc(g, '#0c0a12', x, 153, 7, 6); }
}
function carLights(g, n) {
  for (const x of [68, 252]) {
    const q = g.createRadialGradient(x, 110, 2, x, 110, 46);
    q.addColorStop(0, `rgba(255,90,70,${.95 * n})`); q.addColorStop(.35, `rgba(255,40,50,${.5 * n})`); q.addColorStop(1, 'rgba(255,30,50,0)');
    g.fillStyle = q; g.fillRect(x - 50, 62, 100, 96);
  }
}

// Cenário: w e h em unidades do mundo; px é a caixa de desenho; hit é a meia largura que bate (em meia pista).
function palm(g, s) {
  g.lineCap = 'round';
  g.strokeStyle = '#7a5638'; g.lineWidth = 15; g.beginPath(); g.moveTo(110, 396); g.quadraticCurveTo(104, 240, 134, 112); g.stroke();
  g.strokeStyle = '#a97d50'; g.lineWidth = 5; g.beginPath(); g.moveTo(106, 394); g.quadraticCurveTo(100, 240, 130, 114); g.stroke();
  const leaf = (a, l, c) => { const x = 134 + Math.cos(a) * l, y = 108 + Math.sin(a) * l * .75 + 34, mx = 134 + Math.cos(a) * l * .55, my = 92 + Math.sin(a) * l * .75 - 26;
    g.fillStyle = c; g.beginPath(); g.moveTo(134, 104); g.quadraticCurveTo(mx, my - 12, x, y); g.quadraticCurveTo(mx, my + 20, 134, 114); g.fill(); };
  [[.5, 100], [2.6, 104], [1.1, 80], [2, 84]].forEach(([a, l]) => leaf(a, l, '#2c6b3c'));
  [[-.3, 112], [3.4, 114], [-.9, 96], [4, 98], [-1.5, 84]].forEach(([a, l]) => leaf(a, l, s ? '#4f9a46' : '#5faa44'));
  for (const [x, y] of [[126, 116], [142, 118], [134, 124]]) disc(g, '#8a5a2c', x, y, 8);
}
function tree(g, top, hi, low) {
  poly(g, '#5b4032', 134, 290, 142, 190, 160, 190, 168, 290); poly(g, '#7c5b45', 134, 290, 142, 190, 149, 190, 145, 290);
  for (const [x, y, r] of [[92, 160, 62], [204, 164, 60], [150, 176, 64]]) disc(g, low, x, y, r, r * .8);
  for (const [x, y, r] of [[82, 130, 60], [206, 128, 58], [144, 86, 74], [150, 142, 66]]) disc(g, top, x, y, r, r * .82);
  for (const [x, y, r] of [[66, 108, 30], [122, 52, 40], [186, 100, 28], [122, 122, 26]]) disc(g, hi, x, y, r, r * .7);
}
function house(g, wall, shade, trim, roof, n) {
  rr(g, wall, 20, 84, 300, 216, 0); poly(g, shade, 236, 84, 320, 84, 320, 300, 236, 300);
  poly(g, roof, 4, 88, 40, 34, 300, 34, 336, 88); poly(g, 'rgba(255,255,255,.2)', 4, 88, 40, 34, 52, 34, 20, 88);
  rr(g, trim, 14, 84, 312, 10, 0);
  for (const x of [44, 118, 254]) for (const y of [112, 210]) {
    if (x === 118 && y === 210) { rr(g, trim, x - 6, y - 8, 62, 98, 4); rr(g, '#3d4f66', x, y, 50, 90, 2); continue; }
    rr(g, trim, x - 6, y - 6, 54, 66, 3); rr(g, n > .3 ? '#ffd873' : '#3b6a80', x, y, 42, 54, 2); rr(g, trim, x + 19, y, 4, 54, 0);
  }
}
function board(g, bg, fg, t1, t2) {
  rr(g, '#4b4453', 60, 150, 14, 130, 0); rr(g, '#4b4453', 326, 150, 14, 130, 0);
  rr(g, '#2b2633', 0, 0, 400, 164, 6); rr(g, bg, 8, 8, 384, 148, 3);
  disc(g, 'rgba(255,255,255,.22)', 340, 46, 74);
  g.fillStyle = bg; g.fillRect(392, 8, 0, 0);
  g.fillStyle = fg; g.textBaseline = 'middle'; g.font = 'italic 800 74px "Barlow Condensed","Arial Narrow",sans-serif'; g.fillText(t1, 28, 62, 340);
  g.font = '700 32px "Barlow Condensed","Arial Narrow",sans-serif'; g.fillText(t2, 30, 122, 340);
}
function chevron(g, d) {
  rr(g, '#4b4453', 52, 100, 10, 70, 0); rr(g, '#4b4453', 138, 100, 10, 70, 0);
  rr(g, '#1d1a26', 0, 0, 200, 110, 8);
  for (const x of [24, 82, 140]) d > 0 ? poly(g, '#ffd23e', x - 4, 14, x + 18, 14, x + 44, 55, x + 18, 96, x - 4, 96, x + 20, 55) : poly(g, '#ffd23e', x + 40, 14, x + 18, 14, x - 8, 55, x + 18, 96, x + 40, 96, x + 16, 55);
}

const ART = {
  palm: { w: 1500, h: 2200, px: [270, 400], hit: .1, draw: g => palm(g, 0) },
  tree: { w: 1900, h: 1900, px: [290, 290], hit: .14, draw: g => tree(g, '#3f8a48', '#63ab54', '#27633e') },
  ipe: { w: 1800, h: 1800, px: [290, 290], hit: .14, draw: g => tree(g, '#f4bb2a', '#ffdf66', '#cc8a1e') },
  ipeRosa: { w: 1800, h: 1800, px: [290, 290], hit: .14, draw: g => tree(g, '#de6ba0', '#f7a3c4', '#a8447d') },
  bush: { w: 800, h: 400, px: [200, 100], hit: 0, draw: g => { for (const [x, y, r] of [[44, 68, 40], [150, 66, 44], [98, 52, 48]]) { disc(g, '#2f7043', x, y + 8, r, r * .85); disc(g, '#4d9650', x - 4, y - 2, r * .8, r * .62); } rr(g, '#2f7043', 14, 80, 172, 20, 6); } },
  rock: { w: 900, h: 560, px: [200, 124], hit: .2, draw: g => { poly(g, '#8b8390', 4, 124, 26, 52, 84, 8, 142, 24, 190, 78, 198, 124); poly(g, '#625a6c', 84, 8, 142, 24, 190, 78, 198, 124, 110, 124, 124, 62); poly(g, '#b3abb4', 26, 52, 84, 8, 70, 50, 34, 84); } },
  sunshade: { w: 900, h: 860, px: [200, 190], hit: 0, draw: g => { disc(g, 'rgba(60,40,40,.25)', 110, 182, 76, 7); rr(g, '#f6efe0', 97, 40, 6, 144, 0); const c = ['#ff5a3c', '#fff6e4', '#ff5a3c', '#fff6e4', '#d9432a']; for (let i = 0; i < 5; i++) { g.fillStyle = c[i]; g.beginPath(); g.moveTo(100, 14); g.quadraticCurveTo(8 + i * 37, 30, 4 + i * 38.4, 82); g.lineTo(4 + (i + 1) * 38.4, 82); g.quadraticCurveTo(8 + (i + 1) * 37, 30, 100, 14); g.fill(); } rr(g, '#2aa6a8', 128, 148, 54, 8, 3); rr(g, '#eee', 132, 156, 5, 26, 0); rr(g, '#eee', 172, 156, 5, 26, 0); } },
  lamp: { w: 900, h: 2400, px: [150, 400], hit: .06, draw: g => { rr(g, '#59586a', 68, 30, 9, 370, 2); rr(g, '#8887a0', 68, 30, 3, 370, 1); g.strokeStyle = '#59586a'; g.lineWidth = 7; g.beginPath(); g.moveTo(72, 34); g.quadraticCurveTo(78, 12, 118, 14); g.stroke(); rr(g, '#3d3c4c', 104, 10, 38, 10, 4); },
    lights: (g, n) => { const q = g.createRadialGradient(123, 24, 1, 123, 24, 26); q.addColorStop(0, `rgba(255,244,200,${n})`); q.addColorStop(1, 'rgba(255,200,90,0)'); g.fillStyle = q; g.fillRect(90, 0, 60, 60); } },
  casaA: { w: 3400, h: 3000, px: [340, 300], hit: .6, draw: (g, n) => house(g, '#ff8f6b', '#d96a52', '#fff2dc', '#a4452f', n) },
  casaB: { w: 3400, h: 3000, px: [340, 300], hit: .6, draw: (g, n) => house(g, '#4fb5b5', '#348d93', '#fff2dc', '#8c4634', n) },
  casaC: { w: 3400, h: 3400, px: [340, 300], hit: .6, draw: (g, n) => house(g, '#ffd05c', '#dca340', '#ffffff', '#9a4a38', n) },
  adA: { w: 2400, h: 1700, px: [400, 280], hit: .42, draw: g => board(g, '#0f8b8d', '#fff6e4', 'Caju Gelado', 'logo depois da curva') },
  adB: { w: 2400, h: 1700, px: [400, 280], hit: .42, draw: g => board(g, '#ff5a3c', '#fff6e4', 'Pastel do Zeca', 'aberto até tarde') },
  adC: { w: 2400, h: 1700, px: [400, 280], hit: .42, draw: g => board(g, '#ffd23e', '#12324a', 'Rádio Maré', 'a trilha da estrada') },
  right: { w: 900, h: 760, px: [200, 170], hit: .18, draw: g => chevron(g, 1) },
  left: { w: 900, h: 760, px: [200, 170], hit: .18, draw: g => chevron(g, -1) },
  gate: { w: 5400, h: 2900, px: [680, 365], hit: 0, draw: g => {
    for (const x of [14, 642]) { rr(g, '#fff6e4', x, 40, 24, 325, 0); for (let y = 60; y < 360; y += 48) rr(g, '#ff5a3c', x, y, 24, 24, 0); }
    rr(g, '#12324a', 0, 20, 680, 92, 4); for (let i = 0; i < 40; i++) rr(g, (i % 2) ? '#fff' : '#15131d', i * 17, 112, 17, 10, 0), rr(g, (i % 2) ? '#15131d' : '#fff', i * 17, 122, 17, 10, 0);
    g.fillStyle = '#ffd23e'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'italic 800 78px "Barlow Condensed","Arial Narrow",sans-serif'; g.fillText('ROTA DO SOL', 340, 70, 620); } },
  can: { w: 360, h: 520, px: [90, 130], hit: 0, draw: g => { disc(g, 'rgba(8,10,30,.4)', 45, 122, 40, 7); rr(g, '#ff5a3c', 14, 30, 62, 92, 16); rr(g, '#ff9179', 20, 36, 12, 78, 6); rr(g, '#d8d3dc', 32, 10, 26, 24, 5); poly(g, '#ffd23e', 52, 46, 28, 80, 44, 80, 36, 106, 62, 70, 46, 70); },
    lights: (g, n) => { g.globalAlpha = n; poly(g, '#ffe98a', 52, 46, 28, 80, 44, 80, 36, 106, 62, 70, 46, 70); g.globalAlpha = 1; } },
};
const CARW = 640, CARH = 380;
function carArt(color, lean) {
  const k = 'car' + color + lean;
  ART[k] ||= { w: CARW, h: CARH, px: [320, 190], hit: 0, draw: g => drawCar(g, color, lean), lights: carLights };
  return k;
}

// Cada desenho é pintado uma vez por faixa de luz e guardado.
const baked = new Map();
function sprite(name, step) {
  let e = baked.get(name);
  if (e && e.step === step) return e.cv;
  const a = ART[name], t = step / 14, s = skyAt(t), cv = e?.cv || document.createElement('canvas');
  cv.width = a.px[0]; cv.height = a.px[1];
  const g = cv.getContext('2d');
  a.draw(g, s.night);
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = css(s.tint, s.ta); g.fillRect(0, 0, cv.width, cv.height);
  g.globalCompositeOperation = 'source-over';
  if (a.lights && s.night > 0) a.lights(g, s.night);
  baked.set(name, { step, cv });
  return cv;
}
document.fonts?.load('italic 800 20px "Barlow Condensed"').then(() => baked.clear(), () => {});
