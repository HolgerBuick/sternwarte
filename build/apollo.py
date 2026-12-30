"""Rechnet den Flug von Apollo 11 nach: python3 build/apollo.py  ->  daten/apollo11.json

Grundlage sind die Zeiten aus dem Missionsbericht der NASA und die wirkliche Mondbahn vom Juli 1969 (build/mond_1969.csv, JPL Horizons).
Hin- und Rückflug werden mit der Schwerkraft von Erde und Mond gerechnet; gesucht wird die Geschwindigkeit, mit der das Schiff zur richtigen
Zeit am richtigen Ort ankommt. Die Umlaufbahnen sind vereinfachte Kreise. Alles in km, Erdmittelpunkt, Ekliptik J2000."""
import json, math, os
from datetime import datetime, timezone
import numpy as np
os.chdir(os.path.dirname(os.path.abspath(__file__)))
GE, GM, RE, RM = 398600.4418, 4902.8001, 6378.137, 1737.4
EPS = math.radians(23.43929)   # Schiefe der Ekliptik
zeit = lambda s: datetime.fromisoformat(s).replace(tzinfo=timezone.utc).timestamp()
START = zeit('1969-07-16T13:32:00')
def get(h, m=0, s=0): return h*3600 + m*60 + s      # Zeit seit dem Start

# ---- Mond: kubisch zwischen den Stundenwerten
roh = open('mond_1969.csv').read().split('$$SOE')[1].split('$$EOE')[0].strip().splitlines()
M = np.array([[float(x) for x in z.split(',')[2:8]] for z in roh])
T0 = (float(roh[0].split(',')[0]) - 2440587.5)*86400 - START
def mond(t):
    u = (t - T0)/3600; i = min(max(int(u), 0), len(M)-2); s = u - i; a, b = M[i], M[i+1]
    return ((2*s**3-3*s*s+1)*a[:3] + (s**3-2*s*s+s)*3600*a[3:] + (-2*s**3+3*s*s)*b[:3] + (s**3-s*s)*3600*b[3:])

def einheit(v): return v/np.linalg.norm(v)
Z = np.array([0, 0, 1.0])
def mondachsen(t):
    """Gebundene Drehung: Länge 0 zeigt zur Erde (Libration vernachlässigt)."""
    x = einheit(-mond(t)); z = einheit(Z - x*x.dot(Z)); return x, np.cross(z, x), z
def mondort(t, breite, laenge, h=0):
    x, y, z = mondachsen(t); b, l = math.radians(breite), math.radians(laenge)
    return mond(t) + (RM+h)*(math.cos(b)*math.cos(l)*x + math.cos(b)*math.sin(l)*y + math.sin(b)*z)
def erdort(t, breite, laenge, h=0):
    d = (START + t)/86400 + 2440587.5 - 2451545.0
    w = math.radians(280.46061837 + 360.98564736629*d + laenge); b = math.radians(breite)
    q = np.array([math.cos(b)*math.cos(w), math.cos(b)*math.sin(w), math.sin(b)])
    return (RE+h)*np.array([q[0], q[1]*math.cos(EPS)+q[2]*math.sin(EPS), -q[1]*math.sin(EPS)+q[2]*math.cos(EPS)])

# ---- Freier Flug
def zug(t, r):
    m = mond(t); d = r - m
    # Die Erde wird vom Mond selbst angezogen: dieser Anteil gehört abgezogen
    return -GE*r/np.linalg.norm(r)**3 - GM*d/np.linalg.norm(d)**3 - GM*m/np.linalg.norm(m)**3
def fliege(t, r, v, bis, spur=None):
    richtung = 1 if bis > t else -1
    while abs(bis - t) > 1e-6:
        nah = min(np.linalg.norm(r), np.linalg.norm(r - mond(t))*3)
        h = richtung*min(abs(bis - t), max(4.0, min(900.0, nah/250)))
        a1 = zug(t, r); k1r, k1v = v, a1
        k2r, k2v = v + h/2*k1v, zug(t+h/2, r + h/2*k1r)
        k3r, k3v = v + h/2*k2v, zug(t+h/2, r + h/2*k2r)
        k4r, k4v = v + h*k3v, zug(t+h, r + h*k3r)
        r = r + h/6*(k1r+2*k2r+2*k3r+k4r); v = v + h/6*(k1v+2*k2v+2*k3v+k4v); t += h
        if spur is not None: spur.append((t, r.copy()))
    return r, v
def suche(fehler, x, schritt, runden=60):
    """Levenberg-Marquardt, bis die Fehler verschwinden."""
    f = fehler(x); mu = 1e-3
    for _ in range(runden):
        if np.linalg.norm(f) < 1e-4: break
        J = np.array([(fehler(x + np.eye(len(x))[i]*schritt[i]) - f)/schritt[i] for i in range(len(x))]).T
        S = J*schritt
        d = -np.linalg.solve(S.T@S + mu*np.eye(len(x)), S.T@f)*schritt
        g = fehler(x + d)
        if np.linalg.norm(g) < np.linalg.norm(f): x, f, mu = x + d, g, mu/4
        else: mu *= 8
    return x, f

# ---- Hinflug: von der Erdbahn (TLI) hinter den Mond (LOI)
TLI, LOI = get(2, 50, 13), get(75, 49, 50)
ZIEL_R = RM + 111
ex, ey, _ = mondachsen(LOI); m1 = mond(LOI)
bahn_n = einheit(np.cross(mond(LOI-1800), mond(LOI+1800)))
q1 = einheit(-mond(LOI)); q2 = np.cross(bahn_n, q1)
def abflug(x):
    vr, vt, vn, wo = x
    p = math.cos(wo)*q1 + math.sin(wo)*q2; tang = np.cross(bahn_n, p)
    return p*(RE+334), vr*p + vt*tang + vn*bahn_n
def fehler_hin(x):
    r, v = abflug(x); r, v = fliege(TLI, r, v, LOI)
    d = r - mond(LOI); vd = v - (mond(LOI+60)-mond(LOI-60))/120
    u = einheit(d)
    return np.array([(np.linalg.norm(d)-ZIEL_R)/100, u.dot(vd)*3, (1 - u.dot(-ex))*3, u.dot(bahn_n)])
bester = None
for wo in (-0.6, -0.3, 0.0, 0.3):
    for vt in (10.82, 10.85, 10.87):
        x, f = suche(fehler_hin, np.array([0.8, vt, 0.0, wo]), np.array([1e-4, 1e-5, 1e-4, 1e-4]), 40)
        r, v = abflug(x); tempo = np.linalg.norm(v)
        if bester is None or np.linalg.norm(f) < np.linalg.norm(bester[1]): bester = (x, f)
        if np.linalg.norm(f) < 0.05 and 10.7 < tempo < 10.95: break
    else: continue
    break
x, f = bester
r0, v0 = abflug(x); hin = [(TLI, r0)]; rl, vl = fliege(TLI, r0, v0, LOI, hin)
print('Hinflug: Fehler', f.round(3), 'Tempo', round(np.linalg.norm(v0), 3), 'km/s, Höhe am Mond', round(np.linalg.norm(rl-mond(LOI))-RM), 'km')

# ---- Mondumlauf: Kreis, der über den Landeplatz führt, rückläufig
LAND, TRENN, AUF, KOPPEL, TEI = get(102, 45, 40), get(100, 12), get(124, 22), get(128, 3), get(135, 23, 42)
ORT = (0.674, 23.473)
def im_mond(t, p):   # Richtung im mitgedrehten Mond
    return np.array([p.dot(a) for a in mondachsen(t)])
def aus_mond(t, k): return sum(c*a for c, a in zip(k, mondachsen(t)))
p0 = einheit(im_mond(LOI, rl - mond(LOI)))
site = einheit(im_mond(LAND, mondort(LAND, *ORT) - mond(LAND)))
n = einheit(np.cross(p0, site))
if n[2] > 0: n = -n
p90 = np.cross(n, p0)
# Umlaufzeit so, dass TEI wie in Wirklichkeit über der Rückseite liegt (Länge ~180)
def winkel(k): return math.atan2(k.dot(p90), k.dot(p0))
grund = math.sqrt(GM/ZIEL_R**3)
rueckseite = winkel(einheit(np.array([-1, 0, 0]) - n*n[0]*-1))
runden = round((grund*(TEI-LOI) - rueckseite)/(2*math.pi))
om = (rueckseite + 2*math.pi*runden)/(TEI-LOI)
def umlauf(t): a = om*(t-LOI); return mond(t) + ZIEL_R*aus_mond(t, math.cos(a)*p0 + math.sin(a)*p90)
def tempo_umlauf(t): return (umlauf(t+1)-umlauf(t-1))/2

# ---- Rückflug: von der Mondbahn (TEI) zum Eintritt in die Lufthülle
EI, WASSER = get(195, 3, 5), get(195, 18, 35)
ziel = erdort(WASSER, 13.3, -169.15)
def fehler_rueck(v):
    r, w = fliege(TEI, umlauf(TEI), v, EI)
    # Eintrittshöhe 122 km, Bahnwinkel −6,5° wie in Wirklichkeit, und ungefähr über dem Wasserungsort
    winkel_ = math.degrees(math.asin(max(-1, min(1, einheit(r).dot(einheit(w))))))
    return np.array([(np.linalg.norm(r)-RE-122)/100, winkel_+6.5, *((einheit(r)-einheit(ziel))*0.3)])
vt0 = tempo_umlauf(TEI)
best = None
for plus in (0.85, 1.0, 0.7, 1.15):
    for nb in (0, 0.3, -0.3):
        eigen = einheit(vt0 - (mond(TEI+60)-mond(TEI-60))/120)      # Flugrichtung um den Mond
        start = vt0 + plus*eigen + nb*Z
        v, f = suche(fehler_rueck, start, np.full(3, 1e-5), 50)
        print('  Versuch', plus, nb, f.round(2), flush=True)
        if best is None or np.linalg.norm(f) < np.linalg.norm(best[1]): best = (v, f)
        if np.linalg.norm(f) < 0.3: break
    else: continue
    break
v, f = best
rueck = [(TEI, umlauf(TEI))]; re_, ve_ = fliege(TEI, umlauf(TEI), v, EI, rueck)
kleinste = min(np.linalg.norm(r - mond(t)) - RM for t, r in rueck)
print('Rückflug: Fehler', f.round(2), 'Eintrittstempo', round(np.linalg.norm(ve_), 2), 'km/s, tiefster Punkt über dem Mond', round(kleinste), 'km')

# ---- Zusammensetzen
def bogen(t1, t2, a, b, h1, h2, runden_=0, n_=200, mitte=np.zeros(3)):
    """Kreisbogen von Richtung a nach b, mit runden_ vollen Umläufen davor."""
    a, b = einheit(a), einheit(b); w = math.acos(max(-1, min(1, a.dot(b)))); quer = einheit(b - a*a.dot(b))
    ges = w + 2*math.pi*runden_
    return [(t1 + (t2-t1)*s, (h1+(h2-h1)*s)*(math.cos(ges*s)*a + math.sin(ges*s)*quer)) for s in np.linspace(0, 1, n_)]
start_ort = erdort(0, 28.61, -80.60)
schiff = bogen(0, get(0, 12), start_ort, erdort(get(0, 12), 29, -55), RE, RE+185, 0, 30)
schiff = [(get(0, 12)*math.sqrt(t/get(0, 12)), p) for t, p in schiff]      # beim Start erst langsam, dann immer schneller
schiff += bogen(get(0, 12), TLI, schiff[-1][1], r0, RE+185, RE+334, 1, 220)[1:]
schiff += hin[1:]
def stuecke(t1, t2, f_, schritt): return [(t, f_(t)) for t in np.linspace(t1, t2, max(2, int((t2-t1)/schritt)+1))]
schiff += stuecke(LOI, TEI, umlauf, 240)[1:]
schiff += rueck[1:]
schiff += [(t, p) for t, p in bogen(EI, WASSER, re_, ziel, RE+122, RE, 0, 40)][1:]
# Die Fähre „Adler“: Abstieg zum Landeplatz, warten, Aufstieg, ankoppeln
def abstieg(t):
    s = (t-TRENN)/(LAND-TRENN); a = einheit(im_mond(t, umlauf(t)-mond(t)))
    g = s**3; k = einheit((1-g)*a + g*site)
    return mond(t) + (ZIEL_R + (RM-ZIEL_R)*s**2)*aus_mond(t, k)
def aufstieg(t):
    s = (t-AUF)/(KOPPEL-AUF); a = einheit(im_mond(t, umlauf(t)-mond(t)))
    g = min(1, s*1.6); k = einheit((1-g)*site + g*a)
    return mond(t) + (RM + (ZIEL_R-RM)*min(1, s*2))*aus_mond(t, k)
faehre = stuecke(TRENN, LAND, abstieg, 120) + stuecke(LAND, AUF, lambda t: mondort(t, *ORT), 1800)[1:] + stuecke(AUF, KOPPEL, aufstieg, 120)[1:]

def knapp(l):   # Punkte sparen: nur, wo die Bahn sich krümmt oder lange nichts kam
    aus = [l[0]]
    for i in range(1, len(l)-1):
        t, p = l[i]; ta, pa = aus[-1]; tn, pn = l[i+1]
        gerade = pa + (pn-pa)*(t-ta)/(tn-ta)
        if np.linalg.norm(gerade-p) > max(3, min(np.linalg.norm(p-mond(t)), np.linalg.norm(p))*0.0006) or tn-ta > (3600 if np.linalg.norm(p) > 60000 else 240): aus.append(l[i])
    aus.append(l[-1])
    return [[round(float(t)), *[round(float(c), 1) for c in p]] for t, p in aus]

stationen = [
    (0, 'start', 'Start', 'Die Saturn V hebt in Florida ab, mit Neil Armstrong, Buzz Aldrin und Michael Collins.', 'erde'),
    (TLI, 'zum-mond', 'Kurs auf den Mond', 'Nach anderthalb Runden um die Erde zündet die dritte Stufe und schickt das Schiff auf den Weg.', 'erde'),
    (get(33), 'unterwegs', 'Unterwegs', 'Drei Tage dauert die Reise. Das Schiff wird dabei immer langsamer, bis der Mond stärker zieht als die Erde.', 'alles'),
    (LOI, 'mondbahn', 'In der Mondbahn', 'Hinter dem Mond, ohne Funkkontakt, bremst das Triebwerk. Das Schiff kreist jetzt um den Mond.', 'mond'),
    (TRENN, 'trennung', 'Die Fähre trennt sich', 'Armstrong und Aldrin steigen in die Mondfähre „Adler“. Collins bleibt im Mutterschiff „Columbia“.', 'mond'),
    (LAND, 'landung', 'Landung', '„Der Adler ist gelandet.“ Meer der Ruhe, 20. Juli 1969.', 'mond'),
    (get(109, 24, 15), 'erster-schritt', 'Erster Schritt', '„Das ist ein kleiner Schritt für einen Menschen, ein riesiger Sprung für die Menschheit.“', 'mond'),
    (AUF, 'aufstieg', 'Abflug vom Mond', 'Nach gut 21 Stunden hebt die obere Hälfte der Fähre wieder ab.', 'mond'),
    (KOPPEL, 'kopplung', 'Wieder vereint', 'Die Fähre koppelt an das Mutterschiff an.', 'mond'),
    (TEI, 'heimflug', 'Heimflug', 'Hinter dem Mond zündet das Triebwerk noch einmal: zurück zur Erde.', 'mond'),
    (EI, 'eintritt', 'Eintritt in die Luft', 'Mit fast 40 000 km/h trifft die Kapsel auf die Lufthülle.', 'erde'),
    (WASSER, 'wasserung', 'Wasserung', 'An Fallschirmen in den Pazifik, acht Tage nach dem Start.', 'erde'),
]
json.dump(dict(start=START, ende=WASSER,
    mond=[[round(float(t)), *[round(float(c), 1) for c in mond(t)]] for t in np.arange(-3600, WASSER+3600+1, 3600)],
    schiff=knapp(schiff), faehre=knapp(faehre),
    stationen=[dict(t=round(t), id=i, name=nm, text=x_, blick=b) for t, i, nm, x_, b in stationen]),
    open('../daten/apollo11.json', 'w'), ensure_ascii=False, separators=(',', ':'))
for h in (10, 26, 61.66):
    p = min(schiff, key=lambda z: abs(z[0]-h*3600))
    print(f'GET {p[0]/3600:.2f} h: {np.linalg.norm(p[1]):.0f} km von der Erde')
