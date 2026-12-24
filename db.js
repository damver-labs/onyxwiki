// db.js - SQLite laag: schema, seed, en kleine query-helpers.
const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');

const DATA_DIR = process.env.WIKI_DATA || path.join(__dirname, 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new Database(path.join(DATA_DIR, 'wiki.db'));
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS tabs (
    id INTEGER PRIMARY KEY,
    slug TEXT UNIQUE NOT NULL,
    label TEXT NOT NULL,
    accent TEXT NOT NULL,
    sort_order INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS pages (
    id INTEGER PRIMARY KEY,
    tab_id INTEGER NOT NULL REFERENCES tabs(id) ON DELETE CASCADE,
    slug TEXT NOT NULL,
    title TEXT NOT NULL,
    content_md TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL,
    UNIQUE(tab_id, slug)
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
`);

// Standaardinstellingen, alleen bij de allereerste start.
const settingSeed = { site_title: 'OnyxWiki', font: 'inter', background: 'aurora' };
const insertSetting = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
for (const [k, v] of Object.entries(settingSeed)) insertSetting.run(k, v);

// Seed de drie vaste tabs, eenmalig.
const tabSeed = [
  { slug: 'proxmox', label: 'Proxmox', accent: '#f0883e', sort_order: 1 },
  { slug: 'netwerk', label: 'Netwerk', accent: '#38bdf8', sort_order: 2 },
  { slug: 'tesla', label: 'Tesla', accent: '#e31937', sort_order: 3 },
];
const insertTab = db.prepare(
  'INSERT OR IGNORE INTO tabs (slug, label, accent, sort_order) VALUES (@slug, @label, @accent, @sort_order)'
);
for (const t of tabSeed) insertTab.run(t);

// Seed het root-account. Wachtwoord komt uit env WIKI_SEED_PASSWORD (alleen bij eerste start).
const userCount = db.prepare('SELECT COUNT(*) AS n FROM users').get().n;
if (userCount === 0) {
  const seedPassword = process.env.WIKI_SEED_PASSWORD || require('crypto').randomBytes(9).toString('base64url');
  const hash = bcrypt.hashSync(seedPassword, 12);
  db.prepare('INSERT INTO users (username, password_hash) VALUES (?, ?)').run('root', hash);
  console.log(`Account aangemaakt. Naam: root${process.env.WIKI_SEED_PASSWORD ? '' : `, wachtwoord: ${seedPassword} (verander dit bij Instellingen)`}`);
}

function slugify(str) {
  return String(str)
    .toLowerCase()
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'pagina';
}

module.exports = {
  db,
  slugify,

  getUserByUsername(username) {
    return db.prepare('SELECT * FROM users WHERE username = ?').get(username);
  },

  listUsers() {
    return db.prepare('SELECT id, username FROM users ORDER BY username COLLATE NOCASE').all();
  },

  createUser(username, passwordHash) {
    return db.prepare('INSERT INTO users (username, password_hash) VALUES (?, ?)').run(username, passwordHash);
  },

  deleteUser(id) {
    db.prepare('DELETE FROM users WHERE id = ?').run(id);
  },

  userCount() {
    return db.prepare('SELECT COUNT(*) AS n FROM users').get().n;
  },

  getSettings() {
    const rows = db.prepare('SELECT key, value FROM settings').all();
    const out = {};
    for (const r of rows) out[r.key] = r.value;
    return out;
  },

  setSetting(key, value) {
    db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
      .run(key, value);
  },

  listTabs() {
    return db.prepare('SELECT * FROM tabs ORDER BY sort_order').all();
  },

  getTabBySlug(slug) {
    return db.prepare('SELECT * FROM tabs WHERE slug = ?').get(slug);
  },

  listPagesForTab(tabId) {
    return db.prepare('SELECT * FROM pages WHERE tab_id = ? ORDER BY sort_order, title COLLATE NOCASE').all(tabId);
  },

  getPage(tabId, pageSlug) {
    return db.prepare('SELECT * FROM pages WHERE tab_id = ? AND slug = ?').get(tabId, pageSlug);
  },

  getPageById(id) {
    return db.prepare('SELECT * FROM pages WHERE id = ?').get(id);
  },

  createPage(tabId, title, contentMd = '') {
    let slug = slugify(title);
    let n = 1;
    while (db.prepare('SELECT 1 FROM pages WHERE tab_id = ? AND slug = ?').get(tabId, slug)) {
      n += 1;
      slug = `${slugify(title)}-${n}`;
    }
    const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM pages WHERE tab_id = ?').get(tabId).m;
    const info = db.prepare(
      'INSERT INTO pages (tab_id, slug, title, content_md, sort_order, updated_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(tabId, slug, title, contentMd, maxOrder + 1, new Date().toISOString());
    return this.getPageById(info.lastInsertRowid);
  },

  updatePage(id, { title, content_md }) {
    const page = this.getPageById(id);
    if (!page) return null;
    const newTitle = title !== undefined ? title : page.title;
    db.prepare('UPDATE pages SET title = ?, content_md = ?, updated_at = ? WHERE id = ?')
      .run(newTitle, content_md !== undefined ? content_md : page.content_md, new Date().toISOString(), id);
    return this.getPageById(id);
  },

  deletePage(id) {
    db.prepare('DELETE FROM pages WHERE id = ?').run(id);
  },
};
