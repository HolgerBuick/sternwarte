// Die räumlichen Bilder: Sonnensystem (auch mit der Reise einer Sonde), ein Himmelskörper als Kugel, der Flug zum Mond, ein Raumfahrzeug aus der Nähe.
// Gerechnet wird in der Ekliptik (z = Norden); im Bild ist y oben.
import * as THREE from 'three';
import { OrbitControls } from '../lib/OrbitControls.js';
import { PLANETEN, planet, ellipse, mondRichtung, julian } from './bahnen.js';
import { schiff, flamme } from './schiffe.js';

const V = ([x, y, z]) => new THREE.Vector3(x, z, -y);
const RAD = Math.PI / 180, SCHIEFE = 23.43929 * RAD;
const lader = new THREE.TextureLoader(), texturen = new Map();
export const bild = (datei, farbe = true) => {
  if (!texturen.has(datei)) { const t = lader.load('bilder/' + datei, () => dispatchEvent(new Event('bild'))); if (farbe) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; texturen.set(datei, t); }
  return texturen.get(datei);
};
export const kugel = (r, mat, fein = 48) => new THREE.Mesh(new THREE.SphereGeometry(r, fein * 2, fein), mat);
export const linie = (punkte, farbe, deckung = 1) => new THREE.Line(new THREE.BufferGeometry().setFromPoints(punkte), new THREE.LineBasicMaterial({ color:farbe, transparent:deckung < 1, opacity:deckung }));
/** Ort auf einer Kugel aus Breite und Länge, passend zu den Kartenbildern */
export const aufKugel = (breite, laenge, r) => new THREE.Vector3(Math.cos(breite * RAD) * Math.cos(laenge * RAD), Math.sin(breite * RAD), -Math.cos(breite * RAD) * Math.sin(laenge * RAD)).multiplyScalar(r);
function ring(r) {
  const geo = new THREE.RingGeometry(r * 1.24, r * 2.3, 128), p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (Math.hypot(p.getX(i), p.getY(i)) - r * 1.24) / (r * 1.06), .5);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map:bild('saturnring.png'), side:THREE.DoubleSide, transparent:true }));
  m.rotation.x = -Math.PI / 2; return m;
}
/** Blauer Schimmer um die Erde */
function lufthuelle(r) {
  return kugel(r * 1.035, new THREE.ShaderMaterial({ side:THREE.BackSide, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending,
    vertexShader:`#include <common>
#include <logdepthbuf_pars_vertex>
varying vec3 n; varying vec3 v;
void main() { vec4 m = modelViewMatrix * vec4(position, 1.); n = normalize(normalMatrix * normal); v = m.xyz; gl_Position = projectionMatrix * m;
#include <logdepthbuf_vertex>
}`,
    fragmentShader:`#include <logdepthbuf_pars_fragment>
varying vec3 n; varying vec3 v;
void main() {
#include <logdepthbuf_fragment>
float a = smoothstep(0., .27, dot(normalize(n), normalize(v))); gl_FragColor = vec4(.25, .55, 1., a * a * .85); }` }), 48);
}
/** Gestaucht: Abstände mit der Wurzel, Größen noch stärker */
const weit = p => { const v = V(p), r = v.length(); return v.multiplyScalar(10 * Math.sqrt(r) / r); };
const dick = km => .24 * (km / 6371) ** .45;

export class Szene {
  constructor(ziel, { rand, getippt, namen }) {
    this.rand = rand; this.getippt = getippt; this.namen = namen;
    this.r = new THREE.WebGLRenderer({ antialias:true, logarithmicDepthBuffer:true });
    this.r.setPixelRatio(Math.min(devicePixelRatio, 2)); ziel.append(this.r.domElement);
    this.schilder = document.createElement('div'); this.schilder.id = 'schilder'; ziel.append(this.schilder);
    this.kamera = new THREE.PerspectiveCamera(40, 1, .001, 20000);
    this.griff = new OrbitControls(this.kamera, this.r.domElement);
    this.griff.enableDamping = true; this.griff.dampingFactor = .12; this.griff.zoomSpeed = 2.2; this.griff.enablePan = false;
    this.drehen = hbDrehen.kamera(this.griff); // frei drehen, in allen Apps gleich
    this.griff.addEventListener('change', () => this.male());
    let ab = null;
    this.r.domElement.addEventListener('pointerdown', e => ab = [e.clientX, e.clientY]);
    this.r.domElement.addEventListener('pointerup', e => { if (ab && Math.hypot(e.clientX - ab[0], e.clientY - ab[1]) < 8) this.tipp(e); ab = null; });
    new ResizeObserver(() => this.groesse()).observe(ziel);
    addEventListener('bild', () => this.male());
  }
  neu(art) {
    this.welt?.traverse(o => { o.geometry?.dispose(); if (o.material) o.material.dispose(); });
    this.vorne?.traverse(o => o.geometry?.dispose()); this.vorne = new THREE.Scene(); this.modelle = []; this.hindernisse = [];
    this.kamera.clear(); this.art = art; this.mit = this.klein = this.beiwerk = null; this.welt = new THREE.Scene(); this.ziele = []; this.schilder.replaceChildren();
    const grund = kugel(9000, new THREE.MeshBasicMaterial({ map:bild('sterne.jpg'), side:THREE.BackSide, color:0x777777, depthWrite:false }), 24);
    grund.renderOrder = -1; this.welt.add(grund); this.schritt = null;
  }
  /** Ein Schild über einem Ort; antippbar. ort: Vector3, lokal zu `an` */
  schild(id, an, r, text = this.namen(id)) {
    const e = document.createElement('button'); e.type = 'button'; e.className = 'schild'; e.textContent = text; e.onclick = () => this.getippt(id);
    this.schilder.append(e); this.ziele.push({ id, an, r, e });
  }
  // ---------- Sonnensystem ----------
  system(ms) {
    this.neu('system');
    const sonne = kugel(2, new THREE.MeshBasicMaterial({ map:bild('sonne.jpg') }));
    this.welt.add(sonne, new THREE.PointLight(0xffffff, 3.2, 0, 0), new THREE.AmbientLight(0xffffff, .22));
    this.schild('sonne', sonne, 2); this.hindernisse = [{ o:sonne, r:2 }];
    this.vorne.environment = this.umgebung(); this.vorne.environmentIntensity = .5;
    this.vorne.add(new THREE.HemisphereLight(0xffffff, 0x55607a, 2.2));
    this.koerper = {};
    for (const n of PLANETEN) {
      const r = dick(this.radien[n]), m = kugel(r, new THREE.MeshStandardMaterial({ map:bild(n + '.jpg'), roughness:1 }), 32);
      if (n === 'saturn') { const g = new THREE.Group(); g.add(ring(r)); g.rotation.z = 26.7 * RAD; m.add(g); }
      this.welt.add(m, linie(ellipse(n, ms).map(weit), 0x6b7fb0, .55)); this.koerper[n] = m; this.schild(n, m, r);
    }
    const mond = kugel(dick(1737) * .7, new THREE.MeshStandardMaterial({ map:bild('mond.jpg'), roughness:1 }), 20);
    this.welt.add(mond); this.koerper.mond = mond; this.schild('mond', mond, .08);
    this.stelle(ms);
    this.blick(new THREE.Vector3(), 34, new THREE.Vector3(0, .85, .55));
    this.griff.minDistance = 4; this.griff.maxDistance = 260;
  }
  stelle(ms) {
    const tage = julian(ms) - 2451545;
    this.stelleExtra(ms);
    for (const n of PLANETEN) { this.koerper[n].position.copy(weit(planet(n, ms))); this.koerper[n].rotation.y = tage % 1 * 2 * Math.PI; }
    this.koerper.mond.position.copy(this.koerper.erde.position).addScaledVector(V(mondRichtung(ms)), .75);
    this.male();
  }
  /** Was nur zu sehen ist, wenn es gewählt ist: Kleinkörper und Gürtel */
  extra(id) {
    if (this.art !== 'system' || this.mit === id) return;
    if (this.beiwerk) { this.welt.remove(this.beiwerk); this.beiwerk.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); this.beiwerk = null; }
    for (const z of this.ziele.filter(z => z.extra)) z.e.remove();
    this.ziele = this.ziele.filter(z => !z.extra); this.klein = null; this.mit = id;
    const weite = { ceres:34, vesta:34, halley:150, asteroidenguertel:36, kuiperguertel:120 }[id];
    if (weite) {
      const g = this.beiwerk = new THREE.Group(); this.welt.add(g);
      if (id.endsWith('guertel')) {
        // Punktwolke: innen und außen in AE, Anzahl, halbe Dicke in Grad
        const [innen, aussen, zahl, dicke] = id === 'asteroidenguertel' ? [2.1, 3.3, 2600, 8] : [30, 50, 3200, 10];
        let s = 7; const los = () => (s = s * 16807 % 2147483647) / 2147483647;
        const punkte = Array.from({ length:zahl }, () => { const r = innen + los() * (aussen - innen), w = los() * 2 * Math.PI, h = (los() - los()) * dicke * RAD; return weit([r * Math.cos(w), r * Math.sin(w), r * Math.sin(h)]); });
        g.add(new THREE.Points(new THREE.BufferGeometry().setFromPoints(punkte), new THREE.PointsMaterial({ color:0xc9bfae, size:1.6, sizeAttenuation:false })));
        const ort = new THREE.Object3D(); ort.position.copy(weit([0, (innen + aussen) / 2, 0])); g.add(ort); this.schild(id, ort, 0);
      } else {
        const m = kugel(id === 'halley' ? .16 : .13, new THREE.MeshStandardMaterial({ color:id === 'halley' ? 0xbfe6ff : 0xb8ada0, roughness:1 }), 12);
        g.add(m, linie(ellipse(id, this.ms, 512).map(weit), 0x1ad9ff, .8)); this.klein = { id, m }; this.schild(id, m, .16);
        this.stelleExtra(this.ms);
      }
      this.ziele.at(-1).extra = true; this.ziele.at(-1).e.classList.add('gewaehlt');
      this.blick(new THREE.Vector3(), weite, new THREE.Vector3(0, .85, .55));
    }
    this.male();
  }
  stelleExtra(ms) {
    this.ms = ms; if (!this.klein) return;
    const { id, m } = this.klein; m.position.copy(weit(planet(id, ms)));
    // Der Schweif des Kometen zeigt immer von der Sonne weg und wird nah an ihr lang
    if (id === 'halley') {
      if (!m.children.length) m.add(linie([new THREE.Vector3(), new THREE.Vector3()], 0xbfe6ff, .7));
      const weg = m.position.clone().normalize().multiplyScalar(Math.min(6, 12 / Math.max(1, Math.hypot(...planet(id, ms)))));
      m.children[0].geometry.setFromPoints([new THREE.Vector3(), weg]);
    }
  }
  // ---------- Eine Kugel ----------
  globus(ding, orte, gewaehlt) {
    this.neu('globus');
    const mat = ding.id === 'sonne' ? new THREE.MeshBasicMaterial({ map:bild('sonne.jpg') }) : new THREE.MeshStandardMaterial({ map:bild(ding.bild + '.jpg'), roughness:1 });
    // Berge und Täler aus den gemessenen Höhen, etwa dreifach überzeichnet, damit man sie sieht
    const relief = { mond:[.031, -.0135, 6], mars:[.025, -.007, 8] }[ding.id];
    if (relief) Object.assign(mat, { displacementMap:bild(ding.id + '-hoehe.jpg', false), displacementScale:relief[0], displacementBias:relief[1], bumpMap:bild(ding.id + '-hoehe.jpg', false), bumpScale:relief[2] });
    const k = kugel(1, mat, relief ? 320 : 64); this.kugel = k; this.welt.add(k);
    if (ding.id === 'saturn') k.add(ring(1));
    const licht = new THREE.DirectionalLight(0xffffff, 2.4); licht.position.set(-1.2, .8, 1);
    this.welt.add(new THREE.AmbientLight(0xffffff, .55), licht);
    this.kamera.add(licht);
    for (const o of orte) {
      const p = new THREE.Object3D(); p.position.copy(aufKugel(o.breite, o.laenge, 1.02)); k.add(p);
      const punkt = kugel(.008, new THREE.MeshBasicMaterial({ color:o.id === gewaehlt ? 0x1ad9ff : o.art === 'krater' ? 0xffffff : 0xffc93c }), 8);
      p.add(punkt); this.schild(o.id, p, 0); this.ziele.at(-1).vorn = true;
      this.ziele.at(-1).e.classList.toggle('gewaehlt', o.id === gewaehlt); this.ziele.at(-1).e.classList.toggle('krater', o.art === 'krater');
    }
    // Amtliche Namen der Landschaften (daten/namen.json): nur zu lesen, nicht anzutippen
    for (const [text, breite, laenge] of this.ortsnamen?.[ding.id] ?? []) {
      const p = new THREE.Object3D(); p.position.copy(aufKugel(breite, laenge, 1.02)); k.add(p);
      this.schild('name:' + text, p, 0, text); const z = this.ziele.at(-1); z.vorn = true; z.e.classList.add('ortsname'); z.e.onclick = null; z.e.tabIndex = -1;
    }
    const g = orte.find(o => o.id === gewaehlt);
    this.blick(new THREE.Vector3(), ding.id === 'saturn' ? 8 : 3.6, g ? aufKugel(g.breite, g.laenge, 1) : ding.sicht !== undefined ? aufKugel(12, ding.sicht, 1) : new THREE.Vector3(1, ding.id === 'saturn' ? .45 : .12, .15));
    this.griff.minDistance = 1.25; this.griff.maxDistance = 14;
  }
  /** Dreht zu einem Ort auf der Kugel (nur, wenn die Wahl von außen kommt) */
  zuOrt(o) { this.blick(new THREE.Vector3(), this.kamera.position.length() / this.enge(), aufKugel(o.breite, o.laenge, 1)); }
  markiere(id) { for (const z of this.ziele) z.e.classList.toggle('gewaehlt', z.id === id); this.male(); }
  // ---------- Ein Satellit über der Erde ----------
  live(id, name, art) {
    this.neu('live');
    const erde = kugel(1, new THREE.MeshStandardMaterial({ map:bild('erde.jpg'), roughness:1 }), 64); erde.add(lufthuelle(1));
    const sonne = new THREE.DirectionalLight(0xffffff, 2.2); this.welt.add(erde, sonne, new THREE.AmbientLight(0xffffff, .55));
    this.vorne.environment = this.umgebung(); this.vorne.environmentIntensity = .6; this.vorne.add(new THREE.HemisphereLight(0xffffff, 0x55607a, 2));
    const anker = new THREE.Object3D(), spur = linie(Array.from({ length:96 }, () => new THREE.Vector3()), 0x4fd1c5, .8), hier = kugel(.009, new THREE.MeshBasicMaterial({ color:0xffc93c }), 8);
    this.welt.add(anker, spur, hier); this.hindernisse = [{ o:erde, r:1 }];
    const modell = this.modell(anker, art, art === 'iss' || art === 'tiangong' ? 60 : 44); modell.aus = true;
    this.schild(id, anker, 0, name); this.ziele.at(-1).e.classList.add('schiff'); this.ziele.at(-1).aus = true;
    const ort = new THREE.Object3D(); hier.add(ort); this.schild('ort', ort, 0, ''); const standort = this.ziele.at(-1); standort.vorn = true;
    this.livesicht = { anker, spur, hier, sonne, modell, schild:this.ziele.at(-2), standort };
    this.blick(new THREE.Vector3(), 3.4, new THREE.Vector3(1, .6, -.2));
    this.griff.minDistance = 1.5; this.griff.maxDistance = 10;
  }
  /** p: Ort der Station oder null; hin: die Kamera dorthin drehen */
  issOrt(p, bahn, sonne, standort, hin) {
    const L = this.livesicht;
    L.sonne.position.copy(aufKugel(sonne.breite, sonne.laenge, 5));
    L.hier.position.copy(aufKugel(standort.breite, standort.laenge, 1.005)); L.standort.e.textContent = standort.name;
    L.modell.aus = L.schild.aus = !p; L.spur.visible = !!p;
    if (p) {
      L.anker.position.copy(aufKugel(p.breite, p.laenge, 1 + p.hoehe / 6371));
      L.modell.oben.copy(L.anker.position).normalize();
      const ecken = L.spur.geometry.attributes.position;
      bahn.forEach((q, i) => q && ecken.setXYZ(i, ...aufKugel(q.breite, q.laenge, 1 + q.hoehe / 6371).toArray()));
      ecken.needsUpdate = true; L.spur.geometry.computeBoundingSphere();
      if (hin) this.blick(new THREE.Vector3(), 3.4, L.anker.position);
    }
    this.male();
  }
  // ---------- Reise einer Sonde durchs Sonnensystem ----------
  reise(id, name, art, bahn, tag) {
    this.system(tag * 86400000); this.art = 'reise';
    const punkte = bahn.map(p => weit(p.slice(1)));
    const ganz = linie(punkte, 0x4fd1c5, .35), schon = linie(punkte, 0x4fd1c5); this.welt.add(ganz, schon);
    const anker = new THREE.Object3D(); this.welt.add(anker);
    this.sonde = { bahn, schon, anker, modell:this.modell(anker, art, 60) };
    this.schild(id, anker, 0, name); this.ziele.at(-1).e.classList.add('schiff');
    // So weit weg, dass die ganze Bahn Platz hat
    const weitest = Math.max(12, ...punkte.map(p => p.length()));
    this.blick(new THREE.Vector3(), weitest * 2.5, new THREE.Vector3(0, .85, .55));
    this.griff.maxDistance = 900;
  }
  reisezeit(tag) {
    const { bahn, schon, anker, modell } = this.sonde;
    this.stelle(tag * 86400000);
    anker.position.copy(weit(this.ortIn(bahn, tag)));
    // Die Linie bis hierher; das letzte Stück reicht genau bis zur Sonde
    const n = bahn.filter(p => p[0] <= tag).length, ort = schon.geometry.attributes.position;
    for (let i = 0; i < bahn.length; i++) ort.setXYZ(i, ...(i < n ? weit(bahn[i].slice(1)) : anker.position).toArray());
    ort.needsUpdate = true; schon.geometry.setDrawRange(0, Math.min(bahn.length, n + 1)); schon.geometry.computeBoundingSphere();
    // Die Antenne zeigt nach Hause
    modell.oben.copy(this.koerper.erde.position).sub(anker.position).normalize();
    this.male();
  }
  // ---------- Ein Raumfahrzeug aus der Nähe ----------
  schau(art) {
    this.neu('schiff');
    const sonne = new THREE.DirectionalLight(0xffffff, 2.2); sonne.position.set(-1, 1.2, 1.4);
    this.welt.add(sonne, new THREE.HemisphereLight(0xbfd4ff, 0x40352a, 1.1), schiff(art));
    this.welt.environment = this.umgebung(); this.welt.environmentIntensity = 1;
    this.blick(new THREE.Vector3(), 2.5, new THREE.Vector3(.75, .3, 1));
    this.griff.minDistance = 1; this.griff.maxDistance = 8;
  }
  /** Etwas Helles rundum, damit Metall glänzt statt schwarz zu sein */
  umgebung() {
    if (this.spiegel) return this.spiegel;
    const s = new THREE.Scene(), feld = (farbe, x, y, z, r) => { const k = kugel(r, new THREE.MeshBasicMaterial({ color:farbe }), 12); k.position.set(x, y, z); s.add(k); };
    s.background = new THREE.Color(0x20283a); feld(0xffffff, -5, 6, 7, 2.5); feld(0x9db8ff, 8, 1, -3, 3); feld(0x8a6a48, 0, -9, 0, 6);
    const g = new THREE.PMREMGenerator(this.r); this.spiegel = g.fromScene(s).texture; g.dispose();
    return this.spiegel;
  }
  /** Ein Modell, das am Anker hängt und auf dem Bild immer `px` Punkte groß ist */
  modell(anker, art, px) {
    const ganz = new THREE.Group(), feuer = flamme(), koerper = schiff(art); feuer.visible = false; ganz.add(koerper, feuer); this.vorne.add(ganz);
    const m = { anker, ganz, koerper, feuer, px, art, oben:new THREE.Vector3(0, 1, 0), heben:0, aus:false };
    this.modelle.push(m); return m;
  }
  wechsle(m, art) {
    if (m.art === art) return;
    m.ganz.remove(m.koerper); m.koerper = schiff(art); m.ganz.add(m.koerper); m.art = art;
  }
  zeichneModelle() {
    if (!this.modelle.length) return;
    const h = this.r.domElement.clientHeight, ein = 2 * Math.tan(this.kamera.fov * RAD / 2) / h, p = new THREE.Vector3(), weg = new THREE.Vector3(), q = new THREE.Vector3();
    for (const m of this.modelle) {
      m.anker.getWorldPosition(p);
      // Hinter Erde, Mond oder Sonne ist nichts zu sehen
      weg.copy(p).sub(this.kamera.position); const lang = weg.length(); weg.divideScalar(lang);
      const verdeckt = this.hindernisse.some(({ o, r }) => { o.getWorldPosition(q).sub(this.kamera.position); const s = q.dot(weg); return s > 0 && s < lang - r * .02 && q.lengthSq() - s * s < r * r * .98; });
      m.ganz.visible = !m.aus && !verdeckt;
      const gross = m.px * ein * lang;
      m.ganz.scale.setScalar(gross); m.ganz.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), m.oben); m.ganz.position.copy(p).addScaledVector(m.oben, gross * m.heben);
    }
    this.r.autoClear = false; this.r.clearDepth(); this.r.render(this.vorne, this.kamera); this.r.autoClear = true;
  }
  // ---------- Flug zum Mond (1 Einheit = 1000 km) ----------
  flug(d) {
    this.neu('flug'); this.d = d;
    const erde = kugel(6.371, new THREE.MeshStandardMaterial({ map:bild('erde.jpg'), roughness:1 }), 64);
    erde.add(lufthuelle(6.371));
    const mond = kugel(1.737, new THREE.MeshStandardMaterial({ map:bild('mond.jpg'), roughness:1 }), 64);
    const sonne = new THREE.DirectionalLight(0xffffff, 2.2);
    sonne.position.copy(V(planet('erde', d.start * 1000).map(x => -x)));
    this.welt.add(erde, mond, sonne, new THREE.AmbientLight(0xffffff, .4));
    this.hindernisse = [{ o:erde, r:6.371 }, { o:mond, r:1.737 }];
    const punkte = (von, bis) => d.schiff.filter(p => p[0] >= von && p[0] <= bis);
    const zeit = this.zeit = Object.fromEntries(d.stationen.map(s => [s.id, s.t])), kreist = zeit.mondbahn !== undefined;
    const art = [[0, kreist ? zeit.mondbahn : d.mitte, 0x4fd1c5], [kreist ? zeit.heimflug : d.mitte, d.ende, 0xffa94d]];
    this.wege = art.map(([von, bis, farbe]) => {
      const p = punkte(von - 1, bis + 1), v = p.map(z => V(z.slice(1)).divideScalar(1000));
      const ganz = linie(v, farbe, .3), schon = linie(v, farbe); this.welt.add(ganz, schon);
      return { p, schon };
    });
    // Die Kreise um den Mond wandern mit ihm: gezeigt wird, wie sie vom Mond aus aussehen
    this.mondkreis = null;
    if (kreist) {
      const um = punkte(zeit.mondbahn, zeit.mondbahn + 7600).map(z => V(z.slice(1)).sub(V(this.ortIn(d.mond, z[0]))).divideScalar(1000));
      this.mondkreis = linie(um, 0xffc93c, .9); this.welt.add(this.mondkreis);
    }
    const schiffOrt = new THREE.Object3D(), faehre = new THREE.Object3D(); this.welt.add(schiffOrt, faehre);
    const umwelt = this.vorne.environment = this.umgebung(); this.vorne.environmentIntensity = .5;
    const licht = sonne.clone(); this.vorne.add(licht, new THREE.AmbientLight(0xffffff, .7));
    this.schiffM = this.modell(schiffOrt, d.faehre ? 'saturnv' : 'sls', 74); this.faehreM = null;
    this.koerper = { erde, mond, schiff:schiffOrt, faehre };
    this.schild('erde', erde, 6.4); this.schild('mond', mond, 1.8);
    this.schild(d.id, schiffOrt, 0, d.faehre ? 'Columbia' : 'Orion'); this.ziele.at(-1).e.classList.add('schiff');
    this.faehrenschild = null;
    if (d.faehre) {
      this.faehreM = this.modell(faehre, 'lm', 60);
      const platz = new THREE.Object3D(); platz.position.copy(aufKugel(.674, 23.473, 1.737)); mond.add(platz);
      platz.add(kugel(.012, new THREE.MeshBasicMaterial({ color:0xffc93c }), 8));
      // Die Fahne steht ein Stück neben der Fähre
      const daneben = new THREE.Object3D(); daneben.position.copy(aufKugel(-.6, 30, 1.737)); mond.add(daneben);
      this.platz = platz; this.rest = this.modell(platz, 'lmab', 60); this.fahne = this.modell(daneben, 'fahne', 30);
      this.schild(d.id, faehre, 0, 'Adler'); this.ziele.at(-1).e.classList.add('schiff', 'unten'); this.faehrenschild = this.ziele.at(-1);
    }
    // „Alles“ zeigt die ganze Bahn mit Erde und Mond
    const rahmen = new THREE.Box3().setFromPoints([new THREE.Vector3(), ...d.schiff.map(p => V(p.slice(1)).divideScalar(1000))]), masse = rahmen.getSize(new THREE.Vector3());
    this.alles = { mitte:rahmen.getCenter(new THREE.Vector3()), abstand:Math.max(masse.x, masse.z) * 1.35 };
    this.griff.minDistance = 3; this.griff.maxDistance = 4000; this.fokus = null;
  }
  ortIn(liste, t) {
    let a = 0, b = liste.length - 1;
    while (b - a > 1) { const m = a + b >> 1; if (liste[m][0] <= t) a = m; else b = m; }
    const p = liste[a], q = liste[b], s = Math.min(1, Math.max(0, (t - p[0]) / (q[0] - p[0] || 1)));
    return [1, 2, 3].map(i => p[i] + (q[i] - p[i]) * s);
  }
  flugzeit(t) {
    const d = this.d, { erde, mond, schiff:ort, faehre } = this.koerper;
    const m = V(this.ortIn(d.mond, t)).divideScalar(1000); mond.position.copy(m);
    // Gebundene Drehung: Länge 0 zeigt zur Erde
    const x = m.clone().negate().normalize(), oben = new THREE.Vector3(0, 1, 0); oben.addScaledVector(x, -x.dot(oben)).normalize();
    mond.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, oben, x.clone().cross(oben)));
    const w = (280.46061837 + 360.98564736629 * (julian((d.start + t) * 1000) - 2451545)) % 360 * RAD;
    const aeq = (a, b, c) => V([a, b * Math.cos(SCHIEFE) + c * Math.sin(SCHIEFE), -b * Math.sin(SCHIEFE) + c * Math.cos(SCHIEFE)]);
    erde.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(aeq(Math.cos(w), Math.sin(w), 0), aeq(0, 0, 1), aeq(-Math.sin(w), Math.cos(w), 0).negate()));
    ort.position.copy(V(this.ortIn(d.schiff, t))).divideScalar(1000);
    const getrennt = !!d.faehre && t > d.faehre[0][0] && t < d.faehre.at(-1)[0];
    faehre.position.copy(getrennt ? V(this.ortIn(d.faehre, t)).divideScalar(1000) : ort.position);
    if (this.faehrenschild) this.faehrenschild.aus = !getrennt;
    mond.updateMatrixWorld();
    this.gestalt(t, getrennt);
    for (const { p, schon } of this.wege) schon.geometry.setDrawRange(0, p.filter(z => z[0] <= t).length);
    if (this.mondkreis) { this.mondkreis.position.copy(m); this.mondkreis.visible = t >= this.zeit.mondbahn && t <= this.zeit.heimflug; }
    if (this.fokus) this.folge(); this.male();
  }
  /** Wie sehen die Fahrzeuge gerade aus: welche Stufen, wohin zeigen sie, brennt ein Triebwerk? */
  gestalt(t, getrennt) {
    const d = this.d, z = this.zeit, s = this.schiffM, { mond } = this.koerper;
    const fahrt = (liste, beimMond) => {
      const a = V(this.ortIn(liste, t - 40)), b = V(this.ortIn(liste, t + 40));
      if (beimMond) { a.sub(V(this.ortIn(d.mond, t - 40))); b.sub(V(this.ortIn(d.mond, t + 40))); }
      return b.sub(a).normalize();
    };
    const vomMond = o => o.position.clone().sub(mond.position).normalize();
    const beimMond = s.anker.position.distanceTo(mond.position) < 20;
    const brennt = (von, bis) => t >= von && t <= bis;
    let art, feuer = null, richtung = 1;   // richtung −1: das Heck zeigt nach vorn (bremsen)
    const eintritt = z.eintritt;
    if (t >= d.ende - 420) { art = 'schirme'; }
    else if (t >= eintritt - 900) { art = 'kapsel'; richtung = -1; if (brennt(eintritt - 60, eintritt + 500)) feuer = [-.23, 2.6]; }
    else if (d.faehre) {
      if (t < 540) { art = 'saturnv'; feuer = [-.55, 1]; }
      else if (t < 10260) { art = 's4bcsm'; if (brennt(9856, 10260)) feuer = [-.38, 1.4]; }
      else if (t < z.trennung) { art = 'apollo'; if (brennt(z.mondbahn - 20, z.mondbahn + 370)) { feuer = [-.56, 1]; richtung = -1; } }
      else if (t < z.kopplung) art = 'csm';
      else { art = 'csm'; if (brennt(z.heimflug - 5, z.heimflug + 150)) feuer = [-.37, 1]; }
    } else {
      if (t < 500) { art = 'sls'; feuer = [-.55, 1]; }
      else { art = 'orion'; if (brennt(z['zum-mond'] - 300, z['zum-mond'] + 100)) feuer = [-.23, 1]; }
    }
    this.wechsle(s, art === 's4bcsm' ? 's4b' : art);
    if (art === 's4bcsm' && !s.csm) { s.csm = schiff('csm'); s.csm.position.y = .5; }
    if (s.csm) { if (art === 's4bcsm') s.koerper.add(s.csm); else s.csm.removeFromParent(); }
    // Am Start steht die Rakete senkrecht, am Fallschirm hängt die Kapsel nach unten
    if (t < 150 || art === 'schirme') s.oben.copy(s.anker.position).normalize();
    else s.oben.copy(fahrt(d.schiff, beimMond)).multiplyScalar(richtung);
    this.zuende(s, feuer);
    if (!d.faehre) return;
    const f = this.faehreM, gelandet = brennt(z.landung, z.aufstieg);
    f.aus = !getrennt; this.rest.aus = t <= z.aufstieg; this.fahne.aus = t < z['erster-schritt'];
    const hoch = this.platz.getWorldPosition(new THREE.Vector3()).sub(mond.position).normalize();
    this.rest.oben.copy(hoch); this.fahne.oben.copy(hoch); this.rest.heben = .27; this.fahne.heben = .5;
    this.wechsle(f, t < z.aufstieg ? 'lm' : 'lmauf');
    f.heben = gelandet ? .27 : 0; f.oben.copy(getrennt ? vomMond(f.anker) : s.oben);
    this.zuende(f, getrennt && brennt(z.landung - 760, z.landung - 5) ? [-.25, .8] : getrennt && brennt(z.aufstieg, z.aufstieg + 420) ? [-.18, .8] : null);
  }
  zuende(m, feuer) { m.feuer.visible = !!feuer; if (feuer) { m.feuer.position.y = feuer[0]; m.feuer.scale.setScalar(feuer[1]); } }
  /** Wohin die Kamera sieht: alles, erde, mond, schiff. Sie geht danach mit. */
  sieh(was, t) {
    this.fokus = was; const { erde, mond, schiff:ort } = this.koerper;
    const mitte = was === 'alles' ? this.alles.mitte : ({ erde, mond, schiff:ort })[was].position.clone();
    // Bei Erde und Schiff von der Seite, auf der das Schiff gerade ist
    const nah = was === 'erde' || was === 'schiff', zum = ort.position.clone().sub(erde.position).normalize();
    let abstand = { alles:this.alles.abstand, erde:40, mond:11, schiff:14 }[was], richtung = nah ? zum.add(new THREE.Vector3(0, .45, 0)) : new THREE.Vector3(.1, 1, .25);
    // Während der Landung: auf den Landeplatz schauen, schräg, damit man Fähre und Boden sieht
    if (was === 'mond' && this.d.faehre && t > this.zeit.trennung && t < this.zeit.kopplung) {
      const hoch = this.platz.getWorldPosition(new THREE.Vector3()).sub(mond.position).normalize();
      richtung = hoch.add(new THREE.Vector3(0, .55, 0)); abstand = 6.5;
    }
    // Ohne Landung: von der Seite, auf der das Schiff am Mond ist, sonst verdeckt ihn der Mond
    else if (was === 'mond' && !this.d.faehre) {
      const weg = ort.position.clone().sub(mond.position);
      // Schräg von der Schiffsseite und so weit weg, dass Mond und Schiff ins Bild passen
      abstand = Math.min(60, Math.max(11, weg.length() * 3.4)); richtung = weg.normalize().multiplyScalar(.35).add(new THREE.Vector3(0, 1, 0));
    }
    this.blick(mitte, abstand, richtung);
  }
  folge() {
    const { erde, mond, schiff:ort } = this.koerper;
    const mitte = this.fokus === 'alles' ? this.alles.mitte : ({ erde, mond, schiff:ort })[this.fokus].position;
    this.kamera.position.add(mitte.clone().sub(this.griff.target)); this.griff.target.copy(mitte); this.griff.update();
  }
  // ---------- gemeinsam ----------
  enge() { const { clientWidth:b, clientHeight:h } = this.r.domElement, r = this.rand(); return Math.max(1, 1.05 * (h - r.oben - r.unten > 0 ? h / (h - r.oben - r.unten) : 1), .95 * h / b); }
  blick(mitte, abstand, richtung) {
    // Bleibt die Blickrichtung, bleibt auch, wie weit gekippt ist; ein neuer Blick steht aufrecht
    if (richtung.angleTo(this.kamera.position.clone().sub(this.griff.target)) > 1e-3) this.drehen.aufrecht();
    this.griff.target.copy(mitte); this.kamera.position.copy(mitte).addScaledVector(richtung.clone().normalize(), abstand * this.enge());
    this.griff.update(); this.male();
  }
  groesse() {
    const z = this.r.domElement.parentElement, b = z.clientWidth, h = z.clientHeight; if (!b || !h) return;
    this.r.setSize(b, h, false); this.r.domElement.style.width = b + 'px'; this.r.domElement.style.height = h + 'px';
    this.kamera.aspect = b / h; const r = this.rand(); this.kamera.setViewOffset(b, h, 0, (r.unten - r.oben) / 2, b, h); this.male();
  }
  male() { if (!this.wartet) this.wartet = requestAnimationFrame(() => { this.wartet = 0; this.zeichne(); }); }
  zeichne() {
    if (!this.welt) return;
    this.griff.update(); this.welt.add(this.kamera); this.r.render(this.welt, this.kamera); this.zeichneModelle(); this.schreibeSchilder();
  }
  schreibeSchilder() {
    const b = this.r.domElement.clientWidth, h = this.r.domElement.clientHeight, p = new THREE.Vector3(), belegt = [];
    for (const z of this.ziele) {
      z.an.getWorldPosition(p);
      // Orte auf der Rückseite einer Kugel bleiben weg
      let weg = z.aus || (z.vorn && p.dot(this.kamera.position.clone().sub(p)) < 0);
      const abstand = this.kamera.position.distanceTo(p); p.project(this.kamera);
      weg ||= p.z > 1 || Math.abs(p.x) > 1.05 || Math.abs(p.y) > 1.05;
      const x = (p.x + 1) / 2 * b, y = (1 - p.y) / 2 * h, hoch = z.r / abstand * h / 1.45;
      z.wo = weg ? null : { x, y, r:Math.max(hoch, 16) };
      const unten = z.e.classList.contains('unten'), ty = z.e.classList.contains('schiff') ? y + (unten ? 38 : -44) : y - hoch - 14;
      // Überdecken sich Schilder, gilt das frühere
      const breit = z.e.textContent.length * 7 + 14;
      weg ||= !z.e.classList.contains('gewaehlt') && belegt.some(([ax, ay, ab]) => Math.abs(ax - x) < (ab + breit) / 2 && Math.abs(ay - ty) < 18);
      z.e.hidden = weg; if (!weg) { z.e.style.transform = `translate(-50%,-50%) translate(${x.toFixed(1)}px,${ty.toFixed(1)}px)`; belegt.push([x, ty, breit]); }
    }
  }
  tipp(e) {
    const k = this.r.domElement.getBoundingClientRect(), x = e.clientX - k.left, y = e.clientY - k.top; let best = null, nah = Infinity;
    for (const z of this.ziele) if (z.wo) { const d = Math.hypot(z.wo.x - x, z.wo.y - y); if (d < z.wo.r + 8 && d < nah) { best = z; nah = d; } }
    if (best) this.getippt(best.id);
  }
  /** Für die Prüfung: Wo im Fenster liegt dieses Ding? */
  punkt(id) { this.zeichne(); return this.ziele.find(z => z.id === id && z.wo)?.wo ?? null; }
}
