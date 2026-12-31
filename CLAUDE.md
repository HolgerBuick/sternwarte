# Sternwarte: Arbeitsregeln

## Mit wem du arbeitest
- Holger, kein Programmierer, schreibt Deutsch, meist am Handy (Android). Deutsch antworten, kurz, ohne Fachjargon.
- Er will fertige, geprüfte Ergebnisse und eigene Vorschläge für nächste Schritte. Er kopiert nichts von Hand.
- Texte der App: einfaches Deutsch, keine Emojis.

## Git
- Direkt auf `main` committen und pushen (so vom Besitzer verlangt), keine Zweige, kein Pull Request, nie Force-Push; vorher `git pull --rebase origin main`.
- Gibt eine Cloud-Sitzung einen `claude/…`-Zweig vor, diesen hier nicht verwenden.
- Nur Getestetes veröffentlichen: `node tests/pruefe.mjs`, dazu Bilder vom Handy und vom breiten Bildschirm ansehen.

## Code
- Statische Seite (GitHub Pages), nichts wird zur Laufzeit gebaut. `index.html`, `stil.css`, `js/`, `lib/` (three.js).
- `daten/` ist erzeugt, nie von Hand ändern: `python3 build/himmel.py` (Dinge und Texte), `python3 build/apollo.py` (Flugbahn, dauert Minuten), `python3 build/bilder.py` (Oberflächenbilder).
- `aussehen.js`, `menue.js`, `stand.js` werden nicht kopiert, sondern aus `/baukasten/` geladen (Tests: Ordner `../baukasten`). Was auf alle Geräte mitgeht, steht in `stand.js` im Verzeichnis; neue Schlüssel dort eintragen.
- Bei neuen Dateien: Liste und Nummer in `sw.js`. Ändert sich das Skript für die Importmap in `index.html`, auch dessen Prüfsumme in der CSP.

## Gehört zum Baukasten
Dieses Modul läuft allein und im Baukasten (`HolgerBuick/baukasten`, dort `VERTRAG.md`, „Fremde Seiten“).
Was der Baukasten von hier nutzt (Adresse, Kennungen, Meldungen), steht in `UEBERGABE.md`. Ändert sich das, dort und im Baukasten nachziehen.
Auch **Neues** zählt: Ein neues Ding braucht dort `python3 inhalte/bau.py` und, wenn eine andere App denselben Stoff kennt, eine Zeile in `inhalte/querverweise.json`. Danach `python3 tests/bezuege.py`.

## Suche
Die Lupe oben (`<hb-suche>`) und das Suchfeld des Baukastens fragen beide `window.hbSuche`. Andere Namen (`auch`) stehen in `build/himmel.py`.
