// server.js - Express app: auth, tab/pagina-navigatie, en de bewerk-API.
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const express = require('express');
const session = require('express-session');
const SQLiteStore = require('connect-sqlite3')(session);
const bcrypt = require('bcryptjs');
const { marked } = require('marked');
const sanitizeHtml = require('sanitize-html');

const store = require('./db');

const DATA_DIR = process.env.WIKI_DATA || path.join(__dirname, 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

// Sessiesecret één keer genereren en bewaren, zodat herstarten niemand uitlogt.
const SECRET_PATH = path.join(DATA_DIR, 'session-secret');
let sessionSecret;
if (fs.existsSync(SECRET_PATH)) {
  sessionSecret = fs.readFileSync(SECRET_PATH, 'utf8').trim();
} else {
  sessionSecret = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(SECRET_PATH, sessionSecret, { mode: 0o600 });
}

const app = express();
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const REMEMBER_MS = 30 * 24 * 60 * 60 * 1000; // 30 dagen

app.use(session({
  store: new SQLiteStore({ db: 'sessions.db', dir: DATA_DIR }),
  secret: sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax' }, // geen maxAge = sessiecookie tot browser sluit
}));

function requireAuth(req, res, next) {
  if (req.session.userId) return next();
  return res.status(401).json({ error: 'Niet ingelogd' });
}

// Vast lettertype, geen kiezer meer — simpel en overal hetzelfde.
const FIXED_FONT = "'Archivo', Arial, Helvetica, sans-serif";

const BACKGROUND_LABELS = {
  aurora: 'Aurora — blauw/paars/oranje',
  ember: 'Ember — warm oranje/rood',
  forest: 'Forest — groen/teal',
  amethyst: 'Amethyst — paars/magenta',
  midnight: 'Midnight — ingetogen blauwgrijs',
};

// Verandert bij elke herstart, zodat de browser style.css/app.js gegarandeerd
// opnieuw ophaalt na een update (voorkomt dat een oude cache een fix verbergt).
const ASSET_VERSION = Date.now();

// Site-instellingen (titel, lettertype) op elke pagina beschikbaar maken.
app.use((req, res, next) => {
  const settings = store.getSettings();
  res.locals.siteTitle = settings.site_title || 'Wiki';
  res.locals.fontFamily = FIXED_FONT;
  res.locals.background = BACKGROUND_LABELS[settings.background] ? settings.background : 'aurora';
  res.locals.assetVersion = ASSET_VERSION;
  next();
});

// Een ```mermaid-codeblok wordt niet als <code> getoond, maar als
// <pre class="mermaid"> — dat pakt mermaid.js in de browser vanzelf op en
// tekent er een diagram van (zie vendor/mermaid.min.js + tab.ejs).
const mdRenderer = new marked.Renderer();
const defaultCodeRenderer = mdRenderer.code.bind(mdRenderer);
mdRenderer.code = function (token) {
  const lang = (token && token.lang || '').trim().split(/\s+/)[0];
  if (lang === 'mermaid') {
    const escaped = (token.text || '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return `<pre class="mermaid">${escaped}</pre>`;
  }
  return defaultCodeRenderer(token);
};

function renderMarkdown(md) {
  let html = marked.parse(md || '', { renderer: mdRenderer });
  // Elke checkbox (GFM-tasklist) krijgt een volgnummer, zodat de browser
  // precies kan zeggen welk vinkje is omgezet zonder de hele pagina te posten.
  let idx = 0;
  html = html.replace(/<input /g, () => `<input data-idx="${idx++}" `);
  return sanitizeHtml(html, {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat(['img', 'h1', 'h2', 'input']),
    allowedAttributes: {
      ...sanitizeHtml.defaults.allowedAttributes,
      img: ['src', 'alt', 'title'],
      a: ['href', 'name', 'target', 'rel'],
      input: ['type', 'checked', 'data-idx'],
      pre: ['class'],
    },
    selfClosing: sanitizeHtml.defaults.selfClosing.concat(['input']),
  });
}

// Vindt de n-de "- [ ]"/"- [x]" in de ruwe markdown (in leesvolgorde, net
// als marked ze rendert) en zet die om.
function toggleCheckbox(contentMd, index, checked) {
  const lines = contentMd.split('\n');
  const re = /^(\s*[-*+]\s+)\[[ xX]\](.*)$/;
  let count = 0;
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(re);
    if (!m) continue;
    if (count === index) {
      lines[i] = `${m[1]}[${checked ? 'x' : ' '}]${m[2]}`;
      return lines.join('\n');
    }
    count += 1;
  }
  return null;
}

// De schermen (inloggen, overzicht, pagina's, instellingen) staan in voorbeeld.js.
// Oude adressen (/tab/..., /settings, /voorbeeld/...) sturen daar door naar de nieuwe.

// --- Pagina-API (bewerken vanuit de browser) ---

app.post('/api/pages', requireAuth, (req, res) => {
  const { tabSlug, title } = req.body;
  const tab = store.getTabBySlug(tabSlug);
  if (!tab) return res.status(404).json({ error: 'Tab niet gevonden' });
  if (!title || !title.trim()) return res.status(400).json({ error: 'Titel is verplicht' });
  const page = store.createPage(tab.id, title.trim());
  res.json({ tabSlug: tab.slug, pageSlug: page.slug });
});

app.put('/api/pages/:id', requireAuth, (req, res) => {
  const page = store.getPageById(req.params.id);
  if (!page) return res.status(404).json({ error: 'Pagina niet gevonden' });
  const updated = store.updatePage(page.id, { title: req.body.title, content_md: req.body.content_md });
  res.json({ ok: true, renderedHtml: renderMarkdown(updated.content_md) });
});

app.post('/api/pages/:id/checkbox', requireAuth, (req, res) => {
  const page = store.getPageById(req.params.id);
  if (!page) return res.status(404).json({ error: 'Pagina niet gevonden' });
  const { index, checked } = req.body;
  const newContent = toggleCheckbox(page.content_md, index, !!checked);
  if (newContent === null) return res.status(400).json({ error: 'Checkbox niet gevonden' });
  store.updatePage(page.id, { content_md: newContent });
  res.json({ ok: true });
});

app.delete('/api/pages/:id', requireAuth, (req, res) => {
  const page = store.getPageById(req.params.id);
  if (!page) return res.status(404).json({ error: 'Pagina niet gevonden' });
  const tab = store.listTabs().find((t) => t.id === page.tab_id);
  store.deletePage(page.id);
  res.json({ ok: true, tabSlug: tab.slug });
});

// De wiki (nieuwe weergave sinds 2026-12-23). Start die niet, dan neemt voorbeeld.js hieronder het over.
try { require('./nieuw')(app, { store, renderMarkdown, wiki: require('./voorbeeld') }); } catch (e) { console.error('nieuw:', e.message); }

// Vorige weergave: alleen nog /instellingen, en vangnet.
require('./voorbeeld')(app, { store, renderMarkdown });

const PORT = process.env.PORT || 3400;
app.listen(PORT, () => console.log(`Wiki draait op poort ${PORT}`));
