#!/usr/bin/env python3
"""Leest elke minuut mee bij Proxmox en (als je dat hebt) UniFi en stuurt een samenvatting naar de wiki. Alleen lezen.
Instellingen: meelezer.json naast dit bestand, of het pad in MEELEZER. Zie meelezer.voorbeeld.json en docs/zelf-hosten.md."""
import http.cookiejar, json, os, re, ssl, subprocess, sys, time, urllib.parse, urllib.request
C = json.load(open(os.environ.get('MEELEZER') or os.path.join(os.path.dirname(os.path.abspath(__file__)), 'meelezer.json')))
SRV = {s['id']: s for s in C['servers']}
WIKI = os.environ.get('WIKI', C['wiki']).rstrip('/') + '/api/stand'
CTX = ssl._create_unverified_context()   # Proxmox en UniFi hebben thuis een eigen certificaat; gebruik dit alleen op je eigen netwerk of door een tunnel
tunnel = None

def tunnel_open(doel):   # doel: argumenten voor ssh, bijvoorbeeld ["-L", "127.0.0.1:18006:10.0.0.2:8006", "root@10.0.0.1"]
    global tunnel
    if tunnel is None or tunnel.poll() is not None:
        tunnel = subprocess.Popen(['ssh', '-N', '-o', 'BatchMode=yes', '-o', 'ExitOnForwardFailure=yes', '-o', 'ServerAliveInterval=30', *doel], stdin=subprocess.DEVNULL)
        time.sleep(3)

def pve(n, pad):
    r = urllib.request.Request(SRV[n]['adres'].rstrip('/') + '/api2/json' + pad, headers={'Authorization': 'PVEAPIToken=' + SRV[n]['token']})
    return json.load(urllib.request.urlopen(r, context=CTX, timeout=12))['data']

def server(n):
    st, alles = pve(n, f'/nodes/{n}/status'), pve(n, '/cluster/resources')
    gasten = []
    for g in alles:
        if g['type'] not in ('lxc', 'qemu'): continue
        try: c = pve(n, f"/nodes/{n}/{g['type']}/{g['vmid']}/config")
        except Exception: c = {}
        net = c.get('net0', ''); mac = re.search(r'([0-9A-Fa-f]{2}(?::[0-9A-Fa-f]{2}){5})', net); ip = re.search(r'ip=(\d+\.\d+\.\d+\.\d+)', net); br = re.search(r'bridge=(\w+)', net)
        rf = re.match(r'([^:]+):.*?size=(\w+)', c.get('rootfs') or c.get('scsi0') or c.get('virtio0') or c.get('sata0') or '')
        gasten.append({'vmid': g['vmid'], 'naam': g['name'], 'soort': g['type'], 'aan': g['status'] == 'running', 'cpu': round(g.get('cpu', 0), 4), 'cores': g.get('maxcpu', 0),
                       'mem': g.get('mem', 0), 'maxmem': g.get('maxmem', 0), 'schijf': g.get('disk', 0), 'maxschijf': g.get('maxdisk', 0), 'op': g.get('uptime', 0),
                       'mac': mac[1].lower() if mac else None, 'ip': ip[1] if ip else None, 'brug': br[1] if br else None, 'opslag': rf[1] if rf else None, 'start': bool(c.get('onboot')),
                       'extra': [k for k in ('videokaart',) if any('dri' in str(v) for q, v in c.items() if q.startswith('dev'))] + (['usb'] if any(q.startswith('usb') for q in c) else [])})
    opslag = [{'naam': o['storage'], 'soort': o.get('plugintype'), 'vol': o.get('disk', 0), 'totaal': o.get('maxdisk', 0)} for o in alles if o['type'] == 'storage' and o.get('maxdisk')]
    bruggen = [{'naam': b['iface'], 'adres': b.get('address'), 'poort': b.get('bridge_ports') or None} for b in pve(n, f'/nodes/{n}/network') if b.get('type') == 'bridge']
    s = SRV[n]
    return {'id': n, 'titel': s.get('titel'), 'logo': s.get('logo'), 'thuis': bool(s.get('thuis')), 'ip': s.get('ip') or urllib.parse.urlparse(s['adres']).hostname, 'model': re.sub(r'\((?:R|TM)\)|CPU|Processor', '', st['cpuinfo']['model']).replace('  ', ' ').strip(), 'cores': st['cpuinfo']['cpus'], 'cpu': round(next((x.get('cpu', 0) for x in alles if x['type'] == 'node' and x['node'] == n), st['cpu']), 4),
            'mem': st['memory']['used'], 'maxmem': st['memory']['total'], 'schijf': st['rootfs']['used'], 'maxschijf': st['rootfs']['total'], 'op': st['uptime'],
            'versie': st['pveversion'].split('/')[1], 'gasten': sorted(gasten, key=lambda g: g['vmid']), 'opslag': opslag, 'bruggen': bruggen}

class Unifi:
    def __init__(self): self.o = None
    def login(self):
        u = C['unifi']
        self.o = urllib.request.build_opener(urllib.request.HTTPSHandler(context=CTX), urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
        self.o.open(urllib.request.Request(u['adres'].rstrip('/') + '/api/auth/login', json.dumps({'username': u['gebruiker'], 'password': u['wachtwoord']}).encode(), {'Content-Type': 'application/json'}), timeout=10)
    def haal(self, wat):
        return json.load(self.o.open(C['unifi']['adres'].rstrip('/') + '/proxy/network/api/s/default/' + wat, timeout=15))['data']
    def stand(self):
        for poging in (0, 1):
            try:
                if self.o is None: self.login()
                d, s = self.haal('stat/device'), self.haal('stat/sta'); break
            except Exception:
                self.o = None
                if poging: raise
        app = []
        for x in d:
            u = x.get('uplink') or {}
            app.append({'mac': x['mac'], 'naam': x.get('name') or x['model'], 'model': x['model'], 'soort': {'udm': 'gateway', 'usw': 'switch', 'uap': 'wifi'}.get(x['type'], x['type']), 'ip': urllib.parse.urlparse(C['unifi']['adres']).hostname if x['type'] == 'udm' else x['ip'],
                        'aan': x['state'] == 1, 'versie': x.get('version'), 'op': x.get('uptime', 0), 'boven': u.get('uplink_mac'), 'bovenpoort': u.get('uplink_remote_port'), 'eigenpoort': u.get('port_idx') or u.get('num_port'),
                        'poorten': [{'nr': p['port_idx'], 'naam': p.get('name'), 'aan': bool(p.get('up')), 'snel': p.get('speed', 0), 'poe': float(p.get('poe_power') or 0) if p.get('port_poe') else None, 'wan': bool(p.get('network_name', '').startswith('wan') or p.get('is_uplink') and x['type'] == 'udm'), 'op': bool(p.get('is_uplink'))} for p in x.get('port_table', [])]})
        klant = [{'mac': k['mac'], 'naam': k.get('name') or k.get('hostname') or k.get('oui') or 'Onbekend', 'ip': k.get('ip') or k.get('last_ip'), 'draad': bool(k.get('is_wired')), 'aan': k.get('sw_mac') if k.get('is_wired') else k.get('ap_mac'),
                  'poort': k.get('sw_port') if k.get('is_wired') else None, 'wifi': k.get('essid'), 'signaal': k.get('signal'), 'op': k.get('uptime', 0)} for k in s]
        return {'apparaten': app, 'klanten': klant}

def ronde(uni):
    stand, fout = {'at': int(time.time() * 1000), 'servers': []}, []
    for n in SRV:
        try:
            if SRV[n].get('ssh'): tunnel_open(SRV[n]['ssh'])
            stand['servers'].append(server(n))
        except Exception as e: fout.append(f'{n}: {type(e).__name__}')
    try:
        if C.get('unifi'): stand['net'] = uni.stand()
    except Exception as e: fout.append(f'unifi: {type(e).__name__}')
    ip = {k['mac'].lower(): k['ip'] for k in stand.get('net', {}).get('klanten', []) if k['ip']}
    for s in stand['servers']:
        for g in s['gasten']:
            g['ip'] = g['ip'] or ip.get(g['mac'])
            if not g['ip'] and g['aan'] and g['soort'] == 'lxc':
                try: g['ip'] = next((i['inet'].split('/')[0] for i in pve(s['id'], f"/nodes/{s['id']}/lxc/{g['vmid']}/interfaces") if i['name'] == 'eth0' and i.get('inet')), None)
                except Exception: pass
    stand['fout'] = fout
    return stand

if __name__ == '__main__':
    uni = Unifi()
    if '--toon' in sys.argv:
        print(json.dumps(ronde(uni))); tunnel and tunnel.terminate(); sys.exit()
    while True:
        t = time.time()
        try:
            r = urllib.request.Request(WIKI, json.dumps(ronde(uni)).encode(), {'Content-Type': 'application/json', 'Authorization': 'Bearer ' + C['geheim']})
            urllib.request.urlopen(r, timeout=10).read()
        except Exception as e: print('niet verstuurd:', type(e).__name__, getattr(e, 'code', ''), flush=True)
        time.sleep(max(5, 60 - (time.time() - t)))
