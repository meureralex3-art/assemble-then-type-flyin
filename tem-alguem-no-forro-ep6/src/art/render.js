const { chromium } = require('playwright');
(async () => {
  const [,, dir, out, only] = process.argv;
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: 1220, height: 2168 }, deviceScaleFactor: 1 });
  p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('file://' + dir + '/page.html'); await p.evaluate(() => document.fonts.ready);
  const names = await p.evaluate(() => Object.keys(SC).filter(k => SC[k]));
  for (const n of names) {
    if (only && !only.split(',').includes(n)) continue;
    try { await p.evaluate(n => { document.getElementById('r').innerHTML = SC[n](); }, n); }
    catch (e) { console.log('FAIL', n, e.message); continue; }
    const el = await p.$('#r svg'); await el.screenshot({ path: `${out}/${n}.png` }); console.log('ok', n);
  }
  await b.close();
})();
