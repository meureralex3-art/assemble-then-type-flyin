// Regras, física, rivais, desenho da pista e telas.
const $ = id => document.getElementById(id);
const MAX = 11500, KMH = 285 / MAX, DT = 1 / 60;
const LEVELS = [{ name: 'Fácil', top: .88, bend: .9 }, { name: 'Normal', top: .97, bend: .98 }, { name: 'Difícil', top: 1.005, bend: 1.02 }];
const RIVALS = [['Tatu', '#8d6bd1'], ['Capivara', '#b0744a'], ['Quati', '#5b6475'], ['Sagui', '#f2f0ea'], ['Boto', '#f078a8'], ['Jabuti', '#4c9a4a'], ['Tucano', '#2b62c9']];

const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('rota-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('rota-' + k, JSON.stringify(v)); } catch {} } };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const cfg = Object.assign({ kind: 0, track: 0, level: 1, sound: true, q: matchMedia('(pointer:coarse)').matches ? 1 : 2 }, store.get('cfg', {}));
cfg.kind = KINDS[cfg.kind] ? cfg.kind : 0; cfg.level = LEVELS[cfg.level] ? cfg.level : 1; cfg.q = clamp(cfg.q | 0, 0, 2); cfg.track = TRACKS[cfg.track] ? cfg.track : 0;

// ---------- estado ----------
let mode = 'menu';           // menu, grid, race, done
let paused = false, count = 0, clock = 0, P, rivals = [], msgT = 0, shake = 0, parts = [], doneT = 0, lastPos = 8;

function reset(next) {
  const car = Garage.spec(), lv = LEVELS[cfg.level], K = KINDS[cfg.kind]; Sound.pitch = K.pitch;
  const slot = i => ({ h: 0, vh: 0, ramp: null, d: -700 - i * K.gap, x: i % 2 ? .45 : -.45 });
  P = { me: true, name: 'Você', car, ...slot(7), v: 0, steer: 0, nitro: .5, boost: false, lap: 1, lapAt: 0, best: 0, slip: 0, stun: 0, dirt: false, skid: 0, slick: 0, push: 0, got: 0, end: 0 };
  rivals = RIVALS.map(([name, color], i) => ({ name, color, ...slot(i), v: 0, tx: 0, top: K.top * lv.top * (1.02 - i * .012), gear: { tire: track.dirt ? 'mud' : ['std', 'sport', 'slick'][i % 3], acc: [['wing', 'stripe'], ['stripe'], ['wing'], ['neon', 'pipe']][i % 4] }, pace: i * 1.7, end: 0 }));
  for (const r of rivals) r.tx = r.x;
  for (const c of [...cans, ...coins]) c.t = 0;
  placeObst(cfg.level, 1 + Math.random() * 1e6 | 0); if (R) World.obstacles();
  parts = []; clock = 0; shake = 0; doneT = 0; lastPos = 8;
  mode = next; count = 3.6;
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
  return { s, brake, help: mob, gas: !brake && (keys.has('u') || mob || b(7) || b(0)), nitro: keys.has('n') || touch.tn || b(2) || b(5) };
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
  } else if (mode !== 'menu') {
    if (mode === 'race') clock += DT;
    drivePlayer(mode === 'race' ? input() : auto(P));
    for (const r of rivals) driveRival(r);
    collide(); course();
  }
  for (const c of [...cans, ...coins]) c.t = Math.max(0, c.t - DT);
  parts = parts.filter(p => (p.t -= DT) > 0);
  for (const p of parts) { p.x += p.vx * DT; p.y = Math.max(p.y + p.vy * DT, p.fl); p.z += p.vz * DT; p.vy += p.g * DT; }
  shake = Math.max(0, shake - DT * 2.5);
  if (msgT > 0 && (msgT -= DT) <= 0) $('msg').textContent = '';
  if (mode === 'done' && (doneT += DT) > 2.2 && $('end').hidden) results();
}

function drivePlayer(i) {
  const s = segAt(P.d), vp = P.v / MAX, top = MAX * P.car.top;
  P.stun = Math.max(0, P.stun - DT); P.slick = Math.max(0, P.slick - DT); const air = P.h > 0 && !P.ramp;
  P.boost = !!(i.nitro && P.nitro > 0 && !P.stun && P.v > MAX * .1 && !i.brake);
  if (P.boost) { P.nitro = Math.max(0, P.nitro - DT / 3.4 / P.car.tank); if (Math.random() < .5) puff('fire'); }
  const lim = top * (P.boost ? 1.2 : 1 + P.slip * .05);
  if (air) P.v -= MAX * .02 * DT;
  else if (i.brake) P.v -= MAX * .75 * DT;
  else if (P.v > lim) P.v -= MAX * .16 * DT;
  else if ((i.gas || P.boost) && !P.stun) P.v = Math.min(lim, P.v + MAX * (P.boost ? .42 : .27 * P.car.acc) * (1.12 - .9 * P.v / lim) * DT);
  else P.v -= MAX * .13 * DT;
  P.brake = !!i.brake;
  P.dirt = Math.abs(P.x) > 1.08 && !air;
  if (P.dirt && P.v > MAX * .34) P.v -= MAX * (P.boost ? .3 : .62) * P.car.off * DT;
  P.v = Math.max(0, P.v);
  P.steer += (i.s - P.steer) * Math.min(1, DT * 9);
  const turn = P.steer * P.car.grip * Math.min(1, vp * 1.8) * (air ? .4 : P.slick ? .25 : 1) + (P.slick ? Math.sin(P.slick * 9) * .5 : 0), pull = s.curve * PULL * vp * vp * (air ? .5 : 1);
  const help = i.help && !i.s ? 1 : 0, nx = P.x + (turn - pull * (1 - help * [.8, .6, .35][cfg.level]) + (help && Math.abs(P.x) > .8 ? -Math.sign(P.x) * .5 : 0) + P.push * 1.3) * 2 * DT; P.push *= .88; P.x = clamp(nx, ...track.lim);
  if (nx !== P.x && P.v > MAX * .15) { // raspou na mureta, cerca ou calçada
    P.v -= MAX * .45 * DT; if (shake < .1) { shake = .22; Sound.crash(.2); } puff('spark', P, Math.sign(nx));
  }
  P.skid = P.slick && vp > .2 ? 1 : vp > .5 && !P.dirt && !air && Math.abs(P.steer) > .6 && Math.abs(pull) > .75 ? 1 : 0;
  if (!air && (P.dirt && P.v > MAX * .1 || track.dirt && P.v > MAX * .25) && Math.random() < (track.dirt ? .6 : .5)) puff('dust'); else if (P.skid && Math.random() < .35) puff('smoke');
  const from = P.d; P.d += P.v * DT;

  // vácuo: andar colado atrás de um rival enche o nitro
  const tow = rivals.some(r => gapOf(r, P) > 300 && gapOf(r, P) < 3400 && Math.abs(r.x - P.x) < .22) && vp > .5;
  P.slip = clamp(P.slip + (tow ? 1.5 : -2) * DT, 0, 1);
  if (!P.boost) P.nitro = Math.min(1, P.nitro + (.012 + P.slip * .14) * DT);

  if (mode !== 'race') return;
  for (const c of cans) {
    const rel = (((c.z - from) % LAP) + LAP) % LAP;
    if (!c.t && rel < P.v * DT + 120 && Math.abs(c.x - P.x) < .3) { c.t = 12; P.nitro = Math.min(1, P.nitro + .22); Sound.tone(660, .16, 'triangle', .4, 1320); }
  }
  for (const c of coins) {
    const rel = (((c.z - from) % LAP) + LAP) % LAP;
    if (!c.t && rel < P.v * DT + 120 && Math.abs(c.x - P.x) < .24 + P.car.w * .5 && Math.abs(c.h - P.h) < 1.9) { c.t = 20; P.got++; Garage.add(1); Sound.tone(1180, .09, 'square', .13, 1560); }
  }
  // bater no cenário
  for (let k = Math.floor(from / SEG) + 1; k <= Math.floor(P.d / SEG); k++) for (const t of segs[((k % NSEG) + NSEG) % NSEG].things) {
    const h = HIT[t.k];
    if (h && P.h < 2.5 && Math.abs(t.x - P.x) < h + P.car.w && P.v > MAX * .08) { Sound.crash(Math.min(1, vp + .2)); shake = 1; P.v *= .45 ** (1 / P.car.mass); P.stun = .15; P.push = P.x > 0 ? -1 : 1; for (let n = 0; n < 14; n++) puff('spark'); }
  }
  const lap = Math.floor(P.d / LAP) + 1;
  if (lap > P.lap) {
    const t = clock - P.lapAt; P.best = P.best ? Math.min(P.best, t) : t; P.lapAt = clock; P.lap = lap;
    if (lap > LAPS) { P.end = clock; mode = 'done'; say(place() === 1 ? 'Vitória!' : 'Chegada!', 2.2); Sound.tone(523, .2); setTimeout(() => Sound.tone(784, .5), 180); ui(); }
    else { say(lap === LAPS ? 'Última volta' : `Volta em ${fmt(t)}`, 2); Sound.tone(660, .25, 'triangle', .4); }
  }
}

function driveRival(r) {
  const c = Math.abs(segAt(r.d + 2600).curve), gap = gapOf(P, r), K = KINDS[cfg.kind], air = r.h > 0 && !r.ramp;
  let want = Math.min(r.top + Math.sin(clock * .23 + r.pace) * .012, LEVELS[cfg.level].bend * Math.sqrt(K.grip) * (track.bend || 1) / Math.sqrt(PULL * Math.max(.1, c)));
  if (mode === 'race') want *= 1 + clamp(gap / 60000, -1, 1) * .03;
  let goal = want * MAX;
  for (const o of [P, ...rivals]) {
    if (o === r) continue;
    const g = gapOf(o, r), dx = o.x - r.x;
    if (g > 0 && g < 4200 && Math.abs(dx) < .42 && o.v < goal) {
      const side = o.x > .15 ? -1 : o.x < -.15 ? 1 : r.x >= o.x ? 1 : -1;
      r.tx = clamp(o.x + side * .58, -.82, .82);
      if (g < 660 + K.len && Math.abs(dx) < .34) goal = Math.min(goal, o.v * .97);
    }
  }
  for (const o of obst) { // desvia do que está na pista
    if (o.t) continue; const g = (((o.z - r.d) % LAP) + LAP) % LAP, w = OBST[o.k].w + K.w + .08;
    if (g < 5200 && Math.abs(o.x - r.tx) < w) r.tx = clamp(o.x + (o.x > .2 ? -1 : o.x < -.2 ? 1 : r.x >= o.x ? 1 : -1) * (w + .06), -.85, .85);
  }
  if (Math.random() < .002) r.tx = Math.random() * 1.4 - .7;
  if (!air) r.v += clamp(goal - r.v, -MAX * .5 * DT, MAX * .27 * K.acc * Math.max(.1, 1.15 - .9 * r.v / MAX) * DT);
  const m = clamp(r.tx - r.x, -.7 * DT, .7 * DT) * Math.min(1, r.v / 3000);
  if (track.dirt && !air && Math.abs(gap) < 9000 && r.v > MAX * .3 && Math.random() < .22) puff('dust', r);
  r.turn = m / DT; r.x += m; r.d += r.v * DT;
  if (!r.end && r.d >= LAP * LAPS && mode !== 'menu') r.end = mode === 'race' ? clock : clock + doneT;
}

function collide() {
  const { len, w } = KINDS[cfg.kind], side = w * 1.57, full = w * 2.2;
  for (const r of rivals) {
    const g = gapOf(r, P), dx = r.x - P.x;
    if (Math.abs(g) > len || Math.abs(dx) > full || Math.abs(r.h - P.h) > 1.1) continue;
    if (Math.abs(dx) > side || Math.abs(P.v - r.v) < MAX * .03) {
      const s = dx >= 0 ? 1 : -1; P.x -= s * .035; r.x = clamp(r.x + s * .05, -1, 1); r.tx = clamp(r.x + s * .2, -.85, .85);
      if (shake < .1) { shake = .25; Sound.crash(.25); puff('spark'); puff('spark'); }
    } else if (g > 0 && P.v > r.v) { 
      const hard = P.v - r.v > MAX * .08; if (shake < .1) { Sound.crash(hard ? .5 : .2); shake = hard ? .45 : .2; for (let n = 0; n < (hard ? 8 : 2); n++) puff('spark'); }
      const s = dx > 0 ? -1 : dx < 0 ? 1 : P.x > 0 ? -1 : 1; P.v = Math.max(r.v * .97, P.v - MAX * .1); r.v = Math.min(MAX, r.v * 1.05); P.d -= Math.min(len - g, 25); P.x += s * .012; r.tx = clamp(r.x - s * .5, -.85, .85); // abre caminho
    }
    else if (g <= 0 && r.v > P.v) { r.v = P.v * .95; r.d -= Math.min(len + g, 25); r.tx = clamp(r.x + (dx >= 0 ? .5 : -.5), -.85, .85); if (shake < .1) { P.v = Math.min(MAX, P.v * 1.03); shake = .2; Sound.crash(.25); } }
  }
}
// rampas, saltos e obstáculos, para todos os veículos
const RL = RAMP.len * U;
function hop(c) {
  for (const r of ramps) {
    const rel = (((c.d - r.z) % LAP) + LAP) % LAP, dx = c.x - r.x, w = RAMP.w / HALF + .04;
    if (rel < RL) {
      if (!c.ramp && !c.h && Math.abs(dx) < w) { if (rel < 500) c.ramp = r; else c.x = r.x + (dx < 0 ? -1 : 1) * w; } // por trás não sobe: escorrega para o lado
      if (c.ramp === r) { if (Math.abs(dx) > w) { c.ramp = null; c.vh = 0; } else { c.h = RAMP.h * rel / RL + .01; c.vh = Math.min(9.5, c.v / U * RAMP.h / RAMP.len * .8); } }
    } else if (c.ramp === r) { c.ramp = null; if (c.me && c.vh > 4) { Sound.tone(300, .35, 'triangle', .3, 720); P.nitro = Math.min(1, P.nitro + .1); } }
  }
  if (!c.ramp && (c.h > 0 || c.vh > 0)) {
    c.vh -= 20 * DT; c.h += c.vh * DT;
    if (c.h <= 0) { const hard = -c.vh; c.h = c.vh = 0; if (c.me && hard > 3) { shake = Math.max(shake, Math.min(.45, hard * .04)); Sound.crash(.35); for (let n = 0; n < 8; n++) puff('dust'); } }
  }
}
function course() {
  const K = KINDS[cfg.kind];
  for (const c of [P, ...rivals]) {
    hop(c); if (c.h > .9) continue;
    for (const o of obst) {
      if (o.t) continue; const T = OBST[o.k], rel = (((o.z - c.d + K.len / 2) % LAP) + LAP) % LAP;
      if (rel > K.len / 2 + 120 || Math.abs(o.x - c.x) > T.w + K.w * .85 || c.v < MAX * .04) continue;
      if (T.slick) { if (c.me && !c.slick) { c.slick = .9; Sound.hiss(.4, .25, 900); } continue; }
      const f = c.v / U, h = onTrack(o.z, 0).h, q = Math.random;
      if (T.fly) { o.fly = { x: o.p[0], y: o.p[1] + .2, z: o.p[2], fl: o.p[1], t: 0, vx: Math.sin(h) * f * .8 + (q() - .5) * 12, vy: 4 + q() * 5, vz: Math.cos(h) * f * .8 + (q() - .5) * 12, sx: 4 + q() * 6, sz: q() * 6 }; o.t = 14; } else o.t = 2.5;
      if (c.me) { c.v *= T.slow ** (1 / K.mass); Sound.crash(T.slow < .6 ? .8 : .35); shake = Math.max(shake, T.slow < .6 ? .8 : .3); if (!T.fly) c.stun = .3; for (let n = 0; n < (T.slow < .6 ? 10 : 4); n++) puff(o.k === 'hay' ? 'dust' : 'spark'); } else c.v *= .88;
    }
  }
  for (const o of obst) {
    o.t = Math.max(0, o.t - DT); const f = o.fly; if (!f) continue;
    f.t += DT; f.vy -= 20 * DT; f.x += f.vx * DT; f.y += f.vy * DT; f.z += f.vz * DT; if (f.y < f.fl) { f.y = f.fl; f.vy *= -.35; f.vx *= .6; f.vz *= .6; } if (f.t > 2.2) o.fly = null;
  }
}
const place = () => 1 + rivals.filter(r => P.end ? r.end && r.end < P.end : r.d > P.d).length;

// Partículas no mundo, saindo do carro do jogador
function puff(k, c = P, wall = 0) {
  const q = Math.random, side = q() < .5 ? -1 : 1, m = c.mat; if (!m) return;
  const at = (x, y, z) => V3(x, y, z).applyMatrix4(m), go = onTrack(c.d, 0), v = c.v / U, fx = Math.sin(go.h) * v, fz = Math.cos(go.h) * v;
  const o = { k, vx: fx * .25 + (q() - .5) * 2, vy: .6 + q() * 1.6, vz: fz * .25 + (q() - .5) * 2, g: 0, t: .9, l: .9, r: .8 + q() * .5 }; const E = World.veh.ex; let p = at(side * World.veh.wheels[0][0] || 0, .2, E[2] * .65);
  if (k === 'fire') { p = at(side * E[0], E[1], E[2]); Object.assign(o, { vx: fx * .9, vz: fz * .9, vy: 0, t: .14, l: .14, r: .34 + q() * .16 }); }
  if (k === 'spark') { p = wall ? at(-wall * 1.02, .5 + q() * .2, q() * 3 - 1) : at((q() - .5) * 2, .3 + q() * .5, 2); Object.assign(o, { vx: fx * .6 + (q() - .5) * 14, vz: fz * .6 + (q() - .5) * 14, vy: 2 + q() * 5, g: -14, t: .7, l: .7, r: .1 }); }
  Object.assign(o, { x: p.x, y: p.y, z: p.z, fl: go.y - 1 }); parts.push(o);
}

// ---------- cena 3D ----------
const view = $('view'); let frameK = 1, R, cam, tod = 0, cut = true, res = 1, scroll = 0, aspect = 1;
const seen = new THREE.Vector3(), eye = new THREE.Vector3(), aim = new THREE.Vector3(), look = { fov: 60, off: 0, offY: 0 };
function size() {
  if (!R) return; const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, [.85, 1.15, 1.5][cfg.q]) * res, k = Math.min(d, 2200 / Math.max(w, h));
  aspect = w / h; R.setPixelRatio(1); R.setSize(Math.max(2, w * k | 0), Math.max(2, h * k | 0), false); FX.size(R.domElement.width, R.domElement.height, cfg.q);
  const m = $('map'); m.width = m.height = (m.clientWidth || 110) * Math.min(2, devicePixelRatio || 1);
}
addEventListener('pagehide', () => Garage.flush()); document.addEventListener('visibilitychange', () => { Garage.flush(); settle(); });
addEventListener('resize', () => { settle(); size(); cut = true; });
function quality(q) {
  const swap = PBR.setLite(!q); cfg.q = q; World.q = q; World.reach = [.55, .8, 1][q]; World.refOn.value = q ? 1 : 0; World.refRT.setSize(q > 1 ? 960 : 512, q > 1 ? 540 : 288);
  const s = World.sun.shadow, n = [1024, 1536, 2048][q]; if (s.mapSize.x !== n) { s.mapSize.set(n, n); s.map?.dispose(); s.map = null; }
  size(); if (swap && $('load').hidden) warm(); document.querySelectorAll('[data-q]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.q === q));
}
function start3D() {
  R = new THREE.WebGLRenderer({ canvas: view, antialias: false, powerPreference: 'high-performance' }); R.toneMapping = THREE.NoToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;
  setTrack(cfg.track); placeObst(cfg.level, 7); cam = new THREE.PerspectiveCamera(60, 1, .25, 5000); cam.layers.enable(1); World.init(R); FX.init(R); quality(cfg.q);
  view.addEventListener('webglcontextlost', e => { e.preventDefault(); cfg.q = 0; store.set('cfg', cfg); Garage.flush(); pause(true); $('load').textContent = 'Faltou memória de vídeo. Abra o jogo de novo: ele volta no gráfico Leve.'; $('load').hidden = false; });
}
// posição e inclinação de um carro; e: segundos desde o último passo da física
function pose(c, e) {
  const d = c.d + (mode === 'menu' || mode === 'grid' ? 0 : c.v * e), lat = c.x * HALF, o = onTrack(d, lat), f = onTrack(d + 260, lat), b = onTrack(d - 260, lat), vp = c.v / MAX, st = c.me ? c.steer : clamp((c.turn || 0) * 1.5 + o.h * 0, -1, 1);
  let y = o.y; if (Math.abs(lat) > 8) y = World.at(o.x, o.z);
  y += c.h;
  const k = c.look ||= { roll: 0, pitch: 0, yaw: 0, v: c.v, bump: 0 }, acc = clamp((c.v - k.v) / MAX * 14 * frameK, -1, 1); k.v = c.v;
  const s = .12; k.roll += ((cfg.kind === 1 ? clamp(st * .8 + segAt(d).curve * vp * .11, -1, 1) : st) * vp * KINDS[cfg.kind].lean - k.roll) * s; k.pitch += (-acc * .05 - k.pitch) * s; k.yaw += (-st * vp * (c.skid ? .24 : .11) - k.yaw) * s; k.bump = c.dirt && vp > .05 ? (Math.random() - .5) * .07 : 0;
  c.yaw = o.h; c.mat = M4(o.x, y + k.bump, o.z).multiply(new THREE.Matrix4().makeRotationY(o.h + k.yaw)).multiply(M4(0, 0, 0, -Math.atan2(f.y - b.y, 520 / U) + k.pitch - (c.ramp ? Math.atan2(RAMP.h, RAMP.len) : c.h > 0 ? clamp(c.vh * .022, -.16, .16) : 0) + (c.stun ? Math.sin(c.stun * 26) * .05 : 0), 0, k.roll));
  c.pos = V3(o.x, y - c.h * .3, o.z); return c.mat;
}
// Câmera do menu, guiada pela rolagem: [progresso, x, y, z (no carro), mira y, mira z, abertura, hora, foco]
const SHOTS = [[0, -3.1, .95, 5.6, .75, 0, 38, .33, 3], [.3, -3.2, 3.4, -13, 2.2, 14, 56, .36, 12], [.38, -3.2, 3.4, -13, 2.2, 14, 56, .4, 12], [.64, -5.6, 1.5, -5, .62, 0, 44, .16, 4], [.7, -5.6, 1.5, -5, .62, 0, 44, .16, 4], [1, 1.3, 2.7, -9.6, 1.5, 9, 54, .84, 2]];
function shot(t) { let i = 0; while (i < SHOTS.length - 2 && t > SHOTS[i + 1][0]) i++; const a = SHOTS[i], b = SHOTS[i + 1], u = smooth(a[0], b[0], t); return a.map((v, j) => lerp(v, b[j], u)); }

function render(dt, e = 0) {
  frameK = clamp(1 / 60 / Math.max(dt, .004), .05, 2);
  const t3 = mode === 'menu' ? null : clamp(P.d / (LAP * LAPS), 0, 1); dt = Math.min(dt, .1);
  let n = 0; const still = mode === 'menu' || mode === 'grid';
  for (const c of [P, ...rivals]) {
    c.spin = ((c.spin || 0) + (still ? 0 : c.v / U / .35 * dt)) % TAU; const g = c.me ? 0 : gapOf(c, P) / U, lv = c.lv || 0; c.lv = c.v;
    if (!c.me && !still && mode !== 'done' && (g < -30 || g > 420 * World.reach)) continue; // longe ou atrás: não desenha
    World.setCar(n++, pose(c, e), c.me ? c.car.color : c.color, c.spin, c.me ? -c.steer * .3 : 0, c.me ? c.brake && mode !== 'menu' || mode === 'grid' : lv - c.v > MAX * .002, c.me ? c.car.gear : c.gear);
  }
  World.fleetDraw(n);
  const M = new THREE.Matrix4(), now = World.time.value; cans.forEach((c, i) => { const o = onTrack(c.z, c.x * HALF); World.cans.setMatrixAt(i, c.t ? M.makeScale(0, 0, 0) : M4(o.x, o.y + .25 + Math.sin(now * 3 + i) * .12, o.z, 0, now * 2.5, .2, 1.25)); }); World.cans.instanceMatrix.needsUpdate = true; World.drawCourse();

  const fwd = V3(Math.sin(P.yaw), 0, Math.cos(P.yaw)), right = V3(-fwd.z, 0, fwd.x), vp = P.v / MAX, want = V3(), at = V3(); let fov, off = 0, offY = 0, goal, dof, ease;
  if (mode === 'menu') {
    const el = $('menu'), max = el.scrollHeight - el.clientHeight, tgt = max > 0 ? clamp(el.scrollTop / max, 0, 1) : 0; scroll = calm || cut ? tgt : scroll + (tgt - scroll) * Math.min(1, dt * 7);
    const s = shot(scroll), far = aspect < 1 ? 1.25 : 1, z = KINDS[cfg.kind].shot; for (const k of [1, 2, 3, 4]) s[k] *= z; want.copy(P.pos).addScaledVector(right, s[1] * far).addScaledVector(fwd, s[3] * far); want.y += s[2]; at.copy(P.pos).addScaledVector(fwd, s[5]); at.y += s[4];
    fov = s[6]; goal = lerp(...track.tod, s[7]); const wide = aspect > 1.15 ? 1 : 0; off = wide * -(.2 + .045 * smooth(.45, .64, scroll) - .115 * smooth(.72, 1, scroll)); offY = (1 - wide) * (.12 + .13 * smooth(.45, .64, scroll) * (1 - smooth(.74, 1, scroll))); dof = { foc: want.distanceTo(P.pos), rng: s[8], mx: 7 * (1 - smooth(.7, 1, scroll) * .75) * (1 - smooth(.05, .28, scroll) * (1 - smooth(.4, .62, scroll)) * .9), far: [want.distanceTo(P.pos) + s[8], 70] }; ease = 1;
  } else {
    const B = onTrack(P.d + P.v * e - (KINDS[cfg.kind].cam[0] + vp * 3) * U, P.x * HALF * .96), F = onTrack(P.d + P.v * e + 13 * U, P.x * HALF * .72); want.set(B.x, Math.max(B.y, P.pos.y) + KINDS[cfg.kind].cam[1], B.z); at.set(F.x, F.y + KINDS[cfg.kind].cam[2] + P.h * .5, F.z);
    fov = 58 + vp * 12 + (P.boost && !calm ? 9 : 0); goal = lerp(...track.tod, t3); dof = { foc: KINDS[cfg.kind].cam[0] + .6 + vp * 3, rng: 3.5 + cfg.kind, mx: 2.2, far: [170, 1100] }; ease = 1 - Math.exp(-dt * (mode === 'grid' ? 3.2 : 12));
    if (!calm && shake) { want.x += (Math.random() - .5) * shake * .5; want.y += (Math.random() - .5) * shake * .4; }
  }
  if (cut) { eye.copy(want); aim.copy(at); tod = goal; look.fov = fov; look.off = off; look.offY = offY; } else { if (mode !== 'menu') { const mv = V3().subVectors(P.pos, seen); eye.add(mv); aim.add(mv); } eye.lerp(want, ease); aim.lerp(at, ease); tod += (goal - tod) * Math.min(1, dt * (mode === 'menu' ? 8 : 1.6)); const k = Math.min(1, dt * 4); look.fov += (fov - look.fov) * k; look.off += (off - look.off) * k; look.offY += (offY - look.offY) * k; }
  seen.copy(P.pos);
  const floor = World.near(eye.x, eye.z); if (floor[1] > 8) eye.y = Math.max(eye.y, World.height(eye.x, eye.z, ...floor) + .5);
  cam.position.copy(eye); cam.up.set(0, 1, 0); cam.lookAt(aim); if (mode !== 'menu') cam.rotateZ(-P.steer * vp * .025); cam.aspect = aspect; cam.fov = aspect < 1 ? Math.min(88, 2 * Math.atan(Math.tan(look.fov * Math.PI / 360) / Math.max(aspect, .5) * .78) * 180 / Math.PI) : look.fov;
  cam.setViewOffset(1000, 1000, look.off * 1000, look.offY * 1000, 1000, 1000); cam.aspect = aspect; cam.updateProjectionMatrix(); cam.updateMatrixWorld();

  World.setTime(tod); World.pu.value = R.domElement.height / 2 * cam.projectionMatrix.elements[5]; World.update(mode === 'grid' || !paused ? dt : 0, P.pos, fwd, cam); World.drawParts(parts, P.pos); World.beam.visible = true;
  if (World.refOn.value) World.reflect(cam, P);
  if (cut) FX.prev.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  FX.render(World.scene, cam, { pal: World.pal, sun: (World.moon ? World.su.moonD : World.su.sunD).value, blur: calm || cut || paused ? 0 : mode === 'menu' ? .25 : .55 * clamp(1 / 60 / Math.max(dt, .004), .2, 2), dof, ca: P.boost && mode !== 'menu' ? .035 : .008, ray: World.moon ? .25 : .5 * clamp(World.pal.gl, 0, 1), time: now, race: mode !== 'menu', cut }); cut = false;
}
// Mede o tempo de quadro a cada segundo e baixa a qualidade se o aparelho não acompanhar. Vale também no menu.
const pace = { t: 0, n: 0, skip: 1500, last: 0, off: false };
const settle = (ms = 700) => { pace.t = pace.n = 0; pace.skip = ms; };
function watch(ms) {
  if (pace.off || paused || document.hidden || ms > 1500) return; if (pace.skip > 0) { pace.skip -= ms; return; }
  pace.t += ms; pace.n++; if (pace.t < 1000) return; const avg = pace.t / pace.n; pace.t = pace.n = 0;
  if (avg < 25) { pace.last = 0; return; }
  if (pace.last && avg > pace.last * .93 && avg < 36) { pace.off = true; return; } // baixar não ajudou: a tela é que está presa em 30 quadros
  pace.last = avg; const hard = avg > 42;
  if (cfg.q && (hard || res < .8)) { res = 1; quality(hard ? 0 : cfg.q - 1); store.set('cfg', cfg); } else if (res > .5) { res = Math.max(.5, res - (hard ? .25 : .15)); size(); } else pace.off = true;
  settle();
}

// ---------- telas ----------
const fmt = t => `${Math.floor(t / 60)}:${(Math.floor(t * 10) / 10 % 60).toFixed(1).padStart(4, '0')}`;
function say(t, dur, big = false) { const m = $('msg'); m.textContent = t; m.className = big ? 'big' : ''; msgT = dur; }
const dot = (g, c, x, y, q) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); };
function hud() {
  const set = (id, v) => { const e = $(id); if (e.textContent !== v) e.textContent = v; };
  const p = place(); set('p', String(p));
  if (mode === 'race' && p < lastPos && clock > 4) Sound.tone(520, .12, 'triangle', .25, 780);
  lastPos = p;
  set('got', String(P.got)); set('lap', `Volta ${Math.min(P.lap, LAPS)} de ${LAPS}`); set('time', fmt(clock)); set('kmh', String(Math.round(P.v * KMH)));
  $('fill').style.transform = `scaleX(${P.nitro})`; $('fill').style.background = P.boost || P.slip > .5 ? '#ff5a3c' : '#ffd23e';
  const m = $('map'), g = m.getContext('2d'), S = m.width, pad = S * .08, xy = d => { const q = mapPts[segAt(d).i]; return [pad + q[0] * (S - pad * 2), pad + q[1] * (S - pad * 2)]; };
  g.clearRect(0, 0, S, S); g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i < NSEG; i += 12) g.lineTo(...xy(i * SEG)); g.closePath();
  g.strokeStyle = '#0b2233cc'; g.lineWidth = S * .075; g.stroke(); g.strokeStyle = '#fff6e4'; g.lineWidth = S * .03; g.stroke();
  for (const r of rivals) dot(g, r.color, ...xy(r.d), S * .032);
  dot(g, '#fff', ...xy(P.d), S * .062); dot(g, '#ff5a3c', ...xy(P.d), S * .045);
}
// a Praia mantém a chave antiga, para não perder recordes
const recKey = () => 'rec3d-' + (cfg.track ? TRACKS[cfg.track].id + '-' : '') + ['', 'moto-', 'caminhao-'][cfg.kind] + cfg.level;
function ui() {
  const racing = mode === 'grid' || mode === 'race';
  $('menu').hidden = mode !== 'menu'; $('hud').hidden = mode === 'menu'; $('pz').hidden = !racing; $('pause').hidden = !paused; $('end').hidden = true;
  document.body.classList.toggle('racing', racing && !paused);
  if (mode === 'menu') { const r = store.get(recKey(), 0); $('rec').textContent = r ? `Seu recorde em ${TRACKS[cfg.track].name}, ${LEVELS[cfg.level].name}: ${fmt(r)}.` : `${TRACKS[cfg.track].name}: ${TRACKS[cfg.track].laps} voltas. Você ainda não tem recorde neste nível.`; }
  size(); if (mode === 'menu') cut = true;
}
function pause(on) { if (mode !== 'grid' && mode !== 'race' || on === paused) return; paused = on; Garage.flush(); settle(); keys.clear(); for (const id in touch) { touch[id] = 0; $(id).classList.remove('hit'); } ui(); if (on) $('resume').focus(); }
function sound(on) { cfg.sound = on; store.set('cfg', cfg); $('snd').classList.toggle('off', !on); $('snd').setAttribute('aria-pressed', on); Sound.set(on); }
function results() {
  const now = clock + doneT, all = [P, ...rivals].map(c => ({ c, t: c.end || now + (LAP * LAPS - c.d) / (MAX * (c.top || 1) * .93) })).sort((a, b) => a.t - b.t);
  const pos = all.findIndex(a => a.c.me) + 1, prize = Math.round(PRIZE[pos - 1] * PRIZEX[cfg.level]); Garage.add(prize); Garage.flush(); Garage.show(); $('won').innerHTML = `<b class="c">${P.got + prize}</b><span>${P.got} na pista + ${prize} pela chegada. Total: ${Garage.coins}</span>`;
  const k = recKey(), old = store.get(k, 0), rec = !old || P.end < old;
  if (rec) store.set(k, P.end);
  $('eh').textContent = pos === 1 ? 'Você venceu!' : `${pos}º lugar`;
  $('ep').textContent = `Melhor volta: ${fmt(P.best)}. ` + (rec ? 'Novo recorde de corrida!' : `Recorde: ${fmt(old)}.`);
  $('el').replaceChildren(...all.map(({ c, t }, i) => { const li = document.createElement('li'); if (c.me) li.className = 'me'; for (const x of [`${i + 1}º`, c.name, fmt(t)]) li.append(Object.assign(document.createElement('span'), { textContent: x })); return li; }));
  $('end').hidden = false; $('again').focus({ preventScroll: true });
}
function radio(box, items, key, html) {
  box.innerHTML = items.map((c, i) => `<button role="radio" id="${key}${i}">${html(c)}</button>`).join('');
  const bs = [...box.children], sel = (i, save) => { cfg[key] = i; bs.forEach((b, j) => { b.setAttribute('aria-checked', i === j); b.tabIndex = i === j ? 0 : -1; }); if (save) { store.set('cfg', cfg); key === 'track' ? askTrack() : ui(); } };
  bs.forEach((b, i) => { b.onclick = () => sel(i, true); b.onkeydown = e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); const j = (i + d + bs.length) % bs.length; sel(j, true); bs[j].focus(); } }; });
  sel(cfg[key]);
}
// trocar de pista: mostra o aviso, monta o mundo e volta ao menu no mesmo ponto
let trackT = 0;
function askTrack() { $('load').textContent = 'Construindo a pista'; $('load').hidden = false; clearTimeout(trackT); trackT = setTimeout(putTrack, 120); }
function putTrack() {
  clearTimeout(trackT); trackT = 0; if (!R) return;
  setTrack(cfg.track); obst = []; World.load(); reset('menu'); Garage.show(); cut = true; warm(); settle(1500); $('load').hidden = true;
}
const sketch = T => { const p = T.path(), X = p.map(q => q[0]), Z = p.map(q => q[1]), x0 = Math.min(...X), z0 = Math.min(...Z), m = Math.max(Math.max(...X) - x0, Math.max(...Z) - z0), n = Math.max(1, p.length / 300 | 0); return `<svg viewBox="-6 -6 112 112"><path d="M${p.filter((_, i) => i % n === 0).map(q => `${((q[0] - x0) / m * 100).toFixed(1)} ${((q[1] - z0) / m * 100).toFixed(1)}`).join('L')}Z"/></svg>`; };
radio($('tracks'), TRACKS, 'track', T => `${sketch(T)}<span><strong>${T.name}</strong>${T.text}</span>`);
radio($('lvl'), LEVELS, 'level', c => c.name); Garage.wire();

const go = () => { if (!R) return; if (trackT) putTrack(); Garage.trial = null; Sound.start(); document.activeElement?.blur(); const stay = mode === 'menu'; reset('grid'); cut = !stay; };
document.querySelectorAll('.start').forEach(b => b.onclick = go); $('again').onclick = go;
document.querySelectorAll('[data-to]').forEach(b => b.onclick = () => $(b.dataset.to).scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }));
document.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { res = 1; pace.off = false; pace.last = 0; settle(); quality(+b.dataset.q); store.set('cfg', cfg); cut = true; });
$('quit').onclick = () => reset('menu');
$('back').onclick = () => { reset('menu'); $('s3').scrollIntoView(); };
$('resume').onclick = () => { Sound.start(); pause(false); document.activeElement?.blur(); };
$('pz').onclick = () => pause(true);
$('snd').onclick = () => { sound(!cfg.sound); $('snd').blur(); };

Garage.load(); setTrack(cfg.track); reset('menu'); Garage.show(); sound(cfg.sound);
let last = 0, acc = 0;
// compila tudo na tela de carga, para não engasgar na primeira vez que algo aparece
function warm() { for (const o of [World.refRT, FX.main]) { R.setRenderTarget(o); R.compile(World.scene, cam); } R.setRenderTarget(null); }
function frame(now) {
  const ms = now - last; acc += Math.min(.25, ms / 1000); last = now; if (paused) acc = 0;
  while (acc >= DT) { step(); acc -= DT; }
  watch(ms); render(ms / 1000, paused ? 0 : acc);
  if (mode !== 'menu') hud();
  const live = !paused && mode !== 'menu';
  Sound.drive(live, P.v / MAX, P.skid, P.dirt && P.v > 1500 ? 1 : 0, P.boost ? 1 : 0); Sound.music(live && mode !== 'grid');
  requestAnimationFrame(frame);
}
// deixa a tela de carga aparecer antes de montar o mundo
setTimeout(() => {
  try { start3D(); size(); cut = true; warm(); render(0); } catch (e) { console.error(e); $('load').textContent = 'Este aparelho não conseguiu abrir o 3D. Tente em outro navegador ou com a aceleração de vídeo ligada.'; return; }
  $('load').hidden = true; if (!window.noLoop) requestAnimationFrame(t => { last = t; frame(t); });
}, 60);
