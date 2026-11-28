// Grava os quadros das tomadas 3D: node render3d.js <outdir> <fps> [shot[:t0:t1] ...]  (sem tomadas = todas)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = __dirname, out = process.argv[2], fps = +process.argv[3];
const want = process.argv.slice(4);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, s) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); s.end(d); }); }).listen(0, async () => {
  const W = +(process.env.W || 1080), H = +(process.env.H || 1920);
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: W, height: H } });
  pg.on('console', (m) => console.log('[page]', m.text()));
  await pg.goto(`http://localhost:${srv.address().port}/render.html?w=${W}&h=${H}`);
  await pg.waitForFunction(() => window.__READY__ || window.__ERR__, null, { timeout: 300000 });
  const err = await pg.evaluate(() => window.__ERR__); if (err) { console.error(err); process.exit(1); }
  const shots = await pg.evaluate(() => window.__SHOTS__);
  const jobs = want.length ? want.map((w) => w.split(':')) : Object.keys(shots).map((k) => [k]);
  for (const [name, a, z] of jobs) {
    const dir = path.join(out, name); fs.mkdirSync(dir, { recursive: true });
    const n = Math.round(shots[name] * fps);
    const f0 = a !== undefined ? +a : 0, f1 = z !== undefined ? +z : n - 1;
    const t0 = Date.now();
    for (let f = f0; f <= f1; f++) {
      const file = path.join(dir, String(f).padStart(5, '0') + '.jpg');
      if (fs.existsSync(file)) continue;
      const url = await pg.evaluate(([nm, t]) => { window.renderShot(nm, t); return document.getElementById('c').toDataURL('image/jpeg', 0.95); }, [name, f / fps]);
      fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
    }
    console.log(name, f1 - f0 + 1, 'frames', ((Date.now() - t0) / 1000).toFixed(1) + 's');
  }
  await b.close(); srv.close();
});
