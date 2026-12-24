// Start de wiki met verzonnen gegevens: npm run demo -> http://localhost:3401 (naam: root, wachtwoord: demo-demo).
// Alles komt in demo/data en wordt bij elke start opnieuw gemaakt. Er staat niets echts in.
const path = require('path'), fs = require('fs');
const DATA = path.join(__dirname, 'data');
fs.rmSync(DATA, { recursive: true, force: true }); fs.mkdirSync(DATA, { recursive: true });
process.env.WIKI_DATA = DATA; process.env.WIKI_SEED_PASSWORD = 'demo-demo'; process.env.PORT ||= '3401';

const G = 1024 ** 3, dag = 86400;
// vmid, naam, titel, groep, logo, cores, geheugen GB, vol, schijf GB, wat het doet, aan
const APPS = [
  [100, 'nodecast', 'NodeCast TV', 'Media', 'nodecast', 2, 2, 0.32, 32, 'Live televisie kijken in de browser, met gids en opnames.', 1],
  [101, 'homeassistant', 'Home Assistant', 'Huis', 'home-assistant', 4, 6, 0.71, 64, 'Lampen, verwarming en sensoren van het hele huis op een plek.', 1],
  [102, 'zipline', 'Zipline', 'Media', 'zipline', 2, 2, 0.44, 40, 'Foto\'s en bestanden delen met een korte link.', 1],
  [104, 'adguard', 'AdGuard Home', 'Netwerk', 'adguard-home', 1, 1, 0.28, 8, 'Houdt reclame en trackers tegen voor alle apparaten thuis.', 1],
  [105, 'docker', 'Docker', 'Beheer', 'docker', 4, 8, 0.39, 60, 'Draait een handvol kleine diensten in containers.', 1],
  [106, 'cloudflare', 'Cloudflare Tunnel', 'Netwerk', 'cloudflare', 1, 1, 0.15, 4, 'Maakt diensten van buiten bereikbaar zonder open poorten.', 1],
  [107, 'termix', 'Termix', 'Beheer', 'termix', 1, 2, 0.36, 10, 'Terminal in de browser voor alle servers.', 1],
  [109, 'bambuddy', 'Bambuddy', 'Huis', 'bambu-lab', 2, 2, 0.51, 24, 'Volgt de 3D-printer en bewaart alle prints.', 1],
  [115, 'mealie', 'Mealie', 'Huis', 'mealie', 2, 2, 0.47, 16, 'Kookboek, weekmenu en boodschappenlijst.', 1],
  [118, 'crafty', 'Crafty Controller', 'Media', 'crafty-controller', 4, 6, 0.55, 32, 'Beheert de Minecraft-server.', 1],
  [121, 'wiki', 'Wiki', 'Beheer', 'wiki', 1, 1, 0.22, 8, 'Deze wiki. Alles over de servers, het netwerk en de auto.', 1],
  [123, 'dashboard', 'Dashboard', 'Beheer', 'dashboard', 2, 2, 0.33, 12, 'Startpagina met live tegels van elke dienst.', 1],
];
const ELDERS = [[201, 'website', 'Clubwebsite', 'Websites', null, 2, 2, 0.41, 20, 'Website met database, draait buiten de deur.', 1], [202, 'teslamate', 'TeslaMate', 'Auto', 'teslamate', 1, 1, 0.24, 10, 'Rit- en laadlogboek van de auto.', 1]];
const ip = (id) => `10.0.0.${id}`, mac = (n) => '02:00:00:00:00:' + n.toString(16).padStart(2, '0');

const store = require('../db'), tab = (s) => store.getTabBySlug(s).id;
store.setSetting('site_title', 'OnyxWiki');
const begin = {};
for (const [id, host, titel, groep, logo, cores, mem, , schijf, doet] of [...APPS, ...ELDERS]) {
  const p = store.createPage(tab('proxmox'), `${titel} (VMID ${id})`, `# ${titel}\n\n## Container\n\n| | |\n|---|---|\n| VMID | ${id} |\n| Hostname | ${host} |\n| IP | ${ip(id)} |\n| Cores | ${cores} |\n| Geheugen | ${mem} GB |\n| Schijf | ${schijf} GB |\n\n## Wat doet het?\n\n${doet}\n\n## Onderhoud\n\nBijwerken gaat met:\n\n\`\`\`bash\napt update && apt upgrade\nsystemctl restart ${host}\n\`\`\`\n\n- [x] Automatisch starten aangezet\n- [x] Back-up elke nacht\n- [ ] Terugzetten een keer geoefend\n\n## Als het niet werkt\n\n1. Kijk of de container draait.\n2. Bekijk het logboek van de dienst.\n3. Zet zo nodig de back-up van vannacht terug.\n`);
  begin[p.slug] = [groep, logo, `https://${host}.example.com`];
}
fs.writeFileSync(path.join(DATA, 'begin.json'), JSON.stringify(begin));
store.createPage(tab('netwerk'), 'Overzicht', '# Overzicht\n\n## Opbouw\n\nInternet komt binnen op de router. Daarachter hangen twee switches en drie wifipunten.\n\n## Adressen\n\n| Reeks | Waarvoor |\n|---|---|\n| 10.0.0.1 tot 99 | vaste apparaten |\n| 10.0.0.100 tot 220 | servers en containers |\n');
store.createPage(tab('tesla'), 'Must have', '# Must have\n\n## Accessoires\n\n- [x] Matten\n- [x] Laadkabel\n- [ ] Zonnescherm\n- [ ] Dashcam-schijf\n');

const gast = ([vmid, naam, , , , cores, mem, vol, schijf, , aan]) => ({ vmid, naam, soort: naam === 'homeassistant' ? 'qemu' : 'lxc', aan: !!aan, cpu: aan ? vol / 9 : 0, cores, mem: vol * mem * G, maxmem: mem * G, schijf: schijf * G * 0.35, maxschijf: schijf * G, op: aan ? 23 * dag + vmid * 97 : 0, mac: mac(vmid), ip: aan ? ip(vmid) : null, brug: 'vmbr0', opslag: 'local-lvm', start: !!aan, extra: [] });
const server = (id, titel, logo, thuis, model, cores, cpu, mem, max, l) => ({ id, titel, logo, thuis, ip: thuis ? '10.0.0.10' : '10.0.1.10', model, cores, cpu, mem: mem * G, maxmem: max * G, schijf: 22 * G, maxschijf: 94 * G, op: 41 * dag, versie: '9.2.2', gasten: l.map(gast), opslag: [{ naam: 'local-lvm', soort: 'lvmthin', vol: 210 * G, totaal: 460 * G }, { naam: 'nas', soort: 'nfs', vol: 1.4 * 1024 * G, totaal: 3.6 * 1024 * G }], bruggen: [{ naam: 'vmbr0', adres: '10.0.0.10', poort: 'eno1' }] });
const kast = (n, naam, model, soort, boven, bovenpoort, poorten) => ({ mac: mac(n), naam, model, soort, ip: `10.0.0.${n}`, aan: true, versie: '7.1.0', op: 36 * dag, boven: boven && mac(boven), bovenpoort, eigenpoort: 1, poorten: Array.from({ length: poorten }, (_, i) => ({ nr: i + 1, naam: `Port ${i + 1}`, aan: i < poorten - 2, snel: i < poorten - 2 ? (i % 4 === 3 ? 100 : 1000) : 0, poe: soort === 'switch' && i > 1 && i < 5 ? 4.2 : null, wan: soort === 'gateway' && i === 0, op: soort !== 'gateway' && i === 0 })) });
const DRAAD = [['Proxmox', 10, 1, 3], ['NAS', 11, 1, 4], ['Televisie', 21, 2, 3], ['Spelcomputer', 22, 2, 4], ['Printer', 23, 2, 5], ['Werkplek', 24, 3, 3], ['Hue-bridge', 25, 3, 4]];
const WIFI = ['Telefoon', 'Laptop', 'Tablet', 'Keukenspeaker', 'Deurbel', 'Thermostaat', '3D-printer', 'Robotstofzuiger', 'Horloge', 'E-reader', 'Wasmachine', 'Slimme stekker', 'Weerstation', 'Babyfoon'];
const net = { apparaten: [kast(1, 'Router', 'UDM', 'gateway', null, null, 8), kast(2, 'Switch woonkamer', 'USW-8', 'switch', 1, 5, 8), kast(3, 'Switch studeerkamer', 'USW-8', 'switch', 1, 2, 8), kast(4, 'Wifi beneden', 'U6', 'wifi', 2, 2, 1), kast(5, 'Wifi boven', 'U6', 'wifi', 3, 2, 1)],
  klanten: [...APPS.map(([n, naam]) => ({ mac: mac(n), naam, ip: ip(n), draad: true, aan: mac(1), poort: 3, wifi: null, signaal: null, op: 9 * dag })), ...DRAAD.map(([naam, n, aan, poort]) => ({ mac: mac(n), naam, ip: ip(n), draad: true, aan: mac(aan), poort, wifi: null, signaal: null, op: 9 * dag })), ...WIFI.map((naam, i) => ({ mac: mac(40 + i), naam, ip: ip(40 + i), draad: false, aan: mac(4 + (i % 2)), poort: null, wifi: 'Thuis', signaal: -42 - i * 2, op: 3600 * (i + 2) }))] };
fs.writeFileSync(path.join(DATA, 'nieuw-stand.json'), JSON.stringify({ at: Date.now(), fout: [], net, servers: [server('thuis', 'Thuisserver', 'proxmox', true, 'Intel Core i5-12400', 12, 0.07, 16.4, 31, APPS), server('cloud', 'Hetzner', 'hetzner', false, 'AMD EPYC', 4, 0.09, 2.1, 7.6, ELDERS)] }));

require('../server');
