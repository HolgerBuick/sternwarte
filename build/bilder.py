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

# Höhen des Mars: MOLA (Mars Global Surveyor) bei USGS Astrogeology, gemeinfrei. Die Pole (je 2 Grad) fehlen und werden verlängert.
from io import BytesIO
from PIL import Image
MOLA = 'https://astrogeology.usgs.gov/ckan/dataset/83c20dbd-e2b3-4e5b-b019-f13d4fdffa38/resource/57f84b24-d56c-42dd-a34d-cf9d61a82d2c/download/mars_mgs_mola_dem_mosaic_global_1024.jpg'
roh = Image.open(BytesIO(urllib.request.urlopen(urllib.request.Request(MOLA, headers={'User-Agent': 'Mozilla/5.0 sternwarte'}), timeout=300).read())).convert('L')
rand = (512 - roh.height) // 2
hoch = Image.new('L', (roh.width, 512)); hoch.paste(roh, (0, rand))
hoch.paste(roh.crop((0, 0, roh.width, 1)).resize((roh.width, rand)), (0, 0)); hoch.paste(roh.crop((0, roh.height - 1, roh.width, roh.height)).resize((roh.width, 512 - rand - roh.height)), (0, rand + roh.height))
hoch.save('mars-hoehe.jpg', quality=85, optimize=True); print('mars-hoehe', os.path.getsize('mars-hoehe.jpg') // 1000, 'kB')

# ---------- Die großen Monde und Pluto ----------
# Karten der US-Geologiebehörde (USGS Astrogeology) und von NASA/JPL (Enceladus, PIA18435), gemeinfrei.
# `links0`: die Karte beginnt bei 0 Grad und wird auf die Mitte 0 gedreht, wie die anderen. Nie Fotografiertes wird dunkelgrau.
from io import BytesIO
from PIL import Image, ImageFilter
USGS = 'https://astrogeology.usgs.gov/ckan/dataset/'
MONDE = {
    'io': (USGS + 'f6924861-ce9c-490d-8a4b-7812a20f2de5/resource/a9fab679-8081-4144-9f58-45848836c8f5/download/full.jpg', False),
    'europa-mond': (USGS + '4080036f-afc5-422e-abe9-1c0c8e4f98ea/resource/3647e7b3-425e-4dcf-951b-cc4a22fb0129/download/europa_voyager_galileossi_global_mosaic_500m_1024.jpg', True),
    'ganymed': (USGS + '57cad6e2-ed52-4b99-9d44-afbb9def6450/resource/1d52d4a5-bc78-4ac1-a7d0-8d5254ebf1a8/download/ganymede_voyager_galileossi_global_mosaic_1024.jpg', True),
    'kallisto': (USGS + '842a3a75-af37-40ff-bf83-78ee5c76afb2/resource/b16c6dfd-199e-449e-9875-1361c1858af3/download/full.jpg', False),
    'titan': (USGS + '8ee17e4e-26c6-4e22-9c23-bc9a4c7ed35e/resource/c3f3006c-3174-4716-920f-44f5dc749a4a/download/titan_iss_p19658_mosaic_global_1024.jpg', True),
    'enceladus': ('https://assets.science.nasa.gov/dynamicimage/assets/science/psd/photojournal/pia/pia18/pia18435/PIA18435.jpg?w=1024&h=512&format=jpeg&fit=clip', True),
    'triton': (USGS + '445b4c39-e87a-4e4d-88a8-e48d8e755c5c/resource/de0ba9f1-303e-4e5f-a99a-3201fba9a764/download/triton_voyager2_clrmosaic_1024.jpg', False),
    'pluto': (USGS + 'a5f1b7f4-9822-4697-a201-e23ef4bd3e16/resource/96be2aa1-f384-4a9f-9458-a8431a0e7956/download/pluto_newhorizons_global_mosaic_300m_jul2017_1024.jpg', True),
    'charon': (USGS + '93827f6c-8feb-42b6-98e6-b0ce57c7d2c8/resource/1abf318c-3290-4aa0-932e-a34f32d7f6ad/download/charon_newhorizons_global_mosaic_300m_jul2017_1024.jpg', True),
    'phobos': (USGS + '85290c2c-7524-44ba-9251-61ea69fcd9dd/resource/876ae3aa-ac7b-434c-86f4-a2e50cc9826d/download/phobos_viking_mosaic_dlrcontrol_1024.jpg', False),
}
for name, (adresse, links0) in MONDE.items():
    daten = urllib.request.urlopen(urllib.request.Request(adresse, headers={'User-Agent': 'Mozilla/5.0 sternwarte'}), timeout=300).read()
    bild = Image.open(BytesIO(daten)).convert('RGB').resize((1024, 512), Image.LANCZOS)
    if links0:
        halb = Image.new('RGB', bild.size); halb.paste(bild.crop((512, 0, 1024, 512)), (0, 0)); halb.paste(bild.crop((0, 0, 512, 512)), (512, 0)); bild = halb
    leer = bild.convert('L').point(lambda v: 255 if v < 5 else 0).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(7))
    bild.paste((38, 40, 46), (0, 0), leer)
    bild.save(name + '.jpg', quality=82, optimize=True); print(name, os.path.getsize(name + '.jpg') // 1000, 'kB')
