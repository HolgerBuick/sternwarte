"""Ortsnamen auf den Kugeln: python3 build/namen.py  ->  daten/namen.json

Amtliche Namen der Internationalen Astronomischen Union (Gazetteer of Planetary Nomenclature, USGS).
Je Himmelskörper eine Handvoll: erst die berühmten, dann die größten. Nur Namen und Lage."""
import io, json, os, re, urllib.request, zipfile
os.chdir(os.path.dirname(os.path.abspath(__file__)))
QUELLE = 'https://asc-planetarynames-data.s3.us-west-2.amazonaws.com/{}_nomenclature_center_pts.kmz'
ANZAHL = 9
KOERPER = {
    'merkur': ('MERCURY', ['Caloris Planitia', 'Kuiper', 'Rembrandt', 'Rachmaninoff', 'Beethoven', 'Bach', 'Goethe']),
    'io': ('IO', ['Loki Patera', 'Pele', 'Prometheus', 'Tvashtar Paterae', 'Boösaule Montes']),
    'europa-mond': ('EUROPA', ['Conamara Chaos', 'Pwyll', 'Thera Macula', 'Minos Linea', 'Tyre']),
    'ganymed': ('GANYMEDE', ['Galileo Regio', 'Marius Regio', 'Tros', 'Osiris', 'Uruk Sulcus']),
    'kallisto': ('CALLISTO', ['Valhalla', 'Asgard', 'Lofn', 'Heimdall']),
    'titan': ('TITAN', ['Kraken Mare', 'Ligeia Mare', 'Xanadu', 'Shangri-La', 'Menrva', 'Ontario Lacus', 'Selk']),
    'enceladus': ('ENCELADUS', ['Damascus Sulcus', 'Baghdad Sulcus', 'Ali Baba', 'Aladdin', 'Samarkand Sulci', 'Diyar Planitia']),
    'triton': ('TRITON', ['Mazomba', 'Abatos Planum', 'Akupara Maculae']),
    'pluto': ('PLUTO', ['Sputnik Planitia', 'Tombaugh Regio', 'Wright Mons', 'Burney', 'Hillary Montes', 'Belton Regio']),
    'charon': ('CHARON', ['Argo Chasma', 'Dorothy', 'Mordor Macula', 'Caleuche Chasma']),
    'phobos': ('PHOBOS', ['Stickney', 'Hall', 'Kepler Dorsum']),
}
alle = {}
for id, (quelle, beruehmt) in KOERPER.items():
    daten = urllib.request.urlopen(urllib.request.Request(QUELLE.format(quelle), headers={'User-Agent': 'Mozilla/5.0 sternwarte'}), timeout=300).read()
    kml = zipfile.ZipFile(io.BytesIO(daten)).read(quelle + '_nomenclature_center_pts.kml').decode()
    orte = [dict(re.findall(r'<SimpleData name="(\w+)">(.*?)</SimpleData>', p)) for p in re.findall(r'<Placemark.*?</Placemark>', kml, re.S)]
    nach = {o['clean_name'].strip(): o for o in orte}
    wahl = [nach[n] for n in beruehmt if n in nach]
    print(id, len(orte), 'Namen; fehlt:', [n for n in beruehmt if n not in nach])
    for o in sorted(orte, key=lambda o: -float(o['diameter'])):
        if len(wahl) >= ANZAHL: break
        # Nicht dicht neben einen schon gewählten Namen
        if all(abs(float(o['center_lat']) - float(w['center_lat'])) > 14 or abs((float(o['center_lon']) - float(w['center_lon']) + 180) % 360 - 180) > 22 for w in wahl): wahl.append(o)
    alle[id] = [[o['clean_name'].strip(), round(float(o['center_lat']), 1), round((float(o['center_lon']) + 180) % 360 - 180, 1)] for o in wahl]
json.dump(alle, open('../daten/namen.json', 'w'), ensure_ascii=False, separators=(',', ':'))
