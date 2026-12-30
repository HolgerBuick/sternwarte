# Übergabe

## Stand (30.12.2026)
Schritt 1 ist fertig: Sonnensystem, alle Planeten und der Mond aus der Nähe, Landeplätze, Flug von Apollo 11, Suche, Installieren, offline.

## Zuerst, falls noch offen
1. GitHub Pages für `sternwarte` einschalten (Holger: Settings → Pages → Branch `main`, Ordner `/`). Prüfen: <https://holgerbuick.github.io/sternwarte/> lädt.
2. Erst danach den Einbau in den Baukasten veröffentlichen. Er ist fertig und geprüft und liegt in `build/baukasten.patch`: in `baukasten` `git am ../sternwarte/build/baukasten.patch`, `python3 tests/bezuege.py`, `node tests/pruefe.mjs`, pushen. Danach Patch und diesen Abschnitt hier löschen.

## Was der Baukasten nutzt (nicht umbenennen)
- Adresse `…/sternwarte/#himmel/<id>`; ohne `#` erscheint das Sonnensystem.
- Kennungen: alle `id` in `daten/himmel.json`. Einmal vergeben, bleiben sie.
- Meldungen an die Hülle: `bereit`, `gewaehlt {id:'himmel/<id>'}` (nur beim eigenen Antippen), `platz {ganz}`, `offline {fertig,gesamt}` (siehe `js/baukasten.js`, `js/app.js`).
- Unter 420 px Höhe im Rahmen bleiben nur Bild, Karte und Zeit.

## Noch zu tun
Reihenfolge ist ein Vorschlag.

### Schritt 2: Oberflächen und Missionen
- Mars mit Relief und Landestellen (Viking, Pathfinder, Curiosity, Perseverance); Merkur und Venus mit Orten.
- Beim Heranfahren schärfere Kacheln für Mond und Mars (`trek.nasa.gov`), z. B. das Tranquility-Tal um Apollo 11.
- Die großen Monde: Io, Europa, Ganymed, Kallisto, Titan; Phobos und Deimos; Pluto.
- Weitere Flüge über JPL Horizons: Voyager 1 und 2, Artemis, Apollo 8 und 13, Cassini, New Horizons.
- Apollo genauer: Mondfähre beim Abstieg, Spaziergang am Landeplatz, Fotos der NASA (frei), Funkzitate.

### Schritt 3: Sternenhimmel
- Sterne und Sternbilder (z. B. d3-celestial, HYG-Katalog) für Ort und Uhrzeit; Handy an den Himmel halten.
- „Was sieht man heute Abend?“, Mondphasen, Sonnen- und Mondfinsternisse.

### Schritt 4: Satelliten
- ISS und andere Satelliten live um die Erde (`celestrak.org`, Rechnung mit satellite.js).

### Verbinden
- Astronomie-Buch ins Regal (`colab-knowledge-graph`), damit Bibliothek und Lernen die Dinge kennen.
- Geschichte: weitere Bezüge (Sputnik, Gagarin, Kopernikus, Kepler, Galilei, Newton); Startplatz in ChronoGlobe.
- Startseite (`home`, tsoo.de): Eintrag für die Sternwarte.
- Fernseher: passende Sendungen zu Mond und Planeten.
- Chemie: Luft der Planeten (CO₂, Methan …).

### Kleinigkeiten
- Beim Flug die Erde nach der Uhrzeit drehen und Tag und Nacht zeigen.
- Namen am Mondrand weniger gedrängt.

## Für die Cloud-Sitzung
In der Umgebung sind dafür freigegeben: `ssd.jpl.nasa.gov`, `celestrak.org`, `svs.gsfc.nasa.gov`, `assets.science.nasa.gov`, `trek.nasa.gov`, `www.solarsystemscope.com`.
