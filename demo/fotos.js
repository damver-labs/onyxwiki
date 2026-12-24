// Maakt de foto's voor de README van de demo: npm run demo, en dan in een ander venster: node demo/fotos.js (heeft Playwright nodig).
const { chromium } = require('playwright'), path = require('path');
const U = process.env.URL || 'http://127.0.0.1:3401', UIT = path.join(__dirname, '..', 'docs', 'fotos');
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox'] });
  for (const [kleur, w, h, lijst] of [['dark', 1440, 1000, [['start', '/'], ['proxmox', '/proxmox'], ['netwerk', '/netwerk'], ['apps', '/apps'], ['pagina', '/p/2'], ['diagram', '/diagrammen']]], ['light', 1440, 1000, [['start-licht', '/']]], ['dark', 390, 844, [['telefoon', '/']]]]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, colorScheme: kleur, locale: 'nl-NL', isMobile: w < 800, hasTouch: w < 800, deviceScaleFactor: w < 800 ? 2 : 1 });
    await c.request.post(U + '/api/login', { data: { naam: 'root', wachtwoord: 'demo-demo' } });
    const p = await c.newPage(); p.on('pageerror', (e) => console.log('fout', e.message));
    for (const [naam, pad] of lijst) { await p.goto(U + pad); await p.waitForTimeout(3000); if (naam === 'diagram') { await p.getByText('Netwerkdiagram').click(); await p.waitForTimeout(2500); } await p.screenshot({ path: path.join(UIT, naam + '.jpg'), type: 'jpeg', quality: 86 }); }
    await c.close();
  }
  await b.close();
})();
