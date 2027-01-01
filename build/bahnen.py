"""Holt die echten Flugbahnen bei JPL Horizons: python3 build/bahnen.py  ->  daten/bahnen.json, daten/artemis1.json, artemis2.json

bahnen.json: je Mission Punkte [Tage seit 1970, x, y, z] um die Sonne in AE (Ekliptik J2000).
artemis*.json: wie apollo11.json (Sekunden seit dem Start, km um die Erde). Nach build/himmel.py ausführen."""
import json, math, os, re, time, urllib.parse, urllib.request
from datetime import datetime, timedelta, timezone
os.chdir(os.path.dirname(os.path.abspath(__file__)))
MONATE = 'JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split()
ZWISCHEN = '.horizons'   # Zwischenspeicher, nicht eingecheckt
os.makedirs(ZWISCHEN, exist_ok=True)

def frage(nummer, von, bis, schritt, mitte='500@10', einheit='AU-D'):
    merk = f'{ZWISCHEN}/{nummer}_{mitte[4:]}_{von:%Y%m%d%H%M}_{bis:%Y%m%d}_{schritt.replace(" ", "")}.txt'
    if os.path.exists(merk): return open(merk).read()
    p = dict(format='text', COMMAND=f"'{nummer}'", OBJ_DATA='NO', EPHEM_TYPE='VECTORS', CENTER=f"'{mitte}'", REF_PLANE='ECLIPTIC', OUT_UNITS=f"'{einheit}'",
             VEC_TABLE="'1'", CSV_FORMAT='YES', START_TIME=f"'{von:%Y-%m-%d %H:%M}'", STOP_TIME=f"'{bis:%Y-%m-%d %H:%M}'", STEP_SIZE=f"'{schritt}'")
    url = 'https://ssd.jpl.nasa.gov/api/horizons.api?' + urllib.parse.urlencode(p)
    for versuch in range(5):
        try: t = urllib.request.urlopen(url, timeout=120).read().decode(); break
        except OSError: time.sleep(5 * (versuch + 1))
    if '$$SOE' in t: open(merk, 'w').write(t)
    time.sleep(1)
    return t

def grenze(t, wort):
    m = re.search(wort + r' A\.D\. (\d{4})-([A-Z]{3})-(\d\d) (\d\d):(\d\d)', t)
    return m and datetime(int(m[1]), MONATE.index(m[2]) + 1, int(m[3]), int(m[4]), int(m[5]), tzinfo=timezone.utc)

def hole(nummer, von, bis, schritt, **wo):
    """Punkte (Julianisches Datum, x, y, z); Anfang und Ende richten sich nach dem, was Horizons hat."""
    for _ in range(4):
        t = frage(nummer, von, bis, schritt, **wo)
        if '$$SOE' in t: break
        a, e = grenze(t, 'prior to'), grenze(t, 'after')
        if a and a >= von: von = a + timedelta(minutes=3)
        elif e and e <= bis: bis = e - timedelta(minutes=3)
        else: raise SystemExit(f'{nummer}: {t[-600:]}')
    zeilen = t.split('$$SOE')[1].split('$$EOE')[0].strip().splitlines()
    return [(float(z.split(',')[0]), *[float(x) for x in z.split(',')[2:5]]) for z in zeilen]

def knapp(p, erlaubt, laengstens):
    """Punkte sparen (Douglas-Peucker nach der Zeit): erlaubt = größter Fehler, laengstens = größte Lücke."""
    behalten, stapel = {0, len(p) - 1}, [(0, len(p) - 1)]
    while stapel:
        a, b = stapel.pop()
        if b - a < 2: continue
        def fehler(i):
            s = (p[i][0] - p[a][0]) / (p[b][0] - p[a][0])
            return math.dist([p[a][k] + (p[b][k] - p[a][k]) * s for k in (1, 2, 3)], p[i][1:]) / erlaubt(p[i])
        i = max(range(a + 1, b), key=fehler)
        if fehler(i) <= 1 and p[b][0] - p[a][0] <= laengstens(p[i]): continue
        if fehler(i) <= 1: i = (a + b) // 2
        behalten.add(i); stapel += [(a, i), (i, b)]
    return [p[i] for i in sorted(behalten)]

utc = lambda *a: datetime(*a, tzinfo=timezone.utc)
tag = lambda n: utc(1970, 1, 1) + timedelta(days=n)
HEUTE = (utc(2027, 1, 1) - utc(1970, 1, 1)).days

# ---------- um die Sonne ----------
bahnen = {}
for d in json.load(open('../daten/himmel.json'))['dinge']:
    if not d.get('horizons'): continue
    st = d['stationen']; start, letzte = st[0][0], st[-1][0]
    # Wer heute noch fliegt, dessen Bahn reicht bis heute oder bis zum geplanten Ziel
    offen = d['id'] in ('pioneer-10', 'voyager-1', 'voyager-2', 'new-horizons', 'juice', 'europa-clipper', 'psyche-sonde', 'lucy', 'juno', 'hayabusa2', 'parker-solar-probe', 'bepicolombo', 'mars-express')
    ende = max(letzte, HEUTE) if offen else letzte + 2
    p = hole(d['horizons'], tag(start + 1), tag(ende), '1 d')
    p = knapp(p, lambda z: .004 + .002 * math.hypot(*z[1:]), lambda z: max(8, 40 * math.hypot(*z[1:]) ** 1.5))
    # Der erste Punkt ist der Start an der Erde
    e = hole(399, tag(start), tag(start + 1), '1 d')[0]
    bahnen[d['id']] = [[round(z[0] - 2440587.5, 2), *[round(x, 4) for x in z[1:]]] for z in [e] + p]
    print(d['id'], len(bahnen[d['id']]), 'Punkte bis', tag(bahnen[d['id']][-1][0]).date(), flush=True)
json.dump(bahnen, open('../daten/bahnen.json', 'w'), separators=(',', ':'))

# ---------- Artemis ----------
EPS = math.radians(23.43929)
def erdort(start, t, breite, laenge, h=0):
    d = (start.timestamp() + t) / 86400 + 2440587.5 - 2451545.0
    w = math.radians(280.46061837 + 360.98564736629 * d + laenge); b = math.radians(breite)
    q = (math.cos(b) * math.cos(w), math.cos(b) * math.sin(w), math.sin(b))
    return [(6378.137 + h) * x for x in (q[0], q[1] * math.cos(EPS) + q[2] * math.sin(EPS), -q[1] * math.sin(EPS) + q[2] * math.cos(EPS))]

def artemis(datei, nummer, start, wasser, stationen, ziel):
    jd0 = start.timestamp() / 86400 + 2440587.5
    sek = lambda z: (round((z[0] - jd0) * 86400), *z[1:])
    erde = dict(mitte='500@399', einheit='KM-S')
    schiff = [sek(z) for z in hole(nummer, start + timedelta(hours=1), wasser, '4 m', **erde)]
    ende = round((wasser - start).total_seconds())
    mond = [sek(z) for z in hole(301, start - timedelta(hours=1), wasser + timedelta(hours=2), '1 h', **erde)]
    def mondnah(z):
        i = min(range(len(mond)), key=lambda i: abs(mond[i][0] - z[0]))
        return math.dist(mond[i][1:], z[1:]) < 30000
    # Vom Startplatz zur ersten gemessenen Stelle und vom letzten Punkt ins Meer
    anfang = [(0, *erdort(start, 0, 28.61, -80.60))]
    a = anfang[0]; b = schiff[0]
    for i in range(1, 40):
        s = i / 40; r = (6378 * (1 - s) + math.hypot(*b[1:]) * s); v = [a[k] / 6378 * (1 - s) + b[k] / math.hypot(*b[1:]) * s for k in (1, 2, 3)]; n = math.hypot(*v)
        anfang.append((round(b[0] * s * s), *[x / n * max(r, 6378 + 185 * min(1, 4 * s)) for x in v]))
    zuletzt = (ende, *erdort(start, ende, *ziel))
    schiff = anfang + knapp(schiff, lambda z: 8 if mondnah(z) else max(5, math.hypot(*z[1:]) * .0008), lambda z: 600 if mondnah(z) else 7200 if math.hypot(*z[1:]) > 60000 else 900) + [zuletzt]
    st = [dict(t=max(0, min(ende, round((t - start).total_seconds()))), id=i, name=n, blick=b) for t, i, n, b in stationen]
    rund = lambda l: [[z[0], *[round(c, 1) for c in z[1:]]] for z in l]
    mitte = next(s['t'] for s in st if s['id'] == 'vorbeiflug')
    json.dump(dict(start=start.timestamp(), ende=ende, mitte=mitte, mond=rund(mond), schiff=rund(schiff), stationen=st), open('../daten/' + datei, 'w'), separators=(',', ':'), ensure_ascii=False)
    print(datei, len(schiff), 'Punkte')

artemis('artemis1.json', -1023, utc(2022, 11, 16, 6, 47), utc(2022, 12, 11, 17, 40), [
    (utc(2022, 11, 16, 6, 47), 'start', 'Start', 'erde'), (utc(2022, 11, 16, 8, 30), 'zum-mond', 'Kurs auf den Mond', 'erde'),
    (utc(2022, 11, 21, 12, 45), 'vorbeiflug', 'Dicht am Mond vorbei', 'mond'), (utc(2022, 11, 25, 21, 52), 'weite-bahn', 'Auf der weiten Bahn', 'alles'),
    (utc(2022, 11, 28, 21, 0), 'fernster-punkt', 'Am weitesten von der Erde', 'alles'), (utc(2022, 12, 5, 16, 43), 'rueckflug', 'Heimflug', 'mond'),
    (utc(2022, 12, 11, 17, 20), 'eintritt', 'Eintritt in die Luft', 'erde'), (utc(2022, 12, 11, 17, 40), 'wasserung', 'Wasserung', 'erde')], (28.0, -118.0))
artemis('artemis2.json', -1024, utc(2026, 4, 1, 22, 35), utc(2026, 4, 11, 0, 7), [
    (utc(2026, 4, 1, 22, 35), 'start', 'Start', 'erde'), (utc(2026, 4, 2, 23, 50), 'zum-mond', 'Kurs auf den Mond', 'erde'),
    (utc(2026, 4, 4, 22, 0), 'unterwegs', 'Unterwegs', 'alles'), (utc(2026, 4, 6, 23, 0), 'vorbeiflug', 'Hinter dem Mond', 'mond'),
    (utc(2026, 4, 9, 0, 0), 'rueckflug', 'Heimflug', 'alles'), (utc(2026, 4, 10, 23, 53), 'eintritt', 'Eintritt in die Luft', 'erde'),
    (utc(2026, 4, 11, 0, 7), 'wasserung', 'Wasserung', 'erde')], (32.5, -117.5))
