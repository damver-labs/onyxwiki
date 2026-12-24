// app.js - schermen en navigatie van de nieuwe wiki.
import { serverNaam, S, B, h, api, icoon, logo, knop, kopNet, meld, venster, vraag, gb, pct, geleden, maat, ring, GK, alleGasten, gastVan, paginaVan, mooi, online, stip } from './kern.js';
import { proxmox, netwerk, keuze, versheid } from './infra.js';
import { mini, bewerker, begin, voorbeeldSchema, voorbeeldNetwerk, voorbeeldSystemen } from './diagram.js';

const TABS = [['', 'Start', 'start'], ['proxmox', 'Proxmox', 'proxmox'], ['netwerk', 'Netwerk', 'netwerk'], ['apps', 'Apps', 'apps'], ['diagrammen', 'Diagrammen', 'diagrammen'], ['checklists', 'Checklists', 'checklists'], ['tesla', 'Tesla', 'tesla']];
const app = document.getElementById('app');
const MERK = '<svg viewBox="0 0 34 34" aria-hidden="true"><defs><linearGradient id="mk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6fb0ff"/><stop offset="1" stop-color="#0a56d0"/></linearGradient></defs><rect x="1" y="1" width="32" height="32" rx="10" fill="url(#mk)"/><path d="M1.6 11A10 10 0 0 1 11 1.6h12A10 10 0 0 1 32.4 11" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.2"/><path d="m17 7.5 8.5 4.4L17 16.3l-8.5-4.4z" fill="#fff"/><path d="m8.5 16.7 8.5 4.4 8.5-4.4M8.5 21.4l8.5 4.4 8.5-4.4" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" stroke-opacity=".85"/></svg>';
const merk = () => h('span', { class: 'merk', html: MERK });
let actief = null;   // wat er nu open staat en toetsen wil horen

// ---------- navigatie ----------
const pad = () => decodeURIComponent(location.pathname.slice(B.length)).split('/').filter(Boolean);
function ga(naar, blijf) { if (naar != null) { if (naar !== '/' + pad().join('/')) history.pushState(null, '', B + (naar === '/' ? '/' : naar)); } const y = scrollY; teken(); scrollTo(0, blijf || naar == null ? y : 0); }
addEventListener('popstate', () => teken());
document.addEventListener('click', (e) => { const a = e.target.closest('a[data-in]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); ga(a.getAttribute('href').slice(B.length) || '/'); });
const tabVan = (p) => (p.tab === 'tesla' ? 'tesla' : p.tab === 'netwerk' ? 'netwerk' : p.groep === 'Proxmox' ? 'proxmox' : 'apps');

function teken() {
  const d = pad(); actief = null; let nu = d[0] || '', inhoud, naam = TABS.find((t) => t[0] === nu)?.[1];
  if (nu === 'p') { const p = S.paginas.find((x) => x.id === Number(d[1])); if (!p) { inhoud = nietGevonden(); } else { nu = tabVan(p); naam = p.naam; inhoud = pagina(p, d.slice(2).join('/')); } }
  else if (nu === '') inhoud = start(); else if (nu === 'proxmox') inhoud = proxmox(d.slice(1), ga); else if (nu === 'netwerk') inhoud = netwerk(d.slice(1), ga); else if (nu === 'apps') inhoud = apps(d[1]); else if (nu === 'diagrammen') inhoud = diagrammen(d[1]); else if (nu === 'checklists') inhoud = checklists(d.slice(1)); else if (nu === 'tesla') inhoud = tesla(); else if (nu === 'instellingen') { naam = 'Instellingen'; inhoud = instellingen(); } else inhoud = nietGevonden();
  document.title = (naam ? naam + ' · ' : '') + S.titel;
  const w = document.documentElement.dataset.w;
  app.replaceChildren(h('header', { id: 'balk' }, h('a', { class: 'merk', href: B + '/', 'data-in': '', 'aria-label': S.titel + ', naar start' }, merk().firstChild, h('span', { class: 'zoekw' }, S.titel)),
    h('nav', { class: 'glas', 'aria-label': 'Hoofdmenu' }, TABS.map(([id, t, i]) => h('a', { class: 'kies', href: `${B}/${id}`, 'data-in': '', 'aria-current': id === nu ? 'page' : null }, icoon(i), h('span', {}, t)))),
    h('div', { class: 'rechts' }, h('button', { type: 'button', class: 'knop', onclick: zoeken, 'aria-label': 'Zoeken' }, icoon('zoek'), h('span', { class: 'zoekw' }, 'Zoeken'), h('kbd', {}, /Mac|iP/.test(navigator.platform) ? '⌘K' : 'Ctrl K')), knop('', w === 'licht' ? 'zon' : w === 'donker' ? 'maan' : 'auto', weergave, '', { 'aria-label': 'Weergave: ' + (w || 'volgt je apparaat') }), knop('', 'mens', account, '', { 'aria-label': 'Account' }))), h('main', {}, inhoud));
  app.querySelectorAll('.keuze').forEach((k) => { const a = k.querySelector('.aan'); if (a && k.scrollWidth > k.clientWidth) k.scrollLeft = a.offsetLeft - k.offsetLeft - k.clientWidth / 2 + a.offsetWidth / 2; });
}
const nietGevonden = () => h('div', { class: 'glas leeg' }, h('h2', {}, 'Dit bestaat hier niet (meer)'), h('a', { class: 'knop hoofd', href: B + '/', 'data-in': '' }, 'Naar start'));
function weergave() { const r = document.documentElement, w = { undefined: 'licht', licht: 'donker', donker: undefined }[r.dataset.w]; if (w) r.dataset.w = w; else delete r.dataset.w; try { w ? localStorage.setItem('wiki.weergave', w) : localStorage.removeItem('wiki.weergave'); } catch {} teken(); meld(w ? `Altijd ${w}` : 'Weergave volgt je apparaat'); }

const uitloggen = async () => { await fetch('/logout', { method: 'POST' }).catch(() => {}); location.href = '/'; };
function account() {
  const d = venster('Account', h('div', { class: 'inh' }, knop('Instellingen', 'mens', () => { d(); ga('/instellingen'); }), knop('Uitloggen', 'uit', uitloggen)));
}

// ---------- instellingen ----------
function instellingen() {
  const vak = h('div', { class: 'bento' }, h('div', { class: 'glas leeg b12' }, 'Laden…'));
  const toon = (d) => {
    const t = h('input', { type: 'text', value: d.titel, maxlength: 60, required: true });
    const bewaar = async (e) => { e.preventDefault(); try { const n = await api('beheer/titel', 'PUT', { titel: t.value }); S.titel = n.titel; ga(null); meld('Bewaard'); } catch (x) { meld(x.message); } };
    vak.replaceChildren(
      h('section', { class: 'glas vak b8' }, h('header', {}, h('h2', {}, 'Gebruikers'), knop('Toevoegen', 'plus', () => nieuweGebruiker(toon), 'hoofd klein')), d.gebruikers.map((u) => h('div', { class: 'rij' }, logo('mens', 'klein'), h('div', {}, h('b', {}, u.naam), u.ik && h('small', {}, 'Dit ben jij')), !u.ik && knop('', 'weg', () => vraag(`"${u.naam}" verwijderen?`, 'Deze persoon kan daarna niet meer inloggen op de wiki.', 'Verwijderen', async () => { try { toon(await api('beheer/gebruikers/' + u.id, 'DELETE')); meld('Verwijderd'); } catch (x) { meld(x.message); } }), 'fout klein', { 'aria-label': `${u.naam} verwijderen` })))),
      h('section', { class: 'glas vak' }, h('header', {}, h('h2', {}, 'Naam van de wiki')), h('form', { style: { display: 'grid', gap: '14px' }, onsubmit: bewaar }, h('label', { class: 'veld' }, 'Staat linksboven en op het inlogscherm', t), h('button', { class: 'knop hoofd', style: { justifySelf: 'end' } }, 'Bewaren'))));
  };
  api('beheer').then(toon).catch((e) => vak.replaceChildren(h('div', { class: 'glas leeg b12' }, e.message, knop('Opnieuw proberen', null, () => ga(null), 'hoofd'))));
  return [h('div', { class: 'kop' }, h('h1', {}, 'Instellingen'), knop('Uitloggen', 'uit', uitloggen)), vak];
}
function nieuweGebruiker(klaar) {
  const n = h('input', { type: 'text', maxlength: 60, required: true, autocomplete: 'off' }), w = h('input', { type: 'password', minlength: 8, required: true, autocomplete: 'new-password' });
  const d = venster('Nieuwe gebruiker', h('form', { class: 'inh', onsubmit: async (e) => { e.preventDefault(); try { const r = await api('beheer/gebruikers', 'POST', { naam: n.value, wachtwoord: w.value }); d(); klaar(r); meld('Toegevoegd'); } catch (x) { meld(x.message); } } }, h('label', { class: 'veld' }, 'Gebruikersnaam', n), h('label', { class: 'veld' }, 'Wachtwoord, minstens 8 tekens', w), h('div', { style: { display: 'flex', justifyContent: 'flex-end' } }, h('button', { class: 'knop hoofd' }, 'Toevoegen'))));
}

// ---------- start ----------
const lijstjes = () => [...S.stukken.filter((x) => x.soort === 'lijst').map((x) => { const p = x.data.punten.filter((q) => !q.kop); return { naam: x.naam, af: p.filter((q) => q.af).length, tot: p.length, href: `/checklists/${x.id}`, id: x.id }; }), ...S.paginas.filter((p) => p.vink).map((p) => ({ naam: p.naam === 'Overzicht' ? (p.tab === 'tesla' ? 'Tesla: must have' : p.titel) : p.naam, af: p.vink[0], tot: p.vink[1], href: `/checklists/p${p.id}`, pagina: p }))];
const appKnop = (p) => h('a', { class: 'app', href: p.url || `${B}/p/${p.id}`, ...(p.url ? { target: '_blank', rel: 'noreferrer' } : { 'data-in': '' }) }, logo(p.logo), p.naam);
function start() {
  const g = alleGasten(), uit = g.filter((x) => !x.aan), aan = g.filter((x) => x.aan).length, net = S.stand?.net;
  const st = S.paginas.filter((p) => p.ster), snel = st.length ? st : S.paginas.filter((p) => p.url && p.groep !== 'Archief').slice(0, 12);
  const recent = [...S.paginas].sort((a, b) => (String(a.bij).replace(' ', 'T') < String(b.bij).replace(' ', 'T') ? 1 : -1)).slice(0, 6), ls = lijstjes().filter((l) => l.tot).slice(0, 5), dg = S.stukken.filter((x) => x.soort !== 'lijst').slice(-2).reverse();
  const vakje = (titel, meer, cls, ...k) => h('section', { class: 'glas vak ' + cls }, h('header', {}, h('h2', {}, titel), meer && h('a', { class: 'knop klein', href: B + meer, 'data-in': '' }, 'Alles')), k);
  return [h('div', { class: 'kop' }, h('h1', {}, !S.stand ? 'Welkom terug' : uit.length ? `${uit.map((x) => mooi(x.naam)).join(' en ')} ${uit.length > 1 ? 'staan' : 'staat'} uit` : 'Alles draait'), versheid()),
    h('div', { class: 'bento' },
      vakje('Servers', '/proxmox', 'b8', h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '14px' } }, (S.stand?.servers || []).map((v) => h('a', { class: 'tegel', style: { padding: '18px', display: 'grid', gap: '16px' }, href: `${B}/proxmox/${v.id}/plattegrond`, 'data-in': '' }, h('div', { class: 'rij', style: { padding: 0, minHeight: 0 } }, logo(v.logo || 'proxmox'), h('div', {}, h('b', { style: { fontSize: '17px' } }, serverNaam(v)), h('small', {}, `${v.gasten.filter((x) => x.aan).length} van ${v.gasten.length} aan`)), v.oud && h('span', { class: 'eind', style: { color: 'var(--let)' } }, 'geen verbinding')), maat('Processor', v.cpu, 1, pct(v.cpu)), maat('Geheugen', v.mem, v.maxmem, `${gb(v.mem)} van ${gb(v.maxmem)}`), v.opslag.filter((o) => o.soort === 'lvmthin').map((o) => maat('Opslag', o.vol, o.totaal, `${gb(o.vol)} van ${gb(o.totaal)}`)))), !S.stand && h('p', { class: 'zacht' }, 'Nog geen live gegevens.'))),
      vakje('Netwerk', '/netwerk', '', net ? h('div', { style: { display: 'grid', gap: '4px' } }, h('div', { class: 'groot', style: { marginBottom: '10px' } }, net.klanten.length, h('small', {}, 'apparaten verbonden')), net.apparaten.map((a) => h('div', { class: 'rij', style: { minHeight: '38px', padding: '2px 0' } }, icoon(a.soort === 'wifi' ? 'wifi' : a.soort === 'gateway' ? 'wereld' : 'switch'), h('div', {}, h('b', {}, a.naam.replace(/ \(8 Ports\)/, ''))), stip(a.aan)))) : h('p', { class: 'zacht' }, 'Nog geen live gegevens.')),
      vakje(st.length ? 'Favorieten' : 'Snel openen', '/apps', 'b8', h('div', { class: 'apps' }, snel.map(appKnop)), !st.length && h('p', { class: 'stil', style: { marginTop: '12px' } }, 'Zet een app bij je favorieten met de ster op zijn pagina.')),
      vakje('Checklists', '/checklists', '', ls.length ? ls.map((l) => h('a', { class: 'rij', href: B + l.href, 'data-in': '' }, ring(l.af, l.tot), h('div', {}, h('b', {}, l.naam), h('small', {}, l.af === l.tot ? 'Klaar' : `Nog ${l.tot - l.af} te doen`)))) : h('p', { class: 'zacht' }, 'Je hebt nog geen checklists.')),
      vakje('Laatst gewijzigd', null, dg.length ? '' : 'b12', recent.map((p) => h('a', { class: 'rij', href: `${B}/p/${p.id}`, 'data-in': '' }, logo(p.logo || (p.tab === 'tesla' ? 'tesla' : p.tab === 'netwerk' ? 'netwerk' : 'tekst'), 'klein'), h('div', {}, h('b', {}, p.naam === 'Overzicht' ? 'Tesla: overzicht' : p.naam)), h('span', { class: 'eind' }, geleden(p.bij))))),
      dg.length > 0 && vakje('Diagrammen', '/diagrammen', 'b8', h('div', { class: 'voorbeelden' }, dg.map((x) => dKaart(x, 'tegel')))))];
}

// ---------- apps ----------
let filter = 'Alles';
// Heeft een app een adres van buitenaf, dan opent de kaart die site; het knopje rechts gaat naar de wikipagina.
const siteVan = (p) => { try { const u = new URL(p.url); return u.protocol === 'https:' && !/^[\d.]+$/.test(u.hostname) ? u.hostname : ''; } catch { return ''; } };
const appKaart = (p) => {
  const g = gastVan(p), site = p.groep !== 'Archief' && siteVan(p), ip = h('small', { class: 'cijfer' }, g?.ip || p.ip || `${p.koppen.length} onderdelen`), st = p.groep === 'Archief' ? null : stip(online(p));
  if (!site) return h('a', { class: 'glas kaart', href: `${B}/p/${p.id}`, 'data-in': '' }, logo(p.logo), h('div', { style: { minWidth: 0 } }, h('b', { style: { display: 'block' } }, p.naam), ip), st);
  return h('div', { class: 'glas kaart site' }, logo(p.logo), h('div', { style: { minWidth: 0 } }, h('a', { class: 'heel', href: p.url, target: '_blank', rel: 'noreferrer' }, h('b', { style: { display: 'block' } }, p.naam), h('small', { class: 'adres' }, site)), ip),
    h('div', { class: 'einde' }, st, h('a', { class: 'knop rond klein', href: `${B}/p/${p.id}`, 'data-in': '', 'aria-label': `${p.naam} in de wiki`, title: 'In de wiki' }, icoon('tekst'))));
};
function apps() {
  const l = S.paginas.filter((p) => p.tab === 'proxmox' && p.groep !== 'Proxmox'), groepen = S.groepen.filter((g) => l.some((p) => p.groep === g)), kaal = alleGasten().filter((x) => x.aan && !paginaVan(x, x.server));
  return [h('div', { class: 'kop' }, h('h1', {}, 'Apps'), h('div', { class: 'naast' }, keuze(['Alles', ...groepen].map((g) => [g, g]), filter, (g) => { filter = g; ga(null); }, 'Groep'), knop('Nieuwe app', 'plus', () => nieuwePagina('proxmox'), 'hoofd'))),
    groepen.filter((g) => filter === 'Alles' ? g !== 'Archief' : g === filter).map((g) => h('section', { class: 'groep' }, h('h2', { style: { display: 'flex', alignItems: 'center', gap: '9px' } }, h('span', { class: 'stip', style: { background: GK[g] || GK.Overig, width: '12px', height: '12px', borderRadius: '4px' } }), g), h('div', { class: 'raster' }, l.filter((p) => p.groep === g).map(appKaart)))),
    filter === 'Alles' && kaal.length > 0 && h('section', { class: 'groep' }, h('h2', {}, 'Draait, maar staat nog niet in de wiki'), h('div', { class: 'raster' }, kaal.map((x) => h('button', { type: 'button', class: 'glas kaart', onclick: () => nieuwePagina('proxmox', `${mooi(x.naam)} (VMID ${x.vmid})`) }, logo('plus'), h('div', {}, h('b', { style: { display: 'block' } }, mooi(x.naam)), h('small', {}, `${x.vmid}, ${x.ip || 'geen adres'}`))))))];
}
function nieuwePagina(tab, naam = '') {
  const i = h('input', { type: 'text', value: naam, maxlength: 100, placeholder: tab === 'proxmox' ? 'Bijvoorbeeld Immich (VMID 128)' : 'Naam' });
  const d = venster(tab === 'proxmox' ? 'Nieuwe app' : 'Nieuw onderwerp', h('form', { class: 'inh', onsubmit: async (e) => { e.preventDefault(); if (!i.value.trim()) return i.focus(); try { const r = await api('/api/pages', 'POST', { tabSlug: tab, title: i.value.trim() }); await laad(); d(); const p = S.paginas.find((x) => x.slug === r.pageSlug && x.tab === r.tabSlug); ga('/p/' + p.id); schrijf(p.id); } catch (x) { meld(x.message); } } }, h('label', { class: 'veld' }, 'Naam', i), tab === 'proxmox' && h('p', { class: 'stil' }, 'Zet het VMID erbij, dan koppelt de wiki de live gegevens vanzelf.'), h('div', { style: { display: 'flex', justifyContent: 'flex-end' } }, h('button', { class: 'knop hoofd' }, 'Aanmaken'))));
}

// ---------- een app of onderwerp ----------
const kop2url = (k) => (k || 'intro').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'deel';
const cache = {};
function pagina(p, deel) {
  const vak = h('div', { style: { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '20px' } }, h('div', { class: 'glas leeg' }, 'Laden…')), g = gastVan(p), arch = p.groep === 'Archief';
  const toon = (d) => {
    const i = Math.max(0, d.delen.findIndex((x) => kop2url(x.kop) === deel)), nu = d.delen[i], koppen = d.delen.map((x) => kopNet(x.kop));
    const feiten = d.facts.filter((f) => !(g && /^(ip|vmid|status)/i.test(f.label)));
    const hoofd = h('section', { class: 'glas hoofd-app' }, logo(p.logo || (p.tab === 'tesla' ? 'tesla' : p.tab === 'netwerk' ? 'netwerk' : 'tekst'), 'groot'), h('div', {}, h('h1', {}, p.naam === 'Overzicht' ? p.tab[0].toUpperCase() + p.tab.slice(1) : p.naam), h('div', { class: 'sub' }, arch ? 'Draait niet meer, bewaard als naslag' : [stip(online(p)), g ? [g.ip, `${serverNaam(S.stand.servers.find((v) => v.id === g.server))}, nummer ${g.vmid}`].filter(Boolean).join(' · ') : p.ip || 'Bijgewerkt ' + geleden(p.bij)])),
      h('div', { class: 'knoppen' }, p.url && !arch && h('a', { class: 'knop hoofd', href: p.url, target: '_blank', rel: 'noreferrer' }, icoon('open'), 'Openen'), knop('Bewerken', 'schrijf', () => schrijf(p.id, nu?.kop)), knop('', 'ster', async () => { Object.assign(p, await api('meta/' + p.id, 'PUT', { ster: !p.ster })); ga(null, true); meld(p.ster ? 'Staat bij je favorieten' : 'Uit je favorieten gehaald'); }, '', { 'aria-label': p.ster ? 'Uit favorieten halen' : 'Bij favorieten zetten', 'aria-pressed': p.ster, style: p.ster ? { color: '#e8a200' } : null }), knop('', 'links', () => instellen(p), '', { 'aria-label': 'Groep en adres instellen' })),
      g?.aan && !arch && h('div', { class: 'feiten' }, [['Geheugen', g.mem, g.maxmem, `${gb(g.mem)} van ${gb(g.maxmem)}`], ['Processor', g.cpu, 1, pct(g.cpu)], g.schijf && ['Schijf', g.schijf, g.maxschijf, `${gb(g.schijf)} van ${gb(g.maxschijf)}`]].filter(Boolean).map((m) => h('div', { class: 'kuil' }, maat(...m)))),
      feiten.length > 0 && h('div', { class: 'feiten' }, feiten.map((f) => h('div', { class: 'kuil' }, h('span', {}, f.label || 'Info'), h('b', {}, f.value.replace(/\*\*/g, ''))))));
    const tekst = h('div', { class: 'in', html: nu ? nu.html : '' }); netjes(tekst, p, d);
    vak.replaceChildren(hoofd, d.delen.length ? h('div', { class: d.delen.length > 1 ? 'detail' : '' }, d.delen.length > 1 && h('nav', { class: 'glas delen', 'aria-label': 'Onderdelen' }, koppen.map((k, j) => h('a', { class: 'rij' + (j === i ? ' aan' : ''), href: `${B}/p/${p.id}/${kop2url(d.delen[j].kop)}`, 'data-in': '', 'aria-current': j === i ? 'true' : null }, k[0]))), h('article', { class: 'glas tekst' }, h('h2', {}, koppen[i][0], koppen[i][1] && h('small', {}, koppen[i][1])), tekst)) : h('div', { class: 'glas leeg' }, h('p', {}, 'Hier staat nog niets.'), knop('Schrijven', 'schrijf', () => schrijf(p.id), 'hoofd')));
    requestAnimationFrame(() => { const a = vak.querySelector('.delen .aan'), n = a?.parentElement; if (n) { n.scrollLeft = a.offsetLeft - n.clientWidth / 2 + a.offsetWidth / 2; n.scrollTop = a.offsetTop - n.clientHeight / 2; } });
  };
  if (cache[p.id]) toon(cache[p.id]);
  api('pagina/' + p.id).then((d) => { const zelfde = cache[p.id] && JSON.stringify(cache[p.id]) === JSON.stringify(d); cache[p.id] = d; if (!zelfde && vak.isConnected !== false) toon(d); }).catch((e) => vak.replaceChildren(h('div', { class: 'glas leeg' }, e.message, knop('Opnieuw proberen', null, () => ga(null), 'hoofd'))));
  return vak;
}
function netjes(el, p, d) {
  el.querySelectorAll('table').forEach((t) => { const w = h('div', { class: 'tabel', tabindex: 0 }); t.replaceWith(w); w.append(t); });
  el.querySelectorAll('pre:not(.mermaid)').forEach((x) => x.append(knop('', 'kopie', () => { navigator.clipboard?.writeText(x.querySelector('code')?.textContent || x.textContent); meld('Gekopieerd'); }, 'klein kopie', { 'aria-label': 'Kopiëren' })));
  el.querySelectorAll('a[href]').forEach((a) => { const m = /^(?:\/voorbeeld)?\/(proxmox|netwerk|tesla)\/([^/#?]+)$/.exec(a.getAttribute('href')); const q = m && S.paginas.find((x) => x.tab === m[1] && x.slug === m[2]); if (q) { a.href = `${B}/p/${q.id}`; a.dataset.in = ''; a.removeAttribute('target'); } else if (/^https?:/.test(a.getAttribute('href'))) { a.target = '_blank'; a.rel = 'noreferrer'; } });
  el.querySelectorAll('input[type=checkbox]').forEach((c) => { c.disabled = false; c.setAttribute('aria-label', c.closest('li')?.textContent.trim().slice(0, 80) || 'Punt'); c.addEventListener('change', () => vink(p, Number(c.dataset.idx), c)); });
  const m = el.querySelectorAll('pre.mermaid'); if (m.length) { const donker = getComputedStyle(document.documentElement).colorScheme === 'dark'; const teken2 = () => { window.mermaid.initialize({ startOnLoad: false, theme: donker ? 'dark' : 'default', securityLevel: 'strict', fontFamily: 'Inter' }); window.mermaid.run({ nodes: [...m] }).catch(() => {}); }; if (window.mermaid) setTimeout(teken2); else { const sc = h('script', { src: '/vendor/mermaid.min.js' }); sc.onload = teken2; document.head.append(sc); } }
}
async function vink(p, index, c) { try { await api(`/api/pages/${p.id}/checkbox`, 'POST', { index, checked: c.checked }); delete cache[p.id]; await laad(); } catch (e) { c.checked = !c.checked; meld(e.message); } }
function instellen(p) {
  const g = h('select', {}, S.groepen.map((x) => h('option', { value: x, selected: x === p.groep }, x))), u = h('input', { type: 'url', value: p.url || '', placeholder: 'https://' });
  const d = venster('Groep en adres', h('form', { class: 'inh', onsubmit: async (e) => { e.preventDefault(); try { Object.assign(p, await api('meta/' + p.id, 'PUT', { ...(p.tab === 'proxmox' ? { groep: g.value } : {}), url: u.value.trim() })); d(); ga(null, true); } catch (x) { meld(x.message); } } }, p.tab === 'proxmox' && h('label', { class: 'veld' }, 'Groep', g), h('label', { class: 'veld' }, 'Adres achter de knop Openen', u), h('div', { style: { display: 'flex', justifyContent: 'space-between', gap: '10px' } }, knop('Pagina verwijderen', 'weg', () => { d(); vraag(`"${p.titel}" verwijderen?`, 'De pagina verdwijnt ook uit je huidige wiki. Dit kan niet ongedaan worden gemaakt.', 'Verwijderen', async () => { await api('/api/pages/' + p.id, 'DELETE'); await laad(); ga('/' + tabVan(p)); }); }, 'fout'), h('button', { class: 'knop hoofd' }, 'Bewaren'))));
}
async function schrijf(id, kop) {
  const d = await api('pagina/' + id), t = h('textarea', { 'aria-label': 'Tekst', spellcheck: false }, d.md), titel = h('input', { type: 'text', value: d.titel, 'aria-label': 'Titel', style: { fontWeight: 640, fontSize: '17px' } });
  const voeg = (voor, na = '') => { const a = t.selectionStart, b = t.selectionEnd, x = t.value.slice(a, b); t.setRangeText(voor + x + na, a, b, 'end'); t.focus(); kijk(); }, regel = (r) => { const a = t.selectionStart, n = t.value.lastIndexOf('\n', a - 1) + 1; t.setRangeText(r, n, n, 'end'); t.focus(); kijk(); };
  const beeld = h('div', { class: 'kuil kijk tekst' }, h('div', { class: 'in' })); let kt; const kijk = () => { clearTimeout(kt); kt = setTimeout(() => { if (window.marked) { const x = new DOMParser().parseFromString(window.marked.parse(t.value), 'text/html'); x.querySelectorAll('script,iframe,object,embed,style,link').forEach((n) => n.remove()); x.querySelectorAll('*').forEach((n) => [...n.attributes].forEach((a) => (/^on/i.test(a.name) || /^\s*javascript:/i.test(a.value)) && n.removeAttribute(a.name))); beeld.firstChild.replaceChildren(...x.body.childNodes); } }, 200); };
  t.addEventListener('input', kijk); if (window.marked) kijk(); else { const sc = h('script', { src: '/vendor/marked.min.js' }); sc.onload = kijk; document.head.append(sc); }
  const bewaar = async () => { try { await api('/api/pages/' + id, 'PUT', { title: titel.value.trim() || d.titel, content_md: t.value }); delete cache[id]; await laad(); klaar = true; dicht(); ga(null); meld('Bewaard'); } catch (e) { meld(e.message); } }; let klaar = false;
  const inh = h('div', { style: { display: 'contents' } }, h('div', { style: { display: 'flex', gap: '8px', padding: '16px 20px 0', flexWrap: 'wrap', alignItems: 'center' } }, h('div', { style: { flex: '1 1 260px' } }, titel), knop('Kop', null, () => regel('## '), 'klein'), knop('Vet', null, () => voeg('**', '**'), 'klein'), knop('Lijst', null, () => regel('- '), 'klein'), knop('Vinkje', null, () => regel('- [ ] '), 'klein'), knop('Code', null, () => voeg('\n```\n', '\n```\n'), 'klein'), knop('Tabel', null, () => voeg('\n| Naam | Waarde |\n| --- | --- |\n| ', ' | |\n'), 'klein'), knop('Bewaren', null, bewaar, 'hoofd')), h('div', { class: 'schrijf' }, t, beeld));
  const dicht = venster('Bewerken', inh, true); if (kop) { const i = t.value.indexOf('## ' + kop); if (i >= 0) { t.focus(); t.setSelectionRange(i, i); t.scrollTop = Math.max(0, (t.value.slice(0, i).split('\n').length - 2) * 22.4); } }
  t.addEventListener('keydown', (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') { e.preventDefault(); bewaar(); } });
}

// ---------- diagrammen ----------
const dKaart = (x, cls = 'glas') => h('a', { class: cls, href: `${B}/diagrammen/${x.id}`, 'data-in': '' }, h('div', { class: 'mini' }, (x.soort === 'boom' || x.data.blokken.length) ? mini(x) : icoon('diagrammen')), h('div', { class: 'onder rij', style: { minHeight: 0 } }, h('div', {}, h('b', {}, x.naam), h('small', {}, `${x.soort === 'boom' ? 'Stamboom' : 'Draden'}, ${geleden(x.bij)}`))));
async function nieuwStuk(soort, naam, data) { const { id } = await api('stuk', 'POST', { soort, naam, data }); S.stukken.push({ id, soort, naam, data, bij: new Date().toISOString() }); return id; }
let dsoort = 'alles';
function diagrammen(id) {
  if (id) { const x = S.stukken.find((y) => y.id === Number(id) && y.soort !== 'lijst'); if (!x) return nietGevonden(); const b = bewerker(x, ga); actief = b.toets; return b; }
  const l = S.stukken.filter((x) => x.soort !== 'lijst' && (dsoort === 'alles' || x.soort === dsoort)).sort((a, b) => (a.bij < b.bij ? 1 : -1));
  const maak = async (s2, naam, data) => { try { ga('/diagrammen/' + await nieuwStuk(s2, naam, data)); } catch (e) { meld(e.message); } };
  return [h('div', { class: 'kop' }, h('h1', {}, 'Diagrammen'), h('div', { class: 'naast' }, keuze([['alles', 'Alles'], ['draden', 'Draden'], ['boom', 'Stambomen']], dsoort, (x) => { dsoort = x; ga(null); }, 'Soort'), knop('Draden', 'plus', () => maak('draden', 'Nieuw aansluitschema', begin.draden()), 'hoofd'), knop('Stamboom', 'plus', () => maak('boom', 'Nieuwe stamboom', begin.boom('Begin')), 'hoofd'))),
    l.length > 0 && h('div', { class: 'voorbeelden' }, l.map((x) => dKaart(x))),
    h('section', { class: 'glas vak' }, h('header', {}, h('h2', {}, 'Begin met iets wat er al is')), h('div', { style: { display: 'flex', gap: '10px', flexWrap: 'wrap' } }, knop('Aansluitschema van een ESP32', 'diagrammen', () => maak('draden', 'ESP32: aansluitingen', voorbeeldSchema())), S.stand && knop('Stamboom van alles wat draait', 'netwerk', () => maak('boom', 'Mijn systemen', voorbeeldSystemen())), S.stand?.net && knop('Netwerkdiagram', 'netwerk', () => maak('draden', 'Netwerk', voorbeeldNetwerk()))))];
}

// ---------- checklists ----------
const SJ = { 'Leeg': [], 'Nieuwe container': ['Container aanmaken', 'Start vanzelf aanzetten', 'Vast IP-adres in UniFi', 'Meenemen in de back-up', 'Tegel op het dashboard', 'Pagina in de wiki'], 'Maandelijks onderhoud': ['# Updates', 'Proxmox', 'Containers', 'Home Assistant', 'UniFi', '# Controleren', 'Back-up terugzetten als proef', 'Vrije ruimte op de NAS', 'Oude snapshots opruimen'] };
function checklists(d) {
  const ls = lijstjes(), sleutel = d[0], eigen = S.stukken.find((x) => x.soort === 'lijst' && String(x.id) === sleutel), pg = /^p\d+$/.test(sleutel || '') && S.paginas.find((p) => p.id === Number(sleutel.slice(1))), nu = eigen || pg ? sleutel : null;
  const nieuw = () => { const i = h('input', { type: 'text', maxlength: 80, placeholder: 'Bijvoorbeeld Vakantie' }); let sj = 'Leeg'; const kz = h('div'); const zet = () => kz.replaceChildren(keuze(Object.keys(SJ).map((k) => [k, k]), sj, (k) => { sj = k; if (!i.value && k !== 'Leeg') i.value = k; zet(); }, 'Begin met')); zet(); const w = venster('Nieuwe checklist', h('form', { class: 'inh', onsubmit: async (e) => { e.preventDefault(); if (!i.value.trim()) return i.focus(); try { const id = await nieuwStuk('lijst', i.value.trim(), { punten: SJ[sj].map((t) => (t.startsWith('# ') ? { t: t.slice(2), kop: true } : { t, af: false })) }); w(); ga('/checklists/' + id); } catch (x) { meld(x.message); } } }, h('label', { class: 'veld' }, 'Naam', i), h('div', { class: 'veld', style: { display: 'grid', gap: '6px' } }, h('span', { style: { fontWeight: 590, fontSize: '14px' } }, 'Begin met'), kz), h('div', { style: { display: 'flex', justifyContent: 'flex-end' } }, h('button', { class: 'knop hoofd' }, 'Aanmaken')))); };
  const groep = (t, l) => l.length > 0 && [h('h3', {}, t), l.map((x) => h('a', { class: 'rij' + (x.href === '/checklists/' + nu ? ' aan' : ''), href: B + x.href, 'data-in': '' }, x.tot ? ring(x.af, x.tot) : icoon('checklists'), h('div', {}, h('b', {}, x.naam), h('small', {}, !x.tot ? 'Nog leeg' : x.af === x.tot ? 'Klaar' : `Nog ${x.tot - x.af} te doen`))))];
  const mijn = ls.filter((l) => !l.pagina), van = ls.filter((l) => l.pagina);
  if (!nu && ls.length && innerWidth > 860) { history.replaceState(null, '', B + ls[0].href); return checklists(pad().slice(1)); }
  return [h('div', { class: 'kop' }, h('h1', {}, 'Checklists'), knop('Nieuwe checklist', 'plus', nieuw, 'hoofd')), ls.length ? h('div', { class: 'twee' }, h('nav', { class: 'glas zijde', 'aria-label': 'Checklists' }, groep('Mijn lijsten', mijn), groep('Uit pagina’s', van)), eigen ? lijst(eigen) : pg ? paginaLijst(pg) : null) : h('div', { class: 'glas leeg' }, icoon('checklists'), h('p', {}, 'Je hebt nog geen checklists.'), knop('Maak de eerste', 'plus', nieuw, 'hoofd'))];
}
function lijst(x) {
  let t; const P = () => x.data.punten, lijf = h('div'), kopr = h('div', { style: { flex: 'none' } }); const bewaar = () => { clearTimeout(t); t = setTimeout(() => api('stuk/' + x.id, 'PUT', { soort: 'lijst', naam: x.naam, data: x.data }).then(() => (x.bij = new Date().toISOString())).catch((e) => meld(e.message, 'Opnieuw', bewaar)), 350); };
  const zij = () => { const p = P().filter((q) => !q.kop); kopr.replaceChildren(p.length ? ring(p.filter((q) => q.af).length, p.length) : icoon('checklists')); const r = document.querySelector('.zijde .aan'); if (r && p.length) { r.firstChild.replaceWith(ring(p.filter((q) => q.af).length, p.length)); const n = p.filter((q) => !q.af).length; r.querySelector('small').textContent = n ? `Nog ${n} te doen` : 'Klaar'; } };
  const vul = (focus) => { lijf.replaceChildren(...P().map((q, i) => { const inp = h('input', { type: 'text', value: q.t, maxlength: 300, 'aria-label': q.kop ? 'Kopje' : 'Punt', oninput: (e) => { q.t = e.target.value; bewaar(); }, onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); P().splice(i + 1, 0, { t: '', af: false }); vul(i + 1); bewaar(); } else if (e.key === 'Backspace' && !q.t) { e.preventDefault(); P().splice(i, 1); vul(Math.max(0, i - 1)); bewaar(); } } }); const zet = (n) => { const [k] = P().splice(i, 1); P().splice(n, 0, k); vul(); bewaar(); };
      return h('div', { class: 'punt' + (q.af ? ' af' : '') + (q.kop ? ' titel' : '') }, !q.kop && h('input', { type: 'checkbox', checked: !!q.af, 'aria-label': q.t || 'Punt', onchange: (e) => { q.af = e.target.checked; e.target.closest('.punt').classList.toggle('af', q.af); zij(); bewaar(); } }), inp, h('div', { class: 'doe' }, h('button', { type: 'button', 'aria-label': 'Omhoog', disabled: i === 0, onclick: () => zet(i - 1) }, icoon('op')), h('button', { type: 'button', 'aria-label': 'Omlaag', disabled: i === P().length - 1, onclick: () => zet(i + 1) }, icoon('neer')), h('button', { type: 'button', 'aria-label': 'Verwijderen', onclick: () => { const [k] = P().splice(i, 1); vul(); bewaar(); meld('Verwijderd', 'Terugzetten', () => { P().splice(i, 0, k); vul(); bewaar(); }); } }, icoon('weg')))); })); zij(); if (focus != null) lijf.children[focus]?.querySelector('input[type=text]')?.focus(); };
  const er = (kop) => { P().push({ t: '', af: false, ...(kop ? { kop: true } : {}) }); vul(P().length - 1); bewaar(); }; vul();
  return h('section', { class: 'glas vak' }, h('header', {}, h('div', { class: 'rij', style: { padding: 0 } }, kopr, h('input', { type: 'text', value: x.naam, maxlength: 80, 'aria-label': 'Naam van de lijst', style: { background: 'none', boxShadow: 'none', fontSize: '23px', fontWeight: 670, letterSpacing: '-.03em', padding: '0 6px' }, oninput: (e) => { x.naam = e.target.value; const b = document.querySelector('.zijde .aan b'); if (b) b.textContent = x.naam; bewaar(); } })), h('div', { style: { display: 'flex', gap: '8px' } }, knop('Opnieuw beginnen', 'terugzet', () => { const oud = structuredClone(x.data); P().forEach((q) => (q.af = false)); vul(); bewaar(); meld('Alle vinkjes zijn weg', 'Terugzetten', () => { x.data = oud; vul(); bewaar(); }); }), knop('', 'weg', () => vraag(`"${x.naam}" verwijderen?`, 'De lijst is daarna echt weg.', 'Verwijderen', async () => { clearTimeout(t); await api('stuk/' + x.id, 'DELETE'); S.stukken = S.stukken.filter((y) => y.id !== x.id); ga('/checklists'); }), 'fout', { 'aria-label': 'Lijst verwijderen' }))), lijf, h('div', { style: { display: 'flex', gap: '8px', marginTop: '14px' } }, knop('Punt', 'plus', () => er(false)), knop('Kopje', 'plus', () => er(true))));
}
function paginaLijst(p) {
  const lijf = h('div', { class: 'in' }, 'Laden…'); api('pagina/' + p.id).then((d) => { const t = document.createElement('div'); lijf.replaceChildren(); d.delen.forEach((x) => { t.innerHTML = x.html; const l = [...t.querySelectorAll('li')].filter((li) => li.querySelector(':scope > input, :scope > p > input')); if (!l.length) return; if (x.kop) lijf.append(h('h3', {}, x.kop)); const u = h('ul'); u.append(...l); lijf.append(u); }); netjes(lijf, p, d); });
  return h('section', { class: 'glas tekst' }, h('header', { style: { display: 'flex', justifyContent: 'space-between', gap: '12px', marginBottom: '8px' } }, h('h2', {}, p.naam === 'Overzicht' ? 'Tesla: must have' : p.naam), h('a', { class: 'knop', href: `${B}/p/${p.id}`, 'data-in': '' }, icoon('tekst'), 'Hele pagina')), lijf);
}

// ---------- tesla ----------
function tesla() {
  const l = S.paginas.filter((p) => p.tab === 'tesla'), rond = S.paginas.filter((p) => p.groep === 'Auto'), ls = lijstjes().filter((x) => x.pagina?.tab === 'tesla'), tm = alleGasten().find((x) => x.naam === 'teslamate');
  return [h('div', { class: 'kop' }, h('h1', {}, 'Tesla'), knop('Nieuw onderwerp', 'plus', () => nieuwePagina('tesla'), 'hoofd')), h('div', { class: 'bento' },
    h('section', { class: 'glas vak b8' }, h('header', {}, h('h2', {}, 'Onderwerpen')), h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))', gap: '14px' } }, l.map((p) => h('a', { class: 'tegel', style: { padding: '18px', display: 'grid', gap: '12px', alignContent: 'start' }, href: `${B}/p/${p.id}`, 'data-in': '' }, h('div', { class: 'rij', style: { padding: 0, minHeight: 0 } }, logo('tesla'), h('div', {}, h('b', {}, p.naam === 'Overzicht' ? 'De auto' : p.naam), h('small', {}, geleden(p.bij)))), h('p', { class: 'zacht', style: { fontSize: '14px' } }, p.koppen.slice(0, 4).map((k) => kopNet(k)[0]).join(', ')))))),
    h('section', { class: 'glas vak' }, h('header', {}, h('h2', {}, 'Nog te regelen')), ls.map((x) => h('a', { class: 'rij', href: B + x.href, 'data-in': '' }, ring(x.af, x.tot), h('div', {}, h('b', {}, x.naam), h('small', {}, `Nog ${x.tot - x.af} te doen`))))),
    h('section', { class: 'glas vak b12' }, h('header', {}, h('h2', {}, 'In de auto')), h('div', { class: 'apps' }, rond.map(appKnop), tm?.ip && h('a', { class: 'app', href: `http://${tm.ip}:4000`, target: '_blank', rel: 'noreferrer' }, logo('teslamate'), 'TeslaMate'))))];
}

// ---------- zoeken: namen, adressen, onderdelen, diagrammen, lijsten en alle tekst ----------
function zoeken() {
  if (document.querySelector('.uitkomst')) return;
  const uit = h('div', { class: 'uitkomst', role: 'listbox', 'aria-label': 'Resultaten' }), i = h('input', { type: 'search', placeholder: 'App, adres, onderwerp of tekst', 'aria-label': 'Zoeken', autocomplete: 'off', oninput: () => vul() }); let nu = 0, t, nr = 0;
  const items = () => [...uit.querySelectorAll('.rij')], licht = () => items().forEach((r, j) => { r.classList.toggle('aan', j === nu); r.setAttribute('aria-selected', j === nu); if (j === nu) r.scrollIntoView({ block: 'nearest' }); });
  const rij = (ico, naam, sub, naar, st) => h('button', { type: 'button', class: 'rij', role: 'option', onclick: () => { dicht(); ga(naar); } }, ico, h('div', {}, h('b', {}, naam), sub && h('small', {}, sub)), st);
  const blok = (titel, l) => l.length > 0 && [h('h3', {}, titel), l];
  function vul() {
    const q = i.value.trim().toLowerCase(), past = (...x) => x.some((y) => String(y || '').toLowerCase().includes(q)); nu = 0; const mijn = ++nr;
    if (!q) { uit.replaceChildren(h('h3', {}, 'Ga naar'), ...TABS.map(([id, n, ic]) => rij(logo(ic, 'klein'), n, null, '/' + id))); licht(); return; }
    const paginas = S.paginas.filter((p) => past(p.titel, p.ip, p.vmid, gastVan(p)?.ip, p.groep)).slice(0, 7).map((p) => rij(logo(p.logo || 'tekst', 'klein'), p.naam === 'Overzicht' ? `Overzicht ${p.tab}` : p.naam, gastVan(p)?.ip || p.ip || p.groep, '/p/' + p.id, stip(p.groep === 'Archief' ? null : online(p))));
    const delen = S.paginas.flatMap((p) => p.koppen.filter((k) => past(k)).map((k) => rij(logo(p.logo || 'tekst', 'klein'), kopNet(k)[0], p.naam, `/p/${p.id}/${kop2url(k)}`))).slice(0, 6);
    const stuk = S.stukken.filter((x) => past(x.naam, x.soort === 'lijst' ? x.data.punten.map((y) => y.t).join(' ') : '')).slice(0, 5).map((x) => rij(logo(x.soort === 'lijst' ? 'checklists' : 'diagrammen', 'klein'), x.naam, x.soort === 'lijst' ? 'Checklist' : 'Diagram', `/${x.soort === 'lijst' ? 'checklists' : 'diagrammen'}/${x.id}`));
    const net = (S.stand?.net?.klanten || []).filter((k) => past(k.naam, k.ip)).slice(0, 5).map((k) => rij(logo('netwerk', 'klein'), k.naam, k.ip, '/netwerk/apparaten')), tekst = h('div');
    uit.replaceChildren(...[blok('Apps en pagina’s', paginas), blok('Onderdelen', delen), blok('Checklists en diagrammen', stuk), blok('Op het netwerk', net)].flat(3).filter(Boolean), tekst); licht();
    clearTimeout(t); t = setTimeout(async () => { const r = await api('zoek?q=' + encodeURIComponent(q)).catch(() => []); if (mijn !== nr) return; const l = r.map((x) => { const p = S.paginas.find((y) => y.id === x.id); return p && rij(logo(p.logo || 'tekst', 'klein'), x.kop || p.naam, x.tekst, `/p/${p.id}/${kop2url(x.kop)}`); }).filter(Boolean); tekst.replaceChildren(...(l.length ? [h('h3', {}, 'In de tekst'), ...l] : items().length ? [] : [h('p', { class: 'leeg' }, `Niets gevonden voor "${i.value.trim()}"`)])); licht(); }, 180);
  }
  const dicht = venster(null, [h('div', { class: 'zoekveld' }, icoon('zoek'), i), uit]);
  i.addEventListener('keydown', (e) => { const n = items().length; if (e.key === 'ArrowDown') { e.preventDefault(); nu = (nu + 1) % n; licht(); } else if (e.key === 'ArrowUp') { e.preventDefault(); nu = (nu - 1 + n) % n; licht(); } else if (e.key === 'Enter') { e.preventDefault(); items()[nu]?.click(); } }); vul();
}
addEventListener('keydown', (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); zoeken(); } else if (!document.querySelector('.over')) actief?.(e); });

// ---------- inloggen en opstarten ----------
function inloggen() {
  const n = h('input', { type: 'text', autocomplete: 'username', required: true }), w = h('input', { type: 'password', autocomplete: 'current-password', required: true }), o = h('input', { type: 'checkbox', checked: true }), f = h('p', { role: 'alert', style: { color: 'var(--fout)', fontWeight: 590 } }), k = h('button', { class: 'knop hoofd', style: { minHeight: '46px' } }, 'Inloggen');
  app.replaceChildren(h('div', { class: 'inlog' }, h('form', { class: 'glas', onsubmit: async (e) => { e.preventDefault(); k.disabled = true; f.textContent = ''; try { await api('login', 'POST', { naam: n.value, wachtwoord: w.value, onthoud: o.checked }); location.reload(); } catch (x) { f.textContent = x.message; k.disabled = false; w.select(); } } }, h('div', { class: 'merk' }, merk().firstChild, S.titel), h('label', { class: 'veld' }, 'Gebruikersnaam', n), h('label', { class: 'veld' }, 'Wachtwoord', w), h('label', { class: 'aankruis' }, o, 'Ingelogd blijven'), f, k))); n.focus();
}
async function laad() { Object.assign(S, await api('alles')); }
S.titel = window.START.titel || 'Wiki';
if (!window.START.in) inloggen();
else {
  await laad(); teken(); api('bereik').then((b) => { S.bereik = b; if (!bezig()) ga(null, true); }).catch(() => {});
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => !bezig() && teken());
  setInterval(async () => { if (document.hidden || bezig()) return; try { Object.assign(S, await api('stand')); if (!bezig() && ['', 'proxmox', 'netwerk'].includes(pad()[0] || '')) ga(null, true); } catch { /* volgende keer beter */ } }, 30e3);
}
function bezig() { const a = document.activeElement; return !!document.querySelector('.over') || /INPUT|TEXTAREA|SELECT/.test(a?.tagName || '') || !!document.querySelector('.bord') || pad()[0] === 'checklists'; }
