# Übergabe

## Stand (1.1.2027)
Was es über ein Ding zu erzählen gibt, steht in der Bibliothek (Astronomie-Buch, gleiche Kennung), nicht hier: Orte auf dem Mars haben keinen eigenen Text. Jede Karte hat „In der Library lesen“ (in der Konsole Meldung `voraus {id:'astronomy/<id>'}`, Katalog `ruft`). Offen: Texte zu Mond und Planeten ebenso dorthin.
Neu: Mars mit 13 Orten (Landestellen und große Landschaften). Orte auf anderen Kugeln als dem Mond haben in `build/himmel.py` das Feld `auf`. Das Astronomiebuch im Regal hat für dieselben Dinge dieselben Kennungen.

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
- Weitere Flüge über JPL Horizons: Voyager 1 und 2, Artemis, Apollo 8 und 13, Cassini, New Horizons.
- Apollo genauer: Mondfähre beim Abstieg, Spaziergang am Landeplatz, Fotos der NASA (frei), Funkzitate.

### Schritt 3: Sternenhimmel
- Sterne und Sternbilder (z. B. d3-celestial, HYG-Katalog) für Ort und Uhrzeit; Handy an den Himmel halten.
- „Was sieht man heute Abend?“, Mondphasen, Sonnen- und Mondfinsternisse.

### Schritt 4: Satelliten
- ISS und andere Satelliten live um die Erde (`celestrak.org`, Rechnung mit satellite.js).

### Verbinden
- Aus der Bibliothek direkt „In der Sternwarte zeigen“ (die Lern-App zeigt so einen Knopf bisher nur für Orte auf der Erde).
- Geschichte: weitere Bezüge (Sputnik, Gagarin, Kopernikus, Kepler, Galilei, Newton); Startplatz in ChronoGlobe.
- Startseite (`home`, tsoo.de): Eintrag für die Sternwarte.
- Fernseher: passende Sendungen zu Mond und Planeten.
- Chemie: Luft der Planeten (CO₂, Methan …).

### Kleinigkeiten
- Beim Flug die Erde nach der Uhrzeit drehen und Tag und Nacht zeigen.
- Namen am Mondrand weniger gedrängt.

## Für die Cloud-Sitzung
In der Umgebung sind dafür freigegeben: `ssd.jpl.nasa.gov`, `celestrak.org`, `svs.gsfc.nasa.gov`, `assets.science.nasa.gov`, `trek.nasa.gov`, `www.solarsystemscope.com`.
