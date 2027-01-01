"""Sterne und Sternbilder für den Himmel: python3 build/sterne.py  ->  daten/sterne.json  (braucht Netz)

Aus d3-celestial von Olaf Frohn (BSD-Lizenz, lib/d3-celestial-LICENSE), geholt als npm-Paket:
Sterne bis 5,5 Größenklassen (Hipparcos), Figuren und deutsche Namen der Sternbilder. Orte für das Jahr 2000."""
import io, json, os, tarfile, urllib.request
os.chdir(os.path.dirname(os.path.abspath(__file__)))
PAKET = 'https://registry.npmjs.org/d3-celestial/-/d3-celestial-0.7.35.tgz'
tar = tarfile.open(fileobj=io.BytesIO(urllib.request.urlopen(PAKET, timeout=120).read()))
lies = lambda n: json.load(tar.extractfile('package/data/' + n))['features']

def ort(k):  # Länge −180…180 -> Rektaszension 0…360
    return [round(k[0] % 360, 2), round(k[1], 2)]
# Helle Sterne mit Namen: Hipparcos-Nummer -> (Name, Kennung in der Library)
NAMEN = {32349: 'Sirius', 30438: 'Canopus', 69673: 'Arktur', 91262: 'Wega', 24608: 'Capella', 24436: 'Rigel', 37279: 'Prokyon', 27989: 'Beteigeuze',
    97649: 'Atair', 21421: 'Aldebaran', 80763: 'Antares', 65474: 'Spica', 37826: 'Pollux', 113368: 'Fomalhaut', 102098: 'Deneb', 49669: 'Regulus',
    36850: 'Kastor', 25336: 'Bellatrix', 25428: 'Elnath', 54061: 'Dubhe', 65378: 'Mizar', 67301: 'Benetnasch', 11767: 'Polarstern', 14576: 'Algol',
    7588: 'Achernar', 60718: 'Acrux', 68702: 'Hadar', 71683: 'Alpha Centauri'}
DINGE = {32349: 'sirius', 27989: 'beteigeuze', 11767: 'polarstern'}
sterne = []
for s in sorted(lies('stars.6.json'), key=lambda s: s['properties']['mag']):
    m = s['properties']['mag']
    if m > 5.5: continue
    bv = s['properties'].get('bv') or 0.6
    e = ort(s['geometry']['coordinates']) + [round(float(m), 1), round(float(bv), 1)]
    if s['id'] in NAMEN: e.append(NAMEN[s['id']])
    if s['id'] in DINGE: e.append(DINGE[s['id']])
    sterne.append(e)
assert sum(len(s) > 4 for s in sterne) == len(NAMEN), 'Name ohne Stern'
linien = {s['id']: s['geometry']['coordinates'] for s in lies('constellations.lines.json')}
BILD_DINGE = {'UMa': 'grosser-baer', 'Ori': 'orion', 'Cas': 'kassiopeia'}
bilder = []
for b in lies('constellations.json'):
    name = b['properties']['de'].replace('\u2005', ' ')
    if any(x['name'] == name for x in bilder): continue  # die Schlange hat zwei Teile
    e = dict(name=name, ort=ort(b['geometry']['coordinates']), rang=int(b['properties']['rank']), linien=[[ort(p) for p in l] for l in linien[b['id']]])
    if b['id'] in BILD_DINGE: e['ding'] = BILD_DINGE[b['id']]
    bilder.append(e)
# Dinge, die keine Sterne sind
orte = {'andromeda': [10.68, 41.27, 'Andromedagalaxie'], 'orionnebel': [83.82, -5.39, 'Orionnebel']}
# Nur gezeichnet, wenn gewählt (4. Eintrag): Beispiele zu Begriffen aus dem Buch und die Ausstrahlpunkte der Sternschnuppen
orte.update({id: [ra, dek, name, 1] for id, ra, dek, name in [('milchzentrum', 266.42, -29.01, 'Mitte der Milchstraße'), ('krebsnebel', 83.63, 22.01, 'Krebsnebel'), ('pegasi51', 344.37, 20.77, '51 Pegasi'),
    ('quadrantiden', 230, 49, 'Quadrantiden'), ('lyriden', 271, 34, 'Lyriden'), ('eta-aquariiden', 338, -1, 'Eta-Aquariiden'), ('perseiden', 48, 58, 'Perseiden'),
    ('orioniden', 95, 16, 'Orioniden'), ('leoniden', 152, 22, 'Leoniden'), ('geminiden', 112, 33, 'Geminiden')]})
json.dump(dict(sterne=sterne, bilder=bilder, orte=orte), open('../daten/sterne.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(sterne), 'Sterne,', len(bilder), 'Sternbilder')
