// nieuw.js - de wiki (hoofdscherm sinds 2026-12-23). Eigen bestand data/nieuw.db. voorbeeld.js levert nog /logout en is het vangnet als dit niet start.
// Pagina's komen uit dezelfde wiki.db en worden bewerkt via /api/pages van server.js.
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const express = require('express');
const bcrypt = require('bcryptjs');
const Database = require('better-sqlite3');

const B = '';
const GROEPEN = ['Media', 'Huis', 'Auto', 'Netwerk', 'Beheer', 'Websites', 'Archief'];
// Startindeling per pagina: slug -> [groep, logo, adres om te openen]. Staat in data/begin.json (niet in GitHub). Daarna aan te passen in de wiki zelf.
let BEGIN = {};
try { BEGIN = JSON.parse(fs.readFileSync(path.join(process.env.WIKI_DATA || path.join(__dirname, 'data'), 'begin.json'), 'utf8')); } catch { /* mag ontbreken */ }
// Eigen namen, groepen en logo's van containers: {"containernaam": {"naam", "groep", "logo"}}.
let NAMEN = {};
try { NAMEN = JSON.parse(fs.readFileSync(path.join(process.env.WIKI_DATA || path.join(__dirname, 'data'), 'namen.json'), 'utf8')); } catch { /* mag ontbreken */ }

module.exports = function mountNieuw(app, { store, renderMarkdown, wiki }) {
  const { splitFacts, splitTitle, catalogue, checkAll } = wiki;
  const DATA = process.env.WIKI_DATA || path.join(__dirname, 'data');
  const db = new Database(path.join(DATA, 'nieuw.db'));
  db.pragma('journal_mode = WAL');
  db.exec(`CREATE TABLE IF NOT EXISTS meta (pagina INTEGER PRIMARY KEY, groep TEXT, logo TEXT, url TEXT, ster INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS stuk (id INTEGER PRIMARY KEY, soort TEXT NOT NULL, naam TEXT NOT NULL, data TEXT NOT NULL, bij TEXT NOT NULL);`);

  let stand = null, geheim = '';
  const GEHEIM = path.join(DATA, 'nieuw-stand.key'), STAND = path.join(DATA, 'nieuw-stand.json');
  try { geheim = fs.readFileSync(GEHEIM, 'utf8').trim(); } catch { /* zonder sleutel geen live gegevens */ }
  try { stand = JSON.parse(fs.readFileSync(STAND, 'utf8')); } catch { /* komt vanzelf */ }
  const verloop = {};   // laatste uur per server, voor de lijntjes
  let bewaard = 0;

  // ---- live gegevens komen binnen van de meelezer (sleutel, geen sessie) ----
  app.post(`${B}/api/stand`, express.json({ limit: '1mb' }), (req, res) => {
    const k = Buffer.from(String(req.headers.authorization || '').replace(/^Bearer /, '')), g = Buffer.from(geheim);
    if (!geheim || k.length !== g.length || !crypto.timingSafeEqual(k, g)) return res.status(403).end();
    const s = req.body;
    if (!s || !Array.isArray(s.servers)) return res.status(400).end();
    // valt één bron weg, dan blijft het laatste beeld daarvan staan
    if (stand) {
      for (const v of stand.servers) if (!s.servers.some((x) => x.id === v.id)) s.servers.push({ ...v, oud: true });
      if (!s.net) s.net = stand.net;
      s.servers.sort((a, b) => (a.id < b.id ? -1 : 1));
    }
    stand = s;
    for (const v of s.servers) { const l = (verloop[v.id] ||= []); l.push([Math.round(v.cpu * 1000) / 10, Math.round((v.mem / v.maxmem) * 1000) / 10]); if (l.length > 60) l.shift(); }
    if (Date.now() - bewaard > 6e5) { bewaard = Date.now(); fs.writeFile(STAND, JSON.stringify(stand), () => {}); }
    res.json({ ok: true });
  });

  app.use(`${B}/a`, express.static(path.join(__dirname, 'nieuw', 'a'), { setHeaders: (res, f) => res.set('Cache-Control', /\.(js|css)$/.test(f) ? 'private, no-cache' : 'public, max-age=2592000') }));
  const shell = path.join(__dirname, 'nieuw', 'index.html');
  const versie = crypto.createHash('sha1').update(fs.readdirSync(path.join(__dirname, 'nieuw', 'a')).filter((f) => /\.(js|css)$/.test(f)).map((f) => fs.readFileSync(path.join(__dirname, 'nieuw', 'a', f))).join('')).digest('hex').slice(0, 8);
  const pagina = (res, extra = {}) => res.set('Cache-Control', 'no-store').type('html').send(fs.readFileSync(shell, 'utf8').replaceAll('%V%', versie).replace('%START%', JSON.stringify(extra).replace(/</g, '\\u003c')));

  // ---- inloggen: zelfde gebruikers en sessie als de wiki ----
  app.post(`${B}/api/login`, (req, res) => {
    const { naam, wachtwoord, onthoud } = req.body || {};
    const u = store.getUserByUsername(String(naam || ''));
    if (!u || !bcrypt.compareSync(String(wachtwoord || ''), u.password_hash)) return setTimeout(() => res.status(401).json({ fout: 'Naam of wachtwoord klopt niet.' }), 700);
    req.session.regenerate((e) => { if (e) return res.status(500).json({ fout: 'Er ging iets mis. Probeer het opnieuw.' }); req.session.userId = u.id; if (onthoud) req.session.cookie.maxAge = 30 * 864e5; req.session.save(() => res.json({ ok: true })); });
  });
  const auth = (req, res, next) => (req.session.userId ? next() : res.status(401).json({ fout: 'Niet ingelogd' }));

  // ---- pagina's ----
  const metas = () => Object.fromEntries(db.prepare('SELECT * FROM meta').all().map((m) => [m.pagina, m]));
  function kaart(p, m) {
    const b = BEGIN[p.slug] || [], md = p.md;
    const ruw = m[p.id] || {};
    const vink = (md.match(/^\s*[-*+]\s+\[[ xX]\]/gm) || []), af = vink.filter((v) => /x\]/i.test(v)).length;
    return { id: p.id, tab: p.tab.slug, slug: p.slug, titel: p.title, naam: p.name.replace(/^(?:VM|LXC|CT)\s+\d+\s*[—–-]?\s*/, '').replace(' — ', ': '), vmid: Number(p.vmid || (/^(?:VM|LXC|CT)\s+(\d+)/.exec(p.title) || [])[1]) || null, ip: p.ip, host: p.host,
      groep: ruw.groep || (p.tab.slug === 'proxmox' ? b[0] || (p.slug === 'overzicht' ? 'Proxmox' : 'Beheer') : p.tab.label), logo: ruw.logo || b[1] || null, url: ruw.url || b[2] || null, ster: !!ruw.ster,
      bij: p.updated, koppen: [...md.matchAll(/^## (.+)$/gm)].map((k) => k[1].replace(/[*`]/g, '')), vink: vink.length ? [af, vink.length] : null };
  }
  const paginas = () => { const m = metas(); return catalogue(store).pages.map((p) => kaart(p, m)); };
  const stukken = () => db.prepare('SELECT * FROM stuk ORDER BY id').all().map((s) => ({ id: s.id, soort: s.soort, naam: s.naam, bij: s.bij, data: JSON.parse(s.data) }));

  app.get(`${B}/api/alles`, auth, (req, res) => res.json({ titel: store.getSettings().site_title || 'Wiki', groepen: GROEPEN, namen: NAMEN, paginas: paginas(), stukken: stukken(), stand, verloop }));
  app.get(`${B}/api/stand`, auth, (req, res) => res.json({ stand, verloop }));
  let bereik = { at: 0, d: {} };
  app.get(`${B}/api/bereik`, auth, async (req, res) => { if (Date.now() - bereik.at > 15e3) bereik = { at: Date.now(), d: await checkAll(catalogue(store).pages) }; res.json(bereik.d); });

  app.get(`${B}/api/pagina/:id`, auth, (req, res) => {
    const p = store.getPageById(req.params.id);
    if (!p) return res.status(404).json({ fout: 'Deze pagina bestaat niet meer.' });
    const { facts, body } = splitFacts(p.content_md);
    // geen lange lap tekst: elk "## ..." wordt een eigen onderdeel
    const html = renderMarkdown(body.replace(/^# .*\n+/, ''));
    const delen = [];
    html.split(/(?=<h2>)/).forEach((d) => { const m = /^<h2>([\s\S]*?)<\/h2>/.exec(d); const h = m ? d.slice(m[0].length) : d; if (m || h.trim()) delen.push({ kop: m ? m[1].replace(/<[^>]+>/g, '') : null, html: h }); });
    res.json({ id: p.id, titel: p.title, md: p.content_md, facts, delen, bij: p.updated_at });
  });
  app.put(`${B}/api/meta/:id`, auth, (req, res) => {
    const id = Number(req.params.id);
    if (!store.getPageById(id)) return res.status(404).json({ fout: 'Deze pagina bestaat niet meer.' });
    const { groep, url, ster } = req.body || {};
    db.prepare('INSERT OR IGNORE INTO meta (pagina) VALUES (?)').run(id);
    if (typeof groep === 'string') db.prepare('UPDATE meta SET groep = ? WHERE pagina = ?').run(groep.trim().slice(0, 40) || null, id);
    if (typeof url === 'string') { if (url && !/^https?:\/\//i.test(url)) return res.status(400).json({ fout: 'Een adres begint met http:// of https://' }); db.prepare('UPDATE meta SET url = ? WHERE pagina = ?').run(url.slice(0, 300) || null, id); }
    if (typeof ster === 'boolean') db.prepare('UPDATE meta SET ster = ? WHERE pagina = ?').run(ster ? 1 : 0, id);
    res.json(paginas().find((p) => p.id === id));
  });

  // ---- beheer: titel van de wiki en gebruikers ----
  const beheer = (req) => ({ titel: store.getSettings().site_title || 'Wiki', gebruikers: store.listUsers().map((u) => ({ id: u.id, naam: u.username, ik: u.id === req.session.userId })) });
  app.get(`${B}/api/beheer`, auth, (req, res) => res.json(beheer(req)));
  app.put(`${B}/api/beheer/titel`, auth, (req, res) => {
    const t = String(req.body?.titel || '').trim().slice(0, 60);
    if (!t) return res.status(400).json({ fout: 'Geef de wiki een naam.' });
    store.setSetting('site_title', t); res.json(beheer(req));
  });
  app.post(`${B}/api/beheer/gebruikers`, auth, (req, res) => {
    const naam = String(req.body?.naam || '').trim().slice(0, 60), ww = String(req.body?.wachtwoord || '');
    if (!naam) return res.status(400).json({ fout: 'Vul een gebruikersnaam in.' });
    if (ww.length < 8) return res.status(400).json({ fout: 'Kies een wachtwoord van minstens 8 tekens.' });
    if (store.getUserByUsername(naam)) return res.status(400).json({ fout: 'Die gebruikersnaam bestaat al.' });
    store.createUser(naam, bcrypt.hashSync(ww, 12)); res.json(beheer(req));
  });
  app.delete(`${B}/api/beheer/gebruikers/:id`, auth, (req, res) => {
    const id = Number(req.params.id);
    if (id === req.session.userId) return res.status(400).json({ fout: 'Je kunt jezelf niet verwijderen.' });
    store.deleteUser(id);
    // wie nog ergens ingelogd is, ligt er meteen uit
    const ses = new Database(path.join(DATA, 'sessions.db')); try { ses.pragma('busy_timeout = 3000'); ses.prepare("DELETE FROM sessions WHERE json_extract(sess, '$.userId') = ?").run(id); } finally { ses.close(); }
    res.json(beheer(req));
  });

  // ---- zoeken in alle tekst; namen, IP's en onderdelen zoekt de browser zelf ----
  app.get(`${B}/api/zoek`, auth, (req, res) => {
    const q = String(req.query.q || '').trim().toLowerCase().slice(0, 80), uit = [];
    if (q.length < 2) return res.json(uit);
    for (const p of catalogue(store).pages) {
      const i = p.md.toLowerCase().indexOf(q); if (i < 0) continue;
      const eind = p.md.indexOf('\n', i), kop = [...p.md.slice(0, eind < 0 ? undefined : eind).matchAll(/^## (.+)$/gm)].pop();
      uit.push({ id: p.id, kop: kop ? kop[1].replace(/[*`]/g, '') : null, tekst: p.md.slice(i < 40 ? 0 : p.md.slice(0, i - 25).search(/\S*$/), i + q.length + 80).replace(/[#*`|>[\]]/g, '').replace(/\s+/g, ' ').trim() });
    }
    res.json(uit.slice(0, 14));
  });

  // ---- checklists en diagrammen ----
  const SOORT = new Set(['lijst', 'draden', 'boom']);
  const past = (b) => b && SOORT.has(b.soort) && typeof b.naam === 'string' && b.data && typeof b.data === 'object' && JSON.stringify(b.data).length < 4e5;
  app.post(`${B}/api/stuk`, auth, express.json({ limit: '500kb' }), (req, res) => {
    if (!past(req.body)) return res.status(400).json({ fout: 'Dit kan niet worden bewaard.' });
    const r = db.prepare('INSERT INTO stuk (soort, naam, data, bij) VALUES (?, ?, ?, ?)').run(req.body.soort, req.body.naam.trim().slice(0, 80) || 'Zonder naam', JSON.stringify(req.body.data), new Date().toISOString());
    res.json({ id: Number(r.lastInsertRowid) });
  });
  app.put(`${B}/api/stuk/:id`, auth, express.json({ limit: '500kb' }), (req, res) => {
    if (!past(req.body)) return res.status(400).json({ fout: 'Dit kan niet worden bewaard.' });
    const r = db.prepare('UPDATE stuk SET naam = ?, data = ?, bij = ? WHERE id = ?').run(req.body.naam.trim().slice(0, 80) || 'Zonder naam', JSON.stringify(req.body.data), new Date().toISOString(), req.params.id);
    res.status(r.changes ? 200 : 404).json(r.changes ? { ok: true } : { fout: 'Bestaat niet meer.' });
  });
  app.delete(`${B}/api/stuk/:id`, auth, (req, res) => { db.prepare('DELETE FROM stuk WHERE id = ?').run(req.params.id); res.json({ ok: true }); });

  // het oude voorbeeldadres en oude paginalinks (/proxmox/naam) blijven werken
  app.get(/^\/nieuw(\/.*)?$/, (req, res) => res.redirect(302, req.params[0] || '/'));
  app.get('/login', (req, res) => res.redirect(302, '/'));
  app.get(/^\/(?:tab\/)?(proxmox|netwerk|tesla)\/([^/]+)$/, (req, res, next) => {
    const p = req.session.userId && paginas().find((x) => x.tab === req.params[0] && x.slug === req.params[1]); p ? res.redirect(302, `/p/${p.id}`) : next();
  });
  app.get(/^\/(?:(?:proxmox|netwerk|apps|diagrammen|checklists|tesla|instellingen|p)(?:\/.*)?)?$/, (req, res) => pagina(res, { in: !!req.session.userId, titel: store.getSettings().site_title || 'Wiki' }));
};
