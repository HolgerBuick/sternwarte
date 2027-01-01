# Sternwarte: Arbeitsregeln

## Mit wem du arbeitest
- Holger, kein Programmierer, schreibt Deutsch, meist am Handy (Android). Deutsch antworten, kurz, ohne Fachjargon.
- Er will fertige, geprüfte Ergebnisse und eigene Vorschläge für nächste Schritte. Er kopiert nichts von Hand.
- Texte der App: einfaches Deutsch, keine Emojis.
- Erklärt und erzählt wird in der Library (Astronomie-Buch, gleiche Kennung), nicht hier; fehlt das Buch, wird es angelegt (Vertrag der Konsole). Hier stehen nur Namen, Jahre, Stationsnamen und live gerechnete Werte.

## Git
- Direkt auf `main` committen und pushen (so vom Besitzer verlangt), keine Zweige, kein Pull Request, nie Force-Push; vorher `git pull --rebase origin main`.
- Gibt eine Cloud-Sitzung einen `claude/…`-Zweig vor, diesen hier nicht verwenden.
- Nur Getestetes veröffentlichen: `node tests/pruefe.mjs`, dazu Bilder vom Handy und vom breiten Bildschirm ansehen.

## Code
- Statische Seite (GitHub Pages), nichts wird zur Laufzeit gebaut. `index.html`, `stil.css`, `js/`, `lib/` (three.js).
- `daten/` ist erzeugt, nie von Hand ändern: `python3 build/himmel.py` (Dinge, Missionen, Stationen), danach `python3 build/bahnen.py` (Bahnen der Sonden und von Artemis, von JPL Horizons), `python3 build/apollo.py` (Apollo 11, dauert Minuten), `python3 build/bilder.py` (Oberflächenbilder), `python3 build/namen.py` (Ortsnamen auf den Kugeln), `python3 build/sterne.py` (Sterne und Sternbilder).
- `aussehen.js`, `menue.js`, `stand.js` werden nicht kopiert, sondern aus `/baukasten/` geladen (Tests: Ordner `../baukasten`). Was auf alle Geräte mitgeht, steht in `stand.js` im Verzeichnis; neue Schlüssel dort eintragen.
- Bei neuen Dateien: Liste und Nummer in `sw.js`. Ändert sich das Skript für die Importmap in `index.html`, auch dessen Prüfsumme in der CSP.

## Gehört zur Konsole
**Vertrag** (Konsole, `VERTRAG.md`, „Die Konsole und ihre Apps“): Diese App läuft auch allein, wird aber zuerst für die Konsole entworfen und geprüft. Fertig ist sie erst, wenn sie dort läuft.
**Daten ergänzen** (Texte, Bilder, Videos, Ton, Modelle, Aufnahmen): erst `DATEN.md` in der Konsole (`HolgerBuick/baukasten`) lesen. Dort stehen die Schritte, was in den anderen Apps nachzuziehen ist, und was noch fehlt.
Dieses Modul läuft allein und in der Konsole (`HolgerBuick/baukasten`, dort `VERTRAG.md`, „Fremde Seiten“).
Was die Konsole von hier nutzt (Adresse, Kennungen, Meldungen), steht in `UEBERGABE.md`. Ändert sich das, dort und in der Konsole nachziehen.
Auch **Neues** zählt: Ein neues Ding braucht dort `python3 inhalte/bau.py` und, wenn eine andere App denselben Stoff kennt, eine Zeile in `inhalte/querverweise.json`. Danach `python3 tests/bezuege.py`.

## Suche
Die Lupe oben (`<hb-suche>`) und das Suchfeld der Konsole fragen beide `window.hbSuche`. Andere Namen (`auch`) stehen in `build/himmel.py`. Die Modelle der Raumfahrzeuge stehen in `js/schiffe.js`.
