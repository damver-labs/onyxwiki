# OnyxWiki

**Een wiki voor je homelab die weet wat er draait.** Schrijf op hoe alles in elkaar zit, en zie ernaast live hoe het met je servers en netwerk gaat.

*A self-hosted homelab wiki that knows what is running. The interface and docs are in Dutch.*

![De startpagina](docs/fotos/start.jpg)

<sub>Alle foto's komen uit de ingebouwde demo. Namen, adressen en waarden zijn verzonnen.</sub>

| | |
| --- | --- |
| ![Servers als plattegrond](docs/fotos/proxmox.jpg) **Servers als plattegrond.** Hoe hoger het blok, hoe meer geheugen in gebruik. | ![Netwerkkaart](docs/fotos/netwerk.jpg) **Netwerkkaart.** Wat hangt aan welke poort, vanzelf getekend. |
| ![Apps](docs/fotos/apps.jpg) **Apps.** Alles per groep, met adres en of het draait. | ![Een pagina](docs/fotos/pagina.jpg) **Pagina's.** Uitleg in stukjes, met de feiten en live waarden bovenaan. |
| ![Diagram](docs/fotos/diagram.jpg) **Diagrammen.** Aansluitschema's en stambomen die je zelf versleept. | ![Licht thema](docs/fotos/start-licht.jpg) **Licht en donker.** Volgt je apparaat, of kies zelf. |

<img src="docs/fotos/telefoon.jpg" width="260" alt="De wiki op een telefoon">

## Wat erin zit

- **Pagina's in Markdown**, bewerken in de browser met voorbeeld ernaast.
- **Zoeken met Ctrl K** in pagina's, apparaten en IP-adressen.
- **Live gegevens** van een of meer Proxmox-servers en van UniFi. Alleen lezen, en niet verplicht.
- **Checklists** met voortgang op de startpagina.
- **Diagrammen**, met een knop om je netwerk of servers meteen te laten tekenen.
- **Inloggen** met eigen gebruikers. Zonder inlog is er niets te zien.

## Zelf draaien

```bash
git clone https://github.com/damver-labs/onyxwiki.git
cd onyxwiki
docker compose up -d --build
docker compose logs | grep wachtwoord
```

Open daarna `http://<ip-van-je-server>:3400` en log in als `root`. De volledige uitleg, ook voor de live gegevens, staat in **[docs/zelf-hosten.md](docs/zelf-hosten.md)**.

Eerst rondkijken? `npm ci && npm run demo` start een demo op http://localhost:3401 (naam `root`, wachtwoord `demo-demo`).

## Hoe het werkt

```
browser ──> wiki (Node, Express, SQLite in /data)
                ▲
                │ elke minuut een samenvatting
            meelezer (Python) ──> Proxmox en UniFi, alleen lezen
```

De sleutels van je servers staan alleen bij de meelezer en komen nooit in de wiki of in de browser.

| Bestand | Wat |
| --- | --- |
| `server.js`, `db.js` | server, inloggen en pagina's |
| `nieuw.js`, `nieuw/` | de wiki zelf: schermen, plattegrond, diagrammen |
| `voorbeeld.js`, `views/`, `voorbeeld-assets/` | vorige weergave, vangnet als de nieuwe niet start |
| `meelezer/` | live gegevens ophalen |
| `demo/` | demo, test en de foto's hierboven |

## Licentie

© 2026 damver-labs, onder [CC BY-NC-ND 4.0](LICENSE). Je mag het gratis gebruiken, zelf draaien en onveranderd delen met naamsvermelding, maar niet verkopen en geen aangepaste versie verspreiden.

De lettertypen Inter, JetBrains Mono en Public Sans vallen onder de SIL Open Font License; marked, mermaid en de iconen van useAnimations onder de MIT-licentie. Logo's en merknamen zijn van hun eigenaren en staan er alleen om diensten herkenbaar te maken. Dit project hoort niet bij een van die merken.
