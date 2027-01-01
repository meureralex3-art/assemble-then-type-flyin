// Texturas procedurais: ruído, mapas de normal, folhagem, fachadas e placas.
const C = h => new THREE.Color(h);
function noiseField(size, cell, octaves, seed, gain = .5) {
  const out = new Float32Array(size * size); let amp = 1, tot = 0;
  for (let o = 0; o < octaves; o++) {
    const n = Math.min(size, cell << o), r = rng(seed + o * 131), g = Float32Array.from({ length: n * n }, r), q = n / size;
    for (let y = 0; y < size; y++) { const Y = y * q, y0 = Y | 0, fy = Y - y0, v = fy * fy * (3 - 2 * fy), a = y0 * n, b = (y0 + 1) % n * n;
      for (let x = 0; x < size; x++) { const X = x * q, x0 = X | 0, fx = X - x0, u = fx * fx * (3 - 2 * fx), x1 = (x0 + 1) % n; out[y * size + x] += amp * lerp(lerp(g[a + x0], g[a + x1], u), lerp(g[b + x0], g[b + x1], u), v); } }
    tot += amp; amp *= gain;
  }
  for (let i = 0; i < out.length; i++) out[i] /= tot;
  return out;
}
function texOf(source, size, o = {}) {
  const t = source instanceof Uint8Array ? new THREE.DataTexture(source, size, size) : new THREE.CanvasTexture(source);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8;
  if (o.srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (o.rep) t.repeat.set(o.rep, o.rep);
  t.needsUpdate = true; return t;
}
function normalTex(h, size, k, rep) {
  const d = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const l = h[y * size + (x + size - 1) % size], r = h[y * size + (x + 1) % size], u = h[(y + size - 1) % size * size + x], v = h[(y + 1) % size * size + x];
    const nx = (l - r) * k, ny = (u - v) * k, m = Math.hypot(nx, ny, 1), i = (y * size + x) * 4;
    d[i] = (nx / m * .5 + .5) * 255; d[i + 1] = (ny / m * .5 + .5) * 255; d[i + 2] = (1 / m * .5 + .5) * 255; d[i + 3] = 255;
  }
  return texOf(d, size, { rep });
}
function grayTex(fs, size, rep) { // até 4 campos, um por canal
  const d = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) for (let c = 0; c < 4; c++) d[i * 4 + c] = (fs[c] || fs[0])[i] * 255;
  return texOf(d, size, { rep });
}
const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); f(g, w, h); return c; };
const heights = c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, o = new Float32Array(c.width * c.height); for (let i = 0; i < o.length; i++) o[i] = d[i * 4] / 255; return o; };

const TEX = (() => {
  const n1 = noiseField(256, 4, 6, 11), n2 = noiseField(256, 3, 4, 57), fine = noiseField(256, 64, 2, 91, .8), r = rng(5);
  const spread = f => { let a = 1, b = 0; for (const v of f) { a = Math.min(a, v); b = Math.max(b, v); } return f.map(v => (v - a) / (b - a)); };
  const N1 = spread(n1), N2 = spread(n2), F = spread(fine);
  const ground = F.map((v, i) => v * .6 + N1[i] * .9);
  const T = { noise: grayTex([N1, N2, F], 256), asphaltN: normalTex(F, 256, .8), groundN: normalTex(ground, 256, 2.2, .22), waterN: normalTex(N1, 256, 7) };
  T.ground = grayTex([F.map((v, i) => .62 + .38 * (v * .5 + N1[i] * .5))], 256, .22); T.rough = grayTex([N1.map(v => .55 + .45 * v)], 256);

  // tufo de folhas
  T.leaf = texOf(canvas(128, 128, g => {
    for (let i = 0; i < 64; i++) { const a = r() * 7, d = Math.sqrt(r()) * 44, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, v = 165 + r() * 90 | 0; g.save(); g.translate(x, y); g.rotate(a + (r() - .5) * 1.4); g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.ellipse(6, 0, 13, 5.5, 0, 0, 7); g.fill(); g.restore(); }
    g.fillStyle = '#eee'; g.beginPath(); g.arc(64, 64, 9, 0, 7); g.fill(); // ponto cheio usado pelos troncos
  }), 0, { srgb: 1 });
  // folha de palmeira: nervura na horizontal
  T.frond = texOf(canvas(256, 64, g => {
    for (let x = 4; x < 250; x += 5) { const l = 30 * Math.sin(Math.PI * Math.min(1, .12 + x / 285)) ** .7, v = 170 + r() * 70 | 0; g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 3.4; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x, 32); g.quadraticCurveTo(x + 8, 32 + s * l * .5, x + 16, 32 + s * l); g.stroke(); } }
    g.fillStyle = '#ddd'; g.fillRect(0, 30, 252, 4);
  }), 0, { srgb: 1 });
  T.grass = texOf(canvas(128, 64, g => { for (let i = 0; i < 46; i++) { const x = 6 + r() * 116, h = 24 + r() * 38, b = (r() - .5) * 22, v = 150 + r() * 100 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.moveTo(x - 2.4, 64); g.quadraticCurveTo(x, 64 - h * .6, x + b, 64 - h); g.quadraticCurveTo(x + 2, 64 - h * .5, x + 2.4, 64); g.fill(); } }), 0, { srgb: 1 });
  // fachada: 4x4 janelas, com cor, relevo, rugosidade e luz acesa
  const cell = f => (g, w) => { const q = w / 4; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.save(); g.translate(x * q, y * q); g.scale(q / 64, q / 64); f(g, x, y); g.restore(); } };
  const lit = [1, 0, 0, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 0, 1, 0];
  T.wall = texOf(canvas(512, 512, (g, w) => { g.fillStyle = '#eee'; g.fillRect(0, 0, w, w); for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(90,70,50,${r() * .05})`; g.fillRect(r() * w, r() * w, 4 + r() * 20, 20 + r() * 90); }
    cell(c => { c.fillStyle = '#fff'; c.fillRect(15, 11, 34, 42); c.fillStyle = '#1b2833'; c.fillRect(19, 15, 26, 34); c.fillStyle = '#e8e4da'; c.fillRect(31, 15, 2, 34); c.fillRect(19, 30, 26, 2); c.fillStyle = '#cfc8ba'; c.fillRect(12, 53, 40, 4); c.fillStyle = '#d8d2c6'; c.fillRect(0, 61, 64, 3); })(g, w); }), 0, { srgb: 1 });
  T.wallN = normalTex(heights(canvas(256, 256, (g, w) => { g.fillStyle = '#888'; g.fillRect(0, 0, w, w); cell(c => { c.fillStyle = '#ccc'; c.fillRect(15, 11, 34, 42); c.fillStyle = '#222'; c.fillRect(19, 15, 26, 34); c.fillStyle = '#fff'; c.fillRect(12, 53, 40, 4); c.fillRect(0, 61, 64, 3); })(g, w); })), 256, 2);
  T.wallR = texOf(canvas(256, 256, (g, w) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, w); cell(c => { c.fillStyle = '#002200'; c.fillRect(19, 15, 26, 34); })(g, w); }), 0);
  T.wallE = texOf(canvas(256, 256, (g, w) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, w); cell((c, x, y) => { if (!lit[y * 4 + x]) return; c.fillStyle = ['#ffc46b', '#ffdca0', '#ff9e4a'][(x + y) % 3]; c.fillRect(19, 15, 26, 34); c.fillStyle = '#3a2412'; c.fillRect(31, 15, 2, 34); c.fillRect(19, 30, 26, 2); })(g, w); }), 0, { srgb: 1 });
  T.tile = normalTex(heights(canvas(128, 128, g => { for (let x = 0; x < 128; x++) { const v = Math.abs(Math.sin(x / 128 * Math.PI * 8)) * 200; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, 0, 1, 128); } g.fillStyle = 'rgba(0,0,0,.5)'; for (let y = 0; y < 128; y += 32) g.fillRect(0, y, 128, 4); })), 128, 3);

  // torres: 16x16 janelas, com um sorteio de luzes; milho
  const t16 = (f) => canvas(512, 512, (g, w) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) f(g, x * 32, y * 32, x, y); }), lum = Array.from({ length: 256 }, () => r());
  T.tower = texOf(t16((g, x, y) => { g.fillStyle = '#d6d3da'; g.fillRect(x, y, 32, 32); g.fillStyle = '#26303f'; g.fillRect(x + 4, y + 6, 24, 20); g.fillStyle = '#a5a2ad'; g.fillRect(x, y + 29, 32, 3); }), 0, { srgb: 1 });
  T.towerE = texOf(t16((g, x, y, i, j) => { g.fillStyle = '#000'; g.fillRect(x, y, 32, 32); const v = lum[j * 16 + i]; if (v > .42) return; g.globalAlpha = .35 + v * 1.5; g.fillStyle = v < .2 ? '#ffc274' : v < .33 ? '#ffe3b0' : '#a9ccff'; g.fillRect(x + 4, y + 6, 24, 20); g.globalAlpha = 1; g.fillStyle = '#000'; g.fillRect(x + 15, y + 6, 2, 20); }), 0, { srgb: 1 });
  T.towerN = normalTex(heights(canvas(256, 256, (g, w) => { g.fillStyle = '#aaa'; g.fillRect(0, 0, w, w); for (let y = 0; y < 256; y += 16) for (let x = 0; x < 256; x += 16) { g.fillStyle = '#222'; g.fillRect(x + 2, y + 3, 12, 10); g.fillStyle = '#fff'; g.fillRect(x, y + 14, 16, 2); } })), 256, 2);
  T.towerR = texOf(canvas(256, 256, (g, w) => { g.fillStyle = '#ffe000'; g.fillRect(0, 0, w, w); for (let y = 0; y < 256; y += 16) for (let x = 0; x < 256; x += 16) { g.fillStyle = '#ff2090'; g.fillRect(x + 2, y + 3, 12, 10); } }), 0); // G rugosidade, B metal: vidro liso, concreto áspero
  T.corn = texOf(canvas(128, 192, g => { for (let i = 0; i < 9; i++) { const x = 10 + i * 13.5, v = 160 + r() * 80 | 0; g.strokeStyle = g.fillStyle = `rgb(${v},${v},${v})`; g.lineWidth = 3.5; g.beginPath(); g.moveTo(x, 192); g.lineTo(x + 2, 20 + r() * 20); g.stroke(); for (let y = 44; y < 180; y += 21) { const s = (y / 21 | 0) % 2 ? 1 : -1; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + s * 12, y - 20, x + s * 22, y + 6); g.quadraticCurveTo(x + s * 11, y - 8, x, y + 7); g.fill(); } } }), 0, { srgb: 1 });

  const FONT = '"Barlow Condensed","Arial Narrow",sans-serif', redraw = [];
  const sign = (w, h, f) => { const c = canvas(w, h, f), t = texOf(c, 0, { srgb: 1 }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; redraw.push(() => { f(c.getContext('2d'), w, h); t.needsUpdate = true; }); return t; };
  const ad = (bg, fg, a, b) => sign(512, 256, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.arc(430, 70, 120, 0, 7); g.fill(); g.fillStyle = fg; g.textBaseline = 'middle'; g.font = `italic 800 112px ${FONT}`; g.fillText(a, 32, 104, 448); g.font = `700 48px ${FONT}`; g.fillText(b, 34, 196, 440); });
  T.ads = [ad('#0f8b8d', '#fff6e4', 'Caju Gelado', 'logo depois da curva'), ad('#ff5a3c', '#fff6e4', 'Pastel do Zeca', 'aberto até tarde'), ad('#ffd23e', '#12324a', 'Rádio Maré', 'a trilha da estrada')];
  const neon = (txt, c) => sign(128, 384, (g, w, h) => { g.fillStyle = '#0a0810'; g.fillRect(0, 0, w, h); g.strokeStyle = c; g.lineWidth = 6; g.strokeRect(9, 9, w - 18, h - 18); g.fillStyle = c; g.textAlign = 'center'; g.textBaseline = 'middle'; const q = (h - 44) / txt.length; g.font = `800 ${Math.min(84, q * 1.02)}px ${FONT}`; [...txt].forEach((l, i) => g.fillText(l, w / 2, 24 + q * (i + .54))); });
  T.neon = [neon('HOTEL', '#ff4fa3'), neon('PASTEL', '#ffb52e'), neon('KARAOKÊ', '#39d0ff'), neon('CINEMA', '#ff5340'), neon('SUCOS', '#5dff8f'), neon('24 H', '#b98cff')];
  T.gate = sign(1024, 128, (g, w, h) => { g.fillStyle = '#0d2a40'; g.fillRect(0, 0, w, h); for (let i = 0; i < 64; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#fff' : '#111'; g.fillRect(i * 16, 102 + j * 13, 16, 13); } g.fillStyle = '#ffd23e'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `italic 800 98px ${FONT}`; g.fillText('ROTA DO SOL', w / 2, 54, 900); });
  T.ramp = sign(256, 512, (g, w, h) => { g.fillStyle = '#23252e'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd23e'; for (let y = 20; y < h; y += 124) { g.beginPath(); for (const [a, b] of [[20, 90], [128, 10], [236, 90], [236, 50 + 90], [128, 60], [20, 140]]) g.lineTo(a, y + b - 20); g.fill(); } });
  T.chev = sign(256, 128, (g, w, h) => { g.fillStyle = '#16131f'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd23e'; for (const x of [22, 96, 170]) { g.beginPath(); for (const [a, b] of [[0, 14], [28, 14], [62, 64], [28, 114], [0, 114], [34, 64]]) g.lineTo(x + a, b); g.fill(); } });
  document.fonts?.load(`italic 800 20px "Barlow Condensed"`).then(() => redraw.forEach(f => f()), () => {});
  return T;
})();
