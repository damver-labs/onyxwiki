// Start de demo en controleert inloggen, de gegevens en dat er zonder inlog niets te zien is.
const assert = require('assert'); process.env.PORT = '3409'; require('./demo');
const U = 'http://127.0.0.1:3409';
(async () => {
  await new Promise((r) => setTimeout(r, 1500));
  assert.equal((await fetch(U + '/')).status, 200);
  assert.equal((await fetch(U + '/api/alles')).status, 401);
  assert.equal((await fetch(U + '/api/stand', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"servers":[]}' })).status, 403);
  const login = (wachtwoord) => fetch(U + '/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ naam: 'root', wachtwoord }) });
  assert.equal((await login('fout')).status, 401);
  const r = await login('demo-demo'); assert.equal(r.status, 200);
  const d = await (await fetch(U + '/api/alles', { headers: { cookie: r.headers.get('set-cookie').split(';')[0] } })).json();
  assert.equal(d.stand.servers.length, 2); assert(d.paginas.length > 10); assert.equal(d.paginas.find((p) => p.titel.startsWith('Docker')).groep, 'Beheer');
  console.log('test ok'); process.exit();
})().catch((e) => { console.error(e); process.exit(1); });
