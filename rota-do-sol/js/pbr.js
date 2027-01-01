// Conjuntos PBR procedurais. Cada material tem cor, relevo (normal) e um mapa ORM: oclusão (R), rugosidade (G) e metal (B).
const PBR = (() => {
  const S = 256, px = S * S, spread = f => { let a = 1e9, b = -1e9; for (const v of f) { if (v < a) a = v; if (v > b) b = v; } return f.map(v => (v - a) / (b - a || 1)); };
  const noise = (cell, oct, seed, gain) => spread(noiseField(S, cell, oct, seed, gain));
  const field = f => { const o = new Float32Array(px); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) o[y * S + x] = f(x / S, y / S, y * S + x); return o; };
  const pick = (f, u, v) => f[((v * S | 0) % S + S) % S * S + ((u * S | 0) % S + S) % S];
  // pedrinhas encaixadas: distância à célula mais próxima e à borda (Voronoi que se repete)
  const cells = (n, seed) => {
    const r = rng(seed), q = Array.from({ length: n * n }, () => [r(), r(), r()]), id = new Float32Array(px), edge = new Float32Array(px);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = x / S * n, v = y / S * n, i = u | 0, j = v | 0; let a = 9, b = 9, c = 0; for (let dj = -1; dj < 2; dj++) for (let di = -1; di < 2; di++) { const k = q[(j + dj + n) % n * n + (i + di + n) % n], d = Math.hypot(i + di + k[0] - u, j + dj + k[1] - v); if (d < a) { b = a; a = d; c = k[2]; } else if (d < b) b = d; } id[y * S + x] = c; edge[y * S + x] = Math.min(1, (b - a) * 1.6); }
    return { id, edge };
  };
  const dent = (v, a, b) => smooth(a, b, v), G = (v, t = [1, 1, 1]) => t.map(k => v * k);
  // receita: h altura, c cor (multiplica a cor da peça), r rugosidade, m metal, k força do relevo
  const MAKE = {
    asfalto() { const { id, edge } = cells(44, 3), N = noise(4, 5, 21), c2 = cells(5, 8).edge, f = noise(64, 2, 4, .8); return { k: 2.6, at: i => { const st = dent(edge[i], .05, .5), cr = N[i] > .55 ? 1 - dent(c2[i], .0, .035) : 0, h = st * (.55 + .45 * id[i]) * .5 - cr * .8; return [h, G((.42 + .62 * id[i] * st + .18 * f[i]) * (1 - .6 * cr)), .97 - .22 * st * id[i], 0]; } }; },
    terra() { const { id, edge } = cells(20, 5), N = noise(4, 6, 31), f = noise(48, 2, 9, .8); return { k: 3, at: i => { const p = id[i] > .72 ? dent(edge[i], .15, .7) : 0, h = N[i] * .8 + p * .45 + f[i] * .12; return [h, p > .3 ? [1.25, 1.22, 1.15].map(v => v * (.7 + .3 * p)) : G(.5 + .55 * N[i] + .2 * f[i]), .98 - .25 * p, 0]; } }; },
    // R: capim, G: areia ou terra seca; o chão escolhe pela cor do lugar
    chao() { const A = noise(64, 2, 41, .7), N = noise(6, 5, 42), B = cells(30, 43), w = noise(3, 3, 44), bl = field((u, v) => pick(A, u + .03 * Math.sin(v * 25), v * .22) * .6 + pick(A, u * .25 + .5, v + .03 * Math.sin(u * 19)) * .4), rip = field((u, v, i) => .5 + .5 * Math.sin((v * 9 + .5 * Math.sin(u * TAU) + w[i] * .7) * TAU)); return { k: 2.4, at: i => { const g = bl[i] * .75 + N[i] * .35; return [g * .55 + rip[i] * .1 + B.edge[i] * .05, [.42 + 1 * bl[i] * (.6 + .5 * N[i]), .74 + .16 * rip[i] + .16 * A[i], .8], .93, 0]; } }; },
    rocha() { const N = noise(3, 6, 51), M = noise(6, 5, 52), c = cells(6, 53).edge; return { k: 5, at: i => { const rd = 1 - Math.abs(N[i] * 2 - 1), cr = 1 - dent(c[i], 0, .07), h = rd * .7 + M[i] * .4 - cr * .35, l = M[i] > .66 ? dent(M[i], .66, .8) : 0; return [h, [lerp(.5 + .6 * rd, .62, l), lerp(.5 + .58 * rd, .72, l), lerp(.52 + .54 * rd, .38, l)].map(v => v * (1 - .55 * cr)), .8 + .18 * M[i], 0]; } }; },
    concreto() { const N = noise(4, 5, 61), f = noise(64, 2, 62, .8), c = cells(26, 63); return { k: 1.6, at: i => { const p = c.id[i] > .86 ? 1 - dent(c.edge[i], .2, .7) < .5 ? 1 : 0 : 0; return [N[i] * .3 + f[i] * .25 - p * .45, G((.72 + .32 * N[i] + .08 * f[i]) * (p ? .7 : 1)), .86 + .12 * f[i], 0]; } }; },
    madeira() { const A = noise(32, 3, 71, .7), N = noise(4, 4, 72); const g = field((u, v) => pick(A, u + .04 * pick(N, u, v), v * .07)), gap = field((u, v) => Math.min(u * 4 % 1, 1 - u * 4 % 1)); return { k: 3, at: (i, u) => { const q = dent(gap[i], .015, .06), t = [.88, 1.05, .8, .97][u * 4 | 0]; return [g[i] * .5 * q + q * .5, [1, .96, .9].map(k => k * t * (.55 + .6 * g[i]) * (.35 + .65 * q)), .72 + .22 * (1 - g[i]), 0]; } }; },
    casca() { const A = noise(20, 3, 81, .6), N = noise(5, 5, 82); const g = field((u, v) => Math.abs(pick(A, u + .05 * pick(N, u, v), v * .16) * 2 - 1)); return { k: 5, at: i => [dent(g[i], .05, .6), [1, .95, .9].map(k => k * (.42 + .75 * dent(g[i], .02, .7)) * (.8 + .3 * N[i])), .94, 0] }; },
    metal() { const N = noise(4, 6, 91), A = noise(64, 2, 92, .8), g = field((u, v) => pick(A, u * .06, v)); return { k: .9, at: i => { const ru = dent(N[i], .66, .8); return [g[i] * .12 + ru * .5 * A[i], [lerp(.86 + .16 * g[i], .55, ru), lerp(.86 + .16 * g[i], .32, ru), lerp(.88 + .16 * g[i], .18, ru)], lerp(.28 + .25 * g[i], .95, ru), lerp(1, .1, ru)]; } }; },
    tinta() { const N = noise(5, 6, 101), A = noise(64, 2, 102, .8); return { k: 1, at: i => { const c = dent(N[i], .8, .84), d = .9 + .12 * (1 - N[i]); return [-c * .6 + A[i] * .06, c > .5 ? [.45, .42, .4] : G(d), lerp(.42 + .2 * N[i], .6, c), c * .85]; } }; },
    chapa() { const A = noise(64, 2, 111, .8), N = noise(4, 5, 112); const b = field((u, v) => { const X = u * 8, Y = v * 8, i = X | 0, j = Y | 0, a = (i + j) % 2 ? .785 : -.785, x = X % 1 - .5, y = Y % 1 - .5, p = x * Math.cos(a) + y * Math.sin(a), q = -x * Math.sin(a) + y * Math.cos(a); return 1 - smooth(.7, 1, Math.hypot(p / .42, q / .13)); }); return { k: 4, at: i => [b[i] * .55 + A[i] * .05, G(.62 + .35 * b[i] + .12 * N[i]), .55 - .28 * b[i] + .2 * N[i], .95] }; },
    borracha() { const A = noise(64, 2, 121, .8), N = noise(5, 4, 122); const t = field((u, v) => Math.min(1, Math.min(Math.abs((v * 10 + Math.abs(u * 4 % 1 - .5) * 1.4) % 1 - .5) * 9, Math.abs(u * 4 % 1 - .5) * 14))); return { k: 2.4, at: i => [t[i] * .5 + A[i] * .1, G((.55 + .45 * t[i]) * (.85 + .5 * N[i])), .82 + .14 * A[i], 0] }; },
    palha() { const A = noise(64, 2, 131, .8); const g = field((u, v) => Math.max(pick(A, u * .1 + v * .05, v), pick(A, u * .12 - v * .1 + .4, v + u) * .95)); return { k: 4, at: i => [g[i] * .7, [1.1, 1, .78].map(k => k * (.35 + .85 * g[i])), .95, 0] }; },
    plastico() { const A = noise(64, 2, 141, .8), N = noise(5, 5, 142); return { k: .7, at: i => [A[i] * .25, G(.84 + .2 * (1 - dent(N[i], .5, .9) * .9)), .45 + .3 * N[i], 0] }; },
    pelo() { const A = noise(64, 2, 151, .8); const g = field((u, v) => pick(A, u, v * .2)); return { k: 1.6, at: i => [g[i] * .5, G(.75 + .35 * g[i]), .9, 0] }; },
    cromo() { const A = noise(64, 2, 171, .8), g = field((u, v) => pick(A, u * .05, v)); return { k: .5, at: i => [g[i] * .15, G(.88 + .14 * g[i]), .16 + .2 * g[i], 1] }; },
    laca() { const A = noise(128, 1, 161); return { k: .35, at: i => [A[i] * .3, G(.93 + .1 * A[i]), .34 + .12 * A[i], .35 + .25 * A[i]] }; }, // pintura metálica dos veículos
  };
  // No Leve ficam só a cor da textura e valores médios de rugosidade e metal: cada pixel custa bem menos
  const all = new Set(), MAPS = ['normalMap', 'roughnessMap', 'metalnessMap', 'aoMap']; let lite = false;
  const strip = (m, on) => { const u = m.userData; for (const k of MAPS) m[k] = on ? null : u.full[k]; m.roughness = on ? u.avg[0] : u.full.roughness; m.metalness = on ? u.avg[1] * u.full.metalness : u.full.metalness; m.needsUpdate = true; };
  const track = (m, avg) => { const u = m.userData; u.avg = avg; u.full = { roughness: m.roughness, metalness: m.metalness }; for (const k of MAPS) u.full[k] = m[k]; all.add(m); m.addEventListener('dispose', () => all.delete(m)); if (lite) strip(m, true); return m; };
  const setLite = on => { if (on === lite) return false; lite = on; for (const m of all) strip(m, on); return true; };
  const sets = {};
  const get = kind => sets[kind] ||= (() => {
    const m = MAKE[kind](), h = new Float32Array(px), c = new Uint8Array(px * 4), o = new Uint8Array(px * 4); let sr = 0, sm = 0;
    const B = v => clamp(v, 0, 1) * 255; for (let i = 0; i < px; i++) { const [a, col, r, mt] = m.at(i, i % S / S); h[i] = a; sr += r; sm += mt; for (let k = 0; k < 3; k++) c[i * 4 + k] = B(col[k]); c[i * 4 + 3] = 255; o[i * 4 + 1] = B(r); o[i * 4 + 2] = B(mt); o[i * 4 + 3] = 255; }
    // oclusão: quanto o ponto está abaixo da vizinhança
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let t = 0; for (const [a, b] of [[4, 0], [-4, 0], [0, 4], [0, -4], [9, 9], [-9, 9], [9, -9], [-9, -9]]) t += h[(y + b + S) % S * S + (x + a + S) % S]; o[(y * S + x) * 4] = B(1 - Math.max(0, t / 8 - h[y * S + x]) * 1.5); }
    return { map: texOf(c, S), normal: normalTex(h, S, m.k), orm: texOf(o, S), avg: [sr / px, sm / px] };
  })();
  // material pronto: projeta a textura pela face dominante, na escala do objeto (rep = repetições por metro)
  const mat = (kind, rep = 1, o = {}, edits = [], Type = THREE.MeshStandardMaterial) => {
    const t = get(kind), m = hook(new Type({ vertexColors: true, map: t.map, normalMap: t.normal, roughnessMap: t.orm, metalnessMap: t.orm, aoMap: t.orm, roughness: 1, metalness: 1, ...o }), {}, [['v', 'uv_vertex', `{ vec3 an=abs(normal); vec2 bu=(an.y>an.x&&an.y>an.z?position.xz:an.x>an.z?position.zy:position.xy)*${rep.toFixed(3)}; vMapUv=bu;
#ifdef USE_NORMALMAP
vNormalMapUv=vRoughnessMapUv=vMetalnessMapUv=vAoMapUv=bu;
#endif
}`], ...edits]);
    m.customProgramCacheKey = () => 'pbr' + rep + edits.length; return track(m, t.avg);
  };
  return { get, mat, track, setLite };
})();
