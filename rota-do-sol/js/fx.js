// Pós-processamento: desfoque de movimento, profundidade de campo, bloom, raios de sol e correção de cor.
const FX = {
  init(R) {
    this.R = R; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.sc = new THREE.Scene(); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.sc.add(this.quad); this.prev = new THREE.Matrix4();
    const V = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', H = 'varying vec2 u; uniform sampler2D t,tD; uniform vec2 px; uniform float nr,fr; float lin(float d){ return nr*fr/(fr-d*(fr-nr)); }\n';
    const mk = (f, x = {}) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: H + f, depthTest: false, depthWrite: false, uniforms: { t: { value: null }, tD: { value: null }, px: { value: new THREE.Vector2() }, nr: { value: 1 }, fr: { value: 1 }, ...x } });
    const v = a => ({ value: a });
    // alfa 0 = carro: não recebe nem espalha borrão
    this.mot = mk(`uniform mat4 inv,pre; uniform float amt; void main(){ vec4 c=texture2D(t,u); float d=texture2D(tD,u).r; vec4 w=inv*vec4(u*2.-1.,d*2.-1.,1.); w/=w.w; vec4 p=pre*w; vec2 v=(u-(p.xy/p.w*.5+.5))*amt*c.a; float l=length(v); v*=min(1.,.045/max(l,1e-5));
      vec3 s=c.rgb; float n=1.; float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)-.5; if(l>.0006) for(int i=-4;i<=4;i++){ vec4 q=texture2D(t,u+v*(float(i)+j)/8.); float k=step(.5,q.a); s+=q.rgb*k; n+=k; } gl_FragColor=vec4(s/n,c.a); }`, { inv: v(new THREE.Matrix4()), pre: v(new THREE.Matrix4()), amt: v(.5) });
    this.dof = mk(`uniform float foc,rng,mx; uniform vec2 farR; float coc(float z){ float n=clamp((foc-rng-z)/max(foc,1.),0.,1.)*1.6; float f=smoothstep(farR.x,farR.y,z); return clamp(max(n,f),0.,1.)*mx; }
      void main(){ float z=lin(texture2D(tD,u).r), c0=coc(z); vec4 c=texture2D(t,u); vec3 s=c.rgb; float w=1.; for(int i=0;i<26;i++){ float r=sqrt((float(i)+.5)/26.)*mx, a=float(i)*2.39996; vec2 q=u+vec2(cos(a),sin(a))*r*px; float zq=lin(texture2D(tD,q).r), cq=coc(zq); if(zq>z) cq=min(cq,c0); float k=smoothstep(r-1.,r+1.,cq); s+=min(texture2D(t,q).rgb,vec3(24.))*k; w+=k; } gl_FragColor=vec4(s/w,c.a); }`, { foc: v(8), rng: v(3), mx: v(0), farR: v(new THREE.Vector2(200, 900)) });
    this.pre = mk('void main(){ vec3 s=vec3(0.); for(int i=0;i<4;i++){ vec3 c=min(texture2D(t,u+(vec2(mod(float(i),2.),floor(float(i)/2.))*2.-1.)*px*.5).rgb,vec3(30.)); float l=max(c.r,max(c.g,c.b)); s+=c*smoothstep(.9,2.2,l)/(1.+l*.04); } gl_FragColor=vec4(s*.25,1.); }');
    this.down = mk('void main(){ vec3 s=texture2D(t,u).rgb*4.; for(int i=0;i<4;i++) s+=texture2D(t,u+(vec2(mod(float(i),2.),floor(float(i)/2.))*2.-1.)*px).rgb; gl_FragColor=vec4(s/8.,1.); }');
    this.up = mk('uniform sampler2D b; uniform float k; void main(){ vec3 s=vec3(0.); for(int i=0;i<8;i++){ float a=float(i)*.7854; s+=texture2D(t,u+vec2(cos(a),sin(a))*px*1.3).rgb; } gl_FragColor=vec4(texture2D(b,u).rgb+s/8.*k,1.); }', { b: v(null), k: v(.9) });
    this.ray = mk('uniform vec2 sun; uniform float k; void main(){ vec2 d=(sun-u)*.9/28.; vec2 q=u+d*fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5); vec3 s=vec3(0.); float w=1.; for(int i=0;i<28;i++){ float sky=step(.99995,texture2D(tD,q).r); s+=min(texture2D(t,q).rgb,vec3(5.))*sky*w*smoothstep(.75,.0,length((q-sun)*vec2(1.5,1.))); w*=.955; q+=d; } gl_FragColor=vec4(s/28.*k,1.); }', { sun: v(new THREE.Vector2()), k: v(1) });
    this.fin = mk(`uniform sampler2D bl,ry; uniform float bloom,exp,sat,time,ca; uniform vec3 gain,lift; 
      void main(){ vec2 e=(u-.5); float r2=dot(e,e); vec3 c; c.r=texture2D(t,u-e*r2*ca).r; c.g=texture2D(t,u).g; c.b=texture2D(t,u+e*r2*ca).b; c+=texture2D(bl,u).rgb*bloom+texture2D(ry,u).rgb; c*=exp;
      c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.); c=mix(c,c*c*(3.-2.*c),.22); c=c*gain+lift*(1.-c); float l=dot(c,vec3(.2126,.7152,.0722)); c=max(mix(vec3(l),c,sat),0.); c*=1.-r2*.62;
      c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); c+=(fract(sin(dot(gl_FragCoord.xy+time,vec2(12.9898,78.233)))*43758.5)-.5)*.016; gl_FragColor=vec4(c,1.); }`, { bl: v(null), ry: v(null), bloom: v(.16), exp: v(1), sat: v(1), time: v(0), ca: v(0), gain: v(C('#fff')), lift: v(C('#000')) });
    this.black = new THREE.DataTexture(new Uint8Array(4), 1, 1); this.black.needsUpdate = true;
  },
  size(w, h, q) {
    this.rts?.forEach(r => { r.depthTexture?.dispose(); r.dispose(); }); this.rts = []; this.w = w; this.h = h; this.q = q;
    const rt = (a, b, o = {}) => { const r = new THREE.WebGLRenderTarget(Math.max(2, a | 0), Math.max(2, b | 0), { type: THREE.HalfFloatType, depthBuffer: false, ...o }); this.rts.push(r); return r; };
    this.main = rt(w, h, { depthBuffer: true, samples: [0, 2, 4][q] }); this.main.depthTexture = new THREE.DepthTexture(w, h); this.main.depthTexture.type = THREE.UnsignedIntType;
    if (q) { this.a = rt(w, h); this.b = rt(w, h); } this.rays = rt(w / 4, h / 4); this.dn = []; this.upR = []; for (let i = 1; i <= (q ? 6 : 4); i++) { this.dn.push(rt(w >> i, h >> i)); this.upR.push(rt(w >> i, h >> i)); }
  },
  pass(m, src, dst) { const s = src.texture || src, r = dst || this.main; m.uniforms.t.value = s; m.uniforms.px.value.set(1 / (src.width || r.width), 1 / (src.height || r.height)); this.quad.material = m; this.R.setRenderTarget(dst); this.R.render(this.sc, this.cam); },
  render(scene, cam, o) { // o: pal, sun, blur, dof, ca, time
    const { R, main: A, q } = this; R.setRenderTarget(A); R.clear(); R.shadowMap.needsUpdate = q > 0 || o.cut || !!(this.odd = !this.odd); // no Leve a sombra é refeita quadro sim, quadro não
    R.render(scene, cam);
    for (const m of [this.mot, this.dof, this.ray]) { m.uniforms.tD.value = A.depthTexture; m.uniforms.nr.value = cam.near; m.uniforms.fr.value = cam.far; }
    const vp = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); let cur = A;
    if (q && o.blur > 0) { const k = this.mot.uniforms; k.inv.value.copy(vp).invert(); k.pre.value.copy(this.prev); k.amt.value = o.blur; this.pass(this.mot, cur, this.a); cur = this.a; } this.prev.copy(vp);
    if (q > (o.race ? 1 : 0) && o.dof.mx > 0) { const k = this.dof.uniforms; k.foc.value = o.dof.foc; k.rng.value = o.dof.rng; k.mx.value = o.dof.mx * this.h / 720; k.farR.value.set(...o.dof.far); this.pass(this.dof, cur, this.b); cur = this.b; }
    this.pass(this.pre, cur, this.dn[0]); for (let i = 1; i < this.dn.length; i++) this.pass(this.down, this.dn[i - 1], this.dn[i]);
    let b = this.dn[this.dn.length - 1]; for (let i = this.dn.length - 2; i >= 0; i--) { this.up.uniforms.b.value = this.dn[i].texture; this.pass(this.up, b, this.upR[i]); b = this.upR[i]; }
    const f = this.fin.uniforms, s = cam.position.clone().addScaledVector(o.sun, 1000).project(cam), look = V3(0, 0, -1).applyQuaternion(cam.quaternion).dot(o.sun); f.ry.value = this.black;
    if (look > .1 && o.ray > 0) { const k = this.ray.uniforms; k.sun.value.set(s.x * .5 + .5, s.y * .5 + .5); k.k.value = o.ray * smooth(.1, .6, look); this.pass(this.ray, A, this.rays); f.ry.value = this.rays.texture; }
    f.bl.value = b.texture; f.exp.value = o.pal.exp; f.gain.value.copy(o.pal.gain); f.lift.value.copy(o.pal.lift); f.sat.value = o.pal.sat; f.ca.value = o.ca; f.time.value = o.time % 10; this.pass(this.fin, cur, null);
  },
};
