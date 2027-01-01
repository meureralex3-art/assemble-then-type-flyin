// O circuito: segmentos de 200 unidades com curva, altura, zona e cenário.
const SEG = 200, ROAD = 2000;
const segs = [], cans = [];
{
  const ease = (a, b, t) => a + (b - a) * (.5 - Math.cos(t * Math.PI) / 2);
  let y = 0;
  // zona: 0 praia, 1 serra, 2 cidade
  const add = (zone, n, curve, rise = 0) => {
    const e = Math.round(n * .25), y0 = y, y1 = y + rise * SEG;
    for (let i = 0; i < n; i++) {
      const c = i < e ? ease(0, curve, i / e) : i > n - e ? ease(curve, 0, (i - n + e) / e) : curve;
      segs.push({ i: segs.length, curve: c, y: ease(y0, y1, i / n), zone, things: [] });
    }
    y = y1;
  };
  add(0, 130, 0); add(0, 120, 2.2); add(0, 90, 0, 14); add(0, 130, -3, -14); add(0, 70, 0); add(0, 110, 4); add(0, 100, 0, 10); add(0, 110, -2, -4);
  add(1, 110, 0, 34); add(1, 130, 4.4, 24); add(1, 110, -5, 10); add(1, 60, 0, -14); add(1, 130, 5.4, 16); add(1, 90, -3.4, -30); add(1, 140, -5.6, -14); add(1, 90, 0, 20); add(1, 110, 3.4, -42); add(1, 120, 0, -14);
  add(2, 110, 0); add(2, 90, 4.6); add(2, 70, 0, 8); add(2, 100, -4.8, -8); add(2, 120, 0, 0); add(2, 90, 5); add(2, 80, -2.6, 6); add(2, 110, 0, -6);
  add(0, 110, -3.6, 12); add(0, 90, 0, -14); add(0, 130, 4.8); add(0, 110, -2); add(0, 100, 0, -y / SEG);

  const N = segs.length, r = rng(41), put = (i, k, x) => segs[(i + N) % N].things.push({ k, x });
  // transições suaves de zona e recuo do mar
  const raw = segs.map(s => s.zone);
  segs.forEach((s, i) => {
    s.mix = [0, 0, 0];
    for (let j = -20; j <= 20; j++) s.mix[raw[(i + j + N) % N]] += 1 / 41;
    s.sea = s.mix[0];
  });
  for (let i = 0; i < N; i++) {
    const s = segs[i], c = s.curve;
    if (i < 12) continue;
    if (Math.abs(c) > 3.2 && i % 9 === 0) put(i, c > 0 ? 'right' : 'left', c > 0 ? -1.42 : 1.42);
    if (s.zone === 0) {
      if (i % 16 === 0) put(i, 'palm', -1.75 - r() * .5);
      if (i % 11 === 0) put(i, 'sunshade', -2.3 - r() * .9);
      if (i % 13 === 0) put(i, r() < .7 ? 'palm' : 'ipe', 1.8 + r() * 2.6);
      if (i % 9 === 0) put(i, 'bush', 2.1 + r() * 4);
    } else if (s.zone === 1) {
      for (const d of [-1, 1]) {
        if (i % 5 === (d > 0 ? 0 : 2)) put(i, r() < .74 ? 'tree' : r() < .6 ? 'ipe' : 'ipeRosa', d * (1.9 + r() * 3.6));
        if (i % 8 === 0) put(i, r() < .25 ? 'rock' : 'bush', d * (1.6 + r() * 2));
      }
    } else {
      if (i % 18 === 0) { put(i, 'casa' + 'ABC'[r() * 3 | 0], -3 - r() * .3); put(i + 9, 'casa' + 'ABC'[r() * 3 | 0], 3 + r() * .3); }
      if (i % 24 === 0) { put(i, 'lamp', -1.35); put(i + 12, 'ipeRosa', 1.75); }
    }
    if (i % 190 === 95) put(i, 'ad' + 'ABC'[(i / 190 | 0) % 3], (i / 190 | 0) % 2 ? 2 : -2);
    if (i % 210 === 150) for (let k = 0; k < 3; k++) cans.push({ z: (i + k * 5) * SEG, x: [-.6, 0, .6][(i / 210 | 0) % 3], t: 0 });
  }
  put(0, 'gate', 0);
}
const NSEG = segs.length, LAP = NSEG * SEG;
const segAt = z => segs[((Math.floor(z / SEG) % NSEG) + NSEG) % NSEG];
const yAt = z => { const s = segAt(z), n = segs[(s.i + 1) % NSEG], f = z / SEG - Math.floor(z / SEG); return s.y + (n.y - s.y) * f; };

// Traçado do minimapa: integra as curvas e fecha o circuito.
const mapPts = (() => {
  const sum = segs.reduce((a, s) => a + s.curve, 0), k = .0055, base = (Math.PI * 2 - sum * k) / NSEG, p = [];
  let h = 0, x = 0, y = 0;
  for (const s of segs) { p.push([x, y]); h += s.curve * k + base; x += Math.sin(h); y -= Math.cos(h); }
  p.forEach((q, i) => { q[0] -= x * i / NSEG; q[1] -= y * i / NSEG; });
  const xs = p.map(q => q[0]), ys = p.map(q => q[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, hh = Math.max(...ys) - y0, m = Math.max(w, hh);
  return p.map(q => [(q[0] - x0 + (m - w) / 2) / m, (q[1] - y0 + (m - hh) / 2) / m]);
})();
