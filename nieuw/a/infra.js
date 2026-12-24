// infra.js - Proxmox (plattegrond, verbruik, opslag) en netwerk (kaart, poorten, apparaten), uit live gegevens.
import { serverNaam, thuis, isServer, S, h, s, B, icoon, logo, knop, gb, pct, duur, maat, feit, GK, groepVan, logoVan, paginaVan, mooi, stip, geleden } from './kern.js';
import { boomBeeld, tekenveld } from './diagram.js';

const leeg = (t) => h('div', { class: 'glas leeg' }, icoon('server'), h('p', {}, t));
export const versheid = () => (S.stand ? h('span', { class: 'stil' }, 'Bijgewerkt ' + geleden(S.stand.at ? new Date(S.stand.at).toISOString() : '')) : null);
export const keuze = (opties, nu, kies, label) => h('div', { class: 'keuze', role: 'group', 'aria-label': label }, opties.map(([id, naam, ico]) => h('button', { type: 'button', class: 'kies' + (id === nu ? ' aan' : ''), 'aria-pressed': id === nu, onclick: () => kies(id) }, ico && icoon(ico), naam)));

// ---------- telefoon: dezelfde boom als inspringende lijst, want een brede kaart past daar niet ----------
const smal = () => innerWidth <= 700;
const boomLijst = (w, klik) => h('section', { class: 'glas vak boomlijst' }, (function rij(n, d) {
  const kan = n.pagina || n.ga;
  return [h(kan ? 'button' : 'div', { class: 'rij' + (d < 2 ? ' tak' : ''), style: { '--d': d, '--k': n.kleur }, ...(kan ? { type: 'button', onclick: () => klik(n) } : {}) }, h('i'), h('div', {}, h('b', {}, n.naam), h('small', {}, [n.via, n.id?.includes('/') ? null : n.sub].filter(Boolean).join(' · '))), n.meter || (n.stand != null ? stip(n.stand) : null)), (n.kids || []).map((k) => rij(k, d + 1))];
})(w, 0));

// ---------- plattegrond: elke container een glazen blok, hoogte = geheugen in gebruik ----------
const E = 37, C = Math.cos(Math.PI / 6);
const iso = (x, y, z = 0) => [(x - y) * E * C, (x + y) * E * 0.5 - z];
const pt = (...l) => l.map((p) => p.map((n) => n.toFixed(1)).join()).join(' ');
function blok(x, y, z0, b, d, hoog, k, vast, id) {
  const p = (a, c, z) => iso(x + a, y + c, z0 + z), t = hoog;
  return [
    s('polygon', { points: pt(p(0, d, 0), p(b, d, 0), p(b, d, t), p(0, d, t)), fill: `url(#l${id})`, 'fill-opacity': vast }),
    s('polygon', { points: pt(p(b, 0, 0), p(b, d, 0), p(b, d, t), p(b, 0, t)), fill: `url(#r${id})`, 'fill-opacity': vast }),
    s('polygon', { class: 'top', points: pt(p(0, 0, t), p(b, 0, t), p(b, d, t), p(0, d, t)), fill: `url(#t${id})`, 'fill-opacity': Math.min(1, vast + .04) }),
    s('polyline', { points: pt(p(0, d, t), p(b, d, t), p(b, 0, t)), fill: 'none', stroke: '#fff', 'stroke-opacity': .85, 'stroke-width': 1.3, 'stroke-linejoin': 'round' }),
    s('line', { x1: p(b, d, t)[0], y1: p(b, d, t)[1], x2: p(b, d, 0)[0], y2: p(b, d, 0)[1], stroke: '#fff', 'stroke-opacity': .5, 'stroke-width': 1.1 }),
  ];
}
const verloop = (id, k) => [
  s('linearGradient', { id: 't' + id, x1: 0, y1: 0, x2: 1, y2: 1 }, s('stop', { offset: 0, 'stop-color': `color-mix(in srgb, ${k} 36%, #fff)` }), s('stop', { offset: 1, 'stop-color': `color-mix(in srgb, ${k} 72%, #fff)` })),
  s('linearGradient', { id: 'l' + id, x1: 0, y1: 0, x2: 0, y2: 1 }, s('stop', { offset: 0, 'stop-color': `color-mix(in srgb, ${k} 84%, #fff)` }), s('stop', { offset: 1, 'stop-color': k })),
  s('linearGradient', { id: 'r' + id, x1: 0, y1: 0, x2: 0, y2: 1 }, s('stop', { offset: 0, 'stop-color': `color-mix(in srgb, ${k} 88%, #000)` }), s('stop', { offset: 1, 'stop-color': `color-mix(in srgb, ${k} 62%, #000)` })),
];
function plattegrond(v, gekozen, kies) {
  const g = {}; v.gasten.forEach((x) => (g[groepVan(x, v.id)] ||= []).push(x));
  // twee rijen platen, zo gelijk mogelijk verdeeld; een plaat is zo breed als zijn groep nodig heeft
  const SP = 2.05, TUS = 1.0, br = (n) => Math.max(1, Math.ceil(g[n].length / 2)) * SP + .55, grootste = Math.max(...v.gasten.map((x) => x.mem), 1);
  const namen = Object.keys(g).sort((a, b) => g[b].length - g[a].length), rij = [[], []], som = [0, 0];
  namen.forEach((n) => { const k = namen.length < 3 ? 0 : som[0] <= som[1] ? 0 : 1; rij[k].push(n); som[k] += br(n) + TUS; });
  const lagen = [], namenLaag = [], defs = [];
  [...new Set(namen)].forEach((n) => defs.push(verloop(n, GK[n] || GK.Overig))); defs.push(verloop('uit', '#8f99ad'));
  defs.push(s('filter', { id: 'zacht', x: '-30%', y: '-30%', width: '160%', height: '160%' }, s('feGaussianBlur', { stdDeviation: 7 })));
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const neem = ([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); };
  const diep = rij.map((l) => (l.some((n) => g[n].length > 1) ? 2 : 1) * SP + .95), vakken = [];
  rij.forEach((l, k) => { let x = 0; l.forEach((n) => { vakken.push({ n, gx: x, gy: k * (diep[0] + TUS), VB: br(n), VD: diep[k] }); x += br(n) + TUS; }); });
  for (const { n, gx, gy, VB, VD } of vakken) {
    const perKol = Math.max(1, Math.ceil(g[n].length / 2));
    const q = (a, c, z) => iso(gx + a, gy + c, z);
    [q(0, 0, 0), q(VB, 0, 0), q(0, VD, 0), q(VB, VD, 0)].forEach(neem);
    lagen.push(s('polygon', { points: pt(q(.1, .3, -16), q(VB + .1, .3, -16), q(VB + .1, VD + .3, -16), q(.1, VD + .3, -16)), fill: '#0b1636', 'fill-opacity': .3, filter: 'url(#zacht)' }));
    // glazen plaat per groep
    lagen.push(s('polygon', { points: pt(q(0, VD, 0), q(VB, VD, 0), q(VB, VD, -10), q(0, VD, -10)), fill: 'var(--p2)' }), s('polygon', { points: pt(q(VB, 0, 0), q(VB, VD, 0), q(VB, VD, -10), q(VB, 0, -10)), fill: 'var(--p3)' }),
      s('polygon', { points: pt(q(0, 0, 0), q(VB, 0, 0), q(VB, VD, 0), q(0, VD, 0)), fill: 'var(--p1)' }), s('polyline', { points: pt(q(0, VD, 0), q(VB, VD, 0), q(VB, 0, 0)), fill: 'none', stroke: '#fff', 'stroke-opacity': 'var(--pr)', 'stroke-width': 1.4 }));
    const [nx, ny] = q(.32, VD - .22, 0); // naam ligt op de vloer
    lagen.push(s('text', { class: 'vloernaam', transform: `matrix(${C} .5 ${-C} .5 ${nx} ${ny})`, style: `fill: color-mix(in srgb, ${GK[n] || GK.Overig} 68%, var(--inkt))` }, n));
    g[n].sort((a, b) => b.mem - a.mem).forEach((x, i) => {
      const cx = gx + .38 + (i % perKol) * SP, cy = gy + .32 + Math.floor(i / perKol) * SP, hoog = x.aan ? 16 + 118 * Math.sqrt(x.mem / grootste) : 7, id = x.aan ? n : 'uit', aan = gekozen === x.vmid;
      const [sx, sy] = iso(cx + .6, cy + .6, hoog); neem([sx, sy - 30]);
      const naam = mooi(x.naam), kort = naam.length > 14 ? naam.slice(0, 13) + '…' : naam, doe = () => kies(x.vmid);
      lagen.push(s('g', { class: 'gast', tabindex: 0, role: 'button', 'aria-label': `${naam}, ${x.aan ? gb(x.mem) + ' geheugen' : 'staat uit'}`, 'aria-pressed': aan, onclick: doe, onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); doe(); } } },
        s('polygon', { points: pt(iso(cx + .12, cy + .16), iso(cx + 1.5, cy + .16), iso(cx + 1.5, cy + 1.42), iso(cx + .12, cy + 1.42)), fill: '#0b1636', 'fill-opacity': .2 }),
        blok(cx, cy, 0, 1.2, 1.2, hoog, GK[n], x.aan ? .9 : .5, id),
        aan && s('polygon', { points: pt(iso(cx - .12, cy - .12, hoog), iso(cx + 1.32, cy - .12, hoog), iso(cx + 1.32, cy + 1.32, hoog), iso(cx - .12, cy + 1.32, hoog)), fill: 'none', stroke: 'var(--acc)', 'stroke-width': 3, 'stroke-linejoin': 'round' })));
      namenLaag.push(s('g', { class: 'gast', 'aria-hidden': 'true', onclick: doe }, s('text', { x: sx, y: sy - 24 }, kort)));
    });
  }
  return s('svg', { class: 'iso', viewBox: `${x0 - 26} ${y0 - 34} ${x1 - x0 + 52} ${y1 - y0 + 72}`, role: 'group', 'aria-label': 'Plattegrond van ' + v.id }, s('defs', {}, defs), lagen, namenLaag);
}
function gastPaneel(x, v) {
  const p = paginaVan(x, v.id), n = groepVan(x, v.id);
  return h('aside', { class: 'glas zij' },
    h('div', { class: 'rij', style: { padding: 0 } }, logo(logoVan(x, v.id), 'groot'), h('div', {}, h('h2', { style: { fontSize: '22px' } }, mooi(x.naam)), h('p', { class: 'zacht', style: { display: 'flex', gap: '8px', alignItems: 'center' } }, stip(x.aan), x.aan ? 'aan sinds ' + duur(x.op) : 'staat uit'))),
    x.aan && h('div', { class: 'maten' }, maat('Geheugen', x.mem, x.maxmem, `${gb(x.mem)} van ${gb(x.maxmem)}`), maat('Processor', x.cpu, 1, pct(x.cpu)), x.schijf > 0 && maat('Schijf', x.schijf, x.maxschijf, `${gb(x.schijf)} van ${gb(x.maxschijf)}`)),
    feit([['Nummer', x.vmid], ['Soort', x.soort === 'qemu' ? 'Virtuele machine' : 'Container'], ['IP-adres', x.ip], ['Kernen', x.cores], ['Opslag op', x.opslag], ['Netwerk', x.brug], ['Start vanzelf', x.start ? 'ja' : 'nee'], x.extra.length && ['Hardware', x.extra.join(', ')], ['Groep', n]]),
    h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: 'auto' } }, p?.url && h('a', { class: 'knop hoofd', href: p.url, target: '_blank', rel: 'noreferrer' }, icoon('open'), 'Openen'), p ? h('a', { class: 'knop', href: `${B}/p/${p.id}`, 'data-in': '' }, icoon('tekst'), 'Alles hierover') : h('p', { class: 'stil' }, 'Hierover staat nog niets in de wiki.')));
}

let gast = {}, sorteer = 'mem';
export function proxmox(sub, ga) {
  const servers = S.stand?.servers || []; const [wie, deel = 'plattegrond'] = [servers.some((v) => v.id === sub[0]) ? sub[0] : thuis()?.id, servers.some((v) => v.id === sub[0]) ? sub[1] : sub[0]];
  const docs = S.paginas.filter((p) => p.groep === 'Proxmox'), v = servers.find((x) => x.id === wie);
  const naar = (w, d) => ga(`/proxmox/${w}/${d}`), aan = v?.gasten.filter((x) => x.aan).length;
  const kop = h('div', { class: 'kop' }, h('div', { class: 'naast' }, h('h1', {}, 'Proxmox'), servers.length > 1 && keuze(servers.map((x) => [x.id, serverNaam(x), x.id === thuis()?.id ? 'start' : 'wereld']), wie, (w) => naar(w, deel), 'Server')),
    keuze([['plattegrond', 'Plattegrond'], ['boom', 'Stamboom'], ['verbruik', 'Verbruik'], ['opslag', 'Opslag'], ['documenten', 'Documenten']], deel, (d) => naar(wie, d), 'Onderdeel'));
  if (deel === 'documenten') return [kop, h('div', { class: 'raster' }, docs.map((p) => h('a', { class: 'glas kaart', href: `${B}/p/${p.id}`, 'data-in': '' }, logo('tekst'), h('div', {}, h('b', { style: { display: 'block' } }, p.titel), h('small', {}, `${p.koppen.length} onderdelen, ${geleden(p.bij)}`)))))];
  if (!v) return [kop, leeg('Er zijn nog geen live gegevens binnen. Dat duurt hooguit een minuut.')];
  const samen = h('div', { class: 'vier' },
    h('div', { class: 'glas' }, h('span', { class: 'zacht' }, 'Draait nu'), h('div', { class: 'groot' }, aan, h('small', {}, 'van ' + v.gasten.length)), h('span', { class: 'stil' }, `aan sinds ${duur(v.op)}`)),
    h('div', { class: 'glas' }, maat('Processor', v.cpu, 1, pct(v.cpu)), h('span', { class: 'stil' }, `${v.model}, ${v.cores} kernen`)),
    h('div', { class: 'glas' }, maat('Geheugen', v.mem, v.maxmem, pct(v.mem, v.maxmem)), h('span', { class: 'stil' }, `${gb(v.mem)} van ${gb(v.maxmem)}`)),
    h('div', { class: 'glas' }, maat('Systeemschijf', v.schijf, v.maxschijf, pct(v.schijf, v.maxschijf)), h('span', { class: 'stil' }, `Proxmox ${v.versie}`)));

  if (deel === 'boom') { const w = serverBoom(v), naarP = (n) => n.pagina && ga('/p/' + n.pagina); return [kop, smal() ? boomLijst(w, naarP) : tekenveld((k) => boomBeeld(w, { klik: k, breed: true }), naarP)]; }
  if (deel === 'verbruik') {
    const f = { mem: [(x) => x.mem, (x) => gb(x.mem), (x) => x.mem / v.maxmem], cpu: [(x) => x.cpu * x.cores, (x) => pct(x.cpu), (x) => (x.cpu * x.cores) / v.cores], schijf: [(x) => x.schijf || x.maxschijf, (x) => gb(x.schijf || x.maxschijf), (x) => (x.schijf || x.maxschijf) / Math.max(...v.gasten.map((g) => g.schijf || g.maxschijf))] }[sorteer];
    const l = v.gasten.filter((x) => x.aan).sort((a, b) => f[0](b) - f[0](a)), top = Math.max(...l.map(f[2]), .0001);
    return [kop, samen, h('section', { class: 'glas vak' }, h('header', {}, h('h2', {}, 'Wie gebruikt het meest?'), keuze([['mem', 'Geheugen'], ['cpu', 'Processor'], ['schijf', 'Schijf']], sorteer, (x) => { sorteer = x; ga(null); }, 'Sorteer op')),
      h('div', {}, l.map((x) => { const p = paginaVan(x, v.id); return h(p ? 'a' : 'div', { class: 'rij', ...(p ? { href: `${B}/p/${p.id}`, 'data-in': '' } : {}) }, logo(logoVan(x, v.id), 'klein'), h('b', { style: { width: '150px', flex: 'none' } }, mooi(x.naam)), h('div', { class: 'meter' }, h('i', { style: { width: Math.max(1, (f[2](x) / top) * 100) + '%', '--k': GK[groepVan(x, v.id)] } })), h('span', { class: 'eind cijfer', style: { width: '80px', textAlign: 'right' } }, f[1](x))); })))];
  }
  if (deel === 'opslag') return [kop, h('div', { class: 'bento' }, [...v.opslag].sort((a, b) => v.gasten.filter((x) => x.opslag === b.naam).length - v.gasten.filter((x) => x.opslag === a.naam).length).map((o) => {
    const op = v.gasten.filter((x) => x.opslag === o.naam).sort((a, b) => b.maxschijf - a.maxschijf);
    return h('section', { class: 'glas vak ' + (op.length ? 'b12' : 'b6') }, h('header', {}, h('div', { class: 'rij', style: { padding: 0, minHeight: 0 } }, logo(o.naam === 'UgreenNAS' ? 'ugreen' : 'server'), h('div', {}, h('h2', {}, o.naam), h('span', { class: 'stil' }, { dir: 'Map op schijf', lvmthin: 'Schijven van containers', nfs: 'Netwerkschijf op de NAS' }[o.soort] || o.soort))), h('div', { class: 'groot' }, pct(o.vol, o.totaal))),
      h('div', { class: 'maten' }, maat('Gebruikt', o.vol, o.totaal, `${gb(o.vol)} van ${gb(o.totaal)}`), op.length ? h('p', { class: 'zacht' }, 'Hoeveel ruimte elke container mag gebruiken') : null, op.length ? h('div', { class: 'verdeel' }, op.map((x) => { const p = paginaVan(x, v.id); return h('button', { title: `${mooi(x.naam)}: ${gb(x.maxschijf)}`, 'aria-label': `${mooi(x.naam)}, ${gb(x.maxschijf)}`, style: { flex: x.maxschijf / 1e9, '--k': GK[groepVan(x, v.id)] }, onclick: () => p && ga('/p/' + p.id) }); })) : null,
      op.length ? h('div', { class: 'legenda' }, [...new Set(op.map((x) => groepVan(x, v.id)))].map((n) => h('span', {}, h('i', { style: { '--k': GK[n] } }), n + ' ', h('b', {}, gb(op.filter((x) => groepVan(x, v.id) === n).reduce((a, x) => a + x.maxschijf, 0)))))) : null)); }))];

  const nu = v.gasten.find((x) => x.vmid === gast[wie]) || v.gasten.find((x) => x.soort === 'qemu' && x.aan) || v.gasten[0]; gast[wie] = nu?.vmid;
  return [kop, h('div', { class: 'plat' }, h('div', { class: 'glas toneel' }, plattegrond(v, nu?.vmid, (id) => { gast[wie] = id; ga(null, true); })), nu && gastPaneel(nu, v)),
    h('p', { class: 'zacht', style: { textAlign: 'center', marginTop: '-6px' } }, 'Hoe hoger het blok, hoe meer geheugen in gebruik. Grijs staat uit. Tik op een blok voor de details.'), samen];
}
export function serverBoom(v) {
  const g = {}; v.gasten.forEach((x) => (g[groepVan(x, v.id)] ||= []).push(x)); let i = 0;
  return { id: 'w', naam: `${serverNaam(v)}${v.titel ? ` (${v.id})` : ''}`, sub: v.model, kleur: GK.Proxmox, kids: Object.entries(g).sort((a, b) => b[1].length - a[1].length).map(([n, l]) => ({ id: 'g' + n, naam: n, sub: `${l.length} ${l.length === 1 ? 'onderdeel' : 'onderdelen'}`, kleur: GK[n], kids: l.map((x) => ({ id: 'x' + i++, naam: mooi(x.naam), sub: `${x.vmid}${x.ip ? ', ' + x.ip : ''}`, kleur: GK[n], stand: x.aan, pagina: paginaVan(x, v.id)?.id, kids: [] })) })) };
}

// ---------- netwerk ----------
const snelheid = (n) => (n >= 1000 ? (n / 1000).toString().replace('.', ',') + ' Gbit' : n ? n + ' Mbit' : 'niets aangesloten');
const wieOp = (net, a, nr) => { // wat hangt er aan deze poort: een UniFi-apparaat, de server met zijn containers, of losse apparaten
  const dev = net.apparaten.find((x) => x.boven === a.mac && x.bovenpoort === nr); if (dev) return { naam: dev.naam.replace(/ \(8 Ports\)/, ''), ico: dev.soort === 'wifi' ? 'wifi' : 'switch', lijst: [], dev };
  const l = net.klanten.filter((k) => k.draad && k.aan === a.mac && k.poort === nr), srv = l.find((k) => isServer(k.ip));
  if (srv) return { naam: 'Proxmox-server', ico: 'proxmox', lijst: l, extra: `en ${l.length - 1} containers` };
  return { naam: l.length === 1 ? l[0].naam : l.length ? `${l.length} apparaten` : '', ico: 'scherm', lijst: l };
};
const open = new Set(); // uitgeklapte poorten op de kaart
export function netBoom(net) {
  let i = 0; const kort = (n) => n.replace(/ \(8 Ports\)/, '');
  const tak = (a) => {
    const kids = [];
    a.poorten.filter((p) => p.aan && !p.wan).forEach((p) => { const w = wieOp(net, a, p.nr); if (w.dev) kids.push({ ...tak(w.dev), via: 'poort ' + p.nr }); else if (w.lijst.length && w.ico === 'proxmox') kids.push({ id: 'n' + i++, naam: w.naam, sub: w.extra, kleur: GK.Proxmox, via: 'poort ' + p.nr, stand: true, ga: '/proxmox', kids: [] }); else if (w.lijst.length) { const l = w.lijst.map((k) => ({ id: 'n' + i++, naam: k.naam, sub: k.ip, kleur: '#7d889e', stand: true, kids: [] })); if (l.length < 2) kids.push({ ...l[0], via: 'poort ' + p.nr }); else kids.push({ id: `${a.mac}/${p.nr}`, naam: `${l.length} apparaten`, sub: l.map((k) => k.naam).join(', '), kleur: '#7d889e', via: 'poort ' + p.nr, dicht: !open.has(`${a.mac}/${p.nr}`), kids: l }); } });
    const draadloos = net.klanten.filter((k) => !k.draad && k.aan === a.mac);
    if (draadloos.length) kids.push({ id: 'n' + i++, naam: `${draadloos.length} apparaten op wifi`, sub: 'bekijk bij Apparaten', kleur: '#36a3c9', kids: [], ga: '/netwerk/apparaten' });
    return { id: 'n' + i++, naam: kort(a.naam), sub: a.ip, stand: a.aan, kleur: { gateway: '#1f86f0', switch: '#5b6cf0', wifi: '#16a5b5' }[a.soort], kids };
  };
  const gw = net.apparaten.find((a) => a.soort === 'gateway'); return { id: 'www', naam: 'Internet', kleur: '#1fa28a', kids: gw ? [tak(gw)] : [] };
}
const rj45 = (p) => { const k = !p.aan ? '#97a1b8' : p.snel >= 1000 ? '#16a05c' : '#e09a1a'; return s('svg', { viewBox: '0 0 46 40', 'aria-hidden': 'true' }, s('rect', { x: 1, y: 1, width: 44, height: 38, rx: 7, fill: '#aeb8cd' }), s('rect', { x: 2, y: 2.5, width: 42, height: 35, rx: 6, fill: '#eef2fa' }), s('path', { d: 'M8 33V14h6v-5h18v5h6v19z', fill: p.aan ? '#17213c' : '#4c5876' }), s('path', { d: 'M8 15.5v-1.5h6v-5h18v5h6v1.5', fill: 'none', stroke: '#000', 'stroke-opacity': .45, 'stroke-width': 2 }), [15, 18.2, 21.4, 24.6, 27.8, 31].map((x) => s('path', { d: `M${x} 12v5`, stroke: '#e4bd62', 'stroke-width': 1.7 })), s('circle', { cx: 12, cy: 28.5, r: 2.9, fill: k }), s('circle', { cx: 11.3, cy: 27.7, r: 1, fill: '#fff', 'fill-opacity': .7 }), s('circle', { cx: 34, cy: 28.5, r: 2.9, fill: p.poe > 0 ? '#e09a1a' : '#4c5876' })); };
let poort = null, filter = 'alles', zoek = '';
export function netwerk(sub, ga) {
  const deel = sub[0] || 'kaart', net = S.stand?.net;
  const kop = h('div', { class: 'kop' }, h('h1', {}, 'Netwerk'), keuze([['kaart', 'Kaart'], ['poorten', 'Poorten'], ['apparaten', 'Apparaten'], ['documenten', 'Documenten']], deel, (d) => ga('/netwerk/' + d), 'Onderdeel'));
  if (deel === 'documenten') return [kop, h('div', { class: 'raster' }, S.paginas.filter((p) => p.tab === 'netwerk' && p.slug !== 'overzicht' || p.groep === 'Netwerk').map((p) => h('a', { class: 'glas kaart', href: `${B}/p/${p.id}`, 'data-in': '' }, logo(p.logo || 'netwerk'), h('div', {}, h('b', { style: { display: 'block' } }, p.naam), h('small', {}, `${p.koppen.length} onderdelen, ${geleden(p.bij)}`)))))];
  if (!net) return [kop, leeg('Er zijn nog geen live gegevens van UniFi binnen.')];
  if (deel === 'kaart') return [kop, smal() ? boomLijst(netBoom(net), (n) => ga(n.ga)) : tekenveld((k) => boomBeeld(netBoom(net), { klik: k }), (n, bord) => { if (n.ga) return ga(n.ga); if (n.kids.length && n.id.includes('/')) { open.has(n.id) ? open.delete(n.id) : open.add(n.id); bord.teken(); } })];
  if (deel === 'poorten') {
    const l = net.apparaten.filter((a) => a.soort !== 'wifi').sort((a, b) => (a.soort === 'gateway' ? -1 : b.soort === 'gateway' ? 1 : a.naam < b.naam ? -1 : 1)); poort ||= [l[0]?.mac, 1];
    const a0 = l.find((a) => a.mac === poort[0]) || l[0], p0 = a0.poorten.find((p) => p.nr === poort[1]) || a0.poorten[0], w = p0.wan ? { naam: 'Internet', lijst: [] } : p0.op ? { naam: (net.apparaten.find((x) => x.mac === a0.boven)?.naam || 'omhoog').replace(/ \(8 Ports\)/, ''), lijst: [] } : wieOp(net, a0, p0.nr);
    return [kop, h('div', { class: 'plat' }, h('div', { style: { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '20px', alignContent: 'start' } }, l.map((a) => h('section', { class: 'glas kast' }, h('div', { class: 'rij', style: { padding: 0 } }, logo('unifi'), h('div', {}, h('b', {}, a.naam.replace(/ \(8 Ports\)/, '')), h('small', {}, `${a.ip}, ${a.poorten.filter((p) => p.aan).length} van ${a.poorten.length} poorten in gebruik`)), stip(a.aan)),
      h('div', { class: 'front' }, a.poorten.map((p) => { const q = p.wan ? { naam: 'Internet' } : p.op ? { naam: 'Naar ' + (net.apparaten.find((x) => x.mac === a.boven)?.naam || '').replace(/ \(8 Ports\)/, '') } : wieOp(net, a, p.nr); return h('button', { type: 'button', class: 'poort' + (a.mac === a0.mac && p.nr === p0.nr ? ' kies2' : ''), 'aria-pressed': a.mac === a0.mac && p.nr === p0.nr, onclick: () => { poort = [a.mac, p.nr]; ga(null, true); } }, rj45(p), h('b', {}, q.naam || (p.aan ? 'Onbekend' : 'Vrij')), h('small', {}, `${p.nr}`)); }))))),
      h('aside', { class: 'glas zij', style: { alignSelf: 'start', position: 'sticky', top: '90px' } }, h('div', {}, h('p', { class: 'stil' }, `${a0.naam.replace(/ \(8 Ports\)/, '')}, poort ${p0.nr}`), h('h2', { style: { fontSize: '22px' } }, w.naam || (p0.aan ? 'Onbekend apparaat' : 'Vrij'))), feit([['Snelheid', snelheid(p0.snel)], p0.poe != null && ['Stroom via kabel', p0.poe > 0 ? p0.poe.toFixed(1).replace('.', ',') + ' watt' : 'niet in gebruik']]),
        p0.aan && p0.snel < 1000 && h('p', { class: 'zacht' }, 'Deze verbinding is trager dan 1 Gbit. Dat hoort bij oudere apparaten, maar kan ook aan de kabel liggen.'), w.lijst.length > 0 && h('div', { style: { overflowY: 'auto', margin: '0 -10px', maxHeight: '46vh' } }, w.lijst.map((k) => h('div', { class: 'rij' }, h('div', {}, h('b', {}, k.naam), h('small', { class: 'cijfer' }, k.ip)))))))];
  }
  const veld = h('input', { type: 'search', placeholder: 'Zoek op naam of adres', 'aria-label': 'Zoek een apparaat', value: zoek, oninput: (e) => { zoek = e.target.value; vul(); } }), lijf = h('tbody'), tel = h('span', { class: 'stil' });
  const waar = Object.fromEntries(net.apparaten.map((a) => [a.mac, a.naam.replace(/ \(8 Ports\)/, '')]));
  const vul = () => { const q = zoek.toLowerCase(), l = net.klanten.filter((k) => (filter === 'alles' || k.draad === (filter === 'kabel')) && (!q || `${k.naam} ${k.ip}`.toLowerCase().includes(q))).sort((a, b) => a.naam.localeCompare(b.naam, 'nl', { numeric: true })); tel.textContent = `${l.length} apparaten`; lijf.replaceChildren(...l.map((k) => h('tr', {}, h('td', {}, h('b', {}, k.naam)), h('td', { class: 'cijfer' }, k.ip || 'onbekend'), h('td', {}, k.draad ? 'Kabel' : 'Wifi'), h('td', {}, (waar[k.aan] || '') + (k.poort ? `, poort ${k.poort}` : '')), h('td', { class: 'zacht' }, k.draad ? '' : k.signaal > -60 ? 'sterk' : k.signaal > -72 ? 'goed' : 'zwak')))); }; vul();
  return [kop, h('section', { class: 'glas vak' }, h('header', { style: { flexWrap: 'wrap' } }, h('div', { style: { width: 'min(340px, 100%)' } }, veld), h('div', { class: 'naast', style: { display: 'flex', gap: '14px', alignItems: 'center' } }, tel, keuze([['alles', 'Alles'], ['kabel', 'Kabel'], ['wifi', 'Wifi']], filter, (f) => { filter = f; ga(null, true); }, 'Verbinding'))), h('div', { class: 'tabel' }, h('table', { class: 'net' }, h('thead', {}, h('tr', {}, ['Naam', 'Adres', 'Via', 'Verbonden met', 'Bereik'].map((t) => h('th', {}, t)))), lijf)))];
}
