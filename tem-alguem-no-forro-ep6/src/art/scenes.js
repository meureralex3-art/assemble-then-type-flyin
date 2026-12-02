// Episode 6 scenes. base.js (episode 5) provides the helpers; its scenes are dropped here.
for (const k of Object.keys(SC)) delete SC[k];
const DESAT = `<filter id="desat"><feColorMatrix type="matrix" values="0.25 0.5 0.1 0 0.02  0.25 0.5 0.1 0 0.04  0.3 0.55 0.15 0 0.09  0 0 0 1 0"/></filter>`;
const flash = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${DEFS}<defs>${DESAT}</defs><g filter="url(#desat)">${svg(inner).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')}</g><rect width="${W}" height="${H}" fill="#000" opacity="0.15"/></svg>`;
const night = (sd) => rect(0, 0, W, H, 'url(#sky)') + star(90, 0, 1000, sd);
const ground = (y) => rect(0, y, W, H - y, '#0b1120') + rect(0, y, W, 40, '#1a2540');
const waves = (x, y, n, col = '#cfe0ff', op = 0.55) => { let o = ''; for (let i = 0; i < n; i++) { const r = 120 + i * 70; o += `<path d="M ${x - r} ${y + r * 0.35} Q ${x} ${y + r * 1.1} ${x + r} ${y + r * 0.35}" fill="none" stroke="${col}" stroke-width="9" stroke-linecap="round" opacity="${(op * (1 - i / (n + 1))).toFixed(2)}"/>`; } return o; };
const windshield = (outside) => {
  let o = outside;
  o += path(`M 0 0 L 170 0 L 60 1150 L 0 1180 Z`, '#05080f', S(6)) + path(`M ${W} 0 L ${W - 170} 0 L ${W - 60} 1150 L ${W} 1180 Z`, '#05080f', S(6));
  o += rect(0, 0, W, 70, '#05080f');
  o += path(`M -40 1150 C 300 1060 900 1040 1260 1080 L 1260 ${H} L -40 ${H} Z`, '#151a26', S(8));
  o += path(`M 0 1230 C 400 1140 900 1120 1220 1150`, 'none', 'stroke="#2a3245" stroke-width="10" fill="none"');
  o += rect(560, 70, 100, 40, '#0b0f18', S(4));
  return o;
};
const hatchPersp = () => {
  // hallway ceiling seen from below at an angle, hatch open, ladder down to the floor
  let o = rect(0, 0, W, H, '#0e1528');
  o += path(`M 0 0 L ${W} 0 L ${W} 700 L 0 900 Z`, '#1d1916');
  seed(61); for (let x = -200; x < W + 200; x += 120) o += line(x, 0, x + 60, 820, '#141110', 6);
  o += path(`M ${W} 700 L ${W} ${H} L 860 1900 L 860 1000 Z`, '#18264a') + path(`M 0 900 L 0 ${H} L 300 2000 L 300 1050 Z`, '#16234a');
  o += path(`M 0 ${H} L ${W} ${H} L ${W} 1950 L 0 2050 Z`, '#2a211c');
  o += door(940, 1180, 160, 600, '#2a211d');
  // opening
  o += path('M 380 260 L 820 220 L 860 520 L 400 580 Z', '#000', S(8));
  // hanging trapdoor
  o += path('M 400 580 L 860 520 L 880 640 L 410 710 Z', '#3a302a', S(6));
  // ladder
  const L = [[470, 600, 330, 2050], [760, 560, 900, 2010]];
  for (const [x1, y1, x2, y2] of L) o += line(x1, y1, x2, y2, '#5a4636', 30) + line(x1, y1, x2, y2, OL, 4, 'opacity="0.5"');
  for (let k = 1; k < 9; k++) { const t = k / 9; const ax = 470 + (330 - 470) * t, ay = 600 + (2050 - 600) * t, bx = 760 + (900 - 760) * t, by = 560 + (2010 - 560) * t; o += line(ax, ay, bx, by, '#6b5442', 18 + t * 10); }
  return o;
};
const fingers = (x, y, dir, s = 1) => {
  // long grey fingers curling over an edge. dir=1 points right, -1 left
  let o = '';
  for (let i = 0; i < 4; i++) {
    const yy = i * 42, len = 150 + (i == 1 || i == 2 ? 40 : 0);
    o += path(`M 0 ${yy} C ${len * 0.5} ${yy - 10} ${len * 0.9} ${yy - 4} ${len} ${yy + 22} C ${len + 6} ${yy + 34} ${len - 10} ${yy + 40} ${len - 18} ${yy + 30} C ${len * 0.8} ${yy + 22} ${len * 0.4} ${yy + 26} 0 ${yy + 30} Z`, '#8d939c', S(5));
    o += path(`M ${len - 8} ${yy + 22} L ${len + 18} ${yy + 44}`, 'none', 'stroke="#d9dde2" stroke-width="5" stroke-linecap="round"');
  }
  return g(o, `translate(${x},${y}) scale(${dir * s},${s})`);
};

SC.s01_casa_porta = () => {
  let o = night(71) + moon(1000, 260, 52) + ground(1650);
  o += treeSil(80, 1660, 1.6) + treeSil(1150, 1660, 1.5);
  o += g(house(0, 0, 1.45, { lit: false, door: true }), 'translate(610,1700)');
  o += path('M 742 1324 L 941 1324 L 1060 1700 L 700 1700 Z', '#ffe9b0', 'opacity="0.05"');
  o += rect(0, 0, W, H, '#020510', 'opacity="0.25"');
  o += streetLamp(1100, 1700, 800, false);
  return svg(o);
};
SC.s02_tio_lanterna = () => {
  let o = dashboard() + rect(0, 0, W, H, '#000', 'opacity="0.3"');
  o += glow(610, 900, 600, 'cold', 0.25);
  o += g(uncleBust({ pale: false, expr: 'calm', eyes: 'right' }), 'translate(560,1000) scale(2.4)');
  // flashlight in his hand
  o += g(rect(-60, -230, 120, 330, '#20232b', `rx="18" ${S(6)}`) + rect(-80, -290, 160, 80, '#2d313b', `rx="14" ${S(6)}`) + ell(0, -290, 70, 16, '#fff6d0', S(4)) + ell(0, 30, 95, 80, C.skin, S(6)), 'translate(980,1700) rotate(-18)');
  return svg(o);
};
SC.s03_luz_casa = () => {
  let out = night(72) + ground(1170) + g(house(0, 0, 1.15, { lit: false, door: true }), 'translate(610,1180)');
  out += glow(440, 560, 110, 'warm', 0.95) + circ(440, 560, 14, '#fff6d0');
  out += rect(0, 0, W, H, '#020510', 'opacity="0.25"');
  return svg(windshield(out));
};
SC.s04_relogio = () => {
  let o = rect(0, 0, W, H, '#070b16');
  o += path(`M -40 600 C 300 520 900 500 1260 540 L 1260 ${H} L -40 ${H} Z`, '#141925', S(8));
  o += g(rect(-430, -200, 860, 400, '#04070d', `rx="40" ${S(8)}`) + glow(0, 0, 420, 'cold', 0.45) + text(0, 95, '00:41', 290, '#8fd0ff', 'font-family="Poppins" font-weight="800" text-anchor="middle"'), 'translate(610,1150)');
  o += circ(280, 1650, 120, '#0d111b', S(6)) + circ(940, 1650, 120, '#0d111b', S(6)) + line(280, 1650, 330, 1570, '#ff5a3a', 8) + line(940, 1650, 890, 1580, '#ff5a3a', 8);
  return svg(o);
};
SC.s05_pisca = () => {
  let o = night(73) + moon(1020, 220, 48);
  o += g(house(0, 0, 1.6, { lit: false, door: true }), 'translate(610,1900)');
  o += glow(610, 860, 380, 'cold', 0.9) + circ(610, 860, 96, '#e8f4ff') + line(610, 764, 610, 956, OL, 11) + line(514, 860, 706, 860, OL, 11);
  o += rect(0, 0, W, H, '#020510', 'opacity="0.2"');
  return svg(o);
};
SC.s06_foto_tio = () => {
  let o = rect(0, 0, W, H, '#060a14') + glow(610, 1100, 700, 'cold', 0.35);
  const scr = (w, h) => {
    let s = rect(0, 0, w, h, '#0b0d14') + statusBar(w) + text(w / 2, 100, 'Foto', 30, '#fff', 'font-family="Poppins" font-weight="700" text-anchor="middle"');
    s += `<svg x="20" y="140" width="${w - 40}" height="${h - 300}" viewBox="0 0 600 900" preserveAspectRatio="xMidYMid slice">` + rect(0, 0, 600, 900, '#1b2440');
    s += rect(0, 0, 600, 900, '#2a211c') + rect(60, 60, 480, 780, '#1b2440');
    s += line(150, 900, 230, 60, '#5a4636', 26) + line(450, 900, 370, 60, '#5a4636', 26);
    for (let k = 1; k < 6; k++) { const y = 60 + k * 150; s += line(150 + (230 - 150) * (1 - y / 900) - 10, y, 450 - (450 - 370) * (1 - y / 900) + 10, y, '#6b5442', 16); }
    s += g(uncleBust({ pale: true, expr: 'shock', eyes: 'center' }), 'translate(300,560) scale(0.75)');
    s += glow(300, 700, 300, 'warm', 0.3) + rect(0, 0, 600, 60, '#000') + rect(0, 840, 600, 60, '#000') + rect(0, 0, 60, 900, '#000') + rect(540, 0, 60, 900, '#000');
    s += rect(0, 0, 600, 900, '#000', 'opacity="0.2"') + `</svg>`;
    return s;
  };
  o += phone(610, 1180, 600, 1180, scr, 3);
  o += hand(400, 1600, 1.4, -20) + hand(830, 1620, 1.4, 25);
  return svg(o);
};
SC.s07_corre_casa = () => {
  let o = night(74) + moon(200, 260, 48) + ground(1500);
  o += g(house(0, 0, 0.8, { lit: false, door: true }), 'translate(900,1520)');
  o += treeSil(100, 1520, 1.3);
  o += rect(0, 0, W, H, '#020510', 'opacity="0.2"');
  o += line(60, 1500, 300, 1500, '#9fb4e8', 6, 'opacity="0.5"') + line(30, 1620, 260, 1620, '#9fb4e8', 6, 'opacity="0.4"');
  o += g(girlRun({ folder: false }), 'translate(520,1640) scale(1.7)');
  return svg(o);
};
SC.s08_sala = () => {
  let o = wall('#131d38') + rect(0, 1600, W, 568, '#241d1a');
  for (let x = 0; x < W; x += 160) o += line(x, 1600, x - 80, H, '#1a1513', 5);
  // window with moonlight
  o += rect(120, 420, 360, 520, '#0b1430', S(7)) + line(300, 420, 300, 940, OL, 8) + line(120, 680, 480, 680, OL, 8) + moon(380, 520, 34);
  o += `<path d="M 120 940 L 480 940 L 700 1900 L 200 1900 Z" fill="#cfe0ff" opacity="0.07"/>`;
  // framed photos
  o += rect(560, 520, 130, 160, '#d8ccb0', S(5)) + rect(575, 535, 100, 130, '#3b4a66') + rect(720, 560, 110, 130, '#d8ccb0', S(5)) + rect(733, 573, 84, 104, '#4a3b55');
  // staircase going up on the right
  for (let i = 0; i < 9; i++) o += rect(860 + i * 40, 1600 - (i + 1) * 110, 400, 110, i % 2 ? '#2c231f' : '#332822', S(4));
  o += line(860, 1500, 1220, 560, '#1a1412', 14);
  // sofa
  o += rect(140, 1300, 620, 220, '#2f3c5c', `rx="30" ${S(7)}`) + rect(100, 1380, 700, 200, '#36456a', `rx="40" ${S(7)}`) + rect(140, 1580, 40, 50, '#111') + rect(720, 1580, 40, 50, '#111');
  // floor lamp off
  o += line(60, 1620, 60, 1000, '#111', 10) + path('M 0 1000 L 120 1000 L 95 900 L 25 900 Z', '#2b2f3a', S(5));
  // dust motes
  seed(81); for (let i = 0; i < 120; i++) o += circ(R(150, 650), R(950, 1850), R(1.5, 3.5), '#e8f0ff', `opacity="${R(0.15, 0.5).toFixed(2)}"`);
  o += rect(0, 0, W, H, '#000', 'opacity="0.3"');
  return svg(o);
};
SC.s09_alcapao_aberto = () => {
  let o = hatchPersp();
  o += `<path d="M 560 1980 L 640 1990 L 860 380 L 380 420 Z" fill="url(#beam)" opacity="0.55"/>`;
  o += g(rect(-50, -110, 100, 220, '#20232b', `rx="14" ${S(5)}`) + ell(0, -110, 55, 14, '#fff6d0', S(3)), 'translate(600,1990) rotate(-80)');
  o += glow(560, 1990, 160, 'warm', 0.7);
  o += rect(0, 0, W, H, '#000', 'opacity="0.2"');
  return svg(o);
};
const bedroom = () => {
  let o = wall('#1b2440') + rect(0, 0, W, 420, '#161d33');
  seed(91); for (let i = 0; i < 14; i++) { const x = R(80, 1140), y = R(60, 380), r = R(10, 18); o += path(`M ${x} ${y - r} L ${x + r * 0.3} ${y - r * 0.3} L ${x + r} ${y} L ${x + r * 0.3} ${y + r * 0.3} L ${x} ${y + r} L ${x - r * 0.3} ${y + r * 0.3} L ${x - r} ${y} L ${x - r * 0.3} ${y - r * 0.3} Z`, '#d8f7c0', 'opacity="0.55"'); }
  o += rect(820, 520, 300, 400, '#0b1430', S(6)) + moon(980, 640, 36) + line(970, 520, 970, 920, OL, 7);
  o += rect(0, 1650, W, 520, '#2a2a3a');
  return o;
};
const toc = (x, y, s, rot) => text(x, y, 'TOC', s, '#ffffff', `font-family="Poppins" font-weight="900" text-anchor="middle" transform="rotate(${rot} ${x} ${y})" opacity="0.9" stroke="${OL}" stroke-width="4" paint-order="stroke"`);
SC.s10_lembra = () => {
  let o = bedroom();
  o += toc(300, 220, 110, -10) + toc(700, 300, 90, 8) + toc(500, 120, 70, -4);
  for (let i = 0; i < 3; i++) o += circ([300, 700, 500][i], [190, 270, 95][i], [140, 110, 90][i], 'none', 'stroke="#fff" stroke-width="5" opacity="0.25"');
  o += g(girlBust({ expr: 'neutral', eyes: 'up' }), 'translate(560,1180) scale(2.3)');
  return flash(o);
};
SC.s11_pode_entrar = () => {
  let o = bedroom();
  o += toc(840, 250, 110, 12);
  o += g(girlBust({ expr: 'calm', eyes: 'up' }), 'translate(500,1200) scale(2.3)');
  // raised arm knocking on the ceiling/wall
  o += path('M 760 1700 C 900 1500 940 900 900 520 L 1030 500 C 1080 900 1030 1500 900 1760 Z', C.yel, S(7));
  o += circ(960, 470, 85, C.skin, S(7)) + path('M 900 440 L 1020 440 M 900 480 L 1020 480', 'none', 'stroke="#c58a62" stroke-width="5"');
  return flash(o);
};
SC.s12_dormindo = () => {
  let o = bedroom() + rect(0, 0, W, H, '#000', 'opacity="0.3"');
  o += rect(60, 1100, 1100, 900, '#d9dbe6', `rx="40" ${S(7)}`);
  o += g(girlBust({ expr: 'closed' }), 'translate(560,1260) rotate(-90) scale(1.6)');
  o += path(`M 40 1450 C 400 1380 800 1400 1180 1450 L 1180 2100 L 40 2100 Z`, '#3b5a9a', S(7));
  for (let i = 0; i < 4; i++) o += path(`M ${120 + i * 260} 1520 Q ${200 + i * 260} 1620 ${140 + i * 260} 1760`, 'none', 'stroke="#2d4677" stroke-width="8" fill="none"');
  o += text(820, 960, 'z', 90, '#cfe0ff', 'font-family="Poppins" font-weight="800" opacity="0.6"') + text(900, 860, 'z', 70, '#cfe0ff', 'font-family="Poppins" font-weight="800" opacity="0.45"');
  return flash(o);
};
SC.s13_voz_tio = () => svg(hatchScene(1.4, false) + waves(610, 1000, 5));
SC.s14_desconhecido = () => {
  let o = hatchPersp() + rect(0, 0, W, H, '#000', 'opacity="0.6"');
  o += glow(610, 1150, 650, 'cold', 0.5);
  o += phone(610, 1150, 560, 1120, callScreen('Desconhecido', 'chamando…'), -5);
  o += hand(420, 1620, 1.3, -20) + hand(820, 1630, 1.3, 20);
  return svg(o);
};
SC.s15_porao = () => {
  let o = rect(0, 0, W, H, '#0a0d16');
  seed(15); for (let r = 0; r < 26; r++) for (let c = -1; c < 9; c++) o += rect(c * 150 + (r % 2) * 75, r * 85, 144, 79, ['#1a1416', '#1e1719', '#171214'][Math.floor(rnd() * 3)]);
  // stairs and door top left
  for (let i = 0; i < 6; i++) o += rect(-60 + i * 70, 200 + i * 120, 400, 120, '#120e0d', S(4));
  o += rect(40, 40, 260, 180, '#2a211d', S(6)) + rect(60, 60, 220, 140, '#000', 'opacity="0.5"') + glow(170, 210, 160, 'warm', 0.25);
  o += rect(0, 0, W, H, '#000', 'opacity="0.35"');
  o += glow(760, 1150, 520, 'cold', 0.55);
  o += g(uncleBust({ pale: true, expr: 'shock', eyes: 'left' }), 'translate(560,1000) scale(2.4)');
  o += g(rect(-28, -70, 56, 120, '#14161d', S(5)) + glow(0, 0, 60, 'cold', 0.8), 'translate(830,1020) rotate(14) scale(2.4)');
  o += ell(860, 1130, 85, 95, C.skinPale, S(6));
  return svg(o);
};
SC.s16_voz_mae = () => svg(hatchScene(1.4, true) + waves(610, 1000, 7, '#ffd0c8', 0.6) + tint('#5a1020', 0.35));
SC.s17_propria_voz = () => {
  let o = hatchPersp() + rect(0, 0, W, H, '#000', 'opacity="0.55"');
  o += glow(610, 1000, 700, 'cold', 0.3);
  o += g(girlBust({ expr: 'scared', eyes: 'up', tears: true }), 'translate(610,1120) scale(2.55)');
  o += waves(610, 120, 4, '#fff', 0.35);
  return svg(o);
};
SC.s18_maos = () => {
  let o = hatchScene(1.4, true);
  o += fingers(345, 720, -1, 1.2) + fingers(875, 760, 1, 1.25);
  o += glow(610, 900, 300, 'redg', 0.15);
  return svg(o);
};
SC.s19_chave = () => {
  let o = wall('#101830') + rect(0, 1800, W, 368, '#241d1a');
  o += door(260, 300, 700, 1500, '#3a2b24');
  o += g(rect(-60, -110, 120, 220, '#b89a5a', `rx="16" ${S(6)}`) + circ(0, -30, 22, '#3a2b14') + rect(-8, -30, 16, 60, '#3a2b14'), 'translate(860,1120)');
  // key turning
  o += g(rect(-10, -40, 20, 110, '#c9ced6', S(4)) + circ(0, -100, 60, '#c9ced6', S(5)) + circ(0, -100, 22, '#3a2b14'), 'translate(860,1080) rotate(70)');
  o += `<path d="M 940 960 A 140 140 0 0 1 990 1160" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity="0.8"/><path d="M 990 1160 L 1010 1110 L 960 1130 Z" fill="#fff" opacity="0.8"/>`;
  o += line(210, 500, 210, 1650, '#cfe0ff', 8, 'opacity="0.4"') + line(170, 650, 170, 1500, '#cfe0ff', 8, 'opacity="0.3"');
  o += rect(0, 0, W, H, '#000', 'opacity="0.25"');
  return svg(o);
};
SC.capa = () => {
  let o = hatchScene(1.4, true);
  o += fingers(345, 720, -1, 1.25) + fingers(875, 760, 1, 1.3);
  o += glow(610, 870, 260, 'redg', 0.55) + ell(560, 870, 20, 12, '#fff') + ell(660, 870, 20, 12, '#fff');
  return svg(o);
};
