// Regras, física, rivais, desenho da pista e telas.
const $ = id => document.getElementById(id);
const MAX = 11500, KMH = 285 / MAX, CAMH = 1100, PZ = 1100, VIEW = 280, LAPS = 3, PULL = .26, DT = 1 / 60;
const CARS = [
  { name: 'Arara', color: '#e8322f', top: 1, acc: 1, grip: 1 },
  { name: 'Onça', color: '#f5a800', top: 1.035, acc: .86, grip: .94 },
  { name: 'Colibri', color: '#0fa3a0', top: .975, acc: 1.2, grip: 1.1 },
];
const LEVELS = [{ name: 'Fácil', top: .88, bend: .9 }, { name: 'Normal', top: .97, bend: .98 }, { name: 'Difícil', top: 1.005, bend: 1.02 }];
const RIVALS = [['Tatu', '#8d6bd1'], ['Capivara', '#b0744a'], ['Quati', '#5b6475'], ['Sagui', '#f2f0ea'], ['Boto', '#f078a8'], ['Jabuti', '#4c9a4a'], ['Tucano', '#2b62c9']];

const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('rota-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('rota-' + k, JSON.stringify(v)); } catch {} } };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const cfg = Object.assign({ car: 0, level: 1, sound: true }, store.get('cfg', {}));
cfg.car = CARS[cfg.car] ? cfg.car : 0; cfg.level = LEVELS[cfg.level] ? cfg.level : 1;

// ---------- estado ----------
let mode = 'menu';           // menu, grid, race, done
let paused = false, count = 0, clock = 0, P, rivals = [], msgT = 0, shake = 0, parts = [], skyX = 0, doneT = 0, lastPos = 8;

function reset(next) {
  const car = CARS[cfg.car], lv = LEVELS[cfg.level];
  const slot = i => ({ d: -500 - i * 520, x: i % 2 ? .45 : -.45 });
  P = { me: true, name: 'Você', car, ...slot(7), v: 0, steer: 0, nitro: .5, boost: false, lap: 1, lapAt: 0, best: 0, slip: 0, stun: 0, dirt: false, skid: 0, end: 0 };
  rivals = RIVALS.map(([name, color], i) => ({ name, color, ...slot(i), v: 0, tx: 0, top: lv.top * (1.02 - i * .012), pace: i * 1.7, end: 0 }));
  for (const r of rivals) r.tx = r.x;
  for (const c of cans) c.t = 0;
  parts = []; clock = 0; shake = 0; skyX = 0; doneT = 0; lastPos = 8;
  mode = next; count = 3.6;
  if (next === 'menu') { P.d = 24000; P.v = MAX * .6; rivals.forEach((r, i) => { r.d = P.d + 1500 + i * 1500; r.v = MAX * .6; }); }
  paused = false;
  ui();
}

// ---------- entrada ----------
const keys = new Set(), touch = { tl: 0, tr: 0, tb: 0, tn: 0 };
const MAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Space: 'n', ShiftLeft: 'n', ShiftRight: 'n' };
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const racing = (mode === 'grid' || mode === 'race') && !paused;
  if (MAP[e.code] && racing) { keys.add(MAP[e.code]); e.preventDefault(); document.body.classList.remove('touch'); }
  if (e.repeat) return;
  if (e.code === 'KeyP' || e.code === 'Escape') pause(!paused);
  if (e.code === 'KeyM') sound(!cfg.sound);
});
addEventListener('keyup', e => keys.delete(MAP[e.code]));
addEventListener('blur', () => { keys.clear(); pause(true); });
document.addEventListener('visibilitychange', () => document.hidden && pause(true));
if (matchMedia('(pointer:coarse)').matches) document.body.classList.add('touch');
addEventListener('touchstart', () => document.body.classList.add('touch'), { passive: true });
for (const id in touch) {
  const b = $(id), set = v => e => { e.preventDefault(); touch[id] = v; b.classList.toggle('hit', !!v); if (v) try { b.setPointerCapture(e.pointerId); } catch {} };
  b.addEventListener('pointerdown', set(1));
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, set(0));
  b.addEventListener('contextmenu', e => e.preventDefault());
}
function input() {
  const g = [...(navigator.getGamepads?.() || [])].find(Boolean), b = i => g?.buttons[i]?.pressed, ax = g?.axes[0] || 0;
  const mob = document.body.classList.contains('touch'), brake = keys.has('d') || touch.tb || b(6) || b(1);
  let s = (keys.has('r') || touch.tr || b(15) ? 1 : 0) - (keys.has('l') || touch.tl || b(14) ? 1 : 0);
  if (!s && Math.abs(ax) > .15) s = ax;
  return { s, brake, gas: !brake && (keys.has('u') || mob || b(7) || b(0)), nitro: keys.has('n') || touch.tn || b(2) || b(5) };
}
// Piloto automático do menu e depois da chegada
function auto(c) {
  const s = segAt(c.d + 1200), want = clamp(s.curve * -.06, -.5, .5);
  return { s: clamp(s.curve * PULL * (c.v / MAX) ** 2 / c.car.grip + (want - c.x) * 1.5, -1, 1), gas: c.v < MAX * .72, brake: false, nitro: false };
}

// ---------- simulação ----------
const gapOf = (a, b) => a.d - b.d;
function step() {
  if (mode === 'grid') {
    const before = Math.ceil(count); count -= DT;
    const now = Math.ceil(count);
    if (now !== before && now >= 1 && now <= 3) { say(now, 1, true); Sound.tone(440, .18); }
    if (count <= 0) { mode = 'race'; say('Vai!', .9, true); Sound.tone(880, .5); if (input().gas) P.v = MAX * .12; }
  } else {
    if (mode === 'race') clock += DT;
    drivePlayer(mode === 'race' ? input() : auto(P));
    for (const r of rivals) driveRival(r);
    if (mode !== 'menu') collide();
  }
  for (const c of cans) c.t = Math.max(0, c.t - DT);
  parts = parts.filter(p => (p.t -= DT) > 0);
  for (const p of parts) { p.x += p.vx * DT; p.y += p.vy * DT; p.vy += p.g * DT; }
  shake = Math.max(0, shake - DT * 2.5);
  if (msgT > 0 && (msgT -= DT) <= 0) $('msg').textContent = '';
  if (mode === 'done' && (doneT += DT) > 2.2 && $('end').hidden) results();
}

function drivePlayer(i) {
  const s = segAt(P.d), vp = P.v / MAX, top = MAX * P.car.top;
  P.stun = Math.max(0, P.stun - DT);
  P.boost = !!(i.nitro && P.nitro > 0 && !P.stun && P.v > MAX * .1 && !i.brake);
  if (P.boost) { P.nitro = Math.max(0, P.nitro - DT / 3.4); if (Math.random() < .5) puff('fire'); }
  const lim = top * (P.boost ? 1.2 : 1 + P.slip * .05);
  if (i.brake) P.v -= MAX * .75 * DT;
  else if (P.v > lim) P.v -= MAX * .16 * DT;
  else if ((i.gas || P.boost) && !P.stun) P.v = Math.min(lim, P.v + MAX * (P.boost ? .42 : .27 * P.car.acc) * (1.12 - .9 * P.v / lim) * DT);
  else P.v -= MAX * .13 * DT;
  P.dirt = Math.abs(P.x) > 1.08;
  if (P.dirt && P.v > MAX * .34) P.v -= MAX * (P.boost ? .3 : .62) * DT;
  P.v = Math.max(0, P.v);
  P.steer += (i.s - P.steer) * Math.min(1, DT * 9);
  const turn = P.steer * P.car.grip * Math.min(1, vp * 1.8), pull = s.curve * PULL * vp * vp;
  P.x = clamp(P.x + (turn - pull) * 2 * DT, -2.6, 2.6);
  P.skid = vp > .5 && !P.dirt && Math.abs(P.steer) > .6 && Math.abs(pull) > .75 ? 1 : 0;
  if (P.dirt && P.v > MAX * .1 && Math.random() < .5) puff('dust'); else if (P.skid && Math.random() < .35) puff('smoke');
  const from = P.d; P.d += P.v * DT; skyX += s.curve * vp * DT * .035;

  // vácuo: andar colado atrás de um rival enche o nitro
  const tow = rivals.some(r => gapOf(r, P) > 300 && gapOf(r, P) < 2600 && Math.abs(r.x - P.x) < .22) && vp > .5;
  P.slip = clamp(P.slip + (tow ? 1.5 : -2) * DT, 0, 1);
  if (!P.boost) P.nitro = Math.min(1, P.nitro + (.012 + P.slip * .14) * DT);

  if (mode !== 'race') return;
  for (const c of cans) {
    const rel = (((c.z - from) % LAP) + LAP) % LAP;
    if (!c.t && rel < P.v * DT + 120 && Math.abs(c.x - P.x) < .3) { c.t = 12; P.nitro = Math.min(1, P.nitro + .22); Sound.tone(660, .16, 'triangle', .4, 1320); }
  }
  // bater no cenário
  for (let k = Math.floor(from / SEG) + 1; k <= Math.floor(P.d / SEG); k++) for (const t of segs[((k % NSEG) + NSEG) % NSEG].things) {
    const h = ART[t.k].hit;
    if (h && Math.abs(t.x - P.x) < h + .15 && P.v > MAX * .08) { Sound.crash(Math.min(1, vp + .2)); shake = 1; P.v *= .14; P.stun = .45; P.x += P.x > 0 ? -.35 : .35; for (let n = 0; n < 14; n++) puff('spark'); }
  }
  const lap = Math.floor(P.d / LAP) + 1;
  if (lap > P.lap) {
    const t = clock - P.lapAt; P.best = P.best ? Math.min(P.best, t) : t; P.lapAt = clock; P.lap = lap;
    if (lap > LAPS) { P.end = clock; mode = 'done'; say(place() === 1 ? 'Vitória!' : 'Chegada!', 2.2); Sound.tone(523, .2); setTimeout(() => Sound.tone(784, .5), 180); ui(); }
    else { say(lap === LAPS ? 'Última volta' : `Volta em ${fmt(t)}`, 2); Sound.tone(660, .25, 'triangle', .4); }
  }
}

function driveRival(r) {
  const c = Math.abs(segAt(r.d + 2600).curve), gap = gapOf(P, r);
  let want = Math.min(r.top + Math.sin(clock * .23 + r.pace) * .012, LEVELS[cfg.level].bend / Math.sqrt(PULL * Math.max(.1, c)));
  if (mode === 'menu') want = Math.min(want, .72);
  else if (mode === 'race') want *= 1 + clamp(gap / 60000, -1, 1) * .03;
  let goal = want * MAX;
  for (const o of [P, ...rivals]) {
    if (o === r) continue;
    const g = gapOf(o, r), dx = o.x - r.x;
    if (g > 0 && g < 3200 && Math.abs(dx) < .42 && o.v < goal) {
      const side = o.x > .15 ? -1 : o.x < -.15 ? 1 : r.x >= o.x ? 1 : -1;
      r.tx = clamp(o.x + side * .58, -.82, .82);
      if (g < 900 && Math.abs(dx) < .34) goal = Math.min(goal, o.v * .97);
    }
  }
  if (Math.random() < .002) r.tx = Math.random() * 1.4 - .7;
  r.v += clamp(goal - r.v, -MAX * .5 * DT, MAX * .27 * Math.max(.1, 1.15 - .9 * r.v / MAX) * DT);
  const m = clamp(r.tx - r.x, -.7 * DT, .7 * DT) * Math.min(1, r.v / 3000);
  r.turn = m / DT; r.x += m; r.d += r.v * DT;
  if (!r.end && r.d >= LAP * LAPS && mode !== 'menu') r.end = mode === 'race' ? clock : clock + doneT;
}

function collide() {
  for (const r of rivals) {
    const g = gapOf(r, P), dx = r.x - P.x;
    if (Math.abs(g) > 330 || Math.abs(dx) > .31) continue;
    if (Math.abs(dx) > .22 || Math.abs(P.v - r.v) < MAX * .03) {
      const s = dx >= 0 ? 1 : -1; P.x -= s * .035; r.x = clamp(r.x + s * .05, -1, 1); r.tx = clamp(r.x + s * .2, -.85, .85);
      if (shake < .1) { shake = .25; Sound.crash(.25); puff('spark'); puff('spark'); }
    } else if (g > 0 && P.v > r.v) { Sound.crash(.6); shake = .6; P.v = r.v * .78; r.v = Math.min(MAX, r.v * 1.06); P.d = r.d - 335; for (let n = 0; n < 8; n++) puff('spark'); }
    else if (g <= 0 && r.v > P.v) { r.v = P.v * .85; r.d = P.d - 335; P.v = Math.min(MAX, P.v * 1.03); shake = .3; Sound.crash(.3); }
  }
}
const place = () => 1 + rivals.filter(r => P.end ? r.end && r.end < P.end : r.d > P.d).length;

// Partículas em unidades do carro do jogador
function puff(k) {
  const side = Math.random() < .5 ? -1 : 1, q = Math.random, o = { k, x: side * (200 + q() * 60), y: 20, vx: side * q() * 260, vy: 200 + q() * 260, g: 0, t: .5, l: .5, r: 60 + q() * 60 };
  if (k === 'fire') Object.assign(o, { x: side * 180, y: 74, vx: (q() - .5) * 80, vy: -60 - q() * 120, t: .16, l: .16, r: 46 + q() * 26 });
  if (k === 'spark') Object.assign(o, { x: (q() - .5) * 560, y: 100 + q() * 160, vx: (q() - .5) * 1600, vy: 500 + q() * 700, g: -3200, r: 9 });
  parts.push(o);
}

// ---------- desenho ----------
const view = $('view'), G = view.getContext('2d', { alpha: false });
let W = 1, H = 1, K = 1, hor = 1;
function size() {
  const d = Math.min(devicePixelRatio || 1, 2), w = innerWidth, h = innerHeight, q = Math.min(d, 1600 / Math.max(w, h));
  W = view.width = Math.max(1, Math.round(w * q)); H = view.height = Math.max(1, Math.round(h * q));
  K = Math.min(H, W * 1.05) * .42 * PZ / CAMH; hor = H * .5;
  const m = $('map'), b = m.clientWidth || 110; m.width = m.height = b * d;
}
addEventListener('resize', size);

const ridge = (seed, bumps) => { const r = rng(seed), o = []; for (let i = 0; i < bumps; i++) o.push([i / bumps + r() * .05, .05 + r() * .07, .25 + r() * .75]); return o; };
const FAR = ridge(7, 9), NEAR = ridge(23, 13), STARS = Array.from({ length: 110 }, ((r) => () => [r(), r(), r()])(rng(99))), CLOUDS = Array.from({ length: 7 }, ((r) => () => [r(), r(), .5 + r()])(rng(5)));

function backdrop(s, t, hy) {
  const q = G.createLinearGradient(0, hy - H * .55, 0, hy); q.addColorStop(0, css(s.top)); q.addColorStop(1, css(s.low));
  G.fillStyle = q; G.fillRect(0, 0, W, hy + 2); G.fillStyle = css(s.low); G.fillRect(0, hy, W, H);
  const wrap = v => ((v % 1) + 1) % 1, U = Math.max(W, H);
  if (s.night > 0) { G.fillStyle = '#fff'; for (const [x, y, z] of STARS) { G.globalAlpha = s.night * (.3 + z * .7); const e = 1 + z * H / 500; G.fillRect(wrap(x - skyX * .3) * W, y * (hy - H * .08), e, e); } G.globalAlpha = 1; }
  // o sol desce, depois a lua sobe
  const moon = t > .6, sy = moon ? hy - H * (.06 + .5 * (t - .6)) * 1.3 : hy - H * (.3 - .62 * t), sx = W * (.66 + (wrap(.5 - skyX * .25) - .5) * 1.6), sr = Math.min(W, H) * (moon ? .05 : .085);
  if (!moon || t > .62) {
    const gl = G.createRadialGradient(sx, sy, sr * .5, sx, sy, sr * 5); gl.addColorStop(0, css(s.sun, moon ? .28 : .6)); gl.addColorStop(1, css(s.sun, 0));
    G.fillStyle = gl; G.fillRect(sx - sr * 5, sy - sr * 5, sr * 10, sr * 10); disc(G, css(s.sun), sx, sy, sr);
  }
  const cl = mix(s.low, [255, 255, 255], .45 * (1 - s.night));
  for (const [x, y, z] of CLOUDS) {
    const cx = (wrap(x - skyX * .4) * 1.5 - .25) * W, cy = hy - H * (.14 + y * .3), e = U * .05 * z;
    G.fillStyle = css(cl, .6 - s.night * .4); G.beginPath(); G.ellipse(cx, cy, e * 1.9, e * .2, 0, 0, 7); G.ellipse(cx - e * .5, cy - e * .18, e * .8, e * .26, 0, 0, 7); G.ellipse(cx + e * .4, cy - e * .26, e * .7, e * .34, 0, 0, 7); G.fill();
  }
  const range = (o, c, sp, hh, sq) => {
    G.fillStyle = c; G.beginPath();
    for (const [x, w, h] of o) { const X = (wrap(x - skyX * sp) * 1.5 - .25) * U * 1.1, ww = w * U * sq, k = h * hh * H; G.moveTo(X - ww * 1.7, hy + 2); G.bezierCurveTo(X - ww * .7, hy, X - ww * .75, hy - k, X, hy - k); G.bezierCurveTo(X + ww * .8, hy - k, X + ww * .6, hy, X + ww * 1.7, hy + 2); }
    G.fill();
  };
  range(FAR, css(mix(s.hill, s.low, .35)), .6, .17, 1.15); range(NEAR, css(mix(s.near, s.low, .25)), 1, .085, 1);
}

const quad = (c, x1, y1, w1, x2, y2, w2) => { G.fillStyle = c; G.beginPath(); G.moveTo(x1 - w1, y1); G.lineTo(x2 - w2, y2); G.lineTo(x2 + w2, y2); G.lineTo(x1 + w1, y1); G.fill(); };
const band = (c, a, y1, b, y2, d, e) => { G.fillStyle = c; G.beginPath(); G.moveTo(a, y1); G.lineTo(b, y2); G.lineTo(e, y2); G.lineTo(d, y1); G.fill(); };

function put(name, st, x, y, sc, clip, alpha = 1) {
  const a = ART[name], w = a.w * sc, h = a.h * sc, X = x - w / 2, Y = y - h;
  if (w < 1.5 || X > W || X + w < 0 || Y >= clip || alpha <= 0) return;
  const cv = sprite(name, st), cut = Math.min(h, clip - Y);
  G.globalAlpha = alpha; G.drawImage(cv, 0, 0, cv.width, cv.height * cut / h, X, Y, w, cut); G.globalAlpha = 1;
}

function render() {
  const t = mode === 'menu' ? .3 : clamp(P.d / (LAP * LAPS), 0, 1), s = skyAt(t), st = Math.round(t * 14);
  const cam = P.d - PZ, base = Math.floor(cam / SEG), f = cam / SEG - base, cy = yAt(P.d) + CAMH, cx = P.x * ROAD * .92 - (mode === 'menu' && W > H * 1.2 ? W * .24 * PZ / K : 0);
  const slope = (yAt(P.d + 4000) - yAt(P.d)) / 4000, hy = hor + clamp(slope, -.5, .5) * H * .1;
  G.setTransform(1, 0, 0, 1, 0, 0);
  backdrop(s, t, hy);
  if (!calm && (shake || P.boost || P.dirt && P.v > 2000)) { const k = H * (.018 * shake + (P.boost ? .002 : 0) + (P.dirt ? .004 : 0)); G.setTransform(1, 0, 0, 1, Math.round((Math.random() - .5) * k), Math.round((Math.random() - .5) * k)); }

  const byseg = new Map();
  for (const r of rivals) { const n = Math.floor(r.d / SEG) - base; if (n > -1 && n < VIEW) (byseg.get(n) || byseg.set(n, []).get(n)).push(r); }
  const at = s0 => mix(mix(s.sand, s.grass, s0.mix[1]), s.city, s0.mix[2]), at2 = s0 => mix(mix(s.sand2, s.grass2, s0.mix[1]), s.city2, s0.mix[2]);
  const list = []; let x = 0, dx = -segs[((base % NSEG) + NSEG) % NSEG].curve * f, maxy = H + 40, p1 = null;
  for (let n = 0; n <= VIEW; n++) {
    const q = segs[(((base + n) % NSEG) + NSEG) % NSEG], z = Math.max(60, (n - f) * SEG), sc = K / z;
    const p2 = { q, n, z, sc, off: x, X: W / 2 + (x - cx) * sc, Y: Math.round(hor - (q.y - cy) * sc), w: ROAD * sc, clip: maxy };
    x += dx; dx += q.curve;
    if (p1) {
      const a = p1, b = p2;
      if (b.Y < maxy && a.Y > b.Y) {
        const o = a.q, k = base + n - 1, fog = clamp((n / VIEW - .25) / .75, 0, 1) ** 1.6, F = c => css(mix(c, s.low, fog)), alt = (Math.floor(k / 4) & 1) === 0;
        G.fillStyle = F(alt ? at(o) : at2(o)); G.fillRect(-20, b.Y, W + 40, a.Y - b.Y);
        if (o.mix[1] + o.mix[2] < 1) { // verde à direita na praia
          const c = mix(alt ? s.grass : s.grass2, at(o), 1 - o.mix[0]);
          G.fillStyle = F(c); band(F(c), a.X + a.w * 1.5, a.Y, b.X + b.w * 1.5, b.Y, W + 20 + a.w * 2, W + 20 + b.w * 2);
        }
        if (o.sea > .02) {
          const e1 = 3.6 + (1 - o.sea) * 16 + Math.sin(k * .21 + clock * 1.4) * .12, e2 = 3.6 + (1 - b.q.sea) * 16 + Math.sin((k + 1) * .21 + clock * 1.4) * .12;
          band(F(mix(s.sea, [255, 255, 255], .6 - s.night * .35)), -20, a.Y, -20, b.Y, a.X - a.w * (e1 - .22), b.X - b.w * (e2 - .22));
          band(F(mix(s.sea, s.low, (Math.floor(k / 3) & 1) * .1)), -20, a.Y, -20, b.Y, a.X - a.w * e1, b.X - b.w * e2);
        }
        const rum = mix(alt ? [232, 74, 56] : [250, 243, 228], s.tint, s.ta), white = mix([250, 243, 228], s.tint, s.ta * .6);
        quad(F(rum), a.X, a.Y, a.w * 1.1, b.X, b.Y, b.w * 1.1);
        const line = ((k % NSEG) + NSEG) % NSEG;
        quad(F(alt ? s.road : s.road2), a.X, a.Y, a.w, b.X, b.Y, b.w);
        if (line < 3) for (let c = 0; c < 16; c++) band((c + line) % 2 ? '#15131d' : '#faf3e4', a.X + a.w * (c / 8 - 1), a.Y, b.X + b.w * (c / 8 - 1), b.Y, a.X + a.w * ((c + 1) / 8 - 1), b.X + b.w * ((c + 1) / 8 - 1));
        else if (n < 170) {
          for (const e of [-.95, .95]) quad(F(white), a.X + a.w * e, a.Y, a.w * .014, b.X + b.w * e, b.Y, b.w * .014);
          if (alt) for (const e of [-.33, .33]) quad(F(white), a.X + a.w * e, a.Y, a.w * .012, b.X + b.w * e, b.Y, b.w * .012);
        }
        maxy = b.Y;
      }
      p1.next = p2; list.push(p1);
    }
    p1 = p2;
  }
  // luz dos faróis
  if (s.night > 0) {
    const py = hor + CAMH * K / PZ, px = W / 2 + (P.x * ROAD - cx) * K / PZ, L = G.createRadialGradient(px, py - H * .1, 5, px, py - H * .1, K * .75);
    L.addColorStop(0, `rgba(255,236,170,${.34 * s.night})`); L.addColorStop(1, 'rgba(255,220,140,0)');
    G.fillStyle = L; G.beginPath(); G.moveTo(px - K * .22, py); G.lineTo(px - K * .5, hor + H * .05); G.lineTo(px + K * .5, hor + H * .05); G.lineTo(px + K * .22, py); G.fill();
  }
  const canAt = new Map(); for (const c of cans) if (!c.t && mode !== 'menu') canAt.set(c.z / SEG, c);
  let drawn = false;
  for (let i = list.length - 1; i >= 0; i--) {
    const a = list[i], b = a.next, fade = clamp((VIEW - a.n) / 50, 0, 1);
    if (!drawn && a.n * SEG <= PZ) { player(s, st, cx); drawn = true; }
    if (a.z < 240) continue;
    for (const o of a.q.things) put(o.k, st, a.X + a.w * o.x, a.Y, a.sc, a.clip, fade * clamp((a.z - 240) / 300, 0, 1));
    const c = canAt.get(a.q.i); if (c) put('can', st, a.X + a.w * c.x, a.Y - Math.abs(Math.sin(performance.now() / 300)) * 80 * a.sc, a.sc, a.clip, fade);
    for (const r of (byseg.get(a.n) || []).sort((u, v) => v.d - u.d)) {
      const u = r.d / SEG - Math.floor(r.d / SEG), z = r.d - cam, sc = K / z;
      if (z < 400) continue;
      const X = W / 2 + (a.off + (b.off - a.off) * u - cx + r.x * ROAD) * sc, Y = hor - (a.q.y + (b.q.y - a.q.y) * u - cy) * sc;
      const lean = clamp(Math.round((r.turn || 0) * 2 + a.q.curve / 4 - (r.x - P.x) * .7), -2, 2);
      put(carArt(r.color, lean), st, X, Y, sc, a.clip, fade * (z < PZ ? clamp((z - 500) / 500, 0, 1) : 1));
    }
  }
  if (P.boost && !calm) {
    G.strokeStyle = 'rgba(255,255,255,.35)'; G.lineWidth = Math.max(1, H / 400); G.beginPath();
    for (let i = 0; i < 26; i++) { const a = Math.random() * 7, r = H * (.45 + Math.random() * .3), l = H * .2, c = Math.cos(a) * (W / H) * .8, v = Math.sin(a); G.moveTo(W / 2 + c * r, hor + v * r); G.lineTo(W / 2 + c * (r + l), hor + v * (r + l)); }
    G.stroke();
  }
}

function player(s, st, cx) {
  const sc = K / PZ, X = W / 2 + (P.x * ROAD - cx) * sc, Y = hor + CAMH * sc, bob = calm ? 0 : Math.sin(P.d / 190) * 4 * sc * Math.min(1, P.v / 3000);
  const lean = clamp(Math.round(P.steer * 2), -2, 2), dot = (p, c) => disc(G, c, X + p.x * sc, Y - p.y * sc, p.r * sc);
  const art = carArt(P.car.color, lean);
  G.save(); G.translate(X, Y); G.rotate(P.steer * .025 + (P.stun ? Math.sin(P.stun * 30) * .05 : 0)); put(art, st, 0, bob, sc, H); G.restore();
  if (mode === 'race' && input().brake || mode === 'grid') for (const e of [-184, 184]) disc(G, 'rgba(255,70,60,.55)', X + e * sc, Y - 160 * sc, 46 * sc, 24 * sc);
  for (const p of parts) {
    const a = p.t / p.l;
    if (p.k === 'fire') { dot(p, `rgba(255,140,40,${a * .8})`); dot({ ...p, r: p.r * .5 }, `rgba(255,245,190,${a})`); }
    else if (p.k === 'spark') dot(p, `rgba(255,225,120,${a})`);
    else dot({ ...p, r: p.r * (2.2 - a) }, css(mix(p.k === 'dust' ? s.sand2 : [235, 230, 235], s.tint, s.ta), a * .22));
  }
}

// ---------- telas ----------
const fmt = t => `${Math.floor(t / 60)}:${(Math.floor(t * 10) / 10 % 60).toFixed(1).padStart(4, '0')}`;
function say(t, dur, big = false) { const m = $('msg'); m.textContent = t; m.className = big ? 'big' : ''; msgT = dur; }
function hud() {
  const set = (id, v) => { const e = $(id); if (e.textContent !== v) e.textContent = v; };
  const p = place(); set('p', String(p));
  if (mode === 'race' && p < lastPos && clock > 4) Sound.tone(520, .12, 'triangle', .25, 780);
  lastPos = p;
  set('lap', `Volta ${Math.min(P.lap, LAPS)} de ${LAPS}`); set('time', fmt(clock)); set('kmh', String(Math.round(P.v * KMH)));
  $('fill').style.transform = `scaleX(${P.nitro})`; $('fill').style.background = P.boost || P.slip > .5 ? '#ff5a3c' : '#ffd23e';
  const m = $('map'), g = m.getContext('2d'), S = m.width, pad = S * .08, xy = d => { const q = mapPts[segAt(d).i]; return [pad + q[0] * (S - pad * 2), pad + q[1] * (S - pad * 2)]; };
  g.clearRect(0, 0, S, S); g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i < NSEG; i += 12) g.lineTo(...xy(i * SEG)); g.closePath();
  g.strokeStyle = '#0b2233cc'; g.lineWidth = S * .075; g.stroke(); g.strokeStyle = '#fff6e4'; g.lineWidth = S * .03; g.stroke();
  for (const r of rivals) disc(g, r.color, ...xy(r.d), S * .032);
  disc(g, '#fff', ...xy(P.d), S * .062); disc(g, '#ff5a3c', ...xy(P.d), S * .045);
}
function ui() {
  const racing = mode === 'grid' || mode === 'race';
  $('menu').hidden = mode !== 'menu'; $('hud').hidden = mode === 'menu'; $('pz').hidden = !racing; $('pause').hidden = !paused; $('end').hidden = true;
  document.body.classList.toggle('racing', racing && !paused);
  if (mode === 'menu') { const r = store.get('rec-' + cfg.level, 0); $('rec').textContent = r ? `Seu recorde no ${LEVELS[cfg.level].name}: ${fmt(r)}.` : ''; }
  size();
}
function pause(on) { if (mode !== 'grid' && mode !== 'race' || on === paused) return; paused = on; keys.clear(); ui(); if (on) $('resume').focus(); }
function sound(on) { cfg.sound = on; store.set('cfg', cfg); $('snd').classList.toggle('off', !on); $('snd').setAttribute('aria-pressed', on); Sound.set(on); }
function results() {
  const now = clock + doneT, all = [P, ...rivals].map(c => ({ c, t: c.end || now + (LAP * LAPS - c.d) / (MAX * (c.top || 1) * .93) })).sort((a, b) => a.t - b.t);
  const pos = all.findIndex(a => a.c.me) + 1, k = 'rec-' + cfg.level, old = store.get(k, 0), rec = !old || P.end < old;
  if (rec) store.set(k, P.end);
  $('eh').textContent = pos === 1 ? 'Você venceu!' : `${pos}º lugar`;
  $('ep').textContent = `Melhor volta: ${fmt(P.best)}. ` + (rec ? 'Novo recorde de corrida!' : `Recorde: ${fmt(old)}.`);
  $('el').replaceChildren(...all.map(({ c, t }, i) => { const li = document.createElement('li'); if (c.me) li.className = 'me'; for (const x of [`${i + 1}º`, c.name, fmt(t)]) li.append(Object.assign(document.createElement('span'), { textContent: x })); return li; }));
  $('end').hidden = false; $('again').focus();
}
function radio(box, items, key, html) {
  box.innerHTML = items.map((c, i) => `<button role="radio" id="${key}${i}">${html(c)}</button>`).join('');
  const bs = [...box.children], sel = (i, save) => { cfg[key] = i; bs.forEach((b, j) => { b.setAttribute('aria-checked', i === j); b.tabIndex = i === j ? 0 : -1; }); if (save) { store.set('cfg', cfg); P.car = CARS[cfg.car]; ui(); } };
  bs.forEach((b, i) => { b.onclick = () => sel(i, true); b.onkeydown = e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); const j = (i + d + bs.length) % bs.length; sel(j, true); bs[j].focus(); } }; });
  sel(cfg[key]);
}
const stat = (n, v) => `<i>${n}<u style="transform:scaleX(${v})"></u></i>`;
radio($('pick'), CARS, 'car', c => `<canvas width="320" height="190"></canvas><strong>${c.name}</strong>${stat('Velocidade', (c.top - .9) * 7)}${stat('Arranque', (c.acc - .5) * 1.35)}${stat('Curva', (c.grip - .7) * 2.4)}`);
document.querySelectorAll('#pick canvas').forEach((c, i) => drawCar(c.getContext('2d'), CARS[i].color, 0));
radio($('lvl'), LEVELS, 'level', c => c.name);

const go = () => { Sound.start(); document.activeElement?.blur(); reset('grid'); };
$('start').onclick = go; $('again').onclick = go;
$('back').onclick = $('quit').onclick = () => reset('menu');
$('resume').onclick = () => { Sound.start(); pause(false); document.activeElement?.blur(); };
$('pz').onclick = () => pause(true);
$('snd').onclick = () => { sound(!cfg.sound); $('snd').blur(); };

reset('menu'); sound(cfg.sound);
let last = performance.now(), acc = 0;
function frame(now) {
  acc += Math.min(.1, (now - last) / 1000); last = now;
  if (paused || mode === 'menu' && calm) acc = 0;
  while (acc >= DT) { step(); acc -= DT; }
  render();
  if (mode !== 'menu') hud();
  const live = !paused && mode !== 'menu';
  Sound.drive(live, P.v / MAX, P.skid, P.dirt && P.v > 1500 ? 1 : 0, P.boost ? 1 : 0); Sound.music(live && mode !== 'grid');
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
