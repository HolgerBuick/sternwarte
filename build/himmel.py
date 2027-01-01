"""Alles, was die App zeigen kann: python3 build/himmel.py  ->  daten/himmel.json

Hier stehen nur Namen, Orte und Daten. Was es zu erzählen gibt, steht in der Library
(colab-knowledge-graph, Buch astronomy, gleiche Kennung). Kennung in der Konsole: himmel/<id>. Kennungen nie umbenennen.
`auch` sind weitere Namen für die Suche, `schiff` ist das 3D-Modell (js/schiffe.js)."""
import json, os
from datetime import date
os.chdir(os.path.dirname(os.path.abspath(__file__)))
D = []
def ding(id, name, art, auch=(), **mehr):
    D.append(dict(id=id, name=name, art=art, auch=list(auch), **{k: v for k, v in mehr.items() if v is not None}))

ding('sonnensystem', 'Sonnensystem', 'system', ['Solar System', 'Planeten'])
ding('sonne', 'Sonne', 'stern', ['Sun'], radius=696340, bild='sonne')
for id, name, en, r in [('merkur', 'Merkur', 'Mercury', 2440), ('venus', 'Venus', 'Venus', 6052), ('erde', 'Erde', 'Earth', 6371)]:
    ding(id, name, 'planet', [en], radius=r, bild=id)
ding('mond', 'Mond', 'mond', ['Moon', 'Erdmond'], radius=1737, bild='mond')
for id, name, en, r in [('mars', 'Mars', 'Mars', 3390), ('jupiter', 'Jupiter', 'Jupiter', 69911), ('saturn', 'Saturn', 'Saturn', 58232), ('uranus', 'Uranus', 'Uranus', 25362), ('neptun', 'Neptun', 'Neptune', 24622)]:
    ding(id, name, 'planet', [en], radius=r, bild=id)

# ---------- Große Monde und Pluto ----------
ding('pluto', 'Pluto', 'zwergplanet', ['Zwergplanet'], radius=1188, bild='pluto', sicht=180)
for id, name, bei, r, auch in [('phobos', 'Phobos', 'mars', 11, []), ('io', 'Io', 'jupiter', 1822, []), ('europa-mond', 'Europa', 'jupiter', 1561, ['Jupitermond Europa']),
    ('ganymed', 'Ganymed', 'jupiter', 2634, ['Ganymede']), ('kallisto', 'Kallisto', 'jupiter', 2410, ['Callisto']), ('enceladus', 'Enceladus', 'saturn', 252, []),
    ('titan', 'Titan', 'saturn', 2575, []), ('triton', 'Triton', 'neptun', 1353, []), ('charon', 'Charon', 'pluto', 606, [])]:
    ding(id, name, 'mond', auch, radius=r, bild=id, bei=bei, sicht=180 if id == 'charon' else None)

# ---------- Missionen ----------
GRUPPEN = []
def gruppe(id, name): GRUPPEN.append([id, name, []])
def dabei(*ids): GRUPPEN[-1][2].extend(ids)
def mission(id, name, jahr, schiff, ziel=None, auch=(), stationen=(), horizons=None, art='mission'):
    """stationen: (Datum, kurze Überschrift). horizons: Nummer bei JPL, dann holt build/bahnen.py die echte Bahn."""
    ding(id, name, art, auch, jahr=jahr, schiff=schiff, ziel=ziel, horizons=horizons,
         stationen=[[(date.fromisoformat(t) - date(1970, 1, 1)).days, n] for t, n in stationen] or None)
    dabei(id)

gruppe('mission-erdbahn', 'Um die Erde')
mission('sputnik', 'Sputnik 1', 1957, 'sputnik', 'erde', ['Satellit'])
mission('wostok-1', 'Wostok 1', 1961, 'wostok', 'erde', ['Gagarin', 'Vostok'])
mission('iss', 'Raumstation ISS', 1998, 'iss', 'erde', ['ISS', 'International Space Station'])
mission('tiangong', 'Raumstation Tiangong', 2021, 'tiangong', 'erde', ['Tiangong', 'CSS', 'chinesische Raumstation'])
dabei('hubble', 'james-webb')
mission('kepler-teleskop', 'Teleskop Kepler', 2009, 'kepler', 'erde', ['Kepler'], [('2009-03-07', 'Start'), ('2018-10-30', 'Ende')], -227)

gruppe('mission-mond', 'Zum Mond')
dabei('luna-9')
mission('apollo-8', 'Apollo 8', 1968, 'apollo', 'mond', ['Erdaufgang'])
dabei('apollo-11', 'apollo-12', 'lunochod-1')
mission('apollo-13', 'Apollo 13', 1970, 'apollo', 'mond', ['Houston'])
dabei('apollo-14', 'apollo-15', 'apollo-16', 'apollo-17', 'change-4', 'chandrayaan-3', 'change-6')
mission('artemis-programm', 'Artemis-Programm', 2022, 'sls', 'mond', ['Artemis'])
mission('artemis-1', 'Artemis I', 2022, 'orion', 'mond', ['Orion'], art='flug')
mission('artemis-2', 'Artemis II', 2026, 'orion', 'mond', ['Orion'], art='flug')

gruppe('mission-sonne', 'Zu Sonne, Merkur und Venus')
mission('mariner-2', 'Mariner 2', 1962, 'mariner', 'venus')
mission('venera-7', 'Venera 7', 1970, 'venera', 'venus', ['Wenera'])
mission('mariner-10', 'Mariner 10', 1973, 'mariner', 'merkur')
mission('magellan', 'Magellan', 1989, 'magellan', 'venus')
mission('messenger', 'MESSENGER', 2004, 'messenger', 'merkur', stationen=[('2004-08-03', 'Start'), ('2005-08-02', 'Schwung an der Erde'), ('2006-10-24', 'An der Venus'), ('2008-01-14', 'Erster Blick auf Merkur'), ('2011-03-18', 'In der Merkurbahn'), ('2015-04-30', 'Absturz auf Merkur')], horizons=-236)
mission('parker-solar-probe', 'Parker Solar Probe', 2018, 'parker', 'sonne', stationen=[('2018-08-12', 'Start'), ('2018-11-06', 'Erstmals nah an der Sonne'), ('2021-04-28', 'In der Sonnenkorona'), ('2024-12-24', 'So nah wie nie')], horizons=-96)
mission('bepicolombo', 'BepiColombo', 2018, 'bepi', 'merkur', stationen=[('2018-10-20', 'Start'), ('2020-04-10', 'Schwung an der Erde'), ('2020-10-15', 'An der Venus'), ('2021-10-01', 'Erster Vorbeiflug am Merkur'), ('2026-11-21', 'In der Merkurbahn')], horizons=-121)

gruppe('mission-mars', 'Zum Mars')
mission('mariner-4', 'Mariner 4', 1964, 'mariner', 'mars')
dabei('viking-1', 'viking-2', 'pathfinder')
mission('mars-express', 'Mars Express', 2003, 'solar', 'mars', stationen=[('2003-06-02', 'Start'), ('2003-12-25', 'In der Marsbahn')], horizons=-41)
dabei('spirit', 'opportunity', 'phoenix', 'curiosity')
mission('mangalyaan', 'Mangalyaan', 2013, 'solar', 'mars', ['Mars Orbiter Mission'], [('2013-11-05', 'Start'), ('2014-09-24', 'In der Marsbahn')], -3)
dabei('insight', 'perseverance', 'zhurong')

gruppe('mission-riesen', 'Zu Jupiter und Saturn')
mission('galileo-sonde', 'Galileo', 1989, 'galileo', 'jupiter', stationen=[('1989-10-18', 'Start'), ('1990-02-10', 'Schwung an der Venus'), ('1990-12-08', 'Schwung an der Erde'), ('1992-12-08', 'Noch einmal an der Erde'), ('1995-12-07', 'Ankunft am Jupiter'), ('2003-09-21', 'Ende im Jupiter')], horizons=-77)
mission('cassini', 'Cassini', 1997, 'cassini', 'saturn', ['Huygens', 'Titan'], [('1997-10-15', 'Start'), ('1998-04-26', 'Schwung an der Venus'), ('1999-08-18', 'Schwung an der Erde'), ('2000-12-30', 'Am Jupiter vorbei'), ('2004-07-01', 'Ankunft am Saturn'), ('2005-01-14', 'Landung auf Titan'), ('2017-09-15', 'Ende im Saturn')], -82)
mission('juno', 'Juno', 2011, 'juno', 'jupiter', stationen=[('2011-08-05', 'Start'), ('2013-10-09', 'Schwung an der Erde'), ('2016-07-05', 'In der Jupiterbahn')], horizons=-61)
mission('juice', 'JUICE', 2023, 'juice', 'jupiter', ['Ganymed'], [('2023-04-14', 'Start'), ('2024-08-20', 'An Mond und Erde'), ('2025-08-31', 'Schwung an der Venus'), ('2031-07-01', 'Ankunft (geplant)')], -28)
mission('europa-clipper', 'Europa Clipper', 2024, 'clipper', 'jupiter', stationen=[('2024-10-14', 'Start'), ('2025-03-01', 'Schwung am Mars'), ('2026-12-03', 'Schwung an der Erde'), ('2030-04-11', 'Ankunft (geplant)')], horizons=-159)

gruppe('mission-fern', 'Aus dem Sonnensystem hinaus')
mission('pioneer-10', 'Pioneer 10', 1972, 'pioneer', stationen=[('1972-03-03', 'Start'), ('1973-12-04', 'Am Jupiter'), ('1983-06-13', 'Jenseits von Neptun'), ('2003-01-23', 'Letztes Signal')], horizons=-23)
mission('pioneer-11', 'Pioneer 11', 1973, 'pioneer', stationen=[('1973-04-06', 'Start'), ('1974-12-03', 'Am Jupiter'), ('1979-09-01', 'Am Saturn'), ('1995-11-24', 'Kontakt beendet')], horizons=-24)
mission('voyager-1', 'Voyager 1', 1977, 'voyager', stationen=[('1977-09-05', 'Start'), ('1979-03-05', 'Am Jupiter'), ('1980-11-12', 'Am Saturn'), ('1990-02-14', 'Blick zurück zur Erde'), ('2012-08-25', 'Zwischen den Sternen')], horizons=-31)
mission('voyager-2', 'Voyager 2', 1977, 'voyager', stationen=[('1977-08-20', 'Start'), ('1979-07-09', 'Am Jupiter'), ('1981-08-26', 'Am Saturn'), ('1986-01-24', 'Am Uranus'), ('1989-08-25', 'Am Neptun'), ('2018-11-05', 'Zwischen den Sternen')], horizons=-32)
mission('new-horizons', 'New Horizons', 2006, 'newhorizons', auch=['Pluto'], stationen=[('2006-01-19', 'Start'), ('2007-02-28', 'Schwung am Jupiter'), ('2015-07-14', 'Am Pluto'), ('2019-01-01', 'Bei Arrokoth')], horizons=-98)

gruppe('mission-klein', 'Zu Asteroiden und Kometen')
mission('giotto', 'Giotto', 1985, 'giotto', auch=['Halley'])
mission('near-shoemaker', 'NEAR Shoemaker', 1996, 'near', auch=['Eros'], stationen=[('1996-02-17', 'Start'), ('1997-06-27', 'Am Asteroiden Mathilde'), ('2000-02-14', 'Bei Eros'), ('2001-02-12', 'Landung auf Eros')], horizons=-93)
mission('rosetta', 'Rosetta', 2004, 'rosetta', auch=['Philae'], stationen=[('2004-03-02', 'Start'), ('2005-03-04', 'Schwung an der Erde'), ('2007-02-25', 'Schwung am Mars'), ('2014-08-06', 'Beim Kometen'), ('2014-11-12', 'Philae landet'), ('2016-09-30', 'Aufsetzen und Ende')], horizons=-226)
mission('dawn', 'Dawn', 2007, 'dawn', auch=['Vesta', 'Ceres'], stationen=[('2007-09-27', 'Start'), ('2009-02-17', 'Schwung am Mars'), ('2011-07-16', 'Bei Vesta'), ('2015-03-06', 'Bei Ceres'), ('2018-11-01', 'Ende')], horizons=-203)
mission('hayabusa2', 'Hayabusa2', 2014, 'hayabusa', auch=['Ryugu'], stationen=[('2014-12-03', 'Start'), ('2015-12-03', 'Schwung an der Erde'), ('2018-06-27', 'Bei Ryugu'), ('2019-02-22', 'Probe genommen'), ('2020-12-06', 'Proben zur Erde'), ('2026-07-05', 'An Torifune vorbei')], horizons=-37)
mission('osiris-rex', 'OSIRIS-REx', 2016, 'osiris', auch=['Bennu'], stationen=[('2016-09-08', 'Start'), ('2017-09-22', 'Schwung an der Erde'), ('2018-12-03', 'Bei Bennu'), ('2020-10-20', 'Probe genommen'), ('2023-09-24', 'Proben zur Erde')], horizons=-64)
mission('lucy', 'Lucy', 2021, 'lucy', 'jupiter', ['Trojaner'], [('2021-10-16', 'Start'), ('2022-10-16', 'Schwung an der Erde'), ('2023-11-01', 'An Dinkinesh vorbei'), ('2025-04-20', 'An Donaldjohanson vorbei'), ('2027-08-12', 'Erster Trojaner (geplant)')], -49)
mission('dart', 'DART', 2021, 'dart', auch=['Dimorphos'], stationen=[('2021-11-24', 'Start'), ('2022-09-26', 'Einschlag')], horizons=-135)
mission('psyche-sonde', 'Psyche', 2023, 'psyche', stationen=[('2023-10-13', 'Start'), ('2026-05-15', 'Schwung am Mars'), ('2029-08-01', 'Ankunft (geplant)')], horizons=-255)

# ---------- Teleskope, die schon einen Platz im Buch haben ----------
def teleskop(id, name, jahr, schiff, auch): ding(id, name, 'mission', auch, jahr=jahr, schiff=schiff, ziel='erde')
teleskop('hubble', 'Teleskop Hubble', 1990, 'hubble', ['Hubble'])
teleskop('james-webb', 'Teleskop James Webb', 2021, 'webb', ['James Webb', 'JWST'])

# ---------- Satelliten mit eigener Seite (Bahnen live, js/iss.js) ----------
ding('starlink', 'Starlink-Ketten', 'ereignis', ['Starlink', 'Lichterkette'], jahr=2019)
def satellit(id, name, jahr, auch=(), schiff='satellit'): ding(id, name, 'erdsatellit', auch, jahr=jahr, schiff=schiff, ziel='erde')
satellit('envisat', 'Envisat', 2002)
satellit('terra', 'Terra', 1999, ['Erdbeobachtung'])
satellit('aqua', 'Aqua', 2002)
satellit('landsat', 'Landsat 8', 2013, ['Landsat'])
satellit('sentinel-1', 'Sentinel-1A', 2014, ['Sentinel', 'Radarsatellit', 'Copernicus'])
satellit('sentinel-2', 'Sentinel-2A', 2015, ['Sentinel', 'Copernicus'])
satellit('fermi', 'Teleskop Fermi', 2008, ['Fermi', 'Gammastrahlen'])
satellit('xrism', 'Teleskop XRISM', 2023, ['XRISM', 'Röntgenstrahlen'])
satellit('sonnensegel', 'Sonnensegel ACS3', 2024, ['ACS3', 'Solarsegel'], 'sonnensegel')

# ---------- Orte ----------
ding('apollo-11', 'Apollo 11', 'flug', ['Mondlandung', 'Apollo', 'Adler', 'Eagle', 'Columbia'], breite=0.674, laenge=23.473, jahr=1969, schiff='apollo', ziel='mond')
def ort(id, name, art, breite, laenge, jahr=None, auch=(), schiff=None, **mehr):
    ding(id, name, art, auch, breite=breite, laenge=laenge, jahr=jahr, schiff=schiff, **mehr)
ort('luna-9', 'Luna 9', 'landung', 7.08, -64.37, 1966, schiff='luna9')
ort('apollo-12', 'Apollo 12', 'landung', -3.012, -23.422, 1969, schiff='lm')
ort('lunochod-1', 'Lunochod 1', 'landung', 38.24, -35.0, 1970, ['Luna 17'], 'lunochod')
for id, name, b, l, j in [('apollo-14', 'Apollo 14', -3.645, -17.471, 1971), ('apollo-15', 'Apollo 15', 26.132, 3.634, 1971), ('apollo-16', 'Apollo 16', -8.973, 15.500, 1972), ('apollo-17', 'Apollo 17', 20.191, 30.772, 1972)]:
    ort(id, name, 'landung', b, l, j, schiff='lm')
ort('change-4', 'Chang’e 4', 'landung', -45.44, 177.60, 2019, ['Mondrückseite'], 'lander')
ort('chandrayaan-3', 'Chandrayaan-3', 'landung', -69.37, 32.32, 2023, schiff='lander')
ort('change-6', 'Chang’e 6', 'landung', -41.64, -153.99, 2024, schiff='lander')
ort('tycho', 'Tycho', 'krater', -43.31, -11.36)
ort('kopernikus', 'Krater Kopernikus', 'krater', 9.62, -20.08, auch=['Copernicus'])
ort('meer-der-ruhe', 'Meer der Ruhe', 'krater', 8.5, 31.4, auch=['Mare Tranquillitatis'])
# Orte auf dem Mars: `auf` nennt den Himmelskörper (ohne Angabe: Mond). Länge nach Osten.
def mars(id, name, art, breite, laenge, jahr=None, auch=(), schiff=None, **mehr):
    ort(id, name, art, breite, laenge, jahr, auch, schiff, auf='mars', **mehr)
mars('viking-1', 'Viking 1', 'landung', 22.27, -47.95, 1976, schiff='viking')
mars('viking-2', 'Viking 2', 'landung', 47.97, 134.26, 1976, schiff='viking')
mars('pathfinder', 'Pathfinder', 'landung', 19.13, -33.22, 1997, ['Sojourner'], 'rover')
mars('spirit', 'Spirit', 'landung', -14.57, 175.47, 2004, schiff='rover')
mars('opportunity', 'Opportunity', 'landung', -1.95, -5.53, 2004, schiff='rover')
mars('phoenix', 'Phoenix', 'landung', 68.22, -125.75, 2008, schiff='phoenix')
mars('curiosity', 'Curiosity', 'landung', -4.59, 137.44, 2012, ['Marsrover', 'Gale'], 'curiosity', horizons=-76,
     stationen=[[15304, 'Start'], [15558, 'Landung auf dem Mars']])
mars('insight', 'InSight', 'landung', 4.50, 135.62, 2018, schiff='phoenix')
mars('perseverance', 'Perseverance', 'landung', 18.44, 77.45, 2021, ['Ingenuity', 'Jezero'], 'curiosity')
mars('zhurong', 'Zhurong', 'landung', 25.07, 109.93, 2021, ['Tianwen-1'], 'rover')
mars('olympus-mons', 'Olympus Mons', 'gegend', 18.65, -133.8)
mars('valles-marineris', 'Valles Marineris', 'gegend', -13.9, -59.2, auch=['Mariner-Täler'])
mars('hellas', 'Hellas-Becken', 'gegend', -42.4, 70.5, auch=['Hellas Planitia'])
# ---------- Der Himmel über dir ----------
# Kennungen wie im Astronomie-Buch; `sternbild` ist die Übersicht
ding('sternbild', 'Sternenhimmel', 'himmel', ['Sterne', 'Sternbild', 'Sternbilder', 'Sternkarte', 'Himmel', 'heute Abend'])
ding('grosser-baer', 'Großer Bär', 'sternbild', ['Großer Wagen', 'Ursa Major'])
ding('orion', 'Orion', 'sternbild', ['Himmelsjäger'])
ding('kassiopeia', 'Kassiopeia', 'sternbild', ['Himmels-W', 'Cassiopeia'])
ding('polarstern', 'Polarstern', 'fixstern', ['Polaris', 'Nordstern'])
ding('sirius', 'Sirius', 'fixstern', ['Hundsstern'])
ding('beteigeuze', 'Beteigeuze', 'fixstern', ['Betelgeuse'])
ding('andromeda', 'Andromedagalaxie', 'nebel', ['Andromedanebel', 'M31'])
ding('orionnebel', 'Orionnebel', 'nebel', ['M42'])
ding('mondphasen', 'Mondphasen', 'ereignis', ['Vollmond', 'Neumond', 'Mondkalender'])
ding('sonnenfinsternis', 'Sonnenfinsternisse', 'ereignis', ['Sonnenfinsternis', 'Eklipse'])
ding('mondfinsternis', 'Mondfinsternisse', 'ereignis', ['Mondfinsternis', 'Blutmond'])

# ---------- Begriffe aus dem Buch, die man zeigen kann ----------
ort('roter-fleck', 'Großer Roter Fleck', 'gegend', -19.3, -48.2, auch=['roter Fleck'], auf='jupiter')
mars('polkappen', 'Nordpolkappe', 'gegend', 86, 0, auch=['Polkappen', 'Polkappen des Mars'])
ort('mondmeer', 'Regenmeer', 'gegend', 32.8, -15.6, auch=['Mondmeer', 'Mondmeere', 'Mare Imbrium'])
ort('mondkrater', 'Krater Clavius', 'krater', -58.8, -14.1, auch=['Mondkrater', 'Clavius'])
ort('mondrueckseite', 'Mondrückseite', 'gegend', 5, 180, auch=['Rückseite des Mondes'])
# `bahn`: eigene Bahn um die Sonne (js/bahnen.js), sichtbar im Sonnensystem, wenn gewählt
ding('ceres', 'Ceres', 'zwergplanet', radius=470, bahn=True)
ding('vesta', 'Vesta', 'asteroid', ['Asteroid Vesta'], radius=263, bahn=True)
ding('halley', 'Halleyscher Komet', 'komet', ['Halley', 'Komet Halley'], radius=6, bahn=True)
ding('asteroidenguertel', 'Asteroidengürtel', 'guertel', ['Asteroiden'], bahn=True)
ding('kuiperguertel', 'Kuipergürtel', 'guertel', bahn=True)
# Raumfahrzeuge ohne eigene Mission: `schiff` ist das Modell
for id, name, schiff, auch in [('saturn-v', 'Saturn V', 'saturnv', ['Mondrakete']), ('apollo-raumschiff', 'Apollo-Raumschiff', 'apollo', ['Kommandokapsel']),
    ('mondfaehre', 'Mondfähre', 'mondfaehre', ['Lunar Module']), ('orion-raumschiff', 'Orion-Raumschiff', 'orion', []), ('rover', 'Rover', 'curiosity', ['Marsfahrzeug'])]:
    ding(id, name, 'fahrzeug', auch, schiff=schiff)
# `zeigt`: Der Begriff hat kein eigenes Bild; gezeigt wird dieses Beispiel (Ding oder Punkt am Himmel aus build/sterne.py)
for id, name, zeigt, beispiel, auch in [
    ('saturnringe', 'Ringe des Saturn', 'saturn', None, ['Saturnringe']), ('cassini-teilung', 'Cassinische Teilung', 'saturn', None, ['Cassini-Teilung']),
    ('kepler-gesetze', 'Keplersche Gesetze', 'sonnensystem', None, ['Kepler']), ('komet', 'Komet', 'halley', None, ['Kometen']),
    ('asteroid', 'Asteroid', 'vesta', None, ['Kleinplanet']), ('sonnenfleck', 'Sonnenflecken', 'sonne', None, ['Sonnenfleck']),
    ('raumsonde', 'Raumsonde', 'voyager-1', None, ['Sonde']),
    ('raumstation', 'Raumstation', 'iss', None, []), ('rakete', 'Rakete', 'saturn-v', None, ['Raketen']),
    ('milchstrasse', 'Milchstraße', 'milchzentrum', 'Mitte der Milchstraße', ['Galaxis']), ('schwarzes-loch', 'Schwarzes Loch', 'milchzentrum', 'Sagittarius A* in der Mitte der Milchstraße', []),
    ('galaxie', 'Galaxie', 'andromeda', 'Andromedagalaxie', ['Galaxien']), ('gasnebel', 'Gasnebel', 'orionnebel', 'Orionnebel', []),
    ('supernova', 'Supernova', 'krebsnebel', 'Krebsnebel, Supernova von 1054', []), ('neutronenstern', 'Neutronenstern', 'krebsnebel', 'Stern im Krebsnebel', []),
    ('pulsar', 'Pulsar', 'krebsnebel', 'Krebspulsar', []), ('roter-riese', 'Roter Riese', 'beteigeuze', 'Beteigeuze', []),
    ('exoplanet', 'Exoplanet', 'pegasi51', '51 Pegasi, Planet gefunden 1995', ['Exoplaneten'])]:
    ding(id, name, 'begriff', auch, zeigt=zeigt, beispiel=beispiel)
# Bewegte Bilder (js/modelle.js)
ding('tag-nacht', 'Tag und Nacht', 'modell', ['Tag', 'Nacht'])
ding('jahreszeiten', 'Jahreszeiten', 'modell', ['Sommer', 'Winter', 'Frühling', 'Herbst'])
ding('gezeiten', 'Gezeiten', 'modell', ['Ebbe und Flut', 'Springflut', 'Nippflut'])
for id, name, zeigt, beispiel, auch in [('erddrehung', 'Erddrehung', 'tag-nacht', 'Tag und Nacht', []), ('achsneigung', 'Neigung der Erdachse', 'jahreszeiten', 'Jahreszeiten', ['Erdachse']),
    ('erdbahn', 'Erdbahn', 'jahreszeiten', 'Jahreszeiten', [])]:
    ding(id, name, 'begriff', auch, zeigt=zeigt, beispiel=beispiel)
ding('satellit', 'Satelliten', 'ereignis', ['Satellit', 'Überflug', 'Flugbahn', 'Starlink'])
ding('sternschnuppe', 'Sternschnuppen', 'ereignis', ['Sternschnuppe', 'Meteor', 'Perseiden', 'Geminiden'])
ids = {d['id'] for d in D}
assert len(ids) == len(D)
assert all(i in ids for g in GRUPPEN for i in g[2]), [i for g in GRUPPEN for i in g[2] if i not in ids]
json.dump(dict(paket='himmel', name='Himmel', gruppen=GRUPPEN, dinge=D), open('../daten/himmel.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(D), 'Dinge')
