// Episode 7 (final). base.js = ep5 helpers, base6.js = ep6 helpers.
const sala6 = SC.s08_sala, chave6 = SC.s19_chave;
for (const k of Object.keys(SC)) delete SC[k];
const inner = (s) => s.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
const limb = (pts, col, w) => `<polyline points="${pts}" fill="none" stroke="${OL}" stroke-width="${w + 12}" stroke-linejoin="round" stroke-linecap="round"/><polyline points="${pts}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const CR = '#8a9099', CRS = '#5d636c';
function creature({ eyesGlow = true } = {}) {
  let o = '';
  o += limb('-40,-520 -75,-260 -60,0', CRS, 34) + limb('40,-520 85,-260 70,0', CRS, 34);
  o += path('M -72 -990 Q -95 -760 -50 -520 L 50 -520 Q 95 -760 72 -990 Q 0 -1020 -72 -990 Z', CR, S(6));
  for (let i = 0; i < 5; i++) o += path(`M -50 ${-900 + i * 45} Q 0 ${-880 + i * 45} 50 ${-900 + i * 45}`, 'none', `stroke="${CRS}" stroke-width="5" fill="none"`);
  o += limb('-65,-965 -150,-650 -175,-300', CR, 26) + limb('65,-965 150,-650 175,-300', CR, 26);
  for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) o += limb(`${sx * 175},-300 ${sx * (170 + i * 12)},-200 ${sx * (160 + i * 18)},-130`, CR, 10);
  o += rect(-14, -1060, 28, 90, CR, S(4));
  o += ell(0, -1140, 72, 98, CR, S(6));
  if (eyesGlow) o += glow(-26, -1140, 60, 'cold', 0.6) + glow(26, -1140, 60, 'cold', 0.6);
  o += ell(-27, -1140, 15, 9, '#fff') + ell(27, -1140, 15, 9, '#fff');
  return o;
}
const clipBelow = (id, d) => `<defs><clipPath id="${id}"><path d="${d}"/></clipPath></defs>`;

SC.s01_trancada = () => {
  let o = inner(chave6()) + rect(0, 0, W, H, '#000', 'opacity="0.2"');
  o += g(girlBack({ phoneEar: false }), 'translate(560,2200) scale(1.6)');
  return svg(o, 0.6);
};
const hangScene = (dy, scale) => {
  let o = hatchPersp();
  o += clipBelow('cb', 'M 0 575 L 1220 515 L 1220 2168 L 0 2168 Z');
  o += `<g clip-path="url(#cb)">${g(creature(), `translate(620,${380 + dy}) rotate(180) scale(${scale})`)}</g>`;
  o += rect(0, 0, W, H, '#000', 'opacity="0.3"');
  return o;
};
SC.s02_sai_alcapao = () => svg(hangScene(-150, 0.85) + glow(610, 900, 500, 'cold', 0.1));
SC.s03_aranha = () => {
  let o = hangScene(420, 0.95);
  o += glow(597, 1590, 220, 'cold', 0.35);
  return svg(o);
};
SC.s04_desce = () => {
  let o = wall('#121b36');
  for (let i = 0; i < 12; i++) { const x = -100 + i * 120, y = 2168 - i * 150; o += path(`M ${x} ${y} L ${x + 120} ${y} L ${x + 120} ${y - 150} L ${x + 1400} ${y - 150} L ${x + 1400} ${y + 200} L ${x} ${y + 200} Z`, i % 2 ? '#2c231f' : '#332822', S(4)); }
  o += line(-40, 1900, 1300, 160, '#4a3628', 26) + line(-40, 1900, 1300, 160, OL, 4, 'opacity="0.6"');
  for (let i = 0; i < 9; i++) { const x = 40 + i * 140; o += line(x, 1900 - (x + 40) * 1.3, x, 2100 - (x + 40) * 1.3 + 60, '#3a2b20', 12); }
  o += path('M 900 470 L 1010 330 M 930 480 L 1040 345 M 960 490 L 1070 360', 'none', 'stroke="#e8dcc2" stroke-width="8" stroke-linecap="round" opacity="0.85"');
  o += fingers(1150, 230, -1, 0.9);
  o += rect(0, 0, W, H, '#000', 'opacity="0.3"');
  o += g(girlRun({ folder: false }), 'translate(560,1330) scale(-1.55,1.55)');
  return svg(o);
};
SC.s05_porao = () => {
  let o = wall('#131c37') + rect(0, 1750, W, 418, '#241d1a');
  o += path('M 0 0 L 1220 0 L 1220 260 L 0 1200 Z', '#2c231f', S(6));
  o += door(380, 760, 420, 990, '#2a211d');
  o += g(rect(-140, -20, 280, 30, '#5a4433', S(5)) + rect(-130, 10, 24, 300, '#4a3628', S(4)) + rect(106, 10, 24, 300, '#4a3628', S(4)) + rect(-130, -330, 24, 330, '#4a3628', S(4)) + rect(-130, -330, 260, 30, '#4a3628', S(4)), 'translate(780,1430) rotate(-28)');
  for (let i = 0; i < 9; i++) { const a = -0.9 + i * 0.2; o += line(820 + Math.cos(a) * 260, 1300 + Math.sin(a) * 260, 820 + Math.cos(a) * 360, 1300 + Math.sin(a) * 360, '#fff', 8, 'opacity="0.5"'); }
  o += path('M 900 1560 C 960 1500 1100 1480 1180 1540 L 1220 1640 L 1000 1680 Z', C.white, S(6)) + rect(1050, 1360, 170, 220, C.jeans, S(5));
  o += rect(0, 0, W, H, '#000', 'opacity="0.25"');
  return svg(o);
};
SC.s06_tio = () => {
  let o = wall('#0d1222') + rect(320, 300, 580, 1500, '#05070d', S(6)) + glow(610, 1100, 600, 'warm', 0.12);
  o += g(uncleBust({ pale: true, expr: 'shock', eyes: 'right' }), 'translate(560,1040) scale(2.35)');
  o += path('M 520 720 C 530 780 515 840 530 900 C 540 860 545 800 545 730 Z', '#b3201c', S(3)) + path('M 500 700 L 590 690', 'none', 'stroke="#b3201c" stroke-width="12" stroke-linecap="round"');
  o += path('M 860 1500 C 1000 1420 1150 1400 1260 1420 L 1260 1580 C 1150 1560 1000 1580 900 1640 Z', C.gray, S(7)) + ell(1220, 1500, 60, 70, C.skinPale, S(5));
  return svg(o);
};
SC.s07_silencio = () => svg(inner(sala6()) + rect(0, 0, W, H, '#000', 'opacity="0.25"'), 0.8);
SC.s08_luzes = () => svg(inner(sala6()) + `<rect width="${W}" height="${H}" fill="#ffd9a0" opacity="0.45" style="mix-blend-mode:screen"/>` + glow(60, 950, 260, 'warm', 0.9) + glow(610, 200, 700, 'warm', 0.5), 0.5);
SC.s08_apagam = () => svg(inner(sala6()) + rect(0, 0, W, H, '#000', 'opacity="0.7"'), 1);
SC.s09_cozinha = () => {
  let o = wall('#0b1020');
  o += rect(330, 420, 560, 1400, '#03050a', S(8));
  o += glow(800, 1250, 420, 'cold', 0.45) + rect(760, 900, 130, 700, '#1c2a3a', S(4));
  // woman-shaped silhouette with a bun
  o += circ(610, 760, 52, '#000') + ell(610, 860, 68, 84, '#000') + path('M 500 1820 C 510 1300 540 1000 560 960 L 660 960 C 680 1000 710 1300 720 1820 Z', '#000');
  o += path('M 560 1010 C 470 1150 450 1350 470 1600 L 500 1600 C 490 1350 510 1150 575 1040 Z', '#000') + path('M 660 1010 C 750 1150 770 1350 750 1600 L 720 1600 C 730 1350 710 1150 645 1040 Z', '#000');
  o += ell(586, 860, 13, 8, '#fff') + ell(634, 860, 13, 8, '#fff');
  o += rect(0, 1820, W, 348, '#1b1714');
  o += rect(0, 0, W, H, '#000', 'opacity="0.15"');
  return svg(o);
};
SC.s10_plantao = () => {
  let o = wall('#0d1222') + rect(0, 0, W, H, 'url(#vig)', 'opacity="0.5"') + glow(610, 900, 600, 'cold', 0.2);
  o += g(uncleBust({ pale: true, expr: 'calm', eyes: 'left' }), 'translate(610,1020) scale(2.4)');
  o += path('M 560 1700 C 570 1500 590 1380 600 1300 L 640 1300 C 640 1400 640 1550 660 1700 Z', C.gray, S(6)) + rect(598, 1170, 32, 150, C.skinPale, `rx="18" ${S(5)}`);
  return svg(o);
};
SC.s11_entende = () => {
  let o = rect(0, 0, W, H, '#2b211b') + rect(0, 0, W, H, '#000', 'opacity="0.3"');
  const old = (w, h) => `<svg viewBox="-300 -300 600 650" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice"><g filter="url(#sepia)">${rect(-300, -300, 600, 650, '#3d3a48')}${girlBust({ expr: 'scared', eyes: 'up', hood: '#b9cce6', hoodS: '#8ea4c4', hair: '#3a2a20' })}</g></svg>`;
  const now = (w, h) => `<svg viewBox="-300 -300 600 650" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice">${rect(-300, -300, 600, 650, '#1b2440')}${girlBust({ expr: 'neutral', eyes: 'left' })}</svg>`;
  o += polaroid(390, 820, 560, 660, -6, old, '2011');
  o += polaroid(830, 1420, 560, 660, 5, now, 'hoje');
  o += glow(610, 1100, 800, 'warm', 0.15);
  return svg(o);
};
SC.s12_convite = () => {
  let o = wall('#131c37') + rect(0, 1700, W, 468, '#241d1a');
  o += rect(310, 400, 600, 1320, '#1c1512', S(8)) + rect(340, 430, 540, 1290, '#000');
  o += fingers(560, 860, 1, 1.0).replace('<g ', '<g opacity="0.95" ');
  o += ell(560, 760, 14, 8, '#fff') + ell(620, 760, 14, 8, '#fff');
  o += path('M 260 1760 L 960 1760 L 1060 1960 L 160 1960 Z', '#6a4a30', S(6));
  o += text(610, 1895, 'BEM-VINDO', 92, '#e8d9b8', 'font-family="Poppins" font-weight="900" text-anchor="middle"');
  o += line(250, 1940, 970, 1790, C.red, 18) + glow(610, 1720, 400, 'warm', 0.18);
  o += rect(0, 0, W, H, '#000', 'opacity="0.2"');
  return svg(o);
};
SC.s13_coragem = () => {
  let o = wall('#0f1730') + glow(610, 900, 700, 'warm', 0.25);
  o += g(girlBust({ expr: 'brave', eyes: 'center' }), 'translate(610,1020) scale(2.6)');
  return svg(o);
};
SC.s14_grito = () => {
  let o = wall('#101a36');
  for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; o += line(610 + Math.cos(a) * 560, 1000 + Math.sin(a) * 560, 610 + Math.cos(a) * 900, 1000 + Math.sin(a) * 900, C.yel, 12, 'opacity="0.55"'); }
  o += glow(610, 1000, 700, 'warm', 0.4);
  o += g(girlBust({ expr: 'shout', eyes: 'center' }), 'translate(610,1020) scale(2.6)');
  return svg(o);
};
SC.s15_treme = () => {
  let o = night(77) + moon(1000, 260, 52) + ground(1650);
  o += g(house(0, 0, 1.45, { lit: false, door: false }), 'translate(610,1700)');
  for (let i = 0; i < 6; i++) o += `<path d="M ${610 - 140 - i * 70} ${700 - i * 90} Q 610 ${560 - i * 120} ${610 + 140 + i * 70} ${700 - i * 90}" fill="none" stroke="#ffd0c8" stroke-width="10" opacity="${0.6 - i * 0.09}"/>`;
  o += path('M 220 1040 L 260 1080 L 240 1110 L 290 1150 M 960 1050 L 920 1100 L 950 1130', 'none', 'stroke="#cfe0ff" stroke-width="5"');
  o += rect(0, 0, W, H, '#020510', 'opacity="0.2"');
  return svg(o);
};
SC.s16_fecha = () => {
  let o = wall('#0f1730') + ceilingPlanks(0, H, '#251f1c', 7) + rect(0, 0, W, H, '#000', 'opacity="0.35"');
  o += rect(310, 600, 600, 600, '#120e0c', S(8)) + rect(330, 620, 560, 560, '#3a302a', S(6)) + rect(380, 670, 460, 460, 'none', 'stroke="#2a221d" stroke-width="8"');
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; o += line(610 + Math.cos(a) * 420, 900 + Math.sin(a) * 420, 610 + Math.cos(a) * 560, 900 + Math.sin(a) * 560, '#fff', 10, 'opacity="0.55"'); }
  seed(5); for (let i = 0; i < 140; i++) o += circ(R(250, 970), R(1150, 1700), R(2, 6), '#d8ccb0', `opacity="${R(0.2, 0.6).toFixed(2)}"`);
  return svg(o);
};
SC.s17_sirenes = () => {
  let o = night(78) + ground(1650);
  o += g(house(0, 0, 1.2, { lit: false, door: true }), 'translate(610,1660)');
  o += rect(0, 0, W, H, '#020510', 'opacity="0.2"');
  o += glow(250, 1500, 700, 'redg', 0.55) + `<ellipse cx="980" cy="1500" rx="700" ry="700" fill="#3a6aff" opacity="0.35" filter="url(#blur70)"/>`;
  o += g(car(0, 0, 1, { people: false, lights: true, col: '#e8ecf2' }) + rect(-120, -290, 100, 40, '#ff3b2f', S(4)) + rect(20, -290, 100, 40, '#3a6aff', S(4)), 'translate(610,1950) scale(1.2)');
  return svg(o);
};
SC.s18_fotos = () => {
  let o = rect(0, 0, W, H, '#0c0f1b');
  o += path(`M 0 900 L 610 120 L ${W} 900 L ${W} ${H} L 0 ${H} Z`, '#1a1614');
  for (let i = -4; i <= 4; i++) o += line(610, 120, 610 + i * 200, H, '#0c0a09', 26);
  o += circ(610, 560, 130, '#0a1430', S(8)) + moon(640, 540, 30) + glow(610, 560, 300, 'cold', 0.5);
  o += `<path d="M 480 620 L 740 620 L 980 2168 L 240 2168 Z" fill="#cfe0ff" opacity="0.08"/>`;
  seed(18); for (let i = 0; i < 9; i++) { const t = i / 9, x = 610 + (i % 2 ? 40 : -40) * (1 - t * 0.5), y = 820 + i * 150; o += ell(x, y, 16 + i * 2, 40 + i * 5, '#000', 'opacity="0.55"'); }
  const box = (x, y, s) => { let b = rect(-170, -120, 340, 200, '#6b5a44', S(5)); seed(x); for (let k = 0; k < 8; k++) b += g(rect(-45, -55, 90, 105, '#efe9dc', S(3)) + rect(-35, -45, 70, 70, ['#3b4a66', '#4a3b55', '#2f4a3a'][k % 3]), `translate(${R(-120, 120)},${R(-170, -110)}) rotate(${R(-30, 30)})`); return g(b, `translate(${x},${y}) scale(${s})`); };
  o += box(200, 1700, 1.3) + box(1000, 1650, 1.2) + box(260, 2050, 1.5) + box(980, 2050, 1.4);
  o += rect(0, 0, W, H, '#000', 'opacity="0.15"');
  return svg(o);
};
SC.s19_mudanca = () => {
  let o = `<defs><linearGradient id="dawn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b3d75"/><stop offset="0.6" stop-color="#e89a7a"/><stop offset="1" stop-color="#f7cf8a"/></linearGradient></defs>`;
  o += rect(0, 0, W, 1500, 'url(#dawn)') + circ(900, 1350, 140, '#ffe6a8', 'opacity="0.9"');
  o += rect(0, 1450, W, 720, '#3c5a3a') + rect(0, 1450, W, 40, '#577a50');
  o += g(rect(-430, -420, 860, 420, '#e9dcc4', S(7)) + path('M -480 -400 L 0 -700 L 480 -400 Z', '#a8503a', S(7)) + rect(-330, -320, 180, 160, '#9fc4e8', S(6)) + rect(150, -320, 180, 160, '#9fc4e8', S(6)) + rect(-60, -260, 120, 260, '#6a4a30', S(6)), 'translate(610,1500)');
  o += treeSil(100, 1500, 1.2, '#2a3a28');
  const cbox = (x, y, s, r) => g(rect(-100, -80, 200, 160, C.kraft, S(5)) + line(-100, -40, 100, -40, C.kraftS, 6) + text(0, 30, 'QUARTO', 32, '#5a3a1a', 'font-family="Poppins" font-weight="800" text-anchor="middle"'), `translate(${x},${y}) rotate(${r}) scale(${s})`);
  o += cbox(260, 1800, 1.5, -4) + cbox(900, 1850, 1.6, 5) + cbox(560, 1950, 1.4, -2);
  return svg(o, 0.5);
};
const lyingGirl = (expr, eyes) => {
  let o = rect(0, 0, W, H, '#1b2440') + rect(0, 0, W, 420, '#161d33');
  o += rect(60, 1100, 1100, 900, '#d9dbe6', `rx="40" ${S(7)}`);
  o += g(girlBust({ expr, eyes }), 'translate(560,1260) rotate(-90) scale(1.6)');
  o += path(`M 40 1450 C 400 1380 800 1400 1180 1450 L 1180 2100 L 40 2100 Z`, '#7a4a8a', S(7));
  for (let i = 0; i < 4; i++) o += path(`M ${120 + i * 260} 1520 Q ${200 + i * 260} 1620 ${140 + i * 260} 1760`, 'none', 'stroke="#5e3a6a" stroke-width="8" fill="none"');
  o += rect(0, 0, W, H, '#000', 'opacity="0.35"');
  return o;
};
SC.s20_primeira_noite = () => svg(lyingGirl('closed', 'center'));
SC.s21_toc = () => {
  let o = rect(0, 0, W, H, '#0c1124') + ceilingPlanks(0, 1300, '#141a30', 4) + rect(0, 0, W, H, '#000', 'opacity="0.35"');
  o += toc(320, 520, 170, -10) + toc(860, 760, 170, 8) + toc(480, 1060, 170, -4);
  for (const [x, y] of [[320, 470], [860, 710], [480, 1010]]) o += circ(x, y, 200, 'none', 'stroke="#fff" stroke-width="6" opacity="0.25"');
  return svg(o);
};
SC.s22_fim = () => svg(lyingGirl('brave', 'up'));
SC.capa = () => {
  let o = hangScene(-430, 1.0) + glow(620, 1100, 320, 'cold', 0.45) + glow(593, 1090, 70, 'cold', 0.9) + glow(647, 1090, 70, 'cold', 0.9) + ell(593, 1083, 17, 10, '#fff') + ell(647, 1083, 17, 10, '#fff');
  return svg(o);
};
