# Übergabe

## Stand (1.1.2027, Himmel und ISS)
- Reiter „Himmel“ (`sternbild`): 2D-Karte (`js/himmel.js`), Rechnungen in `js/rechnen.js` (Mond, Phasen, Finsternisse, Auf- und Untergang; gegen Horizons geprüft). Sterne: `daten/sterne.json` aus `build/sterne.py`.
- ISS (`js/iss.js`): Bahndaten von CelesTrak, höchstens alle 2 Stunden, gelten 10 Tage um ihren Zeitpunkt. `tests/iss.json` ist eine feste Antwort für die Prüfungen.
- Auf dem Gerät gemerkt: `sternwarte-ort` (nur dieses Gerät), `sternwarte-iss` (Zwischenspeicher).
- Nicht auf einem echten Gerät geprüft: Kompass und Standort.

## Stand (1.1.2027)
- Erzählt wird nur in der Library (Astronomie-Buch, gleiche Kennung), auch für Mond, Planeten, Landeplätze und Missionen. Die Karte hat keinen eigenen Knopf dorthin: Die Library leuchtet in der Konsole von selbst.
- Missionen (Reiter unten): Liste in `himmel.json` (`gruppen`). Mit Bahn (`daten/bahnen.json`) gibt es die Reise durchs Sonnensystem, mit `apollo11.json`/`artemis*.json` den Flug zum Mond, immer ein Modell (`js/schiffe.js`).
- Keine Bahndaten bei Horizons: Apollo 8 und 13, Mariner, Magellan, Giotto, Venera und andere. Sie zeigen Karte, Modell und Ziel.

## Stand (30.12.2026)
Schritt 1 ist fertig: Sonnensystem, alle Planeten und der Mond aus der Nähe, Landeplätze, Flug von Apollo 11, Suche, Installieren, offline. Veröffentlicht unter <https://holgerbuick.github.io/sternwarte/> und in der Konsole eingebaut.

## Was die Konsole nutzt (nicht umbenennen)
- Adresse `…/sternwarte/#himmel/<id>`; ohne `#` erscheint das Sonnensystem.
- Kennungen: alle `id` in `daten/himmel.json`. Einmal vergeben, bleiben sie.
- Meldungen an die Hülle: `bereit`, `gewaehlt {id:'himmel/<id>'}` (nur beim eigenen Antippen), `platz {ganz}`, `offline {fertig,gesamt}` (siehe `js/baukasten.js`, `js/app.js`).
- Unter 420 px Höhe im Rahmen bleiben nur Bild, Karte und Zeit.

## Noch zu tun
Reihenfolge ist ein Vorschlag.

### Schritt 2: Oberflächen und Missionen
- Mars mit Relief (die Landestellen sind da); Merkur mit Orten.
- Beim Heranfahren schärfere Kacheln für Mond und Mars (`trek.nasa.gov`), z. B. das Tranquility-Tal um Apollo 11.
- Die großen Monde: Io, Europa, Ganymed, Kallisto, Titan; Phobos und Deimos; Pluto.
- Apollo genauer: Spaziergang am Landeplatz, Fotos der NASA (frei), Funkzitate.
- Reisen: an Vorbeiflügen nah heranfahren (Jupiter, Saturn mit Monden).

### Himmel und Satelliten
- Weitere Satelliten (Hubble, Tiangong) neben der ISS.
- Sterne am Taghimmel etwas deutlicher.

### Verbinden
- Geschichte: weitere Bezüge (Sputnik, Gagarin, Kopernikus, Kepler, Galilei, Newton); Startplatz in ChronoGlobe.
- Startseite (`home`, tsoo.de): Eintrag für die Sternwarte.
- Fernseher: passende Sendungen zu Mond und Planeten.
- Chemie: Luft der Planeten (CO₂, Methan …).

### Kleinigkeiten
- Namen am Mondrand weniger gedrängt.

## Für die Cloud-Sitzung
In der Umgebung sind dafür freigegeben: `ssd.jpl.nasa.gov`, `celestrak.org`, `svs.gsfc.nasa.gov`, `assets.science.nasa.gov`, `trek.nasa.gov`, `www.solarsystemscope.com`.
