// Shared drawing toolkit for "Tem alguém no forro" ep.5 illustrations (SVG strings)
const W = 1220, H = 2168;
const OL = '#060912';
const C = {
  night0: '#070c1a', night1: '#0d1730', night2: '#15244a', night3: '#1f3463', night4: '#2d4a84', night5: '#4b6aa8',
  yel: '#f4bf1f', yelS: '#c48a0c', yelL: '#ffd75a',
  skin: '#e8b48b', skinS: '#c58a62', skinPale: '#d9b9a2',
  hair: '#14151b', jeans: '#1d2a48', jeansS: '#141e36',
  wood: '#3a2a22', woodS: '#271b15', paper: '#e9dfc6', paperS: '#cfc2a2', kraft: '#b98b55', kraftS: '#946a3c',
  gray: '#4b505e', grayS: '#353946', white: '#f4f1ea', red: '#c8312b', glow: '#9fd0ff'
};
let _seed = 1;
function seed(s) { _seed = s >>> 0; }
function rnd() { _seed = (_seed + 0x6D2B79F5) >>> 0; let t = _seed; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
const R = (a, b) => a + (b - a) * rnd();
const S = (w = 5) => `stroke="${OL}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const g = (inner, t = '') => `<g ${t ? `transform="${t}"` : ''}>${inner}</g>`;
const rect = (x, y, w, h, f, ex = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${ex}/>`;
const circ = (x, y, r, f, ex = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${ex}/>`;
const ell = (x, y, rx, ry, f, ex = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" ${ex}/>`;
const path = (d, f, ex = '') => `<path d="${d}" fill="${f}" ${ex}/>`;
const line = (x1, y1, x2, y2, s, w, ex = '') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${s}" stroke-width="${w}" stroke-linecap="round" ${ex}/>`;
const text = (x, y, t, size, f, ex = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${f}" ${ex}>${t}</text>`;

const DEFS = `<defs>
<filter id="blur8"><feGaussianBlur stdDeviation="8"/></filter>
<filter id="blur20"><feGaussianBlur stdDeviation="20"/></filter>
<filter id="blur40"><feGaussianBlur stdDeviation="40"/></filter>
<filter id="blur70"><feGaussianBlur stdDeviation="70"/></filter>
<filter id="sepia"><feColorMatrix type="matrix" values="0.39 0.77 0.19 0 0  0.35 0.69 0.17 0 0  0.27 0.53 0.13 0 0  0 0 0 1 0"/></filter>
<radialGradient id="vig" cx="50%" cy="50%" r="75%"><stop offset="55%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity="0.75"/></radialGradient>
<linearGradient id="beam" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff6d8" stop-opacity="0.55"/><stop offset="1" stop-color="#fff6d8" stop-opacity="0"/></linearGradient>
<radialGradient id="warm" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffe7a8" stop-opacity="0.9"/><stop offset="1" stop-color="#ffe7a8" stop-opacity="0"/></radialGradient>
<radialGradient id="cold" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#8fc4ff" stop-opacity="0.85"/><stop offset="1" stop-color="#8fc4ff" stop-opacity="0"/></radialGradient>
<radialGradient id="redg" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ff4a3a" stop-opacity="0.8"/><stop offset="1" stop-color="#ff4a3a" stop-opacity="0"/></radialGradient>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050a18"/><stop offset="1" stop-color="#1b2e5c"/></linearGradient>
<linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#121d38"/><stop offset="1" stop-color="#070b16"/></linearGradient>
<linearGradient id="screen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b6fe0"/><stop offset="1" stop-color="#0f3a9a"/></linearGradient>
</defs>`;
const svg = (inner, vig = 0.9) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${DEFS}${inner}${vig ? `<rect width="${W}" height="${H}" fill="url(#vig)" opacity="${vig}"/>` : ''}</svg>`;
const glow = (x, y, r, grad = 'warm', op = 1) => ell(x, y, r, r, `url(#${grad})`, `opacity="${op}"`);
const tint = (col, op) => `<rect width="${W}" height="${H}" fill="${col}" opacity="${op}" style="mix-blend-mode:multiply"/>`;

// ---------- characters ----------
// Girl, front bust. origin = head centre, head ~ 100 wide radius
function girlBust({ expr = 'scared', eyes = 'center', hood = C.yel, hoodS = C.yelS, hair = C.hair, skin = C.skin, tears = false, phone = false } = {}) {
  let o = '';
  // body + hood
  o += path('M -300 640 C -290 330 -190 215 -95 190 L 95 190 C 190 215 290 330 300 640 Z', hood, S(6));
  o += path('M -150 175 C -200 60 -170 -120 0 -150 C 170 -120 200 60 150 175 C 90 230 -90 230 -150 175 Z', hoodS, S(6));
  // ponytail behind
  o += path('M 70 -120 C 210 -140 230 40 170 170 C 175 60 150 -20 95 -50 Z', hair, S(5));
  // neck
  o += path('M -38 80 L -40 200 Q 0 225 40 200 L 38 80 Z', C.skinS, S(5));
  // hood collar
  o += path('M -135 185 Q 0 290 135 185 Q 0 245 -135 185 Z', hoodS, S(5));
  // ears
  o += ell(-100, 15, 17, 26, skin, S(4)) + ell(100, 15, 17, 26, skin, S(4));
  // head
  o += ell(0, 0, 100, 116, skin, S(6));
  // bangs
  o += path('M -108 10 C -118 -120 -40 -158 5 -155 C 70 -152 120 -110 108 5 C 92 -50 70 -70 40 -78 C 30 -55 10 -45 -10 -50 C -5 -70 -10 -80 -20 -85 C -50 -65 -80 -40 -108 10 Z', hair, S(5));
  // eyes
  const px = eyes === 'left' ? -9 : eyes === 'right' ? 9 : 0, py = eyes === 'down' ? 9 : eyes === 'up' ? -10 : 0;
  if (expr === 'closed') {
    o += path('M -62 18 Q -40 30 -18 18', 'none', S(5)) + path('M 18 18 Q 40 30 62 18', 'none', S(5));
  } else {
    const ry = expr === 'scream' ? 26 : 30;
    o += ell(-40, 15, 25, ry, C.white, S(4)) + ell(40, 15, 25, ry, C.white, S(4));
    const pr = expr === 'scared' || expr === 'scream' ? 8 : expr === 'brave' || expr === 'shout' ? 13 : 12;
    o += circ(-40 + px, 15 + py, pr, OL) + circ(40 + px, 15 + py, pr, OL);
    o += circ(-37 + px, 11 + py, 3, '#fff') + circ(43 + px, 11 + py, 3, '#fff');
  }
  // brows
  if (expr === 'brave' || expr === 'shout') o += path('M -70 -40 Q -44 -38 -14 -22', 'none', S(9)) + path('M 14 -22 Q 44 -38 70 -40', 'none', S(9));
  else if (expr === 'calm' || expr === 'closed') o += path('M -66 -28 Q -42 -38 -18 -30', 'none', S(6)) + path('M 18 -30 Q 42 -38 66 -28', 'none', S(6));
  else o += path('M -68 -24 Q -46 -40 -16 -42', 'none', S(7)) + path('M 16 -42 Q 46 -40 68 -24', 'none', S(7));
  // nose
  o += path('M -4 42 Q 0 50 6 44', 'none', S(4));
  // mouth
  if (expr === 'shout') o += path('M -34 64 Q 0 56 34 64 Q 30 112 0 116 Q -30 112 -34 64 Z', '#3a0d10', S(5)) + rect(-24, 62, 48, 10, '#fff');
  else if (expr === 'brave') o += path('M -18 78 L 18 76', 'none', S(5));
  else if (expr === 'scream') o += ell(0, 80, 26, 30, '#3a0d10', S(5)) + ell(0, 92, 14, 9, '#b0464a');
  else if (expr === 'scared') o += ell(0, 76, 13, 16, '#3a0d10', S(4));
  else if (expr === 'calm') o += path('M -14 74 Q 0 80 14 74', 'none', S(4));
  else o += path('M -16 78 Q 0 70 16 78', 'none', S(4));
  // blush & sweat
  o += ell(-62, 52, 16, 8, '#e07f70', 'opacity="0.45"') + ell(62, 52, 16, 8, '#e07f70', 'opacity="0.45"');
  if (!['calm','brave','shout','closed'].includes(expr)) o += path('M 92 -48 Q 104 -24 100 -14 Q 92 -4 84 -14 Q 82 -26 92 -48 Z', '#9fd2ff', S(3));
  if (tears) o += path('M -48 44 Q -52 90 -46 120', 'none', 'stroke="#8cc8ff" stroke-width="9" stroke-linecap="round" opacity="0.9"') + path('M 48 44 Q 52 90 46 120', 'none', 'stroke="#8cc8ff" stroke-width="9" stroke-linecap="round" opacity="0.9"');
  // strings
  o += line(-30, 215, -34, 340, C.white, 7) + line(30, 215, 34, 340, C.white, 7) + rect(-40, 335, 12, 22, '#ccc') + rect(28, 335, 12, 22, '#ccc');
  // pocket seam
  o += path('M -160 520 L -110 430 L 110 430 L 160 520', 'none', `stroke="${hoodS}" stroke-width="7" fill="none"`);
  return o;
}

// Girl seen from behind, standing. origin = between feet on ground. ~ 640 tall
function girlBack({ phoneEar = true, hood = C.yel, hoodS = C.yelS } = {}) {
  let o = '';
  o += rect(-58, -270, 50, 245, C.jeans, S(5)) + rect(8, -270, 50, 245, C.jeans, S(5));
  o += ell(-36, -18, 40, 20, C.white, S(5)) + ell(36, -18, 40, 20, C.white, S(5));
  // left arm hanging
  o += path('M -100 -470 C -135 -420 -140 -330 -128 -270 L -92 -270 C -98 -330 -92 -400 -78 -440 Z', hood, S(5));
  o += ell(-110, -258, 20, 24, C.skin, S(4));
  // torso
  o += path('M -105 -470 Q -112 -360 -100 -250 L 100 -250 Q 112 -360 105 -470 Q 60 -505 0 -505 Q -60 -505 -105 -470 Z', hood, S(6));
  o += rect(-100, -280, 200, 34, hoodS, S(4));
  // right arm raised to ear
  if (phoneEar) {
    o += path('M 92 -470 C 150 -450 160 -380 130 -360 C 110 -350 90 -420 80 -520 L 60 -560 L 90 -575 Z', hood, S(5));
    o += ell(78, -572, 22, 24, C.skin, S(4));
    o += glow(70, -580, 110, 'cold', 0.6);
  } else {
    o += path('M 100 -470 C 135 -420 140 -330 128 -270 L 92 -270 C 98 -330 92 -400 78 -440 Z', hood, S(5));
    o += ell(110, -258, 20, 24, C.skin, S(4));
  }
  // hood on back
  o += path('M -78 -495 Q 0 -390 78 -495 Q 0 -530 -78 -495 Z', hoodS, S(5));
  // neck
  o += rect(-24, -525, 48, 30, C.skinS, S(4));
  // head
  o += ell(-66, -580, 13, 20, C.skin, S(4)) + ell(66, -580, 13, 20, C.skin, S(4));
  o += ell(0, -590, 70, 78, C.hair, S(6));
  // ponytail
  o += path('M -6 -625 C 50 -620 55 -540 20 -470 C 10 -540 -12 -590 -6 -625 Z', C.hair, S(5)) + ell(0, -622, 14, 9, C.red, S(3));
  return o;
}

// Girl running, side view facing right. origin = hips
function girlRun({ folder = true } = {}) {
  let o = '';
  const leg = (pts, col) => `<polyline points="${pts}" fill="none" stroke="${OL}" stroke-width="62" stroke-linejoin="round" stroke-linecap="round"/><polyline points="${pts}" fill="none" stroke="${col}" stroke-width="50" stroke-linejoin="round" stroke-linecap="round"/>`;
  // back arm
  o += leg('30,-200 -40,-120 -95,-160', C.yelS) + circ(-100, -165, 20, C.skinS, S(4));
  o += leg('0,0 -80,110 -165,150', C.jeansS);
  o += path('M -205 130 Q -170 115 -140 140 L -150 175 Q -195 178 -210 160 Z', '#ddd', S(5));
  // torso
  o += path('M -55 10 C -60 -90 -10 -210 40 -250 C 90 -250 120 -220 110 -170 C 80 -90 60 -20 55 10 Z', C.yel, S(6));
  o += path('M 0 -245 C -30 -245 -50 -200 -40 -170 C -10 -190 10 -220 40 -248 Z', C.yelS, S(5));
  o += leg('10,0 95,85 80,200', C.jeans);
  o += path('M 60 190 Q 100 180 135 200 L 130 230 Q 85 235 58 220 Z', C.white, S(5));
  // head
  o += path('M 40 -330 C -40 -360 -140 -340 -190 -300 C -130 -310 -70 -300 -20 -290 Z', C.hair, S(5)); // flying ponytail
  o += ell(60, -315, 62, 68, C.skin, S(6));
  o += path('M -2 -310 C -5 -380 70 -400 120 -350 C 100 -345 85 -330 70 -335 C 50 -320 20 -300 -2 -310 Z', C.hair, S(5));
  o += ell(98, -318, 9, 13, C.white, S(3)) + circ(101, -318, 5, OL);
  o += path('M 74 -342 L 108 -350', 'none', S(5));
  o += ell(108, -278, 9, 11, '#3a0d10', S(3));
  o += ell(40, -310, 12, 18, C.skin, S(4));
  // front arm with folder
  o += leg('60,-200 120,-130 165,-175', C.yel);
  if (folder) {
    o += g(rect(-70, -110, 140, 180, C.kraft, S(5)) + rect(-70, -110, 140, 22, C.kraftS, S(3)) + rect(-50, -70, 90, 6, C.kraftS) + rect(-50, -50, 70, 6, C.kraftS), 'translate(175,-200) rotate(-14)');
  }
  o += circ(160, -170, 22, C.skin, S(4));
  return o;
}

// Uncle bust. origin = head centre
function uncleBust({ pale = true, expr = 'shock', eyes = 'center' } = {}) {
  const skin = pale ? C.skinPale : C.skin;
  let o = '';
  o += path('M -330 700 C -320 360 -220 230 -110 210 L 110 210 C 220 230 320 360 330 700 Z', C.gray, S(6));
  o += path('M -70 210 L 0 330 L 70 210 Z', '#1a1c24', S(5));
  o += path('M -110 210 L -40 400 L -150 330 Z', C.grayS, S(5)) + path('M 110 210 L 40 400 L 150 330 Z', C.grayS, S(5));
  o += path('M -42 90 L -45 220 Q 0 245 45 220 L 42 90 Z', C.skinS, S(5));
  o += ell(-100, 10, 18, 28, skin, S(4)) + ell(100, 10, 18, 28, skin, S(4));
  o += ell(0, 0, 98, 122, skin, S(6));
  o += path('M -102 -10 C -115 -110 -60 -165 5 -162 C 70 -165 120 -110 102 -10 C 95 -60 80 -85 55 -92 C 20 -80 -20 -85 -60 -95 C -82 -82 -96 -50 -102 -10 Z', '#1d1714', S(5));
  // beard
  o += path('M -98 0 C -100 120 -45 170 0 172 C 45 170 100 120 98 0 C 85 50 70 62 40 58 C 20 48 -20 48 -40 58 C -70 62 -85 50 -98 0 Z', '#2a1f19', S(5));
  o += path('M -40 62 Q 0 40 40 62 Q 20 70 0 64 Q -20 70 -40 62 Z', '#2a1f19', S(4));
  const px = eyes === 'left' ? -8 : eyes === 'right' ? 8 : 0;
  if (expr === 'shock') {
    o += ell(-38, 0, 20, 22, C.white, S(4)) + ell(38, 0, 20, 22, C.white, S(4)) + circ(-38 + px, 0, 7, OL) + circ(38 + px, 0, 7, OL);
    o += path('M -64 -36 Q -42 -52 -16 -44', 'none', S(10)) + path('M 16 -44 Q 42 -52 64 -36', 'none', S(10));
    o += ell(0, 98, 16, 20, '#2a0b0b', S(4));
  } else {
    o += ell(-38, 4, 18, 14, C.white, S(4)) + ell(38, 4, 18, 14, C.white, S(4)) + circ(-38 + px, 5, 7, OL) + circ(38 + px, 5, 7, OL);
    o += path('M -64 -22 Q -40 -32 -16 -20', 'none', S(10)) + path('M 16 -20 Q 40 -32 64 -22', 'none', S(10));
    o += path('M -18 96 Q 0 90 18 96', 'none', S(5));
  }
  o += path('M -5 30 Q -12 58 4 60', 'none', S(4));
  // eye bags
  o += path('M -55 26 Q -38 34 -20 26', 'none', 'stroke="#8a6f62" stroke-width="3" fill="none"') + path('M 20 26 Q 38 34 55 26', 'none', 'stroke="#8a6f62" stroke-width="3" fill="none"');
  return o;
}

// Mom bust, scrubs, phone at ear. origin head centre
function momBust() {
  let o = '';
  o += path('M -300 700 C -290 350 -200 230 -100 205 L 100 205 C 200 230 290 350 300 700 Z', '#2f7f86', S(6));
  o += path('M -60 205 L 0 300 L 60 205 Z', '#1f5d63', S(5));
  o += path('M -40 90 L -42 215 Q 0 235 42 215 L 40 90 Z', C.skinS, S(5));
  o += circ(10, -150, 55, '#2a1a12', S(5)); // bun
  o += ell(-96, 10, 16, 26, '#d9a27a', S(4));
  o += ell(0, 0, 95, 115, '#d9a27a', S(6));
  o += path('M -104 40 C -125 -120 -40 -150 5 -148 C 80 -150 120 -100 100 -10 C 80 -70 40 -95 0 -96 C -40 -95 -80 -60 -104 40 Z', '#2a1a12', S(5));
  o += ell(-38, 10, 20, 16, C.white, S(4)) + ell(38, 10, 20, 16, C.white, S(4)) + circ(-36, 12, 7, OL) + circ(40, 12, 7, OL);
  o += path('M -62 -20 Q -40 -32 -16 -26', 'none', S(6)) + path('M 16 -26 Q 40 -32 62 -20', 'none', S(6));
  o += path('M -4 36 Q 0 46 6 40', 'none', S(4)) + path('M -18 76 Q 0 68 18 76', 'none', S(4));
  // phone + hand at right ear
  o += g(rect(-28, -70, 56, 120, '#14161d', S(5)), 'translate(112,10) rotate(12)');
  o += path('M 60 300 C 150 250 160 120 140 60 L 175 40 C 210 140 210 260 120 360 Z', '#2f7f86', S(5));
  o += ell(140, 50, 34, 40, '#d9a27a', S(4));
  // badge
  o += rect(-200, 330, 90, 55, '#e8e8e8', S(4)) + rect(-188, 345, 66, 8, '#888') + rect(-188, 362, 44, 8, '#888');
  return o;
}

// ---------- props ----------
function shelfUnit(x, y, w, h, rows, sd) {
  seed(sd);
  let o = rect(x, y, w, h, '#1a2746', S(6));
  const rh = h / rows;
  for (let r = 0; r < rows; r++) {
    const yy = y + r * rh;
    o += rect(x + 10, yy + 8, w - 20, rh - 26, '#0e1730');
    let cx = x + 18;
    while (cx < x + w - 50) {
      const t = rnd();
      if (t < 0.55) { // box
        const bw = R(70, 120), bh = R(rh * 0.45, rh * 0.7);
        if (cx + bw > x + w - 18) break;
        const col = ['#6b5a44', '#5e4f3d', '#7a6650', '#4d4234'][Math.floor(rnd() * 4)];
        o += rect(cx, yy + rh - 18 - bh, bw, bh, col, S(4)) + rect(cx + bw * 0.3, yy + rh - 18 - bh + bh * 0.3, bw * 0.4, bh * 0.18, '#d8ccb0', 'opacity="0.7"');
        cx += bw + R(4, 12);
      } else { // binders
        const n = 2 + Math.floor(rnd() * 4);
        for (let i = 0; i < n; i++) {
          const bw = R(24, 34), bh = R(rh * 0.6, rh * 0.75);
          if (cx + bw > x + w - 18) break;
          const col = ['#2f4a7a', '#7a2f2f', '#2f6a4a', '#6a5a2f', '#3b3b5a'][Math.floor(rnd() * 5)];
          o += rect(cx, yy + rh - 18 - bh, bw, bh, col, S(3)) + rect(cx + 5, yy + rh - 18 - bh * 0.4, bw - 10, 14, '#d8ccb0', 'opacity="0.6"');
          cx += bw + 2;
        }
        cx += R(6, 16);
      }
    }
    o += rect(x, yy + rh - 18, w, 18, '#24365e', S(4));
  }
  return o;
}
function phone(x, y, w, h, screen, rot = 0) {
  let o = rect(-w / 2, -h / 2, w, h, '#10131b', `rx="${w * 0.13}" ${S(6)}`);
  o += rect(-w / 2 + 14, -h / 2 + 14, w - 28, h - 28, '#000', `rx="${w * 0.1}"`);
  o += `<svg x="${-w / 2 + 14}" y="${-h / 2 + 14}" width="${w - 28}" height="${h - 28}" viewBox="0 0 ${w - 28} ${h - 28}"><rect width="100%" height="100%" rx="${w * 0.1}" fill="#000"/>${screen(w - 28, h - 28)}</svg>`;
  o += rect(-w * 0.15, -h / 2 + 22, w * 0.3, 20, '#000', 'rx="10"');
  return g(o, `translate(${x},${y}) rotate(${rot})`);
}
function statusBar(w) { return text(30, 44, '23:47', 24, '#fff', 'font-family="Poppins" font-weight="700"') + rect(w - 80, 26, 44, 20, 'none', 'stroke="#fff" stroke-width="3" rx="5"') + rect(w - 76, 30, 20, 12, '#fff'); }
function hand(x, y, s, rot, col = C.skin, sleeve = C.yel) {
  // generic hand grabbing a phone edge from below (left/right)
  let o = path('M -80 260 L -60 60 C -60 20 -20 0 20 10 L 70 30 C 95 40 95 70 70 80 L 40 90 L 60 260 Z', sleeve, S(5));
  o += path('M -50 70 C -60 0 -30 -60 10 -80 C 40 -95 70 -60 60 -20 L 50 40 C 40 70 -20 90 -50 70 Z', col, S(5));
  return g(o, `translate(${x},${y}) rotate(${rot}) scale(${s})`);
}
function door(x, y, w, h, col = '#2c2320', open = 0) {
  let o = rect(x - 16, y - 16, w + 32, h + 16, '#0c1224', S(6));
  o += rect(x, y, w, h, col, S(5));
  o += rect(x + 30, y + 40, w - 60, h * 0.35, 'none', `stroke="#1c1512" stroke-width="6"`) + rect(x + 30, y + h * 0.5, w - 60, h * 0.4, 'none', `stroke="#1c1512" stroke-width="6"`);
  o += circ(x + w - 40, y + h * 0.5, 14, '#b89a5a', S(4));
  return o;
}
function star(n, y0, y1, sd) { seed(sd); let o = ''; for (let i = 0; i < n; i++) o += circ(R(0, W), R(y0, y1), R(1, 3.2), '#fff', `opacity="${R(0.3, 0.9).toFixed(2)}"`); return o; }
function moon(x, y, r) { return glow(x, y, r * 3, 'cold', 0.35) + circ(x, y, r, '#f3f0dc') + circ(x + r * 0.45, y - r * 0.2, r * 0.95, '#0b1430'); }
function treeSil(x, y, s, col = '#060a15') {
  let o = path(`M 0 0 L -10 -300 L 10 -300 Z`, col);
  const br = (x0, y0, a, l, d) => { if (d == 0) return ''; const x1 = x0 + Math.cos(a) * l, y1 = y0 + Math.sin(a) * l; return line(x0, y0, x1, y1, col, d * 4) + br(x1, y1, a - 0.45 + R(-.2, .2), l * 0.72, d - 1) + br(x1, y1, a + 0.4 + R(-.2, .2), l * 0.7, d - 1); };
  o += br(0, -280, -Math.PI / 2, 140, 6);
  return g(o, `translate(${x},${y}) scale(${s})`);
}
function streetLamp(x, y, h, on = true) {
  let o = rect(x - 8, y - h, 16, h, '#0b0f1c') + path(`M ${x} ${y - h} Q ${x + 10} ${y - h - 40} ${x + 70} ${y - h - 40}`, 'none', 'stroke="#0b0f1c" stroke-width="12" fill="none"');
  o += path(`M ${x + 45} ${y - h - 45} L ${x + 100} ${y - h - 45} L ${x + 90} ${y - h - 25} L ${x + 55} ${y - h - 25} Z`, '#0b0f1c');
  if (on) o += glow(x + 72, y - h - 20, 150, 'warm', 0.55) + `<path d="M ${x + 55} ${y - h - 25} L ${x + 90} ${y - h - 25} L ${x + 260} ${y} L ${x - 110} ${y} Z" fill="url(#beam)" opacity="0.18"/>`;
  return o;
}
function car(x, y, s, { people = true, lights = true, col = '#8e97a8' } = {}) {
  let o = '';
  o += path('M -380 0 L -380 -90 Q -370 -130 -300 -140 L -200 -150 Q -120 -250 0 -255 L 120 -255 Q 200 -250 260 -160 L 360 -140 Q 400 -130 400 -80 L 400 0 Z', col, S(7));
  o += path('M -180 -155 Q -110 -235 -10 -238 L -10 -155 Z', '#152240', S(5)) + path('M 10 -238 L 110 -238 Q 180 -230 230 -155 L 10 -155 Z', '#152240', S(5));
  if (people) o += circ(-80, -185, 34, '#0a0f1d') + circ(110, -185, 38, '#0a0f1d');
  o += circ(-230, 0, 62, '#141821', S(7)) + circ(-230, 0, 30, '#6d7484', S(4)) + circ(250, 0, 62, '#141821', S(7)) + circ(250, 0, 30, '#6d7484', S(4));
  o += line(-370, -70, 390, -70, '#6c7485', 4);
  o += rect(-20, -110, 40, 8, '#555d6c');
  if (lights) o += ell(395, -95, 18, 12, '#fff6c8') + glow(430, -95, 140, 'warm', 0.7) + ell(-378, -95, 12, 14, '#ff3b2f') + glow(-390, -95, 70, 'redg', 0.7);
  return g(o, `translate(${x},${y}) scale(${s})`);
}
function polaroid(x, y, w, h, rot, inner, cap = '') {
  let o = rect(-w / 2, -h / 2, w, h, '#efe9dc', S(5)) + `<svg x="${-w / 2 + 24}" y="${-h / 2 + 24}" width="${w - 48}" height="${h - 120}" viewBox="0 0 ${w - 48} ${h - 120}" preserveAspectRatio="none">${inner(w - 48, h - 120)}</svg>` + rect(-w / 2 + 24, -h / 2 + 24, w - 48, h - 120, 'none', S(3));
  if (cap) o += text(0, h / 2 - 38, cap, 46, '#2a2a3a', 'font-family="Caveat" font-weight="700" text-anchor="middle"');
  return g(o, `translate(${x},${y}) rotate(${rot})`);
}
function house(x, y, s, { lit = true, door = false } = {}) {
  let o = '';
  o += rect(-360, -520, 720, 520, '#1b2949', S(7));
  for (let i = 0; i < 13; i++) o += line(-355, -500 + i * 40, 355, -500 + i * 40, '#16223e', 4);
  o += path('M -420 -500 L 0 -900 L 420 -500 Z', '#0f1830', S(7));
  // round attic window
  o += circ(0, -650, 70, '#0b1020', S(7));
  if (lit) o += glow(0, -650, 260, 'warm', 0.5) + circ(0, -650, 60, '#f2c45a') + line(0, -710, 0, -590, OL, 7) + line(-60, -650, 60, -650, OL, 7);
  else o += circ(0, -650, 60, '#0a0f1e') + line(0, -710, 0, -590, OL, 7) + line(-60, -650, 60, -650, OL, 7);
  // windows
  const win = (wx, wy) => rect(wx, wy, 150, 140, '#0a0f1e', S(6)) + line(wx + 75, wy, wx + 75, wy + 140, OL, 6) + line(wx, wy + 70, wx + 150, wy + 70, OL, 6);
  o += win(-290, -460) + win(140, -460) + win(-290, -230);
  // door
  o += rect(90, -260, 140, 260, door ? '#05070d' : '#2c2320', S(6));
  // porch
  o += rect(60, -290, 200, 24, '#24365e', S(5)) + rect(40, 0, 240, 20, '#24365e', S(4));
  return g(o, `translate(${x},${y}) scale(${s})`);
}
function ceilingPlanks(y0, y1, col = '#2a2420', sd = 3) { seed(sd); let o = rect(0, y0, W, y1 - y0, col); for (let x = 0; x < W; x += 110) o += line(x, y0, x + R(-10, 10), y1, '#1a1512', 5); return o; }
