// Die drei räumlichen Bilder: Sonnensystem, ein Himmelskörper als Kugel, der Flug zum Mond.
// Gerechnet wird in der Ekliptik (z = Norden); im Bild ist y oben.
import * as THREE from 'three';
import { OrbitControls } from '../lib/OrbitControls.js';
import { PLANETEN, planet, ellipse, mondRichtung, julian } from './bahnen.js';

const V = ([x, y, z]) => new THREE.Vector3(x, z, -y);
const RAD = Math.PI / 180, SCHIEFE = 23.43929 * RAD;
const lader = new THREE.TextureLoader(), texturen = new Map();
const bild = (datei, farbe = true) => {
  if (!texturen.has(datei)) { const t = lader.load('bilder/' + datei, () => dispatchEvent(new Event('bild'))); if (farbe) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; texturen.set(datei, t); }
  return texturen.get(datei);
};
const kugel = (r, mat, fein = 48) => new THREE.Mesh(new THREE.SphereGeometry(r, fein * 2, fein), mat);
const linie = (punkte, farbe, deckung = 1) => new THREE.Line(new THREE.BufferGeometry().setFromPoints(punkte), new THREE.LineBasicMaterial({ color:farbe, transparent:deckung < 1, opacity:deckung }));
/** Ort auf einer Kugel aus Breite und Länge, passend zu den Kartenbildern */
export const aufKugel = (breite, laenge, r) => new THREE.Vector3(Math.cos(breite * RAD) * Math.cos(laenge * RAD), Math.sin(breite * RAD), -Math.cos(breite * RAD) * Math.sin(laenge * RAD)).multiplyScalar(r);
function ring(r) {
  const geo = new THREE.RingGeometry(r * 1.24, r * 2.3, 128), p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (Math.hypot(p.getX(i), p.getY(i)) - r * 1.24) / (r * 1.06), .5);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map:bild('saturnring.png'), side:THREE.DoubleSide, transparent:true }));
  m.rotation.x = -Math.PI / 2; return m;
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
    this.griff.addEventListener('change', () => this.male());
    let ab = null;
    this.r.domElement.addEventListener('pointerdown', e => ab = [e.clientX, e.clientY]);
    this.r.domElement.addEventListener('pointerup', e => { if (ab && Math.hypot(e.clientX - ab[0], e.clientY - ab[1]) < 8) this.tipp(e); ab = null; });
    new ResizeObserver(() => this.groesse()).observe(ziel);
    addEventListener('bild', () => this.male());
  }
  neu(art) {
    this.welt?.traverse(o => { o.geometry?.dispose(); if (o.material) o.material.dispose(); });
    this.kamera.clear(); this.art = art; this.welt = new THREE.Scene(); this.ziele = []; this.schilder.replaceChildren();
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
    this.schild('sonne', sonne, 2);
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
    for (const n of PLANETEN) { this.koerper[n].position.copy(weit(planet(n, ms))); this.koerper[n].rotation.y = tage % 1 * 2 * Math.PI; }
    this.koerper.mond.position.copy(this.koerper.erde.position).addScaledVector(V(mondRichtung(ms)), .75);
    this.male();
  }
  // ---------- Eine Kugel ----------
  globus(ding, orte, gewaehlt) {
    this.neu('globus');
    const mond = ding.id === 'mond';
    const mat = ding.id === 'sonne' ? new THREE.MeshBasicMaterial({ map:bild('sonne.jpg') }) : new THREE.MeshStandardMaterial({ map:bild(ding.bild + '.jpg'), roughness:1 });
    // Mondberge aus den gemessenen Höhen, dreifach überzeichnet, damit man sie sieht
    if (mond) Object.assign(mat, { displacementMap:bild('mond-hoehe.jpg', false), displacementScale:.031, displacementBias:-.0135, bumpMap:bild('mond-hoehe.jpg', false), bumpScale:6 });
    const k = kugel(1, mat, mond ? 320 : 64); this.kugel = k; this.welt.add(k);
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
    const g = orte.find(o => o.id === gewaehlt);
    this.blick(new THREE.Vector3(), ding.id === 'saturn' ? 8 : 3.6, g ? aufKugel(g.breite, g.laenge, 1) : new THREE.Vector3(1, ding.id === 'saturn' ? .45 : .12, .15));
    this.griff.minDistance = 1.25; this.griff.maxDistance = 14;
  }
  /** Dreht zu einem Ort auf der Kugel (nur, wenn die Wahl von außen kommt) */
  zuOrt(o) { this.blick(new THREE.Vector3(), this.kamera.position.length() / this.enge(), aufKugel(o.breite, o.laenge, 1)); }
  markiere(id) { for (const z of this.ziele) z.e.classList.toggle('gewaehlt', z.id === id); this.male(); }
  // ---------- Flug zum Mond (1 Einheit = 1000 km) ----------
  flug(d) {
    this.neu('flug'); this.d = d;
    const erde = kugel(6.371, new THREE.MeshStandardMaterial({ map:bild('erde.jpg'), roughness:1 }), 64);
    const mond = kugel(1.737, new THREE.MeshStandardMaterial({ map:bild('mond.jpg'), roughness:1 }), 64);
    const sonne = new THREE.DirectionalLight(0xffffff, 2.2);
    sonne.position.copy(V(planet('erde', d.start * 1000).map(x => -x)));
    this.welt.add(erde, mond, sonne, new THREE.AmbientLight(0xffffff, .4));
    const punkte = (von, bis) => d.schiff.filter(p => p[0] >= von && p[0] <= bis);
    const zeit = id => d.stationen.find(s => s.id === id).t;
    const loi = zeit('mondbahn'), tei = zeit('heimflug'), art = [[0, loi, 0x4fd1c5], [tei, d.ende, 0xffa94d]];
    this.wege = art.map(([von, bis, farbe]) => {
      const p = punkte(von - 1, bis + 1), v = p.map(z => V(z.slice(1)).divideScalar(1000));
      const ganz = linie(v, farbe, .3), schon = linie(v, farbe); this.welt.add(ganz, schon);
      return { p, schon };
    });
    // Die Kreise um den Mond wandern mit ihm: gezeigt wird, wie sie vom Mond aus aussehen
    const um = punkte(loi, loi + 7600).map(z => V(z.slice(1)).sub(V(this.ortIn(d.mond, z[0]))).divideScalar(1000));
    this.mondkreis = linie(um, 0xffc93c, .9); this.welt.add(this.mondkreis);
    const schiff = new THREE.Object3D(), faehre = new THREE.Object3D(); this.welt.add(schiff, faehre);
    // Ein Punkt, der immer gleich groß bleibt: Das Schiff selbst wäre viel zu klein
    const marke = farbe => new THREE.Points(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3()]), new THREE.PointsMaterial({ color:farbe, size:7 * Math.min(devicePixelRatio, 2), sizeAttenuation:false }));
    schiff.add(marke(0xffffff)); const punktFaehre = marke(0xffc93c); faehre.add(punktFaehre); this.punktFaehre = punktFaehre;
    const platz = new THREE.Object3D(); platz.position.copy(aufKugel(.674, 23.473, 1.76)); mond.add(platz);
    platz.add(kugel(.025, new THREE.MeshBasicMaterial({ color:0xffc93c }), 8));
    this.koerper = { erde, mond, schiff, faehre };
    this.schild('erde', erde, 6.4); this.schild('mond', mond, 1.8);
    this.schild('apollo-11', schiff, 0, 'Columbia'); this.ziele.at(-1).e.classList.add('schiff');
    this.schild('apollo-11', faehre, 0, 'Adler'); this.ziele.at(-1).e.classList.add('schiff', 'unten'); this.faehrenschild = this.ziele.at(-1);
    this.griff.minDistance = 3; this.griff.maxDistance = 2500; this.fokus = null;
  }
  ortIn(liste, t) {
    let a = 0, b = liste.length - 1;
    while (b - a > 1) { const m = a + b >> 1; if (liste[m][0] <= t) a = m; else b = m; }
    const p = liste[a], q = liste[b], s = Math.min(1, Math.max(0, (t - p[0]) / (q[0] - p[0] || 1)));
    return [1, 2, 3].map(i => p[i] + (q[i] - p[i]) * s);
  }
  flugzeit(t) {
    const d = this.d, { erde, mond, schiff, faehre } = this.koerper;
    const m = V(this.ortIn(d.mond, t)).divideScalar(1000); mond.position.copy(m);
    // Gebundene Drehung: Länge 0 zeigt zur Erde
    const x = m.clone().negate().normalize(), oben = new THREE.Vector3(0, 1, 0); oben.addScaledVector(x, -x.dot(oben)).normalize();
    mond.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, oben, x.clone().cross(oben)));
    const w = (280.46061837 + 360.98564736629 * (julian((d.start + t) * 1000) - 2451545)) % 360 * RAD;
    const aeq = (a, b, c) => V([a, b * Math.cos(SCHIEFE) + c * Math.sin(SCHIEFE), -b * Math.sin(SCHIEFE) + c * Math.cos(SCHIEFE)]);
    erde.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(aeq(Math.cos(w), Math.sin(w), 0), aeq(0, 0, 1), aeq(-Math.sin(w), Math.cos(w), 0).negate()));
    schiff.position.copy(V(this.ortIn(d.schiff, t))).divideScalar(1000);
    const getrennt = t > d.faehre[0][0] && t < d.faehre.at(-1)[0];
    faehre.position.copy(getrennt ? V(this.ortIn(d.faehre, t)).divideScalar(1000) : schiff.position); this.faehrenschild.aus = !getrennt; this.punktFaehre.visible = getrennt;
    for (const { p, schon } of this.wege) schon.geometry.setDrawRange(0, p.filter(z => z[0] <= t).length);
    this.mondkreis.position.copy(m); const um = d.stationen; this.mondkreis.visible = t >= um.find(s => s.id === 'mondbahn').t && t <= um.find(s => s.id === 'heimflug').t;
    if (this.fokus) this.folge(); this.male();
  }
  /** Wohin die Kamera sieht: alles, erde, mond, schiff. Sie geht danach mit. */
  sieh(was) {
    this.fokus = was; const { erde, mond, schiff } = this.koerper;
    const mitte = was === 'alles' ? erde.position.clone().add(mond.position).multiplyScalar(.5) : ({ erde, mond, schiff })[was].position.clone();
    // Bei Erde und Schiff von der Seite, auf der das Schiff gerade ist
    const nah = was === 'erde' || was === 'schiff', zum = schiff.position.clone().sub(erde.position).normalize();
    this.blick(mitte, { alles:560, erde:40, mond:11, schiff:14 }[was], nah ? zum.add(new THREE.Vector3(0, .45, 0)) : new THREE.Vector3(.1, 1, .25));
  }
  folge() {
    const { erde, mond, schiff } = this.koerper;
    const mitte = this.fokus === 'alles' ? erde.position.clone().add(mond.position).multiplyScalar(.5) : ({ erde, mond, schiff })[this.fokus].position;
    this.kamera.position.add(mitte.clone().sub(this.griff.target)); this.griff.target.copy(mitte); this.griff.update();
  }
  // ---------- gemeinsam ----------
  enge() { const { clientWidth:b, clientHeight:h } = this.r.domElement, r = this.rand(); return Math.max(1, 1.05 * (h - r.oben - r.unten > 0 ? h / (h - r.oben - r.unten) : 1), .95 * h / b); }
  blick(mitte, abstand, richtung) {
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
    this.griff.update(); this.welt.add(this.kamera); this.r.render(this.welt, this.kamera); this.schreibeSchilder();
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
      const ty = z.e.classList.contains('unten') ? y + 12 : y - hoch - 14;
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
