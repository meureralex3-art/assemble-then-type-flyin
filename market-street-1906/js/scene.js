// Market Street, San Francisco - April 17, 1906 (afternoon)
// Everything here is generated in code: no downloaded meshes, textures or HDRIs.
// Buildings are assembled from data/market_street_1906.json by reusable generators.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const DURATION = 10;

// ---------------------------------------------------------------- utilities
function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const R = mulberry32(19060417);
const rand = (a, b) => a + (b - a) * R();
const randi = (a, b) => Math.floor(rand(a, b + 1));
const pick = (arr) => arr[Math.floor(R() * arr.length)];
const C = (hex) => new THREE.Color(hex);

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
function trs(x, y, z, sx = 1, sy = 1, sz = 1, ry = 0, rx = 0, rz = 0) {
  _e.set(rx, ry, rz, 'YXZ');
  _q.setFromEuler(_e);
  return new THREE.Matrix4().compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz));
}

// A batch = one InstancedMesh. Items are static, or attached to a "mover"
// whose matrix is recomputed every frame (vehicles, pedestrians).
class Batch {
  constructor(geo, mat, { cast = false, receive = true } = {}) {
    this.geo = geo; this.mat = mat; this.cast = cast; this.receive = receive;
    this.items = []; this.dynamic = [];
  }
  add(local, color, mover = null) {
    const i = this.items.length;
    this.items.push({ local, color: color ? C(color) : null, mover });
    if (mover) this.dynamic.push(i);
    return i;
  }
  build(parent) {
    if (!this.items.length) return;
    const m = new THREE.InstancedMesh(this.geo, this.mat, this.items.length);
    m.castShadow = this.cast; m.receiveShadow = this.receive; m.frustumCulled = false;
    const white = C('#ffffff');
    this.items.forEach((it, i) => {
      m.setMatrixAt(i, it.local);
      m.setColorAt(i, it.color || white);
    });
    if (this.dynamic.length) m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh = m; parent.add(m);
  }
  update() {
    if (!this.dynamic.length || !this.mesh) return;
    for (const i of this.dynamic) {
      const it = this.items[i];
      _m.multiplyMatrices(it.mover.matrix, it.local);
      this.mesh.setMatrixAt(i, _m);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

// ---------------------------------------------------------------- procedural textures
function canvasTex(w, h, draw, repeat = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}
function noiseFill(g, w, h, base, amp, rr) {
  const img = g.getImageData(0, 0, w, h);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (rr() - 0.5) * amp;
    img.data[i] = Math.max(0, Math.min(255, img.data[i] + n));
    img.data[i + 1] = Math.max(0, Math.min(255, img.data[i + 1] + n));
    img.data[i + 2] = Math.max(0, Math.min(255, img.data[i + 2] + n));
  }
  g.putImageData(img, 0, 0);
}
// Basalt paving blocks, 512px = 4 m
function basaltTexture() {
  const rr = mulberry32(7);
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#4a4740'; g.fillRect(0, 0, w, h);
    const rowH = 32; // 25 cm
    for (let y = 0; y < h; y += rowH) {
      let x = -rr() * 60;
      while (x < w) {
        const bw = 40 + rr() * 30;
        const v = 88 + rr() * 38;
        g.fillStyle = `rgb(${v},${v - 4},${v - 10})`;
        g.fillRect(x + 2, y + 2, bw - 4, rowH - 4);
        x += bw;
      }
    }
    noiseFill(g, w, h, 0, 18, rr);
    // dust and wheel wear
    g.fillStyle = 'rgba(150,135,110,0.18)'; g.fillRect(0, 0, w, h);
  });
}
function sidewalkTexture() {
  const rr = mulberry32(11);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#8c857a'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) {
      const v = 160 + rr() * 22;
      g.fillStyle = `rgb(${v},${v - 6},${v - 14})`;
      g.fillRect(x + 1.5, y + 1.5, 61, 61);
    }
    noiseFill(g, w, h, 0, 14, rr);
  });
}
// Window grid for the background city blocks: 128px = 4 m (one window per bay per floor)
function blockWindowTexture() {
  const rr = mulberry32(5);
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#4a4a4c'; g.fillRect(40, 30, 48, 70);
    g.fillStyle = '#d8d8d8'; g.fillRect(36, 26, 56, 4); g.fillRect(36, 100, 56, 5);
    noiseFill(g, w, h, 0, 10, rr);
  });
}
function clockTexture(hours, minutes) {
  return canvasTex(256, 256, (g) => {
    g.fillStyle = '#3a2f22'; g.beginPath(); g.arc(128, 128, 126, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#f2ead6'; g.beginPath(); g.arc(128, 128, 112, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#1d1a16'; g.lineCap = 'round';
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2;
      g.lineWidth = 6;
      g.beginPath(); g.moveTo(128 + Math.sin(a) * 92, 128 - Math.cos(a) * 92); g.lineTo(128 + Math.sin(a) * 106, 128 - Math.cos(a) * 106); g.stroke();
    }
    const ha = ((hours % 12) + minutes / 60) / 12 * Math.PI * 2, ma = minutes / 60 * Math.PI * 2;
    g.lineWidth = 9; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.sin(ha) * 55, 128 - Math.cos(ha) * 55); g.stroke();
    g.lineWidth = 6; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.sin(ma) * 85, 128 - Math.cos(ma) * 85); g.stroke();
  }, false);
}
function flagTexture() {
  return canvasTex(190, 100, (g, w, h) => {
    for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? '#f4f1ea' : '#b22234'; g.fillRect(0, i * h / 13, w, h / 13 + 1); }
    g.fillStyle = '#3c3b6e'; g.fillRect(0, 0, w * 0.4, h * 7 / 13);
    g.fillStyle = '#f4f1ea';
    for (let r = 0; r < 9; r++) for (let c = 0; c < (r % 2 ? 5 : 6); c++) g.fillRect(4 + c * 12.5 + (r % 2 ? 6 : 0), 3 + r * 5.6, 2.4, 2.4);
  }, false);
}

// Sign atlas: 4 columns x 32 rows of 512x64 boards
const SIGN_COLS = 4, SIGN_ROWS = 64, SIGN_W = 512, SIGN_H = 64;
function makeSignAtlas(signs) {
  const tex = canvasTex(SIGN_COLS * SIGN_W, SIGN_ROWS * SIGN_H, (g) => {
    signs.forEach((s, i) => {
      const x = (i % SIGN_COLS) * SIGN_W, y = Math.floor(i / SIGN_COLS) * SIGN_H;
      g.fillStyle = s.bg; g.fillRect(x, y, SIGN_W, SIGN_H);
      g.strokeStyle = s.fg; g.lineWidth = 3; g.strokeRect(x + 6, y + 6, SIGN_W - 12, SIGN_H - 12);
      g.fillStyle = s.fg; g.textAlign = 'center'; g.textBaseline = 'middle';
      let size = 40; g.font = `bold ${size}px Georgia, 'DejaVu Serif', serif`;
      while (g.measureText(s.text).width > SIGN_W - 40 && size > 14) { size -= 2; g.font = `bold ${size}px Georgia, 'DejaVu Serif', serif`; }
      g.fillText(s.text, x + SIGN_W / 2, y + SIGN_H / 2 + 2);
    });
  }, false);
  return tex;
}

// ---------------------------------------------------------------- main
export async function createScene(canvas, data, { width, height, pixelRatio = 1 } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, logarithmicDepthBuffer: true });
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(width, height, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const FOG = C('#d8ccb6');
  scene.fog = new THREE.Fog(FOG, 160, 9000);
  scene.background = FOG.clone();

  const camera = new THREE.PerspectiveCamera(48, width / height, 0.5, 14000);

  // The whole city sits in a group tilted by the USGS-derived street grade (~0.3%).
  const SLOPE = 0.003;
  const world = new THREE.Group();
  world.rotation.z = Math.atan(SLOPE);
  scene.add(world);
  const groundY = (x) => SLOPE * x; // for the camera (world-space)

  // ----- sky
  const sunDir = new THREE.Vector3(0.474, 0.857, -0.201).normalize(); // ~1:15 pm, sun 23 deg left of the street axis
  {
    const skyGeo = new THREE.SphereGeometry(12000, 32, 16);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
      uniforms: { sun: { value: sunDir }, top: { value: C('#7c9aba') }, hor: { value: C('#e2d7c2') } },
      vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); gl_Position.z = gl_Position.w; }`,
      fragmentShader: `uniform vec3 sun, top, hor; varying vec3 vDir;
        void main(){ float h = clamp(vDir.y,0.0,1.0);
          vec3 col = mix(hor, top, pow(h,0.55));
          float s = max(dot(normalize(vDir), sun),0.0);
          col += vec3(1.0,0.92,0.75)*pow(s,60.0)*0.6 + vec3(1.0,0.9,0.7)*pow(s,6.0)*0.12;
          gl_FragColor = vec4(col,1.0); }`
    });
    const sky = new THREE.Mesh(skyGeo, skyMat);
    sky.renderOrder = -1;
    scene.add(sky);
    scene.userData.sky = sky;
  }

  // ----- lights
  const hemi = new THREE.HemisphereLight(C('#d3dbe4'), C('#8b7d68'), 1.15);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(C('#fff0d6'), 2.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  sc.left = -230; sc.right = 230; sc.top = 230; sc.bottom = -230; sc.near = 1; sc.far = 1600;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.6;
  scene.add(sun); scene.add(sun.target);

  // ----- shared geometry & materials
  const G = {
    box: new THREE.BoxGeometry(1, 1, 1),
    cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 14),
    cyl8: new THREE.CylinderGeometry(0.5, 0.5, 1, 8),
    sph: new THREE.SphereGeometry(0.5, 14, 10),
    dome: new THREE.SphereGeometry(0.5, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    pyr: new THREE.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4),
    wheel: new THREE.CylinderGeometry(0.5, 0.5, 1, 16).rotateX(Math.PI / 2),
    body: new THREE.CylinderGeometry(0.15, 0.21, 1.32, 8).translate(0, 0.66, 0),
    head: new THREE.SphereGeometry(0.105, 8, 6).translate(0, 1.47, 0),
    hat: mergeGeometries([
      new THREE.CylinderGeometry(0.16, 0.16, 0.025, 10).translate(0, 1.55, 0),
      new THREE.CylinderGeometry(0.095, 0.1, 0.13, 10).translate(0, 1.62, 0)
    ]),
  };
  const M = {
    matte: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.93, metalness: 0 }),
    glass: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.22, metalness: 0.35 }),
    iron: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0.55 }),
    lamp: new THREE.MeshStandardMaterial({ color: 0xfff6e0, emissive: 0xfff0cc, emissiveIntensity: 0.35, roughness: 0.3 }),
  };
  const B = {
    body: new Batch(G.box, M.matte, { cast: true }),
    trim: new Batch(G.box, M.matte, { cast: false }),
    glass: new Batch(G.box, M.glass),
    awning: new Batch(G.box, M.matte, { cast: true }),
    cyl: new Batch(G.cyl, M.matte, { cast: true }),
    cyl8: new Batch(G.cyl8, M.matte, { cast: true }),
    sph: new Batch(G.sph, M.matte, { cast: true }),
    dome: new Batch(G.dome, M.matte, { cast: true }),
    pyr: new Batch(G.pyr, M.matte, { cast: true }),
    iron: new Batch(G.box, M.iron, { cast: false }),
    ironCyl: new Batch(G.cyl8, M.iron, { cast: true }),
    lamp: new Batch(G.box, M.lamp),
    lampSph: new Batch(G.sph, M.lamp),
    // dynamic
    vbox: new Batch(G.box, M.matte, { cast: true }),
    vglass: new Batch(G.box, M.glass, { cast: false }),
    vwheel: new Batch(G.wheel, M.matte, { cast: false }),
    vcyl: new Batch(G.cyl8, M.matte, { cast: true }),
    pBody: new Batch(G.body, M.matte, { cast: true }),
    pHead: new Batch(G.head, M.matte, { cast: false }),
    pHat: new Batch(G.hat, M.matte, { cast: false }),
  };
  const box = (x, y, z, sx, sy, sz, col, batch = B.body, ry = 0) => batch.add(trs(x, y, z, sx, sy, sz, ry), col);

  const HALF = data.coordinate_system.street_width_m / 2;     // 18.3
  const SW = data.coordinate_system.sidewalk_width_m;         // 6.1
  const X_END = 1640;

  // ---------------------------------------------------------------- ground
  {
    const basalt = basaltTexture();
    const road = basalt.clone(); road.needsUpdate = true; road.repeat.set((X_END + 10) / 4, (2 * (HALF - SW)) / 4);
    const roadM = new THREE.Mesh(new THREE.PlaneGeometry(X_END + 10, 2 * (HALF - SW)).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ map: road, roughness: 0.95 }));
    roadM.position.set((X_END + 10) / 2 - 10, 0.01, 0); roadM.receiveShadow = true; world.add(roadM);

    const plazaT = basalt.clone(); plazaT.needsUpdate = true; plazaT.repeat.set(90 / 4, 300 / 4);
    const plaza = new THREE.Mesh(new THREE.PlaneGeometry(90, 300).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ map: plazaT, roughness: 0.95 }));
    plaza.position.set(45, 0.005, 0); plaza.receiveShadow = true; world.add(plaza);

    const city = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: '#8a8273', roughness: 1 }));
    city.position.set(4470, -0.02, 0); city.receiveShadow = true; world.add(city);

    const water = new THREE.Mesh(new THREE.PlaneGeometry(14000, 20000).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: '#5f7176', roughness: 0.35, metalness: 0.2 }));
    water.position.set(-7030, -1.2, 0); world.add(water);

    // sidewalks (cut at cross streets), curbs
    const swTex = sidewalkTexture();
    for (const side of [1, -1]) {
      const gaps = data.cross_streets.filter(c => c.side === 'both' || c.side === (side > 0 ? 'N' : 'S'))
        .map(c => [c.x - c.width / 2, c.x + c.width / 2]).sort((a, b) => a[0] - b[0]);
      let x = 0;
      const segs = [];
      for (const [a, b] of gaps) { if (a > x) segs.push([x, a]); x = Math.max(x, b); }
      if (x < X_END) segs.push([x, X_END]);
      for (const [a, b] of segs) {
        const len = b - a;
        const t = swTex.clone(); t.needsUpdate = true; t.repeat.set(len / 2, SW / 2);
        const m = new THREE.Mesh(new THREE.BoxGeometry(len, 0.18, SW), [
          M.matte, M.matte, new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }), M.matte, M.matte, M.matte]);
        m.position.set(a + len / 2, 0.09, side * (HALF - SW / 2)); m.receiveShadow = true; world.add(m);
        box(a + len / 2, 0.1, side * (HALF - SW), len, 0.21, 0.35, '#a39d92', B.trim);
      }
      // cross-street road surfaces running away from Market
      for (const c of data.cross_streets.filter(c => c.side === 'both' || c.side === (side > 0 ? 'N' : 'S'))) {
        const len = 420;
        const t = basalt.clone(); t.needsUpdate = true; t.repeat.set(c.width / 4, len / 4);
        const m = new THREE.Mesh(new THREE.PlaneGeometry(c.width, len).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }));
        m.position.set(c.x, 0.008, side * (HALF - SW + len / 2)); m.receiveShadow = true; world.add(m);
      }
    }

    // cable-car tracks: 4 rails + cable slots, granite track bed
    for (const tz of data.traffic.cable_car_tracks_z) {
      box(X_END / 2 + 30, 0.012, tz, X_END - 60, 0.02, 2.2, '#77736a', B.trim);
      for (const r of [-0.718, 0.718]) box(X_END / 2 + 30, 0.04, tz + r, X_END - 60, 0.05, 0.08, '#3b3936', B.iron);
      box(X_END / 2 + 30, 0.026, tz, X_END - 60, 0.03, 0.035, '#0d0c0b', B.trim);
    }
  }

  // ---------------------------------------------------------------- building generators
  const signs = [];
  const signQuads = []; // {index, x,y,z, w,h, facing}
  const SIGN_BG = ['#1f3a2a', '#2a2420', '#5a1e1a', '#e8dfc6', '#14233a', '#3a2a14'];
  const TRADES = ['DRY GOODS', 'HARDWARE', 'CIGARS', 'OYSTERS', 'SALOON', 'HOTEL', 'SHIP CHANDLERY', 'DRUGS', 'SHOES', 'HATS', 'TAILOR',
    'JEWELER', 'COFFEE & TEA', 'RESTAURANT', 'PHOTOGRAPHS', 'BOOKS & STATIONERY', 'CLOTHING', 'PIANOS', 'BICYCLES', 'GROCERIES',
    'BANK', 'INSURANCE', 'LODGINGS', 'CANDY', 'TOBACCO', 'MILLINERY', 'TRUNKS & VALISES', 'OPTICIAN', 'DENTIST', 'IMPORTERS',
    'WINES & LIQUORS', 'LUNCH ROOM', 'FURNITURE', 'CARPETS', 'STEAMSHIP TICKETS', 'OFFICES TO LET', 'BARBER', 'COMMISSION MERCHANTS'];
  function addSign(text, cx, cy, cz, w, h, facing) {
    if (signs.length >= SIGN_COLS * SIGN_ROWS) return;
    const bg = pick(SIGN_BG);
    const fg = bg === '#e8dfc6' ? '#2a1d12' : pick(['#e9d38f', '#f2ecdc', '#e9d38f']);
    signs.push({ text, bg, fg });
    signQuads.push({ i: signs.length - 1, cx, cy, cz, w, h, facing });
  }

  // Window: frame + recessed glass, on a face whose outward normal is n ('+z','-z','-x','+x')
  const GLASS = ['#2b3036', '#33373b', '#262a2f', '#3e3f3d', '#4b4a45', '#30343a', '#5a564e'];
  function addWindow(n, a, y, b, w, h, frameCol, arched = false) {
    // a = coordinate along the face, b = face plane coordinate, y = centre height
    const g = pick(GLASS);
    if (n === '+z' || n === '-z') {
      const s = n === '+z' ? 1 : -1;
      box(a, y, b + s * 0.02, w + 0.36, h + 0.36, 0.12, frameCol, B.trim);
      box(a, y, b + s * 0.06, w, h, 0.06, g, B.glass);
      box(a, y - h / 2 - 0.22, b + s * 0.16, w + 0.5, 0.12, 0.32, frameCol, B.trim);  // sill
      if (arched) box(a, y + h / 2 + 0.25, b + s * 0.08, w * 0.6, 0.26, 0.1, frameCol, B.trim);
    } else {
      const s = n === '+x' ? 1 : -1;
      box(b + s * 0.02, y, a, 0.12, h + 0.36, w + 0.36, frameCol, B.trim);
      box(b + s * 0.06, y, a, 0.06, h, w, g, B.glass);
      box(b + s * 0.16, y - h / 2 - 0.22, a, 0.32, 0.12, w + 0.5, frameCol, B.trim);
    }
  }

  function lighten(hex, k) { const c = C(hex); c.offsetHSL(0, -0.02, k); return '#' + c.getHexString(); }

  // Mansard roof: a frustum mesh with dormers
  const mansardMat = new THREE.MeshStandardMaterial({ color: '#4c4f53', roughness: 0.8, metalness: 0.15 });
  function addMansard(x0, x1, zFront, side, depth, baseY, hm) {
    const w = x1 - x0;
    const g = new THREE.BoxGeometry(w, hm, depth);
    const p = g.attributes.position;
    const inset = Math.min(1.4, w * 0.12);
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) > 0) {
        p.setX(i, p.getX(i) - Math.sign(p.getX(i)) * inset);
        p.setZ(i, p.getZ(i) - Math.sign(p.getZ(i)) * inset);
      }
    }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mansardMat);
    m.position.set((x0 + x1) / 2, baseY + hm / 2, zFront + side * depth / 2);
    m.castShadow = true; m.receiveShadow = true; world.add(m);
    const n = Math.max(1, Math.round(w / 4));
    for (let i = 0; i < n; i++) {
      const a = x0 + (i + 0.5) * w / n;
      box(a, baseY + hm * 0.45, zFront + side * (inset * 0.5 + 0.2), 1.3, hm * 0.62, 1.2, '#e9e1cf', B.trim);
      box(a, baseY + hm * 0.42, zFront + side * (inset * 0.5 - 0.42), 0.75, hm * 0.38, 0.06, pick(GLASS), B.glass);
      B.pyr.add(trs(a, baseY + hm * 0.85, zFront + side * (inset * 0.5 + 0.2), 1.45, 0.5, 1.3), '#4c4f53');
    }
  }

  // Generic Victorian commercial facade: storefronts, awnings, signage, bay windows,
  // belt course, bracketed cornice, optional mansard / parapet.
  function victorianCommercial(b) {
    const side = b.side === 'N' ? 1 : -1;
    const x0 = b.x_start, x1 = b.x_end, w = x1 - x0;
    const depth = b.depth || rand(18, 30);
    const floors = b.floors;
    const mansard = (b.features || []).includes('mansard');
    const H = b.height_m;
    const bodyH = mansard ? H - Math.min(5, H / floors * 1.1) : H;
    const groundH = Math.min(5.6, bodyH / floors * 1.35);
    const upperH = (bodyH - groundH) / Math.max(1, floors - 1);
    const zFront = side * HALF;
    const n = side > 0 ? '-z' : '+z';     // street-facing normal
    const out = -side;                    // direction toward street
    const col = b.color;
    const trimCol = b.trim || lighten(col, 0.12);
    const cornCol = b.corniceColor || lighten(col, -0.08);

    // body (extends below ground to hide the street grade)
    box((x0 + x1) / 2, bodyH / 2 - 1, zFront + side * depth / 2, w - 0.1, bodyH + 2, depth, col);
    // storefront band
    const bays = Math.max(1, Math.round(w / 5.5));
    const bw = w / bays;
    for (let i = 0; i < bays; i++) {
      const a = x0 + (i + 0.5) * bw;
      box(a, groundH * 0.45, zFront + out * 0.04, bw * 0.78, groundH * 0.68, 0.06, pick(GLASS), B.glass);
      box(a - bw * 0.39 - 0.12, groundH / 2, zFront + out * 0.12, 0.32, groundH, 0.3, trimCol, B.trim); // pilaster
      if (b.awnings !== false && R() < (b.awningChance ?? 0.6)) {
        const aw = pick(['#2f4a35', '#5a2320', '#7a6a4a', '#283a52', '#6b5530', '#8a8070', '#4a2f2f']);
        B.awning.add(trs(a, groundH * 0.84, zFront + out * 1.05, bw * 0.92, 0.06, 2.2, 0, -side * 0.32), aw);
        box(a, groundH * 0.84 - 0.37, zFront + out * 2.05, bw * 0.92, 0.32, 0.03, aw, B.awning);
      }
    }
    // signboard above the storefronts
    const signText = b.sign || (b.occupant && !b.generic ? b.occupant.replace(/\s*\(.*\)/, '').toUpperCase() : pick(TRADES));
    const sw = Math.min(w * 0.82, 14);
    if (b.signs !== false) addSign(signText, (x0 + x1) / 2, groundH + 0.05, zFront + out * 0.2, sw, Math.min(1.15, sw / 7), n);
    // belt course + cornice
    box((x0 + x1) / 2, groundH + 0.7, zFront + out * 0.18, w, 0.4, 0.36, cornCol, B.trim);
    box((x0 + x1) / 2, bodyH - 0.45, zFront + out * 0.5, w + 0.5, 0.9, 1.0, cornCol, B.trim);
    box((x0 + x1) / 2, bodyH - 1.15, zFront + out * 0.25, w + 0.2, 0.4, 0.5, trimCol, B.trim);
    for (let a = x0 + 0.6; a < x1 - 0.4; a += 1.6) box(a, bodyH - 1.15, zFront + out * 0.55, 0.22, 0.55, 0.6, cornCol, B.trim); // brackets
    if ((b.features || []).includes('parapet')) {
      box((x0 + x1) / 2, bodyH + 0.6, zFront + side * 0.3, w, 1.2, 0.5, col);
      for (let a = x0 + 0.4; a < x1 - 0.2; a += 0.6) box(a, bodyH + 0.55, zFront + out * 0.1, 0.18, 0.9, 0.18, trimCol, B.trim);
    }
    // upper-floor windows, optionally in bays
    const cols = Math.max(2, Math.round(w / 3.3));
    const cw = w / cols;
    const winW = Math.min(1.45, cw * 0.52), winH = Math.min(2.5, upperH * 0.58);
    const hasBays = (b.features || []).includes('bay_windows');
    const bayCols = new Set();
    if (hasBays) {
      for (let c = 1; c < cols - 1; c += 3) { bayCols.add(c); }
      for (const c of bayCols) {
        const a = x0 + (c + 0.5) * cw;
        const y0 = groundH + 1.2, y1 = bodyH - 1.6;
        box(a, (y0 + y1) / 2, zFront + out * 0.55, cw * 1.25, y1 - y0, 1.1, lighten(col, 0.05));
        box(a, y1 + 0.15, zFront + out * 0.6, cw * 1.35, 0.3, 1.25, cornCol, B.trim);
      }
    }
    for (let f = 1; f < floors; f++) {
      const y = groundH + upperH * (f - 1) + upperH * 0.52;
      if (y + winH / 2 > bodyH - 1.2) continue;
      for (let c = 0; c < cols; c++) {
        const a = x0 + (c + 0.5) * cw;
        const bay = bayCols.has(c);
        addWindow(n, a, y, zFront + out * (bay ? 1.1 : 0), bay ? cw * 0.6 : winW, winH, trimCol, f === floors - 1 && !bay);
      }
    }
    if (mansard) addMansard(x0 - 0.2, x1 + 0.2, zFront, side, depth, bodyH, H - bodyH);
    else box((x0 + x1) / 2, bodyH + 0.03, zFront + side * depth / 2, w - 0.8, 0.1, depth - 0.8, '#57534c', B.trim);
    // chimneys
    if (!mansard && R() < 0.6) for (let i = 0; i < randi(1, 3); i++)
      box(rand(x0 + 1, x1 - 1), bodyH + 1.2, zFront + side * rand(4, depth - 2), 0.9, 2.4, 0.9, '#7a4a3a');
    return { bodyH, groundH, upperH, depth, cols, cw, winW, winH, trimCol };
  }

  // windows on the end wall that faces the camera (-x), above the neighbour's roof
  function sideWindows(b, info, fromY) {
    const side = b.side === 'N' ? 1 : -1;
    const n = Math.max(2, Math.floor(info.depth / 3.6));
    for (let f = 1; f < b.floors; f++) {
      const y = info.groundH + info.upperH * (f - 1) + info.upperH * 0.52;
      if (y - info.winH / 2 < fromY || y + info.winH / 2 > info.bodyH - 1.2) continue;
      for (let i = 0; i < n; i++) {
        const z = side * (HALF + (i + 0.5) * info.depth / n);
        addWindow('-x', z, y, b.x_start - 0.05, info.winW, info.winH, info.trimCol);
      }
    }
  }

  function ferryBuilding(b) {
    const col = b.color, trim = '#e4dccb', dark = '#2c2a28';
    const x0 = b.x_start, x1 = b.x_end, d = x1 - x0, L = b.frontage_along_embarcadero_m;
    const eave = b.eave_height_m;
    box((x0 + x1) / 2, eave / 2 - 0.5, 0, d, eave + 1, L, col);
    // hipped roof
    B.pyr.add(trs((x0 + x1) / 2, eave + 2, 0, d * 0.98, 4, L * 0.99), '#5d5850');
    // centre pavilion
    box((x0 + x1) / 2, 11, 0, d + 1.2, 22, 34, col);
    box(x1 + 0.6, 22.2, 0, 1.2, 0.8, 35, trim, B.trim);
    // arcade + upper arched windows along the front (+x face)
    for (let z = -L / 2 + 3; z <= L / 2 - 3; z += 5) {
      if (Math.abs(z) < 16) continue;
      box(x1 + 0.05, 3.2, z, 0.3, 5.0, 3.4, dark, B.glass);
      B.cyl.add(trs(x1 + 0.06, 5.7, z, 3.4, 0.3, 3.4, 0, 0, Math.PI / 2), dark);
      box(x1 + 0.3, 3.2, z + 2.5, 0.6, 6.4, 1.2, trim, B.trim);
      addWindow('+x', z, 10.5, x1, 1.6, 3.0, trim, true);
    }
    box(x1 + 0.4, 7.4, 0, 0.8, 0.5, L, trim, B.trim);
    box(x1 + 0.6, eave - 0.3, 0, 1.2, 0.7, L + 1, trim, B.trim);
    // central entrance arches
    for (const z of [-8, 0, 8]) {
      box(x1 + 0.65, 5, z, 0.3, 8, 5, dark, B.glass);
      B.cyl.add(trs(x1 + 0.66, 9, z, 5, 0.3, 5, 0, 0, Math.PI / 2), dark);
    }
    // clock tower (Giralda-inspired)
    const tx = x0 + 13, tw = 13;
    box(tx, 26, 0, tw, 52, tw, col);
    for (let y = 26; y < 48; y += 4.2) for (const zz of [-3, 3]) {
      addWindow('+x', zz, y, tx + tw / 2, 1.0, 2.2, trim, true);
      addWindow('-z', tx + zz, y, -tw / 2, 1.0, 2.2, trim, true);
      addWindow('+z', tx + zz, y, tw / 2, 1.0, 2.2, trim, true);
    }
    for (const yy of [22.5, 50.5]) box(tx, yy, 0, tw + 1, 0.8, tw + 1, trim, B.trim);
    // clock stage
    box(tx, 55, 0, tw + 0.6, 6, tw + 0.6, col);
    box(tx, 58.3, 0, tw + 1.4, 0.8, tw + 1.4, trim, B.trim);
    const clock = new THREE.MeshStandardMaterial({ map: clockTexture(1, 14), roughness: 0.6 });
    const disc = new THREE.CircleGeometry(2.4, 32);
    for (const [px, pz, ry] of [[tx + tw / 2 + 0.36, 0, Math.PI / 2], [tx, -tw / 2 - 0.36, Math.PI], [tx, tw / 2 + 0.36, 0], [tx - tw / 2 - 0.36, 0, -Math.PI / 2]]) {
      const m = new THREE.Mesh(disc, clock); m.position.set(px, 55, pz); m.rotation.y = ry; world.add(m);
    }
    // belvedere with open arches
    box(tx, 62.2, 0, 9.5, 6.6, 9.5, col);
    for (const s of [-1, 1]) for (const zz of [-2.2, 2.2]) {
      box(tx + s * 4.78, 62, zz, 0.1, 4.2, 1.6, dark, B.glass);
      box(tx + zz, 62, s * 4.78, 1.6, 4.2, 0.1, dark, B.glass);
    }
    box(tx, 65.8, 0, 10.3, 0.7, 10.3, trim, B.trim);
    box(tx, 67.6, 0, 6.6, 3.2, 6.6, col);
    B.pyr.add(trs(tx, 71.6, 0, 6.8, 5.4, 6.8), '#6e6656');
    B.cyl8.add(trs(tx, 74.8, 0, 0.5, 1.6, 0.5), '#7b6e55');
    // flagpole + flag
    box(tx, 78.5, 0, 0.12, 6, 0.12, '#cfc8b8', B.trim);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 2), new THREE.MeshStandardMaterial({ map: flagTexture(), side: THREE.DoubleSide, roughness: 0.8 }));
    flag.position.set(tx, 80.3, 1.95); flag.rotation.y = Math.PI / 2 + 0.25; world.add(flag);
    // a couple of ferry slips / sheds behind
    box(x0 - 30, 4, -60, 40, 8, 26, '#6d6559');
    box(x0 - 30, 4, 60, 40, 8, 26, '#6d6559');
  }

  function callBuilding(b) {
    const info = victorianCommercial({ ...b, height_m: 62, floors: 13, features: ['parapet'], awningChance: 0.3, sign: 'THE CALL' });
    sideWindows(b, info, 0);
    const cx = (b.x_start + b.x_end) / 2, cz = -(HALF + b.depth / 2);
    const col = b.color, trim = lighten(col, 0.1);
    B.cyl.add(trs(cx, 67, cz, 20.5, 10, 20.5), col);
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2;
      B.sph.add(trs(cx + Math.cos(a) * 10.2, 67.5, cz + Math.sin(a) * 10.2, 1.8, 2.6, 1.8), '#2d3034');
      box(cx + Math.cos(a) * 10.4, 67, cz + Math.sin(a) * 10.4, 0.6, 10, 0.6, trim, B.trim);
    }
    B.cyl.add(trs(cx, 72.3, cz, 21.6, 0.8, 21.6), trim);
    B.dome.add(trs(cx, 72.5, cz, 20, 27, 20), '#8a8a7a');
    B.cyl.add(trs(cx, 88, cz, 3.6, 4, 3.6), col);
    B.dome.add(trs(cx, 90.4, cz, 3.8, 3.2, 3.8), '#8a8a7a');
    B.cyl8.add(trs(cx, 94.5, cz, 0.35, 3.2, 0.35), '#5c5440');
  }

  function chronicleBuilding(b) {
    const info = victorianCommercial({ ...b, height_m: b.eave_height_m, features: ['parapet'], trim: '#c8b49a', corniceColor: '#6e3a2a', sign: 'SAN FRANCISCO CHRONICLE' });
    sideWindows(b, info, 0);
    const tx = b.x_start + 5.5, tz = HALF + 5.5, eave = b.eave_height_m, col = b.color;
    box(tx, eave + 7, tz, 11, 14, 11, col);
    box(tx, eave + 0.4, tz, 11.8, 0.8, 11.8, '#c8b49a', B.trim);
    const clock = new THREE.MeshStandardMaterial({ map: clockTexture(1, 14), roughness: 0.6 });
    const disc = new THREE.CircleGeometry(2.0, 32);
    for (const [px, pz, ry] of [[tx - 5.56, tz, -Math.PI / 2], [tx, tz - 5.56, Math.PI]]) {
      const m = new THREE.Mesh(disc, clock); m.position.set(px, eave + 9.5, pz); m.rotation.y = ry; world.add(m);
    }
    for (const y of [eave + 3.5]) { addWindow('-x', tz - 2.5, y, tx - 5.5, 1.1, 2.4, '#c8b49a', true); addWindow('-x', tz + 2.5, y, tx - 5.5, 1.1, 2.4, '#c8b49a', true); addWindow('-z', tx - 2.5, y, tz - 5.5, 1.1, 2.4, '#c8b49a', true); addWindow('-z', tx + 2.5, y, tz - 5.5, 1.1, 2.4, '#c8b49a', true); }
    box(tx, eave + 14.3, tz, 12, 0.7, 12, '#c8b49a', B.trim);
    B.pyr.add(trs(tx, eave + 18.2, tz, 11, 7.4, 11), '#4d4440');
    B.cyl8.add(trs(tx, eave + 22.6, tz, 0.3, 2, 0.3), '#5c5440');
  }

  function lottasFountain(f) {
    const x = f.x, z = f.z, iron = '#5c4b32';
    B.cyl8.add(trs(x, 0.4, z, 3.6, 0.8, 3.6), '#7d7768');
    B.cyl8.add(trs(x, 1.4, z, 2.6, 1.4, 2.6), iron);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; B.sph.add(trs(x + Math.cos(a) * 1.3, 1.5, z + Math.sin(a) * 1.3, 0.5, 0.5, 0.5), '#8a7448'); }
    B.cyl8.add(trs(x, 2.3, z, 1.8, 0.4, 1.8), iron);
    B.cyl.add(trs(x, 4.4, z, 0.8, 4.0, 0.8), iron);
    B.cyl8.add(trs(x, 6.55, z, 1.4, 0.35, 1.4), iron);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      box(x + Math.cos(a) * 0.9, 6.8, z + Math.sin(a) * 0.9, 1.2, 0.1, 0.1, iron, B.iron, -a);
      B.lampSph.add(trs(x + Math.cos(a) * 1.4, 7.05, z + Math.sin(a) * 1.4, 0.5, 0.55, 0.5));
    }
    B.lampSph.add(trs(x, 7.4, z, 0.6, 0.7, 0.6));
    B.cyl8.add(trs(x, 7.95, z, 0.15, 0.5, 0.15), iron);
  }

  // ----- assemble frontage from the source file, filling gaps with infill
  const PALETTE = ['#d9cdb3', '#c9b99a', '#b8a586', '#e2d8c2', '#a89a84', '#9c7f62', '#8b5a44', '#c4b393', '#b5ab99', '#d1c2a0', '#a6a08f', '#e6dfcf', '#7f6a55'];
  for (const sideKey of ['N', 'S']) {
    const side = sideKey === 'N' ? 1 : -1;
    const lms = data.landmarks.filter(l => l.side === sideKey).map(l => ({ ...l }));
    const gaps = data.cross_streets.filter(c => c.side === 'both' || c.side === sideKey).map(c => ({ a: c.x - c.width / 2, b: c.x + c.width / 2 }));
    // build occupied intervals and fill the rest with infill lots
    const occupied = [...lms.map(l => ({ a: l.x_start, b: l.x_end, lm: l })), ...gaps.map(g => ({ ...g, gap: true }))].sort((p, q) => p.a - q.a);
    const lots = [];
    let x = 0;
    for (const o of [...occupied, { a: X_END, b: X_END, gap: true }]) {
      while (o.a - x > 4) {
        let w = Math.min(o.a - x, rand(7, 20));
        if (o.a - x - w < 6) w = o.a - x;
        lots.push({ a: x, b: x + w });
        x += w;
      }
      if (o.lm) lots.push({ a: o.a, b: o.b, lm: o.lm });
      if (o.gap) lots.push({ a: o.a, b: o.b, gap: true });
      x = Math.max(x, o.b);
    }
    let prevH = 0, prevGap = true;
    for (const lot of lots) {
      if (lot.gap) { prevGap = true; prevH = 0; continue; }
      let b, info;
      if (lot.lm) {
        b = lot.lm;
        if (b.generator === 'call_building') { callBuilding(b); prevH = 62; prevGap = false; continue; }
        if (b.generator === 'chronicle_building') { chronicleBuilding(b); prevH = b.eave_height_m; prevGap = false; continue; }
        info = victorianCommercial(b);
      } else {
        const nearFerry = lot.a < 600;
        const floors = randi(3, nearFerry ? 5 : 7);
        b = {
          side: sideKey, x_start: lot.a + 0.05, x_end: lot.b - 0.05, floors, generic: true,
          height_m: 5.4 + (floors - 1) * rand(3.6, 4.2),
          color: pick(PALETTE),
          features: [R() < 0.4 ? 'bay_windows' : null, R() < 0.22 ? 'mansard' : (R() < 0.5 ? 'parapet' : null)].filter(Boolean),
          sign: nearFerry && R() < 0.5 ? pick(['SHIP CHANDLERY', 'OYSTERS', 'COMMISSION MERCHANTS', 'SALOON', 'HOTEL', 'LODGINGS', 'IMPORTERS', 'COFFEE & TEA']) : undefined,
        };
        info = victorianCommercial(b);
      }
      if (prevGap) sideWindows(b, info, 0);
      else if (b.height_m > prevH + 4) sideWindows(b, info, prevH + 0.5);
      prevH = info.bodyH; prevGap = false;
    }
  }
  ferryBuilding(data.landmarks.find(l => l.generator === 'ferry_building'));
  for (const f of data.street_furniture) if (f.generator === 'lottas_fountain') lottasFountain(f);

  // ----- background city mass (merged, window-textured)
  {
    const geos = [];
    const sideOk = (x, sideKey, w) => !data.cross_streets.some(c => (c.side === 'both' || c.side === sideKey) && Math.abs(c.x - x) < c.width / 2 + w / 2 + 2);
    for (const sideKey of ['N', 'S']) {
      const side = sideKey === 'N' ? 1 : -1;
      for (let x = 60; x < 2100; x += rand(14, 26)) {
        for (let ring = 0; ring < 7; ring++) {
          const w = rand(16, 30), d = rand(18, 30);
          const zc = side * (HALF + 36 + ring * 31 + rand(0, 8));
          if (!sideOk(x, sideKey, w) && ring < 4) continue;
          const tall = x > 650 && x < 1600 && R() < 0.12;
          const h = tall ? rand(28, 46) : rand(7, 22) * (x < 600 ? 0.85 : 1);
          const g = new THREE.BoxGeometry(w, h, d);
          const uv = g.attributes.uv;
          // UVs in metres / 4 so each tile = one window bay; roofs get a plain wall texel
          for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) {
            const i = f * 4 + k; const u = uv.getX(i), v = uv.getY(i);
            if (f === 2 || f === 3) uv.setXY(i, 0.5, 0.5);
            else uv.setXY(i, u * ((f < 2 ? d : w) / 4), v * (h / 4));
          }
          const c = C(pick(PALETTE)).multiplyScalar(rand(0.82, 1.0));
          const cols = new Float32Array(g.attributes.position.count * 3);
          for (let i = 0; i < cols.length; i += 3) { cols[i] = c.r; cols[i + 1] = c.g; cols[i + 2] = c.b; }
          g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
          g.translate(x, h / 2 - 1, zc);
          geos.push(g);
        }
      }
    }
    // a few blocks behind the Ferry plaza on either side (waterfront warehouses)
    for (let i = 0; i < 10; i++) {
      const g = new THREE.BoxGeometry(rand(20, 40), rand(6, 12), rand(15, 30));
      g.translate(rand(85, 160), 3, (i % 2 ? 1 : -1) * rand(70, 150));
      const cols = new Float32Array(g.attributes.position.count * 3).fill(0.55);
      g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      geos.push(g);
    }
    const tex = blockWindowTexture();
    const mesh = new THREE.Mesh(mergeGeometries(geos), new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, roughness: 0.95 }));
    mesh.castShadow = true; mesh.receiveShadow = true; world.add(mesh);
  }

  // ----- distant terrain: Twin Peaks beyond the end of Market, East Bay hills behind the ferry
  {
    const g = new THREE.PlaneGeometry(9000, 12000, 120, 120).rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    const tp = data.topography.twin_peaks;
    const peakX = 1500 + tp.distance_beyond_fifth_m;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) + 6500, z = p.getZ(i);
      let h = 0;
      h += tp.height_m * Math.exp(-(((x - peakX) / 650) ** 2 + ((z + 260) / 420) ** 2));
      h += (tp.height_m - 8) * Math.exp(-(((x - peakX + 120) / 600) ** 2 + ((z - 330) / 420) ** 2));
      h += 150 * Math.exp(-(((x - peakX + 300) / 1600) ** 2 + (z / 2600) ** 2));
      h += 90 * Math.exp(-(((x - 3200) / 900) ** 2 + ((z + 2300) / 900) ** 2));
      h += 110 * Math.exp(-(((x - 2800) / 700) ** 2 + ((z - 2600) / 800) ** 2));
      h *= Math.min(1, Math.max(0, (x - 2100) / 900));
      p.setY(i, h);
    }
    g.computeVertexNormals();
    const hills = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#58603f', roughness: 1 }));
    hills.position.set(6500, -0.5, 0); world.add(hills);

    const eg = new THREE.PlaneGeometry(4000, 30000, 60, 60).rotateX(-Math.PI / 2);
    const ep = eg.attributes.position;
    for (let i = 0; i < ep.count; i++) {
      const z = ep.getZ(i), x = ep.getX(i);
      const h = 380 * Math.max(0, Math.min(1, (x + 1500) / 2500)) * (0.7 + 0.3 * Math.sin(z / 1700) * Math.cos(z / 900));
      ep.setY(i, h);
    }
    eg.computeVertexNormals();
    const east = new THREE.Mesh(eg, new THREE.MeshStandardMaterial({ color: '#7a7c66', roughness: 1 }));
    east.position.set(-14000, -1, 0); world.add(east);
  }

  // ---------------------------------------------------------------- street furniture
  {
    const iron = '#2a2622';
    // gas lamps
    for (const side of [1, -1]) for (let x = 90; x < X_END; x += 27) {
      const z = side * (HALF - SW + 0.55);
      B.ironCyl.add(trs(x, 1.9, z, 0.16, 3.8, 0.16), iron);
      B.ironCyl.add(trs(x, 0.25, z, 0.34, 0.5, 0.34), iron);
      box(x, 4.05, z, 0.42, 0.5, 0.42, '#f2e7c9', B.lamp);
      B.pyr.add(trs(x, 4.45, z, 0.5, 0.3, 0.5), iron);
    }
    // electric arc-light masts at intersections
    for (const c of data.cross_streets) {
      if (c.x < 100) continue;
      const side = c.side === 'S' ? -1 : 1;
      const z = side * (HALF - SW + 0.6);
      B.ironCyl.add(trs(c.x, 7, z, 0.28, 14, 0.28), iron);
      box(c.x, 13.6, z - side * 1.3, 0.12, 0.12, 2.6, iron, B.iron);
      B.lampSph.add(trs(c.x, 13.1, z - side * 2.5, 0.55, 0.75, 0.55));
    }
    // telegraph / telephone poles and wires
    const wirePts = [];
    for (const side of [1, -1]) {
      let prev = null;
      for (let x = 100; x < X_END; x += 42) {
        const z = side * (HALF - SW + 0.9), h = 13;
        box(x, h / 2, z, 0.32, h, 0.32, '#5a4a38', B.cyl8);
        const arms = [h - 0.5, h - 1.5, h - 2.5];
        for (const ay of arms) box(x, ay, z, 0.14, 0.14, 2.6, '#4d3f30', B.trim);
        const tips = [];
        for (const ay of arms) for (const dz of [-1.15, -0.4, 0.4, 1.15]) tips.push([x, ay + 0.12, z + dz]);
        if (prev) for (let k = 0; k < tips.length; k++) {
          const [ax, ay, az] = prev[k], [bx, by, bz] = tips[k];
          const segs = 6;
          for (let s = 0; s < segs; s++) {
            const t0 = s / segs, t1 = (s + 1) / segs;
            const sag = (t) => -0.6 * Math.sin(Math.PI * t);
            wirePts.push(ax + (bx - ax) * t0, ay + (by - ay) * t0 + sag(t0), az + (bz - az) * t0,
              ax + (bx - ax) * t1, ay + (by - ay) * t1 + sag(t1), az + (bz - az) * t1);
          }
        }
        prev = tips;
      }
    }
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wirePts, 3));
    world.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: '#2a2622', transparent: true, opacity: 0.55 })));
  }

  // ---------------------------------------------------------------- traffic & people
  const movers = [];
  function mover(x0, z, vx, vz = 0, ry = 0, bob = 0) {
    const m = { x0, z0: z, vx, vz, ry, bob, phase: R() * 10, matrix: new THREE.Matrix4() };
    movers.push(m); return m;
  }
  const COATS = ['#2b2b2e', '#3a3631', '#46413a', '#2f3540', '#55504a', '#1f1f22', '#3b3a40', '#4e4438', '#262622'];
  const DRESSES = ['#4a3b3c', '#5b5350', '#2d2a33', '#6b5d4f', '#7d6f60', '#cfc6b4', '#3d3a46', '#8a7a68'];
  const SKIN = ['#c9a184', '#b48a6b', '#d2b096', '#a57a5c'];
  function person(mv, lx, ly, lz, seated = false, ry = 0) {
    const woman = R() < 0.32;
    const s = rand(0.93, 1.06) * (woman ? 0.95 : 1);
    const sy = seated ? s * 0.72 : s;
    const local = trs(lx, ly, lz, woman ? s * 1.18 : s, sy, woman ? s * 1.18 : s, ry);
    B.pBody.add(local, woman ? pick(DRESSES) : pick(COATS), mv);
    B.pHead.add(trs(lx, ly + (sy - s) * 1.47 * 0 + (seated ? -0.4 : 0), lz, s, s, s, ry), pick(SKIN), mv);
    B.pHat.add(trs(lx, ly + (seated ? -0.4 : 0), lz, woman ? s * 1.25 : s, s, woman ? s * 1.25 : s, ry), woman ? pick(['#6b5a48', '#c8b48a', '#2e2a2a', '#7a3f3f']) : pick(['#1b1a1a', '#2a2622', '#3a3228', '#c9b48a']), mv);
  }

  const vbox = (mv, x, y, z, sx, sy, sz, col) => B.vbox.add(trs(x, y, z, sx, sy, sz), col, mv);
  const vwheel = (mv, x, y, z, d, col = '#2a2420') => B.vwheel.add(trs(x, y, z, d, d, 0.1), col, mv);

  function cableCar(mv) {
    const cream = '#e4d6a8', maroon = '#6a2a22', roofC = '#3a3530';
    // grip car (open)
    vbox(mv, 4.2, 0.7, 0, 6.8, 0.55, 2.4, maroon);
    vbox(mv, 4.2, 1.02, 0, 6.8, 0.12, 2.5, '#5a4a38');
    vbox(mv, 4.2, 3.05, 0, 7.1, 0.14, 2.6, roofC);
    for (const px of [1.1, 3.1, 5.3, 7.4]) for (const pz of [-1.15, 1.15]) vbox(mv, px, 2.05, pz, 0.1, 2.0, 0.1, cream);
    vbox(mv, 4.2, 1.45, 0, 4.6, 0.12, 0.9, '#6b5233');
    for (const px of [1.4, 2.6, 3.8, 5.0, 6.2]) for (const pz of [-0.8, 0.8]) person(mv, px, 0.95, pz, true, pz > 0 ? Math.PI / 2 : -Math.PI / 2);
    person(mv, 7.4, 1.05, 0.3, false, 0);
    // trailer (closed)
    vbox(mv, -5.0, 1.95, 0, 8.6, 2.0, 2.4, cream);
    vbox(mv, -5.0, 1.15, 0, 8.65, 0.42, 2.43, maroon);
    vbox(mv, -5.0, 2.3, 0, 7.6, 0.75, 2.46, '#2d2f31');
    vbox(mv, -5.0, 3.02, 0, 8.9, 0.16, 2.65, roofC);
    vbox(mv, -5.0, 3.22, 0, 7.6, 0.28, 1.4, roofC);
    for (const px of [-8.6, -1.4, 1.5, 6.9]) for (const pz of [-0.8, 0.8]) vwheel(mv, px, 0.38, pz, 0.72);
    person(mv, -9.6, 1.05, -0.4, false, Math.PI); person(mv, -9.6, 1.05, 0.4, false, Math.PI);
  }
  function horse(mv, x, z, col) {
    vbox(mv, x, 1.38, z, 1.9, 0.78, 0.6, col);
    B.vbox.add(trs(x + 1.15, 1.8, z, 0.42, 0.95, 0.32, 0, 0, -0.55), col, mv);
    B.vbox.add(trs(x + 1.55, 2.08, z, 0.6, 0.26, 0.26, 0, 0, 0.35), col, mv);
    for (const lx of [-0.75, 0.75]) for (const lz of [-0.18, 0.18]) vbox(mv, x + lx, 0.5, z + lz, 0.14, 1.0, 0.14, col);
    vbox(mv, x - 1.0, 1.1, z, 0.12, 0.7, 0.12, '#1a1614');
    vbox(mv, x + 0.1, 1.55, z, 0.5, 0.82, 0.66, '#2a1c14'); // harness
  }
  function wagon(mv) {
    const kind = pick(['van', 'van', 'dray', 'dray', 'buggy']);
    const hc = pick(['#4a3020', '#3a2518', '#6b4a30', '#1c1814', '#8a7a6a', '#5a3a26']);
    if (kind === 'buggy') {
      horse(mv, 2.4, 0, hc);
      vbox(mv, 0, 1.15, 0, 1.6, 0.5, 1.3, '#1d1b1a');
      vbox(mv, -0.3, 1.9, 0, 0.9, 1.0, 1.35, '#1d1b1a');
      vwheel(mv, 0, 0.65, -0.75, 1.3); vwheel(mv, 0, 0.65, 0.75, 1.3);
      person(mv, 0.2, 1.1, -0.25, true, Math.PI / 2 * 0); person(mv, 0.2, 1.1, 0.3, true, 0);
      return 4.5;
    }
    const pair = R() < 0.6;
    for (const hz of pair ? [-0.45, 0.45] : [0]) horse(mv, 3.6, hz, hc);
    vbox(mv, 2.4, 1.15, 0, 1.4, 0.06, 0.08, '#3a2a1c');
    vbox(mv, 0, 1.05, 0, 3.8, 0.35, 1.8, '#4a3a2a');
    vwheel(mv, -1.2, 0.62, -1.0, 1.24); vwheel(mv, -1.2, 0.62, 1.0, 1.24);
    vwheel(mv, 1.25, 0.48, -1.0, 0.96); vwheel(mv, 1.25, 0.48, 1.0, 0.96);
    if (kind === 'van') {
      const vc = pick(['#2f4a35', '#6a2a22', '#c9b27a', '#e2dccb', '#283a52', '#5a5048']);
      vbox(mv, -0.3, 2.25, 0, 3.2, 2.1, 1.85, vc);
      vbox(mv, -0.3, 3.35, 0, 3.4, 0.12, 2.0, '#3a3530');
      vbox(mv, 1.5, 1.6, 0, 0.6, 0.5, 1.6, '#3a2a1c');
      person(mv, 1.55, 1.25, 0.3, true, 0);
    } else {
      for (let i = 0; i < randi(3, 6); i++) {
        if (R() < 0.5) B.vcyl.add(trs(rand(-1.5, 1.2), 1.62, rand(-0.6, 0.6), 0.62, 0.85, 0.62), '#6e5030', mv);
        else vbox(mv, rand(-1.5, 1.2), 1.55, rand(-0.5, 0.5), rand(0.6, 0.9), rand(0.5, 0.8), rand(0.6, 0.9), pick(['#b59a6a', '#9c8052', '#c8b088']));
      }
      person(mv, 1.6, 1.2, 0, true, 0);
    }
    return 7.5;
  }
  function automobile(mv) {
    const c = pick(['#5a1e1a', '#1d2a3a', '#20201f', '#2f4a35', '#6a5a2a']);
    vbox(mv, 0, 0.95, 0, 3.0, 0.62, 1.45, c);
    vbox(mv, 1.85, 0.95, 0, 0.9, 0.55, 1.05, c);
    vbox(mv, 2.32, 1.0, 0, 0.06, 0.5, 0.8, '#6c6250');
    vbox(mv, -0.9, 1.5, 0, 1.0, 0.5, 1.4, '#2a2420');
    vbox(mv, 0.5, 1.5, 0, 0.8, 0.45, 1.4, '#2a2420');
    for (const wx of [-1.0, 1.8]) for (const wz of [-0.78, 0.78]) vwheel(mv, wx, 0.43, wz, 0.86, '#1a1816');
    person(mv, 0.5, 0.95, -0.35, true, 0); person(mv, -0.9, 0.95, 0.3, true, 0); if (R() < 0.6) person(mv, -0.9, 0.95, -0.3, true, 0);
    return 5;
  }

  // cable cars on both tracks: +z track runs up-street (+x), -z track down-street
  for (const [tz, dir] of [[data.traffic.cable_car_tracks_z[1], 1], [data.traffic.cable_car_tracks_z[0], -1]]) {
    for (let x = 120 + R() * 60; x < X_END - 40; x += rand(120, 210)) {
      const mv = mover(x, tz, dir * 4.4, 0, dir > 0 ? 0 : Math.PI);
      cableCar(mv);
    }
  }
  // wagons, buggies, autos in the lanes outside the tracks
  for (const dir of [1, -1]) {
    for (const lane of [5.6, 9.6]) {
      for (let x = 70 + R() * 30; x < X_END - 20; x += rand(18, 55)) {
        const mv = mover(x, dir * (lane + rand(-0.6, 0.6)), dir * rand(1.6, 2.6), 0, dir > 0 ? 0 : Math.PI);
        const isAuto = R() < 0.07;
        if (isAuto) { mv.vx = dir * rand(4, 5.5); automobile(mv); } else wagon(mv);
      }
    }
    // parked wagons against the curb
    for (let x = 100 + R() * 40; x < X_END - 20; x += rand(45, 110)) {
      const mv = mover(x, dir * (HALF - SW - 1.3), 0, 0, dir > 0 ? 0 : Math.PI);
      wagon(mv);
    }
  }
  // pedestrians on the sidewalks
  for (const side of [1, -1]) {
    for (let i = 0; i < 1500; i++) {
      const x = rand(60, X_END - 20), z = side * rand(HALF - SW + 1.2, HALF - 0.7);
      const dir = R() < 0.5 ? 1 : -1;
      const standing = R() < 0.18;
      const mv = mover(x, z, standing ? 0 : dir * rand(1.0, 1.5), 0, dir > 0 ? 0 : Math.PI, standing ? 0 : 1);
      person(mv, 0, 0.18, 0);
    }
  }
  // people crossing the roadway freely (as in the 1906 film), and crowds at the ferry plaza
  for (let i = 0; i < 260; i++) {
    const x = rand(80, X_END - 30), z = rand(-HALF + SW + 1, HALF - SW - 1);
    const dz = R() < 0.5 ? 1 : -1;
    const mv = mover(x, z, rand(-0.3, 0.3), dz * rand(0.9, 1.3), dz > 0 ? -Math.PI / 2 : Math.PI / 2, 1);
    person(mv, 0, 0, 0);
  }
  for (let i = 0; i < 420; i++) {
    const x = rand(3, 52), z = rand(-80, 80);
    const a = R() * Math.PI * 2, sp = R() < 0.6 ? rand(0.8, 1.3) : 0;
    const mv = mover(x, z, Math.cos(a) * sp, Math.sin(a) * sp, -a, sp ? 1 : 0);
    person(mv, 0, 0, 0);
  }

  // ----- signs (one merged mesh using the atlas)
  {
    const tex = makeSignAtlas(signs);
    const geos = signQuads.map(q => {
      const g = new THREE.PlaneGeometry(q.w, q.h);
      const col = q.i % SIGN_COLS, row = Math.floor(q.i / SIGN_COLS);
      const u0 = col / SIGN_COLS, u1 = (col + 1) / SIGN_COLS, v1 = 1 - row / SIGN_ROWS, v0 = 1 - (row + 1) / SIGN_ROWS;
      const uv = g.attributes.uv;
      uv.setXY(0, u0, v1); uv.setXY(1, u1, v1); uv.setXY(2, u0, v0); uv.setXY(3, u1, v0);
      if (q.facing === '-z') g.rotateY(Math.PI);
      if (q.facing === '-x') g.rotateY(-Math.PI / 2);
      if (q.facing === '+x') g.rotateY(Math.PI / 2);
      g.translate(q.cx, q.cy, q.cz);
      return g;
    });
    if (geos.length) {
      const m = new THREE.Mesh(mergeGeometries(geos), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }));
      m.receiveShadow = true; world.add(m);
    }
  }

  for (const b of Object.values(B)) b.build(world);

  // ---------------------------------------------------------------- camera path
  // keyframes: t (s), camera position, look-at target  (world-group coordinates)
  const KEYS = [
    { t: 0.0, p: [-92, 47, -32], l: [40, 38, 6] },
    { t: 2.0, p: [-6, 41, -24], l: [140, 24, 4] },
    { t: 3.6, p: [150, 21, -5], l: [420, 13, 0] },
    { t: 7.4, p: [700, 17, 1.5], l: [1000, 28, 0] },
    { t: 10.0, p: [935, 14, -1], l: [1150, 46, -5] },
  ];
  function hermite(keys, t, key) {
    let i = 0; while (i < keys.length - 2 && t > keys[i + 1].t) i++;
    const k0 = keys[i], k1 = keys[i + 1];
    const tan = (j) => {
      const a = keys[Math.max(0, j - 1)], b = keys[Math.min(keys.length - 1, j + 1)];
      return b[key].map((v, c) => (v - a[key][c]) / (b.t - a.t));
    };
    const m0 = tan(i), m1 = tan(i + 1), dt = k1.t - k0.t;
    const s = Math.min(1, Math.max(0, (t - k0.t) / dt)), s2 = s * s, s3 = s2 * s;
    const h00 = 2 * s3 - 3 * s2 + 1, h10 = s3 - 2 * s2 + s, h01 = -2 * s3 + 3 * s2, h11 = s3 - s2;
    return k0[key].map((v, c) => h00 * v + h10 * dt * m0[c] + h01 * k1[key][c] + h11 * dt * m1[c]);
  }

  const look = new THREE.Vector3();
  function renderAt(t) {
    t = Math.max(0, Math.min(DURATION, t));
    // movers
    for (const m of movers) {
      const x = m.x0 + m.vx * t, z = m.z0 + m.vz * t;
      const y = m.bob ? Math.abs(Math.sin(m.phase + t * 7)) * 0.035 : 0;
      m.matrix.copy(trs(x, y, z, 1, 1, 1, m.ry));
    }
    for (const b of Object.values(B)) b.update();

    const p = hermite(KEYS, t, 'p'), l = hermite(KEYS, t, 'l');
    camera.position.set(p[0], p[1] + groundY(p[0]), p[2]);
    look.set(l[0], l[1] + groundY(l[0]), l[2]);
    camera.lookAt(look);

    // shadow frustum follows the view
    const fwd = look.clone().sub(camera.position).setY(0).normalize();
    const c = camera.position.clone().addScaledVector(fwd, 170); c.y = groundY(c.x);
    sun.target.position.copy(c);
    sun.position.copy(c).addScaledVector(sunDir, 700);
    sun.target.updateMatrixWorld();
    scene.userData.sky.position.copy(camera.position);
    renderer.render(scene, camera);
  }

  function resize(w, h) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }

  return { renderAt, resize, renderer, stats: { signs: signs.length, movers: movers.length } };
}
