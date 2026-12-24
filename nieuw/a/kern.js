// kern.js - gedeeld gereedschap: elementen maken, gegevens, iconen, meldingen, vensters.
export const B = '';
export const S = { paginas: [], stukken: [], stand: null, verloop: {}, bereik: {}, groepen: [], titel: 'Wiki' };
export function h(tag, p, ...kids) {
  const e = typeof tag === 'string' ? document.createElement(tag) : tag;
  for (const [k, v] of Object.entries(p || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'style' && typeof v === 'object') for (const [a, b] of Object.entries(v)) a.startsWith('--') ? e.style.setProperty(a, b) : (e.style[a] = b);
    else if (k === 'html') e.innerHTML = v; else if (k in e && k !== 'list' && k !== 'form' && typeof v !== 'string') e[k] = v; else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat(9).filter((k) => k != null && k !== false)); return e;
}
const NS = 'http://www.w3.org/2000/svg';
export function s(tag, p, ...kids) { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(p || {})) if (v != null && v !== false) k.startsWith('on') ? e.addEventListener(k.slice(2), v) : e.setAttribute(k, v); e.append(...kids.flat(9).filter((k) => k != null && k !== false)); return e; }
const I = {
  start: '<path d="M4 11 12 4l8 7v8a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19z"/><path d="M9.5 20.5V14h5v6.5"/>', proxmox: '<path d="m12 3 8.5 4.5L12 12 3.5 7.5z"/><path d="m3.5 12 8.5 4.5 8.5-4.5M3.5 16.5 12 21l8.5-4.5"/>', netwerk: '<circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="19" r="2.5"/><circle cx="19" cy="19" r="2.5"/><path d="M12 7.5V12M12 12H7a2 2 0 0 0-2 2v2.5M12 12h5a2 2 0 0 1 2 2v2.5"/>',
  apps: '<rect x="4" y="4" width="6.5" height="6.5" rx="2"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="2"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="2"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="2"/>', diagrammen: '<rect x="3" y="4" width="7" height="5.5" rx="1.5"/><rect x="14" y="14.5" width="7" height="5.5" rx="1.5"/><path d="M10 6.8h4a3 3 0 0 1 3 3v4.7"/><circle cx="6.5" cy="17" r="2.5"/>', checklists: '<path d="m4 6.5 1.5 1.5L8.5 5M4 16.5 5.5 18l3-3M12 7h8M12 17h8"/>', tesla: '<path d="M4 16.5v-3.2c0-1 .6-1.8 1.5-2.1L7 10.7l1.6-3.4A2.3 2.3 0 0 1 10.7 6h3.6c.8 0 1.5.4 2 1.1l2.2 3.6 1 .4c.9.4 1.5 1.2 1.5 2.2v3.2H19"/><circle cx="7.5" cy="16.7" r="1.9"/><circle cx="16.5" cy="16.7" r="1.9"/><path d="M9.5 16.7h5M7 10.7h11.3"/>',
  mens: '<circle cx="12" cy="8" r="3.800"/><path d="M5 20c.6-3.800 3.500-6 7-6s6.400 2.200 7 6"/>', zoek: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.3-4.3"/>', plus: '<path d="M12 5v14M5 12h14"/>', open: '<path d="M14 4h6v6M20 4l-9 9M18 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10"/>', schrijf: '<path d="m4 20 1-4L16.3 4.7a1.8 1.8 0 0 1 2.6 0l.4.4a1.8 1.8 0 0 1 0 2.6L8 19z"/>', ster: '<path d="m12 4 2.4 5 5.5.7-4 3.8 1 5.5-4.9-2.7L7.1 19l1-5.5-4-3.8 5.5-.7z"/>', weg: '<path d="M5 7h14M9.5 7V4.5h5V7M7 7l.8 12.5h8.4L17 7"/>', kopie: '<rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5.5 15A1.5 1.5 0 0 1 4 13.5v-8A1.5 1.5 0 0 1 5.5 4h8A1.5 1.5 0 0 1 15 5.5"/>',
  op: '<path d="m6 14 6-6 6 6"/>', neer: '<path d="m6 10 6 6 6-6"/>', sluit: '<path d="M6 6l12 12M18 6 6 18"/>', terug: '<path d="M14.5 5.5 8 12l6.5 6.5"/>', zon: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/>', maan: '<path d="M19.5 14.5A8 8 0 1 1 9.5 4.5a6.3 6.3 0 0 0 10 10z"/>', auto: '<circle cx="12" cy="12" r="8"/><path d="M12 4v16A8 8 0 0 0 12 4z" fill="currentColor"/>', uit: '<path d="M10 4.5H6A1.5 1.5 0 0 0 4.5 6v12A1.5 1.5 0 0 0 6 19.5h4M15 8l4 4-4 4M19 12H9.5"/>', terugzet: '<path d="M4.5 12a7.5 7.5 0 1 0 2.3-5.4"/><path d="M4.5 4.5v4h4"/>', min: '<path d="M5 12h14"/>', pas: '<path d="M4 9V5.5A1.5 1.5 0 0 1 5.5 4H9M15 4h3.5A1.5 1.5 0 0 1 20 5.5V9M20 15v3.5a1.5 1.5 0 0 1-1.5 1.5H15M9 20H5.5A1.5 1.5 0 0 1 4 18.5V15"/>', laad: '<path d="M12 4v11M7.5 11 12 15.5 16.5 11M5 19.5h14"/>', links: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>', tekst: '<path d="M7 4h7l4 4v12H7zM14 4v4h4M10 12h5M10 15.5h5"/>', server: '<rect x="4" y="4.5" width="16" height="6.5" rx="2"/><rect x="4" y="13" width="16" height="6.5" rx="2"/><path d="M7.5 7.8h.01M7.5 16.3h.01"/>', switch: '<rect x="3" y="8" width="18" height="8" rx="2"/><path d="M7 12h.01M10.5 12h.01M14 12h.01M17.5 12h.01"/>', wifi: '<path d="M4 10a12 12 0 0 1 16 0M7 13.4a7.5 7.5 0 0 1 10 0M10 16.7a3 3 0 0 1 4 0"/>', wereld: '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c2.5 2.3 3.5 5 3.5 8s-1 5.7-3.5 8c-2.5-2.3-3.5-5-3.5-8S9.5 6.3 12 4z"/>', film: '<rect x="4" y="6" width="16" height="12" rx="2.5"/><path d="m10.5 9.5 4 2.5-4 2.5z"/>', boek: '<path d="M5 5.5A1.5 1.5 0 0 1 6.5 4H19v13H6.5A1.5 1.5 0 0 0 5 18.5zM5 18.5A1.5 1.5 0 0 0 6.5 20H19"/>', scherm: '<rect x="4" y="5" width="16" height="11" rx="2"/><path d="M9 20h6M12 16v4"/>', bal: '<circle cx="12" cy="12" r="8"/><path d="M5.5 7.5c4 2 4 7 0 9M18.5 7.5c-4 2-4 7 0 9"/>', licht: '<path d="M9.5 18h5M10.5 21h3M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.2 1.1 2.2h5c0-1 .4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/>',
};
for (const k in I) I[k] = I[k].replace(/(\.\d+?)0+(?=\D)/g, '$1');
export const icoon = (n) => { const e = document.createElement('span'); e.innerHTML = `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${I[n] || I.tekst}</svg>`; return e.firstChild; };
const EIGEN = { lichtshow: 'licht' };
const PNG = new Set(['termix', 'snapotter']);
const SVG = new Set(['zipline', 'home-assistant', 'bambu-lab', 'mealie', 'cloudflare', 'adguard-home', 'tailscale', 'docker', 'claude-ai', 'ugreen', 'metube', 'crafty-controller', 'proxmox', 'unifi', 'zigbee2mqtt', 'emqx', 'teslamate', 'slskd', 'myspeed', 'portainer', 'hetzner', 'bookorbit', 'dashboard', 'nodecast', 'wiki']);
export const logo = (n, extra = '') => h('span', { class: 'logo ' + extra }, PNG.has(n) || SVG.has(n) ? h('img', { src: `${B}/a/logo/${n}.${PNG.has(n) ? 'png' : 'svg'}`, alt: '', loading: 'lazy' }) : icoon(EIGEN[n] || n || 'tekst'));
export const knop = (tekst, ico, onclick, cls = '', p = {}) => h('button', { type: 'button', class: 'knop ' + cls + (tekst ? '' : ' rond'), onclick, ...p }, ico && icoon(ico), tekst);

export async function api(pad, methode = 'GET', lijf) {
  const r = await fetch((pad.startsWith('/api/') ? '' : B + '/api/') + pad, { method: methode, headers: lijf ? { 'Content-Type': 'application/json' } : {}, body: lijf ? JSON.stringify(lijf) : undefined });
  const d = await r.json().catch(() => ({}));
  if (r.status === 401 && !pad.startsWith('login')) { location.reload(); throw new Error('Niet ingelogd'); }
  if (!r.ok) throw new Error(d.fout || d.error || 'Dat lukte niet. Probeer het opnieuw.');
  return d;
}
let mt;
export function meld(t, actie, doe) { document.getElementById('melding')?.remove(); const m = h('div', { id: 'melding', role: 'status' }, t, actie && h('button', { onclick: () => { m.remove(); doe(); } }, actie)); document.body.append(m); clearTimeout(mt); mt = setTimeout(() => m.remove(), actie ? 7000 : 3200); }
export function venster(titel, inhoud, breed) {
  const was = document.activeElement, dicht = () => { over.remove(); removeEventListener('keydown', toets); was?.focus?.(); }, toets = (e) => { if (e.key === 'Escape') dicht(); };
  const over = h('div', { class: 'over', onpointerdown: (e) => { if (e.target === over) dicht(); } }, h('div', { class: 'glas venster' + (breed ? ' breed' : ''), role: 'dialog', 'aria-label': titel || 'Venster', 'aria-modal': 'true' }, titel && h('header', {}, h('h2', {}, titel), knop('', 'sluit', dicht, 'klein', { 'aria-label': 'Sluiten' })), inhoud));
  document.body.append(over); addEventListener('keydown', toets); over.querySelector('input,textarea,select,button:not([aria-label=Sluiten])')?.focus(); return dicht;
}
export function vraag(titel, uitleg, ja, doe) { const d = venster(titel, h('div', { class: 'inh' }, h('p', { class: 'zacht' }, uitleg), h('div', { style: { display: 'flex', gap: '10px', justifyContent: 'flex-end' } }, knop('Annuleren', null, () => d()), knop(ja, null, () => { d(); doe(); }, 'fout')))); }

// ---------- getallen ----------
export const gb = (b, n = 1) => (b >= 1024 ** 4 ? (b / 1024 ** 4).toFixed(1) + ' TB' : b >= 1024 ** 3 ? (b / 1024 ** 3).toFixed(b >= 10 * 1024 ** 3 ? 0 : n) + ' GB' : Math.round(b / 1024 ** 2) + ' MB').replace('.', ',');
export const pct = (a, b = 1) => (b ? Math.round((a / b) * 100) : 0) + '%';
export const duur = (s) => { const d = Math.floor(s / 86400), u = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60); return d ? `${d} ${d === 1 ? 'dag' : 'dagen'}` : u ? `${u} uur` : `${m} min`; };
export const datum = (t) => new Date(String(t).replace(' ', 'T')).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long' });
export const geleden = (t) => { const m = Math.max(0, Math.round((Date.now() - new Date(String(t).replace(' ', 'T'))) / 6e4)); return m < 1 ? 'zojuist' : m < 60 ? `${m} min geleden` : m < 1440 ? `${Math.round(m / 60)} uur geleden` : datum(t); };
export const maat = (naam, a, b, tekst, k) => h('div', { class: 'maat' }, h('div', {}, h('span', { class: 'zacht' }, naam), h('b', {}, tekst)), h('div', { class: 'meter', role: 'img', 'aria-label': `${naam} ${pct(a, b)}` }, h('i', { style: { width: Math.min(100, (a / (b || 1)) * 100) + '%', '--k': k || ((a / b) > .9 ? 'var(--fout)' : null) } })));
export const feit = (rijen) => h('dl', { class: 'feit' }, rijen.filter((r) => r && r[1] != null && r[1] !== '').map(([a, b]) => [h('dt', {}, a), h('dd', {}, b)]));
export function ring(af, tot) { const r = 18, o = 2 * Math.PI * r; const e = s('svg', { class: 'ring', viewBox: '0 0 44 44', role: 'img', 'aria-label': `${af} van ${tot} klaar` }, s('circle', { class: 'baan', cx: 22, cy: 22, r }), af ? s('circle', { class: 'deel', cx: 22, cy: 22, r, 'stroke-dasharray': `${(af / tot) * o} ${o}`, transform: 'rotate(-90 22 22)' }) : null, s('text', { x: 22, y: 26.5 }, `${af}/${tot}`)); return e; }

// datums horen niet in een kop: apart teruggeven
export function kopNet(k) { let d = null, t = String(k || 'In het kort'); t = t.replace(/^(20\d\d-\d\d-\d\d)\s*[:—-]?\s*/, (_, x) => ((d = x), '')).replace(/\s*[\s,(—]+((?:bijgewerkt |sinds |toegevoegd |stand )?[^()]*?20\d\d(?:-\d\d-\d\d)?[^()]*)\)$/i, (m, x) => (/\(/.test(m) ? ((d ||= x.trim()), '') : m)).replace(/\s+(20\d\d-\d\d-\d\d)$/, (_, x) => ((d ||= x), '')).replace(/[,:—-]\s*$/, '').trim(); if (!t) { t = d || String(k); d = null; } return [t[0].toUpperCase() + t.slice(1), d && /^20\d\d-\d\d-\d\d$/.test(d) ? new Date(d).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' }) : d]; }

// ---------- groepen en gasten ----------
export const GK = { Media: '#8a5cf0', Huis: '#f08a24', Auto: '#e23d50', Netwerk: '#1f86f0', Beheer: '#1fa28a', Websites: '#d24a9a', Archief: '#7d889e', Proxmox: '#e57000', Overig: '#7d889e' };
export const eigen = (n) => S.namen?.[n.toLowerCase()] || {}; // eigen namen, groepen en logo's uit data/namen.json
export const thuis = () => (S.stand?.servers || []).find((v) => v.thuis) || S.stand?.servers?.[0];
export const serverNaam = (v) => v?.titel || v?.id || 'Server';
export const isServer = (ip) => !!ip && (S.stand?.servers || []).some((v) => v.ip === ip);
const LOS = { slskd: 'Media', snapotter: 'Media', zigbee2mqtt: 'Huis', emqx: 'Huis', teslamate: 'Auto', myspeed: 'Netwerk', hassio: 'Huis' };
const LOGOS = { slskd: 'slskd', zigbee2mqtt: 'zigbee2mqtt', emqx: 'emqx', teslamate: 'teslamate', myspeed: 'myspeed' };
export function paginaVan(g, server) { // een VMID kan hergebruikt zijn: alleen een pagina buiten het archief telt
  const l = S.paginas.filter((p) => p.groep !== 'Archief' && p.tab === 'proxmox');
  return l.find((p) => p.vmid === g.vmid);
}
export const groepVan = (g, server) => paginaVan(g, server)?.groep || eigen(g.naam).groep || LOS[g.naam.toLowerCase()] || 'Overig';
export const GI = { Media: 'film', Huis: 'start', Auto: 'tesla', Netwerk: 'netwerk', Beheer: 'server', Websites: 'wereld' };
export const logoVan = (g, server) => paginaVan(g, server)?.logo || eigen(g.naam).logo || LOGOS[g.naam.toLowerCase()] || GI[groepVan(g, server)] || 'server';
const MOOI = { hassio: 'Home Assistant', adguard: 'AdGuard', cloudflare: 'Cloudflare', wiki: 'Wiki', docker: 'Docker', dashboard: 'Dashboard', zipline: 'Zipline', termix: 'Termix', mealie: 'Mealie', teslamate: 'TeslaMate', bookorbit: 'BookOrbit', bambuddy: 'Bambuddy', myspeed: 'MySpeed', emqx: 'EMQX', zigbee2mqtt: 'Zigbee', snapotter: 'SnapOtter' };
export const mooi = (n) => eigen(n).naam || MOOI[n.toLowerCase()] || n;
export const alleGasten = () => (S.stand?.servers || []).flatMap((v) => v.gasten.map((g) => ({ ...g, server: v.id })));
export const gastVan = (p) => alleGasten().filter((g) => paginaVan(g, g.server)?.id === p.id).sort((a, b) => b.aan - a.aan)[0] || null;
export const online = (p) => { const g = alleGasten().filter((x) => paginaVan(x, x.server)?.id === p.id); if (g.length) return g.some((x) => x.aan); const b = S.bereik[p.id]; return b ? b.up : null; };
export const stip = (aan) => (aan == null ? null : h('span', { class: 'stip ' + (aan ? 'aan' : 'uit'), role: 'img', 'aria-label': aan ? 'aan' : 'uit' }));
