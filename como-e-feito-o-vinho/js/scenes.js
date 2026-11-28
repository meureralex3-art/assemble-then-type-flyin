// Cenas 3D procedurais do vídeo "Como é feito o vinho?" (Three.js r160).
// Cada tomada é uma função render(t) com t em segundos desde o início da tomada.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// ---------- utilidades ----------
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const rr = (a, b) => a + (b - a) * rnd();
const ease = (x) => x * x * (3 - 2 * x);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

function loadImage(src) {
  return new Promise((ok, err) => { const i = new Image(); i.onload = () => ok(i); i.onerror = err; i.src = src; });
}
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
// foto desfocada (fundo com profundidade de campo)
function blurredPhoto(img, blur, sx = 0, sy = 0, sw = img.width, sh = img.height, tint = null) {
  return canvasTex(sw, sh, (g, w, h) => {
    g.filter = `blur(${blur}px) saturate(1.1)`;
    g.drawImage(img, sx - blur * 2, sy - blur * 2, sw + blur * 4, sh + blur * 4, -blur * 2, -blur * 2, w + blur * 4, h + blur * 4);
    g.filter = 'none';
    if (tint) { g.fillStyle = tint; g.fillRect(0, 0, w, h); }
  });
}
function backdrop(scene, tex, dist, cam, scale = 1.15) {
  const h = 2 * dist * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * scale;
  const ar = tex.image.width / tex.image.height;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(h * ar, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, fog: false, depthWrite: false }));
  m.renderOrder = -1;
  scene.add(m);
  return m;
}

// ---------- uvas ----------
const grapeGeo = new THREE.SphereGeometry(1, 20, 14);
function grapeMaterial() {
  return new THREE.MeshPhysicalMaterial({
    color: 0x2b1838, roughness: 0.55, metalness: 0, clearcoat: 0.15, clearcoatRoughness: 0.6, envMapIntensity: 0.5,
    sheen: 0.8, sheenColor: new THREE.Color(0x7d86b8), sheenRoughness: 0.6,
  });
}
const stemMat = new THREE.MeshStandardMaterial({ color: 0x6b5a2c, roughness: 0.8 });
function makeBunch(n = 70, withDew = false) {
  const g = new THREE.Group();
  const pts = [];
  // cacho em forma de cone invertido, com "ombro" lateral
  for (let i = 0; i < n * 3 && pts.length < n; i++) {
    const y = -rnd() * 1.0;
    const rad = 0.36 * Math.pow(1 + y, 0.8) + 0.08 + (y > -0.3 ? 0.1 * Math.max(0, Math.sin(rnd() * 3)) : 0);
    const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * rad;
    const p = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r * 0.85);
    if (pts.every((q) => q.distanceTo(p) > 0.085)) pts.push(p);
  }
  // mantém só as bagas externas visíveis + algumas internas
  const mesh = new THREE.InstancedMesh(grapeGeo, grapeMaterial(), pts.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  pts.forEach((p, i) => {
    const r = rr(0.058, 0.07);
    q.setFromEuler(new THREE.Euler(rr(0, 3), rr(0, 3), rr(0, 3)));
    s.set(r, r * 1.08, r);
    m.compose(p, q, s); mesh.setMatrixAt(i, m);
    const c = new THREE.Color(0x2b1838).offsetHSL(rr(-0.02, 0.02), rr(-0.05, 0.05), rr(-0.03, 0.04));
    mesh.setColorAt(i, c);
  });
  mesh.castShadow = true; mesh.receiveShadow = true;
  g.add(mesh);
  // engaço
  const stem = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.5, 0), new THREE.Vector3(0.02, 0, 0), new THREE.Vector3(-0.04, 0.22, 0.02), new THREE.Vector3(0.05, 0.42, 0)]), 16, 0.018, 6), stemMat);
  stem.castShadow = true;
  g.add(stem);
  if (withDew) {
    const dewMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.02, metalness: 0, transparent: true, opacity: 0.55, clearcoat: 1, ior: 1.33, envMapIntensity: 2.5 });
    const dew = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), dewMat, pts.length * 2);
    let k = 0;
    pts.forEach((p) => {
      for (let j = 0; j < 2; j++) {
        if (rnd() < 0.35) continue;
        const dir = new THREE.Vector3(rr(-1, 1), rr(-0.2, 1), rr(-1, 1)).normalize();
        const pos = p.clone().addScaledVector(dir, 0.066);
        const r = rr(0.006, 0.014);
        m.compose(pos, q.identity(), s.set(r, r * 0.8, r)); dew.setMatrixAt(k++, m);
      }
    });
    dew.count = k;
    g.add(dew);
  }
  return g;
}
function leafShape() {
  const s = new THREE.Shape();
  const P = [];
  for (let i = 0; i <= 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const lobes = 1 + 0.28 * Math.cos(5 * a) + 0.08 * Math.cos(10 * a + 0.5);
    const r = 0.5 * lobes * (a > Math.PI * 1.35 && a < Math.PI * 1.65 ? 0.55 : 1);
    P.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r * 0.95 + 0.1));
  }
  s.setFromPoints(P);
  return s;
}
const leafTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#4f6b22'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(200,210,120,0.45)'; g.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i - 2) * 0.7; g.beginPath(); g.moveTo(w / 2, h * 0.7);
    g.lineTo(w / 2 + Math.cos(a) * w * 0.48, h * 0.7 + Math.sin(a) * h * 0.6); g.stroke();
  }
});
function makeLeaf(scale = 1) {
  const geo = new THREE.ShapeGeometry(leafShape(), 12);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i); pos.setZ(i, 0.12 * (x * x + y * y) - 0.04 * Math.sin(x * 9)); }
  geo.computeVertexNormals();
  const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) + 0.5, pos.getY(i) + 0.4);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: leafTex, roughness: 0.65, side: THREE.DoubleSide, color: 0xc8d890 }));
  m.scale.setScalar(scale); m.castShadow = true; m.receiveShadow = true;
  return m;
}

// ---------- garrafa e taça ----------
function bottleProfile() {
  const p = [];
  const add = (r, y) => p.push(new THREE.Vector2(r, y));
  add(0.0, 0); add(0.34, 0.0); add(0.37, 0.03); add(0.37, 1.12);
  for (let i = 1; i <= 12; i++) { const a = i / 12; add(0.37 - 0.245 * (1 - Math.cos(a * Math.PI)) / 2, 1.12 + 0.3 * a); }
  add(0.122, 1.5); add(0.112, 2.08); add(0.13, 2.1); add(0.13, 2.17); add(0.11, 2.19);
  return p;
}
function makeBottle({ label = true, wine = 1, cork = true, capsule = true } = {}) {
  const g = new THREE.Group();
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x0b2410, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.9, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.0, side: THREE.DoubleSide });
  const body = new THREE.Mesh(new THREE.LatheGeometry(bottleProfile(), 48), glass);
  body.castShadow = true; g.add(body);
  // vinho
  const wineMat = new THREE.MeshStandardMaterial({ color: 0x2a0408, roughness: 0.3 });
  const wineMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.355, 0.355, 1, 32), wineMat);
  wineMesh.position.y = 0.02; g.add(wineMesh);
  g.userData.setFill = (f) => { const h = Math.max(0.001, f * 1.06); wineMesh.scale.y = h; wineMesh.position.y = 0.02 + h / 2; wineMesh.visible = f > 0.01; };
  g.userData.setFill(wine);
  const corkM = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.12, 20), new THREE.MeshStandardMaterial({ color: 0xc49a6a, roughness: 0.9 }));
  corkM.position.y = 2.14; corkM.visible = cork; g.add(corkM); g.userData.cork = corkM;
  const capM = new THREE.Mesh(new THREE.CylinderGeometry(0.137, 0.126, 0.42, 32, 1, true), new THREE.MeshPhysicalMaterial({ color: 0x5a0a14, roughness: 0.35, metalness: 0.6, clearcoat: 0.6, side: THREE.DoubleSide }));
  capM.position.y = 1.99; capM.visible = capsule; g.add(capM); g.userData.capsule = capM;
  const capTop = new THREE.Mesh(new THREE.CircleGeometry(0.137, 32), capM.material); capTop.rotation.x = -Math.PI / 2; capTop.position.y = 2.2; capTop.visible = capsule; g.add(capTop); g.userData.capTop = capTop;
  const lab = new THREE.Mesh(new THREE.CylinderGeometry(0.376, 0.376, 0.7, 48, 1, true, -0.85, 1.7), new THREE.MeshStandardMaterial({ map: LABEL_TEX, roughness: 0.85 }));
  lab.position.y = 0.58; lab.visible = label; g.add(lab); g.userData.label = lab;
  return g;
}
// rótulo sem texto: papel creme com ornamento de cacho e vinha
const LABEL_TEX = canvasTex(512, 400, (g, w, h) => {
  g.fillStyle = '#efe6d2'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(120,100,70,${Math.random() * 0.05})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
  g.strokeStyle = '#7a1420'; g.lineWidth = 3; g.strokeRect(40, 30, 432, 340); g.lineWidth = 1; g.strokeRect(50, 40, 412, 320);
  g.fillStyle = '#7a1420';
  const cx = 256, cy = 170;
  for (let r = 0; r < 5; r++) for (let c = 0; c <= 4 - r; c++) { g.beginPath(); g.arc(cx - (4 - r) * 9 + c * 18, cy - 30 + r * 16, 8, 0, 7); g.fill(); }
  g.strokeStyle = '#3f5a1e'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, cy - 40); g.quadraticCurveTo(cx + 10, cy - 60, cx + 30, cy - 62); g.stroke();
  g.fillStyle = '#7a1420'; g.fillRect(176, 270, 160, 5); g.fillRect(206, 290, 100, 3);
});
function makeWineGlass(level = 0.45) {
  const g = new THREE.Group();
  const p = [];
  const add = (r, y) => p.push(new THREE.Vector2(r, y));
  add(0.001, 0); add(0.26, 0.0); add(0.26, 0.012); add(0.05, 0.03); add(0.028, 0.08); add(0.028, 0.62); add(0.07, 0.66);
  for (let i = 0; i <= 14; i++) { const a = i / 14; add(0.08 + 0.3 * Math.sin(a * Math.PI * 0.62), 0.66 + a * 0.62); }
  const glassM = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.02, metalness: 0, transparent: true, opacity: 0.18, clearcoat: 1, envMapIntensity: 2.2, side: THREE.DoubleSide, depthWrite: false });
  const gl = new THREE.Mesh(new THREE.LatheGeometry(p, 48), glassM); g.add(gl);
  // vinho dentro da taça
  const top = 0.66 + level * 0.62;
  const wp = [new THREE.Vector2(0.001, 0.69)];
  for (let i = 0; i <= 10; i++) { const y = 0.69 + (i / 10) * (top - 0.69); const a = (y - 0.66) / 0.62; wp.push(new THREE.Vector2(0.065 + 0.3 * Math.sin(a * Math.PI * 0.62) - 0.008, y)); }
  wp.push(new THREE.Vector2(0.001, top));
  const wine = new THREE.Mesh(new THREE.LatheGeometry(wp, 48), new THREE.MeshPhysicalMaterial({ color: 0x3d020b, roughness: 0.05, transparent: true, opacity: 0.97, clearcoat: 1, attenuationColor: new THREE.Color(0x3a0008) }));
  g.add(wine);
  gl.renderOrder = 2; wine.renderOrder = 1;
  return g;
}
function woodTex(w = 1024, h = 1024) {
  return canvasTex(w, h, (g) => {
    const planks = 6;
    for (let p = 0; p < planks; p++) {
      const y0 = (p * h) / planks, ph = h / planks;
      const base = [118 + rr(-12, 12), 72 + rr(-8, 8), 40 + rr(-6, 6)];
      g.fillStyle = `rgb(${base})`; g.fillRect(0, y0, w, ph);
      for (let i = 0; i < 140; i++) {
        const yy = y0 + rnd() * ph, a = rr(0.03, 0.14), dark = rnd() < 0.6;
        g.strokeStyle = dark ? `rgba(40,18,6,${a})` : `rgba(210,150,90,${a * 0.6})`; g.lineWidth = rr(0.6, 2.4);
        g.beginPath(); g.moveTo(0, yy);
        const amp = rr(1, 6), f = rr(0.002, 0.01), ph2 = rr(0, 6);
        for (let x = 0; x <= w; x += 16) g.lineTo(x, yy + Math.sin(x * f + ph2) * amp);
        g.stroke();
      }
      g.fillStyle = 'rgba(20,8,2,0.7)'; g.fillRect(0, y0, w, 3);
    }
  });
}

// ---------- montagem das tomadas ----------
export async function createShots(canvas, W, H, base = './') {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(W, H, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRoom = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;

  const vine = await loadImage(base + 'fotos/vinhedo.jpg');
  const shots = {};

  // ===== 1b: cacho com orvalho ao amanhecer =====
  {
    seed = 11;
    const sc = new THREE.Scene(); sc.environment = envRoom;
    const cam = new THREE.PerspectiveCamera(30, W / H, 0.05, 200);
    const bg = backdrop(sc, blurredPhoto(vine, 18, 300, 0, 700, 839), 60, cam, 1.25);
    bg.position.set(0, 0, -60); cam.add(bg); sc.add(cam);
    const bunch = makeBunch(85, true); bunch.position.set(0, 0.1, 0); sc.add(bunch);
    for (let i = 0; i < 5; i++) {
      const l = makeLeaf(rr(0.5, 0.75)); l.position.set(rr(-0.9, 0.9), rr(0.3, 0.75), rr(-0.8, -0.2));
      l.rotation.set(rr(-0.6, 0.2), rr(-0.8, 0.8), rr(-1, 1)); sc.add(l);
    }
    const cane = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-3, 0.55, -0.3), new THREE.Vector3(0, 0.52, 0), new THREE.Vector3(3, 0.6, -0.5)]), 20, 0.03, 8), new THREE.MeshStandardMaterial({ color: 0x4a3420, roughness: 0.9 }));
    sc.add(cane);
    const sun = new THREE.DirectionalLight(0xffb36b, 5.5); sun.position.set(3, 1.5, -4); sc.add(sun);
    const fill = new THREE.DirectionalLight(0x9fb4ff, 0.9); fill.position.set(-2, 1, 3); sc.add(fill);
    const key = new THREE.DirectionalLight(0xffe0c0, 1.6); key.position.set(1.5, 2, 3); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); sc.add(key);
    sc.add(new THREE.HemisphereLight(0xffd2a0, 0x203010, 0.5));
    dimEnv(sc, 0.5);
    shots.grapes = { dur: 6, render(t) {
      const a = -0.35 + t * 0.07;
      cam.position.set(Math.sin(a) * 2.5, -0.15 + t * 0.02, Math.cos(a) * 2.5);
      cam.lookAt(0, -0.32, 0);
      bunch.rotation.z = Math.sin(t * 0.9) * 0.015;
      renderer.toneMappingExposure = 0.85;
      renderer.render(sc, cam);
    } };
  }

  // ===== 2b: cacho colhido caindo na caixa =====
  {
    seed = 23;
    const sc = new THREE.Scene(); sc.environment = envRoom;
    const cam = new THREE.PerspectiveCamera(34, W / H, 0.05, 200);
    const bg = backdrop(sc, blurredPhoto(vine, 14, 200, 120, 520, 719, 'rgba(40,20,0,0.08)'), 60, cam, 1.3);
    bg.position.set(0, 0, -60); cam.add(bg); sc.add(cam);
    // solo
    const soil = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#3e2f22'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const v = rr(40, 120); g.fillStyle = `rgba(${v},${v * 0.78},${v * 0.55},0.5)`; g.fillRect(rnd() * w, rnd() * h, rr(1, 4), rr(1, 4)); } });
    soil.wrapS = soil.wrapT = THREE.RepeatWrapping; soil.repeat.set(6, 6);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshStandardMaterial({ map: soil, roughness: 1 }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; sc.add(ground);
    // caixa plástica vazada
    const crate = new THREE.Group(); const cm = new THREE.MeshStandardMaterial({ color: 0x7a1616, roughness: 0.6 });
    const W2 = 1.2, D2 = 0.8, H2 = 0.5;
    const box = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), cm); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; crate.add(m); };
    box(W2, 0.03, D2, 0, 0.015, 0);
    for (const s of [-1, 1]) {
      for (let k = 0; k < 4; k++) { box(W2, 0.05, 0.03, 0, 0.06 + k * 0.14, s * D2 / 2); box(0.03, 0.05, D2, s * W2 / 2, 0.06 + k * 0.14, 0); }
      for (let k = 0; k <= 6; k++) box(0.03, H2, 0.035, -W2 / 2 + (k * W2) / 6, H2 / 2, s * D2 / 2);
      for (let k = 0; k <= 4; k++) box(0.035, H2, 0.03, s * W2 / 2, H2 / 2, -D2 / 2 + (k * D2) / 4);
    }
    sc.add(crate);
    const inCrate = [];
    for (let i = 0; i < 5; i++) {
      const b = makeBunch(65); b.scale.setScalar(0.72);
      b.position.set(rr(-0.4, 0.4), 0.36 + rr(0, 0.06), rr(-0.2, 0.2)); b.rotation.set(Math.PI / 2 + rr(-0.4, 0.4), rr(0, 6), rr(-0.5, 0.5)); sc.add(b); inCrate.push(b);
    }
    const falling = makeBunch(70); falling.scale.setScalar(0.75); sc.add(falling);
    // fileira de videiras ao lado
    for (let i = 0; i < 14; i++) { const l = makeLeaf(rr(0.35, 0.6)); l.position.set(rr(-1.8, -1.0), rr(0.5, 1.6), rr(-2.5, 0.8)); l.rotation.set(rr(-1, 1), rr(-1, 1), rr(-1, 1)); sc.add(l); }
    for (let i = 0; i < 3; i++) { const b = makeBunch(50); b.scale.setScalar(0.5); b.position.set(-1.25 + rr(-0.1, 0.2), rr(0.9, 1.3), rr(-2, 0.3)); sc.add(b); }
    const sun = new THREE.DirectionalLight(0xffc788, 2.4); sun.position.set(4, 5, -3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3 }); sc.add(sun);
    sc.add(new THREE.HemisphereLight(0xcfe0ff, 0x4a3a20, 0.9));
    const fill = new THREE.DirectionalLight(0xffe8d0, 0.8); fill.position.set(-1, 2, 4); sc.add(fill);
    dimEnv(sc, 0.35);
    shots.crate = { dur: 7, render(t) {
      const k = ease(clamp(t / 3.2));
      falling.position.set(0.05, 2.4 - k * 1.95, 0.05);
      falling.rotation.set(k * (Math.PI / 2 - 0.2), 0.6, Math.sin(t * 2.2) * 0.12 * (1 - k));
      cam.position.set(1.0 - t * 0.04, 1.9 - t * 0.03, 3.4 - t * 0.1);
      cam.lookAt(0, 0.6, 0);
      renderer.toneMappingExposure = 0.75;
      renderer.render(sc, cam);
    } };
  }

  // ===== 4a: sala de tanques de aço inox =====
  {
    seed = 41;
    const sc = new THREE.Scene(); sc.environment = envRoom;
    sc.background = new THREE.Color(0x14161a); sc.fog = new THREE.Fog(0x14161a, 8, 30);
    const cam = new THREE.PerspectiveCamera(40, W / H, 0.05, 200);
    const brushed = canvasTex(256, 512, (g, w, h) => { g.fillStyle = '#b8bcc2'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '255,255,255' : '60,60,70'},${rr(0.02, 0.08)})`; g.fillRect(0, rnd() * h, w, rr(0.5, 2)); } });
    const steel = new THREE.MeshStandardMaterial({ color: 0xffffff, map: brushed, metalness: 1, roughness: 0.22, envMapIntensity: 1.3 });
    const floorTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#5b5d60'; g.fillRect(0, 0, w, h); for (let i = 0; i < 6000; i++) { const v = rr(60, 120); g.fillStyle = `rgba(${v},${v},${v + 4},0.25)`; g.fillRect(rnd() * w, rnd() * h, 2, 2); } g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(0, 0, w, 3); g.fillRect(0, 0, 3, h); });
    floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(10, 10);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.28, metalness: 0.1 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; sc.add(floor);
    const tankProfile = [];
    const tp = (r, y) => tankProfile.push(new THREE.Vector2(r, y));
    tp(0.001, 0.55); tp(0.95, 0.75); tp(1.0, 0.8); tp(1.0, 4.6); tp(0.96, 4.75); tp(0.25, 5.15); tp(0.25, 5.3); tp(0.001, 5.3);
    const tankGeo = new THREE.LatheGeometry(tankProfile, 64);
    const legGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.8, 10);
    const bandGeo = new THREE.TorusGeometry(1.01, 0.025, 8, 64);
    const doorGeo = new THREE.TorusGeometry(0.28, 0.04, 10, 32);
    const panelMat = new THREE.MeshBasicMaterial({ color: 0x0f3020 });
    const ledMat = new THREE.MeshBasicMaterial({ color: 0x4dff9a });
    for (const side of [-1, 1]) for (let i = 0; i < 8; i++) {
      const tg = new THREE.Group(); tg.position.set(side * 2.0, 0, -i * 2.6);
      const t = new THREE.Mesh(tankGeo, steel); t.castShadow = true; tg.add(t);
      for (let k = 0; k < 4; k++) { const l = new THREE.Mesh(legGeo, steel); const a = k * Math.PI / 2 + 0.78; l.position.set(Math.cos(a) * 0.8, 0.4, Math.sin(a) * 0.8); tg.add(l); }
      for (const y of [1.6, 3.6]) { const b = new THREE.Mesh(bandGeo, steel); b.rotation.x = Math.PI / 2; b.position.y = y; tg.add(b); }
      const d = new THREE.Mesh(doorGeo, steel); d.position.set(-side * 0.98, 1.2, 0); d.rotation.y = Math.PI / 2; tg.add(d);
      const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.35, 12), steel); valve.rotation.z = Math.PI / 2; valve.position.set(-side * 1.12, 0.95, 0.3); tg.add(valve);
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.14), panelMat); panel.position.set(-side * 1.005, 1.75, 0.35); panel.rotation.y = -side * Math.PI / 2; tg.add(panel);
      const led = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.03), ledMat); led.position.set(-side * 1.008, 1.77, 0.35); led.rotation.y = -side * Math.PI / 2; tg.add(led);
      // serpentina de refrigeração (controle de temperatura)
      const coil = new THREE.Mesh(new THREE.CylinderGeometry(1.012, 1.012, 0.7, 64, 1, true), new THREE.MeshStandardMaterial({ color: 0xffffff, map: brushed, metalness: 1, roughness: 0.4 })); coil.position.y = 2.6; tg.add(coil);
      sc.add(tg);
    }
    // passarela
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 22), steel); rail.position.set(side * 0.85, 6.1, -9); sc.add(rail);
      const deck = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 22), new THREE.MeshStandardMaterial({ color: 0x777b80, metalness: 0.8, roughness: 0.5 })); deck.position.set(side * 0.55, 5.4, -9); sc.add(deck);
    }
    // luminárias
    for (let i = 0; i < 6; i++) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.05, 1.6), new THREE.MeshBasicMaterial({ color: 0xfff4e0 })); lamp.position.set(0, 7.2, -i * 3.5); sc.add(lamp);
      const pl = new THREE.PointLight(0xffeedd, 14, 12, 1.6); pl.position.set(0, 6.8, -i * 3.5); sc.add(pl);
    }
    sc.add(new THREE.HemisphereLight(0xdde6ff, 0x222222, 0.35));
    const key = new THREE.SpotLight(0xffffff, 60, 30, 0.7, 0.6, 1.2); key.position.set(0, 7, 3); key.target.position.set(0, 0, -6); key.castShadow = true; sc.add(key, key.target);
    dimEnv(sc, 0.8);
    shots.tanks = { dur: 6, render(t) {
      cam.position.set(-0.25 + t * 0.03, 1.45 + t * 0.06, 2.8 - t * 0.38);
      cam.lookAt(0.15, 2.4, -10);
      renderer.toneMappingExposure = 0.85;
      renderer.render(sc, cam);
    } };
  }

  // ===== 6a / 6b: linha de engarrafamento =====
  {
    seed = 61;
    const sc = new THREE.Scene(); sc.environment = envRoom;
    const bokeh = canvasTex(1024, 1024, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1b1d22'); gr.addColorStop(1, '#2a2622'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 60; i++) { const x = rnd() * w, y = rr(0.1, 0.6) * h, r = rr(14, 46); const c = rnd() < 0.6 ? '255,214,160' : '200,225,255'; const rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, `rgba(${c},${rr(0.15, 0.45)})`); rg.addColorStop(0.8, `rgba(${c},${rr(0.05, 0.2)})`); rg.addColorStop(1, `rgba(${c},0)`); g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
      g.filter = 'blur(6px)'; g.drawImage(g.canvas, 0, 0);
    });
    const camA = new THREE.PerspectiveCamera(36, W / H, 0.05, 200);
    const camB = new THREE.PerspectiveCamera(28, W / H, 0.05, 200);
    for (const c of [camA, camB]) { const bg = backdrop(sc, bokeh, 40, c, 1.2); bg.position.set(0, 0, -40); c.add(bg); bg.layers.set(c === camA ? 1 : 2); sc.add(c); }
    camA.layers.enable(1); camB.layers.enable(2);
    const steel = new THREE.MeshStandardMaterial({ color: 0xb8bcc2, metalness: 1, roughness: 0.3 });
    // esteira: lâminas em movimento
    const belt = canvasTex(64, 512, (g, w, h) => { g.fillStyle = '#2c2e31'; g.fillRect(0, 0, w, h); g.fillStyle = '#17181a'; for (let y = 0; y < h; y += 32) g.fillRect(0, y, w, 3); });
    belt.wrapS = belt.wrapT = THREE.RepeatWrapping; belt.repeat.set(1, 20);
    const beltM = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 40), new THREE.MeshStandardMaterial({ map: belt, roughness: 0.45, metalness: 0.3 }));
    beltM.rotation.x = -Math.PI / 2; beltM.rotation.z = Math.PI / 2; beltM.position.y = 1.0; beltM.receiveShadow = true; sc.add(beltM);
    for (const z of [-0.5, 0.5]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(40, 0.04, 0.03), steel); rail.position.set(0, 1.25, z); sc.add(rail);
      const side = new THREE.Mesh(new THREE.BoxGeometry(40, 0.25, 0.04), steel); side.position.set(0, 0.88, z); sc.add(side);
    }
    for (let x = -18; x <= 18; x += 2) for (const z of [-0.45, 0.45]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.8, 10), steel); l.position.set(x, 0.4, z); sc.add(l); }
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: 0x4a4b4e, roughness: 0.3, metalness: 0.2 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; sc.add(floor);
    // estações: enchedora (x=-3), arrolhadora (x=0.5), capsuladora/rotuladora (x=3.5)
    const station = (x, w, h) => {
      const g = new THREE.Group(); g.position.x = x;
      const hood = new THREE.Mesh(new THREE.BoxGeometry(w, 0.9, 1.3), steel); hood.position.y = 3.05; hood.castShadow = true; g.add(hood);
      for (const dx of [-w / 2 + 0.06, w / 2 - 0.06]) for (const dz of [-0.6, 0.6]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.6, 0.08), steel); p.position.set(dx, 1.3, dz); g.add(p); }
      const win = new THREE.Mesh(new THREE.BoxGeometry(w - 0.1, 1.1, 0.02), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.08, roughness: 0, clearcoat: 1 })); win.position.set(0, 2.0, 0.65); g.add(win);
      sc.add(g); return g;
    };
    const filler = station(-3, 2.0); const corker = station(0.5, 1.0); const labeler = station(3.5, 1.6);
    // bicos da enchedora
    const nozzles = [];
    for (let i = 0; i < 6; i++) { const n = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.025, 0.9, 12), steel); n.position.set(-3.8 + i * 0.32, 2.4, 0); filler.parent.add(n); nozzles.push(n); }
    const plunger = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.5, 20), steel); plunger.position.set(0.5, 2.6, 0); sc.add(plunger);
    const rollers = []; for (const z of [-0.42, 0.42]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.7, 24), new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.6 })); r.position.set(3.5, 1.6, z); sc.add(r); rollers.push(r); }
    // garrafas
    const N = 56, SP = 0.6, SPEED = 0.42;
    const bottles = [];
    for (let i = 0; i < N; i++) { const b = makeBottle({ wine: 0 }); b.scale.setScalar(0.55); b.traverse((o) => { o.castShadow = true; }); sc.add(b); bottles.push(b); }
    const key = new THREE.DirectionalLight(0xfff0e0, 2.4); key.position.set(-3, 8, 6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -8, right: 8, top: 6, bottom: -6 }); sc.add(key);
    const rim = new THREE.DirectionalLight(0xffd2a0, 2.0); rim.position.set(4, 4, -6); sc.add(rim);
    sc.add(new THREE.HemisphereLight(0xdfe6ff, 0x303030, 0.6));
    const place = (T) => {
      for (let i = 0; i < N; i++) {
        let x = -16 + ((i * SP + T * SPEED) % (N * SP));
        const b = bottles[i]; b.position.set(x, 1.0, 0);
        b.userData.setFill(clamp((x - (-3.9)) / 1.8) * 0.95);
        const corked = x > 0.5; b.userData.cork.visible = corked;
        const dressed = x > 3.5; b.userData.capsule.visible = dressed; b.userData.capTop.visible = dressed; b.userData.label.visible = dressed;
      }
      nozzles.forEach((n, k) => { n.position.y = 2.42 + 0.05 * Math.sin(T * 3 + k); });
      plunger.position.y = 2.6 + 0.08 * Math.max(0, Math.sin(T * (SPEED / SP) * Math.PI * 2));
      rollers.forEach((r, k) => { r.rotation.y = T * 4 * (k ? 1 : -1); });
      belt.offset.y = -T * SPEED / 2;
    };
    dimEnv(sc, 0.45);
    shots.lineWide = { dur: 10, render(t) {
      place(t + 3);
      camA.position.set(-6.2 + t * 0.12, 2.2 + t * 0.03, 4.4 - t * 0.05);
      camA.lookAt(-2.2 + t * 0.12, 1.8, 0);
      renderer.toneMappingExposure = 0.8; renderer.render(sc, camA);
    } };
    shots.lineClose = { dur: 10, render(t) {
      place(t + 40);
      camB.position.set(4.6 + t * 0.2, 1.45, 1.75);
      camB.lookAt(5.8 + t * 0.26, 1.48, 0);
      renderer.toneMappingExposure = 0.85; renderer.render(sc, camB);
    } };
  }

  // ===== 7: mesa ao pôr do sol =====
  {
    seed = 77;
    const sc = new THREE.Scene(); sc.environment = envRoom;
    const cam = new THREE.PerspectiveCamera(30, W / H, 0.05, 300);
    const bg = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blurredPhoto(vine, 9, 420, 0, 848, 520), toneMapped: false, fog: false }));
    bg.scale.set(70, 43, 1); bg.position.set(6, 6, -45); sc.add(bg);
    const table = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.12, 5), new THREE.MeshStandardMaterial({ map: woodTex(), roughness: 0.55, color: 0xd8b898 }));
    table.position.set(0, -0.06, 1.0); table.receiveShadow = true; sc.add(table);
    const bottle = makeBottle(); bottle.position.set(0, 0, 0); bottle.rotation.y = -0.15; bottle.traverse((o) => { o.castShadow = true; }); sc.add(bottle);
    const g1 = makeWineGlass(0.42); g1.position.set(-0.8, 0, 0.35); sc.add(g1);
    const g2 = makeWineGlass(0.4); g2.position.set(0.72, 0, -0.35); sc.add(g2);
    const b = makeBunch(60); b.scale.setScalar(0.5); b.position.set(-0.55, 0.06, -0.45); b.rotation.set(Math.PI / 2 - 0.1, 0.4, 1.2); sc.add(b);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.2, 20), new THREE.MeshStandardMaterial({ color: 0xc49a6a, roughness: 0.9 })); c.rotation.z = Math.PI / 2; c.position.set(0.45, 0.06, 0.5); c.rotation.y = 0.5; c.castShadow = true; sc.add(c);
    const sun = new THREE.DirectionalLight(0xffa860, 4.5); sun.position.set(6, 2.2, -8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 }); sc.add(sun);
    const fill = new THREE.DirectionalLight(0xa0b4ff, 0.6); fill.position.set(-3, 3, 5); sc.add(fill);
    const front = new THREE.DirectionalLight(0xffd6b0, 1.1); front.position.set(1, 2.5, 6); sc.add(front);
    sc.add(new THREE.HemisphereLight(0xffc896, 0x3a2414, 0.45));
    dimEnv(sc, 0.45);
    shots.table = { dur: 19, render(t) {
      const k = ease(clamp(t / 19));
      cam.position.set(-1.0 + k * 0.85, 1.5 - k * 0.25, 6.6 - k * 2.2);
      cam.lookAt(-0.05 + k * 0.02, 1.0 + k * 0.1, 0);
      renderer.toneMappingExposure = 0.85;
      renderer.render(sc, cam);
    } };
  }
  return shots;
}
export function dimEnv(scene, f) { scene.traverse((o) => { const ms = o.material ? [].concat(o.material) : []; ms.forEach((m) => { if ('envMapIntensity' in m && !m.userData.dimmed) { m.envMapIntensity *= f; m.userData.dimmed = 1; } }); }); }
