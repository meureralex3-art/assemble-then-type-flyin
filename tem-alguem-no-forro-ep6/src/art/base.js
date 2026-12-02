const SC = {};
const wall = (col = '#121e3b') => rect(0, 0, W, H, col);
const archiveBg = (dark = 0) => {
  let o = wall('#101a34');
  o += shelfUnit(-40, 300, 420, 1500, 6, 11) + shelfUnit(400, 260, 420, 1540, 6, 12) + shelfUnit(840, 300, 420, 1500, 6, 13);
  o += rect(0, 1780, W, H - 1780, 'url(#floor)');
  if (dark) o += rect(0, 0, W, H, '#02040a', `opacity="${dark}"`);
  return o;
};

SC.s01_arquivo_costas = () => {
  let o = archiveBg();
  o += line(610, 0, 610, 180, '#000', 5) + glow(610, 220, 380, 'warm', 0.45) + ell(610, 215, 34, 44, '#ffeaa8', S(4));
  o += rect(0, 0, W, H, '#000', 'opacity="0.25"');
  // the shadow on the shelves: much taller than her
  o += path('M 540 1780 C 470 1300 430 900 520 640 C 560 540 660 540 700 640 C 790 900 760 1300 690 1780 Z', '#000', 'opacity="0.35" filter="url(#blur20)"');
  o += g(girlBack({ phoneEar: true }), 'translate(610,1950) scale(1.75)');
  return svg(o);
};
SC.s02_lampada = () => {
  let o = wall('#0f1830') + ceilingPlanks(0, 240, '#1a2440');
  o += line(610, 240, 610, 900, '#05070c', 8);
  o += rect(580, 880, 60, 60, '#3a3a3a', S(5));
  o += glow(610, 1060, 700, 'warm', 0.85);
  o += path('M 610 940 C 520 960 500 1070 545 1130 C 565 1160 575 1180 580 1210 L 640 1210 C 645 1180 655 1160 675 1130 C 720 1070 700 960 610 940 Z', '#fff6cf', S(5));
  o += path('M 590 1210 L 590 1150 L 605 1170 L 615 1150 L 630 1170 L 630 1210', 'none', 'stroke="#b38a3a" stroke-width="4" fill="none"');
  o += rect(585, 1210, 50, 40, '#8d8d8d', S(4));
  o += shelfUnit(-120, 1300, 520, 900, 3, 21) + shelfUnit(820, 1300, 520, 900, 3, 22);
  return svg(o);
};
SC.s02_lampada_off = () => {
  let o = wall('#060a16') + ceilingPlanks(0, 240, '#0b1122');
  o += line(610, 240, 610, 900, '#020306', 8) + rect(580, 880, 60, 60, '#1a1a1a', S(5));
  o += path('M 610 940 C 520 960 500 1070 545 1130 C 565 1160 575 1180 580 1210 L 640 1210 C 645 1180 655 1160 675 1130 C 720 1070 700 960 610 940 Z', '#2b2e38', S(5));
  o += rect(585, 1210, 50, 40, '#333', S(4));
  o += shelfUnit(-120, 1300, 520, 900, 3, 21) + shelfUnit(820, 1300, 520, 900, 3, 22) + rect(0, 1250, W, 918, '#000', 'opacity="0.7"');
  return svg(o);
};
SC.s03_lanterna = () => {
  let o = archiveBg(0.55);
  o += rect(300, 600, 620, 1200, '#0b1226');
  o += door(390, 720, 440, 1060, '#3a2b24');
  o += `<path d="M 560 2168 L 660 2168 L 1200 300 L 20 300 Z" fill="url(#beam)" opacity="0.6"/>`;
  o += glow(610, 1150, 520, 'warm', 0.35);
  o += rect(0, 0, W, H, '#000', 'opacity="0.15"');
  o += hand(610, 2060, 1.3, 0, C.skin, C.yel);
  o += g(rect(-70, -130, 140, 260, '#10131b', `rx="18" ${S(5)}`) + circ(-30, -95, 14, '#fff8dc') + glow(-30, -95, 90, 'warm', 0.9), 'translate(610,1930)');
  return svg(o);
};
SC.s04_poeira = () => {
  let o = wall('#0c1530');
  o += g(shelfUnit(0, 0, 900, 1800, 5, 41), 'translate(160,560)');
  o += rect(0, 0, W, 560, '#050913');
  o += `<path d="M 900 2168 L 1200 2168 L 600 0 L 200 0 Z" fill="url(#beam)" opacity="0.35"/>`;
  seed(44); for (let i = 0; i < 320; i++) o += circ(R(150, 1100), R(450, 2100), R(1.5, 4.5), '#fff3d0', `opacity="${R(0.25, 0.85).toFixed(2)}"`);
  // claw marks on the top boxes
  o += path('M 520 590 L 600 660 M 545 575 L 630 650 M 570 565 L 655 638', 'none', 'stroke="#c9b48a" stroke-width="7" stroke-linecap="round" opacity="0.8"');
  // long fingers withdrawing over the top edge
  o += path('M 860 560 C 870 520 880 470 900 440 L 916 446 C 900 480 892 520 888 562 Z M 900 560 C 915 515 935 470 960 445 L 974 452 C 952 480 936 520 928 562 Z M 940 562 C 960 525 985 492 1010 475 L 1020 486 C 1000 505 980 535 966 564 Z', '#05070d');
  return svg(o);
};
SC.s05_foto_tela = () => {
  let o = archiveBg(0.65);
  const scr = (w, h) => {
    let s = rect(0, 0, w, h, '#0b0d14') + statusBar(w) + text(w / 2, 100, 'Foto', 30, '#fff', 'font-family="Poppins" font-weight="700" text-anchor="middle"');
    // top-down photo
    s += `<svg x="20" y="140" width="${w - 40}" height="${h - 300}" viewBox="0 0 600 900" preserveAspectRatio="xMidYMid slice">` + rect(0, 0, 600, 900, '#22314f');
    s += rect(0, 0, 180, 900, '#5b4b38') + rect(420, 0, 180, 900, '#5b4b38');
    for (let i = 0; i < 6; i++) s += rect(10, 20 + i * 150, 160, 120, '#6e5c45', 'stroke="#2a2218" stroke-width="4"') + rect(430, 20 + i * 150, 160, 120, '#6e5c45', 'stroke="#2a2218" stroke-width="4"');
    s += ell(300, 520, 120, 70, C.yel, 'stroke="#000" stroke-width="5"') + circ(300, 500, 55, C.hair, 'stroke="#000" stroke-width="5"') + path('M 300 520 C 320 560 315 600 300 630 C 290 600 288 560 300 520 Z', C.hair) + rect(340, 455, 35, 60, '#111', 'rx="6"') + glow(358, 480, 60, 'cold', 0.8);
    s += rect(0, 0, 600, 900, '#000', 'opacity="0.15"') + `</svg>`;
    s += text(40, h - 70, '↑', 40, '#4c8dff', 'font-family="Poppins"') + text(w - 70, h - 70, '🗑', 34, '#4c8dff');
    return s;
  };
  o += phone(610, 1180, 600, 1180, scr, -3);
  o += hand(400, 1600, 1.4, -20) + hand(830, 1620, 1.4, 25);
  return svg(o);
};
SC.s06_rosto = () => {
  let o = archiveBg(0.6) + glow(610, 900, 700, 'cold', 0.3);
  o += g(girlBust({ expr: 'scared', eyes: 'down' }), 'translate(610,1020) scale(2.6)');
  o += rect(0, 0, W, 500, '#000', 'opacity="0.5" filter="url(#blur70)"');
  return svg(o);
};
const corridor = (lit = 0.3) => {
  let o = wall('#0c1429');
  o += path(`M 0 0 L ${W} 0 L 760 860 L 460 860 Z`, '#0f1a36') + path(`M 0 ${H} L ${W} ${H} L 760 1260 L 460 1260 Z`, '#13203f');
  o += path(`M 0 0 L 460 860 L 460 1260 L 0 ${H} Z`, '#18264a') + path(`M ${W} 0 L 760 860 L 760 1260 L ${W} ${H} Z`, '#16234a');
  o += rect(460, 860, 300, 400, '#060a16');
  const dL = (t) => { const x1 = 460 * t, x2 = x1 + 90 * (1 - t) + 20; const yT = 860 * t + 300 * (1 - t), yB = 1260 + (H - 1260) * (1 - t) - 80 * (1 - t); return `<path d="M ${x1} ${yT} L ${x2} ${yT + 30 * (1 - t)} L ${x2} ${yB - 30 * (1 - t)} L ${x1} ${yB} Z" fill="#2a211d" stroke="${OL}" stroke-width="4"/>`; };
  [0.1, 0.45, 0.72].forEach(t => { o += dL(t); o += g(dL(t), `translate(${W},0) scale(-1,1)`); });
  for (let i = 0; i < 4; i++) { const t = [0.15, 0.45, 0.68, 0.85][i]; const y = 860 * t; const hw = 600 - 450 * t; o += rect(610 - hw * 0.35, y + 20 * (1 - t), hw * 0.7, 18 * (1 - t) + 6, '#cfd9ff', `opacity="${i == 1 ? lit : 0.12}"`); }
  return o;
};
SC.s07_corre = () => {
  let o = corridor(0.5);
  o += rect(0, 0, W, H, '#000', 'opacity="0.3"');
  o += line(80, 1400, 330, 1400, '#9fb4e8', 6, 'opacity="0.5"') + line(40, 1520, 280, 1520, '#9fb4e8', 6, 'opacity="0.4"') + line(120, 1640, 300, 1640, '#9fb4e8', 6, 'opacity="0.35"');
  o += g(girlRun(), 'translate(600,1560) scale(1.9)');
  return svg(o);
};
SC.s08_balcao = () => {
  let o = wall('#14213f');
  o += rect(760, 220, 340, 420, '#0a1022', S(6)) + star(30, 230, 630, 8).replace(/cx="(\d+)/g, (m, a) => `cx="${760 + (+a % 330)}`) + moon(1000, 330, 40);
  o += circ(330, 400, 120, '#1b2d55', S(6)) + path('M 330 310 L 400 350 L 390 450 L 330 490 L 270 450 L 260 350 Z', '#c8a24a', S(5)) + text(330, 420, '★', 60, '#14213f', 'text-anchor="middle"');
  o += rect(80, 690, 420, 90, '#0f1934', S(5)) + text(290, 750, 'DELEGACIA', 46, '#c8d4f0', 'font-family="Poppins" font-weight="800" text-anchor="middle" letter-spacing="4"');
  // office chair (empty, turned)
  o += path('M 520 900 Q 610 860 700 900 L 690 1250 L 530 1250 Z', '#202634', S(6)) + rect(520, 1240, 200, 50, '#2a3142', S(5)) + rect(605, 1290, 20, 160, '#151a24');
  // counter
  o += rect(0, 1320, W, 160, '#5a4433', S(7)) + rect(0, 1480, W, 700, '#3c2c22', S(7));
  for (let x = 0; x < W; x += 200) o += line(x, 1480, x, H, '#2a1f18', 5);
  // cap on counter
  o += g(path('M -150 0 Q -150 -60 -60 -110 Q 40 -150 150 -90 Q 170 -40 150 0 Z', '#1c2a4f', S(6)) + path('M -175 0 Q 0 50 175 0 Q 0 20 -175 0 Z', '#0c0f18', S(5)) + path('M -150 -10 L 150 -10', 'none', 'stroke="#c8a24a" stroke-width="10"') + path('M -10 -110 L 25 -85 L 20 -50 L -10 -35 L -40 -50 L -45 -85 Z', '#c8a24a', S(4)), 'translate(380,1330)');
  // radio
  o += g(rect(-140, -150, 280, 150, '#22262f', S(6)) + rect(-120, -130, 120, 70, '#1f4d34', S(4)) + glow(-60, -95, 90, 'cold', 0.4) + circ(60, -90, 40, '#15181f', S(4)) + line(120, -150, 160, -330, '#111', 8), 'translate(900,1330)');
  o += glow(380, 1100, 500, 'warm', 0.15);
  return svg(o);
};
SC.s09_radio = () => {
  let o = wall('#101a33');
  o += rect(0, 1500, W, 700, '#3c2c22', S(7));
  o += g(rect(-420, -420, 840, 440, '#22262f', S(8)) + rect(-380, -380, 380, 210, '#173d2a', S(6)) + text(-190, -255, '146.520', 80, '#7dffb0', 'font-family="Poppins" font-weight="700" text-anchor="middle" opacity="0.9"') + circ(200, -230, 130, '#14171e', S(6)) + rect(-380, -140, 380, 110, '#2b303b', S(5)) + line(380, -420, 460, -1000, '#111', 18), 'translate(610,1520)');
  seed(9); for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) { const dx = -110 + c * 37, dy = -110 + r * 37; if (dx * dx + dy * dy < 120 * 120) o += circ(810 + dx, 1290 + dy, 9, '#060709'); }
  o += glow(420, 1265, 260, 'cold', 0.35);
  const note = (x, y, s, op) => g(ell(0, 0, 26, 19, '#e6efff', 'transform="rotate(-20)"') + rect(20, -110, 8, 110, '#e6efff') + path('M 28 -110 Q 70 -90 60 -50 Q 55 -80 28 -80 Z', '#e6efff'), `translate(${x},${y}) scale(${s})`).replace('<g ', `<g opacity="${op}" `);
  o += note(860, 980, 1.2, 0.8) + note(640, 820, 1, 0.55) + note(950, 640, 0.9, 0.35) + note(470, 560, 0.8, 0.2);
  for (let i = 0; i < 3; i++) o += path(`M ${960 + i * 50} ${1180 - i * 40} Q ${1010 + i * 60} 1290 ${960 + i * 50} ${1400 + i * 40}`, 'none', 'stroke="#cfe0ff" stroke-width="6" fill="none" opacity="0.4"');
  return svg(o);
};
SC.s10_agarra = () => {
  let o = corridor(0.2) + rect(0, 0, W, H, '#000', 'opacity="0.45"');
  // girl's arm (yellow sleeve) across
  o += path('M -50 1200 C 300 1150 600 1160 820 1210 L 820 1420 C 600 1380 300 1380 -50 1420 Z', C.yel, S(8));
  o += path('M 820 1220 C 900 1220 960 1260 980 1310 C 960 1370 900 1410 820 1410 Z', C.skin, S(7));
  // big adult hand from above-right with gray sleeve
  o += path('M 1300 400 L 1000 900 L 1180 1000 L 1400 560 Z', C.gray, S(8));
  o += path('M 1000 900 C 880 980 520 1100 470 1200 C 450 1260 520 1270 560 1230 L 600 1200 C 560 1300 560 1420 620 1440 C 660 1450 680 1420 690 1380 C 700 1440 760 1460 790 1420 C 820 1450 870 1440 870 1400 C 900 1420 940 1400 930 1360 L 900 1250 C 1000 1180 1150 1080 1180 1000 Z', C.skinPale, S(8));
  o += path('M 640 1260 L 650 1360 M 730 1260 L 740 1380 M 810 1250 L 830 1370', 'none', 'stroke="#9d7f6c" stroke-width="5"');
  // impact lines
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; o += line(700 + Math.cos(a) * 470, 1300 + Math.sin(a) * 470, 700 + Math.cos(a) * 600, 1300 + Math.sin(a) * 600, '#fff', 8, 'opacity="0.55"'); }
  return svg(o);
};
SC.s10_grita = () => {
  let o = corridor(0.3) + rect(0, 0, W, H, '#000', 'opacity="0.4"');
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; o += line(610 + Math.cos(a) * 520, 1000 + Math.sin(a) * 520, 610 + Math.cos(a) * 760, 1000 + Math.sin(a) * 760, '#fff', 10, 'opacity="0.45"'); }
  o += g(girlBust({ expr: 'scream', eyes: 'center' }), 'translate(610,1000) scale(2.5)');
  return svg(o);
};
SC.s11_tio = () => {
  let o = corridor(0.25) + rect(0, 0, W, H, '#000', 'opacity="0.35"');
  o += glow(610, 800, 600, 'cold', 0.25);
  o += g(uncleBust({ pale: true, expr: 'shock', eyes: 'left' }), 'translate(610,1020) scale(2.5)');
  return svg(o);
};
SC.s12_carro_fora = () => {
  let o = rect(0, 0, W, 1500, 'url(#sky)') + star(70, 0, 900, 5) + moon(950, 300, 55);
  o += treeSil(120, 1420, 1.5) + treeSil(1120, 1420, 1.3);
  o += rect(160, 950, 900, 520, '#d9dde6', S(7)) + rect(130, 920, 960, 50, '#9aa3b5', S(6)) + text(610, 1030, 'DELEGACIA', 70, '#203060', 'font-family="Poppins" font-weight="800" text-anchor="middle" letter-spacing="6"');
  o += rect(250, 1120, 200, 160, '#0b1124', S(6)) + rect(770, 1120, 200, 160, '#0b1124', S(6)) + rect(530, 1110, 160, 360, '#0b1124', S(6));
  o += rect(0, 1470, W, 700, '#121b30') + rect(0, 1470, W, 50, '#2a3550');
  o += line(0, 1900, W, 1900, '#e9e4c8', 10, 'stroke-dasharray="120 90" opacity="0.6"');
  o += rect(0, 0, W, H, '#020510', 'opacity="0.35"');
  o += streetLamp(80, 1490, 760);
  o += car(620, 1780, 1.35);
  return svg(o);
};
const dashboard = () => {
  let o = rect(0, 0, W, H, '#0b1225');
  o += path(`M 0 0 L ${W} 0 L ${W} 900 L 0 1050 Z`, '#14224a') + star(40, 60, 600, 31) + treeSil(300, 1000, 1, '#070b17') + treeSil(950, 960, 1.2, '#070b17');
  o += path(`M -40 1000 C 300 900 900 860 1260 900 L 1260 ${H} L -40 ${H} Z`, '#151a26', S(8));
  o += path(`M 0 1080 C 400 980 900 960 1220 990`, 'none', 'stroke="#2a3245" stroke-width="10" fill="none"');
  return o;
};
SC.s13_pasta_painel = () => {
  let o = dashboard();
  o += glow(300, 1200, 400, 'cold', 0.5) + rect(180, 1130, 260, 110, '#0b2a55', S(5)) + text(310, 1200, '23:58', 60, '#8fd0ff', 'font-family="Poppins" font-weight="700" text-anchor="middle"');
  // open folder with papers
  o += g(path('M -460 0 L 0 -40 L 0 620 L -460 660 Z', C.kraft, S(7)) + path('M 460 0 L 0 -40 L 0 620 L 460 660 Z', C.kraftS, S(7)) + path('M 30 -10 L 430 20 L 430 610 L 30 580 Z', C.paper, S(5)) + path('M -30 -10 L -400 30 L -400 600 L -30 570 Z', '#ddd3ba', S(5)) +
    Array.from({ length: 12 }, (_, i) => line(70, 80 + i * 40, 390, 100 + i * 40, '#9a917a', 5)).join('') + polaroid(-215, 260, 300, 340, -4, (w, h) => rect(0, 0, w, h, '#2a3040') + house(w / 2, h, 0.16, { lit: false })), 'translate(610,1420) rotate(-2)');
  o += hand(220, 2050, 1.2, 15) + hand(1000, 2060, 1.2, -15);
  o += glow(610, 1600, 600, 'cold', 0.15);
  return svg(o);
};
SC.s14_boletim = () => {
  let o = rect(0, 0, W, H, '#2b211b');
  o += g(rect(-470, -760, 940, 1520, C.paper, S(7)) +
    text(0, -620, 'BOLETIM DE OCORRÊNCIA', 54, '#1d1d24', 'font-family="Poppins" font-weight="800" text-anchor="middle"') + line(-400, -590, 400, -590, '#1d1d24', 5) +
    text(-400, -500, 'Nº 0347 / 2011', 40, '#2a2a35', 'font-family="Poppins" font-weight="700"') +
    text(-400, -420, 'DATA: 14/03/2011 — 03:12', 40, '#2a2a35', 'font-family="Poppins" font-weight="700"') +
    text(-400, -340, 'ENDEREÇO:', 40, '#2a2a35', 'font-family="Poppins" font-weight="700"') + text(-400, -270, 'Rua das Acácias, 27', 66, '#1a2a6a', 'font-family="Caveat" font-weight="700"') +
    rect(-410, -330, 0, 0, 'none') + `<ellipse cx="-180" cy="-290" rx="270" ry="62" fill="none" stroke="${C.red}" stroke-width="7" transform="rotate(-3 -180 -290)"/>` +
    text(-400, -170, 'COMUNICANTE: menor, 12 anos', 40, '#2a2a35', 'font-family="Poppins" font-weight="700"') +
    text(-400, -80, 'RELATO:', 40, '#2a2a35', 'font-family="Poppins" font-weight="700"') + text(-400, 0, '"Tem alguém no forro."', 72, '#1a2a6a', 'font-family="Caveat" font-weight="700"') +
    Array.from({ length: 8 }, (_, i) => line(-400, 90 + i * 60, 360 - (i % 3) * 120, 90 + i * 60, '#a59c85', 6)).join('') +
    g(rect(-190, -60, 380, 120, 'none', `stroke="${C.red}" stroke-width="10" rx="12"`) + text(0, 25, 'ARQUIVADO', 74, C.red, 'font-family="Poppins" font-weight="900" text-anchor="middle"'), 'translate(150,620) rotate(-12)').replace('<g ', '<g opacity="0.85" '),
    'translate(610,1120) rotate(1.5)');
  o += glow(500, 900, 900, 'warm', 0.18);
  return svg(o);
};
SC.s15_menina = () => {
  let o = rect(0, 0, W, H, '#2a2c3c') + rect(0, 0, W, 300, '#1f2130');
  o += rect(760, 380, 360, 460, '#0d1020', S(6)) + moon(960, 520, 46) + line(940, 380, 940, 840, OL, 8) + line(760, 610, 1120, 610, OL, 8);
  o += rect(0, 1500, W, 700, '#3d3a48') + rect(60, 1500, 1100, 200, '#8a8fa8', S(6)) + rect(60, 1700, 1100, 120, '#5a5e74', S(6)) + rect(80, 1380, 300, 140, '#e5e2da', S(5));
  o += g(girlBust({ expr: 'scared', eyes: 'up', hood: '#b9cce6', hoodS: '#8ea4c4', hair: '#3a2a20' }), 'translate(640,1080) scale(2)');
  o += g(rect(-40, -110, 80, 220, '#d8d4c8', S(6)) + rect(-25, -80, 50, 50, '#5a6a5a', S(3)) + line(20, -110, 30, -170, '#222', 8), 'translate(860,1170) rotate(14)');
  o += ell(860, 1240, 42, 50, C.skin, S(5));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${DEFS}<g filter="url(#sepia)">${svg(o).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')}</g><rect width="${W}" height="${H}" fill="#000" opacity="0.2"/></svg>`;
};
const hatchScene = (openAmt, eyes) => {
  let o = wall('#0f1730') + ceilingPlanks(0, H, '#251f1c', 7);
  o += rect(0, 0, W, H, '#000', 'opacity="0.35"');
  o += rect(310, 600, 600, 600, '#120e0c', S(8)) + rect(330, 620, 560, 560, '#000');
  if (eyes) o += glow(610, 860, 160, 'cold', 0.3) + ell(560, 870, 16, 10, '#fff') + ell(660, 870, 16, 10, '#fff');
  o += `<path d="M 330 1180 L 890 1180 L ${890 - openAmt * 30} ${1180 + openAmt * 260} L ${330 + openAmt * 30} ${1180 + openAmt * 260} Z" fill="#3a302a" stroke="${OL}" stroke-width="7"/>`;
  o += rect(0, 0, W, H, 'url(#vig)', 'opacity="0.6"');
  return o;
};
SC.s16_forro = () => svg(hatchScene(1.2, true) + `<path d="M 610 2168 L 760 2168 L 900 900 L 340 900 Z" fill="url(#beam)" opacity="0.25"/>`);
SC.s17_policiais = () => {
  let o = rect(0, 0, W, H, '#0c0f1b');
  o += path(`M 0 900 L 610 120 L ${W} 900 L ${W} ${H} L 0 ${H} Z`, '#1a1614');
  for (let i = -4; i <= 4; i++) o += line(610, 120, 610 + i * 200, H, '#0c0a09', 26);
  for (let k = 0; k < 6; k++) { const y = 700 + k * 260; o += line(0, y, W, y, '#120f0d', 14); }
  o += `<path d="M 300 1700 L 380 1720 L 900 700 L 650 620 Z" fill="url(#beam)" opacity="0.5"/><path d="M 900 1750 L 980 1740 L 500 760 L 300 840 Z" fill="url(#beam)" opacity="0.45"/>`;
  const cop = (x, y, s, flip) => g(path('M -90 0 L -100 -260 Q -90 -330 0 -340 Q 90 -330 100 -260 L 90 0 Z', '#0a1226') + circ(0, -400, 60, '#0a1226') + path('M -75 -420 Q 0 -500 75 -420 L 85 -400 L -85 -400 Z', '#060a14') + rect(-90, -410, 180, 14, '#060a14') + path('M 70 -250 L 180 -200 L 175 -170 L 60 -210 Z', '#0a1226') + rect(160, -215, 60, 36, '#2a2a2a'), `translate(${x},${y}) scale(${flip ? -s : s},${s})`);
  o += cop(260, 2050, 1.5, false) + cop(960, 2100, 1.6, true);
  return svg(o);
};
SC.s18_familia = () => {
  let o = rect(0, 0, W, H, '#2b211b') + rect(0, 0, W, H, '#000', 'opacity="0.3"');
  o += g(rect(-470, -700, 940, 1400, C.paper, S(6)) + Array.from({ length: 18 }, (_, i) => line(-400, -560 + i * 70, 400, -560 + i * 70, '#b0a68d', 5)).join(''), 'translate(610,1100) rotate(-3)');
  const fam = (w, h) => {
    let s = rect(0, 0, w, h, '#4a5a6e') + rect(0, h * 0.72, w, h * 0.28, '#3b5a3a') + house(w / 2, h * 0.75, 0.22, { lit: false });
    const person = (x, y, sc, col, hair) => g(path('M -60 0 L -55 -160 Q 0 -190 55 -160 L 60 0 Z', col, 'stroke="#111" stroke-width="4"') + circ(0, -210, 45, '#d9a27a', 'stroke="#111" stroke-width="4"') + path('M -45 -215 Q 0 -280 45 -215 Q 0 -240 -45 -215 Z', hair) + rect(-34, -232, 68, 30, '#111'), `translate(${x},${y}) scale(${sc})`);
    s += person(w * 0.28, h * 0.95, 1.3, '#6a3a3a', '#2a1a12') + person(w * 0.72, h * 0.95, 1.35, '#2f4a6a', '#1a1410') + person(w * 0.5, h * 0.97, 0.95, '#c8a24a', '#3a2a20');
    return s + rect(0, 0, w, h, '#704a20', 'opacity="0.25"');
  };
  o += polaroid(610, 1000, 820, 900, 4, fam, 'Família S. — 2011');
  o += g(rect(-330, -70, 660, 140, 'none', `stroke="${C.red}" stroke-width="12" rx="14"`) + text(0, 35, 'DESAPARECIDOS', 84, C.red, 'font-family="Poppins" font-weight="900" text-anchor="middle"'), 'translate(610,1640) rotate(-8)').replace('<g ', '<g opacity="0.9" ');
  o += glow(610, 900, 800, 'warm', 0.15);
  return svg(o);
};
SC.s19_alcapao = () => {
  let o = rect(0, 0, W, H, '#2b211b') + rect(0, 0, W, H, '#000', 'opacity="0.35"');
  o += g(rect(-470, -700, 940, 1400, C.paper, S(6)), 'translate(610,1100) rotate(2)');
  const inner = (w, h) => `<svg viewBox="0 0 ${W} ${H}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice">${hatchScene(1.4, false)}<rect width="${W}" height="${H}" fill="#6a4a20" opacity="0.25"/></svg>`;
  o += polaroid(610, 1050, 780, 980, -3, inner, 'forro — 21/03');
  o += path('M 520 520 L 520 640 Q 520 680 560 680 Q 600 680 600 640 L 600 540', 'none', 'stroke="#c7ccd6" stroke-width="10" fill="none"');
  return svg(o);
};
SC.s20_bilhete = () => {
  let o = rect(0, 0, W, H, '#1b1512');
  o += g(rect(-480, -620, 960, 1240, C.paper, S(6)) + polaroid(0, -240, 560, 560, 2, (w, h) => `<svg viewBox="0 0 ${W} ${H}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice">${hatchScene(1.4, false)}</svg>`) +
    text(0, 250, 'ela também me', 96, '#141a3a', 'font-family="Caveat" font-weight="700" text-anchor="middle" transform="rotate(-3)"') +
    text(0, 370, 'deixou entrar.', 104, '#141a3a', 'font-family="Caveat" font-weight="700" text-anchor="middle" transform="rotate(-3)"'), 'translate(610,1150) rotate(-1)');
  o += `<path d="M 1220 300 L 1220 700 L 200 1500 L 0 1300 Z" fill="url(#beam)" opacity="0.0"/>`;
  o += glow(610, 1450, 650, 'warm', 0.35);
  o += rect(0, 0, W, H, '#000', 'opacity="0.2"');
  return svg(o);
};
const callScreen = (name, sub, buttons = true) => (w, h) => {
  let s = `<rect width="${w}" height="${h}" fill="url(#screen)"/>` + statusBar(w);
  s += circ(w / 2, h * 0.27, 110, '#d8e4ff') + circ(w / 2, h * 0.24, 42, '#8aa0cf') + path(`M ${w / 2 - 75} ${h * 0.33} Q ${w / 2} ${h * 0.25} ${w / 2 + 75} ${h * 0.33} Z`, '#8aa0cf');
  s += text(w / 2, h * 0.46, name, Math.min(84, (w - 60) / (name.length * 0.62)), '#fff', 'font-family="Poppins" font-weight="800" text-anchor="middle"') + text(w / 2, h * 0.52, sub, 36, '#dbe6ff', 'font-family="Poppins" font-weight="700" text-anchor="middle"');
  if (buttons) s += circ(w * 0.27, h * 0.84, 70, '#e5413a') + circ(w * 0.73, h * 0.84, 70, '#2fc25b') + text(w * 0.27, h * 0.84 + 22, '✆', 64, '#fff', 'text-anchor="middle" transform="rotate(135 ' + w * 0.27 + ' ' + h * 0.84 + ')"') + text(w * 0.73, h * 0.84 + 22, '✆', 64, '#fff', 'text-anchor="middle"');
  return s;
};
SC.s21_celular_tio = () => {
  let o = dashboard() + rect(0, 0, W, H, '#000', 'opacity="0.35"');
  o += glow(610, 1150, 650, 'cold', 0.55);
  o += phone(610, 1150, 560, 1120, callScreen('Mãe', 'chamando…'), 6);
  for (let i = 0; i < 3; i++) o += path(`M ${280 - i * 45} ${950 - i * 30} Q ${230 - i * 55} 1150 ${280 - i * 45} ${1350 + i * 30}`, 'none', 'stroke="#cfe0ff" stroke-width="9" fill="none" opacity="0.6"') + path(`M ${940 + i * 45} ${950 - i * 30} Q ${990 + i * 55} 1150 ${940 + i * 45} ${1350 + i * 30}`, 'none', 'stroke="#cfe0ff" stroke-width="9" fill="none" opacity="0.6"');
  o += g(path('M -120 300 L -70 40 C -60 0 0 -10 40 20 L 120 80 L 120 300 Z', C.gray, S(6)) + path('M -80 60 C -90 -20 -40 -60 20 -60 C 80 -60 100 0 80 60 C 40 100 -40 100 -80 60 Z', C.skinPale, S(6)), 'translate(700,1700) scale(1.5)');
  return svg(o);
};
SC.s22_mae = () => {
  let o = wall('#1d3a3d');
  o += path(`M 0 0 L ${W} 0 L 800 900 L 420 900 Z`, '#25484b') + path(`M 0 ${H} L ${W} ${H} L 800 1150 L 420 1150 Z`, '#2a4f4e') + rect(420, 900, 380, 250, '#0d1d1f');
  for (let i = 0; i < 3; i++) { const t = [0.2, 0.5, 0.75][i]; o += rect(610 - (600 - 400 * t) / 2, 900 * t, 600 - 400 * t, 22, '#e8fff4', 'opacity="0.55"'); }
  o += rect(40, 700, 120, 900, '#3a6a6a', S(5)) + rect(1060, 700, 120, 900, '#3a6a6a', S(5));
  o += rect(0, 0, W, H, '#000', 'opacity="0.25"');
  o += g(momBust(), 'translate(560,1060) scale(2.45)');
  return svg(o);
};
SC.s23_gelar = () => {
  let o = dashboard() + rect(0, 0, W, H, '#000', 'opacity="0.3"');
  o += glow(610, 1100, 700, 'cold', 0.4);
  o += g(girlBust({ expr: 'scared', eyes: 'right', tears: true }), 'translate(560,1040) scale(2.55)');
  return svg(o);
};
SC.s24_silencio = () => {
  let o = rect(0, 0, W, H, '#03050b');
  o += glow(610, 1150, 700, 'cold', 0.35);
  const scr = (w, h) => callScreen('Mãe', '00:47', false)(w, h) + line(70, h * 0.66, w - 70, h * 0.66, '#cfe0ff', 6) + circ(w * 0.5, h * 0.85, 70, '#e5413a') + text(w * 0.5, h * 0.85 + 22, '✆', 64, '#fff', `text-anchor="middle" transform="rotate(135 ${w * 0.5} ${h * 0.85})"`);
  o += g(phone(0, 0, 600, 1200, scr, 0), 'translate(610,1150) rotate(-8) skewX(4)');
  return svg(o, 1);
};
SC.s25_estrada = () => {
  let o = rect(0, 0, W, 1100, 'url(#sky)') + star(80, 0, 800, 51) + moon(250, 320, 50);
  o += path(`M 0 1100 L ${W} 1100 L ${W} ${H} L 0 ${H} Z`, '#0d1426');
  o += path(`M 560 1100 L 660 1100 L 1150 ${H} L 70 ${H} Z`, '#1a2236');
  for (let i = 0; i < 6; i++) { const t = i / 6, y = 1110 + Math.pow(t, 2) * 1050; o += rect(605 - 4 - t * 18, y, 8 + t * 36, 20 + t * 90, '#e9e4c8', 'opacity="0.7"'); }
  for (let i = 0; i < 5; i++) { const t = (i + 1) / 6; o += streetLamp(560 - t * 560, 1100 + t * 1000, 250 + t * 900); }
  o += treeSil(1000, 1150, 1.0) + treeSil(1150, 1180, 1.2);
  o += g(path('M -300 0 L -300 -170 Q -280 -300 -180 -330 L 180 -330 Q 280 -300 300 -170 L 300 0 Z', '#8e97a8', S(7)) + path('M -220 -200 Q -200 -300 -150 -310 L 150 -310 Q 200 -300 220 -200 Z', '#152240', S(5)) + circ(-60, -240, 40, '#0a0f1d') + circ(70, -245, 44, '#0a0f1d') + rect(-280, -140, 120, 50, '#ff3b2f', S(5)) + rect(160, -140, 120, 50, '#ff3b2f', S(5)) + glow(-220, -115, 180, 'redg', 0.8) + glow(220, -115, 180, 'redg', 0.8) + rect(-80, -90, 160, 50, '#e0e0d0', S(4)) + rect(-320, -10, 120, 60, '#111') + rect(200, -10, 120, 60, '#111'), 'translate(610,1800) scale(1.2)');
  return svg(o);
};
SC.s26_casa = () => {
  let o = rect(0, 0, W, H, 'url(#sky)') + star(100, 0, 900, 61) + moon(1000, 260, 52);
  o += rect(0, 1650, W, 520, '#0b1120') + rect(0, 1650, W, 40, '#1a2540');
  o += treeSil(80, 1660, 1.6) + treeSil(1150, 1660, 1.5);
  o += g(house(0, 0, 1.45, { lit: true, door: true }), 'translate(610,1700)');
  o += rect(0, 0, W, H, '#020510', 'opacity="0.25"');
  o += streetLamp(1100, 1700, 800, false);
  return svg(o);
};
SC.s27_acenando = () => {
  let o = rect(0, 0, W, H, '#0f1830');
  for (let i = 0; i < 24; i++) o += line(0, 100 + i * 90, W, 100 + i * 90, '#0b1226', 8);
  o += path('M -200 400 L 610 -300 L 1420 400', 'none', `stroke="#070b18" stroke-width="80" fill="none"`);
  o += circ(610, 1050, 470, '#070a14', S(10));
  o += glow(610, 1050, 900, 'warm', 0.55) + circ(610, 1050, 420, '#f0bd4f');
  // silhouette waving
  o += path('M 400 1480 C 420 1250 470 1130 520 1100 L 700 1100 C 750 1130 800 1250 820 1480 Z', '#07070b');
  o += ell(610, 990, 95, 120, '#07070b');
  o += path('M 700 1130 C 790 1080 830 960 820 760 L 850 750 C 870 960 830 1110 730 1180 Z', '#07070b');
  o += path('M 800 770 L 790 650 M 815 765 L 815 640 M 830 765 L 845 650 M 842 772 L 880 680', 'none', 'stroke="#07070b" stroke-width="16" stroke-linecap="round"');
  o += ell(570, 985, 16, 9, '#fff') + ell(650, 985, 16, 9, '#fff');
  o += line(610, 630, 610, 1470, '#070a14', 26) + line(190, 1050, 1030, 1050, '#070a14', 26);
  o += rect(0, 0, W, H, '#000', 'opacity="0.1"');
  return svg(o);
};
SC.s01b = null;
SC.capa = () => {
  let s = SC.s27_acenando();
  s = s.replace(/<line x1="610" y1="630" x2="610" y2="1470" stroke="#070a14" stroke-width="26"[^>]*\/>/, '<line x1="610" y1="630" x2="610" y2="1470" stroke="#3a2a10" stroke-width="0" opacity="0"/>')
       .replace(/<line x1="190" y1="1050" x2="1030" y2="1050" stroke="#070a14" stroke-width="26"[^>]*\/>/, '<line x1="190" y1="1050" x2="1030" y2="1050" stroke="#3a2a10" stroke-width="0" opacity="0"/>');
  const eyes = glow(570, 985, 70, 'redg', 0.9) + glow(650, 985, 70, 'redg', 0.9) + ell(570, 985, 18, 10, '#fff') + ell(650, 985, 18, 10, '#fff');
  const halo = `<circle cx="610" cy="1050" r="420" fill="none" stroke="#ffcf5a" stroke-width="30" opacity="0.35" filter="url(#blur20)"/>`;
  return s.replace(/<rect width="1220" height="2168" fill="url\(#vig\)"/, halo + eyes + '<rect width="1220" height="2168" fill="url(#vig)"');
};
