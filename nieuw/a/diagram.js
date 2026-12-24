// diagram.js - stamboom (vertakte systemen) en draden (blokken met pinnen): tekenen, schuiven, bewerken, bewaren.
import { serverNaam, thuis, isServer, S, h, s, api, icoon, knop, meld, vraag, paginaVan, groepVan, mooi, GK } from './kern.js';

export const KLEUREN = [['#e5383b', 'rood'], ['#f08a24', 'oranje'], ['#e8b500', 'geel'], ['#1f9d57', 'groen'], ['#1f86f0', 'blauw'], ['#8a5cf0', 'paars'], ['#d24a9a', 'roze'], ['#8a5a34', 'bruin'], ['#f4f6fb', 'wit'], ['#7d889e', 'grijs'], ['#1b2233', 'zwart']];
const uid = () => Math.random().toString(36).slice(2, 9);
const kort = (t, n) => (String(t || '').length > n ? String(t).slice(0, n - 1) + '…' : String(t || ''));
const schaduw = () => s('defs', {}, s('filter', { id: 'sch', x: '-20%', y: '-30%', width: '140%', height: '190%' }, s('feDropShadow', { dx: 0, dy: 7, stdDeviation: 7, 'flood-color': '#0b1636', 'flood-opacity': .26 })), s('linearGradient', { id: 'glim', x1: 0, y1: 0, x2: 0, y2: 1 }, s('stop', { offset: 0, 'stop-color': '#fff', 'stop-opacity': .5 }), s('stop', { offset: .5, 'stop-color': '#fff', 'stop-opacity': 0 })));

// ---------- stamboom ----------
const BW = 208, BH = 50, TX = 78, TY = 10;
export function boomIndeling(w, breed) { // ouders staan in het midden van hun kinderen; breed = takken links en rechts van het begin; los = elke tak een eigen boom, onder elkaar
  if (breed && w.los && w.kids?.length) { let y = 0; return w.kids.flatMap((k) => { const l = boomIndeling(k, true); l.forEach((q) => (q.y += y)); y = Math.max(...l.map((q) => q.y)) + BH + 70; return l; }); }
  if (breed && !w.dicht && (w.kids?.length > 3 || (w.kids?.length === 2 && w.kids.every((k) => k.kids?.length > 0)))) {
    const bl = (n) => (n.dicht || !n.kids?.length ? 1 : n.kids.reduce((a, k) => a + bl(k), 0)), k = [...w.kids].sort((a, b) => bl(b) - bl(a)), L = [], R = []; let l = 0, r = 0; k.forEach((n) => (r <= l ? (R.push(n), (r += bl(n))) : (L.push(n), (l += bl(n)))));
    const a = boomIndeling({ ...w, kids: R }), b = boomIndeling({ ...w, kids: L }), m = Math.max(...a.map((q) => q.y)), n = Math.max(...b.map((q) => q.y)), da = Math.max(0, (n - m) / 2), db = Math.max(0, (m - n) / 2), mid = (a[0].y + da + b[0].y + db) / 2;
    a.forEach((q) => (q.y += da)); b.forEach((q) => { q.y += db; q.x = -q.x; q.links = true; }); a[0].y = mid; a[0].n = w; b.slice(1).forEach((q) => { if (q.ouder === b[0]) q.ouder = a[0]; }); return [...a, ...b.slice(1)];
  }
  const uit = []; let y = 0;
  (function loop(n, d, ouder) { const k = n.dicht ? [] : n.kids || [], ik = { n, x: d * (BW + TX), y: 0, ouder, d }; uit.push(ik); if (!k.length) { ik.y = y; y += BH + TY; } else { const l = k.map((c) => loop(c, d + 1, ik)); ik.y = (l[0].y + l[l.length - 1].y) / 2; y += k.some((c) => c.kids?.length && !c.dicht) ? 0 : 9; } return ik; })(w, 0, null);
  return uit;
}
export function boomBeeld(w, { klik, gekozen, breed } = {}) {
  const l = boomIndeling(w, breed), X0 = Math.min(...l.map((k) => k.x)), X = Math.max(...l.map((k) => k.x)) + BW, Y = Math.max(...l.map((k) => k.y)) + BH;
  const lijnen = l.filter((k) => k.ouder).map((k) => { const a = k.ouder, q = k.links ? -1 : 1, x1 = k.links ? a.x : a.x + BW, x2 = k.links ? k.x + BW : k.x, y1 = a.y + BH / 2, y2 = k.y + BH / 2, m = x1 + 30 * q, r = Math.min(13, Math.abs(y2 - y1) / 2), t = Math.sign(y2 - y1); const d = r < 1 ? `M${x1} ${y1}H${x2}` : `M${x1} ${y1}H${m - r * q}Q${m} ${y1} ${m} ${y1 + r * t}V${y2 - r * t}Q${m} ${y2} ${m + r * q} ${y2}H${x2}`; const kl = k.n.kleur || '#7d889e';
    return s('g', {}, s('path', { d, fill: 'none', stroke: kl, 'stroke-width': 2.6, 'stroke-opacity': .75, 'stroke-linecap': 'round' }), k.n.via && s('text', { class: 'draadnaam', x: m + 24 * q, y: y2 - 6, style: 'font-size:11.5px' }, k.n.via.replace('poort ', 'p'))); });
  const knopen = l.map((k) => { const n = k.n, kl = n.kleur || '#7d889e', aan = gekozen === n.id, doe = (e) => { e.stopPropagation(); klik?.(n); };
    return s('g', { class: 'knoop', transform: `translate(${k.x} ${k.y})`, tabindex: klik ? 0 : null, role: klik ? 'button' : null, 'aria-label': n.naam, 'data-id': n.id, onclick: doe, onkeydown: (e) => e.key === 'Enter' && doe(e) },
      s('rect', { class: 'vl', width: BW, height: BH, rx: 16, filter: 'url(#sch)' }), s('rect', { width: BW, height: BH, rx: 16, fill: kl, 'fill-opacity': n.kids?.length ? .2 : .07 }), s('rect', { x: .7, y: .7, width: BW - 1.4, height: BH - 1.4, rx: 15.4, fill: 'none', stroke: aan ? 'var(--acc)' : 'var(--rb)', 'stroke-width': aan ? 3 : 1.3 }),
      s('rect', { x: 11, y: 11, width: 6, height: BH - 22, rx: 3, fill: kl }), s('rect', { x: 11, y: 11, width: 6, height: (BH - 22) / 2, rx: 3, fill: 'url(#glim)' }),
      s('text', { class: 'nm', x: 27, y: n.sub ? 22 : 30 }, kort(n.naam, 21)), n.sub && s('text', { class: 'sb', x: 27, y: 38.5 }, kort(n.sub, 26)), n.stand != null && s('circle', { cx: BW - 17, cy: BH / 2, r: 4.6, fill: n.stand ? 'var(--goed)' : 'var(--fout)' }),
      n.dicht && n.kids?.length ? s('g', {}, s('circle', { cx: BW, cy: BH / 2, r: 13, fill: kl }), s('text', { x: BW, y: BH / 2 + 4.5, 'text-anchor': 'middle', style: 'font:650 12px Inter;fill:#fff' }, '+' + n.kids.length)) : null); });
  return { el: s('g', {}, lijnen, knopen), vak: [X0 - 20, -20, X - X0 + 40, Y + 40] };
}

// ---------- draden ----------
const DW = 190, PH = 27, KH = 44;
const hoogte = (b) => KH + Math.max(b.links.length, b.rechts.length, 1) * PH + 12;
const pin = (b, p) => { let i = b.links.findIndex((q) => q.id === p); if (i >= 0) return [b.x, b.y + KH + i * PH + PH / 2, -1]; i = b.rechts.findIndex((q) => q.id === p); return i < 0 ? null : [b.x + DW, b.y + KH + i * PH + PH / 2, 1]; };
function lus([x1, y1, r1], [x2, y2, r2]) { const d = Math.max(46, Math.min(170, Math.abs(x2 - x1) * .5 + (r1 === r2 ? 40 : 0))); return `M${x1} ${y1}C${x1 + d * r1} ${y1} ${x2 + d * r2} ${y2} ${x2} ${y2}`; }
export function dradenBeeld(D, o = {}) {
  const B = Object.fromEntries(D.blokken.map((b) => [b.id, b])), namen = [];
  const draden = D.draden.map((d) => { const a = B[d.a[0]] && pin(B[d.a[0]], d.a[1]), b = B[d.b[0]] && pin(B[d.b[0]], d.b[1]); if (!a || !b) return null; const p = lus(a, b), aan = o.gekozen === d.id; if (d.naam) namen.push(s('text', { class: 'draadnaam', x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 + 4 }, d.naam));
    return s('g', { 'data-draad': d.id, style: 'cursor:pointer' }, s('path', { d: p, fill: 'none', stroke: 'transparent', 'stroke-width': 18 }), aan && s('path', { d: p, fill: 'none', stroke: 'var(--acc)', 'stroke-width': 11, 'stroke-opacity': .5, 'stroke-linecap': 'round' }), s('path', { d: p, fill: 'none', stroke: '#0b1636', 'stroke-opacity': .22, 'stroke-width': 5, transform: 'translate(0 5)' }), s('path', { d: p, fill: 'none', stroke: `color-mix(in srgb, ${d.kleur} 70%, #0b1020)`, 'stroke-width': 5.4, 'stroke-linecap': 'round' }), s('path', { d: p, fill: 'none', stroke: d.kleur, 'stroke-width': 3.6, 'stroke-linecap': 'round' }), s('path', { d: p, fill: 'none', stroke: '#fff', 'stroke-opacity': .5, 'stroke-width': 1, transform: 'translate(0 -1)' })); });
  const blokken = D.blokken.map((b) => { const H = hoogte(b), aan = o.gekozen === b.id, kl = b.kleur || '#1f86f0';
    const p = (q, i, r) => { const y = KH + i * PH + PH / 2, x = r > 0 ? DW : 0; return s('g', { 'data-pin': q.id, 'data-blok': b.id, style: 'cursor:crosshair' }, s('circle', { cx: x, cy: y, r: 15, fill: 'transparent' }), s('circle', { cx: x, cy: y, r: 6.6, fill: '#dfb75a', stroke: '#8a6a1f', 'stroke-width': 1.4 }), s('circle', { cx: x - 1.4, cy: y - 1.8, r: 2, fill: '#fff', 'fill-opacity': .8 }), s('text', { class: 'pinnaam', x: r > 0 ? DW - 15 : 15, y: y + 4.4, 'text-anchor': r > 0 ? 'end' : 'start' }, kort(q.naam, b.links.length && b.rechts.length ? 11 : 22))); };
    return s('g', { class: 'knoop', 'data-blok': b.id, transform: `translate(${b.x} ${b.y})` }, s('rect', { class: 'vl', width: DW, height: H, rx: 18, filter: 'url(#sch)' }), s('path', { d: `M0 18A18 18 0 0 1 18 0H${DW - 18}A18 18 0 0 1 ${DW} 18V${KH - 7}H0z`, fill: kl }), s('path', { d: `M0 18A18 18 0 0 1 18 0H${DW - 18}A18 18 0 0 1 ${DW} 18V${KH - 7}H0z`, fill: 'url(#glim)' }), s('rect', { x: .7, y: .7, width: DW - 1.4, height: H - 1.4, rx: 17.3, fill: 'none', stroke: aan ? 'var(--acc)' : 'var(--rb)', 'stroke-width': aan ? 3 : 1.3 }),
      s('text', { x: DW / 2, y: 24, 'text-anchor': 'middle', style: 'font:650 14.5px Inter;fill:#fff;paint-order:stroke;stroke:rgba(0,0,0,.28);stroke-width:2px' }, kort(b.naam, 21)), b.links.map((q, i) => p(q, i, -1)), b.rechts.map((q, i) => p(q, i, 1))); });
  const xs = D.blokken.length ? D.blokken : [{ x: 0, y: 0, links: [], rechts: [] }], x0 = Math.min(...xs.map((b) => b.x)), y0 = Math.min(...xs.map((b) => b.y));
  return { el: s('g', {}, draden, blokken, namen), vak: [x0 - 60, y0 - 40, Math.max(...xs.map((b) => b.x)) + DW - x0 + 120, Math.max(...xs.map((b) => b.y + hoogte(b))) - y0 + 80] };
}
export const beeldVan = (st) => (st.soort === 'boom' ? boomBeeld(st.data, { breed: true }) : dradenBeeld(st.data));
export function mini(st) { const { el, vak } = beeldVan(st); return s('svg', { viewBox: vak.join(' '), 'aria-hidden': 'true' }, schaduw(), el); }

// ---------- schuiven en zoomen (muis, vingers, wieltje) ----------
export function tekenveld(maak, opKlik, extra = {}) {
  const svg = s('svg', { role: 'group', 'aria-label': 'Diagram' }), laag = s('g'); svg.append(schaduw(), laag); let z = 1, X = 0, Y = 0, vak;
  const zet = () => laag.setAttribute('transform', `translate(${X} ${Y}) scale(${z})`);
  const teken = () => { const b = maak((n) => { if (!schoof) opKlik?.(n, bord); }); vak = b.vak; laag.replaceChildren(b.el); };
  const pas = () => { const r = bord.getBoundingClientRect(), t = extra.gereed ? 66 : 14; if (!r.width) return; const br = r.width - 28, hg = r.height - t - 62; z = Math.min(1.25, Math.min(br / vak[2], hg / vak[3])); const min = r.width < 600 ? .7 : .5; const lang = z < min; if (lang) z = min; X = lang && vak[2] * z > br ? 14 - vak[0] * z : (r.width - vak[2] * z) / 2 - vak[0] * z; Y = lang && vak[3] * z > hg ? t - vak[1] * z : t + (hg - vak[3] * z) / 2 - vak[1] * z; zet(); };
  const zoom = (f, cx, cy) => { const r = svg.getBoundingClientRect(); cx ??= r.width / 2; cy ??= r.height / 2; const n = Math.max(.2, Math.min(2.6, z * f)); X = cx - ((cx - X) * n) / z; Y = cy - ((cy - Y) * n) / z; z = n; zet(); };
  const naar = (e) => { const r = svg.getBoundingClientRect(); return [(e.clientX - r.left - X) / z, (e.clientY - r.top - Y) / z]; };
  svg.addEventListener('wheel', (e) => { e.preventDefault(); const r = svg.getBoundingClientRect(); if (e.ctrlKey || Math.abs(e.deltaY) > 40 && !e.deltaX) zoom(Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0016)), e.clientX - r.left, e.clientY - r.top); else { X -= e.deltaX; Y -= e.deltaY; zet(); } }, { passive: false });
  const v = new Map(); let schoof = false, afstand = 0, eigen = null;
  svg.addEventListener('pointerdown', (e) => { schoof = false; if (extra.neer?.(e, naar(e))) { eigen = e.pointerId; svg.setPointerCapture(e.pointerId); return; } v.set(e.pointerId, [e.clientX, e.clientY]); if (v.size === 2) { const [a, b] = [...v.values()]; afstand = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
  svg.addEventListener('pointermove', (e) => { if (eigen === e.pointerId) return extra.schuif?.(e, naar(e)); const o = v.get(e.pointerId); if (!o) return; const n = [e.clientX, e.clientY]; if (v.size === 1) { if (!schoof && Math.hypot(n[0] - o[0], n[1] - o[1]) < 5) return; if (!schoof) { schoof = true; svg.setPointerCapture(e.pointerId); } X += n[0] - o[0]; Y += n[1] - o[1]; zet(); v.set(e.pointerId, n); } else { schoof = true; v.set(e.pointerId, n); const [a, b] = [...v.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), r = svg.getBoundingClientRect(); zoom(d / (afstand || d), (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top); afstand = d; } });
  const op = (e) => { if (eigen === e.pointerId) { eigen = null; extra.los?.(e, naar(e)); return; } if (v.delete(e.pointerId) && !schoof && e.type === 'pointerup' && e.target === svg) extra.leeg?.(); }; svg.addEventListener('pointerup', op); svg.addEventListener('pointercancel', op);
  const bord = h('div', { class: 'glas bord' }, svg, extra.gereed && h('div', { class: 'gereed' }, extra.gereed), h('div', { class: 'zoom' }, knop('', 'min', () => zoom(.8), '', { 'aria-label': 'Uitzoomen' }), knop('', 'plus', () => zoom(1.25), '', { 'aria-label': 'Inzoomen' }), knop('', 'pas', pas, '', { 'aria-label': 'Alles in beeld' })), extra.paneel);
  teken(); requestAnimationFrame(pas); bord.teken = teken; bord.pas = pas; bord.laag = laag; bord.midden = () => { const r = svg.getBoundingClientRect(); return [(r.width / 2 - X) / z, (r.height / 2 - Y) / z]; }; return bord;
}

// ---------- opslaan als plaatje ----------
async function plaatje(st) {
  const { el, vak } = beeldVan(st), st2 = getComputedStyle(document.documentElement), v = (n) => st2.getPropertyValue(n).trim(), W = Math.ceil(vak[2]), H = Math.ceil(vak[3]);
  const svg = s('svg', { xmlns: 'http://www.w3.org/2000/svg', viewBox: vak.join(' '), width: W * 2, height: H * 2, style: `--inkt:${v('--inkt')};--stil:${v('--stil')};--zacht:${v('--zacht')};--dicht:${v('--dicht')};--rb:${v('--rb')};--acc:${v('--acc')};--goed:${v('--goed')};--fout:${v('--fout')};--halo:${v('--halo')}` }, s('style', {}, 'text{font-family:Inter,Arial,sans-serif}.nm{font-weight:630;font-size:14px;fill:var(--inkt)}.sb{font-size:12.5px;fill:var(--stil)}.vl{fill:var(--dicht)}.draadnaam{font:570 12.5px Inter,Arial;fill:var(--inkt);text-anchor:middle;paint-order:stroke;stroke:var(--halo);stroke-width:5px}.pinnaam{font:540 12px monospace;fill:var(--zacht)}'), schaduw(), s('rect', { x: vak[0], y: vak[1], width: vak[2], height: vak[3], fill: v('--bg') }), el);
  const u = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' })), im = new Image(); await new Promise((ok, mis) => { im.onload = ok; im.onerror = mis; im.src = u; });
  const c = h('canvas', { width: W * 2, height: H * 2 }); c.getContext('2d').drawImage(im, 0, 0); URL.revokeObjectURL(u); c.toBlob((b) => { const a = h('a', { href: URL.createObjectURL(b), download: st.naam.replace(/[^\w -]/g, '') + '.png' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3e3); });
}

// ---------- blokken om mee te beginnen ----------
const pn = (l) => l.map((n) => ({ id: uid(), naam: n }));
const SJABLOON = {
  'ESP32-S3': () => ({ kleur: '#1f9d57', links: pn(['3V3', 'GND', 'IO4', 'IO5', 'IO6', 'IO7', 'IO8', 'IO9']), rechts: pn(['5V', 'GND', 'IO10', 'IO11', 'IO12', 'IO13', 'IO14', 'IO38']) }), 'Scherm (SPI)': () => ({ kleur: '#1b2233', links: pn(['VCC', 'GND', 'SCK', 'MOSI', 'CS', 'DC', 'RST', 'BL']), rechts: [] }), 'Sensor (I2C)': () => ({ kleur: '#8a5cf0', links: pn(['VCC', 'GND', 'SDA', 'SCL']), rechts: [] }), Voeding: () => ({ kleur: '#e5383b', links: [], rechts: pn(['+5V', 'GND']) }), 'Ledstrip': () => ({ kleur: '#d24a9a', links: pn(['5V', 'DIN', 'GND']), rechts: pn(['5V', 'DOUT', 'GND']) }),
  'Switch, 8 poorten': () => ({ kleur: '#1f86f0', links: pn(['poort 1', 'poort 2', 'poort 3', 'poort 4']), rechts: pn(['poort 5', 'poort 6', 'poort 7', 'poort 8']) }), Router: () => ({ kleur: '#1f86f0', links: pn(['WAN']), rechts: pn(['LAN 1', 'LAN 2', 'LAN 3', 'LAN 4']) }), Apparaat: () => ({ kleur: '#7d889e', links: pn(['LAN']), rechts: [] }), 'Leeg blok': () => ({ kleur: '#7d889e', links: pn(['1']), rechts: pn(['2']) }),
};
export const begin = { boom: (naam) => ({ id: uid(), naam, sub: '', kleur: '#1f86f0', kids: [] }), draden: () => ({ blokken: [], draden: [] }) };
const kleurkiezer = (nu, zet) => h('div', { class: 'kleuren', role: 'group', 'aria-label': 'Kleur' }, KLEUREN.map(([k, n]) => h('button', { type: 'button', style: { '--k': k }, 'aria-label': n, 'aria-pressed': k === nu, onclick: () => zet(k) })));
const veld = (naam, inp) => h('label', { class: 'veld' }, naam, inp);

export function bewerker(st, ga) {
  let gekozen = null, terug = [], vooruit = [], t = 0, slepen = null; const D = () => st.data;
  const status = h('span', { class: 'stil', role: 'status' }, 'Bewaard'), pan = h('div', { class: 'eigen', hidden: true });
  const bewaar = () => { status.textContent = 'Bewaren…'; clearTimeout(t); t = setTimeout(async () => { try { await api('stuk/' + st.id, 'PUT', { soort: st.soort, naam: st.naam, data: st.data }); st.bij = new Date().toISOString(); status.textContent = 'Bewaard'; } catch (e) { status.textContent = 'Niet bewaard'; meld(e.message, 'Opnieuw', bewaar); } }, 500); };
  const vast = () => { terug.push(JSON.stringify(st.data)); if (terug.length > 60) terug.shift(); vooruit = []; }, na = () => { bord.teken(); paneel(); bewaar(); };
  const doe = (f) => { vast(); f(); na(); };
  const keer = (a, b) => { if (!a.length) return; b.push(JSON.stringify(st.data)); st.data = JSON.parse(a.pop()); gekozen = null; na(); };
  const zoekBoom = (id, n = D(), ouder = null) => { if (n.id === id) return [n, ouder]; for (const k of n.kids) { const r = zoekBoom(id, k, n); if (r) return r; } return null; };
  const kies = (id) => { gekozen = id; bord.teken(); paneel(); };

  function paneel() {
    pan.replaceChildren(); pan.hidden = !gekozen; if (!gekozen) return;
    const typ = (inp, f) => { let eerste = true; inp.addEventListener('input', () => { if (eerste) { vast(); eerste = false; } f(inp.value); bord.teken(); bewaar(); }); return inp; };
    const dicht = h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } });
    if (st.soort === 'boom') {
      const r = zoekBoom(gekozen); if (!r) { gekozen = null; return paneel(); } const [n, o] = r, i = o ? o.kids.indexOf(n) : 0;
      dicht.append(h('h2', {}, 'Onderdeel'), knop('', 'sluit', () => kies(null), 'klein', { 'aria-label': 'Sluiten' }));
      const nieuw = (waar) => doe(() => { const k = begin.boom('Nieuw'); k.kleur = n.kleur; waar === 'onder' ? (n.kids.push(k), (n.dicht = false)) : o.kids.splice(i + 1, 0, k); gekozen = k.id; setTimeout(() => pan.querySelector('input')?.select(), 30); });
      pan.append(dicht, veld('Naam', typ(h('input', { type: 'text', value: n.naam, maxlength: 60 }), (v) => (n.naam = v))), veld('Extra regel', typ(h('input', { type: 'text', value: n.sub || '', maxlength: 60, placeholder: 'Bijvoorbeeld een adres' }), (v) => (n.sub = v))), kleurkiezer(n.kleur, (k) => doe(() => (function verf(x) { x.kleur = k; x.kids.forEach(verf); })(n))),
        h('div', { style: { display: 'grid', gap: '8px' } }, knop('Eronder toevoegen', 'plus', () => nieuw('onder'), 'hoofd'), o && knop('Ernaast toevoegen', 'plus', () => nieuw('naast'))),
        h('div', { style: { display: 'flex', gap: '8px' } }, o && knop('', 'op', () => i > 0 && doe(() => o.kids.splice(i - 1, 0, o.kids.splice(i, 1)[0])), '', { 'aria-label': 'Omhoog', disabled: i === 0 }), o && knop('', 'neer', () => doe(() => o.kids.splice(i + 1, 0, o.kids.splice(i, 1)[0])), '', { 'aria-label': 'Omlaag', disabled: i === o.kids.length - 1 }), n.kids.length > 0 && knop(n.dicht ? 'Uitklappen' : 'Inklappen', null, () => doe(() => (n.dicht = !n.dicht))), o && knop('', 'weg', () => { doe(() => { o.kids.splice(i, 1); gekozen = o.id; }); meld(`${n.naam} verwijderd`, 'Ongedaan maken', () => keer(terug, vooruit)); }, 'fout', { 'aria-label': 'Verwijderen' })));
    } else {
      const b = D().blokken.find((x) => x.id === gekozen), d = D().draden.find((x) => x.id === gekozen); if (!b && !d) { gekozen = null; return paneel(); }
      dicht.append(h('h2', {}, b ? 'Blok' : 'Draad'), knop('', 'sluit', () => kies(null), 'klein', { 'aria-label': 'Sluiten' })); pan.append(dicht);
      const weg = () => { doe(() => { if (b) { D().blokken = D().blokken.filter((x) => x !== b); D().draden = D().draden.filter((x) => x.a[0] !== b.id && x.b[0] !== b.id); } else D().draden = D().draden.filter((x) => x !== d); gekozen = null; }); meld(b ? 'Blok verwijderd' : 'Draad verwijderd', 'Ongedaan maken', () => keer(terug, vooruit)); };
      if (b) { const pinnen = (kant) => typ(h('textarea', { rows: Math.min(8, Math.max(3, b[kant].length + 1)), class: 'mono', style: { fontSize: '13px' } }, b[kant].map((p) => p.naam).join('\n')), (v) => { const r = v.split('\n').map((x) => x.trim()); while (r.length && !r[r.length - 1]) r.pop(); b[kant] = r.slice(0, 40).map((x, i) => ({ id: b[kant][i]?.id || uid(), naam: x })); D().draden = D().draden.filter((q) => [q.a, q.b].every(([bl, p]) => bl !== b.id || b.links.some((y) => y.id === p) || b.rechts.some((y) => y.id === p))); });
        pan.append(veld('Naam', typ(h('input', { type: 'text', value: b.naam, maxlength: 40 }), (v) => (b.naam = v))), veld('Pinnen links, één per regel', pinnen('links')), veld('Pinnen rechts, één per regel', pinnen('rechts')), kleurkiezer(b.kleur, (k) => doe(() => (b.kleur = k))), h('div', { style: { display: 'flex', gap: '8px' } }, knop('Kopie', 'kopie', () => doe(() => { const c = { ...structuredClone(b), id: uid(), x: b.x + 30, y: b.y + 30 }; c.links = pn(b.links.map((p) => p.naam)); c.rechts = pn(b.rechts.map((p) => p.naam)); D().blokken.push(c); gekozen = c.id; })), knop('Verwijderen', 'weg', weg, 'fout'))); }
      else { const nm = ([bl, p]) => { const x = D().blokken.find((y) => y.id === bl); return `${x.naam}: ${[...x.links, ...x.rechts].find((q) => q.id === p)?.naam}`; }; pan.append(h('p', { class: 'zacht' }, nm(d.a), h('br'), nm(d.b)), veld('Tekst bij de draad', typ(h('input', { type: 'text', value: d.naam || '', maxlength: 40, placeholder: 'Bijvoorbeeld 5V of CAT6' }), (v) => (d.naam = v))), kleurkiezer(d.kleur, (k) => doe(() => (d.kleur = k))), knop('Verwijderen', 'weg', weg, 'fout')); }
    }
  }
  const extra = { paneel: pan, leeg: () => gekozen && kies(null),
    neer(e, [x, y]) { if (st.soort !== 'draden' || e.button > 0) return false; const p = e.target.closest('[data-pin]'), dr = e.target.closest('[data-draad]'), b = e.target.closest('[data-blok]');
      if (p) { const bl = D().blokken.find((q) => q.id === p.dataset.blok); slepen = { van: [bl.id, p.dataset.pin], p: pin(bl, p.dataset.pin), lijn: s('path', { fill: 'none', stroke: 'var(--acc)', 'stroke-width': 4, 'stroke-dasharray': '2 9', 'stroke-linecap': 'round' }) }; bord.laag.append(slepen.lijn); return true; }
      if (b) { const bl = D().blokken.find((q) => q.id === b.dataset.blok); slepen = { bl, dx: x - bl.x, dy: y - bl.y, los: false }; return true; }
      if (dr) { slepen = { draad: dr.dataset.draad }; return true; } return false; },
    schuif(e, [x, y]) { if (!slepen) return; if (slepen.lijn) slepen.lijn.setAttribute('d', lus(slepen.p, [x, y, -slepen.p[2]])); else if (slepen.bl) { const nx = Math.round((x - slepen.dx) / 10) * 10, ny = Math.round((y - slepen.dy) / 10) * 10; if (nx === slepen.bl.x && ny === slepen.bl.y) return; if (!slepen.los) { vast(); slepen.los = true; } slepen.bl.x = nx; slepen.bl.y = ny; bord.teken(); } },
    los(e, [x, y]) { const q = slepen; slepen = null; if (!q) return; if (q.lijn) { q.lijn.remove(); let best = null, af = 26; for (const b of D().blokken) for (const p of [...b.links, ...b.rechts]) { const c = pin(b, p.id), d = Math.hypot(c[0] - x, c[1] - y); if (d < af && p.id !== q.van[1]) { af = d; best = [b.id, p.id]; } }
      if (best && !D().draden.some((d) => [d.a, d.b].some((z) => z[1] === best[1]) && [d.a, d.b].some((z) => z[1] === q.van[1]))) doe(() => { const n = (([b, p]) => { const z = D().blokken.find((y) => y.id === b); return [...z.links, ...z.rechts].find((y) => y.id === p)?.naam || ''; })(q.van); const d = { id: uid(), a: q.van, b: best, kleur: /gnd|^-/i.test(n) ? '#1b2233' : /5v|3v3|vcc|\+/i.test(n) ? '#e5383b' : '#1f86f0', naam: '' }; D().draden.push(d); gekozen = d.id; }); }
      else if (q.bl) { if (q.los) bewaar(); kies(q.bl.id); } else if (q.draad) kies(q.draad); } };
  const naam = h('input', { type: 'text', value: st.naam, maxlength: 80, 'aria-label': 'Naam van het diagram', style: { width: '230px', background: 'var(--dicht)', fontWeight: 640 }, oninput: (e) => { st.naam = e.target.value; bewaar(); } });
  const voegToe = st.soort === 'draden' && h('select', { 'aria-label': 'Blok toevoegen', style: { width: '190px', background: 'var(--dicht)', fontWeight: 590, borderRadius: '99px' }, onchange: (e) => { const n = e.target.value; e.target.value = ''; if (!n) return; doe(() => { const [x, y] = bord.midden(), v = D().blokken.length * 24 % 120, b = { id: uid(), naam: n, x: Math.round((x - DW / 2 + v) / 10) * 10, y: Math.round((y - 100 + v) / 10) * 10, ...SJABLOON[n]() }; D().blokken.push(b); gekozen = b.id; }); } }, h('option', { value: '' }, 'Blok toevoegen'), Object.keys(SJABLOON).map((n) => h('option', { value: n }, n)));
  extra.gereed = [knop('', 'terug', () => ga('/diagrammen'), '', { 'aria-label': 'Terug naar alle diagrammen' }), naam, voegToe, knop('', 'terugzet', () => keer(terug, vooruit), '', { 'aria-label': 'Ongedaan maken' }), knop('Als plaatje', 'laad', () => plaatje(st).catch(() => meld('Het plaatje maken lukte niet.'))), knop('', 'weg', () => vraag(`"${st.naam}" verwijderen?`, 'Het diagram is daarna echt weg.', 'Verwijderen', async () => { await api('stuk/' + st.id, 'DELETE'); S.stukken = S.stukken.filter((x) => x.id !== st.id); ga('/diagrammen'); }), 'fout', { 'aria-label': 'Diagram verwijderen' }), h('span', { class: 'knop', style: { pointerEvents: 'none' } }, status)];
  const bord = tekenveld((k) => (st.soort === 'boom' ? boomBeeld(D(), { klik: k, gekozen, breed: true }) : dradenBeeld(D(), { gekozen })), (n) => kies(n.id), extra);
  bord.toets = (e) => { if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? keer(vooruit, terug) : keer(terug, vooruit); } else if ((e.key === 'Delete' || e.key === 'Backspace') && gekozen) { e.preventDefault(); pan.querySelector('.fout')?.click(); } else if (e.key === 'Escape') kies(null); };
  return bord;
}

// ---------- echte voorbeelden om mee te starten ----------
export function voorbeeldSchema() { // een ESP32 met scherm, accu en leds
  const e = { id: 'esp', naam: 'ESP32-S3', x: 0, y: 0, kleur: '#1f9d57', links: [['a4', 'IO4'], ['a38', 'IO38'], ['a6', 'IO6'], ['a8', 'IO8']].map(([id, naam]) => ({ id, naam })), rechts: [['b12', 'IO12'], ['b11', 'IO11'], ['b10', 'IO10'], ['b14', 'IO14'], ['b9', 'IO9'], ['b2', 'IO2'], ['b42', 'IO42']].map(([id, naam]) => ({ id, naam })) };
  const b = (id, naam, x, y, kleur, l, kant = 'links') => ({ id, naam, x, y, kleur, links: kant === 'links' ? l.map((n) => ({ id: id + n, naam: n })) : [], rechts: kant === 'rechts' ? l.map((n) => ({ id: id + n, naam: n })) : [] }), d = (a, c, kleur, naam = '') => ({ id: uid(), a: ['esp', a], b: c, kleur, naam });
  return { blokken: [e, b('sch', 'Rond scherm', 380, -60, '#1b2233', ['SCK', 'MOSI', 'CS', 'DC', 'RST']), b('mot', 'Motorsensor', 380, 190, '#8a5cf0', ['SCK', 'CS']), b('bat', 'Accu, spanningsdeler', -390, -90, '#e5383b', ['ADC'], 'rechts'), b('led', 'Ring met 8 leds', -390, 40, '#d24a9a', ['DIN'], 'rechts'), b('tik', 'Aanraaklaag', -390, 170, '#1f86f0', ['SDA', 'SCL'], 'rechts')],
    draden: [d('b12', ['sch', 'schSCK'], '#e8b500'), d('b11', ['sch', 'schMOSI'], '#1f86f0'), d('b10', ['sch', 'schCS'], '#f08a24'), d('b14', ['sch', 'schDC'], '#1f9d57'), d('b9', ['sch', 'schRST'], '#f4f6fb'), d('b2', ['mot', 'motSCK'], '#e8b500'), d('b42', ['mot', 'motCS'], '#f08a24'), d('a4', ['bat', 'batADC'], '#e5383b'), d('a38', ['led', 'ledDIN'], '#d24a9a'), d('a6', ['tik', 'tikSDA'], '#1f86f0'), d('a8', ['tik', 'tikSCL'], '#e8b500')] };
}
export function voorbeeldSystemen() { // per server een eigen tak: elke server staat los
  return { id: uid(), naam: 'Mijn systemen', sub: 'alles wat draait', kleur: '#1f86f0', los: true, kids: [...(S.stand?.servers || [])].sort((a, b) => (b.id === thuis()?.id) - (a.id === thuis()?.id)).map((v) => { const g = {}; v.gasten.filter((x) => x.aan).forEach((x) => (g[groepVan(x, v.id)] ||= []).push(x));
    return { id: uid(), naam: serverNaam(v), sub: v.ip || '', kleur: GK.Proxmox, kids: Object.entries(g).map(([n, l]) => ({ id: uid(), naam: n, sub: '', kleur: GK[n], kids: l.map((x) => ({ id: uid(), naam: mooi(x.naam), sub: x.ip || '', kleur: GK[n], kids: [] })) })) }; }) };
}
// Netwerkdiagram uit de echte gegevens van UniFi: elk kastje een blok, elke gebruikte poort een kabel.
export function voorbeeldNetwerk() {
  const net = S.stand.net, blokken = [], draden = [], K = { gateway: '#1f86f0', switch: '#5b6cf0', wifi: '#16a5b5' }, KOL = 330, kaal = (n) => n.replace(/ \(8 Ports\)/, '');
  const blok = (naam, x, y, kleur, links, rechts = []) => { const b = { id: uid(), naam, x, y, kleur, links: pn(links), rechts: pn(rechts) }; blokken.push(b); return b; };
  const kabel = (a, p, b, q, kleur, naam = '') => draden.push({ id: uid(), a: [a.id, p.id], b: [b.id, q.id], kleur, naam });
  const mens = (k) => (/^ec:b5:fa/i.test(k.mac) ? `Hue-bridge ${k.ip.replace(/^.*\./, '.')}` : k.naam); // UniFi kent van de Hue-bridges alleen het nummer
  let onder = 0, server;
  const plaats = (a, kol) => { // eerst alles wat eraan hangt, daarna het kastje zelf in het midden ervan
    const op = a.poorten.filter((p) => p.aan && !p.wan), wifi = net.klanten.filter((k) => !k.draad && k.aan === a.mac).length, gw = a.soort === 'gateway', b = blok(kaal(a.naam), kol * KOL, 0, K[a.soort], [gw ? 'WAN' : 'LAN'], a.soort === 'wifi' ? [`${wifi} op wifi`] : []), start = onder, hier = [];
    if (a.soort !== 'wifi') for (const p of op) {
      const dev = net.apparaten.find((x) => x.boven === a.mac && x.bovenpoort === p.nr), l = net.klanten.filter((k) => k.draad && k.aan === a.mac && k.poort === p.nr); if (!dev && !l.length) continue;
      const uit = pn([`poort ${p.nr}`])[0]; b.rechts.push(uit); const kleur = p.snel >= 1000 ? '#1f9d57' : '#f08a24';
      if (dev) { const c = plaats(dev, kol + 1); kabel(b, uit, c, c.links[0], kleur); hier.push(c); if (!l.length) continue; }
      const srv = l.some((k) => isServer(k.ip)), c = blok(srv ? serverNaam(thuis()) : l.length > 1 ? `${l.length} apparaten` : mens(l[0]), (kol + 1) * KOL, onder, srv ? GK.Proxmox : '#7d889e', srv ? ['LAN'] : l.length > 1 ? l.map(mens) : ['LAN'], srv ? ['Cloudflare', 'Tailscale'] : []);
      onder += hoogte(c) + 22; if (srv) server = c; hier.push(c); c.links.forEach((q) => kabel(b, uit, c, q, kleur));
    }
    const h = hoogte(b); b.y = hier.length ? Math.round((hier[0].y + hier[hier.length - 1].y + hoogte(hier[hier.length - 1]) - h) / 2) : start; onder = Math.max(onder, b.y + h + 22); return b;
  };
  const w = plaats(net.apparaten.find((a) => a.soort === 'gateway'), 1), i = blok('Internet', 0, w.y, '#1fa28a', [], ['provider']); kabel(i, i.rechts[0], w, w.links[0], '#1f86f0', '');
  const v = S.stand.servers.find((x) => x.id !== thuis()?.id); if (!server) return { blokken, draden };
  // rechts van de server: wat via internet aan elkaar hangt
  const x = Math.max(...blokken.map((b) => b.x)) + KOL, y = server.y, cf = blok('Cloudflare', x + KOL, y, '#f08a24', v ? [`tunnel ${serverNaam(thuis())}`, `tunnel ${serverNaam(v)}`] : ['tunnel']); kabel(server, server.rechts[0], cf, cf.links[0], '#f08a24');
  if (v) { const z = blok(serverNaam(v), x, y + 150, GK.Proxmox, ['Tailscale'], ['Cloudflare', 'vmbr1']), c = blok(`${v.gasten.length} containers`, x + KOL, y + 170, GK.Websites, v.gasten.map((g) => `${mooi(g.naam)} ${(g.ip || '').replace(/^\d+\.\d+\.\d+/, '')}`));
    kabel(server, server.rechts[1], z, z.links[0], '#8a5cf0', 'Tailscale'); kabel(z, z.rechts[0], cf, cf.links[1], '#f08a24'); c.links.forEach((q) => kabel(z, z.rechts[1], c, q, '#1f9d57')); }
  return { blokken, draden };
}
