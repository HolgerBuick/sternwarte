"""Holt die Bilder für die Globen neu: python3 build/bilder.py  (braucht Pillow und Netz)

Planeten, Sonne, Ring, Sternengrund: Solar System Scope (solarsystemscope.com/textures), CC BY 4.0.
Mond (Farbe und Höhen): NASA's Scientific Visualization Studio, „CGI Moon Kit“ (LRO-Daten), gemeinfrei."""
import os, urllib.request
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'bilder'))
SSS = 'https://www.solarsystemscope.com/textures/download/'
NASA = 'https://assets.science.nasa.gov/dynamicimage/assets/science/cds/svs/a000000/a004700/a004720/'
DATEIEN = {f'{n}.jpg': f'{SSS}2k_{a}.jpg' for n, a in [('sonne', 'sun'), ('merkur', 'mercury'), ('venus', 'venus_atmosphere'), ('erde', 'earth_daymap'),
    ('mars', 'mars'), ('jupiter', 'jupiter'), ('saturn', 'saturn'), ('uranus', 'uranus'), ('neptun', 'neptune'), ('sterne', 'stars_milky_way')]}
DATEIEN.update({'saturnring.png': SSS + '2k_saturn_ring_alpha.png',
    'mond.jpg': NASA + 'lroc_color_poles_4k.tif?w=4096&h=2048&format=jpeg&fit=clip',
    'mond-hoehe.jpg': NASA + 'ldem_16_uint.tif?w=2048&h=1024&format=jpeg&fit=clip'})
for name, adresse in DATEIEN.items():
    daten = urllib.request.urlopen(urllib.request.Request(adresse, headers={'User-Agent': 'Mozilla/5.0 sternwarte'}), timeout=300).read()
    open(name, 'wb').write(daten); print(name, len(daten) // 1000, 'kB')
