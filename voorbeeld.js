// voorbeeld.js - de schermen van de wiki (begonnen als /voorbeeld, sinds 2026-10-28 op /).
// Gebruikt de database, de sessie en de bewerk-API (/api/pages) van server.js.
const path = require('path');
const bcrypt = require('bcryptjs');
const express = require('express');
const net = require('net');

const BASE = '';
const HOME = '/';

// Vaste gegevens bovenaan een pagina: de 2-koloms tabel onder "## Container".
// Die gaat uit de tekst en komt als strook in de kop, zodat hij niet twee keer staat.
function splitFacts(md) {
  const m = /^## Container[^\n]*\n+((?:\|[^\n]*\|[ \t]*\n?)+)/m.exec(md || '');
  if (!m) return { facts: [], body: md || '' };
  const facts = [];
  for (const line of m[1].trim().split('\n')) {
    const cells = line.split('|').slice(1, -1).map((c) => c.trim());
    if (cells.length < 2 || /^:?-{3,}/.test(cells[0]) || (!cells[0] && !cells[1])) continue;
    facts.push({ label: cells[0].replace(/\*\*/g, ''), value: cells.slice(1).join(' · ').replace(/`/g, '') });
  }
  if (!facts.length) return { facts: [], body: md };
  return { facts, body: md.slice(0, m.index) + md.slice(m.index + m[0].length) };
}

// "Zipline (VMID 102)" -> naam "Zipline", vmid "102".
function splitTitle(title) {
  const m = /^(.*?)\s*\((?:VMID|VM|LXC)\s*(\d+)\)\s*$/i.exec(title);
  if (m) return { name: m[1], vmid: m[2] };
  const v = /^VM\s+(\d+)\s+(.*)$/i.exec(title);
  if (v) return { name: v[2], vmid: v[1] };
  return { name: title, vmid: null };
}

const fact = (facts, re) => (facts.find((f) => re.test(f.label)) || {}).value || null;

// Het eigen IP-adres van een container, alleen waar de tekst het zeker zegt:
// de Container-tabel, een regel met "IP", de eerste alinea, of een regel "Lokaal/Web/Panel/SSH:".
// Adressen in tabellen of bij andere apparaten tellen niet mee.
const LAN = /\b(192\.168\.\d{1,3}\.\d{1,3})\b/;
function ownIp(md, facts) {
  const fromTable = fact(facts, /^ip/i);
  if (fromTable) return (LAN.exec(fromTable) || [])[1] || fromTable;
  const lines = String(md || '').split('\n').filter((l) => !l.trim().startsWith('|'));
  const ipLine = lines.find((l) => /\bIP\b[^0-9\n]{0,14}192\.168\./.test(l));
  if (ipLine) return LAN.exec(ipLine.slice(ipLine.search(/\bIP\b/)))[1];
  const intro = lines.find((l) => l.trim() && !l.startsWith('#'));
  if (intro && !intro.trim().startsWith('-')) {
    const m = LAN.exec(intro);
    // "SSH naar de host 192.168..." of "via ..." gaat over een ander apparaat.
    if (m && !/(host|via|naar|pve)\W[^.]{0,20}$/i.test(intro.slice(Math.max(0, m.index - 30), m.index))) return m[1];
  }
  const access = lines.find((l) => /^\s*[-*]\s+(\*\*)?(Lokaal|Web(-UI)?|Panel|SSH)\b[^:]*:/i.test(l) && LAN.test(l));
  return access ? LAN.exec(access)[1] : null;
}


// Koppen (h2/h3) voor de inhoudsopgave; ids zoals in de gerenderde html.
function headings(html) {
  const out = [];
  html.replace(/<h([23]) id="([^"]+)">([\s\S]*?)<\/h\1>/g, (_, lvl, id, text) => {
    out.push({ level: Number(lvl), id, text: text.replace(/<[^>]+>/g, '') });
    return '';
  });
  return out;
}

// Geeft koppen een id (sanitize-html laat die weg) zodat de inhoudsopgave kan linken.
function withIds(html) {
  const seen = new Map();
  return html.replace(/<h([23])>([\s\S]*?)<\/h\1>/g, (_, lvl, inner) => {
    let id = inner.replace(/<[^>]+>/g, '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'kop';
    const n = (seen.get(id) || 0) + 1;
    seen.set(id, n);
    if (n > 1) id += `-${n}`;
    return `<h${lvl} id="${id}">${inner}</h${lvl}>`;
  });
}

// Laatste datum uit het logboek, als die er is (voor "laatste wijziging" in de lijst).
function lastLog(md) {
  const dates = (md.match(/\b20\d\d-\d\d-\d\d\b/g) || []).sort();
  return dates.length ? dates[dates.length - 1] : null;
}

// Lijn-iconen (Lucide-vorm), 1.5px, grijs; één set voor de hele wiki.
const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICONS = {
  index: svg('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 10v10"/>'),
  proxmox: svg('<rect x="3" y="3" width="18" height="7" rx="1.5"/><rect x="3" y="14" width="18" height="7" rx="1.5"/><path d="M7 6.5h.01M7 17.5h.01"/>'),
  netwerk: svg('<rect x="9" y="2.5" width="6" height="5" rx="1"/><rect x="2.5" y="16.5" width="6" height="5" rx="1"/><rect x="15.5" y="16.5" width="6" height="5" rx="1"/><path d="M12 7.5V12M5.5 16.5V13a1 1 0 0 1 1-1h11a1 1 0 0 1 1 1v3.5"/>'),
  tesla: svg('<path d="M19 17h2a1 1 0 0 0 1-1v-3a2 2 0 0 0-1.5-1.9L16 10l-2.2-2.3A2.5 2.5 0 0 0 12 7H5a1.5 1.5 0 0 0-1.4.9L2.2 11A3.7 3.7 0 0 0 2 12v4a1 1 0 0 0 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>'),
  page: svg('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>'),
  search: svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'),
  settings: svg('<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>'),
  logout: svg('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  edit: svg('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>'),
  trash: svg('<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>'),
  copy: svg('<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>'),
  list: svg('<path d="M8 6h13M8 12h13M8 18h13"/><path d="M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>'),
  check: svg('<rect x="3" y="4" width="7" height="7" rx="1.5"/><path d="m5 7.5 1.3 1.3L8.5 6.5M13 7.5h8M3 17.5h7M13 17.5h8"/>'),
  link: svg('<path d="M10 13a5 5 0 0 0 7.5.5l2-2a5 5 0 0 0-7-7l-1.2 1.1"/><path d="M14 11a5 5 0 0 0-7.5-.5l-2 2a5 5 0 0 0 7 7l1.1-1.1"/>'),
  code: svg('<path d="m8 8-4 4 4 4M16 8l4 4-4 4"/>'),
  table: svg('<rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M3 10h18M3 15h18M10 4v16"/>'),
  chevron: svg('<path d="m6 9 6 6 6-6"/>'),
};
const tabIcon = (slug) => ICONS[slug] || ICONS.page;

// Het logo: het huis met wifi, vereenvoudigd zodat het klein scherp blijft.
const MARK = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 14.6 16 5.2l11 9.4V26.5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M10.6 16.4a7.6 7.6 0 0 1 10.8 0M13.3 19.2a3.8 3.8 0 0 1 5.4 0" fill="none" stroke="var(--brand)" stroke-width="2.2" stroke-linecap="round"/><circle cx="16" cy="22.6" r="1.7" fill="var(--brand)"/></svg>';


// ---------- online-controle ----------
// Per IP één TCP-verbinding: lukt die of wordt hij geweigerd, dan antwoordt het apparaat (online).
// Alleen geen antwoord binnen de tijd of "host onbereikbaar" telt als offline.
function probe(ip, port, ms = 1500) {
  return new Promise((done) => {
    const t0 = Date.now();
    const s = net.connect({ host: ip, port });
    const end = (up) => { s.destroy(); done({ up, ms: Date.now() - t0 }); };
    s.setTimeout(ms, () => end(false));
    s.once('connect', () => end(true));
    s.once('error', (e) => end(e.code === 'ECONNREFUSED' || e.code === 'ECONNRESET'));
  });
}

// De poort om te proberen: de eerste URL met dit IP in de tekst, anders SSH.
function portFor(md, ip) {
  const m = new RegExp(`(https?)://${ip.replace(/\./g, '\\.')}(?::(\\d+))?`).exec(md || '');
  if (m) return Number(m[2]) || (m[1] === 'https' ? 443 : 80);
  return 22;
}

let statusCache = { at: 0, data: null, running: null };
async function checkAll(pages) {
  const targets = pages.filter((p) => p.ip && /^192\.168\.\d{1,3}\.\d{1,3}$/.test(p.ip));
  const out = {};
  await Promise.all(targets.map(async (p) => {
    const port = portFor(p.md, p.ip);
    // Tegelijk de bekende poort, SSH en web: één antwoord is genoeg (sommige apparaten laten poorten stil vallen).
    const ports = [...new Set([port, 22, 443, 80])];
    const rs = await Promise.all(ports.map((pt) => probe(p.ip, pt).then((r) => ({ ...r, port: pt }))));
    const hit = rs.filter((r) => r.up).sort((a, b) => a.ms - b.ms)[0];
    out[p.id] = hit ? { up: true, ms: hit.ms, port: hit.port, ip: p.ip } : { up: false, ms: rs[0].ms, port, ip: p.ip };
  }));
  return out;
}

// Alle pagina's met hun vaste gegevens, voor het overzicht, de lijst en het zoeken.
function catalogue(store) {
  const tabs = store.listTabs();
  const pages = [];
  for (const t of tabs) {
    for (const p of store.listPagesForTab(t.id)) {
      const { facts } = splitFacts(p.content_md);
      const { name, vmid } = splitTitle(p.title);
      pages.push({
        id: p.id, slug: p.slug, title: p.title, name, tab: t,
        vmid: vmid || fact(facts, /^vmid$/i),
        ip: ownIp(p.content_md, facts), host: fact(facts, /^hostname$/i),
        updated: p.updated_at, md: p.content_md,
      });
    }
  }
  return { tabs, pages };
}


module.exports = function mountVoorbeeld(app, { store, renderMarkdown }) {
  const views = path.join(__dirname, 'views', 'voorbeeld');
  app.use(`${BASE}/assets`, express.static(path.join(__dirname, 'voorbeeld-assets'), { maxAge: '1h' }));

  // Oude adressen blijven werken.
  app.get(/^\/voorbeeld(\/.*)?$/, (req, res) => res.redirect(301, (req.params[0] || '/') + (req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '')));
  app.get('/tab/:tabSlug', (req, res) => res.redirect(301, `/${encodeURIComponent(req.params.tabSlug)}`));
  app.get('/tab/:tabSlug/:pageSlug', (req, res) => res.redirect(301, `/${encodeURIComponent(req.params.tabSlug)}/${encodeURIComponent(req.params.pageSlug)}`));
  app.get('/settings', (req, res) => res.redirect(301, '/instellingen'));

  const auth = (req, res, next) => (req.session.userId ? next() : res.redirect(`${BASE}/login`));
  const render = (res, view, data) => res.render(path.join(views, view), { BASE, HOME, ICONS, MARK, tabIcon, siteTitle: store.getSettings().site_title || 'Wiki', ...data });

  app.get(`${BASE}/login`, (req, res) => {
    if (req.session.userId) return res.redirect(HOME);
    render(res, 'login', { error: null });
  });

  app.post(`${BASE}/login`, (req, res) => {
    const { username, password, remember } = req.body;
    const user = store.getUserByUsername(username || '');
    if (!user || !bcrypt.compareSync(password || '', user.password_hash)) {
      res.status(401);
      return render(res, 'login', { error: 'Onjuiste gebruikersnaam of wachtwoord.' });
    }
    req.session.regenerate((err) => {
      if (err) return render(res, 'login', { error: 'Er ging iets mis, probeer opnieuw.' });
      req.session.userId = user.id;
      if (remember) req.session.cookie.maxAge = 30 * 24 * 60 * 60 * 1000;
      res.redirect(HOME);
    });
  });

  app.post(`${BASE}/logout`, (req, res) => req.session.destroy(() => res.redirect(`${BASE}/login`)));

  // Overzicht: alles wat er draait, waar het staat en wanneer het voor het laatst veranderde.
  app.get(HOME, auth, (req, res) => {
    const { tabs, pages } = catalogue(store);
    const filter = tabs.find((t) => t.slug === req.query.tab) || null;
    const recent = [...pages].sort((a, b) => (a.updated < b.updated ? 1 : -1)).slice(0, 6);
    render(res, 'home', { tabs, pages, filter, recent, tab: filter, active: 'home' });
  });

  app.get(`${BASE}/zoek`, auth, (req, res) => {
    const q = String(req.query.q || '').trim().toLowerCase().slice(0, 80);
    if (q.length < 2) return res.json([]);
    const out = [];
    for (const t of store.listTabs()) {
      for (const p of store.listPagesForTab(t.id)) {
        const inTitle = p.title.toLowerCase().includes(q);
        const i = p.content_md.toLowerCase().indexOf(q);
        if (!inTitle && i < 0) continue;
        const from = i < 0 ? 0 : Math.max(0, p.content_md.lastIndexOf(' ', Math.max(0, i - 40)) + 1);
        const snippet = i < 0 ? '' : (from > 0 ? '…' : '') + p.content_md.slice(from, i + q.length + 60)
          .replace(/[#*`|>[\]]/g, '').replace(/\s+/g, ' ').trim();
        out.push({ title: p.title, tab: t.label, accent: t.accent, href: `${BASE}/${t.slug}/${p.slug}`, snippet, score: inTitle ? 0 : 1 });
      }
    }
    res.json(out.sort((a, b) => a.score - b.score).slice(0, 12));
  });

  // Status van alle containers; 15 s bewaard zodat meerdere tabbladen niet dubbel meten.
  app.get(`${BASE}/status`, auth, async (req, res) => {
    const now = Date.now();
    if (statusCache.data && now - statusCache.at < 15_000) return res.json({ at: statusCache.at, items: statusCache.data });
    if (!statusCache.running) {
      statusCache.running = checkAll(catalogue(store).pages)
        .then((data) => { statusCache = { at: Date.now(), data, running: null }; })
        .catch(() => { statusCache.running = null; });
    }
    await statusCache.running;
    res.json({ at: statusCache.at, items: statusCache.data || {} });
  });

  app.get(`${BASE}/instellingen`, auth, (req, res) => {
    render(res, 'settings', {
      tabs: store.listTabs(), tab: null, active: 'settings', settings: store.getSettings(),
      users: store.listUsers(), me: req.session.userId, error: null, saved: req.query.ok === '1',
    });
  });

  app.post(`${BASE}/instellingen`, auth, (req, res) => {
    const title = (req.body.site_title || '').trim().slice(0, 60);
    if (title) store.setSetting('site_title', title);
    res.redirect(`${BASE}/instellingen?ok=1`);
  });

  app.post(`${BASE}/instellingen/gebruikers`, auth, (req, res) => {
    const username = (req.body.username || '').trim();
    const password = req.body.password || '';
    const fail = (error) => res.status(400) && render(res, 'settings', {
      tabs: store.listTabs(), tab: null, active: 'settings', settings: store.getSettings(),
      users: store.listUsers(), me: req.session.userId, error, saved: false,
    });
    if (!username || !password) return fail('Gebruikersnaam en wachtwoord zijn verplicht.');
    if (password.length < 8) return fail('Kies een wachtwoord van minstens 8 tekens.');
    if (store.getUserByUsername(username)) return fail('Die gebruikersnaam bestaat al.');
    store.createUser(username, bcrypt.hashSync(password, 12));
    res.redirect(`${BASE}/instellingen?ok=1`);
  });

  app.post(`${BASE}/instellingen/gebruikers/:id/verwijder`, auth, (req, res) => {
    if (store.userCount() <= 1) return res.redirect(`${BASE}/instellingen`);
    store.deleteUser(req.params.id);
    if (Number(req.params.id) === req.session.userId) return req.session.destroy(() => res.redirect(`${BASE}/login`));
    res.redirect(`${BASE}/instellingen?ok=1`);
  });

  app.get(`${BASE}/:tabSlug`, auth, (req, res) => {
    const tab = store.getTabBySlug(req.params.tabSlug);
    if (!tab) return res.status(404).send('Tab niet gevonden');
    const pages = store.listPagesForTab(tab.id);
    if (pages.length) return res.redirect(`${BASE}/${tab.slug}/${pages[0].slug}`);
    render(res, 'page', { tabs: store.listTabs(), tab, list: [], page: null, active: tab.slug });
  });

  app.get(`${BASE}/:tabSlug/:pageSlug`, auth, (req, res) => {
    const tab = store.getTabBySlug(req.params.tabSlug);
    if (!tab) return res.status(404).send('Tab niet gevonden');
    const page = store.getPage(tab.id, req.params.pageSlug);
    if (!page) return res.status(404).send('Pagina niet gevonden');
    const split = splitFacts(page.content_md);
    const { body } = split;
    let facts = split.facts;
    const st = splitTitle(page.title);
    // Zonder Container-tabel: VMID en IP uit de titel en de tekst, zodat elke container dezelfde kop heeft.
    if (!facts.length && st.vmid) {
      const ip = ownIp(page.content_md, []);
      // Alleen een VMID staat al in de subregel; dan geen strook.
      facts = ip ? [{ label: 'VMID', value: st.vmid }, { label: 'IP', value: ip }] : [];
    }
    // Een Container-tabel zonder IP: het IP uit de tekst erbij, op de tweede plek.
    if (facts.length && !facts.some((f) => /^ip/i.test(f.label))) {
      const ip = ownIp(page.content_md, []);
      if (ip) facts = [facts[0], { label: 'IP', value: ip }, ...facts.slice(1)];
    }
    const html = withIds(renderMarkdown(body));
    const list = catalogue(store).pages.filter((p) => p.tab.id === tab.id);
    render(res, 'page', {
      tabs: store.listTabs(), tab, list, active: tab.slug,
      page: { ...page, ...st, facts, html, toc: headings(html), lastLog: lastLog(page.content_md) },
    });
  });
};

module.exports.splitFacts = splitFacts;
module.exports.splitTitle = splitTitle;
module.exports.withIds = withIds;
module.exports.catalogue = catalogue;
module.exports.checkAll = checkAll;
