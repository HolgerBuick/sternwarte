// Bewegte Bilder zu drei Begriffen aus dem Buch: Tag und Nacht, Jahreszeiten, Gezeiten.
// Jede Funktion baut das Bild und gibt eine Funktion zurück, die es auf eine Zeit stellt.
import * as THREE from 'three';
import { aufKugel, kugel, linie, bild } from './szene.js';
import * as R from './rechnen.js';

const RAD = Math.PI / 180, SCHIEFE = 23.43929 * RAD, TAG = 86400000;
const V = ([x, y, z]) => new THREE.Vector3(x, z, -y);
const achse = r => linie([new THREE.Vector3(0, -1.45 * r, 0), new THREE.Vector3(0, 1.45 * r, 0)], 0xffffff, .8);
const erdball = (r, ort) => {
  const m = kugel(r, new THREE.MeshStandardMaterial({ map:bild('erde.jpg'), roughness:1 }), 48);
  const p = kugel(r * .03, new THREE.MeshBasicMaterial({ color:0x1ad9ff }), 8); p.position.copy(aufKugel(ort.breite, ort.laenge, r * 1.01)); m.add(p);
  m.punkt = p; return m;
};
/** Ein Schild, das nur zu lesen ist */
function wort(szene, an, r, text) {
  szene.schild('wort:' + text, an, r, text); const z = szene.ziele.at(-1); z.e.classList.add('ortsname'); z.e.onclick = null; z.e.tabIndex = -1;
}
const marke = (welt, ...ort) => { const o = new THREE.Object3D(); o.position.set(...ort); welt.add(o); return o; };
/** Über welchem Punkt der Erde die Sonne steht */
export function sonnenpunkt(ms) {
  const h = R.horizont(ms, { breite:0, laenge:0 })(R.sonne(ms)), l = Math.hypot(...h);
  return { breite:Math.asin(h[1] / l) / RAD, laenge:Math.atan2(h[0], h[2]) / RAD };
}

const BAU = {
  /** Die Sonne steht rechts und still, die Erde dreht sich; ihre Achse neigt sich wie am gewählten Tag */
  'tag-nacht'(szene, ort) {
    const neigung = new THREE.Group(), erde = erdball(1, ort), licht = new THREE.DirectionalLight(0xffffff, 3);
    licht.position.set(10, 0, 0); neigung.add(erde, achse(1)); szene.welt.add(neigung, licht, new THREE.AmbientLight(0xffffff, .12));
    wort(szene, erde.punkt, 0, ort.name); szene.ziele.at(-1).vorn = true;
    wort(szene, marke(szene.welt, 1.35, -.75, 0), 0, 'Sonne →');
    szene.blick(new THREE.Vector3(), 5, new THREE.Vector3(.2, .9, 1));
    return ms => { const s = sonnenpunkt(ms); neigung.rotation.z = -s.breite * RAD; erde.rotation.y = -s.laenge * RAD; };
  },
  /** Die Erde umrundet die Sonne, die Achse zeigt dabei immer in dieselbe Richtung */
  jahreszeiten(szene, ort) {
    const sonne = kugel(1.1, new THREE.MeshBasicMaterial({ map:bild('sonne.jpg') })), erde = erdball(1, ort), neigung = new THREE.Group(), dreh = new THREE.Group();
    neigung.rotation.x = SCHIEFE; neigung.add(erde, achse(1)); dreh.add(neigung);
    const ortAm = ms => { const p = V(R.sonne(ms)); return p.applyAxisAngle(new THREE.Vector3(1, 0, 0), SCHIEFE).normalize().multiplyScalar(-5); };
    const jahr = Date.UTC(2027, 0, 1);
    szene.welt.add(sonne, dreh, new THREE.PointLight(0xffffff, 3, 0, 0), new THREE.AmbientLight(0xffffff, .14), linie(Array.from({ length:74 }, (_, i) => ortAm(jahr + i * 5.01 * TAG)), 0x6b7fb0, .6));
    for (const [text, monat] of [['März', 2], ['Juni', 5], ['September', 8], ['Dezember', 11]]) wort(szene, marke(szene.welt, ...ortAm(Date.UTC(2027, monat, 21)).multiplyScalar(1.2).toArray()), 0, text);
    szene.blick(new THREE.Vector3(), 21, new THREE.Vector3(.15, .75, .65));
    return ms => { dreh.position.copy(ortAm(ms)); erde.rotation.y = (ms / TAG % 1) * 2 * Math.PI; };
  },
  /** Von oben gesehen: zwei Wasserberge, gezogen von Mond und Sonne, darunter dreht sich die Erde */
  gezeiten(szene, ort) {
    const erde = erdball(1, ort), neigung = new THREE.Group(), mond = kugel(.27, new THREE.MeshStandardMaterial({ map:bild('mond.jpg'), roughness:1 }), 20), licht = new THREE.DirectionalLight(0xffffff, 2);
    neigung.add(erde);
    const wasser = kugel(1, new THREE.MeshStandardMaterial({ color:0x3d9bff, transparent:true, opacity:.45, depthWrite:false }), 48), ecken = wasser.geometry.attributes.position, grund = Float32Array.from(ecken.array);
    const pfeil = linie([new THREE.Vector3(), new THREE.Vector3()], 0xffd75e), spur = linie(Array.from({ length:97 }, (_, i) => new THREE.Vector3(Math.cos(i / 96 * 2 * Math.PI) * 3, 0, Math.sin(i / 96 * 2 * Math.PI) * 3)), 0x6b7fb0, .45);
    const zurSonne = marke(szene.welt, 0, 0, 0);
    szene.welt.add(neigung, wasser, mond, spur, pfeil, licht, new THREE.AmbientLight(0xffffff, .35));
    wort(szene, mond, .27, 'Mond'); wort(szene, zurSonne, 0, 'zur Sonne');
    wort(szene, erde.punkt, 0, ort.name); szene.ziele.at(-1).vorn = true;
    szene.blick(new THREE.Vector3(), 13, new THREE.Vector3(0, 1, .35));
    return ms => {
      const flach = v => { const p = V(v); p.applyAxisAngle(new THREE.Vector3(1, 0, 0), SCHIEFE); p.y = 0; return p.normalize(); };
      const m = flach(R.mond(ms)), s = flach(R.sonne(ms)), p = new THREE.Vector3();
      mond.position.copy(m).multiplyScalar(3); licht.position.copy(s).multiplyScalar(10);
      pfeil.geometry.setFromPoints([s.clone().multiplyScalar(3.35), s.clone().multiplyScalar(4)]); zurSonne.position.copy(s).multiplyScalar(4.1);
      // Die Sonne zieht knapp halb so stark wie der Mond. Höhe stark überzeichnet
      const berg = c => (3 * c * c - 1) / 2;
      for (let i = 0; i < ecken.count; i++) {
        p.fromArray(grund, i * 3); const r = 1.09 + .15 * (berg(p.dot(m)) + .46 * berg(p.dot(s)));
        ecken.setXYZ(i, p.x * r, p.y * r, p.z * r);
      }
      ecken.needsUpdate = true; wasser.geometry.computeVertexNormals();
      erde.rotation.y = (ms / TAG % 1) * 2 * Math.PI;
    };
  },
};
export const MODELL_NAMEN = Object.keys(BAU);
export function modell(szene, id, ort) { szene.neu('modell'); const stelle = BAU[id](szene, ort); szene.griff.minDistance = 2.5; szene.griff.maxDistance = 60; return ms => { stelle(ms); szene.male(); }; }
