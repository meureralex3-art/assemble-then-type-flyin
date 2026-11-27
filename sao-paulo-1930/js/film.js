// São Paulo 1930 — direction: shot list, camera moves, transitions and the film-stock look.
import * as THREE from 'three';
import { buildCentro, buildPaulista, buildBairro } from './sets.js';

export const DURATION = 150;

// Each shot: set, [t0, t1], camera keys {t, p, l} in absolute seconds, look grade.
// Overlapping shots crossfade.
export function shotList(S) {
  const c = S.centro.info, b = S.bairro.info, p = S.paulista.info;
  const RX = c.RX, yR = c.yR, D = c.deckY;
  return [
    // 1 — the city from above (0:00–0:20)
    { set: 'centro', t0: 0, t1: 21.2, sepia: 0.15, exp: 1.0, shadow: 900, keys: [
      { t: 0, p: [-640, 300, 980], l: [60, 10, -200] },
      { t: 10, p: [-470, 250, 640], l: [120, 15, -280] },
      { t: 21.2, p: [-300, 190, 330], l: [170, 25, -380] }] },
    // 2 — streets and transport (0:20–0:45)
    { set: 'centro', t0: 20.2, t1: 33.4, sepia: 0.0, exp: 1.05, shadow: 160, keys: [
      { t: 20.2, p: [RX + 5.9, yR + 3.6, 262], l: [RX - 0.5, yR + 3.2, 150] },
      { t: 33.4, p: [RX + 5.7, yR + 3.2, 218], l: [RX - 0.8, yR + 3.0, 100] }] },
    { set: 'centro', t0: 32.4, t1: 46.0, sepia: 0.0, exp: 1.05, shadow: 140, keys: [
      { t: 32.4, p: [RX + 5.2, yR + 1.75, -138], l: [RX - 6, yR + 2.6, -170] },
      { t: 46.0, p: [RX + 4.6, yR + 1.75, -136], l: [RX - 1.5, yR + 3.4, -60] }] },
    // 3 — the heart of the city: Anhangabaú, Viaduto do Chá, Theatro Municipal (0:45–1:10)
    { set: 'centro', t0: 45.0, t1: 58.6, sepia: 0.45, exp: 1.0, shadow: 260, keys: [
      { t: 45.0, p: [-12, 2.3, 150], l: [8, 15, 0] },
      { t: 52.0, p: [-20, 12, 165], l: [20, 20, -40] },
      { t: 58.6, p: [-32, 27, 178], l: [50, 26, -150] }] },
    { set: 'centro', t0: 57.6, t1: 71.0, sepia: 0.45, exp: 1.0, shadow: 220, keys: [
      { t: 57.6, p: [72, D + 2.0, 3.2], l: [-150, D + 6, 55] },
      { t: 71.0, p: [-62, D + 2.4, 4.0], l: [-178, D + 7, 98] }] },
    // 4 — Avenida Paulista (1:10–1:35)
    { set: 'paulista', t0: 70.0, t1: 84.6, sepia: 0.9, exp: 1.02, shadow: 240, keys: [
      { t: 70.0, p: [-420, 7.5, 5], l: [-60, 5.5, 0] },
      { t: 84.6, p: [-250, 9.5, 3], l: [120, 7, -4] }] },
    { set: 'paulista', t0: 83.6, t1: 96.0, sepia: 0.9, exp: 1.02, shadow: 200, keys: [
      { t: 83.6, p: [p.TX0 + 118, 1.9, -50], l: [p.TX0 + 25, 4.5, -38] },
      { t: 90.0, p: [p.TX0 + 108, 2.1, -53], l: [p.TX0 - 10, 0, -95] },
      { t: 96.0, p: [p.TX0 + 98, 2.4, -56], l: [p.TX0 - 60, -20, -240] }] },
    // 5 — everyday life (1:35–2:00)
    { set: 'bairro', t0: 95.0, t1: 101.6, sepia: 0.0, exp: 1.05, shadow: 90, keys: [
      { t: 95.0, p: [b.SHOP.x + 5.5, 1.7, -0.5], l: [b.SHOP.x - 0.5, 2.0, -8] },
      { t: 101.6, p: [b.SHOP.x + 3.8, 1.7, -2.2], l: [b.SHOP.x - 0.8, 2.0, -8] }] },
    { set: 'bairro', t0: 100.6, t1: 107.6, sepia: 0.0, exp: 1.05, shadow: 110, keys: [
      { t: 100.6, p: [-4, 2.6, 7.5], l: [24, 1.2, 30] },
      { t: 107.6, p: [6, 2.3, 11.5], l: [32, 1.1, 36] }] },
    { set: 'bairro', t0: 106.6, t1: 114.2, sepia: 0.0, exp: 1.05, shadow: 160, keys: [
      { t: 106.6, p: [40, 2.0, 2.8], l: [175, 12, -2] },
      { t: 114.2, p: [62, 2.3, 2.2], l: [175, 14, -2] }] },
    { set: 'bairro', t0: 113.2, t1: 121.0, sepia: 0.0, exp: 1.05, shadow: 90, keys: [
      { t: 113.2, p: [b.CAFE.x + 10, 1.85, -5.4], l: [b.CAFE.x - 2, 1.1, -7.0] },
      { t: 121.0, p: [b.CAFE.x + 8, 1.8, -5.5], l: [b.CAFE.x - 3, 1.0, -7.0] }] },
    // 6 — a city in transformation (2:00–2:30)
    { set: 'bairro', t0: 120.0, t1: 131.0, sepia: 0.3, exp: 1.0, shadow: 160, keys: [
      { t: 120.0, p: [b.BUILD.x + 20, 2.5, -5], l: [b.BUILD.x, 7, 14] },
      { t: 131.0, p: [b.BUILD.x + 26, 12, -9], l: [b.BUILD.x - 10, 9, 14] }] },
    { set: 'centro', t0: 130.0, t1: 150, sepia: 0.6, exp: 0.98, shadow: 900, keys: [
      { t: 130.0, p: [30, 34, 70], l: [80, 18, -300] },
      { t: 140.0, p: [-60, 150, 520], l: [110, 20, -380] },
      { t: 150.0, p: [-260, 420, 1250], l: [120, 0, -420] }] },
  ];
}

function hermite(keys, t, key) {
  if (t <= keys[0].t) return keys[0][key];
  if (t >= keys[keys.length - 1].t) return keys[keys.length - 1][key];
  let i = 0; while (i < keys.length - 2 && t > keys[i + 1].t) i++;
  const k0 = keys[i], k1 = keys[i + 1];
  const tan = (j) => { const a = keys[Math.max(0, j - 1)], b = keys[Math.min(keys.length - 1, j + 1)]; return b[key].map((v, c) => (v - a[key][c]) / (b.t - a.t)); };
  // ease in/out at the ends of a shot: zero tangent at the first and last key
  const m0 = i === 0 ? k0[key].map(() => 0) : tan(i), m1 = i + 1 === keys.length - 1 ? k1[key].map(() => 0) : tan(i + 1);
  const dt = k1.t - k0.t, s = (t - k0.t) / dt, s2 = s * s, s3 = s2 * s;
  const h00 = 2 * s3 - 3 * s2 + 1, h10 = s3 - 2 * s2 + s, h01 = -2 * s3 + 3 * s2, h11 = s3 - s2;
  // linear-ish blend so 2-key shots glide rather than ease fully
  const lin = k0[key].map((v, c) => v + (k1[key][c] - v) * s);
  const her = k0[key].map((v, c) => h00 * v + h10 * dt * m0[c] + h01 * k1[key][c] + h11 * dt * m1[c]);
  const w = keys.length === 2 ? 0.55 : 1;
  return her.map((v, c) => v * w + lin[c] * (1 - w));
}

const FILM_FRAG = `
precision highp float;
uniform sampler2D tA, tB;
uniform float mixAB, frame, sepia, exposure, fade, grain;
uniform vec2 res;
varying vec2 vUv;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
vec3 samp(sampler2D t, vec2 uv){
  vec2 px = 0.75 / res;
  vec3 c = texture2D(t, uv).rgb * 0.44;
  c += texture2D(t, uv + vec2(px.x, 0.0)).rgb * 0.14; c += texture2D(t, uv - vec2(px.x, 0.0)).rgb * 0.14;
  c += texture2D(t, uv + vec2(0.0, px.y)).rgb * 0.14; c += texture2D(t, uv - vec2(0.0, px.y)).rgb * 0.14;
  return c;
}
void main(){
  float f = frame;
  vec2 weave = vec2(hash(vec2(f, 1.3)) - 0.5, hash(vec2(f, 2.7)) - 0.5) * vec2(0.0010, 0.0016);
  vec2 uv = clamp(vUv + weave, 0.001, 0.999);
  vec3 c = mix(samp(tA, uv), samp(tB, uv), mixAB);
  c = aces(c * exposure);
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  l = pow(l, 1.0 / 2.2);
  l = mix(l, smoothstep(0.03, 0.97, l), 0.55);
  // halation-ish lift of the blacks, like a worn print
  l = 0.035 + l * 0.94;
  l *= 1.0 + (hash(vec2(f, 7.1)) - 0.5) * 0.06;
  vec2 d = (vUv - 0.5) * vec2(1.0, 0.82);
  l *= 1.0 - 0.6 * pow(clamp(length(d) * 1.32, 0.0, 1.2), 2.6);
  l += (hash(vUv * res + vec2(f * 13.17, f * 7.3)) - 0.5) * grain;
  for (int i = 0; i < 7; i++) {
    float fi = float(i);
    vec2 p = vec2(hash(vec2(f, fi * 3.1)), hash(vec2(fi * 7.7, f)));
    float r = (0.8 + hash(vec2(f * 0.37, fi)) * 3.0) / res.y;
    float on = step(0.62, hash(vec2(fi, f * 1.3)));
    float dd = length((vUv - p) * vec2(res.x / res.y, 1.0));
    float tone = hash(vec2(fi * 1.9, f)) > 0.35 ? 0.04 : 0.92;
    l = mix(l, tone, on * smoothstep(r, r * 0.35, dd) * 0.8);
  }
  float seg = floor(f / 7.0);
  float sx = hash(vec2(seg, 9.0)), scr = step(0.55, hash(vec2(seg, 3.0)));
  float lineD = abs(vUv.x - sx - 0.003 * sin(vUv.y * 17.0 + f * 0.3));
  l = mix(l, 0.82, scr * smoothstep(1.4 / res.x, 0.0, lineD) * 0.45);
  vec3 bw = vec3(l);
  vec3 sp = vec3(l * 1.08 + 0.015, l * 0.95 + 0.005, l * 0.76);
  vec3 col = mix(bw, sp, sepia) * fade;
  gl_FragColor = vec4(col, 1.0);
}`;

export async function createFilm(canvas, { width, height }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, logarithmicDepthBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.shadowMap.enabled = !window.__NOSHADOW__;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, width / height, 0.3, 9000);
  const hemi = new THREE.HemisphereLight(0xdfe3e6, 0x7d7465, 1.25); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff2de, 2.4);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.5;
  scene.add(sun, sun.target);
  const sunDir = new THREE.Vector3(0.42, 0.78, 0.46).normalize();
  // sky dome (overcast, "garoa" haze)
  const sky = new THREE.Mesh(new THREE.SphereGeometry(8000, 24, 12), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    uniforms: { top: { value: new THREE.Color('#aab4bd') }, hor: { value: new THREE.Color('#dedad2') } },
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top, hor; varying vec3 d; void main(){ float h = clamp(d.y, 0.0, 1.0); gl_FragColor = vec4(mix(hor, top, pow(h, 0.6)), 1.0); }',
  }));
  sky.renderOrder = -1; scene.add(sky);

  const S = { centro: buildCentro(), paulista: buildPaulista(), bairro: buildBairro() };
  for (const s of Object.values(S)) { s.group.visible = false; scene.add(s.group); }
  const shots = shotList(S);

  const rtOpts = { type: THREE.HalfFloatType, samples: (window.__MSAA__ ?? 4) };
  const rtA = new THREE.WebGLRenderTarget(width, height, rtOpts), rtB = new THREE.WebGLRenderTarget(width, height, rtOpts);
  const post = new THREE.ShaderMaterial({
    uniforms: { tA: { value: rtA.texture }, tB: { value: rtB.texture }, mixAB: { value: 0 }, frame: { value: 0 }, sepia: { value: 0 }, exposure: { value: 1 }, fade: { value: 1 }, grain: { value: 0.085 }, res: { value: new THREE.Vector2(width, height) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: FILM_FRAG, depthTest: false, depthWrite: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post); quad.frustumCulled = false;
  const postScene = new THREE.Scene(); postScene.add(quad);
  const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const look = new THREE.Vector3();
  function renderShot(shot, t, target) {
    const set = S[shot.set];
    for (const s of Object.values(S)) s.group.visible = s === set;
    scene.fog = new THREE.Fog(set.fog.color, set.fog.near, set.fog.far);
    scene.background = new THREE.Color(set.fog.color);
    const _p0 = performance.now();
    set.kit.update(t);
    for (const sm of set.smokes) sm.update(t);
    (window.__PROF__ ||= { upd: 0, rnd: 0 }).upd += performance.now() - _p0;
    const p = hermite(shot.keys, t, 'p'), l = hermite(shot.keys, t, 'l');
    camera.position.set(...p); look.set(...l); camera.lookAt(look);
    camera.fov = shot.fov || 42; camera.far = set.fog.far + 400; camera.updateProjectionMatrix();
    const fwd = look.clone().sub(camera.position).setY(0).normalize();
    const R = shot.shadow;
    const c = camera.position.clone().addScaledVector(fwd, R * 0.6); c.y = set.h(c.x, c.z);
    const sc = sun.shadow.camera; sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.near = 1; sc.far = R * 4 + 800; sc.updateProjectionMatrix();
    sun.target.position.copy(c); sun.position.copy(c).addScaledVector(sunDir, R * 2 + 300); sun.target.updateMatrixWorld();
    sky.position.copy(camera.position);
    const _p1 = performance.now();
    renderer.setRenderTarget(target); renderer.render(scene, camera);
    if (window.__PROF__.sync) renderer.getContext().finish();
    window.__PROF__.rnd += performance.now() - _p1;
  }

  function renderAt(t, frame) {
    const act = shots.filter(s => t >= s.t0 && t <= s.t1);
    const A = act[0] || shots[shots.length - 1], B = act[1];
    if (window.__DIRECT__) { renderShot(A, t, null); return {}; }
    renderShot(A, t, rtA);
    let mix = 0, sep = A.sepia, exp = A.exp;
    if (B) {
      renderShot(B, t, rtB);
      mix = Math.max(0, Math.min(1, (t - B.t0) / (A.t1 - B.t0)));
      mix = mix * mix * (3 - 2 * mix);
      sep = A.sepia + (B.sepia - A.sepia) * mix; exp = A.exp + (B.exp - A.exp) * mix;
    }
    const u = post.uniforms;
    u.mixAB.value = mix; u.frame.value = frame; u.sepia.value = sep; u.exposure.value = exp;
    u.fade.value = Math.min(1, t / 2.2, (DURATION - t) / 3.0);
    u.fade.value = Math.max(0, u.fade.value);
    renderer.setRenderTarget(null); renderer.render(postScene, postCam);
    return { shot: shots.indexOf(A), blend: B ? shots.indexOf(B) : -1 };
  }
  return { renderAt, shots, S };
}
