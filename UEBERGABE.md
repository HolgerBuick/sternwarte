# Übergabe

## Buch und Sternwarte (1.1.2027)

- Jeder Eintrag, der sich zeigen lässt, ist jetzt ein Ding mit der Kennung aus dem Astronomie-Buch. Neu: Orte auf Mond, Mars und Jupiter; Ceres, Vesta, Halley und zwei Gürtel im Sonnensystem (nur gezeigt, wenn gewählt); Raumfahrzeuge (`art:'fahrzeug'`); Begriffe mit Beispiel (`art:'begriff'`, `zeigt`, `beispiel`).
- Punkte am Himmel mit viertem Eintrag in `sterne.json` sind nur sichtbar, wenn gewählt.
- Sternschnuppen: feste Liste `SCHAUER` in `app.js` (Termine auf etwa einen Tag genau).
- „Erinnern“ nach dem Antippen eines Termins: Meldung aufs Handy (`js/wecker.js`, Dienst `server/` auf dem Hetzner-Server, Weiche `insel.tsoo.de/api/wecker`) oder Kalender (Google-Link, `.ics`). Prüfung des Dienstes: `node server/test.mjs`. Einrichten/aktualisieren auf dem Server mit `server/install.sh` (Notizen in `HolgerBuick/server`).
- Neue Dinge brauchen in der Konsole eine Zeile in `inhalte/querverweise.json`, dann `inhalte/bau.py`.
- Bewegte Bilder (`js/modelle.js`, `art:'modell'`): Tag und Nacht, Jahreszeiten, Gezeiten.
- Noch ohne Ansicht: u. a. Korona, Oortsche Wolke, Meteorit, Deimos, Titania, Proxima Centauri.

## Mars-Relief, Tiangong und Hubble
- Mars hat Berge und Täler (`bilder/mars-hoehe.jpg`, MOLA, etwa dreifach überzeichnet).
- ISS, Tiangong und Hubble: live über der Erde und am Himmel (`SATS` in `js/iss.js`; alle Bahndaten in `sternwarte-iss`). Neue Kennung `himmel/tiangong`.
- CelesTrak lehnt zu häufiges Abfragen ab; die App fragt höchstens alle zwei Stunden.

## Stand (1.1.2027, Monde und Pluto)
- Pluto (auch mit Bahn im Sonnensystem) und neun Monde (`bei` = Mutterkörper), erreichbar über die Karte des Planeten und die Suche. Deimos und Titania fehlen: keine vollständige Karte gefunden.
- Ortsnamen auf den Kugeln (`daten/namen.json`) sind nur Beschriftung, keine Dinge.
- Karten in 1024 Punkten Breite; schärfere lägen bei `planetarymaps.usgs.gov` (nicht freigegeben).

## Stand (1.1.2027, Starlink, Meldungen, Missweisung)
- Starlink-Ketten (`frische()` in `js/iss.js`): aus CelesTraks Gruppe der letzten 30 Tage, ein Start ab 10 Satelliten unter rund 400 km. Kennung am Himmel `kette-<Startnummer>`, Ding `himmel/starlink`. `tests/neu.json` ist die feste Antwort.
- „Helle Überflüge melden“: bis zu zehn Termine (ISS, Tiangong, Hubble, Ketten) in fünf Tagen, bei jedem Öffnen ersetzt (`auto` in der Wecker-Liste, Schalter `sternwarte-melden`).
- Kompass: Missweisung nach dem World Magnetic Model 2025 bis Grad 8 (`js/nordweisung.js`), 2030 neu erzeugen.

### Ideen (noch nicht beauftragt)
- „Heute Nacht“: eine Karte mit dem Schönsten des Abends und Wetter (Wolken), Rotlicht-Ansicht fürs Dunkle.
- Foto vom Himmel aufnehmen und die Sterne darin beschriften.
- Polarlicht-Warnung (NOAA), Meteorschauer-Meldung, Planetentreffen am Himmel.
- Jupitermonde und Saturnringe wie im Fernrohr.

## Stand (1.1.2027, Satelliten und Kamera)
- Satelliten (`js/iss.js`): feste Auswahl in `SATS` (eigene Dinge, Text im Astronomie-Buch, Fotos in `bilder/sat/`, Urheber in `FOTOS` in `js/app.js`) und die hellsten von CelesTrak (`nr-<Katalognummer>`, ohne Buchtext). Übersicht: `#himmel/satellit`. `tests/sichtbar.json` ist die feste Antwort für die Prüfungen.
- Kamera (Knopf im Himmel): Bild hinter dem Himmel, mit dem Finger schieben, „Abgleichen“ am hellsten Fleck; bewegte Punkte werden gemeldet (`js/sicht.js`, Versuchsstand). Nur mit nachgestellter Kamera geprüft, nicht am echten Handy und nicht in der Konsole.
- Das Foto zum Sonnensegel kommt aus dem NASA-Archiv (`images-assets.nasa.gov`), nicht von Commons; im Buch hat der Eintrag darum kein Bild.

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
- Mars mit Relief (die Landestellen sind da).
- Beim Heranfahren schärfere Kacheln für Mond und Mars (`trek.nasa.gov`), z. B. das Tranquility-Tal um Apollo 11.
- Deimos und Titania, sobald es Karten gibt; schärfere Mondkarten.
- Apollo genauer: Spaziergang am Landeplatz, Fotos der NASA (frei), Funkzitate.
- Reisen: an Vorbeiflügen nah heranfahren (Jupiter, Saturn mit Monden).

### Himmel und Satelliten
- Sterne am Taghimmel etwas deutlicher.

### Verbinden
- Geschichte: weitere Bezüge (Sputnik, Gagarin, Kopernikus, Kepler, Galilei, Newton); Startplatz in ChronoGlobe.
- Startseite (`home`, tsoo.de): Eintrag für die Sternwarte.
- Fernseher: passende Sendungen zu Mond und Planeten.
- Chemie: Luft der Planeten (CO₂, Methan …).

### Kleinigkeiten
- Namen am Mondrand weniger gedrängt.

## Für die Cloud-Sitzung
In der Umgebung sind dafür freigegeben: `ssd.jpl.nasa.gov`, `celestrak.org`, `svs.gsfc.nasa.gov`, `assets.science.nasa.gov`, `trek.nasa.gov`, `www.solarsystemscope.com`, `astrogeology.usgs.gov`, `planetarynames.wr.usgs.gov`, `eclipse.gsfc.nasa.gov`.
