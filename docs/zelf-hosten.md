# Zelf hosten

Je hebt een computer of server nodig die altijd aan staat, met [Docker](https://docs.docker.com/engine/install/). Een kleine is genoeg: 1 core, 512 MB geheugen en 3 GB schijf.

## 1. Ophalen en starten

```bash
git clone https://github.com/damver-labs/onyxwiki.git
cd onyxwiki
docker compose up -d --build
docker compose logs | grep wachtwoord
```

De laatste regel toont het wachtwoord dat bij de eerste start is gemaakt. Is poort 3400 al bezet, start dan met `POORT=8080 docker compose up -d --build`.

## 2. Inloggen

Open `http://<ip-van-je-server>:3400`. De naam is `root`. Maak bij **Instellingen** een eigen gebruiker aan met een eigen wachtwoord, log daarmee in en verwijder `root`. Geef de wiki daar ook een naam.

## 3. Pagina's maken

Kies bij Apps **Nieuwe app**. Pagina's schrijf je in Markdown. Elk kopje met `##` wordt een eigen onderdeel. Zet je bovenaan dit blok, dan verschijnt het als kaartje met feiten, en koppelt de wiki de pagina aan de container met dat nummer:

```markdown
## Container

| | |
|---|---|
| VMID | 101 |
| Hostname | homeassistant |
| IP | 192.168.1.20 |
```

De wiki werkt nu al helemaal. Live gegevens van je servers zijn een extra; dat is stap 4.

## 4. Live gegevens van Proxmox en UniFi (mag je overslaan)

Een klein programma, de meelezer, kijkt elke minuut en stuurt een samenvatting naar de wiki. Het leest alleen. Het draait los van de wiki, zodat de sleutels van je servers nooit in de wiki staan. Python 3 is genoeg.

**Sleutel tussen wiki en meelezer**

```bash
openssl rand -hex 24 | tee sleutel.txt
docker compose cp sleutel.txt wiki:/data/nieuw-stand.key
docker compose restart
```

Kopieer de tekst voor de volgende stap en gooi `sleutel.txt` daarna weg.

**Alleen-lezen toegang tot Proxmox**, op de Proxmox-server:

```bash
pveum user add wiki@pve
pveum acl modify / --users wiki@pve --roles PVEAuditor
pveum user token add wiki@pve lees --privsep 0
```

De laatste opdracht toont de sleutel één keer.

**Instellen en proberen**

```bash
cd meelezer
cp meelezer.voorbeeld.json meelezer.json && chmod 600 meelezer.json
nano meelezer.json
python3 meelezer.py --toon | head -c 300
```

- `servers`: een of meer Proxmox-servers. `id` moet de naam van de node zijn. Zet bij je hoofdserver `"thuis": true`.
- `token`: `wiki@pve!lees=` met daarachter de sleutel.
- `logo`: mag weg, of bijvoorbeeld `hetzner`.
- `ssh`: mag weg. Staat een server ergens anders, dan opent de meelezer hiermee zelf een SSH-tunnel, bijvoorbeeld `["-L", "127.0.0.1:18006:10.0.0.2:8006", "root@10.0.0.1"]`. Het `adres` is dan `https://127.0.0.1:18006`.
- `unifi`: haal dit blok weg als je geen UniFi hebt. Maak anders in UniFi een lokale gebruiker die alleen mag kijken.

**Altijd laten draaien**, als `/etc/systemd/system/wiki-meelezer.service`:

```ini
[Unit]
Description=Live gegevens naar de wiki
After=network-online.target
[Service]
ExecStart=/usr/bin/python3 /pad/naar/onyxwiki/meelezer/meelezer.py
Restart=always
RestartSec=20
[Install]
WantedBy=multi-user.target
```

Daarna `systemctl enable --now wiki-meelezer`. Binnen een minuut verschijnen je servers.

## Eigen namen en logo's (mag je overslaan)

Heet een container `ha-prod-01` en wil je dat de wiki "Home Assistant" toont? Maak dan `namen.json`:

```json
{ "ha-prod-01": { "naam": "Home Assistant", "groep": "Huis", "logo": "home-assistant" } }
```

Zet het neer met `docker compose cp namen.json wiki:/data/namen.json` en daarna `docker compose restart`. Groepen zijn Media, Huis, Auto, Netwerk, Beheer en Websites. De logo's staan in [nieuw/a/logo](../nieuw/a/logo).

## Bijwerken

```bash
git pull
docker compose up -d --build
```

Je pagina's blijven staan. Die zitten in het Docker-volume `onyxwiki_data`.

## Back-up

```bash
docker compose stop
docker run --rm -v onyxwiki_data:/data -v "$PWD":/b alpine tar czf /b/wiki-backup.tgz -C /data .
docker compose start
```

## Van buitenaf bereikbaar

Zet geen poort open in je router. Gebruik een VPN zoals Tailscale of WireGuard, of een Cloudflare Tunnel met Cloudflare Access ervoor.
