"""Alles, was die App zeigen kann: python3 build/himmel.py  ->  daten/himmel.json

Hier werden Namen und Texte gepflegt. Kennung in der Konsole: himmel/<id>. Kennungen nie umbenennen.
`auch` sind weitere Namen für die Suche."""
import json, os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
D = []
def ding(id, name, art, text, werte=(), auch=(), **mehr):
    D.append(dict(id=id, name=name, art=art, text=text, werte=list(werte), auch=list(auch), **mehr))
def planet(id, name, en, text, durchmesser, tag, jahr, monde, grad, r, **mehr):
    ding(id, name, 'planet', text, [['Durchmesser', durchmesser], ['Ein Tag', tag], ['Ein Jahr', jahr], ['Monde', monde], ['Temperatur', grad]], [en], radius=r, bild=id, **mehr)

ding('sonnensystem', 'Sonnensystem', 'system', 'Die Sonne und alles, was um sie kreist. Abstände und Größen sind hier gestaucht, sonst sähe man außer der Sonne nichts.', auch=['Solar System', 'Planeten'])
ding('sonne', 'Sonne', 'stern', 'Unser Stern. In ihm steckt fast die ganze Masse des Sonnensystems.', [['Durchmesser', '1 392 700 km'], ['Drehung', '25 bis 35 Tage'], ['Oberfläche', 'rund 5500 °C'], ['Licht zur Erde', '8 Minuten 20 Sekunden']], ['Sun'], radius=696340, bild='sonne')
planet('merkur', 'Merkur', 'Mercury', 'Der kleinste Planet und der Sonne am nächsten.', '4879 km', '176 Erdentage', '88 Tage', 'keine', '−180 bis 430 °C', 2440)
planet('venus', 'Venus', 'Venus', 'Unter dichten Wolken der heißeste Planet. Sie dreht sich rückwärts.', '12 104 km', '117 Erdentage', '225 Tage', 'keine', 'rund 465 °C', 6052)
planet('erde', 'Erde', 'Earth', 'Der einzige Ort, von dem wir wissen, dass es dort Leben gibt.', '12 742 km', '24 Stunden', '365,25 Tage', '1', 'im Mittel 15 °C', 6371)
ding('mond', 'Mond', 'mond', 'Der Begleiter der Erde. Er zeigt ihr immer dieselbe Seite.', [['Durchmesser', '3475 km'], ['Abstand zur Erde', 'im Mittel 384 400 km'], ['Ein Umlauf', '27,3 Tage'], ['Temperatur', '−170 bis 120 °C']], ['Moon', 'Erdmond'], radius=1737, bild='mond')
planet('mars', 'Mars', 'Mars', 'Der rote Planet mit dem höchsten Berg und dem größten Graben im Sonnensystem.', '6779 km', '24 Stunden 40 Minuten', '687 Tage', '2', 'im Mittel −60 °C', 3390, auch_=None)
planet('jupiter', 'Jupiter', 'Jupiter', 'Der größte Planet, eine Kugel aus Gas. Der Große Rote Fleck ist ein Sturm, größer als die Erde.', '139 820 km', '10 Stunden', '11,9 Jahre', 'über 90', 'rund −110 °C', 69911)
planet('saturn', 'Saturn', 'Saturn', 'Der Planet mit den großen Ringen aus Eis und Gestein.', '116 460 km', '10,7 Stunden', '29,5 Jahre', 'über 140', 'rund −140 °C', 58232)
planet('uranus', 'Uranus', 'Uranus', 'Ein Eisriese, der auf der Seite liegt.', '50 724 km', '17 Stunden', '84 Jahre', 'über 25', 'rund −195 °C', 25362)
planet('neptun', 'Neptun', 'Neptune', 'Der fernste Planet, mit den schnellsten Winden.', '49 244 km', '16 Stunden', '165 Jahre', '16', 'rund −200 °C', 24622)
for d in D: d.pop('auch_', None)

ding('apollo-11', 'Apollo 11', 'flug', 'Die erste Landung von Menschen auf dem Mond, 16. bis 24. Juli 1969.', [['Besatzung', 'Armstrong, Aldrin, Collins'], ['Rakete', 'Saturn V'], ['Dauer', '8 Tage, 3 Stunden']], ['Mondlandung', 'Apollo', 'Adler', 'Eagle', 'Columbia'], breite=0.674, laenge=23.473, jahr=1969)
def ort(id, name, art, breite, laenge, text, jahr=None, auch=()):
    ding(id, name, art, text, [['Jahr', str(jahr)]] if jahr else [], auch, breite=breite, laenge=laenge, **({'jahr': jahr} if jahr else {}))
ort('luna-9', 'Luna 9', 'landung', 7.08, -64.37, 'Die erste weiche Landung auf dem Mond: eine Sonde aus der Sowjetunion.', 1966)
ort('apollo-12', 'Apollo 12', 'landung', -3.012, -23.422, 'Zweite bemannte Landung, ganz nah bei der Sonde Surveyor 3.', 1969)
ort('lunochod-1', 'Lunochod 1', 'landung', 38.24, -35.0, 'Das erste ferngesteuerte Fahrzeug auf dem Mond.', 1970, ['Luna 17'])
ort('apollo-14', 'Apollo 14', 'landung', -3.645, -17.471, 'Alan Shepard spielt auf dem Mond Golf.', 1971)
ort('apollo-15', 'Apollo 15', 'landung', 26.132, 3.634, 'Zum ersten Mal mit dem Mondauto.', 1971)
ort('apollo-16', 'Apollo 16', 'landung', -8.973, 15.500, 'Landung im Hochland.', 1972)
ort('apollo-17', 'Apollo 17', 'landung', 20.191, 30.772, 'Die bisher letzten Menschen auf dem Mond.', 1972)
ort('change-4', 'Chang’e 4', 'landung', -45.44, 177.60, 'Die erste Landung auf der Rückseite des Mondes, aus China.', 2019, ['Mondrückseite'])
ort('chandrayaan-3', 'Chandrayaan-3', 'landung', -69.37, 32.32, 'Indiens erste Landung, nahe am Südpol.', 2023)
ort('change-6', 'Chang’e 6', 'landung', -41.64, -153.99, 'Bringt zum ersten Mal Gestein von der Rückseite zur Erde.', 2024)
ort('tycho', 'Tycho', 'krater', -43.31, -11.36, 'Ein junger Krater mit hellen Strahlen, die man schon im Fernglas sieht.')
ort('kopernikus', 'Krater Kopernikus', 'krater', 9.62, -20.08, '93 Kilometer breit und fast 4 Kilometer tief.', auch=['Copernicus'])
ort('meer-der-ruhe', 'Meer der Ruhe', 'krater', 8.5, 31.4, 'Eine dunkle Ebene aus erstarrter Lava. Hier landete Apollo 11.', auch=['Mare Tranquillitatis'])
# Orte auf dem Mars: `auf` nennt den Himmelskörper (ohne Angabe: Mond). Länge nach Osten.
def mars(id, name, art, breite, laenge, text, jahr=None, auch=()):
    ort(id, name, art, breite, laenge, text, jahr, auch)
    D[-1]['auf'] = 'mars'
mars('viking-1', 'Viking 1', 'landung', 22.27, -47.95, 'Die erste Sonde, die lange vom Mars aus Bilder schickte, aus den USA.', 1976)
mars('viking-2', 'Viking 2', 'landung', 47.97, 134.26, 'Die Schwestersonde, viel weiter nördlich. Sie sah Reif auf dem Boden.', 1976)
mars('pathfinder', 'Pathfinder', 'landung', 19.13, -33.22, 'Bringt Sojourner mit, das erste Fahrzeug auf dem Mars.', 1997, ['Sojourner'])
mars('spirit', 'Spirit', 'landung', -14.57, 175.47, 'Ein Fahrzeug, das Gestein untersuchte, das einmal mit Wasser in Berührung war.', 2004)
mars('opportunity', 'Opportunity', 'landung', -1.95, -5.53, 'Fuhr fast 15 Jahre lang, weiter als ein Marathonlauf.', 2004)
mars('phoenix', 'Phoenix', 'landung', 68.22, -125.75, 'Gräbt nahe am Nordpol und findet Wassereis im Boden.', 2008)
mars('curiosity', 'Curiosity', 'landung', -4.59, 137.44, 'Ein Labor auf Rädern im Krater Gale. Es zeigt: Dort gab es einmal Seen.', 2012, ['Marsrover', 'Gale'])
mars('insight', 'InSight', 'landung', 4.50, 135.62, 'Horcht mit einem Messgerät auf Marsbeben.', 2018)
mars('perseverance', 'Perseverance', 'landung', 18.44, 77.45, 'Sammelt Gesteinsproben im Krater Jezero. Mit dabei: der kleine Hubschrauber Ingenuity.', 2021, ['Ingenuity', 'Jezero'])
mars('zhurong', 'Zhurong', 'landung', 25.07, 109.93, 'Chinas erstes Fahrzeug auf dem Mars.', 2021, ['Tianwen-1'])
mars('olympus-mons', 'Olympus Mons', 'gegend', 18.65, -133.8, 'Der höchste Vulkan im Sonnensystem, rund 22 Kilometer hoch.')
mars('valles-marineris', 'Valles Marineris', 'gegend', -13.9, -59.2, 'Ein Graben von rund 4000 Kilometern Länge, stellenweise 7 Kilometer tief.', auch=['Mariner-Täler'])
mars('hellas', 'Hellas-Becken', 'gegend', -42.4, 70.5, 'Ein riesiger alter Einschlagkrater, über 2000 Kilometer breit.', auch=['Hellas Planitia'])
assert len({d['id'] for d in D}) == len(D)
json.dump(dict(paket='himmel', name='Himmel', dinge=D), open('../daten/himmel.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(D), 'Dinge')
