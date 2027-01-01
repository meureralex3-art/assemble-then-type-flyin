// O mundo 3D: céu HDR, luz, terreno, asfalto molhado, mar e cenário instanciado.
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
let hookId = 0;
function hook(mat, uni, edits, vhead = '', fhead = '') { // injeta GLSL num material PBR
  const id = 'h' + hookId++;
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, uni);
    s.vertexShader = vhead + s.vertexShader; s.fragmentShader = fhead + s.fragmentShader;
    for (const [k, at, code, before] of edits) { const t = k === 'v' ? 'vertexShader' : 'fragmentShader', inc = at.startsWith('#') ? at : `#include <${at}>`; s[t] = s[t].replace(inc, before ? code + '\n' + inc : inc + '\n' + code); }
  };
  mat.customProgramCacheKey = () => id; return mat;
}

// Tarde, pôr do sol, crepúsculo, noite. Cores lineares vindas de sRGB.
const SKIES = [
  { at: 0,   zen: '#1560b4', hor: '#a9d3ea', fog: '#a9c9da', sun: '#fff0d2', gl: .32, li: 3.9, el: 27, env: 1, exp: .82, gain: '#fffaf0', lift: '#05080c', sat: 1.12 },
  { at: .4,  zen: '#4a4b93', hor: '#ff9d5a', fog: '#d9906f', sun: '#ff9a4a', gl: 1.1, li: 3.1, el: 6, env: 1, exp: .92, gain: '#fff0e0', lift: '#0c0612', sat: 1.16 },
  { at: .6,  zen: '#1c2356', hor: '#a8506a', fog: '#5a3c62', sun: '#ff6a4a', gl: .5, li: 0, el: -6, env: 1.1, exp: 1.25, gain: '#f6ecff', lift: '#070818', sat: 1.12 },
  { at: .76, zen: '#0a1636', hor: '#2c4672', fog: '#1b2c4c', sun: '#a9c4ff', gl: .12, li: .9, el: -20, env: 1.25, exp: 1.45, gain: '#eef4ff', lift: '#03061a', sat: 1.08 },
  { at: 1.01, zen: '#070f28', hor: '#24406c', fog: '#172845', sun: '#a9c4ff', gl: .12, li: .9, el: -20, env: 1.25, exp: 1.5, gain: '#eef4ff', lift: '#03061a', sat: 1.08 },
];
for (const s of SKIES) for (const k in s) if (typeof s[k] === 'string') s[k] = C(s[k]);
function skyAt(t) {
  let i = 0; while (i < SKIES.length - 2 && t > SKIES[i + 1].at) i++;
  const a = SKIES[i], b = SKIES[i + 1], u = clamp((t - a.at) / (b.at - a.at), 0, 1), o = {};
  for (const k in a) o[k] = a[k].isColor ? a[k].clone().lerp(b[k], u) : lerp(a[k], b[k], u);
  o.night = smooth(.46, .68, t); return o;
}

const World = {
  init(renderer) {
    this.R = renderer; const S = this.scene = new THREE.Scene(); this.time = { value: 0 }; this.night = { value: 0 }; this.noise = { value: TEX.noise };
    S.fog = new THREE.FogExp2(0xffffff, .00115);
    this.refRT = new THREE.WebGLRenderTarget(512, 288, { type: THREE.HalfFloatType }); this.refM = { value: new THREE.Matrix4() }; this.refOn = { value: 0 }; this.refCam = new THREE.PerspectiveCamera();
    this.sky(); this.light(); this.load(); this.cars(cfg.kind); this.sparks();
  },
  // monta (ou remonta) tudo que depende da pista atual
  load() {
    if (this.land) { this.scene.remove(this.land); this.land.traverse(o => { o.geometry?.dispose(); if (o.material) o.material.dispose(); o.dispose?.(); }); this.foam?.dispose(); }
    this.land = new THREE.Group(); this.scene.add(this.land); this.lamps = []; this.foam = null; this.envT = -9; this.scene.fog.density = track.fog;
    this.zones(); this.road(); this.ground(); if (track.id === 'praia') this.sea(); this.props(); this.course();
  },

  // ---------- céu e iluminação por imagem ----------
  sky() {
    const u = this.su = { zen: { value: C('#000') }, hor: { value: C('#000') }, sunC: { value: C('#000') }, sunD: { value: V3(0, 1, 0) }, moonD: { value: V3(0, .5, -1).normalize() }, gl: { value: 1 }, night: this.night, time: this.time, disc: { value: 1 }, tN: this.noise };
    const m = new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: `varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`,
      fragmentShader: `varying vec3 d; uniform vec3 zen,hor,sunC,sunD,moonD; uniform float gl,night,time,disc; uniform sampler2D tN;
      float h3(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453); }
      void main(){ vec3 v=normalize(d); float h=max(v.y,0.); vec3 c=mix(hor,zen,pow(h,.42));
        float s=max(dot(v,sunD),0.), m=max(dot(v,moonD),0.);
        c+=sunC*gl*(pow(s,6.)*.28+pow(s,48.)*.55+pow(s,400.)*1.2);
        c+=vec3(.55,.7,1.)*night*(pow(m,60.)*.06+pow(m,900.)*.25);
        vec2 q=v.xz/(h+.16); float n=texture2D(tN,q*.045+time*.0006).r*.62+texture2D(tN,q*.17-time*.0009).g*.26+texture2D(tN,q*.5).r*.12;
        float cl=smoothstep(.5,.78,n)*smoothstep(.015,.16,v.y); 
        if(night>0.&&v.y>0.){ vec3 g=v*190.; vec3 f=floor(g); float r=h3(f); float st=step(.9965,r)*smoothstep(.5,.08,length(fract(g)-.5)); c+=vec3(.85,.92,1.)*st*night*(1.-cl)*(.5+2.5*fract(r*991.))*smoothstep(0.,.25,v.y); }
        vec3 lit=mix(hor*.9+sunC*gl*(.25+pow(s,5.)*1.1),hor*.5,smoothstep(.62,.95,n)*.55);
        c=mix(c,lit,cl*mix(.8,.45,night));
        c+=disc*(1.-cl*.8)*(sunC*smoothstep(.99935,.9996,s)*26.*step(.02,gl-.1)+vec3(.9,.93,1.)*night*smoothstep(.9996,.99975,m)*(1.4+1.2*texture2D(tN,v.xy*9.).r));
        if(v.y<0.) c=mix(hor,hor*.45,smoothstep(0.,-.25,v.y));
        gl_FragColor=vec4(c,1.); }` });
    const dome = this.dome = new THREE.Mesh(new THREE.SphereGeometry(5, 48, 32), m); dome.frustumCulled = false; dome.renderOrder = 5;
    this.scene.add(dome);
    this.envScene = new THREE.Scene(); const d2 = new THREE.Mesh(dome.geometry, m); d2.frustumCulled = false; this.envScene.add(d2);
    this.pm = new THREE.PMREMGenerator(this.R); this.envT = -9;
  },
  light() {
    const L = this.sun = new THREE.DirectionalLight(0xffffff, 3); L.castShadow = true; L.shadow.mapSize.set(2048, 2048); L.shadow.bias = -.0004; L.shadow.normalBias = .06;
    Object.assign(L.shadow.camera, { left: -62, right: 62, top: 62, bottom: -62, near: 1, far: 420 });
    this.scene.add(L, L.target);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x6b5a48, 1); this.scene.add(this.hemi);
    const F = this.beam = new THREE.SpotLight(0xfff0d0, 0, 95, .42, .7, 1.5); this.scene.add(F, F.target);
    this.lampL = [0, 1].map(() => { const p = new THREE.PointLight(0xffb566, 0, 34, 1.6); this.scene.add(p); return p; });
  },
  setTime(t) {
    const s = this.pal = skyAt(t); if (track.glow) { const g = C(track.glow); s.hor.lerp(g, .6); s.fog.lerp(g, .45).multiplyScalar(.7); }
    const u = this.su, el = s.el * Math.PI / 180, me = lerp(.1, .5, smooth(.55, .85, t));
    u.zen.value.copy(s.zen); u.hor.value.copy(s.hor); u.sunC.value.copy(s.sun); u.gl.value = s.gl; this.night.value = s.night;
    u.sunD.value.set(-.34 * Math.cos(el), Math.sin(el), -.94 * Math.cos(el)).normalize(); u.moonD.value.set(-.12, Math.sin(me), -Math.cos(me)).normalize();
    this.scene.fog.color.copy(s.fog);
    this.moon = t > .6; this.lightDir = (this.moon ? u.moonD : u.sunD).value.clone(); if (!this.moon) this.lightDir.y = Math.max(.1, this.lightDir.y); this.lightDir.normalize();
    this.hemi.color.copy(s.hor); this.hemi.intensity = lerp(1.1, .5, s.night);
    this.sun.color.copy(s.sun); this.sun.intensity = s.li; 
    if (Math.abs(t - this.envT) > .025) {
      this.envT = t; u.disc.value = 0; const old = this.envRT; this.envRT = this.pm.fromScene(this.envScene, 0, .1, 20); this.scene.environment = this.envRT.texture; old?.dispose(); u.disc.value = 1;
    }
    this.wallM.emissiveIntensity = s.night * 2.2; this.gateM.emissiveIntensity = .12 + s.night * 1.5; this.adM.forEach(m => m.emissiveIntensity = .06 + s.night * 1.1); this.chevM.emissiveIntensity = .08 + s.night * .8;
    this.rampM.emissiveIntensity = .3 + s.night * .7;
    this.lampHead.color.setRGB(1, .72, .38).multiplyScalar(.25 + s.night * 9);
  },

  // ---------- relevo ----------
  zones() {
    this.zw = segs.map((_, i) => { const w = [0, 0, 0]; for (let j = -30; j <= 30; j += 3) w[segs[(i + j + NSEG) % NSEG].zone] += 1 / 21; return w; });
    this.hN = noiseField(256, 4, 5, 77); this.pal3 = { sand: C('#dcc08a'), wet: C('#a88a5c'), grass: C('#5f8a35'), forest: C('#3f6a2c'), city: C('#a59a8c'), rock: C('#7d7168'), dry: C('#8f9a48') };
  },
  hn(x, z, s) { const u = ((x / s % 1) + 1) % 1 * 256, v = ((z / s % 1) + 1) % 1 * 256, a = u | 0, b = v | 0, f = u - a, g = v - b, a1 = (a + 1) & 255, b1 = (b + 1) & 255, H = this.hN; return lerp(lerp(H[b * 256 + a], H[b * 256 + a1], f), lerp(H[b1 * 256 + a], H[b1 * 256 + a1], f), g); },
  seaW(x, z) { return 1 - smooth(1.3, 1.62, Math.abs(wrapA(Math.atan2(z, x) - Math.PI))); },
  height(x, z, i, dist, out, yb = TY[i]) {
    const y = lerp(TY[i], yb, smooth(9, 32, dist)) - .12, n = this.hn(x, z, 620), n2 = this.hn(x + 90, z, 150), id = track.id;
    if (id === 'cidade') return lerp(y + .16 * (1 - smooth(13, 17, dist)), 8 + Math.max(0, n - .3) * 520 * smooth(260, 900, dist), smooth(60, 320, dist));
    if (id === 'rural') return lerp(y, y + (n - .45) * 90 * smooth(40, 320, dist) + (n2 - .5) * 9 + Math.max(0, n - .35) * 330 * smooth(300, 1000, dist), smooth(15, 120, dist));
    if (id === 'montanha') {
      if (out) return y - Math.min(Math.max(0, dist - 11) * .62, 62) * (.75 + n2 * .5) * (1 - smooth(260, 620, dist)) + Math.max(0, n - .22) * 620 * smooth(300, 1000, dist);
      return y + Math.min(Math.max(0, dist - 12) * .95, 150) * (.35 + n2 * .9) * smooth(11, 30, dist);
    }
    const sea = out ? this.seaW(x, z) : 0, [, w1] = this.zw[i];
    const land = (out ? 8 + Math.max(0, n - .32) * 430 * smooth(60, 620, dist) + n2 * 16 : lerp(y, 14, .5) + (n - .45) * 70 * smooth(40, 260, dist) + n2 * 9) + w1 * 10 * n2;
    let h = lerp(y, land, smooth(13, 150, dist));
    if (sea > 0) h = lerp(h, lerp(y, -14, smooth(15, 96, dist)) + (n2 - .5) * 1.6 * smooth(18, 50, dist), sea);
    return h;
  },
  at(x, z) { const q = this.near(x, z); return this.height(x, z, ...q); },
  tint(h, i, dist, out, x, z, slope = 0) {
    const p = this.pal3, [b, f, c] = this.zw[i], n = this.hn(x, z, 46), o = p.grass.clone().lerp(p.dry, clamp((n - .4) * 2.2, 0, .8)).lerp(p.forest, clamp(f * .8 + smooth(120, 400, dist) * .7, 0, 1));
    if (track.id === 'cidade') return C('#6d6a70').multiplyScalar(.75 + n * .4).lerp(p.forest, smooth(170, 420, dist) * .9);
    if (track.id === 'rural') return p.dry.clone().lerp(p.grass, n * 1.1).lerp(C('#c2a552'), smooth(.52, .7, this.hn(z, x, 210)) * .7).lerp(p.forest, smooth(330, 700, dist) * .8).lerp(C('#a06c48'), 1 - smooth(8, 11.5, dist + (n - .5) * 4));
    if (track.id === 'montanha') return o.lerp(C('#8a7f6c'), 1 - smooth(8, 10.5, dist)).lerp(p.rock, smooth(.18, .42, slope)).lerp(p.forest, smooth(120, 400, dist) * .5 * (1 - smooth(.18, .5, slope)));
    o.lerp(p.city, c * (1 - smooth(34, 90, dist)) * .9);
    const sand = out ? b : b * (1 - smooth(10, 14, dist + (n - .5) * 5)); if (out && this.seaW(x, z) > .3 || !out) o.lerp(p.sand, sand * (1 - smooth(5.5, 8, h) * .9));
    if (h < 1) o.lerp(p.wet, smooth(1, .1, h)); return o.lerp(p.rock, smooth(.55, .95, slope));
  },
  near(x, z) { // segmento mais próximo, distância, lado de fora e altura média das pistas em volta
    let b = 1e18, k = 0, sw = 0, sy = 0; for (let i = 0; i < NSEG; i += 6) { const d = (TX[i] - x) ** 2 + (TZ[i] - z) ** 2, w = 1 / (d * d * d + 1); sw += w; sy += w * TY[i]; if (d < b) { b = d; k = i; } }
    for (let j = k - 5; j <= k + 5; j++) { const i = (j + NSEG) % NSEG, d = (TX[i] - x) ** 2 + (TZ[i] - z) ** 2; if (d < b) { b = d; k = i; } }
    return [k, Math.sqrt(b), Math.sin(TH[k]) * (z - TZ[k]) - Math.cos(TH[k]) * (x - TX[k]) < 0, sy / sw];
  },
  strip(lats, step, f, from = 0, to = NSEG) { // faixa ao longo da pista
    const P = [], T = [], K = [], I = [], w = lats.length, n = (to - from) / step, o = {};
    for (let a = 0; a <= n; a++) for (const l of lats) { const i = from + a * step; onTrack(i * SEG, l, o); const r = f(o, i % NSEG, l); P.push(o.x, r.y, o.z); T.push(l, i * 1.4); if (r.c) K.push(r.c.r, r.c.g, r.c.b); }
    for (let a = 0; a < n; a++) for (let j = 0; j < w - 1; j++) { const q = a * w + j; I.push(q, q + 1, q + w, q + 1, q + w + 1, q + w); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); if (K.length) g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
  },
  ground() {
    const mat = this.groundM = hook(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, map: PBR.get('chao').map, normalMap: PBR.get('chao').normal, aoMap: PBR.get('chao').orm, normalScale: new THREE.Vector2(.9, .9) }), { tN: this.noise }, [['v', 'uv_vertex', 'vMapUv=position.xz*.31;\n#ifdef USE_NORMALMAP\nvNormalMapUv=vAoMapUv=vMapUv;\n#endif\n']], '', 'uniform sampler2D tN;\n'); // capim onde o chão é verde, areia ou terra onde não é
    { const f = mat.onBeforeCompile; mat.onBeforeCompile = s => { f(s); s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'vec3 gm=texture2D(map,vMapUv).rgb; float gr=smoothstep(.0,.05,vColor.g-vColor.r); float far=smoothstep(25.,110.,length(vViewPosition)); diffuseColor.rgb*=mix(mix(gm.g,gm.r,gr),.88,far*.6)*(.8+.4*texture2D(tN,vMapUv*.07).r);'); }; }
    PBR.track(mat, [.95, 0]);
    const cut = r => { const a = []; for (const s of [-1, 1]) a.push(r.map(v => v * s)); return [a[0].reverse(), a[1]]; };
    for (const lats of cut([7.9, 9, 11, 14, 19, 26, 35, 46, 56])) {
      const g = this.strip(lats, 4, (o, i, l) => {
        const d = Math.abs(l); if (d < 8) return { y: TY[i] - .03, c: this.tint(TY[i], i, 8, l < 0, o.x, o.z) };
        const q = d > 12 ? this.near(o.x, o.z) : [i, d, l < 0, TY[i]], own = q[1] > d - 3, h = this.height(o.x, o.z, ...(own ? [i, d, l < 0, q[3]] : q));
        return { y: h - (d > 50 ? 1.6 : 0) - (own ? 0 : 3), c: this.tint(h, i, d, l < 0, o.x, o.z, d > 13 ? Math.abs(h - TY[i]) / (d - 7) * .55 : 0) };
      });
      const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.layers.set(1); m.frustumCulled = false; this.land.add(m);
    }
    const n = 220, size = 3600, g = new THREE.PlaneGeometry(size, size, n, n); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position, near = [], foam = new Uint8Array((n + 1) ** 2 * 4);
    for (let j = 0; j < p.count; j++) {
      const x = p.getX(j), z = p.getZ(j), q = this.near(x, z), h = this.height(x, z, ...q);
      near.push(q.slice(0, 3)); foam[j * 4] = clamp(h * 10 + 128, 0, 255); p.setY(j, h - 5 * (1 - smooth(30, 52, q[1])));
    }
    g.computeVertexNormals(); const N = g.attributes.normal, K = [];
    for (let j = 0; j < p.count; j++) { const c = this.tint(p.getY(j), ...near[j], p.getX(j), p.getZ(j), 1 - N.getY(j) + .25 * smooth(60, 160, p.getY(j))); K.push(c.r, c.g, c.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3));
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.layers.set(1); this.land.add(m);
    this.foam = new THREE.DataTexture(foam, n + 1, n + 1); this.foam.magFilter = this.foam.minFilter = THREE.LinearFilter; this.foam.needsUpdate = true; this.size = size;
  },

  // ---------- asfalto com poças e reflexo planar ----------
  road() {
    const g = this.strip([-8, -7.55, -7, 0, 7, 7.55, 8], 2, (o, i, l) => ({ y: TY[i] + (Math.abs(l) === 7.55 && !track.dirt ? .07 : 0) }));
    const m = hook(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, normalMap: PBR.get(track.dirt ? 'terra' : 'asfalto').normal, normalScale: new THREE.Vector2(1, 1).multiplyScalar(track.dirt ? .9 : .5) }), { tA: { value: PBR.get(track.dirt ? 'terra' : 'asfalto').map }, tO: { value: PBR.get(track.dirt ? 'terra' : 'asfalto').orm }, wet: { value: track.wet }, tN: this.noise, tR: { value: this.refRT.texture }, rM: this.refM, rOn: this.refOn }, [
      ['v', 'uv_vertex', 'vR=uv; vNormalMapUv=uv*.55;'], ['v', 'project_vertex', 'vec4 wq=modelMatrix*vec4(transformed,1.); vQ=wq.xyz; vT=rM*wq;'],
      ['f', 'map_fragment', `
        float ax=abs(vR.x), px=fwidth(vR.x)*.7+.004, ps=fwidth(vR.y)*.7+.004;
        vec3 nz=texture2D(tN,vR*.31).rgb, big=texture2D(tN,vR*vec2(.045,.011)).rgb;
        vec3 alb=texture2D(tA,vNormalMapUv).rgb, orm=texture2D(tO,vNormalMapUv).rgb; vec3 asp=vec3(.072,.073,.082)*(alb*1.15+.12)*orm.r*(.7+.55*big.g);
        asp*=1.-.22*smoothstep(.9,.0,abs(ax-2.9+.5*big.r));
        float ln=smoothstep(.085+px,.085,abs(ax-6.55))+smoothstep(.07+px,.07,abs(ax-2.33))*smoothstep(ps,-ps,abs(mod(vR.y,11.)-2.2)-2.2);
        asp=mix(asp,vec3(.78,.76,.7),clamp(ln,0.,1.)*(.55+.45*smoothstep(.2,.5,nz.g)));
        float kb=smoothstep(6.98-px,6.98+px,ax);
        #ifdef DIRT
        kb=0.; float rut=smoothstep(.95,.15,abs(abs(ax-3.)-1.05+.5*(big.r-.5))); asp=mix(vec3(.33,.17,.095),vec3(.46,.28,.165),big.g)*(alb*1.1+.2)*orm.r*(1.-.3*rut);
        float tuf=smoothstep(.62,.8,nz.r*.5+nz.b*.5+.35*smoothstep(.9,.0,abs(vR.x))*big.g)*(1.-rut); float edge=smoothstep(6.4,7.9,ax+(nz.r-.5)*2.4); asp=mix(asp,vec3(.13,.17,.045)*(.6+.8*nz.b),max(tuf*.8,edge*.75));
        #endif
        float st=mod(vR.y,${(LEN).toFixed(2)}); if(st<2.4){ float ck=mod(floor(vR.x/.8)+floor(st/.8),2.); asp=mix(vec3(.02),vec3(.8),ck); }
        vec3 kc=mix(vec3(.75,.05,.03),vec3(.8,.78,.72),smoothstep(-ps,ps,abs(mod(vR.y,3.2)-1.6)-.8));
        float pud=smoothstep(.6,.68,texture2D(tN,vR*vec2(.05,.021)).r*.75+nz.g*.25+wet)*(1.-kb);
        float damp=smoothstep(.45,.66,texture2D(tN,vR*vec2(.05,.021)).r*.75+nz.g*.25+wet)*(1.-kb);
        diffuseColor.rgb=mix(asp,kc*(.7+.4*nz.b),kb)*(1.-.5*damp);`],
      ['f', 'roughnessmap_fragment', 'roughnessFactor=mix(mix(orm.g*(.95-.1*nz.r),.38,damp),.04,pud);'],
      ['f', 'normal_fragment_maps', 'normal=normalize(mix(normal,nonPerturbedNormal,max(pud*.96,smoothstep(20.,90.,length(vViewPosition)))));'],
      ['f', 'opaque_fragment', `if(rOn>.5){ vec2 r=vT.xy/vT.w; vec3 vn=normalize(vViewPosition); float fr=.03+.97*pow(1.-clamp(dot(vn,nonPerturbedNormal),0.,1.),4.); float w=(pud+damp*.3*(1.-pud))*smoothstep(95.,35.,length(vViewPosition));
        r+=(normal.xz-nonPerturbedNormal.xz)*.05; vec3 rc=texture2D(tR,clamp(r,.002,.998)).rgb; outgoingLight=mix(outgoingLight,outgoingLight*.45+rc*.95,clamp(fr*w*1.25,0.,.92)); }`, 1],
    ], 'varying vec2 vR; varying vec3 vQ; varying vec4 vT; uniform mat4 rM;\n', 'varying vec2 vR; varying vec3 vQ; varying vec4 vT; uniform sampler2D tN,tR,tA,tO; uniform float rOn,wet;\n');
    if (track.dirt) m.defines = { ...m.defines, DIRT: 1 }; const r = new THREE.Mesh(g, m); r.receiveShadow = true; r.layers.set(1); r.frustumCulled = false; this.land.add(r);
  },
  reflect(cam, o) { // câmera espelhada no plano da pista sob o carro
    const c = this.refCam, n = V3(0, 1, 0), a = onTrack(o.d + 1400, 0), b = onTrack(o.d - 200, 0), f = V3(a.x - b.x, a.y - b.y, a.z - b.z).normalize();
    n.crossVectors(f, V3(-f.z, 0, f.x).normalize()).normalize(); if (n.y < 0) n.negate();
    const p0 = onTrack(o.d, 0), p = V3(p0.x, p0.y, p0.z), q = cam.getWorldPosition(V3()), v = p.clone().sub(q); if (v.dot(n) > 0) return;
    v.reflect(n).negate().add(p); const rot = new THREE.Matrix4().extractRotation(cam.matrixWorld), look = V3(0, 0, -1).applyMatrix4(rot).add(q), tg = p.clone().sub(look).reflect(n).negate().add(p);
    c.position.copy(v); c.up.set(0, 1, 0).applyMatrix4(rot).reflect(n); c.lookAt(tg); c.near = cam.near; c.far = 900; c.updateMatrixWorld(); c.projectionMatrix.copy(cam.projectionMatrix);
    this.refM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(n, p).applyMatrix4(c.matrixWorldInverse), k = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), e = c.projectionMatrix.elements;
    const w = new THREE.Vector4((Math.sign(k.x) + e[8]) / e[0], (Math.sign(k.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); k.multiplyScalar(2 / k.dot(w)); e[2] = k.x; e[6] = k.y; e[10] = k.z + 1 - .003; e[14] = k.w;
    c.layers.set(0); this.R.setRenderTarget(this.refRT); this.R.clear(); this.R.render(this.scene, c); this.R.setRenderTarget(null);
  },

  // ---------- mar ----------
  sea() {
    const g = new THREE.PlaneGeometry(9000, 9000); g.rotateX(-Math.PI / 2);
    const m = hook(new THREE.MeshStandardMaterial({ color: '#0d6a75', roughness: .1, transparent: true, normalMap: TEX.waterN, normalScale: new THREE.Vector2(.3, .3) }), { tH: { value: this.foam }, time: this.time, tN: this.noise }, [
      ['v', 'uv_vertex', 'vNormalMapUv=position.xz*.03; vP=position.xz;'],
      ['f', 'map_fragment', `vec2 hu=vec2(vP.x,vP.y)/${this.size.toFixed(1)}+.5; float dep=(hu.x<0.||hu.y<0.||hu.x>1.||hu.y>1.)?9.:(128./255.-texture2D(tH,hu).r)*25.5;
        float fz=texture2D(tN,vP*.06+time*.01).r*.6+texture2D(tN,vP*.21-time*.015).g*.4; float wv=fract(dep*.42+time*.11+fz*.5); float fo=smoothstep(2.6,.0,dep)*smoothstep(.72,.98,wv)*smoothstep(.3,.6,fz)+smoothstep(.45,.1,dep+fz*.3);
        diffuseColor.rgb=mix(mix(vec3(.05,.42,.42),diffuseColor.rgb*.55,smoothstep(0.,8.,dep)),vec3(.85),clamp(fo,0.,1.)); diffuseColor.a=max(smoothstep(-.1,3.2,dep)*.96,fo);`],
      ['f', 'roughnessmap_fragment', 'roughnessFactor=mix(.09,.8,clamp(fo,0.,1.));'],
      ['f', 'normal_fragment_maps', `{ vec3 a=texture2D(normalMap,vP*.031+vec2(time*.012,time*.02)).xyz*2.-1., b=texture2D(normalMap,vP*.083-vec2(time*.03,-time*.017)).xyz*2.-1.; float q=1./(1.+length(vViewPosition)*.006); vec3 wn=normalize(vec3((a.x+b.x)*.3*q,1.,(a.y+b.y)*.3*q)); normal=normalize((viewMatrix*vec4(wn,0.)).xyz); }`],
    ], 'varying vec2 vP;\n', 'varying vec2 vP; uniform sampler2D tH,tN; uniform float time;\n');
    const w = new THREE.Mesh(g, m); w.receiveShadow = false; w.layers.set(1); w.renderOrder = 6; this.land.add(w);
  },

  // ---------- cenário instanciado ----------
  props() {
    const SECT = 30, bag = {}, r = rng(77), o = {}, T = this.time;
    const add = (k, i, m, c) => ((bag[k] ||= Array.from({ length: SECT }, () => []))[Math.floor(i / NSEG * SECT)].push([m, c]));
    const std = p => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, ...p });
    const sway = (m, k) => hook(m, { time: T }, [['v', 'begin_vertex', `#ifdef USE_INSTANCING
      vec3 ip=instanceMatrix[3].xyz; transformed.xz+=vec2(sin(time*1.3+ip.x*.3+position.y*.4),cos(time*1.1+ip.z*.3))*${k}*max(position.y,0.);
      #endif`], ['f', 'normal_fragment_begin', '', 0]], 'uniform float time;\n');
    const leafy = (map, k) => { const m = sway(std({ map, alphaTest: .45, side: THREE.DoubleSide, roughness: .75 }), k), f = m.onBeforeCompile; m.onBeforeCompile = s => { f(s); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); }; return m; };
    const leaf = leafy(TEX.leaf, '.012'), palmM = leafy(TEX.frond, '.02'), grassM = leafy(TEX.grass, '.16'), plain = PBR.mat('pelo', 1.2), metal = PBR.mat('metal', .9, { metalness: .6 });
    const flat = c => PBR.mat('concreto', .4, { color: c, vertexColors: false });
    this.towerM = new THREE.MeshStandardMaterial({ map: TEX.tower, emissiveMap: TEX.towerE, emissive: 0xffffff, emissiveIntensity: 2.1, roughness: 1, metalness: 1, normalMap: TEX.towerN, roughnessMap: TEX.towerR, metalnessMap: TEX.towerR });
    PBR.track(this.towerM, [.5, .3]);
    this.wallM = new THREE.MeshStandardMaterial({ map: TEX.wall, normalMap: TEX.wallN, roughnessMap: TEX.wallR, emissiveMap: TEX.wallE, emissive: 0xffffff, emissiveIntensity: 0, roughness: .92 });
    this.lampHead = new THREE.MeshBasicMaterial({ fog: false });
    const glow = (color, frag, extra = {}) => new THREE.ShaderMaterial({ uniforms: { night: this.night, col: { value: C(color) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, ...extra,
      vertexShader: 'varying vec2 vUv; varying vec3 vN,vV; void main(){ vUv=uv; vec4 p=instanceMatrix*vec4(position,1.); p=modelViewMatrix*p; vN=normalize(normalMatrix*mat3(instanceMatrix)*normal); vV=normalize(-p.xyz); gl_Position=projectionMatrix*p; }',
      fragmentShader: `uniform float night; uniform vec3 col; varying vec2 vUv; varying vec3 vN,vV; void main(){ float a; ${frag} gl_FragColor=vec4(col*a*night,0.); }` });
    const pool = glow('#ffa552', 'float d=length(vUv-.5)*2.; a=pow(max(1.-d,0.),2.)*.34;', { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    const cone = glow('#ffc183', 'a=pow(abs(dot(normalize(vN),vV)),2.2)*pow(vUv.y,2.2)*.2;');
    const disk = new THREE.PlaneGeometry(1, 1); disk.rotateX(-Math.PI / 2);
    const lc = new THREE.CylinderGeometry(.25, 3.6, 7.4, 20, 1, true); lc.translate(2.1, 3.9, 0); const lh = box(.62, .04, .22); lh.translate(2.1, 7.6, 0); const lp = new THREE.PlaneGeometry(15, 15); lp.rotateX(-Math.PI / 2); lp.translate(2.1, .06, 0);
    this.adM = TEX.ads.map(t => new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, roughness: .5 }));
    this.chevM = new THREE.MeshStandardMaterial({ map: TEX.chev, emissiveMap: TEX.chev, emissive: 0xffffff, roughness: .5 });
    const plane = (w, h, y, z) => { const g = new THREE.PlaneGeometry(w, h); g.rotateY(Math.PI); g.translate(0, y, z); return g; }, flip = g => { const q = g.clone(), t = q.attributes.uv; for (let i = 0; i < t.count; i++) t.setX(i, 1 - t.getX(i)); return q; };
    const chev = plane(2.4, 1.2, 1.75, 0), K = { // geometria, material, alcance, sombra, camada
      tree: [once('tree', () => treeGeo('#8fc257', '#2e5f2c', 3)), leaf, 700, 1], ipe: [once('ipe', () => treeGeo('#ffd84a', '#c98a12', 5)), leaf, 800, 1], ipeRosa: [once('rosa', () => treeGeo('#ff9cc8', '#b44482', 8)), leaf, 800, 1], palm: [PALM, palmM, 800, 1], bush: [BUSH, leaf, 260, 1, 1], grass: [GRASS, grassM, 120, 0, 1], rock: [ROCK, PBR.mat('rocha', .5), 500, 1], sunshade: [SHADE, std({ side: THREE.DoubleSide }), 420, 1],
      lamp: [LAMP, metal, 600, 1], lampHead: [lh, this.lampHead, 1500, 0], lampCone: [lc, cone, 420, 0, 1], lampPool: [lp, pool, 700, 0, 1], sign: [SIGN, metal, 500, 1], chevR: [chev, this.chevM, 700, 0], chevL: [flip(chev), this.chevM, 700, 0], adPost: [ADPOST, metal, 800, 1], ad0: [plane(6, 3, 4.5, 0), this.adM[0], 1100, 0], ad1: [plane(6, 3, 4.5, 0), this.adM[1], 1100, 0], ad2: [plane(6, 3, 4.5, 0), this.adM[2], 1100, 0],
      casa: [houseGeo(8, 6.4, 8, 3, 2), this.wallM, 900, 1], predio: [houseGeo(12, 28.8, 12, 4, 9), this.wallM, 2600, 1], roof: [ROOF, std({ normalMap: TEX.tile, roughness: .7 }), 900, 1], laje: [box(12.6, .8, 12.6), flat('#b9b2a6'), 2600, 0],
    };
    if (track.id === 'cidade') { [[15, 20], [15, 34], [16, 56], [18, 92]].forEach(([w, h], i) => K['torre' + i] = [towerGeo(w, h, w, i * 5 + 1), this.towerM, 2600, 1]); TEX.neon.forEach((t, i) => K['neon' + i] = [box(2.3, 6.9, .18), new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(3.4, 3.4, 3.4) }), 900, 0]); Object.assign(K, { crown: [merge([-1, 1].flatMap(s => [[box(1, .035, .03), null, M4(0, 0, s * .5)], [box(.03, .035, 1), null, M4(s * .5, 0, 0)]])), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 3, 3) }), 2600, 0], bridge: [bridgeGeo(), PBR.mat('concreto', .35), 1200, 1] }); }
    if (track.id === 'montanha') Object.assign(K, { pine: [once('pine', pineGeo), leaf, 800, 1], arauc: [once('arauc', araucGeo), leaf, 900, 1], post: [merge([[box(.12, .95, .12), '#8f9299', M4(0, .45, 0)]]), metal, 260, 0], column: [box(.7, 6.4, .7), flat('#a39c92'), 700, 1], tube: [box(.5, .08, 2.4), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.2, 3) }), 700, 0] });
    if (track.id === 'rural') Object.assign(K, { arauc: [once('arauc', araucGeo), leaf, 900, 1], cow: [cowGeo(), plain, 420, 1], hay: [hayGeo(), PBR.mat('palha', .8), 500, 1], barn: [barnGeo(), PBR.mat('madeira', .35), 1500, 1], mill: [millGeo(), metal, 1200, 1], corn: [cornGeo(), leafy(TEX.corn, '.03'), 260, 1, 1], post: [merge([[cyl(.07, .09, 1.5, 6), '#6b5038', M4(0, .65, 0)]]), PBR.mat('casca', 1.5), 260, 1] });
    const walls = ['#ff9d78', '#58b8b4', '#ffd877', '#f4efe2', '#e0788a', '#9cc4e0', '#f0b25a'].map(C), q = (v, s) => v + (r() - .5) * s;
    const sit = (i, lat) => { onTrack(i * SEG, lat, o); if (Math.abs(lat) >= 8) o.y = this.at(o.x, o.z); return o; };
    segs.forEach((s, i) => s.things.forEach(t => {
      const lat = t.x * HALF, p = sit(i, lat), h = p.h, y = p.y, M = (ry, sc = 1, dy = 0) => M4(p.x, y + dy, p.z, 0, ry, 0, sc);
      if (t.k === 'house') { const w = h + (lat < 0 ? Math.PI / 2 : -Math.PI / 2), c = walls[t.e * 7 | 0], hs = .9 + t.e * .25; add('casa', i, M4(p.x, y - .3, p.z, 0, w, 0, 1, hs, 1), c); add('roof', i, M4(p.x, y - .35 + 6.4 * hs, p.z, 0, w, 0, 9.2, 2.3, 9.2)); }
      else if (t.k === 'lamp') { const w = h + (lat > 0 ? 0 : Math.PI); for (const k of ['lamp', 'lampHead', 'lampCone', 'lampPool']) add(k, i, M(w)); const a = onTrack(i * SEG, lat - Math.sign(lat) * 2.1); this.lamps.push(V3(a.x, y + 7.2, a.z)); }
      else if (t.k === 'sign') { add('sign', i, M(h)); add(t.e > 0 ? 'chevR' : 'chevL', i, M(h)); }
      else if (t.k === 'ad') { add('adPost', i, M(h)); add('ad' + t.e, i, M(h)); }
      else if (t.k === 'bridge') add('bridge', i, M(h));
      else if (t.k === 'barn' || t.k === 'mill') add(t.k, i, M(h + (lat > 0 ? -.4 : .4), 1, -.2));
      else add(t.k, i, M(r() * 7, /sunshade|cow|hay/.test(t.k) ? 1 : q(1.05, .5), t.k === 'rock' ? .2 : -.05), t.k === 'tree' ? C('#fff').lerp(C(r() < .5 ? '#d8ff9a' : '#9fd0a0'), r() * .6) : undefined);
    }));
    this.extras(add, r, sit, walls);
    for (let n = 0; n < (track.id === 'cidade' ? 500 : 2600); n++) { // mata e prédios distantes
      const i = r() * NSEG | 0, s = r() < .5 ? -1 : 1, lat = s * (36 + r() ** 1.6 * 230), z = this.zw[i], p = onTrack(i * SEG, lat), nq = this.near(p.x, p.z), [k, d, out] = nq;
      if (d < (track.id === 'cidade' ? 190 : track.id === 'rural' ? 60 : 30)) continue; const y = this.height(p.x, p.z, ...nq); if (track.id === 'praia' && y < 3) continue;
      if (track.id === 'montanha') { add(r() < .68 ? 'pine' : 'arauc', i, M4(p.x, y - .4, p.z, 0, r() * 7, 0, q(1.25, .8))); continue; }
      if (track.id === 'rural' && r() < .45) continue;
      if (track.id === 'praia' && z[2] > .6 && d > 42 && d < 130) { if (r() < .2) { const e = .35 + r() * .9, w = TH[k] + (r() < .5 ? 0 : Math.PI / 2); add('predio', i, M4(p.x, y - 2, p.z, 0, w, 0, 1, e, 1), walls[r() * 7 | 0].clone().lerp(C('#fff'), .45)); add('laje', i, M4(p.x, y - 2 + 28.8 * e, p.z, 0, w, 0)); } }
      else add(out && z[0] > .5 ? 'palm' : r() < .84 ? 'tree' : r() < .6 ? 'ipe' : 'ipeRosa', i, M4(p.x, y - .2, p.z, 0, r() * 7, 0, q(1.2, .7)));
    }
    for (let n = 0; n < (track.id === 'cidade' ? 0 : 15000); n++) { const i = r() * NSEG, s = r() < .5 ? -1 : 1, lat = s * (8.5 + r() ** 1.5 * 20), z = this.zw[i | 0]; if (r() < z[2] * .9 || z[0] > .1 && (s < 0 || lat < 13)) continue; const p = sit(i, lat); add('grass', i, M4(p.x, p.y - .05, p.z, 0, r() * 7, 0, q(1, .7)), C('#86ad48').lerp(C('#56813a'), r())); }
    this.chunks = [];
    for (const k in bag) bag[k].forEach(list => {
      if (!list.length) return; const [g, m, far, sh, layer] = K[k], e = new THREE.InstancedMesh(g, m, list.length);
      list.forEach(([a, c], i) => { e.setMatrixAt(i, a); if (k !== 'lampHead' && !/Cone|Pool/.test(k)) e.setColorAt(i, c || C('#fff')); });
      e.castShadow = !!sh; e.receiveShadow = !!sh || k === 'grass'; if (layer) e.layers.set(1); if (/Cone|Pool/.test(k)) e.renderOrder = 8; e.computeBoundingSphere(); this.land.add(e); this.chunks.push({ e, far, k });
    });
    this.glow = glow;
    // pórtico
    const G = new THREE.Group(), truss = merge([-8.9, 8.9].flatMap(x => [...[-.4, .4].flatMap(a => [-.4, .4].map(b => [cyl(.07, .07, 7.6, 6), '#e8e4dc', M4(x + a, 3.8, b)])), ...Array.from({ length: 9 }, (_, i) => [box(.9, .07, .9), i % 2 ? '#f04e33' : '#e8e4dc', M4(x, .5 + i * .85, 0)])]).concat([[box(18.8, 2.5, .5), '#22303c', M4(0, 7.2, 0)]]));
    this.gateM = new THREE.MeshStandardMaterial({ map: TEX.gate, emissiveMap: TEX.gate, emissive: 0xffffff, roughness: .4 }); const t1 = new THREE.Mesh(truss, metal), b1 = new THREE.Mesh(plane(18.4, 2.3, 7.2, -.27), this.gateM), b2 = new THREE.Mesh(b1.geometry, this.gateM); b2.rotation.y = Math.PI; t1.castShadow = true;
    G.add(t1, b1, b2); const p = onTrack(0, 0); G.position.set(p.x, p.y, p.z); G.rotation.y = p.h; this.land.add(G);
    this.cans = new THREE.InstancedMesh(CAN, PBR.mat('tinta', .8, { emissive: '#ff5a20', emissiveIntensity: .4 }), cans.length); this.cans.castShadow = true; this.cans.frustumCulled = false; this.land.add(this.cans);
  },

  // objetos próprios de cada pista
  extras(add, r, sit, walls) {
    const M = PBR.mat('metal', .7, { color: '#b9bec6', vertexColors: false, side: THREE.DoubleSide }), mesh = (g, m, sh = true) => { const e = new THREE.Mesh(g, m); e.castShadow = sh; e.receiveShadow = true; e.frustumCulled = false; this.land.add(e); };
    if (track.id === 'cidade') {
      const tone = ['#8e93a6', '#a58d86', '#6f7c92', '#b7b0a4', '#7c6f8c', '#93a09a'].map(C), glow = ['#39d0ff', '#ff4fa3', '#ffb52e', '#b98cff'].map(C), S = [15, 15, 16, 18], H = [20, 34, 56, 92];
      const tower = (i, x, z, w, n, sy) => { const y = this.at(x, z); add('torre' + n, i, M4(x, y - 1, z, 0, w, 0, 1, sy, 1), tone[r() * 6 | 0]); if (r() < .4) add('crown', i, M4(x, y - 1 + H[n] * sy + .2, z, 0, w, 0, S[n] + .5, 20, S[n] + .5), glow[r() * 4 | 0]); };
      for (let i = 0; i < NSEG - 10; i += 12) for (const s of [-1, 1]) { // fachadas ao longo da rua, com letreiros
        const lat = s * 24.5, p = onTrack(i * SEG, lat), d = this.near(p.x, p.z)[1]; if (d < 23 || Math.abs(segs[i].curve) > 1.5) continue;
        tower(i, p.x, p.z, p.h, r() < .45 ? 0 : r() < .7 ? 1 : 2, .8 + r() * .5);
        if (r() < .62) { const q = onTrack((i + 4) * SEG, s * 15.1); add('neon' + (r() * 6 | 0), i, M4(q.x, q.y + 6 + r() * 5, q.z, 0, q.h + Math.PI, 0)); }
      }
      for (let gx = -900; gx <= 900; gx += 30) for (let gz = -800; gz <= 800; gz += 30) { const x = gx + (r() - .5) * 6, z = gz + (r() - .5) * 6, [k, d] = this.near(x, z); if (d < 48 || d > 330 || r() < .22) continue; tower(k, x, z, 0, Math.min(3, r() * 2.2 + (d < 200 ? .9 : .2) | 0), .7 + r() * .7); }
    }
    if (track.id === 'montanha') {
      for (const y of [.42, .72]) mesh(this.strip([-8.75, -8.74], 2, (o, i, l) => ({ y: TY[i] + y + (l === -8.75 ? 0 : .2) })), M);
      for (let i = 0; i < NSEG; i += 3) { const p = onTrack(i * SEG, -8.82); add('post', i, M4(p.x, p.y, p.z, 0, p.h, 0)); }
      const con = PBR.mat('concreto', .3, { color: '#a39c92', vertexColors: false, side: THREE.DoubleSide });
      for (const [a, b] of galleries) {
        mesh(this.strip([-10, -9.99, 10.19, 10.2, 10.21], 2, (o, i, l) => ({ y: TY[i] + (l === -10 ? 6.3 : l === -9.99 ? 7.3 : l === 10.19 ? 8.4 : l === 10.2 ? 6.3 : -1) }), a, b), con);
        mesh(this.strip([-10, 10.2], 2, (o, i) => ({ y: TY[i] + 6.3 }), a, b), con);
        for (let i = a; i <= b; i += 8) { const p = onTrack(i * SEG, -9.7); add('column', i, M4(p.x, p.y + 3.1, p.z, 0, p.h, 0)); const q = onTrack((i + 4) * SEG, 0); if (i < b) add('tube', i, M4(q.x, q.y + 6.2, q.z, 0, q.h, 0)); }
      }
    }
    if (track.id === 'rural') {
      const wire = new THREE.MeshStandardMaterial({ color: '#8f8a80', metalness: .6, roughness: .5, side: THREE.DoubleSide });
      for (const s of [-1, 1]) {
        for (const y of [.5, .85, 1.2]) mesh(this.strip([s * 11.5, s * 11.5 + .01], 2, (o, i, l) => ({ y: this.height(o.x, o.z, i, 11.5, s < 0) + y + (l === s * 11.5 ? 0 : .035) })), wire, false);
        for (let i = 0; i < NSEG; i += 3) { const p = onTrack(i * SEG, s * 11.5); add('post', i, M4(p.x, this.height(p.x, p.z, i, 11.5, s < 0), p.z, 0, r() * 7, 0)); }
      }
      for (const [u, s] of [[.1, 1], [.27, -1], [.46, 1], [.63, -1], [.82, 1]]) for (let j = 0; j < 130; j++) for (let k = 0; k < 15; k++) { // milharal
        const i = Math.floor(u * NSEG) + j, p = sit(i, s * (34 + k * 1.7)); add('corn', i, M4(p.x, p.y - .1, p.z, 0, p.h + r() * .6, 0, .85 + r() * .35), C('#fff').lerp(C('#c9d96a'), r() * .6));
      }
    }
  },

  // ---------- veículos, todos instanciados ----------
  cars(kind) {
    if (this.fleet) { this.scene.remove(this.fleet); this.fleet.traverse(o => { if (o.isInstancedMesh) { o.geometry.dispose(); o.dispose(); } }); }
    this.fleet = new THREE.Group(); this.scene.add(this.fleet); const V = this.veh = VEHICLES[kind](), nw = V.wheels.length * 8;
    const old = this.fleetM ||= []; let at = 0; // os materiais são reaproveitados: recompilar na troca de veículo trava a tela
    const mk = (g, m, n = 8) => { if (old[at]) { m.dispose(); m = old[at]; } else old[at] = m; at++; const e = new THREE.InstancedMesh(g, m, n); e.frustumCulled = false; this.fleet.add(e); return e; };
    // alfa 0 marca os veículos para o desfoque de movimento não borrá-los
    const keep = m => hook(m, {}, [['f', 'dithering_fragment', 'gl_FragColor.a=0.;']]), solid = [['f', 'dithering_fragment', 'gl_FragColor.a=0.;']], gloss = () => PBR.mat('laca', 3, { vertexColors: false, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: 1.15 }, solid, THREE.MeshPhysicalMaterial), skin = (kind, rep, o) => PBR.mat(kind, rep, o, solid);
    const lamp = () => keep(new THREE.MeshBasicMaterial({ fog: false })), part = (metalness = .25, roughness = .5) => keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness, metalness }));
    const c = this.car = { paint: mk(V.paint, gloss()), stripe: mk(V.stripe, gloss()), wing: mk(V.wing, gloss()), glass: mk(V.glass, keep(new THREE.MeshPhysicalMaterial({ color: '#070a10', roughness: .05, metalness: .1, clearcoat: 1, envMapIntensity: 1.5 }))), dark: mk(V.dark, skin('plastico', 1.5)), pipe: mk(V.pipe, skin('cromo', 1.3)), turbo: mk(V.turbo, skin('tinta', 1.5)), tail: mk(V.tail, lamp()), head: mk(V.head, lamp()), tire: mk(STD_WHEEL.tire, skin('borracha', 1.4), nw), rim: mk(STD_WHEEL.rim, skin('cromo', 1.7), nw), knob: mk(STD_WHEEL.knob, skin('borracha', 1.4), nw) };
    for (const k in c) { c[k].castShadow = k !== 'tail' && k !== 'head'; c[k].receiveShadow = c[k].castShadow; }
    for (const k of ['paint', 'stripe', 'wing', 'tail', 'head', 'rim']) for (let i = 0; i < c[k].count; i++) c[k].setColorAt(i, C('#fff'));
    const b = new THREE.ConeGeometry(2.1, 15, 20, 1, true); b.rotateX(-Math.PI / 2); b.translate(0, 0, 7.5); const [by, bz] = V.beam, flat = (w, l, z) => { const g = new THREE.PlaneGeometry(w, l); g.rotateX(-Math.PI / 2); g.translate(0, .08, z); return g; }, off = { polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 };
    c.beam = mk(merge(V.beams.map(s => [b, null, M4(s, by, bz, .035, s * .05)])), this.glow('#ffe2b0', 'a=pow(abs(dot(normalize(vN),vV)),2.)*pow(vUv.y,2.6)*.13;'));
    c.pool = mk(flat(7, 20, bz + 10), this.glow('#ffdca0', 'vec2 q=(vUv-vec2(.5,.35))*vec2(2.,1.7); a=pow(max(1.-length(q),0.),1.6)*.22;', off));
    c.neon = mk(flat(...V.neon, 0), this.glow('#27d8ff', 'vec2 q=abs(vUv-.5)*2.; a=pow(max(1.-length(pow(q,vec2(2.5))),0.),1.3)*1.5;', { ...off, uniforms: { night: { value: 1 }, col: { value: C('#27d8ff') } } }));
    for (const k of ['beam', 'pool', 'neon']) { c[k].layers.set(1); c[k].renderOrder = 8; }
  },
  setCar(n, m, color, spin, steer, brake, gear) {
    const c = this.car, V = this.veh, q = this.night.value, no = this.none ||= new THREE.Matrix4().makeScale(0, 0, 0), on = k => gear.acc.includes(k) ? m : no, col = C(color), W = V.wheels.length;
    for (const k of ['paint', 'stripe', 'glass', 'dark', 'tail', 'head', 'beam', 'pool']) c[k].setMatrixAt(n, m);
    for (const k of ['wing', 'pipe', 'turbo', 'neon']) { const e = gear.acc.includes(k); if (e) this.used[k] = 1; c[k].setMatrixAt(n, on(k)); } if (gear.tire === 'mud') this.used.knob = 1;
    c.paint.setColorAt(n, col); c.wing.setColorAt(n, col); c.stripe.setColorAt(n, gear.acc.includes('stripe') ? C(col.r + col.g + col.b > 1.7 ? '#1a1c26' : '#f4f1ea') : col);
    c.tail.setColorAt(n, new THREE.Color(1, .03, .035).multiplyScalar(brake ? 7 : .55 + q * 2)); c.head.setColorAt(n, new THREE.Color(1, .9, .72).multiplyScalar(.8 + q * 7));
    const rim = C({ std: '#e6e6ec', slick: '#e0442e', mud: '#4b4d55', sport: '#ffb526' }[gear.tire]), fat = gear.tire === 'mud' ? 1.12 : gear.tire === 'slick' ? 1.14 : 1;
    V.wheels.forEach(([x, z, r, wd], i) => { const a = m.clone().multiply(M4(x, r, z, 0, z > 0 ? steer : 0, 0)).multiply(M4(0, 0, 0, spin * .35 / r, x < 0 ? Math.PI : 0, 0, wd * fat, r / .35, r / .35)), j = n * W + i; c.tire.setMatrixAt(j, a); c.rim.setMatrixAt(j, a); c.rim.setColorAt(j, rim); c.knob.setMatrixAt(j, gear.tire === 'mud' ? a : no); });
  },

  // desenha só os n primeiros veículos e só as peças que alguém está usando
  fleetDraw(n) {
    const W = this.veh.wheels.length; for (const k in this.car) { const e = this.car[k]; e.count = ['tire', 'rim', 'knob'].includes(k) ? n * W : n; e.visible = !['wing', 'pipe', 'turbo', 'neon', 'knob'].includes(k) || !!this.used[k]; e.instanceMatrix.needsUpdate = true; if (e.instanceColor) e.instanceColor.needsUpdate = true; }
    this.used = {};
  },
  used: {}, obM: {},

  // ---------- rampas, moedas e obstáculos ----------
  course() {
    const ch = PBR.get('chapa'), sm = PBR.mat('chapa', .5, { metalness: .5 }), R = rampGeo(), tm = this.rampM = new THREE.MeshStandardMaterial({ map: TEX.ramp, emissiveMap: TEX.ramp, emissive: 0xffffff, emissiveIntensity: .35, roughness: 1, metalness: .4 }); hook(tm, {}, [['v', 'uv_vertex', '\n#ifdef USE_NORMALMAP\nvNormalMapUv=vRoughnessMapUv=vMetalnessMapUv=uv*vec2(2.,4.5);\n#endif\n']]); Object.assign(tm, { normalMap: ch.normal, roughnessMap: ch.orm, metalnessMap: ch.orm }); PBR.track(tm, [.5, .9]);
    const A = new THREE.InstancedMesh(R.body, sm, ramps.length), B = new THREE.InstancedMesh(R.top, tm, ramps.length); A.castShadow = A.receiveShadow = B.receiveShadow = true;
    ramps.forEach((r, i) => { const a = onTrack(r.z, r.x * HALF), b = onTrack(r.z + RAMP.len * U, r.x * HALF), m = M4(a.x, a.y, a.z, -Math.atan2(b.y - a.y, RAMP.len), Math.atan2(b.x - a.x, b.z - a.z), 0); m.copy(M4(a.x, a.y, a.z).multiply(new THREE.Matrix4().makeRotationY(Math.atan2(b.x - a.x, b.z - a.z))).multiply(M4(0, 0, 0, -Math.atan2(b.y - a.y, RAMP.len)))); A.setMatrixAt(i, m); B.setMatrixAt(i, m); });
    this.coinI = new THREE.InstancedMesh(coinGeo(), new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .75, roughness: .25, emissive: '#ff9d00', emissiveIntensity: .55 }), coins.length); this.coinI.castShadow = true;
    for (const e of [A, B, this.coinI]) { e.frustumCulled = false; this.land.add(e); } this.obI = null; if (obst.length) this.obstacles();
  },
  obstacles() {
    if (this.obI) for (const k in this.obI) { const e = this.obI[k]; this.land.remove(e); e.geometry.dispose(); e.dispose(); }
    if (this.warn) { this.warn.parent?.remove(this.warn); this.warn.geometry.dispose(); this.warn.dispose(); }
    this.warn = new THREE.InstancedMesh(warnGeo(), this.warnM ||= new THREE.MeshBasicMaterial({ vertexColors: true }), obst.length); this.warn.frustumCulled = false; this.land.add(this.warn);
    this.obI = {}; const by = {}; for (const o of obst) { o.n = (by[o.k] ||= []).length; by[o.k].push(o); const p = onTrack(o.z, o.x * HALF); o.p = [p.x, p.y, p.z, p.h + (OBST[o.k].turn ? Math.PI / 2 : o.k === 'cone' || o.k === 'rock' ? o.ry : 0)]; }
    for (const k in by) { const wet = k === 'oil' || k === 'mud', e = this.obI[k] = new THREE.InstancedMesh(OBST[k].geo(), this.obM[k] ||= wet ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .06, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }) : PBR.mat(...({ cone: ['plastico', 1.2], barrier: ['tinta', 1.5], drum: ['tinta', 1.5], tires: ['borracha', 1.1], rock: ['rocha', .6], hay: ['palha', .8], cow: ['pelo', 1.5], log: ['casca', .8] })[k], k === 'cow' ? {} : { emissive: '#ffffff', emissiveIntensity: .03 }), by[k].length); e.castShadow = !wet; e.receiveShadow = true; e.frustumCulled = false; if (wet) e.layers.set(1); this.land.add(e); }
  },
  drawCourse() { // só o que está perto entra na lista
    const t = this.time.value, far = 300 * this.reach * U, near = z => { const g = (((z - P.d + 20 * U) % LAP) + LAP) % LAP; return g < far + 20 * U; }; let n = 0;
    coins.forEach((c, i) => { if (c.t || !near(c.z)) return; if (!c.p) { const o = onTrack(c.z, c.x * HALF); c.p = [o.x, o.y, o.z]; } this.coinI.setMatrixAt(n++, M4(c.p[0], c.p[1] + .85 + c.h, c.p[2], 0, t * 3 + i * .5, 0)); });
    const put = (e, n) => { e.count = n; e.visible = n > 0; e.instanceMatrix.needsUpdate = true; }, by = {}; put(this.coinI, n); n = 0; if (!this.obI) return;
    for (const o of obst) {
      const f = o.fly; if (!f && (o.t || !near(o.z))) continue; const k = by[o.k] = by[o.k] || 0; by[o.k]++;
      if (f) { this.obI[o.k].setMatrixAt(k, M4(f.x, f.y, f.z, f.t * f.sx, o.p[3] + f.t * 3, f.t * f.sz)); continue; }
      this.obI[o.k].setMatrixAt(k, M4(o.p[0], o.p[1], o.p[2], 0, o.p[3], 0)); const dx = cam.position.x - o.p[0], dz = cam.position.z - o.p[2], z = clamp(Math.hypot(dx, dz) / 20, 1, 3.4);
      this.warn.setMatrixAt(n++, M4(o.p[0], o.p[1] + ({ cone: 1.6, tires: 1.7, log: 1.5, oil: 1.1, mud: 1.1 }[o.k] || 2.3) + z * .5 - .5 + Math.sin(t * 5) * .1, o.p[2], 0, Math.atan2(dx, dz), 0, z));
    }
    put(this.warn, n); for (const k in this.obI) put(this.obI[k], by[k] || 0);
  },

  // ---------- partículas ----------
  sparks() {
    const N = this.pn = 420, g = new THREE.BufferGeometry(); for (const [k, s] of [['position', 3], ['col', 4], ['size', 1]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(N * s), s).setUsage(THREE.DynamicDrawUsage));
    this.pu = { value: 500 }; const m = new THREE.ShaderMaterial({ uniforms: { px: this.pu, tN: this.noise }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: 'attribute vec4 col; attribute float size; varying vec4 c; varying float s; uniform float px; void main(){ c=col; s=size+position.x; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=min(size*px/max(-p.z,.3),420.); }',
      fragmentShader: 'varying vec4 c; varying float s; uniform sampler2D tN; void main(){ vec2 q=gl_PointCoord-.5; float d=1.-smoothstep(.05,.5,length(q)); if(c.a>0.) d*=.45+.9*texture2D(tN,gl_PointCoord*.3+s).r; gl_FragColor=vec4(c.rgb*d,c.a*d); }' });
    const p = this.pts = new THREE.Points(g, m); p.frustumCulled = false; p.layers.set(1); p.renderOrder = 9; this.scene.add(p);
    const r = rng(8); this.motes = Array.from({ length: 90 }, () => [r() * 50 - 25, r() * 5, r() * 50 - 25, r() * 7]);
  },
  drawParts(parts, car) {
    const g = this.pts.geometry.attributes, N = this.pn, s = this.pal, t = this.time.value; let n = 0;
    const put = (x, y, z, r, gg, b, a, size) => { if (n >= N) return; g.position.setXYZ(n, x, y, z); g.col.setXYZW(n, r, gg, b, a); g.size.setX(n++, size); };
    const lum = .25 + s.li * .2 + (1 - s.night) * .15, sm = s.fog.clone().lerp(C('#fff'), .35).multiplyScalar(lum), du = C('#b99466').multiplyScalar(lum);
    for (const p of parts) {
      const a = p.t / p.l;
      if (p.k === 'fire') put(p.x, p.y, p.z, 6 * a, (1.2 + 3 * a) * a, (.3 + 4 * a * a) * a, 0, p.r * (.5 + a));
      else if (p.k === 'spark') put(p.x, p.y, p.z, 9 * a, 5 * a, 1.5 * a, 0, p.r);
      else { const c = p.k === 'dust' ? du : sm, q = a * (p.k === 'dust' ? .5 : .28); put(p.x, p.y, p.z, c.r * q, c.g * q, c.b * q, q, p.r * (3 - 2 * a)); }
    }
    // vaga-lumes à noite, pólen de dia
    for (const [x, y, z, f] of this.motes) { const w = (v, c) => c + ((v - c + 25) % 50 + 50) % 50 - 25, X = w(x + Math.sin(t * .4 + f) * 2, car.x), Z = w(z + Math.cos(t * .3 + f) * 2, car.z), k = s.night * Math.max(0, Math.sin(t * 2 + f * 3)) * 2.2 + (1 - s.night) * .12; put(X, car.y + .4 + y + Math.sin(t + f) * .4, Z, k * .8, k, k * lerp(.7, .25, s.night), 0, .09); }
    for (const k in g) g[k].needsUpdate = true; this.pts.geometry.setDrawRange(0, n);
  },

  update(dt, pos, fwd, cam) {
    this.time.value += dt; const L = this.sun, t = L.target.position.copy(pos).addScaledVector(fwd, 32), q = 124 / L.shadow.mapSize.x * 4; t.set(Math.round(t.x / q) * q, t.y, Math.round(t.z / q) * q); L.position.copy(t).addScaledVector(this.lightDir, 200); t.y = pos.y; L.target.updateMatrixWorld();
    const n = this.night.value; this.beam.intensity = n * 260; this.beam.position.copy(pos).addScaledVector(fwd, 2).y += .75; this.beam.target.position.copy(pos).addScaledVector(fwd, 26).y -= .2; this.beam.target.updateMatrixWorld();
    const near = n > 0 ? this.lamps.map(p => [p.distanceToSquared(pos), p]).sort((a, b) => a[0] - b[0]) : []; this.lampL.forEach((l, i) => { const e = near[i]; if (e) l.position.copy(e[1]); l.intensity = e ? n * 150 * smooth(44, 22, Math.sqrt(e[0])) : 0; });
    const c = V3(); for (const k of this.chunks) { const b = k.e.boundingSphere; k.e.visible = c.copy(b.center).distanceTo(cam.position) - b.radius < k.far * this.reach && !(k.k.startsWith('lamp') && /Cone|Pool/.test(k.k) && n <= 0) && !(k.k === 'grass' && this.q === 0); }
  },
};
